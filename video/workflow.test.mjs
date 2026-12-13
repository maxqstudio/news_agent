import {test} from 'node:test';
import assert from 'node:assert/strict';
import {rank,similar,match} from './discovery.mjs';
import {validate} from './production.mjs';
import {mkdtempSync, mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {published} from './discovery.mjs';

const now=Date.parse('2026-01-02T12:00:00Z');
const item={title:'Gempa besar mengguncang kota Bandung',url:'https://a.test/post',published:new Date(now).toISOString()};
test('group variants, preserve sources and show transparent signal',()=>{
  const other={...item,title:'Kota Bandung diguncang gempa besar',url:'https://b.test/story'};
  const rows=rank([item,other],[{topic:'Bandung',order:1}],[],now);
  assert.equal(rows.length,1);
  assert.equal(rows[0].score,85);
  assert.equal(rows[0].domains.length,2);
  assert.equal(match([item],other).url,item.url);
  assert.equal(similar(item.title,'Kebijakan baru sekolah Bandung'),false);
});
test('exclude future and undated articles, limit results',()=>{
  assert.equal(rank([{...item,published:'?'},{...item,published:new Date(now+1).toISOString()}],[],[],now).length,0);
  assert.equal(rank(Array.from({length:15},(_,i)=>({...item,title:'Tema '+i,url:item.url+i})),[],[],now).length,10);
});
test('history only counts covered stories; incomplete input fails preflight',t=>{
  const root=mkdtempSync(join(tmpdir(),'news-agent-'));
  t.after(()=>rmSync(root,{recursive:true,force:true}));
  const dir=join(root,'2026-01-02','1200');
  mkdirSync(dir,{recursive:true});
  writeFileSync(join(dir,'status.json'),JSON.stringify({status:'success',stories:[item,{url:'https://b.test'}]}));
  writeFileSync(join(dir,'edition.json'),JSON.stringify({scenes:[{sourceUrl:item.url}]}));
  assert.deepEqual(published(root).map(s=>s.url),[item.url]);
  assert.equal(validate(dir,{scenes:[]},root).valid,false);
});
