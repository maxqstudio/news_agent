import {execFileSync} from 'node:child_process';
import {access, mkdir, readFile, rename, writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {cpus, freemem, totalmem} from 'node:os';
import {dirname, isAbsolute, relative, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {setTimeout as delay} from 'node:timers/promises';
import {EdgeTTS} from 'node-edge-tts';
import {readyProject, stageBrand, themeSettings} from './project.mjs';
import {resolveTheme} from './theme.mjs';
import {loadLexicon, speak, align} from './lexicon.mjs';
import {ledgerMarkdown} from './claims.mjs';

const require = createRequire(import.meta.url);
const cli = resolve(dirname(require.resolve('@remotion/cli/package.json')), 'remotion-cli.js');
const project = dirname(fileURLToPath(import.meta.url));
const fps = 30;
const sampleRate = 24000;

function remotion(args, capture = false) {
  return execFileSync(process.execPath, [cli, ...args], {
    cwd: project, encoding: 'utf8', stdio: capture ? ['ignore', 'pipe', 'inherit'] : 'inherit',
  });
}

function timestamp(milliseconds) {
  const time = new Date(Math.round(milliseconds)).toISOString();
  return time.slice(11, 23).replace('.', ',');
}

function videoDescription(manifest) {
  const headline = manifest.topic?.trim() || manifest.scenes[0]?.title?.trim() || manifest.project.name;
  const editionLine = `${manifest.project.name} | ${manifest.edition}`;
  const intro = manifest.description?.trim() || manifest.scenes.map(scene => scene.title.trim()).join('. ') + '.';
  const header = headline && headline.toLowerCase() !== manifest.project.name.toLowerCase() ? `${headline}\n${editionLine}` : editionLine;
  const body = intro && intro.toLowerCase() !== headline.toLowerCase() ? `${header}\n\n${intro}` : header;
  const articles = new Map(manifest.scenes.map(scene => [scene.sourceUrl, scene.sourceName]));
  const visuals = new Map(manifest.scenes.map(scene => [scene.footageUrl, scene.credit]));
  const lines = (entries) => [...entries].map(([url, name]) => `${name}\n${url}`).join('\n\n');
  const international = manifest.scenes.length && !manifest.scenes.some(s => /^nasional$/i.test(s.label?.trim() || '')) && manifest.scenes.some(s => /internasional|mancanegara|dunia|global/i.test(s.label || ''));
  const rawTags = manifest.hashtags ?? manifest.project.hashtags ?? '';
  const tags = international ? rawTags.replace(/#BeritaIndonesia\b/gi, '#BeritaMancanegara') : rawTags;
  return `${body}\n\nSumber berita\n\n${lines(articles)}\n\nKredit visual\n\n${lines(visuals)}\n\n${tags}`.trimEnd()+'\n';
}

function groupCaptions(words) {
  const captions = [];
  for (const word of words) {
    const previous = captions.at(-1);
    const text = previous ? `${previous.text} ${word.part}` : word.part;
    if (previous && text.length <= 48 && word.end - previous.start <= 3500) {
      previous.text = text;
      previous.end = word.end;
    } else {
      captions.push({text: word.part, start: word.start, end: word.end});
    }
  }
  return captions;
}

async function synthesize(narration) {
  const retryDelays = [10000, 20000, 35000];
  for (let attempt = 0; ; attempt++) {
    const audio = [];
    const words = [];
    const tts = new EdgeTTS({lang: 'id-ID', voice: voiceName, saveSubtitles: true, timeout: 20000});
    try {
      for await (const chunk of tts.streamAudio(narration)) {
        if (Buffer.isBuffer(chunk)) audio.push(chunk);
        else words.push(chunk);
      }
      if (audio.length && words.length) return {audio: Buffer.concat(audio), words};
      throw new Error('VO atau subtitle kosong.');
    } catch (error) {
      const nextDelay = retryDelays[attempt];
      if (!nextDelay || !/429|503|timed? ?out|ECONNRESET/i.test(error.message)) throw error;
      console.warn(`TTS sibuk. Ulang dalam ${nextDelay / 1000} detik.`);
      await delay(nextDelay);
    }
  }
}

async function makeScene(scene, index, directory) {
  const stem = `assets/voice-${index + 1}`;
  const mp3 = resolve(directory, `${stem}.mp3`);
  const voiceCache = resolve(directory, `${stem}.json`);
  const cached = await readFile(voiceCache, 'utf8').then(JSON.parse).catch(() => null);
  const speech = speak(scene.narration, lexicon);
  let words = cached?.words;
  if (cached?.voice !== voiceName || cached?.narration !== scene.narration || (cached?.spoken ?? scene.narration) !== speech.spoken || !words?.length || !await access(mp3).then(() => true, () => false)) {
    const result = await synthesize(speech.spoken);
    words = result.words;
    await writeFile(mp3, result.audio);
    await writeFile(voiceCache, JSON.stringify({voice: voiceName, narration: scene.narration, spoken: speech.spoken, words}));
  }
  // Subtitle tetap memakai ejaan layar walau VO memakai ejaan lisan.
  let shown = words;
  if (speech.changed) {
    shown = align(speech.segments, words);
    if (!shown) {
      console.warn(`Adegan ${index + 1}: subtitle tidak bisa dipetakan ke ejaan asli, memakai teks TTS.`);
      shown = words;
    }
  }
  const seconds = Number(remotion(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', mp3], true).trim());
  if (!Number.isFinite(seconds) || seconds <= 0) throw new Error(`Durasi VO tidak terbaca pada adegan ${index + 1}`);
  const frames = Math.ceil(Math.max(seconds, words.at(-1).end / 1000) * fps) + 5;
  const samples = frames * (sampleRate / fps);
  const wav = `${stem}.wav`;
  remotion(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-i', mp3, '-af', `apad,atrim=end_sample=${samples}`,
    '-ar', String(sampleRate), '-ac', '1', '-c:a', 'pcm_s16le', resolve(directory, wav)]);
  return {...scene, frames, wav, spoken: speech.changed ? speech.spoken : undefined, captions: groupCaptions(shown)};
}

function renderOptions() {
  const ramOk = totalmem() >= 8e9 && freemem() >= 3e9;
  let hasGpu = false;
  if (ramOk && process.env.NEWS_AGENT_GPU !== '0') {
    try {
      execFileSync('nvidia-smi', ['-L'], {encoding: 'utf8', timeout: 2000, windowsHide: true, stdio: 'ignore'});
      hasGpu = true;
    } catch {}
  }
  const concurrency = ramOk ? Math.min(6, Math.max(2, Math.floor(cpus().length / 2))) : 2;
  const gpuFlags = hasGpu ? ['--hardware-acceleration=if-possible', '--gl=angle'] : [];
  return [`--concurrency=${concurrency}`, ...gpuFlags];
}

const manifestPath = process.argv[2];
if (!manifestPath) throw new Error('Pemakaian: npm run edition -- <folder-edisi>/edition.json');
const directory = dirname(resolve(manifestPath));
const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
const currentProject = readyProject();
const voiceName=manifest.preferences?.voice==='Ardi'?'id-ID-ArdiNeural':'id-ID-GadisNeural';
manifest.project ??= currentProject;
const lexicon = loadLexicon(resolve(dirname(currentProject.config), 'lexicon.json'));
const themeRaw = manifest.theme ?? themeSettings() ?? {};
const theme = resolveTheme(themeRaw);
await mkdir(resolve(directory, 'assets'), {recursive: true});
const statusPath = resolve(directory, 'status.json');
const status = {topic:manifest.topic, edition: manifest.edition, checkedAt: new Date().toISOString(), stories: manifest.stories ?? [], feeds: manifest.feeds ?? []};
try {
  if (!manifest.edition || !manifest.scenes?.length) throw new Error('Isi edition dan minimal satu adegan.');
  if (!manifest.scenes.some(scene => scene.kind === 'video')) {
    throw new Error('Edisi perlu minimal satu klip video terverifikasi. Lengkapi riset visual sebelum merender.');
  }
  for (const scene of manifest.scenes) {
    const required = [scene.title, scene.narration, scene.label, scene.sourceName, scene.sourceUrl, scene.asset, scene.credit, scene.footageUrl];
    if (!required.every(value => typeof value === 'string' && value.trim()) || !['video', 'image'].includes(scene.kind)) {
      throw new Error('Setiap adegan perlu naskah, artikel asal, dan file visual video atau foto dengan kredit dan URL.');
    }
    if (![scene.sourceUrl, scene.footageUrl].every(url => /^https:\/\/\S+$/.test(url))) {
      throw new Error('URL artikel dan visual harus berupa URL HTTPS lengkap.');
    }
    const asset = relative(directory, resolve(directory, scene.asset));
    if (asset.startsWith('..') || isAbsolute(asset)) throw new Error('File visual harus berada di folder edisi.');
    await access(resolve(directory, asset));
  }
  await writeFile(resolve(directory, 'description.txt'), videoDescription(manifest));
  const scenes = [];
  for (const [index, scene] of manifest.scenes.entries()) {
    const timedScene = await makeScene(scene, index, directory);
    if (timedScene.kind === 'video') {
      const info = JSON.parse(remotion(['ffprobe', '-v', 'error', '-select_streams', 'v:0',
        '-show_entries', 'stream=duration', '-of', 'json', resolve(directory, timedScene.asset)], true));
      const duration = Number(info.streams?.[0]?.duration);
      const needed = (timedScene.inSeconds ?? 0) + timedScene.frames / fps;
      if (!Number.isFinite(duration) || duration + 1 / fps < needed) {
        throw new Error(`Klip ${timedScene.asset} perlu setidaknya ${needed.toFixed(2)} detik untuk mengikuti VO.`);
      }
    }
    scenes.push(timedScene);
  }
  const concatPath = resolve(directory, 'audio.txt');
  await writeFile(concatPath, scenes.map(scene => `file '${scene.wav}'`).join('\n'));
  remotion(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-f', 'concat', '-i', concatPath,
    '-c:a', 'copy', resolve(directory, 'vo.wav')]);

  let offset = 0;
  let captions = [];
  for (const scene of scenes) {
    captions = captions.concat(scene.captions.map(caption => ({...caption, start: caption.start + offset, end: caption.end + offset})));
    offset += scene.frames * 1000 / fps;
  }
  await writeFile(resolve(directory, 'captions.srt'), captions.map(({start, end, text}, i) =>
    `${i + 1}\n${timestamp(start)} --> ${timestamp(end)}\n${text}\n`).join('\n'));
  await writeFile(resolve(directory, 'script.md'), `# ${manifest.edition}\n\n${scenes.map(scene =>
    `## ${scene.title}\n\n${scene.narration}\n\n${scene.spoken ? `Ejaan VO: ${scene.spoken}\n\n` : ''}[${scene.sourceName}](${scene.sourceUrl})`).join('\n\n')}\n`);
  let sourceOffset = 0;
  const sourceLines = scenes.map(scene => {
    const start = timestamp(sourceOffset);
    sourceOffset += scene.frames * 1000 / fps;
    const end = timestamp(sourceOffset);
    const footage = scene.footageUrl ? ` · [${scene.credit}](${scene.footageUrl})` : '';
    const original = scene.kind === 'video' && Number.isFinite(scene.sourceStart) ?
      ` · timecode footage ${timestamp(scene.sourceStart * 1000)}–${timestamp(scene.sourceStart * 1000 + scene.frames * 1000 / fps)}` : '';
    return `- ${start}–${end} · ${scene.title} · [${scene.sourceName}](${scene.sourceUrl})${footage}${original}`;
  });
  const candidates = (manifest.stories ?? []).map(story => [`- [${story.title}](${story.url})`,story.published,story.status,story.development,story.signal,story.checkedWib].filter(Boolean).join(' · '));
  const feeds = (manifest.feeds ?? []).map(feed => `- [${feed.name}](${feed.url}) · ${feed.status}`);
  await writeFile(resolve(directory, 'sources.md'), `# Sumber edisi ${manifest.edition}\n\n## Segmen dan footage\n\n${sourceLines.join('\n')}\n\n## Berita tersedia\n\n${candidates.join('\n')}\n\n## Feed dan indeks yang dicek\n\n${feeds.join('\n')}\n${ledgerMarkdown(manifest.claims)}`);
  const props = resolve(directory, 'props.json');
  const brand = stageBrand(directory, themeRaw);
  await writeFile(props, JSON.stringify({edition: manifest.edition, title: manifest.project.title, scenes, voice: 'vo.wav', theme: themeRaw, brand}, null, 2));
  const pending = resolve(directory, 'news.rendering.mp4');
  remotion(['render', 'News.jsx', 'News', pending, '--codec=h264', '--audio-codec=aac', ...renderOptions(),
    `--props=${props}`, `--public-dir=${directory}`, '--is-production=false', '--log=error']);

  const metadata = JSON.parse(remotion(['ffprobe', '-v', 'error', '-show_streams', '-show_format', '-of', 'json', pending], true));
  const video = metadata.streams.find(stream => stream.codec_type === 'video');
  const sound = metadata.streams.find(stream => stream.codec_type === 'audio');
  if (video?.width !== theme.width || video.height !== theme.height || video.codec_name !== 'h264' || sound?.codec_name !== 'aac'
      || Math.abs(Number(metadata.format.duration) * 1000 - offset) > 150) throw new Error('Pemeriksaan durasi, gambar, atau audio MP4 gagal.');
  await rename(pending, resolve(directory, 'news.mp4'));
  await writeFile(statusPath, JSON.stringify({...status, status: 'rendered', seconds: Number(metadata.format.duration),
    videoScenes: scenes.filter(scene => scene.kind === 'video').length, description: 'description.txt'}, null, 2));
} catch (error) {
  await writeFile(statusPath, JSON.stringify({...status, status: 'failed', error: error.message}, null, 2));
  throw error;
}
