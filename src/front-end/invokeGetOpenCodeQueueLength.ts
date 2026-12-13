export interface OpenCodeQueueLength {
  queueName: string
  queueLength: number
  readyCount: number
  activeCount: number
  totalPendingCount: number
}

export async function invokeGetOpenCodeQueueLength(): Promise<OpenCodeQueueLength> {
  let response: Response
  try {
    response = await fetch('/api/opencode/queue-length', {
      method: 'GET',
      headers: { Accept: 'application/json' },
    })
  } catch {
    throw new Error('The app API is unreachable.')
  }

  const payload: unknown = await response.json().catch(() => null)
  if (!response.ok) {
    const message = typeof payload === 'object' && payload !== null && 'error' in payload
      ? String(payload.error)
      : `Could not retrieve the OpenCode queue length (${response.status}).`
    throw new Error(message)
  }

  if (typeof payload !== 'object' || payload === null
    || !('queueName' in payload) || typeof payload.queueName !== 'string'
    || !('queueLength' in payload) || typeof payload.queueLength !== 'number'
    || !('readyCount' in payload) || typeof payload.readyCount !== 'number'
    || !('activeCount' in payload) || typeof payload.activeCount !== 'number'
    || !('totalPendingCount' in payload) || typeof payload.totalPendingCount !== 'number') {
    throw new Error('The API returned an invalid OpenCode queue length.')
  }
  return payload as OpenCodeQueueLength
}
