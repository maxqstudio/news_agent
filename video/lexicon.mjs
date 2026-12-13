// Kamus pelafalan TTS. Teks layar dan subtitle tetap memakai ejaan asli,
// hanya input Edge TTS yang memakai ejaan lisan.
import {existsSync, readFileSync} from 'node:fs';
import {join} from 'node:path';

export const defaultsFile = join(import.meta.dirname, 'lexicon.json');

const read = file => existsSync(file) ? JSON.parse(readFileSync(file, 'utf8').replace(/^﻿/, '')) : {};

// Gabungkan kamus bawaan repo dengan kamus proyek. Nilai kosong di proyek
// mematikan entri bawaan.
export function loadLexicon(projectFile) {
  const merged = {...read(defaultsFile), ...(projectFile ? read(projectFile) : {})};
  return Object.fromEntries(Object.entries(merged).filter(([key, value]) => key.trim() && typeof value === 'string' && value.trim()));
}

const escape = text => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function matcher(lexicon) {
  const keys = Object.keys(lexicon).sort((a, b) => b.length - a.length);
  if (!keys.length) return null;
  return new RegExp(`(?<![\\p{L}\\p{N}])(?:${keys.map(escape).join('|')})(?![\\p{L}\\p{N}])`, 'gu');
}

export const normalize = text => text.normalize('NFKD').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '').replace(/\p{M}/gu, '');

// Pecah narasi menjadi segmen {display, spoken}. Token yang tersentuh entri
// kamus digabung sehingga satu segmen layar bisa dibacakan beberapa kata.
export function speak(narration, lexicon = {}) {
  const tokens = [...narration.matchAll(/\S+/g)].map(m => ({start: m.index, end: m.index + m[0].length}));
  const pattern = matcher(lexicon);
  const hits = pattern ? [...narration.matchAll(pattern)].map(m => ({start: m.index, end: m.index + m[0].length})) : [];
  // Token yang berada di tengah entri kamus multi-kata digabung ke token sebelumnya.
  const merge = tokens.map(token => hits.some(h => h.start < token.start && h.end > token.start));
  const groups = [];
  tokens.forEach((token, i) => {
    if (merge[i] && groups.length) groups.at(-1).end = token.end;
    else groups.push({...token});
  });
  const segments = [];
  for (const group of groups) {
    const display = narration.slice(group.start, group.end);
    const spoken = pattern ? display.replace(pattern, key => lexicon[key]) : display;
    // Token tanpa huruf/angka (misalnya tanda pisah) ikut segmen sebelumnya.
    if (!normalize(spoken) && segments.length) {
      segments.at(-1).display += ' ' + display;
      segments.at(-1).spoken += ' ' + spoken;
    } else segments.push({display, spoken});
  }
  return {spoken: segments.map(s => s.spoken).join(' '), changed: segments.some(s => s.display !== s.spoken), segments};
}

// Petakan batas kata TTS kembali ke segmen layar memakai urutan karakter.
// Mengembalikan null bila urutan tidak cocok sehingga pemanggil memakai kata TTS.
export function align(segments, words) {
  const spans = [];
  let cursor = 0;
  for (const segment of segments) {
    const length = normalize(segment.spoken).length;
    spans.push({display: segment.display, from: cursor, to: cursor + length});
    cursor += length;
  }
  const text = segments.map(s => normalize(s.spoken)).join('');
  let position = 0;
  const timed = [];
  for (const word of words) {
    const part = normalize(word.part ?? '');
    if (!part) continue;
    if (!text.startsWith(part, position)) return null;
    timed.push({from: position, to: position + part.length, start: word.start, end: word.end});
    position += part.length;
  }
  if (position !== text.length) return null;
  const result = [];
  for (const span of spans) {
    const inside = timed.filter(w => w.from < span.to && w.to > span.from);
    if (!inside.length) {
      if (span.to > span.from) return null;
      continue;
    }
    result.push({part: span.display, start: Math.min(...inside.map(w => w.start)), end: Math.max(...inside.map(w => w.end))});
  }
  return result;
}
