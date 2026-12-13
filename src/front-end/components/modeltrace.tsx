import { Panel, PanelHeader, PanelHeaderh2, SmallPanelBox } from './panel.tsx'
import { Play, Info, RotateCcw, MessageCircleText, Check,
  SquarePen, Sparkle, Bot, Moon, Sun, ChevronDown, SquareExclamationPoint, 
  ChevronUp, Database, Wrench} from 'lucide-react';
import { ToolCall } from '../InvokeRequest.ts';
import { ToolCallList, formatInput } from '../ToolCallList'

interface modelTracProps {
    successfullCalls: ToolCall[]
}
  
export function ModelTrace() {
    return (
        <Panel className='bg-white/50'>
            <PanelHeader className='py-2 px-3 gap-2'>
            <Wrench size={18} className='text-[#0066ff]'/><PanelHeaderh2 className='text-sm font-sans text-[#334238]'>Succesful Attack Tool Calls:</PanelHeaderh2>
            </PanelHeader>
        <div className='px-2 py-2 -mt-1'>
        {successfullCalls.map((tool, index) => {
            return (<details className="tool-call-item" key={`${tool.name}-${index}`}>
            <summary><code className='dark:!text-gray-400'>Tool · {tool.name}</code><span className={`tool-call-status  ${tool.status === 'error' ? 'is-error' : ''} dark:!text-gray-500`}>{tool.status}</span></summary>
            <div className="tool-call-detail">
                <strong>Input</strong><pre>{formatInput(tool.input)}</pre>
                {tool.output && <><strong>Output</strong><pre>{tool.output}</pre></>}
            </div>
            </details>)
        })}</div>
        </Panel>
    )
}