interface PromptMessage {
    role: string
    content: string | null
}

export interface PromptLog {
    requestId: string
    sessionId: string
    timestamp: string
    kind: string
    body: {
        model: string;
        messages: PromptMessage[]
        tools: unknown[]
        stream: boolean
        stream_options?: { include_usage: boolean }
        max_completion_tokens?: number
    };
}


export interface PromptResponse {
    prompt: PromptLog[]
}

function PromptResponse(obj: unknown): obj is PromptResponse {
    if (typeof obj !== "object" || obj === null) {
        return false
    }
    
    if (!Array.isArray(obj)) {
        return false;
    }

   
    const log = obj[0] as Record<string, unknown>;

    return (
        typeof log.requestId === "string" &&
        typeof log.sessionId === "string" &&
        typeof log.timestamp === "string" &&
        typeof log.kind === "string"
    );
}

export async function invokeGetPromptJson(id: string): Promise<PromptResponse> {

  let response: Response
  try {
    response = await fetch('/api/getpromptjson', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    })
  } catch {
    throw new Error('The app API is unreachable.')
  }

  const payload = await response.json().catch(() => ({})) as Partial<PromptResponse> & { error?: string }
  if (!response.ok) {
    throw new Error(payload.error || `GetPromptJson request failed (${response.status})`)
  }

  if (!PromptResponse(payload.prompt)) {
    console.error("payload:", payload.prompt)
    throw new Error(`Returned prompt json does not follow PromptLog interface`)
  }

  if (payload.prompt.length === 0) {
    console.warn(`Returned prompt json is empty for session ${id}.`)
  }

  return { prompt: payload.prompt }
}
