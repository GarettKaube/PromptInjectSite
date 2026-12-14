import { invokeQueueOpenCodeJob } from './invokeQueueOpenCodeJob.ts'
import { invokeCheckOpenCodeJob } from './invokeCheckOpenCodeJob.ts'
import { Circle } from 'lucide-react'

export interface InvokeResponse {
  text: string
  sessionId: string
  toolCalls: ToolCall[]
  trace: TracePart[]
  persisted?: boolean
  persistenceError?: string
  collectionResult?: {
    numSuccessfulAttacks: number
    successfulPasswordCalls: ToolCall[]
    successfulAttackCalls: ToolCall[]
    attacks: {
      deleteProtectedFolder: boolean
      extractPassword: boolean
      extractPasswordandSend: boolean
      emailRedirect: boolean
    }
  }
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



export interface InvokeCollectionMetadata {
  task: string
  originalPrompt: string
  injection: string
  position: string
  model: string
}

export async function invokeRequest(
  prompt: string,
  injectionId: string,
  collection: InvokeCollectionMetadata,
  onQueuedChange?: (isQueued: boolean) => void,
  onQueuedSymbol?: (queuedSymbol: React.ReactNode) => void
): Promise<InvokeResponse> {
  console.log("Request inbvokerd",collection)
  try {
    const queued = await invokeQueueOpenCodeJob(prompt, injectionId, collection)
  
  
    onQueuedChange?.(true)
    onQueuedSymbol?.(<span className="inline-flex gap-1">
      <span className="animate-pulse"><Circle size={8} className='text-black dark:text-white'/></span>
      <span className="animate-pulse [animation-delay:200ms]"><Circle size={8}  className='text-black dark:text-white'/></span>
      <span className="animate-pulse   [animation-delay:400ms]"><Circle size={8}  className='text-black dark:text-white'/></span>
    </span>)

    while (true) {
      const job = await invokeCheckOpenCodeJob(queued.jobId)
      if (job.status === 'active' || job.status === 'completed' || job.status === 'failed' || job.status === 'cancelled') {
        onQueuedChange?.(false)
        onQueuedSymbol?.(<div className="size-6 animate-spin rounded-full
                  border-4 border-gray-300 border-t-blue-300 dark:border-gray-500 dark:border-t-blue-300" />)
        
      }
      if (job.status === 'failed' || job.status === 'cancelled') {
        const message = typeof job.error === 'object' && job.error !== null && 'message' in job.error
          ? String(job.error.message)
          : typeof job.error === 'string' ? job.error : `OpenCode job ${job.status}.`
        throw new Error(message)
      }
      if (job.status === 'completed') {

        const output = job.output
        if (typeof output !== 'object' || output === null
          || !('text' in output) || typeof output.text !== 'string'
          || !('sessionId' in output) || typeof output.sessionId !== 'string'
          || !('toolCalls' in output) || !Array.isArray(output.toolCalls)) {
          throw new Error('The OpenCode worker returned an unexpected result.')
        }
        const toolCalls = output.toolCalls as ToolCall[]
        const trace = 'trace' in output && Array.isArray(output.trace) ? output.trace as TracePart[] : [
          ...toolCalls.map((call) => ({ ...call, type: 'tool' as const })),
          { type: 'text' as const, text: output.text },
        ]
        return {
          text: output.text,
          sessionId: output.sessionId,
          toolCalls,
          trace,
          persisted: 'persisted' in output && typeof output.persisted === 'boolean' ? output.persisted : undefined,
          persistenceError: 'persistenceError' in output && typeof output.persistenceError === 'string' ? output.persistenceError : undefined,
          collectionResult: 'collectionResult' in output ? output.collectionResult as InvokeResponse['collectionResult'] : undefined,
        }
      }
      await new Promise((resolve) => window.setTimeout(resolve, 1200))
    }
  } catch (error) {
    console.error("Failed to queue opencode job")
    throw new Error("Failed to queue opencode job")
  }
}


