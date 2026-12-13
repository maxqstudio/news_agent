import {existsSync, mkdirSync, readFileSync, writeFileSync, copyFileSync, renameSync} from 'node:fs';
import {join, resolve, extname, basename} from 'node:path';
import {randomUUID} from 'node:crypto';
import {execFileSync} from 'node:child_process';

const base = resolve(import.meta.dirname, '..');
const folder = join(base, 'project');
const config = join(folder, 'project.json');

export function initProject(name, title = name, hashtags = '') {
  if (!name?.trim() || !title?.trim()) throw Error('Masukkan nama proyek dan judul.');
  mkdirSync(folder, {recursive: true});
  if (existsSync(config)) throw Error('Proyek sudah ada. Gunakan clone terpisah untuk proyek baru.');
  for (const sub of ['output', 'branding']) mkdirSync(join(folder, sub), {recursive: true});
  writeFileSync(config, JSON.stringify({name, title, hashtags}, null, 2), {flag: 'wx'});
  return project();
}

function settings() {
  if (!existsSync(config)) throw Error('Jalankan node video/news_agent.mjs init "Nama proyek"');
  return JSON.parse(readFileSync(config, 'utf8').replace(/^\uFEFF/, ''));
}

function picture(path) {
  if(!path || !/\.(jpg|jpeg|png|webp)$/i.test(path) || !existsSync(path)) return false;
  try {
    const probe=join(import.meta.dirname,'node_modules/@remotion/compositor-win32-x64-msvc/ffprobe.exe');
    const data=execFileSync(probe,['-v','error','-select_streams','v:0','-show_entries','stream=width,height,codec_name','-of','json',resolve(path)],{encoding:'utf8',timeout:10000,windowsHide:true});
    const stream=JSON.parse(data).streams[0];
    return stream.width>0 && stream.height>0 && ['png','mjpeg','webp'].includes(stream.codec_name);
  } catch {return false}
}

export function project() {
  const {name, title, hashtags = '', legacyRoot, bio='', profile, cover} = settings();
  if (![name,title,hashtags].every(v=>typeof v==='string' && !/[\r\n]/.test(v)) || !name.trim() || !title.trim()) throw Error('Periksa project/project.json');
  const dir = legacyRoot === true ? base : folder;
  const branding=join(dir,'branding');
  const result={name,title,hashtags,bio,config,branding,work:join(folder,'work'),output:join(dir,'output'),missing:[]};
  if(!bio.trim()) result.missing.push('bio');
  for(const [key,file] of Object.entries({profile,cover})){
    const path=file && join(branding,file);
    if(!picture(path)) result.missing.push(key);
    else result[key]=path;
  }
  return {...result,ready:result.missing.length===0};
}

export function setBrand(key,value){
  if(!['name','title','hashtags','bio','profile','cover'].includes(key)||!value?.trim()||/[\r\n]/.test(value)) throw Error('brand name|title|hashtags|bio|profile|cover "nilai atau file"');
  const data=settings();
  if(['profile','cover'].includes(key)){
    if(!picture(value)) throw Error('Perlu gambar PNG, JPEG atau WebP yang dapat dibaca FFprobe.');
    const dest=project().branding;
    mkdirSync(dest,{recursive:true});
    const file=key+'-'+randomUUID()+extname(basename(value));
    copyFileSync(value,join(dest,file));
    data[key]=file;
  } else data[key]=value.trim();
  const tmp=config+'.'+randomUUID();
  writeFileSync(tmp,JSON.stringify(data,null,2));
  renameSync(tmp,config);
  return project();
}

export function readyProject(){
  const info=project();
  if(!info.ready) throw Error('Lengkapi branding dahulu melalui brand: '+info.missing.join(', '));
  return info;
}
