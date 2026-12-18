import React, {useEffect, useRef} from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig, delayRender, continueRender} from 'remotion';
import {createScene} from './scene';

export const Cartoon3DUltra: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height, fps} = useVideoConfig();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<{renderAt: (t: number) => void} | null>(null);
  const [handle] = React.useState(() => delayRender('three-scene-init'));
  const [, setReady] = React.useState(false);

  useEffect(() => {
    if (!canvasRef.current || sceneRef.current) return;
    sceneRef.current = createScene(canvasRef.current, width, height);
    setReady(true); // paksa re-render agar frame target digambar, bukan frame 0
    continueRender(handle);
  }, [width, height, handle]);

  // Render sinkron tiap frame: waktu murni dari nomor frame (deterministik per chunk).
  if (sceneRef.current) {
    sceneRef.current.renderAt(frame / fps);
  }

  return (
    <AbsoluteFill style={{backgroundColor: '#000'}}>
      <canvas ref={canvasRef} width={width} height={height} style={{width, height}} />
      <Audio src={staticFile('backsound.wav')} />
    </AbsoluteFill>
  );
};
