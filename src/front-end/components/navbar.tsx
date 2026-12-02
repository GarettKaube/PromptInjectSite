import { ContactInfoPill } from './contactpill.tsx'
import { Link } from "react-router-dom"
import type { Dispatch, SetStateAction } from 'react'
import { Play, Info, RotateCcw, MessageCircleText, 
  SquarePen, Sparkle, Bot, Moon, Sun } from 'lucide-react';
  import { MonitorPlay, BookOpenText} from "lucide-react";
import { FaGithub } from "react-icons/fa";
import { Panel, PanelHeader, PanelHeaderh2, SmallPanelBox }  from '../components/panel'
import { GitHubButton } from "../components/githubbutton"
import { useLocation } from "react-router-dom";


type Theme = 'light' | 'dark'

interface NavBarProps {
    theme: Theme;
    onToggleTheme: (Theme: string) => void
    className?: string;
}

export function NavBar({theme, onToggleTheme, className= ""}: NavBarProps) {
    const location = useLocation();
    
    console.log(location.pathname);
    return (
        <header className="topbar sticky top-0 z-50">
            <nav className="main-nav" aria-label="Main navigation">
            {location.pathname == "/" ?  (<><Link className="active" to="/">Home</Link>
                <Link to="/direct">Direct injection</Link></>):
                (<><Link  to="/">Home</Link>
                <Link className="active" to="/direct">Direct injection</Link></>)
            }
            
            </nav>
            <div className="topbar-right"><ContactInfoPill className={""}/><GitHubButton href="https://github.com/GarettKaube/PromptInjectSite/" /> <button className="theme-toggle" 
            onClick={() => 
                onToggleTheme(theme === 'light' ? 'dark' : 'light')} 
                aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`} 
                title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}>{theme === 'light' ? (<> <Moon size={14}/></>) : (<> <Sun size={14} color='#fff700'/></>)}</button></div>
        </header>
        
    )
}