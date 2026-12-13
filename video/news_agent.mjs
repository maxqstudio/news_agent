import {readFileSync,writeFileSync,existsSync,mkdirSync,unlinkSync,statSync,copyFileSync,constants,renameSync} from 'node:fs';
import {resolve,join,extname,relative} from 'node:path';
import {execFileSync} from 'node:child_process';
import {preferences,sourceList,setup,cleanup,read,save} from './workspace.mjs';
import {discover,shortlist,verify,footage,published,match} from './discovery.mjs';
import {validate,preview,quality,approve} from './production.mjs';
import {numbers} from './claims.mjs';
import {randomUUID} from 'node:crypto';
import {getRunSlot,wib} from './run-slot.mjs';
import {history,scan,readPage,trends,search,web} from './research.mjs';
import {doctor,download,inspect,local,findVideos,clip} from './media.mjs';

import {initProject,project,setBrand,readyProject,setTheme,themeSettings} from './project.mjs';
import {themePreview} from './production.mjs';
import {loadLexicon,speak,defaultsFile} from './lexicon.mjs';
import {folder} from './workspace.mjs';
import {advance,logs,lastOpen,checkpoint} from './orchestrator.mjs';
import {organize} from './delivery.mjs';
import {provider,searx} from './searxng.mjs';
let [cmd='help',id,...args]=process.argv.slice(2);
const help=[
 'searxng [URL|off] | searx "kata" [general|news|videos|images]',
 'organize [apply] | visual ID nomor kategori catatan kreditSingkat',
 'run "topik atau URL" [tanggal HH00] | run --pick nomor token | resume [ID] [checked nomor] | cancel [ID] | logs [ID]',
 'setup | pref [key value] | source [nama URL] | cleanup [hari] [apply] | update',
 'discover [kata] | trending [negara] | rank [token] | dedup judul | verify URL URL ... | find-footage kata [URL]',
 'build nomor [token] | validate ID | preview ID | thumbnail ID [nomor] | status [ID] | retry ID | approve ID catatan',
 'revise ID alasan | style ID nomor cover|contain normal|large',
 'init "nama proyek" ["judul layar" "hashtag"] | project',
 'brand name|title|bio|hashtags|profile|cover|logo "teks atau file gambar"',
 'theme | theme template klasik|sorot|kartu | theme format 9:16|4:5|1:1|16:9 | theme color background|panel|accent|text|muted|line #RRGGBB',
 'theme font heading|body NamaFont|fileFont | theme logo kiri-atas|kanan-atas|tidak | theme reset | theme preview',
 'lexicon | lexicon "ejaan layar" "ejaan lisan" | lexicon "ejaan layar" off | lexicon test "kalimat"',
 'claim ID | claim ID "klaim lengkap dengan angka/nama/kutipan" URL [URL ...] | claim ID hapus nomor',
 'search "kata" [ID|US|GB|AU|SG] [hari] | web "kata atau site:domain kata"',
 'doctor | scan [kata] | trends [ID|US|GB|...] | history [kata] | article URL | top URL selectorCSS',
 'search-video "kata" | clip ID assets/file awalDetik durasiDetik',
 'slot [YYYY-MM-DD HH00] | start "topik" [YYYY-MM-DD HH00]',
 'show ID | feed ID nama URL status | story ID key judul URL terbit status perkembangan buktiRanking',
 'video ID URL | photo ID URL | import ID fileLokal | inspect ID assets/file [detik ...]',
 'scene ID nomor judul label narasi media URLartikel assets/file kredit URLvisual [offsetDetik timecodeAsliDetik]',
 'speaker ID nomor "Nama" "Jabatan" [mulaiDetik] [durasiDetik] | speaker ID nomor hapus',
 'caption ID ringkasan | draft ID narasi | finish ID partial|failed|no_update alasan',
 'render ID | qa ID | report ID | help  (ID = YYYY-MM-DD/HHMM)'
];
function requireArgs(n){
  if(args.length<n||args.slice(0,n).some(s=>!s.trim())) throw Error('Argumen kurang. Lihat help.');
}
function https(u){
  if(!/^https:\/\/\S+$/.test(u)) throw Error('Perlu URL HTTPS lengkap');
  new URL(u);
  return u;
}
function slot(date,hh){
  const {output:outputRoot,work:workRoot}=project();
  const result=getRunSlot({date,slot:hh,outputRoot,workRoot});
  if(result.selectedSlot) result.relativeFolder=relative(resolve(import.meta.dirname,'..'),join(outputRoot,result.date,result.selectedSlot));
  return result;
}
// Kamus pelafalan proyek di project/lexicon.json, menimpa video/lexicon.json.
function lexicon(key,value){
  const file=join(folder,'lexicon.json');
  const own=existsSync(file)?read(file):{};
  if(key==='test'){
    if(!value?.trim()) throw Error('lexicon test "kalimat"');
    const r=speak(value,loadLexicon(file));
    return {layar:value,vo:r.spoken};
  }
  if(key){
    if(!key.trim()||!value?.trim()||/[\r\n]/.test(key+value)) throw Error('lexicon "ejaan layar" "ejaan lisan" | lexicon "ejaan layar" off');
    if(value==='off'){
      if(Object.hasOwn(read(defaultsFile),key)) own[key]='';
      else delete own[key];
    }else own[key]=value.trim();
    mkdirSync(folder,{recursive:true});
    save(file,own);
  }
  return {project:file,entries:loadLexicon(file),next:'lexicon test "kalimat" untuk mengecek ejaan VO'};
}
async function main(){
  if(cmd==='help'&&id!=='tools'){
    console.log(readFileSync(join(import.meta.dirname,'../HELP.md'),'utf8'));
    return;
  }
  if(cmd==='init') return initProject(id,...args);
  if(cmd==='project') return project();
  if(cmd==='brand') return setBrand(id,args[0]);
  if(cmd==='theme') return id==='preview'?themePreview():setTheme(id,...args);
  if(cmd==='lexicon') return lexicon(id,args[0]);
  if(cmd==='setup'){
    if(id) initProject(id,...args);
    return setup();
  }
  if(cmd==='update'){
    const cwd=resolve(import.meta.dirname,'..');
    const git=(...args)=>execFileSync('git',args,{cwd,encoding:'utf8'}).trim();
    if(git('branch','--show-current')!=='main'||git('status','--porcelain')) throw Error('Update perlu main dengan working tree bersih');
    git('pull','--ff-only','origin','main');
    execFileSync('powershell.exe',['-NoProfile','-File',join(cwd,'setup.ps1')],{cwd,stdio:'inherit'});
    return {revision:git('rev-parse','HEAD')};
  }
  if(cmd==='pref'||cmd==='source'){project();return cmd==='pref'?preferences(id,...args):sourceList(id,...args)}
  if(cmd==='cleanup') return cleanup(id,...args);
  if(cmd==='organize') return organize(id==='apply');
  if(cmd==='searxng') return provider(id);
  const root=['help','doctor'].includes(cmd)?null:readyProject().work;
  const running=cmd==='run';
  if(running){
    if(!id) return discover(root);
    if(id==='--pick'){
      id=args.shift();
      if(!id||!args[0]) throw Error('run --pick NOMOR TOKEN');
      cmd='build';
    }else cmd='start';
  }
  if(!id&&cmd==='logs') id=history(root).find(s=>existsSync(join(root,s.id,'workflow.json')))?.id;
  if(!id&&['resume','retry','cancel'].includes(cmd)) id=lastOpen(root);
  let selection,topic=id;
  if(cmd==='build'){
    selection=shortlist(args[0]);
    topic=selection.candidates.find(s=>s.number===Number(id))?.title;
    if(!topic) throw Error('Nomor tidak tersedia dalam shortlist');
  }
  switch(cmd){
    case 'help':return help;
    case 'discover':return discover(root,id);
    case 'rank':return shortlist(id);
    case 'verify':return verify([id,...args]);
    case 'dedup':return {previous:match(published(root),{title:id,url:''})};
    case 'find-footage':return footage(id,...args);
    case 'trending':return trends(id);
    case 'status':if(!id)return history(root).slice(0,5).map(({id,status,checkedAt,topic,error})=>({id,status,stage:logs(join(root,id)).at(-1)?.stage,checkedAt,topic,error}));break;
    case 'doctor':{
      const checks=doctor();
      if(Object.values(checks).includes(false)) process.exitCode=1;
      return checks;
    }
    case 'search':return search(id,...args);
    case 'searx':return searx(id,...args);
    case 'web':{
      try{return await web(id)}
      catch(error){
        if(!id) throw error;
        return {fallback:'Google News ID, cakupan berita saja',webError:error.message,...await search(id,'ID','7')};
      }
    }
    case 'search-video':return findVideos(id);
    case 'scan':return scan(root,id);
    case 'trends':return trends(id);
    case 'article':return readPage(https(id));
    case 'top':requireArgs(1);return readPage(https(id),args[0]);
    case 'history':return history(root).map(({id,status,checkedAt,stories})=>({id,status,checkedAt,stories})).filter(r=>!id||JSON.stringify(r).toLowerCase().includes(id.toLowerCase())).slice(0,10);
    case 'slot':return slot(id,args[0]);
    case 'build':case 'start':{
      if(!id?.trim()) throw Error('Topik wajib');
      const pick=selection?slot():slot(...args);
      if(!pick.selectedSlot) throw Error('no_slot. Minta pilihan slot lain.');
      const key=pick.date+'/'+pick.selectedSlot;
      const dir=join(root,key);
      mkdirSync(join(root,pick.date),{recursive:true});
      mkdirSync(dir);
      mkdirSync(join(dir,'assets'));
      const edition=new Date(pick.date).toLocaleDateString('id-ID',{timeZone:'Asia/Jakarta',dateStyle:'long'});
      const {name,title,hashtags}=project();
      const stories=(selection?.candidates??[]).map(s=>({key:'candidate-'+s.number,title:s.title,url:s.url,published:s.published,status:s.number===+id?'perlu verifikasi':'tidak dipilih',development:'',signal:JSON.stringify(s.signal??s.domains),checkedWib:selection.checkedWib}));
      const theme=themeSettings();
      save(join(dir,'edition.json'),{edition,project:{name,title,hashtags},preferences:preferences(),...(theme?{theme}:{}),topic,description:'',scenes:[],stories,feeds:selection?.feeds??[],claims:[]});
      save(join(dir,'status.json'),{status:'active',topic,checkedAt:new Date().toISOString()});
      if(!running) return {id:key,dir,topic,...pick};
      id=key;
      cmd='resume';
      args=[];
      checkpoint(dir,'created');
      break;
    }
  }
  if(!/^\d{4}-\d\d-\d\d\/(?:[01]\d|2[0-3])(?:00|30)$/.test(id)) throw Error('Gunakan ID YYYY-MM-DD/HHMM. Lihat help.');
  const dir=join(root,id),manifest=join(dir,'edition.json'),status=join(dir,'status.json');
  const lock=join(dir,'.news_agent.lock');
  if(cmd==='logs') return logs(dir);
  if(cmd==='report'||cmd==='status'){
    const state=read(status),m=existsSync(manifest)?read(manifest):{};
    const files=['news.mp4','description.txt','script.md','vo.wav','sources.md','captions.srt','thumbnail.png','qa.json'].filter(f=>existsSync(join(dir,f)));
    const upload=join(project().output,id);
    const pair=['news.mp4','description.txt'].map(f=>join(upload,f));
    const summary={id,dir,locked:existsSync(lock),stage:logs(dir).at(-1)?.stage,status:state.status,topic:m.topic,seconds:state.seconds,technical:state.technical,error:state.error,scenes:m.scenes?.length,files:pair.every(f=>existsSync(f))?pair:[]};
    if(cmd==='status') return summary;
    return {...state,...summary,workFiles:files,feeds:m.feeds,stories:m.stories,qa:files.includes('qa.json')?read(join(dir,'qa.json')):null};
  }
  if(cmd==='show') return read(manifest);
  if(cmd==='inspect') return inspect(dir,...args);
  if(existsSync(lock)) throw Error('Edisi terkunci. Tunggu proses aktif selesai lalu ulangi perintah.');
  writeFileSync(lock,String(process.pid),{flag:'wx'});
  try{
    const managed=existsSync(join(dir,'workflow.json'));
    if(['resume','cancel'].includes(cmd)||managed&&['retry','approve'].includes(cmd)){
      return await advance(root,id,cmd,...args);
    }
    if(read(status).status==='cancelled') throw Error('Edisi sudah dibatalkan.');
    if(managed&&cmd==='render') throw Error('Gunakan resume untuk edisi orchestrator.');
    if(cmd==='revise'){
      requireArgs(1);
      const state=read(status);
      if(!['qa_failed','review','rendered'].includes(state.status)) throw Error('Hanya untuk revisi render yang belum disetujui');
      const backup=join(dir,'review-'+randomUUID());
      mkdirSync(backup);
      for(const f of ['edition.json','status.json']) copyFileSync(join(dir,f),join(backup,f));
      for(const f of ['news.mp4','qa.json','thumbnail.png','props.json','description.txt','vo.wav','captions.srt','script.md','sources.md']){
        if(existsSync(join(dir,f))) renameSync(join(dir,f),join(backup,f==='news.mp4'?'previous.mp4':f));
      }
      save(status,{status:'active',reason:args[0],checkedAt:new Date().toISOString()});
      if(managed) checkpoint(dir,'revision');
      return {id,backup};
    }
    if(cmd==='approve') return approve(dir,id,args[0]);
    if(cmd==='qa'||cmd==='retry'&&existsSync(join(dir,'news.mp4'))) return quality(dir);
    if(cmd==='thumbnail') return preview(dir,read(manifest),args[0]??1);
    if(existsSync(join(dir,'news.mp4'))||['success','no_update'].includes(read(status).status)) throw Error('Edisi sudah selesai');
    const m=read(manifest),[a,b,c,d,e,f,g,h,i,j='0',k=j]=args;
    const upsert=(list,key,row)=>{
      const index=list.findIndex(item=>item[key]===row[key]);
      if(index<0) list.push(row); else list[index]=row;
    };
    switch(cmd){
      case 'visual':{
        requireArgs(4);
        if(!m.scenes[a-1]||b.length>35||c.length>150||d.length>85) throw Error('Periksa nomor, kategori ≤35, catatan ≤150 dan kredit ≤85 karakter');
        Object.assign(m.scenes[a-1],{label:b,visualNote:c,visualCredit:d});
        break;
      }
      case 'speaker':{
        requireArgs(2);
        if(!m.scenes[a-1]) throw Error('speaker ID nomor "Nama" "Jabatan" [mulaiDetik] [durasiDetik] | speaker ID nomor hapus');
        if(b==='hapus'){delete m.scenes[a-1].speaker;break}
        const role=(c??'').trim(),start=d===undefined||d===''?0.5:+d,seconds=e===undefined||e===''?null:+e;
        if(b.trim().length>40||role.length>60||!(start>=0)||(seconds!==null&&!(seconds>0))) throw Error('Nama maksimal 40 karakter, jabatan maksimal 60, mulai dan durasi dalam detik');
        m.scenes[a-1].speaker={name:b.trim(),role,start,...(seconds?{seconds}:{})};
        break;
      }
      case 'feed':requireArgs(3);upsert(m.feeds,'url',{name:a,url:https(b),status:c});break;
      case 'story':requireArgs(7);upsert(m.stories,'key',{key:a,title:b,url:https(c),published:d,status:e,development:f,signal:g,checkedWib:wib(new Date())});break;
      case 'caption':requireArgs(1);m.description=a;break;
      case 'claim':{
        m.claims??=[];
        if(!a) return {id,claims:m.claims.map((c,i)=>({number:i+1,...c}))};
        if(a==='hapus'){
          if(!m.claims[b-1]) throw Error('claim ID hapus nomor');
          m.claims.splice(b-1,1);
          break;
        }
        const urls=args.slice(1);
        if(!urls.length) throw Error('claim ID "klaim" URL [URL ...]');
        urls.forEach(https);
        const row={text:a.trim(),sources:[...new Set(urls)],numbers:numbers(a),checkedWib:wib(new Date())};
        const same=m.claims.findIndex(c=>c.text===row.text);
        if(same<0) m.claims.push(row); else m.claims[same]=row;
        break;
      }
      case 'style':{
        if(!m.scenes[a-1]||!['cover','contain'].includes(b)||!['normal','large'].includes(c)) throw Error('style ID nomor cover|contain normal|large');
        Object.assign(m.scenes[a-1],{fit:b,subtitle:c});
        break;
      }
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
        m.scenes[a-1]={title:b,label:c,narration:d,sourceName:e,sourceUrl:https(f),asset:g,kind,fit:m.preferences?.fit,subtitle:m.preferences?.subtitle,credit:h,footageUrl:https(i),inSeconds:+j,sourceStart:+k};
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
        if(managed) checkpoint(dir,a,{reason:b});
        return {id,status:a};
      }
      case 'validate':{
        const result=validate(dir,m,root);
        if(!result.valid) process.exitCode=1;
        return result;
      }
      case 'preview':return preview(dir,m);
      case 'retry':case 'render':{
        const check=validate(dir,m,root);
        if(!check.valid) throw Error(check.issues.join(' | '));
        execFileSync(process.execPath,[join(import.meta.dirname,'edition.mjs'),manifest],{stdio:['ignore','inherit','inherit']});
        return quality(dir);
      }
      default:throw Error('Perintah tidak dikenal. Lihat help.');
    }
    save(manifest,m);
    return {id,updated:cmd,scenes:m.scenes.length,stories:m.stories.length,feeds:m.feeds.length,claims:m.claims?.length??0};
  }finally{unlinkSync(lock)}
}
try {const result=await main();if(result!==undefined) console.log(JSON.stringify(result,null,2))}
catch(error){console.error(JSON.stringify({command:cmd,error:error.message.slice(-1700)}));process.exitCode=1}
