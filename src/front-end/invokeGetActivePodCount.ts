export async function invokeGetActivePodCount(): Promise<number> {
  let response: Response
  try {
    response = await fetch('/api/kubernetes/active-pod-count', {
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
      : `Active pod count request failed (${response.status}).`
    throw new Error(message)
  }
  if (typeof payload !== 'number' || !Number.isInteger(payload) || payload < 0) {
    throw new Error('The API returned an invalid active pod count.')
  }

  return payload
}
