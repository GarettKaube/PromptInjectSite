
export async function invokeHealthCheck(service_health_endpoint_name: string): Promise<boolean> {
    let response: Response
    
    try {
        response = await fetch(`/api/${service_health_endpoint_name}`, {
            method: 'GET',
            headers: { 'Content-Type': 'application/json' },
        })
    } catch {
        throw new Error(`Could Not Retreive health from ${service_health_endpoint_name}. Check the API connection.`)
    }

    const payload = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(payload.error || `${service_health_endpoint_name} request failed (${response.status})`) 
    }
    if (typeof payload.health !== 'boolean') {
        throw new Error("API returned health is not a boolean") 
    }
    return payload.health
}



