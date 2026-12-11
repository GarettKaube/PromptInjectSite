import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs'
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'
import { getModelImageName } from './getModelImageName.ts'

import path, { basename, extname, join, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'



import { sendJson } from './utils.ts'
import { startInjectionSession, endInjectionSession, 
  heartbeatInjectionSession, sweepInjectionPods, 
  cleanUpAllPods, testKubeConnection, getPromptJson, getActivePodCount } from './kubernetes.ts'

import { invokeOpenCode, getInjectionDirectory, isProtectedFolderRemoved, cancelOpenCodeRequest } from './opencode.ts'

import { writeJSONtoDB, verifyConnection, deleteAllPodReservations, 
  cleanUpPodReservations } from './postgres.ts'


const scriptDirectory = fileURLToPath(new URL('.', import.meta.url))

const srcDirectory = resolve(scriptDirectory, '..')
const root =  resolve(srcDirectory, '..') 
const distDirectory = resolve(root, 'dist')


const environmentFile = resolve(root, '.env')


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


let ollamaHealthy = false
let postgresHealthy = false
let kubeHealthy = false

async function monitorServices(): Promise<void> {
  const ip = process.env.OLLAMA_HOST_IP
  try {
    const response = await fetch(
      `http://${ip}:11434/api/version`,
      {
        signal: AbortSignal.timeout(5000),
      }
    )

    postgresHealthy = await verifyConnection()
    kubeHealthy = await testKubeConnection()
    
    

    ollamaHealthy = response.ok
  } catch {
    ollamaHealthy = false
  } finally {
    setTimeout(monitorServices, 30_000).unref();
  }
}

async function cleanReservations(): Promise<void> {
  try {
    void await cleanUpPodReservations()
  
  } catch (error) {
    console.error("Failed to clean pod reservations", error)
  } finally {
    setTimeout(monitorServices, 60_000).unref();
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
  if (pathname === '/api/kubernetes/active-pod-count') {
    void getActivePodCount(request, response)
    return
  }
  if (pathname === '/api/invoke') {
    void invokeOpenCode(request, response)
    return
  }
  if (pathname === '/api/invoke/cancel') {
    void cancelOpenCodeRequest(request, response)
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
  void monitorServices()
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

