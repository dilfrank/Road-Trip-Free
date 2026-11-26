export async function resolveLocation(longitude:unknown,latitude:unknown,request:typeof fetch=fetch):Promise<string> {
 if(typeof longitude!=='number'||typeof latitude!=='number'||!Number.isFinite(longitude)||!Number.isFinite(latitude)||Math.abs(longitude)>180||Math.abs(latitude)>90)throw new Error('定位坐标无效。');
 const key=process.env.AMAP_WEB_KEY;if(!key)throw new Error('定位服务未配置，请填写城市。');
 async function get(path:string,params:Record<string,string>){
  const response=await request('https://restapi.amap.com/v3/'+path+'?'+new URLSearchParams({...params,key:key!}),{signal:AbortSignal.timeout(12000),cache:'no-store'});
  if(!response.ok)throw new Error('定位服务暂不可用。');
  const data=await response.json();if(data.status!=='1')throw new Error('定位服务暂不可用。');return data;
 }
 const converted=await get('assistant/coordinate/convert',{locations:`${longitude},${latitude}`,coordsys:'gps'});
 if(typeof converted.locations!=='string'||!/^\d+(\.\d+)?,\d+(\.\d+)?$/.test(converted.locations))throw new Error('暂不支持此位置，请填写中国境内城市。');
 const data=await get('geocode/regeo',{location:converted.locations,extensions:'base'});
 const address=data.regeocode?.addressComponent;
 const city=typeof address?.city==='string'&&address.city?address.city:typeof address?.province==='string'?address.province:'';
 if(!city)throw new Error('未识别到城市，请填写出发城市。');
 // Only return the city, never persist precise coordinates or street addresses.
 return city;
}
