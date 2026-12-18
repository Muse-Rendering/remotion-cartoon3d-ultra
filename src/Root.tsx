import React from 'react';
import {Composition} from 'remotion';
import {Cartoon3DUltra} from './Cartoon3DUltra';

export const RemotionRoot: React.FC = () => (
  <Composition
    id="Cartoon3DUltra"
    component={Cartoon3DUltra}
    durationInFrames={450}
    fps={30}
    width={1080}
    height={1920}
  />
);
