import type { ReactNode } from "react";

export function Panel({ children }: { children: ReactNode }) {
    return (
        <section className="w-full mx-auto mt-2 mb-2 bg-white/50 backdrop-blur-[13px] 
            rounded-[10px] border border-gray-200 dark:border-[#333938]
            shadow-[0_0_25px_rgba(0,0,0,0.08)]
            overflow-hidden dark:bg-[rgba(32,36,36)]/50">
            {children}
        </section>
    );
}

export function PanelHeader({ children }: { children: ReactNode }) {
    return (
        <div className="flex items-center gap-4 px-6 py-4
                border-b border-gray-200 dark:border-[#34334d]">
                {children}

        </div>
    )
}

export function PanelHeaderh2({ children }: { children: ReactNode }) {
    return (
        <h2 className="text-2xl font-semibold text-gray-900 dark:text-[#ecebff] font-sans">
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

