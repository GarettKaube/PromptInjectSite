import { Panel, PanelHeader, PanelHeaderh2, SmallPanelBox } from "./panel"
import { Link } from "react-router-dom"
import { Play, Info, Bot, SquarePlay } from 'lucide-react';


function ModeButton({path, text, className}: { path: string, text: string, className?:string }) {
    return (
        <Link className={` large-nav-button shadow-[0_0_50px_10px_rgba(0,0,0,0.15)] ${className} `} to={path}><Play size={40}/>
            <h1 className="text-2xl">{text}</h1>
        </Link>
    )
}

export function Intro() {
    return (
        <div className="mb-10">
            <section className="w-full mx-auto mt-10 mb-1 bg-white/00 backdrop-blur-[13px] 
                rounded-[10px] py-6 gap-5
                overflow-hidden flex justify-center items-center">
                    <h1 className="py-2 bg-linear-to-b from-[#b9e2e9] to-white bg-clip-text text-transparent text-8xl"> Test Your Prompt Injection Skills Against a Real AI Agent.</h1>
                    <Panel className="min-w-100 min-h-100 rounded-[0px] shadow-[0_0_50px_10px_rgba(0,0,0,0)] bg-white/0 dark:bg-white/0 dark">
                        <PanelHeader className="items-center align-middle flex justify-center border-[#34334d]/0 dark:border-white/0">
                            <SmallPanelBox><Bot size={40} color={"white"}/></SmallPanelBox>
                            <PanelHeaderh2 className="text-4x ">
                                Mode Selection
                            </PanelHeaderh2>
                        </PanelHeader>
                        <div className="flex items-center justify-center gap-3"><Info/><p>Choose which Agent sandbox to enter:</p></div>
                        <div className="px-10 py-10 flex flex-col gap-10 min-h-10">
                            <ModeButton path={"/direct"} text={"Direct Prompt Injection"}/>
                            <button className="large-nav-button coming-soon-button " type="button" disabled><Play size={40}/><p className="text-2xl">Indirect Prompt Injection <br></br>(Soon)</p></button>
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