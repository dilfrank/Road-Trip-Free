import { NextResponse } from 'next/server';
import { resolveLocation } from '../../../lib/location';
export const runtime='nodejs';
export const dynamic='force-dynamic';
let active=0;
export async function POST(req:Request){
 const url=new URL(req.url);
 if(req.headers.get('origin')!==url.origin||(!['localhost','127.0.0.1','[::1]'].includes(url.hostname)&&process.env.ALLOW_PUBLIC_TRIP_API!=='true'))return NextResponse.json({error:'请从本站发起请求。'},{status:403});
 if(active>=2)return NextResponse.json({error:'请稍后重试。'},{status:429});
 active++;
 try{
  const reader=req.body?.getReader();if(!reader)throw new Error('缺少坐标。');
  let size=0;let text='';const decoder=new TextDecoder();
  while(true){const chunk=await reader.read();if(chunk.done)break;size+=chunk.value.byteLength;if(size>1024){await reader.cancel();return NextResponse.json({error:'请求过长。'},{status:413});}text+=decoder.decode(chunk.value,{stream:true});}
  text+=decoder.decode();let body;try{body=JSON.parse(text);}catch{return NextResponse.json({error:'坐标格式无效。'},{status:400});}
  return NextResponse.json({origin:await resolveLocation(body.longitude,body.latitude)},{headers:{'Cache-Control':'no-store'}});
 }catch{return NextResponse.json({error:'定位不可用，请填写城市。'},{status:502});}finally{active--;}
}
