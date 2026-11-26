export const runtime='nodejs';
export const dynamic='force-dynamic';
// Fixed official upstream, local development only. No caller-controlled URL or key.
export async function GET(req:Request){
 const url=new URL(req.url);
 if(!['localhost','127.0.0.1','[::1]'].includes(url.hostname)||req.headers.get('sec-fetch-site')==='cross-site')return new Response('Forbidden',{status:403});
 if(!process.env.AMAP_JS_KEY)return new Response('Map not configured',{status:503});
 try{
  const response=await fetch('https://webapi.amap.com/maps?'+new URLSearchParams({v:'2.0',key:process.env.AMAP_JS_KEY}),{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(12000)});
  if(!response.ok)return new Response('Map unavailable',{status:502});
  return new Response((await response.text()).replaceAll('https://jsapi-service.amap.com',url.origin+'/api/amap-assets/plugin').replaceAll('https://o4.amap.com',url.origin+'/api/amap-assets/style').replaceAll('https://webapi.amap.com/theme',url.origin+'/api/amap-assets/web/theme').replaceAll('http://webapi.amap.com/theme',url.origin+'/api/amap-assets/web/theme'),{headers:{'Content-Type':'application/javascript; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
 }catch{return new Response('Map unavailable',{status:502});}
}
