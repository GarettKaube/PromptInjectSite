

export async function invokeGetModelImageName(): Promise<string> {
    let response: Response
    try {
        response = await fetch('/api/getmodelimagename', {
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
    if (typeof payload.image !== 'string') {
        console.log(payload.image)
        throw new Error("API returned image name is not a string") 
    }
    return payload.image
}

