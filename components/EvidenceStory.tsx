import { useEffect, useRef, useState } from 'react';
import type { Alternative } from '../lib/alternatives';
export function EvidenceStory({option,original}:{option:Alternative;original:string}) {
 const duration=10;const sceneDuration=duration/5;
 const [elapsed,setElapsed]=useState(0);const [playing,setPlaying]=useState(false);const clock=useRef(0);const section=useRef<HTMLElement>(null);const started=useRef(false);
 const scenes=[
 {title:'你的想法',text:original,icon:'quote'},
  {title:'这次怎么走',text:option.plan.checks.freshness==='pass'?`${option.destination} · 参考驾驶 ${(option.plan.legs.reduce((n,l)=>n+l.seconds,0)/3600).toFixed(1)} 小时，最长一天 ${Math.max(0,...option.plan.days.map(d=>option.plan.legs.filter(l=>l.day===d.day).reduce((n,l)=>n+l.seconds,0)/3600)).toFixed(1)} 小时。`:`${option.destination} · 车程待核实。`,icon:'route'},
 {title:'已查与待查',text:(option.plan.checks.driving==='pass'?'参考车程未超限。':option.plan.checks.driving==='fail'?'驾驶超限，需调整。':'车程尚未核实。')+'开放、预约及费用待核实。',icon:'check'},
 {title:'你需要取舍',text:option.cells.tradeoff.split('；').slice(-1)[0],icon:'balance'},
 {title:'依据从哪里来',text:'旧攻略仅作线索，通行信息待核实。',icon:'book'},
 ];
 useEffect(()=>{const observer=new IntersectionObserver(entries=>{if(entries[0]?.isIntersecting&&!started.current){started.current=true;if(!matchMedia('(prefers-reduced-motion: reduce)').matches)setPlaying(true);}},{threshold:.5});if(section.current)observer.observe(section.current);return()=>observer.disconnect();},[]);
 useEffect(()=>{if(!playing)return;clock.current=performance.now();const timer=setInterval(()=>{const now=performance.now();const delta=(now-clock.current)/1000;clock.current=now;setElapsed(t=>Math.min(duration,t+delta));},100);return()=>clearInterval(timer);},[playing]);
 useEffect(()=>{if(elapsed>=duration)setPlaying(false);},[elapsed]);
 useEffect(()=>{const hide=()=>{if(document.hidden)setPlaying(false);};document.addEventListener('visibilitychange',hide);return()=>document.removeEventListener('visibilitychange',hide);},[]);
 const index=Math.min(4,Math.floor(elapsed/sceneDuration));const scene=scenes[index];
 return <section ref={section} className="evidence-story" aria-label="10秒依据动画"><div className="evidence-stage" key={index}><svg viewBox="0 0 320 130" aria-hidden="true"><circle cx="160" cy="65" r="52" fill={['#e5ebe6','#e2e9ee','#e4ece5','#ece8e0','#e6e8e3','#e9e4d9'][index]}/><g fill="none" stroke="#607568" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">{scene.icon==='route'?<><path d="M80 90 Q120 10 160 65 T240 40" strokeDasharray="6 7"/><circle cx="80" cy="90" r="6"/><circle cx="240" cy="40" r="6"/></>:scene.icon==='check'?<><path d="m138 65 15 15 30-33"/><circle cx="160" cy="65" r="32"/></>:scene.icon==='book'?<path d="M125 39h25l10 6 10-6h25v53h-25l-10 6-10-6h-25ZM160 45v53"/>:scene.icon==='balance'?<path d="M160 30v70M130 45h60M135 45l-15 30h30Zm50 0-15 30h30ZM143 100h34"/>:scene.icon==='sun'?<><circle cx="160" cy="59" r="21"/><path d="M112 98q48-35 96 0M160 22v-8M123 32l-6-6M197 32l6-6"/></>:<path d="M140 45q-20 0-20 25h20v-20M185 45q-20 0-20 25h20v-20"/>}</g></svg><p>{scene.text.length>150?scene.text.slice(0,150)+'…':scene.text}</p></div><div className="evidence-min-controls"><button type="button" aria-label={playing?'暂停依据动画':elapsed>=duration?'重播依据动画':'播放依据动画'} onClick={()=>{if(elapsed>=duration)setElapsed(0);setPlaying(!playing);}}>{playing?'Ⅱ':elapsed>=duration?'↻':'▷'}</button><progress aria-label="依据播放进度" value={elapsed} max={duration}/></div></section>;
}
