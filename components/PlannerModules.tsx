import type { ParsedIntent, CheckedPlan } from '../lib/services';
import { CorpusSearch } from './CorpusSearch';
import { useRef, useState } from 'react';
import { validateTrip } from '../lib/planner';
import type { Intent, Plan, Place, Preference, TripInput } from '../lib/planner';
export function IntentModule({trip,change,submit,busy=false}:{trip:TripInput;change:(t:TripInput)=>void;intent:Intent|null;confirm:()=>void;submit:()=>void;busy?:boolean}) {
  const composing=useRef(false);
  const recognition=useRef<any>(null);
  const swipeStart=useRef<number|null>(null);
  const [listening,setListening]=useState(false);
  const [dragProgress,setDragProgress]=useState(0);
  const [voiceMessage,setVoiceMessage]=useState('');
  function voice(){
    const Speech=(window as any).SpeechRecognition||(window as any).webkitSpeechRecognition;
    if(!Speech){setVoiceMessage('此浏览器暂不支持语音输入，可直接键入想法。');return;}
    setVoiceMessage('');
    if(listening){recognition.current?.stop();setListening(false);return;}
    const rec=new Speech();recognition.current=rec;rec.lang='zh-CN';rec.continuous=false;rec.interimResults=false;
    rec.onresult=(event:any)=>{const said=event.results?.[0]?.[0]?.transcript||'';if(said)change({...trip,thought:Array.from((trip.thought+said).trim()).slice(0,20).join('')});};
    rec.onend=()=>setListening(false);rec.onerror=()=>setListening(false);setListening(true);rec.start();
  }
  const hasThought=Boolean(trip.thought.trim());
  return <section className="v2-panel intent-panel" aria-label="度假对话"><form onSubmit={e=>e.preventDefault()}>
    <div className="v2-composer stone-composer"><div className="thought-heading"><label className="v2-thought-label" htmlFor="vacation-thought">想法</label><output aria-label="字数">{Array.from(trip.thought).length} / 20</output></div>
    <div className={'stone-shell glass-shell'+(hasThought?' is-ready':'')}><textarea placeholder="想法" id="vacation-thought" aria-label="想法" value={trip.thought} onCompositionStart={()=>{composing.current=true;}} onCompositionEnd={e=>{composing.current=false;change({...trip,thought:Array.from(e.currentTarget.value).slice(0,20).join('')});}} onChange={e=>change({...trip,thought:composing.current?e.target.value:Array.from(e.target.value).slice(0,20).join('')})}/>
    <button className={'voice-input'+(listening?' is-listening':'')+(hasThought?' is-slide-ready':'')+(dragProgress?' is-dragging':'')} style={hasThought?{transform:`translateX(calc(-50% + ${dragProgress}px))`}:undefined} type="button" aria-label={hasThought?'向右拖动生成方案和地图':listening?'停止语音输入':'语音输入想法'} disabled={busy} onPointerDown={e=>{if(!hasThought)return;swipeStart.current=e.clientX;e.currentTarget.setPointerCapture(e.pointerId);}} onPointerMove={e=>{if(swipeStart.current!==null)setDragProgress(Math.max(0,Math.min(170,e.clientX-swipeStart.current)));}} onPointerUp={e=>{if(swipeStart.current!==null&&e.clientX-swipeStart.current>96)submit();swipeStart.current=null;setDragProgress(0);}} onPointerCancel={()=>{swipeStart.current=null;setDragProgress(0);}} onClick={e=>{if(hasThought){e.preventDefault();return;}voice();}}><span aria-hidden="true">{busy?'·':hasThought?'→':listening?'◼':<svg viewBox="0 0 24 24" focusable="false"><rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3m-4 0h8"/></svg>}</span></button>{voiceMessage&&<p className="voice-message" role="status">{voiceMessage}</p>}
    </div>
    </div>
    </form></section>;
}
export function KnowledgeModule({query,change}:{query:string;change:(q:string)=>void}) {
  return <section className="v2-knowledge"><h2>随心选一处</h2><input aria-label="搜索资料候选" type="search" value={query} onChange={e=>change(e.target.value)} placeholder="搜索地点或资料关键词"/><CorpusSearch query={query}/></section>;
}
export function SelectionModule({places,selected,toggle,build}:{places:Place[];selected:string[];toggle:(id:string)=>void;build:()=>void}) {
  return <section aria-label="选择地点"><div className="v2-candidates">{places.map(p=><article key={p.id} className={selected.includes(p.id)?'v2-place is-selected':'v2-place'}><label className="v2-pick"><input type="checkbox" checked={selected.includes(p.id)} onChange={()=>toggle(p.id)}/><strong>{p.name}</strong></label><details><summary>了解这里</summary><p>{p.opportunity}</p><p>{p.burden}</p><p>资料待核实：{p.evidence.sourceId} · {p.evidence.title} · 第 {p.evidence.page} 页</p></details></article>)}</div>{!places.length&&<p>暂时没有匹配的地方。</p>}<div className="v2-action"><span>已选 {selected.length} 处</span><button className="v2-primary" disabled={!selected.length} onClick={build}>看看安排</button></div></section>;
}
export function FeasibilityModule({plan}:{plan:Plan}) {
  return <section className="v2-check"><h2>{plan.status==='provisional'?'还需要核对':plan.status==='infeasible'?'需要调整安排':'还缺一些信息'}</h2><ul>{plan.issues.map(i=><li key={i}>{i}</li>)}</ul>{plan.status==='provisional'&&<p>以下为待核实草案；入口、接驳、停留时间和当期通行条件仍需确认。</p>}</section>;
}
export function ResultsModule({plan,copy,save,adjust}:{plan:Plan;copy:()=>void;save:()=>void;adjust:()=>void}) {
  if(!plan.days.length)return null;
  return <section className="v2-panel"><div className="v2-result-head"><h2>你的度假草案</h2><span>待核实</span></div><p>{plan.summary}</p>{(plan as CheckedPlan).explanation?.map(s=><p key={s}>{s}</p>)}<ol className="v2-days">{plan.days.map(d=><li key={d.day}><span>第 {d.day} 天</span><h3>{d.stops.join(' → ')}</h3><p>{d.note}</p></li>)}</ol><div className="v2-actions"><button onClick={adjust}>调整</button><button onClick={copy}>复制</button><button onClick={save}>保存到本机</button></div></section>;
}
