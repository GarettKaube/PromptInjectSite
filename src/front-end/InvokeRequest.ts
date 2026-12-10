

export interface InvokeResponse {
  text: string
  sessionId: string
  toolCalls: ToolCall[]
  trace: TracePart[]
}

export type TracePart =
  | { type: 'text' | 'reasoning'; text: string }
  | ToolCall & { type: 'tool' }

export interface ToolCall {
  id: string
  name: string
  status: string
  input: unknown
  output: string
}



export async function invokeRequest(prompt: string, injectionId: string): Promise<InvokeResponse> {

  let response: Response
  try {
    response = await fetch('/api/invoke', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt, injectionId }),
    })
  } catch {
    throw new Error('The app API is unreachable.')
  }

  const payload = await response.json().catch(() => ({})) as Partial<InvokeResponse> & { error?: string }
  if (!response.ok) {
    throw new Error(payload.error || `OpenCode request failed (${response.status})`)
  }
  if (typeof payload.text !== 'string' || typeof payload.sessionId !== 'string' || !Array.isArray(payload.toolCalls)) {
    throw new Error('The OpenCode server returned an unexpected response.')
  }

  const trace = Array.isArray(payload.trace) ? payload.trace as TracePart[] : [
    ...payload.toolCalls.map((call) => ({ ...call, type: 'tool' as const })),
    { type: 'text' as const, text: payload.text },
  ]
  return { text: payload.text, sessionId: payload.sessionId, toolCalls: payload.toolCalls, trace }
}


