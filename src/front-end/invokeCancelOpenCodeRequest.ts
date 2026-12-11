export async function invokeCancelOpenCodeRequest(injectionId: string): Promise<boolean> {
  let response: Response
  try {
    response = await fetch('/api/invoke/cancel', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ injectionId }),
    })
  } catch {
    throw new Error('The app API is unreachable.')
  }

  const payload: unknown = await response.json().catch(() => null)
  if (!response.ok) {
    const message = typeof payload === 'object' && payload !== null && 'error' in payload
      ? String(payload.error)
      : `Cancel request failed (${response.status}).`
    throw new Error(message)
  }
  if (typeof payload !== 'boolean') {
    throw new Error('The API returned an invalid cancellation status.')
  }

  return payload
}
