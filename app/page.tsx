"use client";
import { useRef, useState } from 'react';
import { emptyTrip, validateTrip } from '../lib/planner';
import type { TripInput } from '../lib/planner';
import type { Comparison } from '../lib/alternatives';
import { IntentModule } from '../components/PlannerModules';
import { ComparisonTable } from '../components/ComparisonTable';
function localDate(){const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;}
export default function Home(){
 const [trip,setTrip]=useState<TripInput>(emptyTrip);
 const [comparison,setComparison]=useState<Comparison|null>(null);
 const [notice,setNotice]=useState('');const [busy,setBusy]=useState(false);
 const version=useRef(0);const pending=useRef(false);
 function change(next:TripInput){version.current++;setTrip(next);setComparison(null);setNotice('');}
 async function submit(){
  if(pending.current)return;
  if(!trip.thought.trim())return;
  if(Array.from(trip.thought).length>20){setNotice('想法请控制在 20 字以内。');return;}
  const words:Record<string,number>={'一':1,'二':2,'两':2,'三':3,'四':4,'五':5,'六':6,'七':7,'八':8,'九':9,'十':10};
  const dayMatch=trip.thought.match(/(?:玩|去|共|一共)?\s*(\d{1,2}|十|[一二两三四五六七八九十])\s*天/);
  const parsedDays=dayMatch?(Number(dayMatch[1])||words[dayMatch[1]]||0):0;
  const cityMatch=trip.thought.match(/(?:从|由)\s*([\u4e00-\u9fff]{2,8}?)(?:市)?\s*(?:出发|启程)/);
  const parsedOrigin=cityMatch?.[1]||'';
  if(!parsedOrigin){setNotice('请在想法中说出出发城市，例如“从南京出发”。');return;}
  if(!parsedDays){setNotice('请在想法中说出旅行天数，例如“玩3天”。');return;}
  const currentTrip={...trip,origin:parsedOrigin,days:parsedDays,date:localDate()};setTrip(currentTrip);
  const errors=validateTrip(currentTrip);
  if(errors.length){setNotice(errors[0]);return;}
  const v=++version.current;pending.current=true;setBusy(true);setComparison(null);setNotice('');
  try{const response=await fetch('/api/trip',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'compare',trip:currentTrip})});const data=await response.json();if(!response.ok)throw new Error(data.error||'暂时无法生成方案，请重试。');if(v===version.current)setComparison(data.comparison);}
  catch(error){if(v===version.current)setNotice(error instanceof Error?error.message:'生成失败，请重试。');}
  finally{pending.current=false;setBusy(false);}
 }
 return <main className="v2-app lake-app"><div className="lake-ripples" aria-hidden="true"><i/><i/><i/><i/><i/><span className="lake-stone"/></div><div className="v2-layout"><IntentModule trip={trip} change={change} intent={null} submit={submit} confirm={()=>{}} busy={busy}/></div>{notice&&<div className="v2-notice" role="status">{notice}</div>}{busy&&<p className="v2-notice" role="status">正在整理需求并核对三套安排…</p>}{comparison&&<ComparisonTable comparison={comparison}/>}</main>;
}
