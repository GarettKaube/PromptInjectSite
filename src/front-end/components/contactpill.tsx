import { useState, type ReactNode} from "react";

export function ContactInfoPill({className:string = ""}) {
    const [copied, setCopied] = useState(false)
    return (
        <button className="bg-[linear-gradient(151deg,#f97316_0%,#ec4899_38%,#9333ea_100%)]
        px-2 py-1 lg:h-8  rounded-2xl  flex lg:flex-row items-center justify-center 
        " onClick={() => {
            navigator.clipboard.writeText("garett.kaube@ucalgary.ca")
            setCopied(!copied)
            setTimeout(() => {
                setCopied(false);
            }, 2000)
            
            }}>
            {!copied ? <p className="text-white   flex items-center justify-center gap-1 text-xs">Contact:  <p className="text-xs">garett.kaube@ucalgary.ca</p></p> : 
                <p className="text-white font-sans flex items-center justify-center gap-2 text-xs">Email has been Copied!</p>
            }
            
        </button>
    )
}

