

export async function invokeGetModelImageName(): Promise<string> {
    let response: Response
    try {
        response = await fetch('http://IP:3001/api/getmodelimagename', {
            method: 'GET',
            headers: { 'Content-Type': 'application/json' },
        })
    } catch {
        throw new Error("Could Not Retreive model image name. Check the API connection.")
    }

    const payload = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(payload.error || `getmodelimagename request failed (${response.status})`) 
    }
    if (payload.image !== 'string') {
        throw new Error("API returned image name is not a string") 
    }
    return payload.image
}

