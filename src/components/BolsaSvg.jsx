import { useId } from "react";
import logo from "../assets/logo/logo.png";

function BolsaSvg() {
  const id = useId().replace(/:/g, "");
  return (
    <svg aria-hidden="true" viewBox="0 0 120 140"><defs><linearGradient id={`k${id}`} x1="0" x2="1"><stop stopColor="#b98c58"/><stop offset=".25" stopColor="#d8b07c"/><stop offset="1" stopColor="#bd905d"/></linearGradient>
<filter id={`r${id}`}><feTurbulence baseFrequency=".8" numOctaves="3"/><feColorMatrix values="0 0 0 0 .35 0 0 0 0 .22 0 0 0 0 .1 0 0 0 .22 0"/><feComposite in2="SourceGraphic" operator="in"/></filter></defs>
<ellipse cx="62" cy="134" rx="52" ry="5" fill="#0005"/>
<path d="M45 30C45 4 79 4 79 30" fill="none" stroke="#6e4a27" strokeWidth="3.5"/>
<path d="M92 26L108 34 104 126 92 132Z" fill="#8f673d"/><path d="M92 26L100 80 108 34M100 80L104 126M100 80L92 132" fill="none" stroke="#6e4a27" strokeWidth=".8"/>
<path d="M16 26H92V132H14Z" fill={`url(#k${id})`}/><path d="M16 26H92V132H14Z" filter={`url(#r${id})`}/>
<path d="M16 26l5-5 6 5 6-5 6 5 6-5 6 5 6-5 6 5 6-5 6 5 6-5 6 5 6-5 5 5Z" fill="#d8b07c"/>
<path d="M16 40H92" stroke="#8f673d" strokeWidth="1"/><path d="M16 41H92" stroke="#ecd0a5" strokeWidth="1"/><path d="M15 118L92 112" stroke="#a87c4a" strokeWidth=".8"/>
<path d="M35 34C35 10 69 10 69 34" fill="none" stroke="#8a6137" strokeWidth="4.5" strokeLinecap="round"/>
<circle cx="54" cy="80" r="21" fill="#111"/><image href={logo} x="39" y="65" width="30" height="30"/></svg>
  );
}

export default BolsaSvg;
