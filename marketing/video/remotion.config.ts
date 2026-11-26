import {Config} from '@remotion/cli/config';

Config.setVideoImageFormat('png');
Config.setOverwriteOutput(true);
Config.setCodec('h264');
// Visually clean on flat UI graphics at a social-friendly file size.
Config.setCrf(18);
Config.setPixelFormat('yuv420p');
