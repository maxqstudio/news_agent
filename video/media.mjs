import {execFileSync} from 'node:child_process';
import {join,resolve,basename} from 'node:path';
import {existsSync,readFileSync,writeFileSync,mkdirSync,statSync,readdirSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import {resolveTheme} from './theme.mjs';

const windows=process.platform==='win32';
export const bins=join(import.meta.dirname,'node_modules/@remotion',windows?'compositor-win32-x64-msvc':process.platform==='darwin'?'compositor-darwin-'+process.arch:'compositor-linux-'+process.arch+'-gnu');
const exe=name=>join(bins,windows?name+'.exe':name);
const ytdlp=join(import.meta.dirname,windows?'.bin/yt-dlp.exe':'.bin/yt-dlp');
const run=(exe,args)=>execFileSync(exe,args,{encoding:'utf8',timeout:300000,maxBuffer:8e6,windowsHide:true});
const ff=(...args)=>run(exe('ffmpeg'),['-nostdin','-v','error','-xerror',...args]);
export const probe=file=>JSON.parse(run(exe('ffprobe'),['-v','error','-show_entries','stream=codec_type,codec_name,width,height,duration,avg_frame_rate:format=duration','-of','json',file]));
const read=file=>JSON.parse(readFileSync(file,'utf8'));
export const doctor=()=>Object.fromEntries([ytdlp,exe('ffmpeg'),exe('ffprobe'),...['@remotion/cli','node-edge-tts','cheerio','fast-xml-parser'].map(n=>join(import.meta.dirname,'node_modules',n))].map(f=>[f,existsSync(f)]));
export function local(dir,name){
  if(!/^assets\/[a-zA-Z0-9_-]+\.(mp4|webm|mov|mkv|jpg|jpeg|webp|png)$/i.test(name)) throw Error('Gunakan assets/nama.mp4 atau assets/nama.jpg');
  return resolve(dir,name);
}
export function findVideos(query){
  if(!query?.trim()) throw Error('Isi kata pencarian');
  const data=JSON.parse(run(ytdlp,['--ignore-config','--flat-playlist','--dump-single-json','--','ytsearch10:'+query]));
  return data.entries.map(({title,url,channel,duration})=>({title,url,channel,duration}));
}
export function clip(dir,source,start,length){
  if(!Number.isFinite(+start)||+start<0||!Number.isFinite(+length)||+length<=0) throw Error('Perlu offset dan durasi detik');
  const asset='assets/'+randomUUID().slice(0,12)+'.mp4';
  ff('-ss',start,'-i',local(dir,source),'-t',length,'-an','-c:v','libx264','-pix_fmt','yuv420p',local(dir,asset));
  return {asset,source,offsetInSource:+start,...probe(local(dir,asset))};
}
export async function download(dir,url,kind){
  if(new URL(url).protocol!=='https:') throw Error('Perlu URL HTTPS');
  const stem='assets/'+randomUUID().slice(0,12);
  let asset;
  if(kind==='photo'){
    const res=await fetch(url,{signal:AbortSignal.timeout(30000)});
    const ext={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[res.headers.get('content-type')?.split(';')[0]];
    if(!res.ok||!ext) throw Error('Gunakan tautan gambar langsung JPG, PNG atau WebP');
    asset=stem+'.'+ext;
    writeFileSync(local(dir,asset),Buffer.from(await res.arrayBuffer()),{flag:'wx'});
  }else{
    run(ytdlp,['--ignore-config','--no-playlist','--no-progress','--ffmpeg-location',bins,'-f','bv*[ext=mp4][height<=1080]/b[ext=mp4]/bv*/b','-o',resolve(dir,stem+'.%(ext)s'),'--',url]);
    asset='assets/'+readdirSync(join(dir,'assets')).find(f=>f.startsWith(basename(stem)+'.')&&/\.(mp4|mov|webm|mkv)$/.test(f));
  }
  return {asset,url,...probe(local(dir,asset))};
}
function frame(file,time,out){
  ff('-ss',String(time),'-i',file,'-frames:v','1','-vf','scale=540:-2',out);
  if(!statSync(out).size) throw Error('Frame kosong');
  return out;
}
export function inspect(dir,asset,...times){
  const file=local(dir,asset);
  const info=probe(file);
  const duration=Number(info.format.duration);
  const points=times.length?times.map(Number):duration?[.1,.5,.9].map(x=>x*duration):[];
  const samples=join(dir,'samples');
  mkdirSync(samples,{recursive:true});
  return {file,...info,frames:points.map(t=>frame(file,t,join(samples,randomUUID()+'.jpg')))};
}
export function qa(dir){
  const files=['news.mp4','description.txt','script.md','vo.wav','captions.srt','sources.md','status.json','props.json','edition.json'];
  for(const f of files) if(!statSync(join(dir,f)).size) throw Error('Kosong '+f);
  const movie=join(dir,'news.mp4'),vo=join(dir,'vo.wav');
  const info=probe(movie),v=info.streams.find(s=>s.codec_type==='video'),a=info.streams.find(s=>s.codec_type==='audio');
  const duration=Number(info.format.duration),voice=Number(probe(vo).format.duration);
  const issues=[];
  const look=resolveTheme(read(join(dir,'props.json')).theme);
  if(v?.width!==look.width||v?.height!==look.height||v?.codec_name!=='h264'||v?.avg_frame_rate!=='30/1'||a?.codec_name!=='aac') issues.push('Format MP4');
  if(!(Math.abs(duration-voice)<.2)) issues.push('Durasi VO');
  const decode=(file,args)=>execFileSync(exe('ffmpeg'),['-nostdin','-v','error','-xerror','-i',file,...args,'pipe:1'],{maxBuffer:64*1024*1024,timeout:300000,windowsHide:true});
  const gray=decode(movie,['-an','-vf','scale=32:18','-pix_fmt','gray','-c:v','rawvideo','-f','image2pipe']);
  let dark=0, longest=0;
  for(let i=0;i<gray.length;i+=576){
    const pixels=gray.subarray(i,i+576);
    dark=pixels.every(x=>x<20)?dark+1:0;
    longest=Math.max(longest,dark);
  }
  if(!gray.length||longest>=15) issues.push('Layar hitam >= 0,5 detik atau video kosong');
  for(const file of [movie,vo]){
    const pcm=decode(file,['-vn','-ac','1','-ar','16000','-c:a','pcm_s16le','-f','wav']);
    const start=pcm.indexOf('data')+8;
    let peak=0;
    for(let i=start;i+1<pcm.length;i+=2) peak=Math.max(peak,Math.abs(pcm.readInt16LE(i)));
    if(start<8||peak<100) issues.push('Audio kosong: '+basename(file));
  }
  const srt=readFileSync(join(dir,'captions.srt'),'utf8');
  const times=[...srt.matchAll(/--> (\d+):(\d+):(\d+),(\d+)/g)];
  const last=times.at(-1);
  const end=last?3600*last[1]+60*last[2]+Number(last[3])+last[4]/1000:null;
  if(!last||end>duration+.15||duration-end>2) issues.push('Akhir subtitle');
  const lines=readFileSync(join(dir,'description.txt'),'utf8').split(/\r?\n/);
  const scenes=read(join(dir,'props.json')).scenes;
  if(times.length!==scenes.reduce((n,s)=>n+s.captions.length,0)) issues.push('Jumlah subtitle tidak cocok');
  const folder=join(dir,'qa',randomUUID());
  mkdirSync(folder,{recursive:true});
  let offset=0;
  const frames=scenes.map((s,i)=>{
    for(const url of [s.sourceUrl,s.footageUrl]) if(!lines.includes(url)) issues.push('URL '+url);
    const c=s.captions[Math.floor(s.captions.length/2)];
    const t=offset+(c?(c.start+c.end)/2000:s.frames/60);
    offset+=s.frames/30;
    return frame(movie,t,join(folder,(i+1)+'.jpg'));
  });
  if(Math.abs(duration-offset)>.2) issues.push('Durasi adegan');
  if(issues.length) process.exitCode=1;
  return {technical:issues.length?'failed':'passed',issues,duration,voice,end,frames,manual:'Buka tiap still dan dengarkan VO. Periksa konteks, kredit, sinkronisasi dan keterbacaan.',files:files.slice(0,7).map(f=>join(dir,f))};
}
