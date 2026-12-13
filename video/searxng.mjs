import {existsSync} from 'node:fs';
import {join} from 'node:path';
import {folder,read,save} from './workspace.mjs';
import {wib} from './run-slot.mjs';

const config=join(folder,'searxng.json');
function endpoint(raw){
  const u=new URL(raw);
  if(!['http:','https:'].includes(u.protocol)||u.username||u.password||u.search||u.hash) throw Error('Gunakan URL dasar tanpa kredensial.');
  if(u.protocol==='http:'&&!['127.0.0.1','localhost','[::1]'].includes(u.hostname)) throw Error('Gunakan HTTPS untuk server di luar PC.');
  u.pathname=u.pathname.replace(/\/(search\/?)?$/,'')+'/search';
  return u.href;
}
export function provider(value){
  if(value!==undefined){
    if(!existsSync(folder)) throw Error('Buat proyek dahulu');
    save(config,{url:value==='off'?null:endpoint(value)});
  }
  const url=existsSync(config)?read(config).url:process.env.SEARXNG_URL;
  return {enabled:!!url,url:url?endpoint(url):null};
}
export async function searx(query,category='general',language='id'){
  const {url}=provider();
  if(!url) throw Error('SearXNG nonaktif');
  if(!query?.trim()||!['general','news','videos','images'].includes(category)) throw Error('searx "kata" general|news|videos|images');
  const params=new URLSearchParams({q:query,categories:category,language,format:'json'});
  if(category==='news')params.set('time_range','day');
  const res=await fetch(url+'?'+params,{signal:AbortSignal.timeout(8000),redirect:'error',headers:{Accept:'application/json'}});
  if(!res.ok) throw Error('SearXNG HTTP '+res.status+(res.status===403?' — aktifkan format json':''));
  const data=await res.json();
  const items=[];
  for(const row of data.results??[]){
    if(!row.title||!/^https:\/\/\S+$/.test(row.url)||items.some(s=>s.link===row.url))continue;
    const target=new URL(row.url);
    if(target.username||target.password) continue;
    items.push({title:String(row.title).slice(0,250),link:target.href,domain:target.origin,source:target.hostname,
      published:row.publishedDate??null,snippet:String(row.content??'').slice(0,250)});
    if(items.length===10)break;
  }
  if(!items.length) throw Error('SearXNG tidak memberi hasil HTTPS');
  return {provider:'SearXNG',checkedWib:wib(new Date()),category,items};
}
export function enabled(){
  try{return provider().enabled}catch{return false}
}
