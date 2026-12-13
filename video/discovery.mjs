import {join} from 'node:path';
import {existsSync,mkdirSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import {scan,history,web,trends,search,readPage,googleNews} from './research.mjs';
import {enabled,searx} from './searxng.mjs';
import {cache,save,read,preferences} from './workspace.mjs';
import {findVideos} from './media.mjs';
import {wib} from './run-slot.mjs';

const words=s=>new Set((s??'').toLowerCase().match(/[\p{L}\d]+/gu)?.filter(w=>w.length>2&&!/^(dan|yang|dari|untuk|pada|dengan|ini|the|and|for|saat|dalam|jadi|atau|berita|video)$/.test(w)));
const overlap=(a,b)=>[...a].filter(w=>b.has(w)).length;
export function similar(x,y){
  const a=words(x),b=words(y),n=overlap(a,b);
  return x===y||n>=3&&2*n/(a.size+b.size)>=.56;
}
export function published(root){
  return history(root).filter(r=>r.status==='success').flatMap(r=>{
    const file=join(root,r.id,'edition.json');
    let links=[];
    try{links=read(file).scenes.map(s=>s.sourceUrl)}catch{}
    return (r.stories??[]).filter(s=>links.length?links.includes(s.url):/^(dipilih|published|included|tayang)$/i.test(s.status)).map(s=>({...s,id:r.id}));
  });
}
export function match(past,item){
  const old=past.find(s=>s.url===item.url||item.key&&s.key===item.key||similar(s.title,item.title));
  return old?{id:old.id,title:old.title,development:old.development,url:old.url}:null;
}
const host=url=>{try{return new URL(url).hostname.replace(/^www\./,'')}catch{return ''}};
export function rank(items,signals,past,now=Date.now()){
  const groups=[];
  for(const item of items.toSorted((a,b)=>Date.parse(b.published)-Date.parse(a.published))){
    if(!item.title||!item.url?.startsWith('https://')||!(Date.parse(item.published)<=now)) continue;
    const group=groups.find(g=>g.some(s=>s.url===item.url||similar(s.title,item.title)));
    if(group) group.push(item); else groups.push([item]);
  }
  return groups.map(group=>{
    const lead=group.find(s=>host(s.url)!=='news.google.com')??group[0];
    const title=lead.title;
    const tokens=words(title);
    const signal=signals.find(s=>{
      const q=words(s.topic);
      return q.size&&overlap(q,tokens)===q.size;
    });
    const domains=new Set(group.map(s=>host(s.domain)||host(s.url)).filter(d=>d&&d!=='news.google.com'));
    const impact=/gempa|banjir|evakuasi|darurat|tsunami|korban|erupsi|earthquake|flood|emergency|evacuation/i.test(title)?20:
      /ekonomi|pemerintah|presiden|inflasi|kesehatan|public|government|president/i.test(title)?12:0;
    const points={
      fresh:Math.max(0,30-Math.floor((now-Date.parse(lead.published))/720000)),
      attention:signal?26-signal.order:Math.min(12,Math.max(0,domains.size-1)*4),
      impact,sourceProxy:Math.min(15,domains.size*5),
      visual:group.some(s=>/\/video\/|\/videos\//.test(s.url))?10:0
    };
    return {title,url:lead.url,published:lead.published,source:lead.source||host(lead.url),score:Object.values(points).reduce((a,b)=>a+b),points,signal:signal??null,domains:[...domains],previous:match(past,lead),alternatives:[...new Set(group.map(s=>s.url))].filter(u=>u!==lead.url).slice(0,3)};
  }).sort((a,b)=>b.score-a.score).slice(0,10).map((s,i)=>({number:i+1,...s}));
}
async function collect(tasks){
  const results=await Promise.allSettled(tasks.map(([,fn])=>Promise.resolve().then(fn)));
  return results.map((r,i)=>({name:tasks[i][0],...(r.status==='fulfilled'?{data:r.value}:{error:r.reason.message.slice(0,160)})}));
}
const pointer=join(cache,'latest.json');
export function shortlist(ref){
  if(!ref&&!existsSync(pointer)) throw Error('Jalankan discover dahulu');
  const token=ref??read(pointer).token;
  if(!/^[0-9a-f-]{36}$/.test(token)) throw Error('Token tidak valid');
  return read(join(cache,'news-'+token+'.json'));
}
export async function discover(root,q=''){
  const prefs=preferences();
  const topic=q||(prefs.category==='Umum'?'':prefs.category);
  const results=await collect([
    ...['ID','US'].flatMap(country=>[
      ['Google News '+country,()=>googleNews(topic||(country==='ID'?'Indonesia':'world'),country)],
      ...(enabled()?[['SearXNG '+country,()=>searx(topic||(country==='ID'?'Indonesia':'world'),'news',country==='ID'?'id':'en')]]:[]),
      ['Trends '+country,()=>trends(country)]
    ]),['RSS',()=>scan(root)]
  ]);
  const rss=results.at(-1).data;
  const now=Date.now();
  const since=rss?.since??new Date(now-6*3600000).toISOString();
  const items=[...(rss?.candidates??[])],signals=[],feeds=[...(rss?.feeds??[])];
  for(const {name,data,error} of results.slice(0,-1)){
    if(error) continue;
    if(data.url) feeds.push({name,url:data.url,status:'berhasil'});
    if(name.startsWith('Google')||data.provider==='SearXNG') items.push(...data.items.map(i=>({...i,url:i.link})));
    else for(const {topic,order,approxTraffic} of data.items) signals.push({topic,order,approxTraffic,url:data.url,checkedWib:data.checkedWib});
  }
  const failures=[...results.filter(s=>s.error).map(({name,error})=>({name,error})),...feeds.filter(f=>f.status==='gagal')];
  const filter=words(q);
  const candidates=rank(items.filter(s=>Date.parse(s.published)>=Date.parse(since)&&(!filter.size||overlap(filter,words(s.title)))),signals,published(root),now);
  const token=randomUUID();
  const result={token,checkedWib:wib(new Date(now)),since,failures,coverage:failures.length?'partial':'complete',candidates,
    note:'Skor awal. Domain dan kata kunci hanya proksi. Periksa independensi, dampak, trafik dan visual. Buka URL penerbit sebelum produksi.'};
  if(!results.slice(0,-1).some(s=>s.data&&!s.name.startsWith('Trends'))&&!rss?.feeds.some(f=>f.status==='berhasil')) throw Error('Pencarian gagal '+JSON.stringify(failures));
  mkdirSync(cache,{recursive:true});
  save(join(cache,'news-'+token+'.json'),{...result,feeds});
  save(pointer,{token});
  return {...result,candidates:candidates.map(({alternatives,domains,points,...s})=>({...s,domainCount:domains.length}))};
}
export async function verify(urls){
  if(urls.length<2||urls.length>5) throw Error('Masukkan 2–5 URL artikel');
  const rows=await collect(urls.map(u=>[u,()=>readPage(u)]));
  const pages=rows.map(({name,data,error})=>{
    if(!data?.paragraphs) return {url:name,error:error||'Artikel kosong'};
    const {title,paragraphs,published,updated,checkedWib,url}=data;
    return {url,title,domain:host(url),published,updated,checkedWib,excerpt:paragraphs.slice(0,600),numbers:[...new Set(paragraphs.match(/\b\d+(?:[.,]\d+)*%?/g))].slice(0,18)};
  });
  const ok=pages.filter(s=>!s.error);
  return {pages,domains:[...new Set(ok.map(s=>s.domain))],commonNumbers:ok.length>1?ok[0].numbers.filter(n=>ok.every(s=>s.numbers.includes(n))):[],
    review:'Bandingkan konteks angka, waktu, klaim, sumber primer dan sindikasi secara manual. Belum terverifikasi.'};
}
export async function footage(q,url){
  if(!q) throw Error('Kata pencarian wajib');
  return collect([['web',async()=> (await web(q+' video')).items.slice(0,5)],
    ...(enabled()?[['SearXNG videos',async()=> (await searx(q,'videos')).items.slice(0,5)]]:[]),
    ['Google News',async()=> (await search(q+' video','ID','7')).items.slice(0,5)],
    ['YouTube',()=>findVideos(q).slice(0,5)],
    ...(url?[['article',async()=> (await readPage(url)).media.slice(0,8)]]:[])]);
}
