import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs'
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'
import { getModelImageName } from './getModelImageName.ts'

import path, { basename, extname, join, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'



import { sendJson } from './utils.ts'
import { startInjectionSession, endInjectionSession, 
  heartbeatInjectionSession, preserveInjectionSession, sweepInjectionPods,
  cleanUpAllPods, testKubeConnection, getPromptJson, getActivePodCount } from './kubernetes.ts'

import { getInjectionDirectory, isProtectedFolderRemoved, cancelOpenCodeRequest } from './opencode.ts'

import { writeJSONtoDB, searchPromptsByInjectionId, createOpenCodeSessionJob, verifyConnection,
  deleteAllPodReservations, cleanUpPodReservations, getNumRunningOpenCodeSessions } from './postgres.ts'
import { PgBoss } from 'pg-boss'
import { worker } from './opencodeworker.ts'
import { queueOpenCodeJob, OPENCODE_QUEUE_NAME, type OpenCodeJobData } from './queueopencode.ts'
import { checkOpenCodeJob } from './checkopencodejob.ts'
import { checkOpenCodeQueueLength } from './checkopencodequeuelength.ts'
import { cleanupPreservedSessionIfJobsFinished } from './cleanupPreservedOpenCodeSession.ts'
import { error } from 'node:console'

const scriptDirectory = fileURLToPath(new URL('.', import.meta.url))

const srcDirectory = resolve(scriptDirectory, '..')
const root =  resolve(srcDirectory, '..') 
const distDirectory = resolve(root, 'dist')


const environmentFile = resolve(root, '.env')

const HEALTH_INTERVAL = 30_000

function loadLocalEnvironment() {
  if (!existsSync(environmentFile)) return

  for (const line of readFileSync(environmentFile, 'utf8').split(/\r?\n/)) {
    const entry = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/)
    if (!entry || entry[1] in process.env) continue

    const value = entry[2].replace(/^(['"])(.*)\1$/, '$2')
    process.env[entry[1]] = value
  }
}

loadLocalEnvironment()

const password = process.env.DB_PASSWORD;

if (typeof password !== "string" || password.length === 0) {
    throw new Error("DB_PASSWORD is missing");
};

const boss = new PgBoss({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 5432),
  user: process.env.DB_USER,
  password,
  database: process.env.DB_NAME,
  schema: process.env.PGBOSS_SCHEMA || 'pgboss',
  useListenNotify: true,
})

boss.on('error', (error) => console.error('PgBoss error:', error))
await boss.start()
await boss.createQueue(OPENCODE_QUEUE_NAME, {
  policy: 'singleton',
  notify: true,
  retryLimit: 0,
  expireInSeconds: 20 * 60,
  heartbeatSeconds: 60,
})

await boss.createQueue("health-checks", {
  policy: 'singleton',
  notify: true,
  retryLimit: 0,
  expireInSeconds: 30,
  heartbeatSeconds: 60,
})

async function queueHealthCheck() {
  await boss.send("health-checks" , {})
}

let ollamaHealthy = false
let postgresHealthy = false
let kubeHealthy = false
let lastChecked: Date | null = null

async function checkOllama() {
  const ip = process.env.OLLAMA_HOST_IP
  try {
    const response = await fetch(
      `http://${ip}:11434/api/version`,
      {
        signal: AbortSignal.timeout(5000),
      }
    )
    
    return response.ok
    
  } catch (error) {
    console.error("failed to get ollama health.")
  }
  return false
}

await boss.work("health-checks", async ([job]) => {

  const response = await Promise.allSettled([
    checkOllama(),
    verifyConnection(),
    testKubeConnection()
  ])
  

  const isHealthy = (
    response: PromiseSettledResult<boolean>
  ) => {
    return (
      response.status === "fulfilled" &&
      response.value === true
    )
  }

  ollamaHealthy = isHealthy(response[0])
  postgresHealthy = isHealthy(response[1])
  kubeHealthy = isHealthy(response[2])

  lastChecked = new Date()

  setTimeout(() => {
    queueHealthCheck().catch(console.error)
  }, HEALTH_INTERVAL).unref()

  return {
    ollamaHealth: ollamaHealthy,
    postgresHealth: postgresHealthy,
    KubernetesHealth: kubeHealthy,
    lastChecked,
  }
})

await queueHealthCheck()

await boss.work<OpenCodeJobData>(OPENCODE_QUEUE_NAME, { localConcurrency: 1 }, async ([job]) => {
  const startedAt = Date.now()
  console.info('[PgBoss] job started', { jobId: job.id, injectionId: job.data.injectionId })
  try {
    const result = await worker(job.id, job.data.injectionId, job.data.prompt, job.data.collection, job.signal)
    console.info('[PgBoss] job completed', {
      jobId: job.id,
      injectionId: job.data.injectionId,
      durationMs: Date.now() - startedAt,
      persisted: result.persisted,
    })
    return result
  } catch (error) {
    console.error('[PgBoss] job failed', {
      jobId: job.id,
      injectionId: job.data.injectionId,
      durationMs: Date.now() - startedAt,
      error: error instanceof Error ? error.message : String(error),
    })
    throw error
  } finally {
    try {
      const removed = await cleanupPreservedSessionIfJobsFinished(boss, job.data.injectionId, job.id)
      if (removed) console.info('[PgBoss] preserved pod removed after its jobs finished', { injectionId: job.data.injectionId })
    } catch (cleanupError) {
      console.error('[PgBoss] could not remove preserved pod after job completion', {
        injectionId: job.data.injectionId,
        error: cleanupError instanceof Error ? cleanupError.message : String(cleanupError),
      })
    }
  }
})

export default boss

const mimeTypes: Record<string, string> = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
}

function serveBuiltApp(request: IncomingMessage, response: ServerResponse): void {
  if (!existsSync(join(distDirectory, 'index.html'))) {
    return sendJson(response, 503, { error: 'Build the frontend with npm run build before starting the production server.' })
  }

  let pathname
  try {
    pathname = decodeURIComponent(new URL(request.url || '/', 'http://localhost').pathname)
  } catch {
    return sendJson(response, 400, { error: 'Invalid URL.' })
  }

  const candidate = resolve(distDirectory, `.${pathname}`)
  if (candidate !== distDirectory && !candidate.startsWith(`${distDirectory}${sep}`)) {
    return sendJson(response, 403, { error: 'Forbidden.' })
  }

  const file = existsSync(candidate) && statSync(candidate).isFile()
    ? candidate
    : join(distDirectory, 'index.html')
  response.writeHead(200, { 'Content-Type': mimeTypes[extname(file)] || 'application/octet-stream' })
  createReadStream(file).pipe(response)
}






async function cleanReservations(): Promise<void> {
  try {
    void await cleanUpPodReservations()
  
  } catch (error) {
    console.error("Failed to clean pod reservations", error)
  } finally {
    setTimeout(cleanReservations, 60_000).unref();
  }
}



const port = Number(process.env.PORT || 3001)
const server = createServer((request: IncomingMessage, response: ServerResponse) => {
  let pathname
  try {
    pathname = new URL(request.url || '/', 'http://localhost').pathname
  } catch {
    return sendJson(response, 400, { error: 'Invalid URL.' })
  }

  if (pathname === '/api/injection/session/start') {
    void startInjectionSession(request, response)
    return
  }
  if (pathname === '/api/injection/session/end') {
    void endInjectionSession(request, response)
    return
  }
  if (pathname === '/api/injection/session/heartbeat') {
    void heartbeatInjectionSession(request, response)
    return
  }
  if (pathname === '/api/injection/session/preserve') {
    void preserveInjectionSession(request, response, async (sessionId) => {
      const removed = await cleanupPreservedSessionIfJobsFinished(boss, sessionId)
      if (removed) console.info('[PgBoss] preserved pod removed because no jobs remain', { injectionId: sessionId })
    })
    return
  }
  if (pathname === '/api/kubernetes/active-pod-count') {
    void getActivePodCount(request, response)
    return
  }
  if (pathname === '/api/invoke') {
    void queueOpenCodeJob(request, response, boss)
    return
  }
  if (pathname === '/api/queueopencode') {
    void queueOpenCodeJob(request, response, boss)
    return
  }
  if (pathname === '/api/checkopencodejob') {
    void checkOpenCodeJob(request, response, boss)
    return
  }
  if (pathname === '/api/opencode/queue-length') {
    void checkOpenCodeQueueLength(request, response, boss)
    return
  }
  if (pathname === '/api/invoke/cancel') {
    void cancelOpenCodeRequest(request, response, boss)
    return
  }
  if (pathname === '/api/injection/session/directory') {
    void getInjectionDirectory(request, response)
    return
  }
  if (pathname === '/api/injection/session/donotdeletethisfile/removed') {
    void isProtectedFolderRemoved(request, response)
    return
  }
  if (pathname === "/api/insertdb") {
    void writeJSONtoDB(request, response)
    return
  }
  if (pathname === '/api/postgres/search-prompts') {
    void searchPromptsByInjectionId(request, response)
    return
  }
  if (pathname === '/api/postgres/opencode-session-jobs') {
    void createOpenCodeSessionJob(request, response)
    return
  }
  if (pathname === '/api/postgres/num-opencode-sessions') {
    void getNumRunningOpenCodeSessions(request, response)
    return
  }
  if (pathname === "/api/getmodelimagename") {
    void getModelImageName(request, response)
    return
  }

  if (pathname === "/api/ollamahealth") {
      sendJson(response, ollamaHealthy ? 200 : 503, {
        health: ollamaHealthy
      });
      return
  }

  if (pathname === "/api/postgreshealth") {
      sendJson(response, postgresHealthy ? 200 : 503, {
        health: postgresHealthy
      });
      return
  }

  if (pathname === "/api/kuberneteshealth") {
      sendJson(response, kubeHealthy ? 200 : 503, {
        health: kubeHealthy
      });
      return
  }

  if (pathname === "/api/getpromptjson") {
      void getPromptJson(request, response)
      return
  }
    
  if (pathname.startsWith('/api/')) return sendJson(response, 404, { error: 'API route not found.' })
  serveBuiltApp(request, response)
  
})


const host = process.env.HOST || '127.0.0.1'
server.listen(port, host, () => {
  console.log(`API bridge listening on http://${host}:${port}`)
  void cleanReservations()
})

const cleanupTimer = setInterval(() => { void sweepInjectionPods() }, 15_000)
cleanupTimer.unref()


process.on("SIGINT", async () => {
  try {
    await cleanUpAllPods()
    await deleteAllPodReservations()
    console.log("All pods cleaned up.")
    process.exit(0)
  } catch (error) {
    console.error("Failed to clean pods.")
    process.exit(1)
  }

})

