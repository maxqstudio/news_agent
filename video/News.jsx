import React from 'react';
import {AbsoluteFill, Composition, Img, Sequence, Series, continueRender, delayRender, interpolate, registerRoot, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {Audio, Video} from '@remotion/media';
import * as Inter from '@remotion/google-fonts/Inter';
import * as Montserrat from '@remotion/google-fonts/Montserrat';
import * as Poppins from '@remotion/google-fonts/Poppins';
import * as Oswald from '@remotion/google-fonts/Oswald';
import * as BebasNeue from '@remotion/google-fonts/BebasNeue';
import * as PlusJakartaSans from '@remotion/google-fonts/PlusJakartaSans';
import * as Roboto from '@remotion/google-fonts/Roboto';
import * as Lato from '@remotion/google-fonts/Lato';
import * as Anton from '@remotion/google-fonts/Anton';
import * as OpenSans from '@remotion/google-fonts/OpenSans';
import {resolveTheme} from './theme.mjs';

const fps = 30;
const google = {Inter, Montserrat, Poppins, Oswald, 'Bebas Neue': BebasNeue, 'Plus Jakarta Sans': PlusJakartaSans, Roboto, Lato, Anton, 'Open Sans': OpenSans};
const families = new Map();

// Muat font sekali per proses render. Font Google diunduh saat render, font
// berkas diambil dari folder brand/ yang disalin ke folder edisi.
function family(name) {
  if (!name || name === 'Arial') return 'Arial, Helvetica, sans-serif';
  if (!families.has(name)) {
    let css = 'Arial';
    if (name.startsWith('file:')) {
      css = 'BrandFont' + families.size;
      const handle = delayRender('Font ' + name);
      new FontFace(css, `url(${staticFile('brand/' + name.slice(5))})`).load()
        .then(face => {document.fonts.add(face); continueRender(handle);})
        .catch(() => continueRender(handle));
    } else if (google[name]) {
      const font = google[name];
      const available = Object.keys(font.getInfo().fonts.normal ?? {});
      const weights = ['400', '600', '700', '800'].filter(w => available.includes(w));
      css = font.loadFont('normal', {weights: weights.length ? weights : available.slice(0, 1), subsets: ['latin']}).fontFamily;
    }
    families.set(name, `"${css}", Arial, Helvetica, sans-serif`);
  }
  return families.get(name);
}

function rgba(hex, alpha) {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  return `rgba(${r},${g},${b},${alpha})`;
}

function onColor(hex) {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  return (0.299 * r + 0.587 * g + 0.114 * b) > 150 ? '#111111' : '#ffffff';
}

function useLook(theme) {
  const {width, height} = useVideoConfig();
  const s = Math.min(width, height) / 1080;
  const tall = height / width > 1.7;
  // Zona aman Reels (Meta): teks penting di atas 35% bawah, sumber di atas 20%
  // bawah, sisi 6%. Bagian bawah layar tertutup nama halaman dan caption FB.
  const safe = tall && theme.safezone !== 'tidak' ? {caption: height * 0.65, footer: height * 0.8} : null;
  return {s, width, height, safe, landscape: width > height, square: height / width < 1.4, tall, heading: family(theme.fonts.heading), body: family(theme.fonts.body), c: theme.colors};
}

function Caption({captions, subtitle, size, color, boxed}) {
  const frame = useCurrentFrame();
  const milliseconds = frame * 1000 / fps;
  const caption = captions?.find(({start, end}) => start <= milliseconds && milliseconds < end);
  if (!caption) return null;
  const text = (
    <span style={{color, fontSize: size * (subtitle === 'large' ? 56 : 48) / 48, lineHeight: 1.22, fontWeight: 700,
      ...(boxed ? {background: boxed, padding: `${size * 0.15}px ${size * 0.35}px`, borderRadius: size * 0.2, WebkitBoxDecorationBreak: 'clone', boxDecorationBreak: 'clone'} : {})}}>
      {caption.text}
    </span>
  );
  return <div style={{maxWidth: '100%', textAlign: 'center', overflowWrap: 'anywhere'}}>{text}</div>;
}

function Media({scene, radius = 0}) {
  const style = {width: '100%', height: '100%', objectFit: scene.fit || 'cover', borderRadius: radius};
  return scene.kind === 'video'
    ? <Video src={staticFile(scene.asset)} trimBefore={Math.round((scene.inSeconds ?? 0) * fps)} muted objectFit={style.objectFit} style={style} />
    : <Img src={staticFile(scene.asset)} style={style} />;
}

// Watermark logo di atas visual. inset menggeser posisi atas agar tidak
// menabrak header pada template layar penuh.
function Watermark({theme, brand, look, top = 0, topOnly = false}) {
  if (theme.watermark === 'tidak' || !brand?.logo) return null;
  const {s} = look;
  const gap = 28 * s;
  const [placed, h] = theme.watermark.split('-');
  // Pada template layar penuh bagian bawah dipakai teks, jadi watermark tetap di atas.
  const v = topOnly ? 'atas' : placed;
  return <Img src={staticFile(brand.logo)} style={{position: 'absolute', width: 96 * s, height: 96 * s, objectFit: 'contain', opacity: theme.watermarkOpacity,
    borderRadius: 12 * s, [h === 'kiri' ? 'left' : 'right']: gap, [v === 'atas' ? 'top' : 'bottom']: v === 'atas' ? gap + top : gap}} />;
}

// Lower-third nama narasumber. Muncul dari detik `start` selama `seconds`
// (bawaan sampai akhir adegan) dengan geser masuk singkat.
function LowerThird({scene, look, style}) {
  const frame = useCurrentFrame();
  const speaker = scene.speaker;
  if (!speaker?.name) return null;
  const {s, c, heading, body} = look;
  const from = Math.round((speaker.start ?? 0.5) * fps);
  const to = speaker.seconds ? from + Math.round(speaker.seconds * fps) : Infinity;
  if (frame < from || frame >= to) return null;
  const enter = interpolate(frame - from, [0, 8], [0, 1], {extrapolateRight: 'clamp'});
  const leave = to === Infinity ? 1 : interpolate(to - frame, [0, 6], [0, 1], {extrapolateRight: 'clamp'});
  const shown = Math.min(enter, leave);
  return (
    <div style={{position: 'absolute', left: 0, maxWidth: '88%', opacity: shown, transform: `translateX(${(shown - 1) * 40 * s}px)`, display: 'flex', ...style}}>
      <div style={{width: 10 * s, background: c.accent, flexShrink: 0}} />
      <div style={{background: rgba(c.background, 0.88), padding: `${12 * s}px ${22 * s}px`}}>
        <div style={{fontFamily: heading, fontWeight: 800, fontSize: 34 * s, lineHeight: 1.1, color: c.text}}>{speaker.name}</div>
        {speaker.role && <div style={{fontFamily: body, fontSize: 24 * s, lineHeight: 1.25, color: c.muted, marginTop: 4 * s}}>{speaker.role}</div>}
      </div>
    </div>
  );
}

function Logo({logo, size, radius}) {
  return logo ? <Img src={staticFile(logo)} style={{width: size, height: size, objectFit: 'cover', borderRadius: radius, flexShrink: 0}} /> : null;
}

function Header({theme, brand, title, edition, look, shadow, divider = true}) {
  const {s, c, heading, body} = look;
  const logo = theme.logo !== 'tidak' && brand?.logo;
  const mark = <Logo logo={logo} size={64 * s} radius={14 * s} />;
  return (
    <div style={{display: 'flex', alignItems: 'center', gap: 20 * s, paddingBottom: 24 * s,
      borderBottom: divider ? `${2 * s}px solid ${c.line}` : 'none', textShadow: shadow}}>
      {theme.logo === 'kiri-atas' && mark}
      <span style={{flex: 1, fontFamily: heading, fontWeight: 800, fontSize: 28 * s, letterSpacing: 1.1 * s, color: c.accent,
        textTransform: 'uppercase', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'}}>{title}</span>
      {theme.date === 'header' && <span style={{fontFamily: body, fontSize: 25 * s, color: c.muted, whiteSpace: 'nowrap'}}>{edition}</span>}
      {theme.logo === 'kanan-atas' && mark}
    </div>
  );
}

function Headline({scene, look, size = 1, pill}) {
  const {s, c, heading} = look;
  const raw = scene.label?.trim() || '';
  const visual = raw.length > 35 || /arsip|ilustrasi|dokumentasi|rekaman|bukan|konteks|footage|foto|video|visual|cuplikan|disclaimer|simulasi|reka ulang/i.test(raw);
  const label = visual ? '' : raw;
  const length = scene.title.length;
  const fontSize = (length > 95 ? 49 : length > 65 ? 60 : 74) * s * size;
  return (
    <div>
      {label && <div style={{display: 'inline-block', fontFamily: heading, fontSize: 27 * s, fontWeight: 700, textTransform: 'uppercase',
        letterSpacing: 2.4 * s, marginBottom: 18 * s, ...(pill ? {background: c.accent, color: onColor(c.accent), padding: `${6 * s}px ${16 * s}px`, borderRadius: 8 * s} : {color: c.accent})}}>{label}</div>}
      <div style={{fontFamily: heading, fontSize, fontWeight: 800, lineHeight: 1.08, letterSpacing: -1.2 * s * size, color: c.text, overflowWrap: 'anywhere'}}>{scene.title}</div>
    </div>
  );
}

export function visualNote(scene) {
  const raw = scene.label?.trim() || '';
  const visual = raw.length > 35 || /arsip|ilustrasi|dokumentasi|rekaman|bukan|konteks|footage|foto|video|visual|cuplikan|disclaimer|simulasi|reka ulang/i.test(raw);
  return scene.visualNote || (visual ? raw : '');
}

function Note({scene, look}) {
  const note = visualNote(scene);
  const {s, c, body} = look;
  return note ? <div style={{fontFamily: body, borderLeft: `${4 * s}px solid ${c.accent}`, paddingLeft: 18 * s, color: c.muted,
    fontSize: (note.length > 120 ? 23 : 26) * s, lineHeight: 1.28}}>{note}</div> : null;
}

function Footer({scene, look, divider = true, date}) {
  const {s, c, body} = look;
  return (
    <div style={{fontFamily: body, borderTop: divider ? `${2 * s}px solid ${c.line}` : 'none', paddingTop: 20 * s, fontSize: 23 * s, lineHeight: 1.3, color: c.text}}>
      <div style={{fontWeight: 700}}>Sumber berita · {scene.sourceName}</div>
      <div style={{marginTop: 6 * s, color: c.muted, fontSize: 21 * s}}>Visual · {scene.visualCredit || scene.credit}</div>
      {date && <div style={{marginTop: 6 * s, color: c.muted, fontSize: 21 * s}}>{date}</div>}
    </div>
  );
}

// Subtitle di atas bagian bawah visual agar tetap di dalam zona aman.
function OverlayCaption({scene, look, boxed, color, inset = 28}) {
  const {s, body} = look;
  return <div style={{position: 'absolute', left: inset * s, right: inset * s, bottom: 26 * s, display: 'flex', justifyContent: 'center', fontFamily: body}}>
    <Caption captions={scene.captions} subtitle={scene.subtitle} size={46 * s} color={color} boxed={boxed} /></div>;
}

// Bagian bawah zona aman: catatan visual dan sumber, di antara 65% dan 80% tinggi.
function SafeFooter({scene, look, theme, edition}) {
  const {s, safe} = look;
  return <div style={{position: 'absolute', top: safe.caption + 22 * s, left: 64 * s, right: 64 * s, maxHeight: safe.footer - safe.caption - 22 * s,
    overflow: 'hidden', display: 'flex', flexDirection: 'column', gap: 14 * s}}>
    <Note scene={scene} look={look} />
    <Footer scene={scene} look={look} date={theme.date === 'footer' && edition} />
  </div>;
}

function Klasik({scene, edition, title, theme, brand}) {
  const look = useLook(theme);
  const {s, c, body, landscape, square, tall, safe} = look;
  const pad = 64 * s;
  if (safe) {
    return (
      <AbsoluteFill style={{background: c.background}}>
        <div style={{position: 'absolute', top: 0, left: 0, right: 0, height: safe.caption, display: 'flex', flexDirection: 'column', padding: `${74 * s}px ${pad}px 0`}}>
          <Header {...{theme, brand, title, edition, look}} />
          <div style={{height: 330 * s, paddingTop: 50 * s, display: 'flex', flexDirection: 'column', justifyContent: 'center'}}>
            <Headline scene={scene} look={look} size={0.92} />
          </div>
          <div style={{flex: 1, margin: `${10 * s}px ${-pad}px 0`, background: c.panel, overflow: 'hidden', position: 'relative'}}>
            <Media scene={scene} /><Watermark {...{theme, brand, look}} topOnly />
            <LowerThird scene={scene} look={look} style={{bottom: 190 * s}} />
            <OverlayCaption scene={scene} look={look} color={c.text} boxed={rgba(c.background, 0.78)} inset={64} />
          </div>
        </div>
        <SafeFooter {...{scene, look, theme, edition}} />
      </AbsoluteFill>
    );
  }
  const captionBox = <div style={{height: (square ? 150 : 204) * s, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: body}}>
    <Caption captions={scene.captions} subtitle={scene.subtitle} size={48 * s} color={c.text} /></div>;
  if (landscape) {
    return (
      <AbsoluteFill style={{background: c.background, flexDirection: 'row'}}>
        <div style={{position: 'relative', width: '58%', height: '100%', background: c.panel, overflow: 'hidden'}}><Media scene={scene} /><Watermark {...{theme, brand, look}} /><LowerThird scene={scene} look={look} style={{bottom: 40 * s}} /></div>
        <div style={{flex: 1, display: 'flex', flexDirection: 'column', padding: `${56 * s}px ${52 * s}px ${44 * s}px`, gap: 24 * s}}>
          <Header {...{theme, brand, title, edition, look}} />
          <div style={{flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 24 * s}}>
            <Headline scene={scene} look={look} size={0.78} />
            <Note scene={scene} look={look} />
          </div>
          {captionBox}
          <Footer scene={scene} look={look} date={theme.date === 'footer' && edition} />
        </div>
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill style={{background: c.background, display: 'flex', flexDirection: 'column', padding: `${74 * s}px ${pad}px ${(tall ? 120 : square ? 36 : 56) * s}px`}}>
      <Header {...{theme, brand, title, edition, look}} />
      <div style={{height: (square ? 230 : 344) * s, display: 'flex', flexDirection: 'column', justifyContent: 'center'}}>
        <Headline scene={scene} look={look} size={square ? 0.72 : 1} />
      </div>
      <div style={{flex: 1, margin: `${(square ? 8 : 38) * s}px ${-pad}px ${24 * s}px`, background: c.panel, overflow: 'hidden', position: 'relative'}}><Media scene={scene} /><Watermark {...{theme, brand, look}} /><LowerThird scene={scene} look={look} style={{bottom: 28 * s}} /></div>
      <Note scene={scene} look={look} />
      {captionBox}
      <Footer scene={scene} look={look} date={theme.date === 'footer' && edition} />
    </AbsoluteFill>
  );
}

function Sorot({scene, edition, title, theme, brand}) {
  const look = useLook(theme);
  const {s, c, body, landscape, square, tall, safe, height} = look;
  const shadow = `0 ${2 * s}px ${12 * s}px ${rgba('#000000', 0.6)}`;
  if (safe) {
    return (
      <AbsoluteFill style={{background: c.background}}>
        <AbsoluteFill><Media scene={scene} /></AbsoluteFill>
        <AbsoluteFill style={{background: `linear-gradient(180deg, ${rgba(c.background, 0.7)} 0%, ${rgba(c.background, 0)} 16%, ${rgba(c.background, 0)} 30%, ${rgba(c.background, 0.85)} 50%, ${rgba(c.background, 0.95)} 100%)`}} />
        <Watermark {...{theme, brand, look}} top={130 * s} topOnly />
        <div style={{position: 'absolute', top: 64 * s, left: 64 * s, right: 64 * s}}>
          <Header {...{theme, brand, title, edition, look, shadow}} divider={false} />
        </div>
        <div style={{position: 'absolute', left: 64 * s, right: 64 * s, bottom: height - safe.caption, display: 'flex', flexDirection: 'column', gap: 22 * s, textShadow: shadow}}>
          {scene.speaker?.name && <div style={{position: 'relative', height: 112 * s, textShadow: 'none'}}><LowerThird scene={scene} look={look} style={{bottom: 0}} /></div>}
          <Headline scene={scene} look={look} size={0.92} pill />
          <div style={{minHeight: 130 * s, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: body, textShadow: 'none'}}>
            <Caption captions={scene.captions} subtitle={scene.subtitle} size={46 * s} color={c.text} boxed={rgba('#000000', 0.62)} />
          </div>
        </div>
        <SafeFooter {...{scene, look, theme, edition}} />
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill style={{background: c.background}}>
      <AbsoluteFill><Media scene={scene} /></AbsoluteFill>
      <Watermark {...{theme, brand, look}} top={130 * s} topOnly />
      <AbsoluteFill style={{background: `linear-gradient(180deg, ${rgba(c.background, 0.7)} 0%, ${rgba(c.background, 0)} 18%, ${rgba(c.background, 0)} ${landscape ? 30 : 38}%, ${rgba(c.background, 0.88)} ${landscape ? 62 : 66}%, ${rgba(c.background, 0.96)} 100%)`}} />
      <div style={{position: 'absolute', top: 64 * s, left: 64 * s, right: 64 * s}}>
        <Header {...{theme, brand, title, edition, look, shadow}} divider={false} />
      </div>
      <div style={{position: 'absolute', left: 64 * s, right: landscape ? '38%' : 64 * s, bottom: (tall ? 130 : 56) * s, display: 'flex', flexDirection: 'column', gap: (square ? 16 : 26) * s, textShadow: shadow}}>
        {scene.speaker?.name && <div style={{position: 'relative', height: 112 * s, textShadow: 'none'}}><LowerThird scene={scene} look={look} style={{bottom: 0}} /></div>}
        <Headline scene={scene} look={look} size={landscape ? 0.8 : square ? 0.7 : 1} pill />
        <Note scene={scene} look={look} />
        <div style={{minHeight: (square ? 120 : 170) * s, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: body, textShadow: 'none'}}>
          <Caption captions={scene.captions} subtitle={scene.subtitle} size={48 * s} color={c.text} boxed={rgba('#000000', 0.62)} />
        </div>
        <Footer scene={scene} look={look} divider={false} date={theme.date === 'footer' && edition} />
      </div>
    </AbsoluteFill>
  );
}

function Kartu({scene, edition, title, theme, brand}) {
  const look = useLook(theme);
  const {s, c, body, landscape, square, tall, safe} = look;
  if (safe) {
    return (
      <AbsoluteFill style={{background: c.background}}>
        <div style={{position: 'absolute', top: 0, left: 0, right: 0, height: safe.caption, display: 'flex', flexDirection: 'column', padding: `${64 * s}px ${64 * s}px 0`, gap: 26 * s}}>
          <Header {...{theme, brand, title, edition, look}} />
          <div style={{paddingTop: 36 * s}}><Headline scene={scene} look={look} size={0.86} /></div>
          <div style={{flex: 1, minHeight: 0, borderRadius: 28 * s, overflow: 'hidden', background: c.panel, position: 'relative',
            boxShadow: `0 ${10 * s}px ${36 * s}px ${rgba('#000000', 0.18)}`}}>
            <Media scene={scene} /><Watermark {...{theme, brand, look}} topOnly />
            <LowerThird scene={scene} look={look} style={{bottom: 190 * s}} />
            <OverlayCaption scene={scene} look={look} color={c.text} boxed={rgba(c.panel, 0.92)} />
          </div>
        </div>
        <SafeFooter {...{scene, look, theme, edition}} />
      </AbsoluteFill>
    );
  }
  const card = <div style={{flex: 1, minHeight: 0, borderRadius: 28 * s, overflow: 'hidden', background: c.panel,
    boxShadow: `0 ${10 * s}px ${36 * s}px ${rgba('#000000', 0.18)}`, position: 'relative'}}><Media scene={scene} /><Watermark {...{theme, brand, look}} /><LowerThird scene={scene} look={look} style={{bottom: 28 * s}} /></div>;
  const caption = <div style={{background: c.panel, borderRadius: 22 * s, minHeight: (square ? 110 : 170) * s, padding: `${14 * s}px ${24 * s}px`,
    display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: body, border: `${2 * s}px solid ${c.line}`}}>
    <Caption captions={scene.captions} subtitle={scene.subtitle} size={46 * s} color={c.text} /></div>;
  if (landscape) {
    return (
      <AbsoluteFill style={{background: c.background, flexDirection: 'row', padding: 48 * s, gap: 48 * s}}>
        <div style={{width: '56%', display: 'flex'}}>{card}</div>
        <div style={{flex: 1, display: 'flex', flexDirection: 'column', gap: 22 * s}}>
          <Header {...{theme, brand, title, edition, look}} />
          <div style={{flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 22 * s}}>
            <Headline scene={scene} look={look} size={0.74} />
            <Note scene={scene} look={look} />
          </div>
          {caption}
          <Footer scene={scene} look={look} date={theme.date === 'footer' && edition} />
        </div>
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill style={{background: c.background, display: 'flex', flexDirection: 'column', padding: `${64 * s}px ${56 * s}px ${(tall ? 120 : square ? 36 : 52) * s}px`, gap: (square ? 16 : 28) * s}}>
      <Header {...{theme, brand, title, edition, look}} />
      {card}
      <Headline scene={scene} look={look} size={square ? 0.68 : 0.92} />
      <Note scene={scene} look={look} />
      {caption}
      <Footer scene={scene} look={look} date={theme.date === 'footer' && edition} />
    </AbsoluteFill>
  );
}

const layouts = {klasik: Klasik, sorot: Sorot, kartu: Kartu};

function News({edition, scenes, voice, title, theme: raw, brand}) {
  const theme = resolveTheme(raw);
  const Layout = layouts[theme.template];
  return (
    <AbsoluteFill>
      {voice && <Sequence><Audio src={staticFile(voice)} /></Sequence>}
      <Series>
        {scenes.map((scene, i) => (
          <Series.Sequence key={i} name={scene.title} durationInFrames={scene.frames}>
            <Layout scene={scene} edition={edition} title={title} theme={theme} brand={brand} />
          </Series.Sequence>
        ))}
      </Series>
    </AbsoluteFill>
  );
}

function Root() {
  return <Composition id="News" component={News} width={1080} height={1920} fps={fps}
    defaultProps={{edition: 'WIB', scenes: [], voice: null, theme: {}, brand: {}}} durationInFrames={fps}
    calculateMetadata={({props}) => {
      const {width, height} = resolveTheme(props.theme);
      return {width, height, durationInFrames: Math.max(1, props.scenes.reduce((sum, scene) => sum + scene.frames, 0))};
    }} />;
}

registerRoot(Root);
