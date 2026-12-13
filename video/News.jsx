import React from 'react';
import {AbsoluteFill, Composition, Img, Sequence, Series, registerRoot, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {Audio, Video} from '@remotion/media';

const fps = 30;
const palette = {background: '#101820', accent: '#f6c15d', text: '#f4f3ed'};

function Caption({captions,subtitle}) {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const milliseconds = frame * 1000 / fps;
  const caption = captions.find(({start, end}) => start <= milliseconds && milliseconds < end);
  return caption ? (
    <div style={{maxWidth: 900, padding: '22px 28px', borderLeft: `8px solid ${palette.accent}`, borderRadius: 16,
      background: 'rgba(7, 12, 18, 0.84)', color: palette.text, fontSize: subtitle==='large'?54:46, lineHeight: 1.18,
      fontWeight: 700, textAlign: 'left', textShadow: '0 2px 12px rgba(0,0,0,.4)'}}>
      {caption.text}
    </div>
  ) : null;
}

function Scene({scene, edition, title}) {
  const {fps} = useVideoConfig();
  return (
    <AbsoluteFill style={{background: palette.background, color: palette.text, fontFamily: 'Arial, sans-serif'}}>
      {scene.asset && (scene.kind === 'video' ? (
        <Video src={staticFile(scene.asset)} trimBefore={Math.round((scene.inSeconds ?? 0) * fps)} muted
          objectFit={scene.fit || "cover"} style={{width: '100%', height: '100%'}} />
      ) : <Img src={staticFile(scene.asset)} style={{width: '100%', height: '100%', objectFit: scene.fit || 'cover'}} />)}
      {!scene.asset && <AbsoluteFill style={{justifyContent: 'center', padding: 70, color: '#a9bfd1', fontSize: 54}}>{scene.visualText || scene.title}</AbsoluteFill>}
      <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(8,14,20,.88) 0%, rgba(8,14,20,.38) 20%, transparent 40%, rgba(8,14,20,.08) 60%, rgba(8,14,20,.64) 78%, rgba(8,14,20,.94) 100%)'}} />
      <div style={{position: 'absolute', top: 76, left: 68, right: 68, display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 26, fontWeight: 800, letterSpacing: 1.3, textShadow: '0 2px 12px rgba(0,0,0,.65)'}}>
        <span style={{color: palette.accent, textTransform: 'uppercase', maxWidth: 670}}>{title}</span>
        <span style={{fontSize: 24, color: '#f4f3ed'}}>{edition}</span>
      </div>
      <div style={{position: 'absolute', top: 245, left: 68, right: 68, textShadow: '0 3px 20px rgba(0,0,0,.72)'}}>
        <div style={{display: 'inline-block', marginBottom: 22, color: palette.accent, fontWeight: 800, fontSize: 28, letterSpacing: 1.2, textTransform: 'uppercase'}}>{scene.label}</div>
        <div style={{maxWidth: 930, fontSize: 78, fontWeight: 900, lineHeight: 1.02, letterSpacing: -1.5}}>{scene.title}</div>
      </div>
      <div style={{position: 'absolute', left: 62, right: 62, bottom: 385, display: 'flex', justifyContent: 'center'}}>
        <Caption captions={scene.captions} subtitle={scene.subtitle} />
      </div>
      <div style={{position: 'absolute', bottom: 106, left: 70, right: 70, textShadow: '0 2px 12px rgba(0,0,0,.72)'}}>
        <div style={{fontSize: 23, fontWeight: 800, letterSpacing: 0.5}}>SUMBER LIPUTAN · {scene.sourceName}</div>
        <div style={{marginTop: 8, fontSize: 21, lineHeight: 1.25, color: '#d8e0e7'}}>{scene.credit}</div>
      </div>
    </AbsoluteFill>
  );
}

function News({edition, scenes, voice, title}) {
  return (
    <AbsoluteFill>
      {voice && <Sequence><Audio src={staticFile(voice)} /></Sequence>}
      <Series>
        {scenes.map((scene, i) => (
          <Series.Sequence key={i} name={scene.title} durationInFrames={scene.frames}>
            <Scene scene={scene} edition={edition} title={title} />
          </Series.Sequence>
        ))}
      </Series>
    </AbsoluteFill>
  );
}

function Root() {
  return <Composition id="News" component={News} width={1080} height={1920} fps={fps}
    defaultProps={{edition: 'WIB', scenes: [], voice: null}} durationInFrames={fps}
    calculateMetadata={({props}) => ({durationInFrames: Math.max(1, props.scenes.reduce((sum, scene) => sum + scene.frames, 0))})} />;
}

registerRoot(Root);
