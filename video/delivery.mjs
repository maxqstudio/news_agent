import {existsSync,mkdirSync,renameSync,copyFileSync,readdirSync,statSync,readFileSync,writeFileSync,unlinkSync,constants} from 'node:fs';
import {join,dirname} from 'node:path';
import {randomUUID} from 'node:crypto';
import {project} from './project.mjs';
import {save,read} from './workspace.mjs';

const pair=['news.mp4','description.txt'];
export function deliver(dir,id){
  const output=project().output;
  const dest=join(output,id);
  if(existsSync(dest)){
    if(readdirSync(dest).length!==2||!pair.every(f=>existsSync(join(dest,f))&&readFileSync(join(dir,f)).equals(readFileSync(join(dest,f))))) throw Error('Folder unggahan sudah terisi: '+dest);
  }else{
    mkdirSync(dirname(dest),{recursive:true});
    const stage=join(dir,'delivery-'+randomUUID());
    mkdirSync(stage);
    for(const file of pair){
      if(!statSync(join(dir,file)).size) throw Error('File kosong '+file);
      copyFileSync(join(dir,file),join(stage,file),constants.COPYFILE_EXCL);
    }
    renameSync(stage,dest);
  }
  return pair.map(f=>join(dest,f));
}

export function organize(apply){
  const {output,work}=project();
  const dirs=(p,re)=>existsSync(p)?readdirSync(p,{withFileTypes:true}).filter(e=>e.isDirectory()&&re.test(e.name)).map(e=>e.name):[];
  const records=[];
  for(const date of dirs(output,/^\d{4}-\d\d-\d\d$/)) for(const slot of dirs(join(output,date),/^(?:[01]\d|2[0-3])(?:00|30)$/)){
    const id=date+'/'+slot,src=join(output,id),dest=join(work,id);
    const names=readdirSync(src);
    if(names.length===2&&pair.every(f=>names.includes(f))) continue;
    const state=names.includes('status.json')?read(join(src,'status.json')).status:null;
    const notes=names.length===1&&names[0]==='headlines.md';
    const lock='.news_agent.lock';
    if(existsSync(dest)||names.includes(lock)||(!notes&&!['success','review','no_update','failed','partial','cancelled'].includes(state))){
      records.push({id,skip:true,state});continue;
    }
    records.push({id,state});
    if(!apply) continue;
    mkdirSync(dirname(dest),{recursive:true});
    writeFileSync(join(src,lock),String(process.pid),{flag:'wx'});
    let moved=false;
    try{
      renameSync(src,dest);
      moved=true;
      for(const name of ['qa.json','workflow.json','events.jsonl']){
        const file=join(dest,name);
        if(existsSync(file)){
          const escaped=p=>JSON.stringify(p).slice(1,-1);
          save(file,readFileSync(file,'utf8').replaceAll(escaped(src),escaped(dest)));
        }
      }
      if(state==='success') deliver(dest,id);
    }catch(error){
      if(moved&&!existsSync(src)){renameSync(dest,src);moved=false}
      throw error;
    }finally{unlinkSync(join(moved?dest:src,lock))}
  }
  return {apply,records,work};
}
