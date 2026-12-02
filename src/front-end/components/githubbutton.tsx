import { FaGithub } from "react-icons/fa";
import type { ReactNode } from "react";

interface GithubLinkProps {
    href: string;
    className?: string;
}

export function GitHubButton({href, className = ""
} : GithubLinkProps) {
    return (
        <section className="bg-white dark:bg-[#1b202b] mx-auto px-1 py-1 border
         border-[#dce2d8] dark:border-[#343c4c] hover:border-[#c8d1c5] dark:hover:bg-[#272e3b] 
         dark:hover:border-[#515b6d] overflow-hidden transition-colors rounded-[50px] hover:bg-[#edf1ea]" 
         
         aria-label="GitHub repository">
            <a
                href="https://github.com/GarettKaube/PromptInjectSite/tree/dev"
                target="_blank"
                rel="noopener noreferrer"
                className="text-gray-700 dark:text-gray-300
                        hover:text-black dark:hover:text-white
                        bg-white border-[#dce2d8]"
                aria-label="GitHub repository"
            >
                <FaGithub className="w-6 h-6" />
            </a>
        </section>
        
    )
}