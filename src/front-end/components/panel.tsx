import type { ReactNode } from "react";
import { twMerge } from "tailwind-merge";

interface PanelProps {
    children: ReactNode;
    className?: string;
    id?: string
}

export function Panel({ children, className='', id }: PanelProps) {
    return (
        <section className={twMerge(
                `w-full mx-auto mt-2 mb-2
                bg-white/10 backdrop-blur-[13px]
                rounded-[10px] border border-gray-200/30
                dark:border-[#333938]/30
                shadow-[0_0_50px_10px_rgba(0,0,0,0.15)]
                overflow-hidden dark:bg-[rgba(32,36,36)]/50 backdrop-blur-md`,
                className
            )}
            
            id={id}
            >
            {children}
        </section>
    );
}

export function PanelHeader({ children, className='' }: { children: ReactNode, className?: string }) {
    return (
        <div className={twMerge(`flex items-center gap-4 px-6 py-4
                border-b border-gray-200 dark:border-[#34334d]/30 ${className}`)}>
                {children}

        </div>
    )
}

export function PanelHeaderh2({ children, className }: { children: ReactNode, className?:string }) {
    return (
        <h2 className={twMerge(`text-2xl font-semibold text-gray-900 dark:text-[#ecebff] font-sans ${className}`)}>
                {children}
        </h2>
    )
}

export function SmallPanelBox({ children }: { children: ReactNode } ) {
    return (
        <div className="bg-[linear-gradient(100deg,#7295f0_0%,#8a7bec_52%,#b07be5_100%)] p-3 rounded-xl ">
                    {children}
        </div>
    )
}

