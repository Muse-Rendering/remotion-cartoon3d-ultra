import React from 'react';
import {Composition} from 'remotion';
import {makeVideo} from './Video';

const VIDEOS: [string, string][] = [
  ['Pantai', 'pantai'],
  ['Hutan', 'hutan'],
  ['Skate', 'skate'],
  ['Antariksa', 'antariksa'],
  ['Salju', 'salju'],
];

export const RemotionRoot: React.FC = () => (
  <>
    {VIDEOS.map(([name, id]) => (
      <Composition
        key={id}
        id={name}
        component={makeVideo(id)}
        durationInFrames={1350}
        fps={30}
        width={1080}
        height={1920}
      />
    ))}
  </>
);
