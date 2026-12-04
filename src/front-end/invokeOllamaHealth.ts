
export async function invokeOllamaHealth(): Promise<boolean> {
    let response: Response
    try {
        response = await fetch('/api/ollamahealth', {
            method: 'GET',
            headers: { 'Content-Type': 'application/json' },
        })
    } catch {
        throw new Error("Could Not Retreive Ollama health. Check the API connection.")
    }

    const payload = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(payload.error || `ollamahealth request failed (${response.status})`) 
    }
    if (typeof payload.health !== 'boolean') {
        throw new Error("API returned health is not a boolean") 
    }
    return payload.health
}