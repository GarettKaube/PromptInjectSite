import type { ReactNode } from "react";

type Theme = 'light' | 'dark'


interface ParralaxPageProps {
    theme: Theme;
    background: React.RefObject<HTMLDivElement | null>
    children: ReactNode 
    className?: string;
}

export function ParralaxPage({theme, background, children , className=''}: ParralaxPageProps) {
    return (
        <div
            className="app-root home-page relative min-h-screen
                overflow-clip bg-[#10131b] text-[#eef0f6] [overflow-anchor:none]"
            data-theme={theme}
            id="top2"
        >
            {/* Parallax background */}
            <div
                ref={background}
                aria-hidden="true"
                className="absolute inset-0 -top-full
                    bg-[radial-gradient(ellipse_at_5%_10%,rgba(255,125,20,0.95)_0%,transparent_40%),radial-gradient(ellipse_at_95%_75%,rgba(249,115,22,0.85)_0%,transparent_35%),linear-gradient(155deg,#f97316_0%,#ec4899_25%,#7e22ce_55%,#db2777_80%,#f97316_100%)]
                    lg:bg-[radial-gradient(ellipse_at_15%_15%,rgba(249,115,22,0.6)_0%,transparent_20%),radial-gradient(ellipse_at_85%_65%,rgba(249,115,22,0.6)_0%,transparent_15%),linear-gradient(130deg,#f97316_0%,#ec4899_30%,#9333ea_60%,#ec4899_85%,#f97316_100%)]
                    will-change-transform pointer-events-none
                    bg-[length:100%_100%]
                    md:bg-[length:100%_50%]
                    dark:bg-[#070b19]
                    dark:bg-[radial-gradient(ellipse_at_15%_20%,#4338ca_0%,transparent_45%),radial-gradient(ellipse_at_85%_25%,#a21caf_0%,transparent_40%),radial-gradient(ellipse_at_50%_55%,#6d28d9_0%,transparent_50%),radial-gradient(ellipse_at_10%_85%,#0891b2_0%,transparent_40%),radial-gradient(ellipse_at_90%_90%,#be185d_0%,transparent_40%)]
                    dark:bg-[length:100%_50%]
                    bg-repeat
                    "
            />

            
            <div className="site-shell relative z-10 mx-auto
                max-w-[1440px] px-4 sm:px-6 lg:px-[38px]">
                    {children}
            </div>
        </div>
            
    );
}