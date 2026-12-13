import {existsSync, mkdirSync, readFileSync, writeFileSync, copyFileSync, renameSync} from 'node:fs';
import {join, resolve, extname, basename} from 'node:path';
import {randomUUID} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {bins} from './media.mjs';
import {resolveTheme, themeWarnings, templates, formats, fonts, colorKeys, logoPositions, watermarkPositions, datePositions, safezoneModes} from './theme.mjs';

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
    const probe=join(bins,process.platform==='win32'?'ffprobe.exe':'ffprobe');
    const data=execFileSync(probe,['-v','error','-select_streams','v:0','-show_entries','stream=width,height,codec_name','-of','json',resolve(path)],{encoding:'utf8',timeout:10000,windowsHide:true});
    const stream=JSON.parse(data).streams[0];
    return stream.width>0 && stream.height>0 && ['png','mjpeg','webp'].includes(stream.codec_name);
  } catch {return false}
}

export function project() {
  const {name, title, hashtags = '', legacyRoot, bio='', profile, cover, logo, theme} = settings();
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
  const logoPath=logo && join(branding,logo);
  if(picture(logoPath)) result.logo=logoPath;
  const look=resolveTheme(theme);
  result.theme={...look,warnings:themeWarnings(look)};
  if(!look.configured) result.layout='Tema layout belum dipilih. Tanyakan pengguna: pakai template (klasik, sorot, kartu) atau bebas (atur warna, font, logo dan format sendiri). Sampai dipilih, video memakai klasik 9:16.';
  return {...result,ready:result.missing.length===0};
}

export function setBrand(key,value){
  if(!['name','title','hashtags','bio','profile','cover','logo'].includes(key)||!value?.trim()||/[\r\n]/.test(value)) throw Error('brand name|title|hashtags|bio|profile|cover|logo "nilai atau file"');
  const data=settings();
  if(['profile','cover','logo'].includes(key)){
    if(!picture(value)) throw Error('Perlu gambar PNG, JPEG atau WebP yang dapat dibaca FFprobe.');
    const dest=project().branding;
    mkdirSync(dest,{recursive:true});
    const file=key+'-'+randomUUID()+extname(basename(value));
    copyFileSync(value,join(dest,file));
    data[key]=file;
  } else data[key]=value.trim();
  write(data);
  return project();
}

function write(data){
  const tmp=config+'.'+randomUUID();
  writeFileSync(tmp,JSON.stringify(data,null,2));
  renameSync(tmp,config);
}

const themeHelp='theme | theme template klasik|sorot|kartu | theme format 9:16|4:5|1:1|16:9 | theme color '+colorKeys.join('|')+' #RRGGBB | theme font heading|body NamaFont|fileFont | theme logo '+logoPositions.join('|')+' | theme watermark '+watermarkPositions.join('|')+' [opasitas 0.1-1] | theme date '+datePositions.join('|')+' | theme reset | theme preview';

// Tema layout disimpan di project.json. Agent hanya memilih nilai, tidak
// menulis kode komposisi.
export function setTheme(key,...values){
  const data=settings();
  if(!key){
    const info=project();
    return {theme:info.theme,layout:info.layout,options:{watermark:watermarkPositions,date:datePositions,safezone:safezoneModes,templates:Object.fromEntries(Object.entries(templates).map(([k,v])=>[k,v.description])),formats:Object.fromEntries(Object.entries(formats).map(([k,v])=>[k,v.label])),fonts,colors:colorKeys,logo:logoPositions},usage:themeHelp};
  }
  const theme={...(data.theme??{})};
  const [a,b]=values;
  if(key==='template'){
    if(!templates[a]) throw Error('Template: '+Object.keys(templates).join(', '));
    // Ganti template = mulai dari warna dan font bawaan template itu.
    Object.assign(theme,{template:a,colors:{},fonts:{}});
    delete theme.logo;
  }else if(key==='format'){
    if(!formats[a]) throw Error('Format: '+Object.keys(formats).join(', '));
    theme.format=a;
  }else if(key==='color'){
    if(!colorKeys.includes(a)||!/^#[0-9a-f]{6}$/i.test(b??'')) throw Error('theme color '+colorKeys.join('|')+' #RRGGBB');
    theme.colors={...theme.colors,[a]:b.toLowerCase()};
  }else if(key==='font'){
    if(!['heading','body'].includes(a)||!b?.trim()) throw Error('theme font heading|body '+fonts.join('|')+'|C:\\font.ttf');
    let value=fonts.find(f=>f.toLowerCase()===b.trim().toLowerCase());
    if(!value){
      if(!/\.(ttf|otf|woff2?)$/i.test(b)||!existsSync(b)) throw Error('Font tersedia: '+fonts.join(', ')+'. Atau berikan file TTF, OTF, WOFF atau WOFF2.');
      const dest=project().branding;
      mkdirSync(dest,{recursive:true});
      const file='font-'+a+'-'+randomUUID().slice(0,8)+extname(b).toLowerCase();
      copyFileSync(b,join(dest,file));
      value='file:'+file;
    }
    theme.fonts={...theme.fonts,[a]:value};
  }else if(key==='logo'){
    if(!logoPositions.includes(a)) throw Error('theme logo '+logoPositions.join('|'));
    theme.logo=a;
  }else if(key==='watermark'){
    if(!watermarkPositions.includes(a)) throw Error('theme watermark '+watermarkPositions.join('|')+' [opasitas 0.1-1]');
    if(b!==undefined&&!(Number(b)>=0.1&&Number(b)<=1)) throw Error('Opasitas watermark 0.1 sampai 1');
    theme.watermark=a;
    if(b!==undefined) theme.watermarkOpacity=Number(b);
  }else if(key==='date'){
    if(!datePositions.includes(a)) throw Error('theme date '+datePositions.join('|'));
    theme.date=a;
  }else if(key==='safezone'){
    if(!safezoneModes.includes(a)) throw Error('theme safezone '+safezoneModes.join('|'));
    theme.safezone=a;
  }else if(key==='reset'){
    for(const k of Object.keys(theme)) if(k!=='template') delete theme[k];
    theme.template??='klasik';
  }else throw Error(themeHelp);
  theme.template??='klasik';
  data.theme=theme;
  write(data);
  const info=project();
  if((info.theme.logo!=='tidak'||info.theme.watermark!=='tidak')&&!info.logo&&!info.profile) info.theme.warnings.push('Logo belum ada. Gunakan brand logo atau brand profile.');
  return {theme:info.theme,next:'theme preview untuk melihat contoh frame'};
}

// Tema yang disalin ke edisi saat dibuat (agar edisi berjalan tidak berubah).
export function themeSettings(){
  return settings().theme;
}

// Salin logo dan font berkas ke folder publik render (folder edisi).
export function stageBrand(dir,theme){
  const info=project();
  const look=resolveTheme(theme);
  const target=join(dir,'brand');
  mkdirSync(target,{recursive:true});
  const brand={};
  const logo=info.logo||info.profile;
  if((look.logo!=='tidak'||look.watermark!=='tidak')&&logo){
    const name='logo'+extname(logo).toLowerCase();
    copyFileSync(logo,join(target,name));
    brand.logo='brand/'+name;
  }
  for(const font of Object.values(look.fonts)){
    if(!font.startsWith('file:')) continue;
    const source=join(info.branding,font.slice(5));
    if(!existsSync(source)) throw Error('File font tidak ditemukan: '+source+'. Atur ulang dengan theme font.');
    copyFileSync(source,join(target,font.slice(5)));
  }
  return brand;
}

export function readyProject(){
  const info=project();
  if(!info.ready) throw Error('Lengkapi branding dahulu melalui brand: '+info.missing.join(', '));
  return info;
}
