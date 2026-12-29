import {useState,useEffect} from 'react';
import {Sun,Moon} from 'lucide-react';
import {initialTheme,applyTheme} from '../services/theme';
export default function ThemeToggle(){
 const [theme,setTheme]=useState(initialTheme);
 useEffect(()=>{applyTheme(theme);},[theme]);
 return <button type="button" className="shop-theme-toggle" aria-label={theme==='dark'?'Switch to light mode':'Switch to dark mode'} title={theme==='dark'?'Light mode':'Dark mode'} onClick={()=>setTheme(t=>t==='dark'?'light':'dark')}>{theme==='dark'?<Sun size={19}/>:<Moon size={19}/>}</button>;
}
