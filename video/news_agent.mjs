import {readFileSync,writeFileSync,existsSync,mkdirSync,unlinkSync,renameSync,statSync,copyFileSync,constants} from 'node:fs';
import {resolve,join,extname,relative} from 'node:path';
import {execFileSync} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import {getRunSlot,wib} from './run-slot.mjs';
import {history,scan,readPage,trends,search,web} from './research.mjs';
import {doctor,download,inspect,local,qa,findVideos,clip} from './media.mjs';

import {initProject,project,setBrand,readyProject} from './project.mjs';
const [cmd='help',id,...args]=process.argv.slice(2);
const help=[
 'init "nama proyek" ["judul layar" "hashtag"] | project',
 'brand name|title|bio|hashtags|profile|cover "teks atau file gambar"',
 'search "kata" [ID|US|GB|AU|SG] [hari] | web "kata atau site:domain kata"',
 'doctor | scan [kata] | trends [ID|US|GB|...] | history [kata] | article URL | top URL selectorCSS',
 'search-video "kata" | clip ID assets/file awalDetik durasiDetik',
 'slot [YYYY-MM-DD HH00] | start "topik" [YYYY-MM-DD HH00]',
 'show ID | feed ID nama URL status | story ID key judul URL terbit status perkembangan buktiRanking',
 'video ID URL | photo ID URL | import ID fileLokal | inspect ID assets/file [detik ...]',
 'scene ID nomor judul label narasi media URLartikel assets/file kredit URLvisual [offsetDetik timecodeAsliDetik]',
 'caption ID ringkasan | draft ID narasi | finish ID partial|failed|no_update alasan',
 'render ID | qa ID | report ID | help  (ID = YYYY-MM-DD/HHMM)'
];
const read=f=>JSON.parse(readFileSync(f,'utf8').replace(/^\uFEFF/,''));
function save(file,data){
  const tmp=file+'.'+randomUUID();
  writeFileSync(tmp,typeof data==='string'?data:JSON.stringify(data,null,2));
  renameSync(tmp,file);
}
function requireArgs(n){
  if(args.length<n||args.slice(0,n).some(s=>!s.trim())) throw Error('Argumen kurang. Lihat help.');
}
function https(u){
  if(!/^https:\/\/\S+$/.test(u)) throw Error('Perlu URL HTTPS lengkap');
  new URL(u);
  return u;
}
function slot(date,hh){
  const outputRoot=project().output;
  const result=getRunSlot({date,slot:hh,outputRoot});
  if(result.selectedSlot) result.relativeFolder=relative(resolve(import.meta.dirname,'..'),join(outputRoot,result.date,result.selectedSlot));
  return result;
}
async function main(){
  if(cmd==='init') return initProject(id,...args);
  if(cmd==='project') return project();
  if(cmd==='brand') return setBrand(id,args[0]);
  const root=['help','doctor'].includes(cmd)?null:readyProject().output;
  switch(cmd){
    case 'help':return help;
    case 'doctor':return doctor();
    case 'search':return search(id,...args);
    case 'web':return web(id);
    case 'search-video':return findVideos(id);
    case 'scan':return scan(root,id);
    case 'trends':return trends(id);
    case 'article':return readPage(https(id));
    case 'top':requireArgs(1);return readPage(https(id),args[0]);
    case 'history':return history(root).map(({id,status,checkedAt,stories})=>({id,status,checkedAt,stories})).filter(r=>!id||JSON.stringify(r).toLowerCase().includes(id.toLowerCase())).slice(0,10);
    case 'slot':return slot(id,args[0]);
    case 'start':{
      if(!id?.trim()) throw Error('Topik wajib');
      const pick=slot(...args);
      if(!pick.selectedSlot) throw Error('no_slot. Minta pilihan slot lain.');
      const key=pick.date+'/'+pick.selectedSlot;
      const dir=join(root,key);
      mkdirSync(join(root,pick.date),{recursive:true});
      mkdirSync(dir);
      mkdirSync(join(dir,'assets'));
      const edition=new Date(pick.date).toLocaleDateString('id-ID',{timeZone:'Asia/Jakarta',dateStyle:'long'});
      const {name,title,hashtags}=project();
      save(join(dir,'edition.json'),{edition,project:{name,title,hashtags},topic:id,description:'',scenes:[],stories:[],feeds:[]});
      save(join(dir,'status.json'),{status:'active',topic:id,checkedAt:new Date().toISOString()});
      return {id:key,dir,...pick};
    }
  }
  if(!/^\d{4}-\d\d-\d\d\/(?:[01]\d|2[0-3])(?:00|30)$/.test(id)) throw Error('Gunakan ID YYYY-MM-DD/HHMM. Lihat help.');
  const dir=join(root,id),manifest=join(dir,'edition.json'),status=join(dir,'status.json');
  const lock=join(dir,'.news_agent.lock');
  if(cmd==='report') return {dir,...read(status),files:['news.mp4','description.txt','script.md','vo.wav','sources.md','captions.srt'].filter(f=>existsSync(join(dir,f)))};
  if(cmd==='show') return read(manifest);
  if(cmd==='inspect') return inspect(dir,...args);
  writeFileSync(lock,String(process.pid),{flag:'wx'});
  try{
    if(cmd==='qa') return qa(dir);
    if(existsSync(join(dir,'news.mp4'))||['success','no_update'].includes(read(status).status)) throw Error('Edisi sudah selesai');
    const m=read(manifest),[a,b,c,d,e,f,g,h,i,j='0',k=j]=args;
    const upsert=(list,key,row)=>{
      const index=list.findIndex(item=>item[key]===row[key]);
      if(index<0) list.push(row); else list[index]=row;
    };
    switch(cmd){
      case 'feed':requireArgs(3);upsert(m.feeds,'url',{name:a,url:https(b),status:c});break;
      case 'story':requireArgs(7);upsert(m.stories,'key',{key:a,title:b,url:https(c),published:d,status:e,development:f,signal:g,checkedWib:wib(new Date())});break;
      case 'caption':requireArgs(1);m.description=a;break;
      case 'draft':requireArgs(1);m.draft=a;break;
      case 'clip':requireArgs(3);return clip(dir,a,b,c);
      case 'video':case 'photo':return await download(dir,https(a),cmd);
      case 'import':{
        const asset='assets/'+randomUUID().slice(0,12)+extname(a);
        copyFileSync(a,local(dir,asset),constants.COPYFILE_EXCL);
        return {asset};
      }
      case 'scene':{
        requireArgs(9);
        if(!Number.isInteger(+a)||+a<1||+a>m.scenes.length+1) throw Error('Nomor adegan mulai 1, berurutan');
        if(!statSync(local(dir,g)).size) throw Error('File kosong');
        const kind=/\.(jpg|jpeg|png|webp)$/i.test(g)?'image':'video';
        if(kind==='video'&&![j,k].every(x=>Number.isFinite(+x)&&+x>=0)) throw Error('Offset dan timecode dalam detik');
        m.scenes[a-1]={title:b,label:c,narration:d,sourceName:e,sourceUrl:https(f),asset:g,kind,credit:h,footageUrl:https(i),inSeconds:+j,sourceStart:+k};
        break;
      }
      case 'finish':{
        requireArgs(2);
        if(!['partial','failed','no_update'].includes(a)) throw Error('Status tidak valid');
        const sources=[...m.stories.map(s=>[s.title,s.url,s.published,s.status,s.development,s.signal,s.checkedWib]),...m.feeds.map(s=>[s.name,s.url,s.status]),...m.scenes.map(s=>[s.credit,s.footageUrl])];
        save(join(dir,'sources.md'),[b,...sources.map(s=>s.join(' · '))].join('\n\n'));
        const text=m.draft||m.scenes.map(s=>s.narration+'\n'+s.sourceUrl).join('\n\n');
        if(text) save(join(dir,'script.md'),text+'\n\n'+m.stories.map(s=>s.url).join('\n'));
        save(status,{status:a,reason:b,topic:m.topic,checkedAt:new Date().toISOString(),stories:m.stories,feeds:m.feeds});
        return {id,status:a};
      }
      case 'render':{
        if(!m.description?.trim()||!m.stories.length||!m.feeds.length||!m.scenes.some(s=>s.kind==='video')) throw Error('Lengkapi caption, story, feed dan klip terverifikasi');
        execFileSync(process.execPath,[join(import.meta.dirname,'edition.mjs'),manifest],{stdio:['ignore','inherit','inherit']});
        return qa(dir);
      }
      default:throw Error('Perintah tidak dikenal. Lihat help.');
    }
    save(manifest,m);
    return {id,updated:cmd,scenes:m.scenes.length,stories:m.stories.length,feeds:m.feeds.length};
  }finally{unlinkSync(lock)}
}
try {console.log(JSON.stringify(await main(),null,2))}
catch(error){console.error(JSON.stringify({command:cmd,error:error.message.slice(-1700)}));process.exitCode=1}
