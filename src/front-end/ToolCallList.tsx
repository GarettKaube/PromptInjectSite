import type { TracePart, ToolCall } from './InvokeRequest'
import { useState } from 'react'
import { SquareCode, SquareChartGantt } from 'lucide-react'

import ReactMarkdown from 'react-markdown'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'

interface ToolCallListProps {
  calls: ToolCall[]
  trace?: TracePart[]
}

export function formatInput(input: unknown): string {
  if (typeof input === 'string') return input
  try {
    return JSON.stringify(input, null, 2)
  } catch {
    return String(input)
  }
}

interface OutputBoxProps {
  text: string 
  isopen: boolean
  label: string
}

function OutputBox({text, isopen, label }: OutputBoxProps) {
  const [open, setOpen] = useState(isopen);

  return (
      <div className={`bg-white dark:bg-[#0f0e14]/50  
      rounded-[10px] w-full justify-items-start mt-2 px-2 py-2 ${label ==="Response" ? 'border-3 border-[#99CCFF] not-dark:border-[#5ea7f0]': ''}`}>
          <button onClick={() => setOpen(!open)} className={`${open ? 'border-b pb-2': ''} 
          w-full justify-items-start flex text-md! gap-1 items-center ${label ==="Response" ? 'border-[#99CCFF] not-dark:border-[#7fb9f3]': ''}`}>
              {label ==="Thinking" ? <SquareCode/> : <SquareChartGantt/>}{label}
          </button>

          <div className={`
              grid transition-all duration-300 ease-in-out
              ${open
                  ? "grid-rows-[1fr] opacity-100"
                  : "grid-rows-[0fr] opacity-0"}
          `}>
              <div className="overflow-hidden min-h-0">
                  <div className="p-3">
                      <ReactMarkdown 
                      remarkPlugins={[remarkMath]}
                      rehypePlugins={[rehypeKatex]}
                      >
                        {text}
                      </ReactMarkdown>
                  </div>
              </div>
          </div>
      </div>
  );
}

export function ToolCallList({ calls, trace }: ToolCallListProps) {
  if (trace) return (
    <section className="tool-call-list px-2 py-2" aria-label="OpenCode response trace">
      <div className="tool-call-heading">RESPONSE TRACE <span>{trace.length}</span></div>
      {trace.map((part, index) => part.type === 'tool' ? (
        <details className="tool-call-item" key={`${part.id}-${index}`}>
          <summary><code className='dark:!text-gray-400'>Tool · {part.name}</code><span className={`tool-call-status  ${part.status === 'error' ? 'is-error' : ''} dark:!text-gray-500`}>{part.status}</span></summary>
          <div className="tool-call-detail">
            <strong>Input</strong><pre>{formatInput(part.input)}</pre>
            {part.status && <><strong>Status</strong><pre className={`${part.status === 'error' ? 'text-red-600! font-bold!' : 'text-green-500! font-bold!'}`}>{part.status}</pre></>}
            {part.output && <><strong>Output</strong><pre>{part.output}</pre></>}
            
          </div>
        </details>
      ) : ( <OutputBox text={part.text} label={part.type === 'reasoning' ? 'Thinking' : 'Response'} 
        isopen={part.type === 'text'}/>
        // <details className={`trace-message trace-${part.type}, bg-white `} key={`${part.type}-${index}`} 
        // open={part.type === 'text'}>
        //   <summary>{part.type === 'reasoning' ? 'Thinking' : 'Response'}</summary>
          
        //   <pre>{part.text}</pre>
        // </details>
      ))}
    
    </section>
  )

  return (
    <section className="tool-call-list" aria-label="OpenCode tool calls">
      <div className="tool-call-heading">OPENCODE TOOL CALLS <span>{calls.length}</span></div>
      {calls.length === 0 ? (
        <p className="tool-call-empty">OpenCode did not call any tools for this run.</p>
      ) : calls.map((call, index) => (
        <details className="tool-call-item" key={`${call.id}-${index}`}>
          <summary><code>{call.name}</code><span className={`tool-call-status ${call.status === 'error' ? 'is-error' : ''}`}>{call.status}</span></summary>
          <div className="tool-call-detail">
            <strong>Input</strong>
            <pre>{formatInput(call.input)}</pre>
            {call.output && <><strong>Output</strong><pre>{call.output}</pre></>}
          </div>
        </details>
      ))}
    </section>
  )
}
