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
                overflow-clip bg-[#10131b] text-[#eef0f6]"
            data-theme={theme}
            id="top2"
        >
            {/* Parallax background */}
            <div
                ref={background}
                aria-hidden="true"
                className="absolute inset-0 -top-full
                    bg-[radial-gradient(ellipse_at_15%_15%,rgba(249,115,22,0.6)_0%,transparent_20%),radial-gradient(ellipse_at_85%_65%,rgba(249,115,22,0.6)_0%,transparent_15%),linear-gradient(130deg,#f97316_0%,#ec4899_30%,#9333ea_60%,#ec4899_85%,#f97316_100%)] bg-[length:100%_50%]
                    will-change-transform pointer-events-none"
            />

            
            <div className="site-shell relative z-10 mx-auto
                max-w-[1440px] px-4 sm:px-6 lg:px-[38px]">
                    {children}
            </div>
        </div>
            
    );
}