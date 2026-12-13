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
    <div style={{maxWidth: 928, color: palette.text, fontSize: subtitle==='large'?56:48, lineHeight: 1.22,
      fontWeight: 700, textAlign: 'center', overflowWrap:'anywhere'}}>
      {caption.text}
    </div>
  ) : null;
}

function Scene({scene, edition, title}) {
  const {fps} = useVideoConfig();
  const raw = scene.label?.trim() || '';
  const visual = raw.length > 35 || /arsip|ilustrasi|dokumentasi|rekaman|bukan|konteks|footage|foto|video|visual|cuplikan|disclaimer|simulasi|reka ulang/i.test(raw);
  const label = visual ? '' : raw;
  const note = scene.visualNote || (visual ? raw : '');
  const credit = scene.visualCredit || scene.credit;
  const mediaStyle = {width:'100%',height:'100%',objectFit:scene.fit || 'cover'};
  return (
    <AbsoluteFill style={{background:'#0b151e',color:palette.text,fontFamily:'Arial, sans-serif'}}>
      <div style={{position:'absolute',top:74,left:64,right:64,paddingBottom:26,borderBottom:'2px solid #36505f',display:'flex',alignItems:'center',justifyContent:'space-between'}}>
        <span style={{fontWeight:800,fontSize:28,letterSpacing:1.1,color:palette.accent,textTransform:'uppercase',maxWidth:650}}>{title}</span>
        <span style={{fontSize:25,color:'#ccd8df'}}>{edition}</span>
      </div>
      <div style={{position:'absolute',top:166,height:344,left:64,right:64,display:'flex',flexDirection:'column',justifyContent:'center'}}>
        {label && <div style={{fontSize:27,fontWeight:700,textTransform:'uppercase',letterSpacing:2.4,color:palette.accent,marginBottom:18}}>{label}</div>}
        <div style={{fontSize:scene.title.length>95?49:scene.title.length>65?60:74,fontWeight:800,lineHeight:1.06,letterSpacing:-1.5,overflowWrap:'anywhere'}}>{scene.title}</div>
      </div>
      <div style={{position:'absolute',top:548,width:'100%',height:750,background:'#060c11',overflow:'hidden'}}>
        {scene.kind==='video' ? <Video src={staticFile(scene.asset)} trimBefore={Math.round((scene.inSeconds??0)*fps)} muted objectFit={mediaStyle.objectFit} style={mediaStyle}/> :
          <Img src={staticFile(scene.asset)} style={mediaStyle}/>}
      </div>
      {note && <div style={{position:'absolute',top:1322,left:60,right:60,borderLeft:'4px solid #b49358',paddingLeft:18,color:'#c3d0d9',fontSize:note.length>120?23:26,lineHeight:1.28}}>{note}</div>}
      <div style={{position:'absolute',top:1450,height:204,left:62,right:62,display:'flex',justifyContent:'center',alignItems:'center'}}>
        <Caption captions={scene.captions} subtitle={scene.subtitle} />
      </div>
      <div style={{position:'absolute',top:1712,left:64,right:64,borderTop:'2px solid #36505f',paddingTop:22,fontSize:23,lineHeight:1.3}}>
        <div style={{fontWeight:700}}>Sumber berita · {scene.sourceName}</div>
        <div style={{marginTop:7,color:'#b1c3cd',fontSize:21}}>Visual · {credit}</div>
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
