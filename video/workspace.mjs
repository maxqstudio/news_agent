import {join} from 'node:path';
import {existsSync,mkdirSync,readdirSync,readFileSync,renameSync,writeFileSync,unlinkSync,statSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import {project} from './project.mjs';

export const folder=join(import.meta.dirname,'../project');
export const cache=join(folder,'cache');
export const read=file=>JSON.parse(readFileSync(file,'utf8').replace(/^\uFEFF/,''));
export function save(file,data){
  const tmp=file+'.'+randomUUID();
  writeFileSync(tmp,typeof data==='string'?data:JSON.stringify(data,null,2));
  renameSync(tmp,file);
}
const defaults={audience:'Umum',category:'Umum',region:'Indonesia dan dunia',tone:'Lugas',voice:'Gadis',seconds:90,platform:'Facebook',fit:'cover',subtitle:'normal'};
const pref=join(folder,'preferences.json'),sources=join(folder,'sources.json');
export function preferences(key,value){
  const data={...defaults,...(existsSync(pref)?read(pref):{})};
  if(key){
    if(!Object.hasOwn(defaults,key)||!value?.trim()) throw Error('Pilihan: '+Object.keys(defaults).join(', '));
    const values={voice:['Gadis','Ardi'],fit:['cover','contain'],subtitle:['normal','large']};
    if(values[key]&&!values[key].includes(value)) throw Error(values[key].join(' | '));
    if(key==='seconds'&&(!Number.isInteger(+value)||+value<5||+value>180)) throw Error('5–180 detik');
    data[key]=key==='seconds'?+value:value.trim();
  }
  if(key||!existsSync(pref)) save(pref,data);
  return data;
}
export function sourceList(name,url){
  const data=existsSync(sources)?read(sources):[];
  if(name){
    if(new URL(url).protocol!=='https:') throw Error('Perlu RSS HTTPS');
    const idx=data.findIndex(s=>s.url===url);
    data[idx<0?data.length:idx]={name,url};
  }
  if(name||!existsSync(sources)) save(sources,data);
  return data;
}
export function setup(){
  const info=project();
  mkdirSync(cache,{recursive:true});
  mkdirSync(join(folder,'history'),{recursive:true});
  return {...info,preferences:preferences(),extraFeeds:sourceList(),next:info.ready?'discover':'brand '+info.missing.join(', ')};
}
export function cleanup(days='7',mode){
  if(!/^[1-9]\d*$/.test(days)) throw Error('Umur cache minimal satu hari');
  const files=existsSync(cache)?readdirSync(cache,{withFileTypes:true}).filter(f=>f.isFile()&&/^news-[\da-f-]+\.json$/.test(f.name)).map(f=>join(cache,f.name)).filter(p=>Date.now()-statSync(p).mtimeMs>+days*86400000):[];
  if(mode==='apply') for(const file of files) unlinkSync(file);
  return {count:files.length,removed:mode==='apply',days:+days};
}
