import {load} from 'cheerio';
import {XMLParser} from 'fast-xml-parser';
import {execFileSync} from 'node:child_process';
import {readdirSync,readFileSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {wib} from './run-slot.mjs';
import {enabled,searx} from './searxng.mjs';

export function history(root) {
  const dirs=(p,re)=>existsSync(p)?readdirSync(p).filter(n=>re.test(n)).sort().reverse():[];
  const rows=[];
  for(const d of dirs(root,/^\d{4}-\d\d-\d\d$/)) for(const s of dirs(join(root,d),/^\d{4}$/)){
    const file=join(root,d,s,'status.json');
    try {rows.push({...JSON.parse(readFileSync(file,'utf8')),id:d+'/'+s})}
    catch {rows.push({id:d+'/'+s,status:'missing_or_invalid'})}
  }
  return rows;
}
export function scan(root,term=''){
  const result=JSON.parse(execFileSync(process.execPath,[join(import.meta.dirname,'feeds.mjs')],{encoding:'utf8',timeout:55000,maxBuffer:8e6}));
  const past=history(root).filter(r=>r.status==='success');
  const used=new Set(past.flatMap(r=>(r.stories??[]).map(s=>s.url)));
  const urls=new Map();
  const now=Date.parse(result.checkedAt);
  const since=Date.parse(past[0]?.checkedAt)||now-3600000;
  for(const feed of result.feeds) for(const item of feed.items){
    if(!item.title.toLowerCase().includes(term.toLowerCase())) continue;
    if(!urls.has(item.url)) urls.set(item.url,{...item,feeds:[],seenInPreviousCandidates:used.has(item.url)});
    urls.get(item.url).feeds.push(feed.name);
  }
  const sorted=[...urls.values()].sort((a,b)=>(b.publishedAt??'').localeCompare(a.publishedAt??''));
  const fresh=sorted.filter(i=>Date.parse(i.publishedAt)>=since && Date.parse(i.publishedAt)<=now);
  const expanded=!past.length && fresh.length<10;
  const from=expanded?now-21600000:since;
  return {checkedWib:wib(new Date(now)),since:new Date(from).toISOString(),expanded,lastSuccess:past[0]?.id,
    feeds:result.feeds.map(({items,...f})=>({...f,count:items.length})),
    candidates:sorted.filter(i=>Date.parse(i.publishedAt)>=from&&Date.parse(i.publishedAt)<=now),
    checkTime:sorted.filter(i=>!i.publishedAt||Date.parse(i.publishedAt)>now),note:'RSS terbatas 18 item/feed. Urutan waktu, cek ranking dan perkembangan secara terpisah.'};
}
export async function search(query,region='ID',days='1'){
  if(enabled()&&days==='1'&&['ID','US'].includes(region)){
    try{return await searx(query,'news',region==='ID'?'id':'en')}
    catch(error){return {...await googleNews(query,region,days),fallback:'Google News',searxError:error.message}}
  }
  return googleNews(query,region,days);
}
export async function googleNews(query,region='ID',days='1'){
  const editions={ID:['id','ID:id'],US:['en-US','US:en'],GB:['en-GB','GB:en'],AU:['en-AU','AU:en'],SG:['en-SG','SG:en']};
  if(!query?.trim()||!Object.hasOwn(editions,region)||!/^(?:[1-9]|[12]\d|30)$/.test(days)) throw Error('search "kata" [ID|US|GB|AU|SG] [1-30 hari]');
  const [hl,ceid]=editions[region];
  const url='https://news.google.com/rss/search?'+new URLSearchParams({q:query+' when:'+days+'d',hl,gl:region,ceid});
  const res=await fetch(url,{signal:AbortSignal.timeout(20000)});
  if(!res.ok) throw Error('Google News HTTP '+res.status);
  const channel=new XMLParser({ignoreAttributes:false,parseTagValue:false,isArray:n=>n==='item'}).parse(await res.text()).rss?.channel;
  if(!channel) throw Error('Google News RSS tidak tersedia');
  const items=(channel.item??[]).map(({title,link,source,pubDate},i)=>({title,link,source:source?.['#text']??source,domain:source?.['@_url'],published:pubDate,feedOrder:i+1}));
  items.sort((a,b)=>Date.parse(b.published)-Date.parse(a.published));
  return {checkedWib:wib(new Date()),url,items:items.slice(0,10),note:'Tautan agregator. Cari URL penerbit via web, cek artikel asli. Urutan berdasarkan waktu.'};
}
export async function web(query){
  if(enabled()){
    try{return await searx(query)}
    catch(error){return {...await duck(query),fallback:'DuckDuckGo',searxError:error.message}}
  }
  return duck(query);
}
async function duck(query){
  if(!query?.trim()) throw Error('Isi kata pencarian');
  const url='https://html.duckduckgo.com/html/?'+new URLSearchParams({q:query});
  const res=await fetch(url,{signal:AbortSignal.timeout(20000)});
  if(!res.ok||res.status===202) throw Error('DuckDuckGo HTTP '+res.status+' gunakan web_search Hermes');
  const $=load(await res.text());
  const items=[];
  $('.result').each((_,el)=>{
    const a=$(el).find('a.result__a').first();
    if(!a.attr('href')||$(el).hasClass('result--ad')) return;
    const u=new URL(a.attr('href'),url);
    const link=u.searchParams.get('uddg')||u.href;
    if(link.startsWith('https://')&&!items.some(x=>x.link===link)) items.push({title:a.text().trim(),link,snippet:$(el).find('.result__snippet').text().trim()});
  });
  if(!items.length) throw Error('Hasil DuckDuckGo tidak terbaca atau kosong. Gunakan web_search Hermes atau browser.');
  return {checkedWib:wib(new Date()),url,items:items.slice(0,10)};
}
export async function trends(country='ID'){
  if(!/^[A-Z]{2}$/.test(country)) throw Error('Kode negara dua huruf kapital');
  const url='https://trends.google.com/trending/rss?geo='+country;
  const response=await fetch(url,{signal:AbortSignal.timeout(20000)});
  if(!response.ok) throw Error('HTTP '+response.status);
  const rss=new XMLParser({parseTagValue:false,processEntities:false,isArray:n=>['item','ht:news_item'].includes(n)}).parse(await response.text());
  const items=rss.rss?.channel?.item;
  if(!items?.length) throw Error('Tren tidak tersedia, cek daftar populer penerbit.');
  return {url,checkedWib:wib(new Date()),note:'Urutan feed tren pencarian, bukan peringkat artikel atau pageview.',
    items:items.slice(0,10).map((s,i)=>({order:i+1,topic:s.title,approxTraffic:s['ht:approx_traffic'],published:s.pubDate,
      articles:(s['ht:news_item']??[]).slice(0,3).map(n=>({title:n['ht:news_item_title'],url:n['ht:news_item_url']}))}))};
}
export async function readPage(url,selector){
  if(new URL(url).protocol!=='https:') throw Error('Perlu URL HTTPS');
  const response=await fetch(url,{signal:AbortSignal.timeout(25000)});
  if(!response.ok) throw Error('HTTP '+response.status);
  const $=load(await response.text());
  const meta=k=>$('meta[property="'+k+'"],meta[name="'+k+'"]').first().attr('content');
  const abs=s=>{try {if(s)return new URL(s,response.url).href}catch {}};
  const clean=s=>s.replace(/\s+/g,' ').trim();
  const base={checkedWib:wib(new Date()),url:response.url,title:clean($('title').text())};
  if(selector){
    const links=[];
    $(selector).each((_,e)=>{
      const a=$(e).is('a')?$(e):$(e).find('a[href]').first();
      const link=abs(a.attr('href'));
      if(link&&/^https:/.test(link)&&!links.some(i=>i.url===link)) links.push({order:links.length+1,text:clean($(e).text()).slice(0,300),url:link});
    });
    if(!links.length) throw Error('Daftar tidak ditemukan. Periksa selector atau halaman dinamis.');
    return {...base,selector,links:links.slice(0,10),note:'Urutan DOM saja, cocokkan dengan daftar populer yang terlihat.'};
  }
  $('script,style,nav,aside,footer').remove();
  const body=$('article').first().length?$('article').first():$('main,body').last();
  return {...base,canonical:abs($('link[rel=canonical]').attr('href')),published:meta('article:published_time')||$('time').first().attr('datetime'),updated:meta('article:modified_time'),
    paragraphs:body.find('p').toArray().map(p=>clean($(p).text())).filter(Boolean).join('\n').slice(0,15000),
    media:[...new Set([meta('og:video'),meta('og:image'),...body.find('video,source,iframe,img').toArray().map(e=>$(e).attr('data-src')||$(e).attr('src'))].map(abs).filter(u=>u?.startsWith('https:')))].slice(0,24)};
}
