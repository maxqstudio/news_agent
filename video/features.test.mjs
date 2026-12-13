import {test} from 'node:test';
import assert from 'node:assert/strict';
import {speak, align, normalize} from './lexicon.mjs';
import {checkClaims, numbers} from './claims.mjs';
import {resolveTheme, contrast, themeWarnings} from './theme.mjs';

const lexicon = {BMKG: 'be em ka ge', 'Rp1,2 T': 'satu koma dua triliun rupiah'};

test('lexicon changes VO only and maps subtitles back to screen spelling', () => {
  const r = speak('Menurut BMKG, kerugian Rp1,2 T — kata pejabat.', lexicon);
  assert.equal(r.spoken, 'Menurut be em ka ge, kerugian satu koma dua triliun rupiah — kata pejabat.');
  const words = r.spoken.split(/\s+/).map((part, i) => ({part, start: i * 100, end: i * 100 + 90}));
  const shown = align(r.segments, words);
  assert.deepEqual(shown.map(w => w.part), ['Menurut', 'BMKG,', 'kerugian', 'Rp1,2 T —', 'kata', 'pejabat.']);
  assert.deepEqual([shown[1].start, shown[1].end], [100, 490]);
  assert.equal(speak('BMKGX tetap', lexicon).changed, false);
  assert.equal(align(r.segments, [{part: 'lain', start: 0, end: 1}]), null);
  assert.equal(normalize('Émile-1,2'), 'emile12');
});

test('claim ledger blocks unsupported numbers and quotes', () => {
  const scene = {title: 'Banjir', narration: 'Air naik 1,2 meter dan 3.400 warga mengungsi. Kepala BPBD menyebut "situasi terkendali".'};
  const empty = checkClaims({scenes: [scene], claims: []});
  assert.equal(empty.issues.length, 2);
  assert.deepEqual(numbers(scene.narration), ['1,2', '3.400']);
  const claims = [{text: 'Air naik 1,2 meter; 3.400 warga mengungsi', sources: ['https://a.test', 'https://b.test']},
    {text: 'Kepala BPBD: situasi terkendali', sources: ['https://a.test']}];
  const full = checkClaims({scenes: [scene], claims});
  assert.deepEqual(full.issues, []);
  assert.ok(full.warnings.some(w => w.includes('satu sumber')));
  const quoted = checkClaims({scenes: [{...scene, speaker: {name: 'Isnawa Adji'}}], claims});
  assert.ok(quoted.warnings.some(w => w.includes('Isnawa Adji')));
  assert.equal(checkClaims({scenes: [{...scene, narration: 'Air naik 11,2 meter.'}], claims}).issues.length, 1);
});

test('theme defaults keep v1.1 look and validate colors', () => {
  const base = resolveTheme(undefined);
  assert.equal(base.template, 'klasik');
  assert.deepEqual([base.width, base.height, base.configured], [1080, 1920, false]);
  const custom = resolveTheme({template: 'kartu', format: '16:9', colors: {accent: '#FF0000', text: 'red'}, fonts: {heading: 'Comic'}, logo: 'tidak'});
  assert.deepEqual([custom.width, custom.height, custom.colors.accent, custom.colors.text, custom.fonts.heading, custom.logo], [1920, 1080, '#ff0000', '#111827', 'Plus Jakarta Sans', 'tidak']);
  assert.deepEqual([base.watermark, base.watermarkOpacity, base.date, base.safezone], ['tidak', 0.8, 'header', 'reels']);
  const marked = resolveTheme({watermark: 'kanan-bawah', watermarkOpacity: 0.5, date: 'footer', safezone: 'tidak'});
  assert.deepEqual([marked.watermark, marked.watermarkOpacity, marked.date, marked.safezone], ['kanan-bawah', 0.5, 'footer', 'tidak']);
  assert.equal(resolveTheme({watermarkOpacity: 5}).watermarkOpacity, 0.8);
  assert.equal(contrast('#000000', '#ffffff'), 21);
  assert.equal(themeWarnings(resolveTheme({template: 'klasik', colors: {text: '#111111'}})).length, 1);
});
