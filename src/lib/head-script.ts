import { palette } from "@/config/palette";

/**
 * Runs before first paint. Applies the saved theme so the page never flashes,
 * colours the browser's own bar to match (lib/theme.ts changes both later),
 * and decides whether to play the logo reveal: once per session, on the
 * homepage, and never when the visitor prefers reduced motion. Any key press,
 * tap or scroll ends the reveal early.
 */
export const THEME_KEY = "afsaira-theme";

export const headScript = `(function(){var d=document.documentElement;
try{if(localStorage.getItem("${THEME_KEY}")==="dark")d.dataset.theme="dark"}catch(e){}
var m=document.createElement("meta");m.name="theme-color";m.content=d.dataset.theme?"${palette.aubergine}":"${palette.ivory}";document.head.append(m);
try{if(location.pathname==="/"&&!location.hash&&!sessionStorage.getItem("afsaira-intro")&&!matchMedia("(prefers-reduced-motion: reduce)").matches){
sessionStorage.setItem("afsaira-intro","1");d.dataset.intro="play";
var t=["pointerdown","keydown","wheel","touchmove"],end=function(){delete d.dataset.intro;t.forEach(function(n){removeEventListener(n,end)})};
t.forEach(function(n){addEventListener(n,end,{passive:true})});setTimeout(end,4200)}}catch(e){}})()`;
