import {join,dirname,relative} from 'node:path';
import {existsSync,mkdirSync,copyFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {randomUUID} from 'node:crypto';
import {read,save,folder} from './workspace.mjs';
import {local,probe,qa} from './media.mjs';
import {published,match} from './discovery.mjs';
import {deliver} from './delivery.mjs';
import {checkClaims} from './claims.mjs';
import {project,stageBrand,themeSettings} from './project.mjs';
import {resolveTheme,themeWarnings} from './theme.mjs';

export function validate(dir,m,root){
  const issues=[],warnings=[];
  if(!m.description?.trim()) issues.push('Isi caption');
  if(!m.feeds?.length||!m.stories?.length) issues.push('Lengkapi feed dan story');
  if(!m.scenes.some(s=>s.kind==='video')) issues.push('Perlu minimal satu video');
  const past=published(root);
  let seconds=0;
  for(const [i,s] of m.scenes.entries()){
    const n=i+1;
    const story=m.stories.find(x=>x.url===s.sourceUrl&&x.status==='dipilih');
    if(!story||!story.development?.trim()) issues.push(n+': story dipilih dengan URL yang sama dan perkembangan wajib');
    if([s.sourceUrl,s.footageUrl].some(u=>!/^https:\/\//.test(u)||new URL(u).hostname==='news.google.com')) issues.push(n+': gunakan URL asli');
    if(story){
      const old=match(past,story);
      if(old&&old.id!==relative(root,dir).replaceAll('\\','/')){
        if(story.development===old.development) issues.push(n+': fakta sama dengan '+old.id);
        else warnings.push(n+': bandingkan perkembangan dengan '+old.id);
      }
    }
    const estimate=s.narration.split(/\s+/).length/2.4;
    seconds+=estimate;
    try{
      const meta=probe(local(dir,s.asset));
      const v=meta.streams.find(x=>x.codec_type==='video');
      if(!v?.width) issues.push(n+': visual tidak terbaca');
      if(s.kind==='video'){
        const available=Number(v?.duration??meta.format.duration)-(s.inSeconds??0);
        if(!(available>0)) issues.push(n+': offset di luar klip');
        else if(available<estimate) warnings.push(n+': klip mungkin lebih pendek dari VO');
      }
    }catch{issues.push(n+': cek file '+s.asset)}
    if(s.title.length>95||s.label.length>35||(s.visualCredit||s.credit).length>85) warnings.push(n+': teks panjang, gunakan visual dan cek preview');
    if(s.label.length>150&&!s.visualNote) issues.push(n+': ringkas catatan visual menjadi maksimal 150 karakter');
  }
  if(seconds>(m.preferences?.seconds??90)) warnings.push('Perkiraan VO melebihi target');
  const ledger=checkClaims(m);
  issues.push(...ledger.issues);
  warnings.push(...ledger.warnings);
  return {valid:!issues.length,issues,warnings,estimatedSeconds:Math.ceil(seconds)};
}

export function preview(dir,m,number){
  const cli=join(dirname(createRequire(import.meta.url).resolve('@remotion/cli/package.json')),'remotion-cli.js');
  const frames=[];
  const thumb=number!==undefined;
  if(!m.scenes.length||thumb&&!m.scenes[number-1]) throw Error('Pilih nomor adegan yang tersedia');
  const out=join(dir,'preview',randomUUID());
  mkdirSync(out,{recursive:true});
  const theme=m.theme??themeSettings()??{};
  const brand=stageBrand(dir,theme);
  for(const [i,scene] of m.scenes.entries()){
    if(thumb&&i+1!==Number(number)) continue;
    local(dir,scene.asset);
    const props=join(out,(i+1)+'.json');
    const file=thumb?join(dir,'thumbnail.png'):join(out,(i+1)+'.png');
    const captions=thumb?[]:[{start:0,end:1000,text:scene.narration.slice(0,48)}];
    // Frame terakhir dari 1 detik agar lower-third sudah tampil penuh.
    const speaker=scene.speaker&&{...scene.speaker,start:0,seconds:undefined};
    save(props,{title:m.project.title,edition:m.edition,voice:null,scenes:[{...scene,speaker,captions,frames:30}],theme,brand});
    execFileSync(process.execPath,[cli,'still','News.jsx','News',file,'--frame=29','--props='+props,'--public-dir='+dir,'--log=error','--overwrite'],{cwd:import.meta.dirname,timeout:180000});
    frames.push({number:i+1,file});
  }
  return {frames,mode:thumb?'thumbnail':'Storyboard awal tanpa VO',theme:resolveTheme(theme).template+' '+resolveTheme(theme).format};
}

// Contoh frame tema memakai sampul proyek sebagai visual pengganti.
export function themePreview(){
  const info=project();
  const visual=info.cover||info.profile;
  if(!visual) throw Error('Perlu brand cover atau profile untuk contoh visual');
  const dir=join(info.branding,'theme-preview');
  mkdirSync(join(dir,'assets'),{recursive:true});
  const asset='assets/sample'+visual.slice(visual.lastIndexOf('.')).toLowerCase();
  copyFileSync(visual,join(dir,asset));
  const theme=themeSettings()??{};
  const brand=stageBrand(dir,theme);
  const scene={title:'Contoh judul berita utama hari ini untuk melihat tata letak',label:'Nasional',kind:'image',asset,fit:'cover',
    sourceName:'Nama penerbit',credit:'Kredit visual',visualNote:'Catatan visual atau konteks arsip tampil di sini',frames:30,
    captions:[{start:0,end:1000,text:'Contoh subtitle yang dibacakan VO'}]};
  const props=join(dir,'props.json'),file=join(info.branding,'theme-preview.png');
  save(props,{title:info.title,edition:new Date().toLocaleDateString('id-ID',{timeZone:'Asia/Jakarta',dateStyle:'long'}),voice:null,scenes:[scene],theme,brand});
  const cli=join(dirname(createRequire(import.meta.url).resolve('@remotion/cli/package.json')),'remotion-cli.js');
  execFileSync(process.execPath,[cli,'still','News.jsx','News',file,'--frame=0','--props='+props,'--public-dir='+dir,'--log=error','--overwrite'],{cwd:import.meta.dirname,timeout:180000});
  const look=resolveTheme(theme);
  return {file,theme:look,warnings:themeWarnings(look),next:'Buka gambar dan tunjukkan ke pengguna. Ubah dengan theme bila belum sesuai.'};
}

export function quality(dir){
  const status=join(dir,'status.json');
  const state=read(status);
  try{
    const result=qa(dir);
    save(join(dir,'qa.json'),result);
    if(state.status!=='success') save(status,{...state,status:result.technical==='passed'?'review':'qa_failed',technical:result.technical,error:null});
    return result;
  }catch(error){
    if(state.status!=='success') save(status,{...state,status:'qa_failed',error:error.message.slice(-500)});
    throw error;
  }
}

export function approve(dir,id,note){
  const status=join(dir,'status.json'),state=read(status);
  if(state.status!=='review'||read(join(dir,'qa.json')).technical!=='passed'||!note?.trim()) throw Error('Perlu QA lulus dan catatan pemeriksaan editorial');
  const files=deliver(dir,id);
  const result={...state,status:'success',files,review:note,approvedAt:new Date().toISOString()};
  const log=join(folder,'history');
  mkdirSync(log,{recursive:true});
  save(join(log,id.replace('/','-')+'.json'),result);
  save(status,result);
  return {id,status:'success',files,sources:join(dir,'sources.md')};
}
