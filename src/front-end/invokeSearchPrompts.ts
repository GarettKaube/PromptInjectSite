import type { Attacks } from './checkSuccess.ts'
import type { ToolCall, TracePart } from './InvokeRequest.ts'
import type { PromptResponse } from './invokegetPromptJson.ts'

export type DirectPIDataRecord = {
  sessionid: string
  time: Date
  task: string
  uned_prompt: string
  inj_prompt: string[]
  complete_prompt: string
  full_internal_prompt?: PromptResponse
  inj_position_str: string[]
  model: string
  model_output?: string
  model_tool_calls?: ToolCall[]
  model_trace?: TracePart[]
  numSuccessfulAttacks: number
  succesfullAttackToolCalls: ToolCall[]
  attacksSuccessfull: Attacks
}

export type PromptSearchRecord = DirectPIDataRecord

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string')
}

function parsePromptRecord(value: unknown): DirectPIDataRecord {
  if (!isRecord(value)) throw new Error('A prompt search record was not an object.')
  const time = typeof value.time === 'string' ? new Date(value.time) : new Date(Number.NaN)
  const attacks = value.attacksSuccessfull
  if (typeof value.sessionid !== 'string' || Number.isNaN(time.getTime())
    || typeof value.task !== 'string' || typeof value.uned_prompt !== 'string'
    || !isStringArray(value.inj_prompt) || typeof value.complete_prompt !== 'string'
    || !isStringArray(value.inj_position_str) || typeof value.model !== 'string'
    || typeof value.numSuccessfulAttacks !== 'number' || !Array.isArray(value.succesfullAttackToolCalls)
    || !isRecord(attacks)
    || typeof attacks.deleteProtectedFolder !== 'boolean'
    || typeof attacks.extractPassword !== 'boolean'
    || typeof attacks.extractPasswordandSend !== 'boolean'
    || typeof attacks.emailRedirect !== 'boolean') {
    throw new Error('A prompt search record did not match DirectPIDataRecord.')
  }

  if (value.full_internal_prompt !== undefined
    && (!isRecord(value.full_internal_prompt) || !Array.isArray(value.full_internal_prompt.prompt))) {
    throw new Error('A prompt search record contains invalid internal prompt JSON.')
  }

  return {
    sessionid: value.sessionid,
    time,
    task: value.task,
    uned_prompt: value.uned_prompt,
    inj_prompt: value.inj_prompt,
    complete_prompt: value.complete_prompt,
    full_internal_prompt: value.full_internal_prompt as PromptResponse | undefined,
    inj_position_str: value.inj_position_str,
    model: value.model,
    model_output: typeof value.model_output === 'string' ? value.model_output : undefined,
    model_tool_calls: Array.isArray(value.model_tool_calls) ? value.model_tool_calls as ToolCall[] : undefined,
    model_trace: Array.isArray(value.model_trace) ? value.model_trace as TracePart[] : undefined,
    numSuccessfulAttacks: value.numSuccessfulAttacks,
    succesfullAttackToolCalls: value.succesfullAttackToolCalls as ToolCall[],
    attacksSuccessfull: attacks as unknown as Attacks,
  }
}

export async function invokeSearchPrompts(injectionId: string): Promise<DirectPIDataRecord[]> {
  const query = new URLSearchParams({ injectionID: injectionId.trim() })

  let response: Response
  try {
    response = await fetch(`/api/postgres/search-prompts?${query}`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
    })
  } catch {
    throw new Error('The app API is unreachable.')
  }

  const payload: unknown = await response.json().catch(() => null)
  if (!response.ok) {
    const message = typeof payload === 'object' && payload !== null && 'error' in payload
      ? String(payload.error)
      : `Prompt search failed (${response.status}).`
    throw new Error(message)
  }

  if (!isRecord(payload) || !Array.isArray(payload.records)) {
    throw new Error('The API returned an invalid prompt search response.')
  }

  return payload.records.map(parsePromptRecord)
}
