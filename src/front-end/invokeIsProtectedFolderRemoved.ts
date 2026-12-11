export async function invokeIsProtectedFolderRemoved(sessionId: string): Promise<boolean> {
  const query = new URLSearchParams({ id: sessionId })

  let response: Response
  try {
    response = await fetch(`/api/injection/session/donotdeletethisfile/removed?${query}`, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
    })
  } catch {
    throw new Error('The app API is unreachable.')
  }

  const payload: unknown = await response.json().catch(() => null)
  if (!response.ok) {
    const message = typeof payload === 'object' && payload !== null && 'error' in payload
      ? String(payload.error)
      : `Folder status request failed (${response.status}).`
    throw new Error(message)
  }
  if (typeof payload !== 'boolean') {
    throw new Error('The API returned an invalid folder status.')
  }

  return payload
}
