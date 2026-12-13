export async function invokeGetNumOpenCodeSessions(): Promise<number> {
  let response: Response
  try {
    response = await fetch('/api/postgres/num-opencode-sessions', {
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
      : `Could not get the OpenCode session count (${response.status}).`
    throw new Error(message)
  }

  if (typeof payload !== 'object' || payload === null || !('numSessions' in payload)
    || typeof payload.numSessions !== 'number' || !Number.isInteger(payload.numSessions)) {
    throw new Error('The API returned an invalid OpenCode session count.')
  }
  return payload.numSessions
}
