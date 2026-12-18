import {Config} from '@remotion/cli/config';
// GitHub Actions tidak punya GPU: paksa WebGL software rendering.
Config.setChromiumOpenGlRenderer('swangle');
Config.setConcurrency(1);
Config.setVideoImageFormat('jpeg');
Config.setJpegQuality(92);
