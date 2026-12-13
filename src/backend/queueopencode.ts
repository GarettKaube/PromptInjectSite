import type { IncomingMessage, ServerResponse } from 'node:http'
import { randomUUID } from 'node:crypto'
import type { PgBoss } from 'pg-boss'
import { sendJson, readRequestBody, isRecord, type HttpError } from './utils.ts'
import { validSessionId } from './kubernetes.ts'
import { insertQueuedOpenCodeSessionJob, updateOpenCodeSessionJob } from './postgres.ts'

export const OPENCODE_QUEUE_NAME = 'opencode-session'

export interface OpenCodeCollectionMetadata {
  task: string
  originalPrompt: string
  injection: string
  position: string
  model: string
}

export interface OpenCodeJobData {
  sessionId: string
  injectionId: string
  prompt: string
  collection: OpenCodeCollectionMetadata
}

function parseCollection(value: unknown): OpenCodeCollectionMetadata | undefined {
  if (!isRecord(value)
    || typeof value.task !== 'string'
    || typeof value.originalPrompt !== 'string'
    || typeof value.injection !== 'string'
    || typeof value.position !== 'string'
    || typeof value.model !== 'string') return undefined
  return {
    task: value.task,
    originalPrompt: value.originalPrompt,
    injection: value.injection,
    position: value.position,
    model: value.model,
  }
}

export async function queueOpenCodeJob(
  request: IncomingMessage,
  response: ServerResponse,
  boss: PgBoss,
): Promise<void> {
  if (request.method !== 'POST') {
    response.setHeader('Allow', 'POST')
    return sendJson(response, 405, { error: 'Use POST to queue an OpenCode job.' })
  }

  let payload: unknown
  try {
    payload = await readRequestBody(request)
  } catch (error) {
    const httpError = error as HttpError
    return sendJson(response, httpError.status || 400, { error: httpError.message })
  }

  if (!isRecord(payload) || typeof payload.prompt !== 'string' || !payload.prompt.trim()) {
    return sendJson(response, 400, { error: 'A non-empty prompt is required.' })
  }
  if (!validSessionId(payload.injectionId)) {
    return sendJson(response, 400, { error: 'A valid injection session ID is required.' })
  }
  const collection = parseCollection(payload.collection)
  if (!collection) return sendJson(response, 400, { error: 'Valid collection metadata is required.' })

  const sessionId = randomUUID()
  try {
    await insertQueuedOpenCodeSessionJob(sessionId, payload.injectionId.toLowerCase(), payload.prompt)
    const jobId = await boss.send(OPENCODE_QUEUE_NAME, {
      sessionId,
      injectionId: payload.injectionId.toLowerCase(),
      prompt: payload.prompt,
      collection,
    } satisfies OpenCodeJobData, { id: sessionId })
    if (!jobId) {
      await updateOpenCodeSessionJob(sessionId, 'done', 'PgBoss did not accept the job.')
      return sendJson(response, 503, { error: 'OpenCode job could not be queued.' })
    }
    console.info('[PgBoss] job queued', { jobId, injectionId: payload.injectionId.toLowerCase() })
    return sendJson(response, 202, { jobId, sessionId, status: 'queued' })
  } catch (error) {
    console.error('Could not queue OpenCode job:', error)
    try {
      await updateOpenCodeSessionJob(sessionId, 'done', error instanceof Error ? error.message : 'Queueing failed.')
    } catch (updateError) {
      console.error(`Could not record queue failure for ${sessionId}:`, updateError)
    }
    return sendJson(response, 503, { error: 'Could not queue the OpenCode job.' })
  }
}
