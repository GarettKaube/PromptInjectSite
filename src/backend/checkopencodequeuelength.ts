import type { IncomingMessage, ServerResponse } from 'node:http'
import type { PgBoss } from 'pg-boss'
import { sendJson } from './utils.ts'
import { OPENCODE_QUEUE_NAME } from './queueopencode.ts'

export async function checkOpenCodeQueueLength(
  request: IncomingMessage,
  response: ServerResponse,
  boss: PgBoss,
): Promise<void> {
  if (request.method !== 'GET') {
    response.setHeader('Allow', 'GET')
    return sendJson(response, 405, { error: 'Use GET to retrieve the OpenCode queue length.' })
  }

  try {
    const [queue] = await boss.getQueueStats(OPENCODE_QUEUE_NAME, { force: true })
    if (!queue) return sendJson(response, 404, { error: 'OpenCode queue not found.' })

    return sendJson(response, 200, {
      queueName: queue.name,
      queueLength: queue.queuedCount,
      readyCount: queue.readyCount,
      activeCount: queue.activeCount,
      totalPendingCount: queue.queuedCount + queue.activeCount,
    })
  } catch (error) {
    console.error('Could not retrieve OpenCode queue length:', error)
    return sendJson(response, 503, { error: 'Could not retrieve the OpenCode queue length.' })
  }
}
