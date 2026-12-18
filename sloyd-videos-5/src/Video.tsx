import React, {useEffect, useRef} from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig, delayRender, continueRender} from 'remotion';
import {BUILDERS} from './scenes';

export const makeVideo = (id: string) => {
  const Comp: React.FC = () => {
    const frame = useCurrentFrame();
    const {width, height, fps} = useVideoConfig();
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const renderRef = useRef<((t: number) => void) | null>(null);
    const [handle] = React.useState(() => delayRender('sloyd-scene-' + id));
    const [, setReady] = React.useState(false);
    useEffect(() => {
      if (!canvasRef.current || renderRef.current) return;
      const base = staticFile('models/x.glb').replace(/models\/x\.glb$/, '');
      (BUILDERS as any)[id](canvasRef.current, width, height, base)
        .then((renderAt: (t: number) => void) => {
          renderRef.current = renderAt;
          setReady(true);
          continueRender(handle);
        })
        .catch((e: unknown) => {
          console.error('scene gagal', id, e);
          continueRender(handle);
        });
    }, [width, height, handle]);
    if (renderRef.current) renderRef.current(frame / fps);
    return (
      <AbsoluteFill style={{backgroundColor: '#000'}}>
        <canvas ref={canvasRef} width={width} height={height} style={{width, height}} />
        <Audio src={staticFile(`audio/${id}.mp3`)} />
      </AbsoluteFill>
    );
  };
  return Comp;
};
