import {existsSync} from 'node:fs';
import {join} from 'node:path';

export const wib = now => new Date(now.getTime()+7*3600000).toISOString().slice(0,19).replace('T',' ')+' WIB';
export function getRunSlot({now=new Date(),date,slot,outputRoot='output',workRoot}={}) {
  const currentWib=wib(now);
  date ??= currentWib.slice(0,10);
  slot ??= currentWib.slice(11,13)+'00';
  if(!/^\d{4}-\d\d-\d\d$/.test(date)||new Date(date).toISOString().slice(0,10)!==date) throw Error('Tanggal YYYY-MM-DD tidak valid');
  if(!/^(?:[01]\d|2[0-3])(?:00|30)$/.test(slot)) throw Error('HH00 or HH30');
  const choices=slot.endsWith('00')?[slot,slot.slice(0,2)+'30']:[slot];
  const selectedSlot=choices.find(s=>!existsSync(join(outputRoot,date,s))&&(!workRoot||!existsSync(join(workRoot,date,s))))??null;
  return {currentWib,date,selectedSlot,status:selectedSlot?'ready':'no_slot',fallbackUsed:!!selectedSlot&&selectedSlot!==slot,
    relativeFolder:selectedSlot?'output/'+date+'/'+selectedSlot:null};
}
