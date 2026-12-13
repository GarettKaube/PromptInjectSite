import { ContactInfoPill } from './contactpill.tsx'
import { Link } from "react-router-dom"
import "@fontsource/sora/700.css";
import { Moon, Sun } from 'lucide-react';


import { GitHubButton } from "../components/githubbutton"
import { useLocation } from "react-router-dom";


type Theme = 'light' | 'dark'

interface NavBarProps {
    theme: Theme;
    onToggleTheme: (Theme: string) => void
    className?: string;
}

function setActive(location: string) {
    if (location == "/") {
        return (
            <><Link className="active " to="/">Home</Link>
            <Link to="/direct">Direct injection</Link>
            <Link to="/searchprompts">Prompt Search</Link></>
        )
    }
    if (location == "/direct") {
        return (
            <><Link to="/">Home</Link>
            <Link className="active" to="/direct">Direct injection</Link>
            <Link to="/searchprompts">Prompt Search</Link></>
        )
    } else {
        return (
            <><Link to="/">Home</Link>
            <Link to="/direct">Direct injection</Link>
            <Link className="active" to="/searchprompts">Prompt Search</Link></>
        )
    }
}

export function NavBar({theme, onToggleTheme, className= ""}: NavBarProps) {
    const location = useLocation();
    
    console.log(location.pathname);
    return (
        <header className="topbar  flex flex-col lg:flex-row  backdrop-blur-md ">
            
            <nav className="main-nav justify-center! items-center" aria-label="Main navigation">
                <h1 className="text-white font-extrabold font-['Sora'] mr-6 border px-1  text-xs md:text-xl flex">Agent<p className=' text-blue-100  '>Override</p></h1>
                {setActive(location.pathname)
                }
            
            </nav>
            <div className="topbar-right "><ContactInfoPill className={""}/><GitHubButton href="https://github.com/GarettKaube/PromptInjectSite/" /> <button className="theme-toggle" 
            onClick={() => 
                onToggleTheme(theme === 'light' ? 'dark' : 'light')} 
                aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`} 
                title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}>{theme === 'light' ? (<> <Moon size={18}/></>) : (<> <Sun size={18} color='#fff700'/></>)}</button></div>
        </header>
        
    )
}