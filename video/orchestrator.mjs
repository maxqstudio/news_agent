import {join} from 'node:path';
import {appendFileSync,existsSync,readFileSync,statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {read,save} from './workspace.mjs';
import {validate,preview,quality,approve} from './production.mjs';
import {history,readPage,search} from './research.mjs';
import {published,match} from './discovery.mjs';
import {project} from './project.mjs';

export function lastOpen(root){
  const pending=history(root).filter(s=>['active','failed','partial','rendered','review','qa_failed'].includes(s.status)&&existsSync(join(root,s.id,'workflow.json')));
  if(pending.length!==1) throw Error('Sebutkan ID edisi. Cek status. Aktif: '+pending.map(s=>s.id).join(', '));
  return pending[0].id;
}
export function logs(dir){
  const path=join(dir,'events.jsonl');
  return existsSync(path)?readFileSync(path,'utf8').trim().split('\n').slice(-20).map(line=>JSON.parse(line)):[];
}
export function checkpoint(dir,stage,extra={}){
  const event={time:new Date().toISOString(),stage,...extra};
  save(join(dir,'workflow.json'),event);
  appendFileSync(join(dir,'events.jsonl'),JSON.stringify(event)+'\n');
  return event;
}

// Bila tema belum dipilih, agent menanyakan pengguna sekali (template atau
// bebas) tanpa menghentikan riset. Edisi tetap bisa jalan dengan klasik 9:16.
function layout(m){
  if(m.theme) return {};
  const info=project();
  return info.layout?{layout:info.layout,themeOptions:'theme'}:{};
}

export async function advance(root,id,action,note,number='1'){
  const dir=join(root,id),status=join(dir,'status.json'),manifest=join(dir,'edition.json'),wf=join(dir,'workflow.json');
  const state=read(status),m=read(manifest),last=existsSync(wf)?read(wf):{};
  const result=(stage,next,details={},record={})=>({id,topic:m.topic,...checkpoint(dir,stage,record),next,...details});
  if(['success','cancelled','no_update'].includes(state.status)) return {id,stage:state.status,next:'report '+id};
  if(action==='cancel'){
    save(status,{...state,status:'cancelled',reason:note||'Dibatalkan pengguna'});
    return result('cancelled','Bahan dipertahankan.');
  }
  if(action==='approve'){
    const delivered=approve(dir,id,note);
    return result('success','Serahkan hasil lokal.',delivered);
  }
  if(existsSync(join(dir,'news.mp4'))){
    if(state.status==='review'&&existsSync(join(dir,'qa.json'))) return result('review','Periksa still dan VO lalu approve atau revise.',read(join(dir,'qa.json')));
    return check();
  }
  function check(){
    const qa=quality(dir);
    return result(qa.technical==='passed'?'review':'qa_failed',qa.technical==='passed'?'Periksa still dan VO lalu approve atau revise.':'Periksa issues lalu revise.',qa);
  }
  const chosen=m.stories.find(s=>s.status==='dipilih');
  if(!chosen){
    const candidate=m.stories.find(s=>s.status==='perlu verifikasi');
    const target=candidate?.url||m.topic;
    const file=join(dir,'research.json');
    let research;
    if(action!=='retry'&&existsSync(file)) research=read(file);
    else{
      checkpoint(dir,'research');
      try{
        if(target.startsWith('https://')){
          const data=await readPage(target);
          research={url:data.url,title:data.title,published:data.published,excerpt:data.paragraphs.slice(0,650),media:data.media.slice(0,3)};
        }else{
          const data=await search(target,'ID','1');
          research={checkedWib:data.checkedWib,provider:data.provider??'Google News',searxError:data.searxError,items:data.items.slice(0,4).map(s=>({title:s.title,domain:s.domain,link:s.link,published:s.published}))};
        }
        save(file,research);
      }catch(error){research={error:error.message,alternative:'Gunakan scan, web, article atau browser.'}}
    }
    return result('verify','Verifikasi artikel dan perkembangan. Catat feed dan story berstatus dipilih lalu resume '+id,
      {research,storyKey:candidate?.key??'utama',previous:match(published(root),candidate??{title:m.topic,url:target}),preferences:m.preferences,...layout(m)});
  }
  const missing=[];
  if(!m.feeds.length) missing.push('feed');
  if(!m.scenes.some(s=>s.kind==='video')) missing.push('find-footage, video/import, inspect, scene');
  if(!m.description?.trim()) missing.push('caption');
  if(missing.length) return result('prepare','Lengkapi bahan lalu resume '+id+'. Catat setiap angka, nama penting dan kutipan dengan claim ID sebelum resume.',{missing,source:chosen.url,scenes:m.scenes.length,claims:m.claims?.length??0,...layout(m)});
  const validation=validate(dir,m,root);
  if(!validation.valid) return result('repair','Koreksi input lalu resume '+id,validation);
  const digest=createHash('sha256').update(JSON.stringify(m)).update(JSON.stringify(m.scenes.map(s=>statSync(join(dir,s.asset)).mtimeMs))).digest('hex');
  if(last.digest!==digest||!['preview','rendering','render_failed'].includes(last.stage)){
    const board=preview(dir,m);
    return result('preview','Buka semua still. Bila sesuai panggil resume '+id+' checked NOMOR_THUMBNAIL. Bila salah koreksi lalu resume.',{...board,warnings:validation.warnings},{digest,frames:board.frames});
  }
  if(last.stage==='preview'&&note!=='checked') return {id,...last,next:'Periksa preview lalu resume '+id+' checked NOMOR_THUMBNAIL'};
  const pick=last.number??number;
  if(!/^[1-9]\d*$/.test(pick)||!m.scenes[+pick-1]) throw Error('Nomor thumbnail tidak valid');
  if(last.stage==='preview'||!existsSync(join(dir,'thumbnail.png'))) preview(dir,m,pick);
  checkpoint(dir,'rendering',{digest,number:pick});
  try{
    execFileSync(process.execPath,[join(import.meta.dirname,'edition.mjs'),manifest],{stdio:['ignore','inherit','inherit']});
  }catch(error){
    checkpoint(dir,'render_failed',{digest,number:pick,error:read(status).error??error.message});
    throw error;
  }
  return check();
}
