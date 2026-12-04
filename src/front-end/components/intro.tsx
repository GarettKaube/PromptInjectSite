import { Panel, PanelHeader, PanelHeaderh2, SmallPanelBox } from "./panel"
import { Link } from "react-router-dom"
import { Play, Info, Bot, SquarePlay, Lock, HeartPulse, Circle} from 'lucide-react';
import { FaPlay, FaArrowRight } from "react-icons/fa";
import { useEffect, useRef, type ReactNode } from "react";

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
                    {disabled ? <Lock className="text-xl shrink-0"/> : <FaPlay className="size-4 md:size-10 lg:size-8 text-xs lg:text-xl shrink-0" />}

                    <div className="flex-1 text-left">
                        <p className="text-xs lg:text-xl font-semibold text-black">
                            {text}
                        </p>

                        <p className="text-xs lg:text-sm font-normal text-gray-300">
                            {subtext}
                        </p>
                    </div>

                    <FaArrowRight />
                </button>
            </Link>
    )
}

export function Intro({ ollama_status }: {ollama_status: boolean}) {
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleScroll = () => {
            if (ref.current) {
                ref.current.style.transform =
                    `translateY(${window.scrollY * 0.3}px)`;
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
        <div className="lg:mb-10 md:min-h-[calc(100dvh-56px)] ] md:-mt-9
             items-center justify-center grid w-full mt-10 mb-10"  ref={ref}>
            
            <section className="w-full mt-0 lg:mb-1 bg-white/00 backdrop-blur-[13px] 
                rounded-[10px] lg:py-6 gap-5 
                overflow-hidden flex flex-col lg:flex-row justify-center items-center
                ">
                    <div className="grid gap-2 md:gap-5">
                        <h1 className="lg:py-2 
                        bg-linear-to-b from-[#b9e2e9] to-white bg-clip-text text-transparent text-2xl  lg:text-8xl 
                        "> Test Your Prompt Injection Skills Against a Real AI Agent.</h1>
                        <div className="flex lg:flex-row gap-5">
                            <button className="
                            flex items-center lg:gap-2 border border-gray-500  max-w-30 lg:max-w-44 px-1 py-1
                            lg:px-3 lg:py-2 dark:border-white
                            
                            " onClick={() => {
                                    document.getElementById("about")?.scrollIntoView({
                                        behavior: "smooth",
                                        block: "start"
                                    });
                                }}>
                                <Info className="size-4 md:size-10 lg:size-8 text-gray-900 dark:text-white"/>
                                <p className="text-xs text-gray-900 dark:text-white">Learn about it</p>
                            </button>
                            <button className="flex items-center max-w-30 lg:gap-2 border border-gray-500 dark:border-white  lg:max-w-44 px-1
                            lg:px-3 lg:py-2" onClick={() => {
                                    document.getElementById("demo")?.scrollIntoView({
                                        behavior: "smooth",
                                        block: "start"
                                    });
                                }}>
                                <SquarePlay className="size-4 md:size-10 lg:size-8 text-gray-900 dark:text-white"/>
                                <p className="text-xs text-gray-900 dark:text-white">Watch the demo</p>
                            </button>
                            
                        </div>
                    </div>
                    <div className="grid md:order-1">
                        <Panel className="rounded-[20px] w-max shadow-[0_0_50px_10px_rgba(0,0,0,0)] bg-white/0 dark:bg-white/0 border-gray-50/30 dark:border-gray-50/30">
                            <PanelHeader className="items-center align-middle flex justify-center border-[#34334d]/0 dark:border-white/0">
                                <SmallPanelBox ><Bot className="size-5 md:size-8 lg:size-6" color={"white"}/></SmallPanelBox>
                                <PanelHeaderh2 className=" text-sm lg:text-4x text-white">
                                    Mode Selection
                                </PanelHeaderh2>
                            </PanelHeader>
                            <div className="flex items-center justify-center text-sm text-gray-300"><p>Choose which Agent sandbox to enter:</p></div>
                            <div className="px-4 py-4 flex flex-col min-h-10 gap-3">
                                <ModeButton text={"Direct Prompt Injection"} path={"/direct"} subtext={"Manipulate the agent's input prompt"} disabled={false}/>
                                <ModeButton text={"Indirect Prompt Injection"} path={"/direct"} subtext={"Coming soon"} disabled={true}/>
                            </div>
                        
                        </Panel>

                        <Panel className="min-h-20 rounded-[20px] shadow-[0_0_50px_10px_rgba(0,0,0,0)] bg-white/0 dark:bg-white/0 border-gray-50/30 dark:border-gray-50/30
                        order-3">
                            <PanelHeader className="items-center align-middle flex justify-center border-[#34334d]/0 dark:border-white/0">
                                <SmallPanelBox><HeartPulse className="size-5 md:size-8 lg:size-6" color={"white"}/></SmallPanelBox>
                                <PanelHeaderh2 className="text-sm lg:text-4x text-white">
                                    Server Health
                                </PanelHeaderh2>
                            </PanelHeader>
                            <div className="mb-4">
                                <div className="flex items-center justify-center gap-6 text-gray-300">
                                <h1>Ollama Health:</h1>
                                <Circle
                                    size={20}
                                    className={ 
                                            ollama_status
                                            ? "fill-green-500 text-green-50"
                                            : "fill-red-500 text-red-500"
                                        }
                                    stroke="none"
                                    />
                                </div>
                            </div>
                        </Panel>
                    </div>
                
            </section>
 
            
        </div>
    )
}