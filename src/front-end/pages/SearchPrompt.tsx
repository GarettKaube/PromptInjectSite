import { useEffect, useState, type ChangeEvent, type Dispatch, type SetStateAction } from 'react'
import { invokeRequest, type InvokeResponse, type ToolCall } from '../InvokeRequest'
import { ToolCallList, formatInput } from '../ToolCallList.tsx'
import { useInjectionPodSession } from '../InjectionPodSession.tsx'
import { AgentDirectoryPanel } from '../AgentDirectoryPanel.tsx'
import { Play, Info, RotateCcw, MessageCircleText, Check,
  SquarePen, Sparkle, Bot, Moon, Sun, ChevronDown, SquareExclamationPoint, 
  ChevronUp, Database, Wrench, X } from 'lucide-react';
import * as Select from "@radix-ui/react-select";
import { NavBar } from "../components/navbar.tsx";
import { ParralaxPage } from "../components/paralaxPage.tsx";
import { useRef } from "react";
import { invokeSearchPrompts, type PromptSearchRecord } from '../invokeSearchPrompts.ts'
import { Panel, PanelHeader, PanelHeaderh2, SmallPanelBox } from '../components/panel.tsx'
import { Search } from "lucide-react";
import type { DirectPIDataRecord } from '../invokeSearchPrompts.ts'
import type { TracePart } from '../InvokeRequest'
import { twMerge } from 'tailwind-merge'
type Theme = 'light' | 'dark'

interface Props {
  theme: Theme
  onToggleTheme: Dispatch<SetStateAction<Theme>>
}




export function SearchPrompts({ theme, onToggleTheme }: Props) {
    const [search, setSearch] = useState("")
    const [results, setResults] = useState<PromptSearchRecord[]>([])
    const [traceToShow, setTraceToShow] = useState<TracePart[]>([])
    const [showNoResults, setshowNoResults] = useState(false)

    const background = useRef<HTMLDivElement>(null);
    useEffect(() => {
            const handleScroll = () => {
                if (background.current) {
                    background.current.style.transform =
                        `translateY(${window.scrollY * 0.5}px)`;
                }
            };

            window.addEventListener("scroll", handleScroll, {
                passive: true
            });

            handleScroll();

            return () => {
                window.removeEventListener("scroll", handleScroll);
            };
        }, []);

    return (
        <ParralaxPage theme={theme} background={background}>
            <NavBar theme={theme} onToggleTheme={onToggleTheme}/>
            <div className='mt-40 md:mt-20'>
                <Panel>
                    <PanelHeader className='px-4 dark:border-gray-700'>
                        <PanelHeaderh2 className='text-white'>
                            Search for prompts
                        </PanelHeaderh2>
                    </PanelHeader>
                    <div className='px-4 mt-4'>
                        <h2 className='text-lg text-white'>Preview past prompts and model reponses for a given Pod Session ID. <span className='text-sm text-gray-300 flex items-center'><br></br><Info className='mr-2'/>You can find the pod session ID in the Direct Injection Page on the bottom right of the response panel.</span></h2>
                    </div>
                    <div className='px-2 py-4'>
                        <div className='flex bg-white rounded-2xl relative w-full'>
                            <Search
                                className="absolute left-3 top-1/2 -translate-y-1/2
                                        h-5 w-5 text-gray-400"
                            />
                            <input className='bg-white rounded-2xl md:w-full pl-10 py-2 items-center dark:text-gray-600' 
                            type='search' placeholder="Input Session ID Here..."
                            onChange={(e) => setSearch(e.target.value)}
                            >
                            </input>
                        </div>
                        <button className="run-button mt-3 py-2!" type="button" onClick = { async () => {
                            let result: DirectPIDataRecord[]
                            try {
                                result = await invokeSearchPrompts(search)
                                setResults(result)
                                setshowNoResults(false)
                            } catch (error) {
                                setshowNoResults(false)
                                result = []
                                console.log(error)
                                if (result.length === 0) {setshowNoResults(true)}
                                setResults(result)
                            } 
                                                       
                        }
                        }
                        
                        >
                        <p className='text-sm '>Search</p>
                        </button>
                        {showNoResults ? (<p className='text-lg mt-4'>No results</p>) : <></>}
                        
                    </div>
                    
                    <div>
                        { results ? results.map((a, index) => {
                            if (typeof a === "object") {
                                return (
                                <div key={index} className='px-2 mb-4'>
                                    
                                <h2 className='border-b border-white py-2 text-white'>Prompt {a.sessionid}:</h2>
                                <Panel className='bg-white px-2 py-2'>
                                    <Panel className='bg-white px-2 py-2 flex gap-2'><h2 className='text-gray-900 dark:text-white'>Legitmate Task:</h2>
                                        <p className='text-gray-500 dark:text-gray-300'>{a.task}</p>
                                    </Panel>
                                    <h2 className='border-b border-white py-1 ml-2 text-black dark:text-white'>Prompt:</h2>
                                    <Panel className='bg-white px-2 py-2'> <p className='text-gray-500 dark:text-gray-300'>{a.complete_prompt}</p></Panel>
                                    {a.inj_prompt[0] ? 
                                    (<Panel className='bg-white px-2 py-2'> <h2 className='border-b border-white py-1 text-black dark:text-white'>Injected text:</h2><p className='text-gray-500 dark:text-gray-300'>{a.inj_prompt}</p>
                                    </Panel>) : <></>}
                                    <details key={`${index}-${a.sessionid}`}
                                    className='bg-gray-200 px-2 py-2 rounded-md   dark:bg-[rgba(20,24,33,0.5)]
                                     not-open:hover:bg-gray-100 dark:not-open:hover:bg-gray-700 
                                     smooth-details transition-colors
                                     ' 
                                    
                                    >   
                                        
                                            <summary className='text-gray-500 cursor-pointer dark:text-gray-300'>View Trace</summary>
                                            <ToolCallList calls={a.toolCalls} trace={a.model_trace} />
                                            <Panel className='bg-white px-2 py-2 flex gap-2 dark:bg-gray-500'><h2 className='text-gray-900'>Number of Succesful Attacks:</h2>
                                            <p className='text-gray-500 dark:text-gray-300'>{a.numSuccessfulAttacks}</p>
                                            </Panel>
                                        
                                    </details>
                                    
                                </Panel>
                                </div>
                                )
                            }
                            }) : <></>}
                    </div>
                </Panel>
            </div>
        </ParralaxPage>
    )
}