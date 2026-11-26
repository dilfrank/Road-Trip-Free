export const dynamic='force-dynamic';
export async function GET(req:Request,{params}:{params:Promise<{path:string[]}>}){
 const url=new URL(req.url);if(!['localhost','127.0.0.1','[::1]'].includes(url.hostname)||req.headers.get('sec-fetch-site')==='cross-site')return new Response('Forbidden',{status:403});
 const {path}=await params;const [kind,...parts]=path;const suffix=parts.join('/');
 const hosts:Record<string,string>={plugin:'jsapi-service.amap.com',style:'o4.amap.com',web:'webapi.amap.com'};
 if(!hosts[kind]||suffix.includes('..')||!(kind==='plugin'?/^mapsplugin(cdn)?$/.test(suffix):kind==='style'?/^(style|icon)\//.test(suffix):/^(theme|style_icon)\//.test(suffix)))return new Response('Not found',{status:404});
 try{const r=await fetch('https://'+hosts[kind]+'/'+suffix+url.search,{redirect:'error',signal:AbortSignal.timeout(15000)});if(!r.ok)return new Response('Unavailable',{status:502});return new Response(r.body,{headers:{'Content-Type':r.headers.get('content-type')||'application/octet-stream','Cache-Control':'private, max-age=300'}});}catch{return new Response('Unavailable',{status:502});}
}
