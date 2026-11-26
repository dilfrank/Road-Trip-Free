"use client";
import { useEffect, useRef, useState } from 'react';
import { emptyTrip, validateTrip } from '../lib/planner';
import type { TripInput } from '../lib/planner';
import type { Comparison } from '../lib/alternatives';
import { IntentModule } from '../components/PlannerModules';
import { ComparisonTable } from '../components/ComparisonTable';
function localDate(){const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;}
export default function Home(){
 const [trip,setTrip]=useState<TripInput>(emptyTrip);
 const [comparison,setComparison]=useState<Comparison|null>(null);
 const [locationState,setLocationState]=useState<'locating'|'ready'|'fallback'>('locating');
 const [notice,setNotice]=useState('');const [busy,setBusy]=useState(false);
 const version=useRef(0);const pending=useRef(false);
 useEffect(()=>{
  let cancelled=false;const controller=new AbortController();
  setTrip(t=>({...t,date:localDate()}));
  const fail=()=>{if(!cancelled)setLocationState('fallback');};
  if(!navigator.geolocation){fail();return;}
  navigator.geolocation.getCurrentPosition(async position=>{
   try{const response=await fetch('/api/location',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({longitude:position.coords.longitude,latitude:position.coords.latitude}),signal:controller.signal});const data=await response.json();if(!response.ok||!data.origin)throw new Error();if(!cancelled){setTrip(t=>t.origin.trim()?t:({...t,origin:data.origin}));setLocationState('ready');}}
   catch{fail();}
  },fail,{enableHighAccuracy:false,timeout:12000,maximumAge:300000});
  return()=>{cancelled=true;controller.abort();};
 },[]);
 function change(next:TripInput){version.current++;setTrip(next);setComparison(null);setNotice('');}
 async function submit(){
  if(pending.current)return;
  if(!trip.thought.trim())return;
  if(Array.from(trip.thought).length>20){setNotice('想法请控制在 20 字以内。');return;}
  if(!trip.origin.trim()){setNotice(locationState==='locating'?'正在定位，请稍候。':'定位不可用，请补填城市。');return;}
  const currentTrip={...trip,date:localDate()};setTrip(currentTrip);
  const errors=validateTrip(currentTrip);
  if(errors.length){setNotice(errors[0]);return;}
  const v=++version.current;pending.current=true;setBusy(true);setComparison(null);setNotice('');
  try{const response=await fetch('/api/trip',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'compare',trip:currentTrip})});const data=await response.json();if(!response.ok)throw new Error(data.error||'暂时无法生成方案，请重试。');if(v===version.current)setComparison(data.comparison);}
  catch(error){if(v===version.current)setNotice(error instanceof Error?error.message:'生成失败，请重试。');}
  finally{pending.current=false;setBusy(false);}
 }
 return <main className="v2-app lake-app"><div className="lake-ripples" aria-hidden="true"><i/><i/><i/><i/><i/><span className="lake-stone"/></div><div className="v2-layout"><IntentModule trip={trip} change={change} intent={null} submit={submit} confirm={()=>{}} busy={busy}/></div>{notice&&<div className="v2-notice" role="status">{notice}</div>}{busy&&<p className="v2-notice" role="status">正在整理需求并核对三套安排…</p>}{comparison&&<ComparisonTable comparison={comparison}/>}</main>;
}
