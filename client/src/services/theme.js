export function initialTheme(){
 try{const saved=localStorage.getItem('rayeva-theme');if(saved==='dark'||saved==='light')return saved;}catch{/* system default */}
 return window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';
}
export function applyTheme(theme){
 document.documentElement.dataset.rayevaTheme=theme;
 try{localStorage.setItem('rayeva-theme',theme);}catch{/* tab only */}
}
