import type { InvokeCollectionMetadata } from './InvokeRequest.ts'

export interface QueuedOpenCodeJob {
  jobId: string
  sessionId: string
  status: 'queued'
}

export async function invokeQueueOpenCodeJob(
  prompt: string,
  injectionId: string,
  collection: InvokeCollectionMetadata,
): Promise<QueuedOpenCodeJob> {
  let response: Response
  try {
    response = await fetch('/api/queueopencode', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ prompt, injectionId, collection }),
    })
  } catch {
    throw new Error('The app API is unreachable.')
  }

  const payload: unknown = await response.json().catch(() => null)
  if (!response.ok) {
    const message = typeof payload === 'object' && payload !== null && 'error' in payload
      ? String(payload.error)
      : `Could not queue the OpenCode job (${response.status}).`
    throw new Error(message)
  }

  if (typeof payload !== 'object' || payload === null
    || !('jobId' in payload) || typeof payload.jobId !== 'string'
    || !('sessionId' in payload) || typeof payload.sessionId !== 'string'
    || !('status' in payload) || payload.status !== 'queued') {
    throw new Error('The API returned an invalid queued job response.')
  }

  return { jobId: payload.jobId, sessionId: payload.sessionId, status: 'queued' }
}
