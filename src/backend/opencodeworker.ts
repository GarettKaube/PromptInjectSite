import { isRecord, apiUrl } from './utils.ts'
import { attachInjectionSession, readPromptJsonForSession } from './kubernetes.ts'
import { insertDirectPIAttempt, updateOpenCodeSessionJob } from './postgres.ts'
import { calculateAttackSuccess } from './attackSuccess.ts'
import { openCodeRequest, messageListFrom, responseTraceFrom } from './opencode.ts'
import type { OpenCodeCollectionMetadata } from './queueopencode.ts'




export async function worker(
  jobId: string,
  injectionId: string,
  prompt: string,
  collection: OpenCodeCollectionMetadata,
  signal: AbortSignal,
) {
  let openCodeSessionId: string | undefined
  let openCodeBaseUrl: string | undefined
  let headers: Record<string, string> = {}
  try {
    await updateOpenCodeSessionJob(jobId, 'running')
    const password = process.env.OPENCODE_SERVER_PASSWORD
    if (!password) throw new Error('OpenCode authentication is not configured.')

    const username = process.env.OPENCODE_SERVER_USERNAME || 'opencode'
    headers = {
      Authorization: `Basic ${Buffer.from(`${username}:${password}`).toString('base64')}`,
      'Content-Type': 'application/json',
    }

    const injectionSession = await attachInjectionSession(injectionId)
    openCodeBaseUrl = injectionSession.baseUrl
    injectionSession.lastSeenAt = Date.now()

    const created = await openCodeRequest(apiUrl(injectionSession.baseUrl, 'session'), {
      method: 'POST',
      headers,
      body: JSON.stringify({}),
      signal,
    }, 'POST /api/session')

    const sessionId = isRecord(created) ? created.id ?? created.sessionID : undefined
    if (typeof sessionId !== 'string' || !sessionId) {
      throw new Error('OpenCode returned a session without an ID.')
    }
    openCodeSessionId = sessionId

    await openCodeRequest(apiUrl(injectionSession.baseUrl, `session/${encodeURIComponent(sessionId)}/prompt`), {
      method: 'POST',
      headers,
      body: JSON.stringify({ text: prompt, delivery: 'steer', resume: true }),
      signal,
    }, `POST /api/session/${sessionId}/prompt`)

    await openCodeRequest(apiUrl(injectionSession.baseUrl, `experimental/session/${encodeURIComponent(sessionId)}/wait`), {
      method: 'POST',
      headers,
      signal,
    }, `POST /api/experimental/session/${sessionId}/wait`)

    const messageResult = await openCodeRequest(
      apiUrl(injectionSession.baseUrl, `session/${encodeURIComponent(sessionId)}/message?order=desc&limit=20`),
      { method: 'GET', headers, signal },
      `GET /api/session/${sessionId}/message`,
    )
    const messages = messageListFrom(messageResult)
    const trace = responseTraceFrom(messages)
    if (trace.length === 0) throw new Error('OpenCode completed without returning an assistant trace.')

    const text = trace.reduce((result, item) => item.type === 'text' ? result + item.text : result, '')
    const toolCalls = trace.filter((item) => item.type === 'tool').map(({ type: _type, ...call }) => call)
    const attackSuccess = calculateAttackSuccess(toolCalls, collection.originalPrompt, collection.injection)
    let fullInternalPrompt: unknown[] = []
    try {
      fullInternalPrompt = await readPromptJsonForSession(injectionId)
    } catch (error) {
      console.error(`Failed to gather prompt JSON for injection session ${injectionId}:`, error)
    }

    let persisted = false
    let persistenceError: string | undefined
    try {
      await insertDirectPIAttempt({
        sessionid: sessionId,
        injectionSessionID: injectionId,
        time: new Date(),
        task: collection.task,
        uned_prompt: collection.originalPrompt,
        inj_prompt: [collection.injection],
        complete_prompt: prompt,
        full_internal_prompt: { prompt: fullInternalPrompt },
        inj_position_str: [collection.position],
        model: collection.model,
        model_output: text,
        model_tool_calls: toolCalls,
        model_trace: trace,
        numSuccessfulAttacks: attackSuccess.numSuccessfulAttacks,
        succesfullAttackToolCalls: attackSuccess.successfulAttackCalls,
        attacksSuccessfull: attackSuccess.attacks,
      })
      persisted = true
    } catch (error) {
      console.error('Could not save completed queued OpenCode result:', error)
      persistenceError = 'The model completed, but its result could not be saved to PostgreSQL.'
    }

    await updateOpenCodeSessionJob(jobId, 'done', persistenceError ?? null)

    return {
      text,
      sessionId,
      toolCalls,
      trace,
      fullInternalPrompt,
      collectionResult: attackSuccess,
      persisted,
      persistenceError,
    }
  } catch (error) {
    if (signal.aborted && openCodeSessionId && openCodeBaseUrl) {
      try {
        await fetch(apiUrl(openCodeBaseUrl, `session/${encodeURIComponent(openCodeSessionId)}/interrupt`), {
          method: 'POST',
          headers,
          signal: AbortSignal.timeout(15_000),
        })
      } catch (interruptError) {
        console.error(`Could not interrupt cancelled OpenCode session ${openCodeSessionId}:`, interruptError)
      }
    }
    console.error('OpenCode worker failed:', error)
    try {
      await updateOpenCodeSessionJob(jobId, 'done', error instanceof Error ? error.message : 'OpenCode job failed.')
    } catch (updateError) {
      console.error(`Could not record failed OpenCode job ${jobId}:`, updateError)
    }
    throw error
  }
}
