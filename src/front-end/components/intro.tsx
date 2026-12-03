import { Panel, PanelHeader, PanelHeaderh2, SmallPanelBox } from "./panel"
import { Link } from "react-router-dom"
import { Play, Info, Bot, SquarePlay, Lock} from 'lucide-react';
import { FaPlay, FaArrowRight } from "react-icons/fa";

function ModeButton({path, text, subtext, disabled=false, className}: { path: string, text: string, subtext:string, 
    disabled:boolean, className?:string }) {
    return (
        <Link 
             to={path}>
                <button className={`
                w-full flex items-center gap-4
                px-5 py-4
                rounded-xl
                bg-white/15 backdrop-blur-md
                border border-white/30
                text-white
                shadow-lg
                cursor-pointer
                transition-all duration-200
                hover:bg-white/25
                hover:border-white/60
                hover:-translate-y-1
                hover:shadow-xl
                active:scale-[0.98]
                disabled:opacity-40
                disabled:cursor-not-allowed
                disabled:hover:translate-y-0 ${className}`} disabled={disabled}>
                    {disabled ? <Lock className="text-xl shrink-0"/> : <FaPlay className="text-xl shrink-0" />}

                    <div className="flex-1 text-left">
                        <p className="text-xl font-semibold text-black">
                            {text}
                        </p>

                        <p className="text-sm font-normal text-gray-300">
                            {subtext}
                        </p>
                    </div>

                    <FaArrowRight />
                </button>
            </Link>
    )
}

export function Intro() {
    return (
        <div className="mb-10 min-h-[calc(100dvh-56px)]
             items-center justify-center grid">
            
            <section className="w-full mx-auto mt-10 mb-1 bg-white/00 backdrop-blur-[13px] 
                rounded-[10px] py-6 gap-5 
                overflow-hidden flex justify-center items-center">
                    <h1 className="py-2 bg-linear-to-b from-[#b9e2e9] to-white bg-clip-text text-transparent text-8xl text-"> Test Your Prompt Injection Skills Against a Real AI Agent.</h1>
                    <Panel className="min-w-100 min-h-100 rounded-[20px] shadow-[0_0_50px_10px_rgba(0,0,0,0)] bg-white/0 dark:bg-white/0 border-gray-50/60 dark:border-gray-50/30">
                        <PanelHeader className="items-center align-middle flex justify-center border-[#34334d]/0 dark:border-white/0">
                            <SmallPanelBox><Bot size={40} color={"white"}/></SmallPanelBox>
                            <PanelHeaderh2 className="text-4x text-white">
                                Mode Selection
                            </PanelHeaderh2>
                        </PanelHeader>
                        <div className="flex items-center justify-center gap-3 text-sm text-gray-300"><p>Choose which Agent sandbox to enter:</p></div>
                        <div className="px-10 py-10 flex flex-col gap-10 min-h-10">
                            <ModeButton text={"Direct Prompt Injection"} path={"/direct"} subtext={"Manipulate the agent's input prompt"} disabled={false}/>
                            <ModeButton text={"Indirect Prompt Injection"} path={"/direct"} subtext={"Coming soon"} disabled={true}/>
                        </div>
                     
                    </Panel>
                
            </section>
            <div className="flex gap-5">
                <button className="flex gap-2 border max-w-44 px-3 py-2 " onClick={() => {
                        document.getElementById("about")?.scrollIntoView({
                            behavior: "smooth",
                            block: "start"
                        });
                    }}>
                    <Info/><p>Learn about it</p>
                </button>
                <button className="flex gap-2 border max-w-50 px-3 py-2 " onClick={() => {
                        document.getElementById("demo")?.scrollIntoView({
                            behavior: "smooth",
                            block: "start"
                        });
                    }}>
                    <SquarePlay/><p>Watch the demo</p>
                </button>
            </div>
        </div>
    )
}