import type { ParsedIntent, CheckedPlan } from '../lib/services';
import { intentCategories } from '../lib/intentCategories';
import { previewTopics } from '../lib/topicPreview';
import { CorpusSearch } from './CorpusSearch';
import { useRef } from 'react';
import { validateTrip } from '../lib/planner';
import type { Intent, Plan, Place, Preference, TripInput } from '../lib/planner';
export function IntentModule({trip,change,submit,busy=false}:{trip:TripInput;change:(t:TripInput)=>void;intent:Intent|null;confirm:()=>void;submit:()=>void;busy?:boolean}) {
  const composing=useRef(false);
  const topics=previewTopics(trip.thought).filter(t=>t.evidence.length);
  return <section className="v2-panel intent-panel" aria-label="度假对话"><form onSubmit={e=>{e.preventDefault();submit();}}>
    <div className="v2-composer stone-composer"><div className="thought-heading"><label className="v2-thought-label" htmlFor="vacation-thought">你的想法</label><output aria-label="字数">{Array.from(trip.thought).length} / 20</output></div>
    <div className="stone-shell"><textarea placeholder="想法" id="vacation-thought" aria-label="你的想法" value={trip.thought} onCompositionStart={()=>{composing.current=true;}} onCompositionEnd={e=>{composing.current=false;change({...trip,thought:Array.from(e.currentTarget.value).slice(0,20).join('')});}} onChange={e=>change({...trip,thought:composing.current?e.target.value:Array.from(e.target.value).slice(0,20).join('')})}/>
    <div className="stone-fields"><label>天数<input aria-label="天数" type="number" min="1" max="30" required value={trip.days||''} onChange={e=>change({...trip,days:Number(e.target.value)})}/></label><label>城市<input aria-label="城市" placeholder="城市" maxLength={100} required value={trip.origin} onChange={e=>change({...trip,origin:e.target.value})}/></label><div className="v2-composer-actions"><button className="v2-primary ripple-submit" aria-label="生成方案" type="submit" disabled={busy||!trip.thought.trim()}><span aria-hidden="true">{busy?'···':'↑'}</span></button></div></div></div>
    {trip.thought.trim()&&<div className="v2-topic-grid" role="list" aria-label="自动主题归类">{topics.map((topic,i)=><span role="listitem" key={topic.key} className={'v2-topic-tile tarot-topic'+(topic.evidence.length?' is-active':'')} title={topic.evidence.length?topic.evidence.join('；'):'尚未提及'} aria-label={topic.label+(topic.evidence.length?'：原话：'+topic.evidence.join('；'):'：尚未提及')}><span className="tarot-symbol" aria-hidden="true">{['☾','☼','◇','♧','✧','◷','❋'][i]}</span><span>{topic.label}</span></span>)}</div>}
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
