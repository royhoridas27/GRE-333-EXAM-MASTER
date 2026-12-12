import {useEffect,useState} from 'react';
export default function useTheme(){const [theme,setTheme]=useState(()=>localStorage.getItem('vm-theme')||'light');useEffect(()=>{document.documentElement.dataset.theme=theme;localStorage.setItem('vm-theme',theme);},[theme]);return [theme,setTheme];}
