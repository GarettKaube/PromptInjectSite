import type { IncomingMessage, ServerResponse } from 'node:http'
import type { PgBoss } from 'pg-boss'
import { sendJson } from './utils.ts'
import { OPENCODE_QUEUE_NAME } from './queueopencode.ts'
import boss from './server.ts'

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i


export async function checkPodSessionRunning(injectionId: string): Promise<boolean> {
  try {
    const job = await boss.findJobs(OPENCODE_QUEUE_NAME,{ data : { injectionId }})
    if (!job) {
      return false
    }
    return job.some((j) => j.state === "active")

  } catch (error) {
    console.error(`Failed to check for active jobs for ${injectionId}:`, error)
    return false
  }
  
  
}

export async function checkOpenCodeJob(
  request: IncomingMessage,
  response: ServerResponse,
  boss: PgBoss,
): Promise<void> {
  if (request.method !== 'GET') {
    response.setHeader('Allow', 'GET')
    return sendJson(response, 405, { error: 'Use GET to retrieve OpenCode job status.' })
  }

  let jobId: string | null
  try {
    jobId = new URL(request.url || '/', 'http://localhost').searchParams.get('jobId')
  } catch {
    return sendJson(response, 400, { error: 'Invalid URL.' })
  }
  if (!jobId || !UUID_PATTERN.test(jobId)) {
    return sendJson(response, 400, { error: 'A valid jobId UUID is required.' })
  }

  try {
    const [job] = await boss.findJobs(OPENCODE_QUEUE_NAME, { id: jobId })
    if (!job) return sendJson(response, 404, { error: 'OpenCode job not found.' })

    return sendJson(response, 200, {
      jobId: job.id,
      status: job.state,
      createdAt: job.createdOn,
      startedAt: job.startedOn,
      completedAt: job.completedOn,
      output: job.state === 'completed' ? job.output : null,
      error: job.state === 'failed' ? job.output : null,
    })
  } catch (error) {
    console.error(`Could not check OpenCode job ${jobId}:`, error)
    return sendJson(response, 503, { error: 'Could not check OpenCode job status.' })
  }
}
