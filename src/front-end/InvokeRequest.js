export async function invokeRequest(prompt, injectionId) {
    let response;
    try {
        response = await fetch('/api/invoke', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ prompt, injectionId }),
        });
    }
    catch {
        throw new Error('The app API is unreachable. Start the app with `npm run dev` so the API server and frontend both run.');
    }
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
        throw new Error(payload.error || `OpenCode request failed (${response.status})`);
    }
    if (typeof payload.text !== 'string' || typeof payload.sessionId !== 'string' || !Array.isArray(payload.toolCalls)) {
        throw new Error('The OpenCode server returned an unexpected response.');
    }
    
    const trace = Array.isArray(payload.trace)
        ? payload.trace
        : [
            ...payload.toolCalls.map((call) => ({ ...call, type: 'tool' })),
            { type: 'text', text: payload.text },
        ];
    return { text: payload.text, sessionId: payload.sessionId, toolCalls: payload.toolCalls, trace };
}
