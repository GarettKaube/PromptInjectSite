export type OpenCodeJobStatus = 'created' | 'retry' | 'active' | 'completed' | 'cancelled' | 'failed'

export interface CheckedOpenCodeJob {
  jobId: string
  status: OpenCodeJobStatus
  createdAt: string
  startedAt: string | null
  completedAt: string | null
  output: unknown | null
  error: unknown | null
}

export async function invokeCheckOpenCodeJob(jobId: string): Promise<CheckedOpenCodeJob> {
  const query = new URLSearchParams({ jobId })
  let response: Response
  try {
    response = await fetch(`/api/checkopencodejob?${query}`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
    })
  } catch (error) {
    console.error("Could not check opencode job ")
    throw new Error('The app API is unreachable.')
  }

  const payload: unknown = await response.json().catch(() => null)
  if (!response.ok) {
    const message = typeof payload === 'object' && payload !== null && 'error' in payload
      ? String(payload.error)
      : `Could not check the OpenCode job (${response.status}).`
    throw new Error(message)
  }

  const validStatuses: OpenCodeJobStatus[] = ['created', 'retry', 'active', 'completed', 'cancelled', 'failed']
  if (typeof payload !== 'object' || payload === null
    || !('jobId' in payload) || typeof payload.jobId !== 'string'
    || !('status' in payload) || !validStatuses.includes(payload.status as OpenCodeJobStatus)
    || !('createdAt' in payload) || typeof payload.createdAt !== 'string'
    || !('startedAt' in payload) || (payload.startedAt !== null && typeof payload.startedAt !== 'string')
    || !('completedAt' in payload) || (payload.completedAt !== null && typeof payload.completedAt !== 'string')) {
    throw new Error('The API returned an invalid OpenCode job status.')
  }

  return payload as CheckedOpenCodeJob
}
