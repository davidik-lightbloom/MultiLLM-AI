import React from 'react';
import {Composition} from 'remotion';
import {Agencies, AgenciesTeaser, AGENCIES_FRAMES, TEASER_FRAMES, agenciesDefaults} from './Agencies';
import {RealRun, REALRUN_FRAMES, realRunDefaults} from './RealRun';
import {Explainer, EXPLAINER_FRAMES, explainerDefaults} from './Explainer';
import {Resilience, RESILIENCE_FRAMES, resilienceDefaults} from './Resilience';

const FPS = 30;

// 1:1 first (LinkedIn/X feed), 16:9 for the website, Product Hunt and YouTube.
export const Root: React.FC = () => (
  <>
    <Composition id="Agencies-1x1-en" component={Agencies} durationInFrames={AGENCIES_FRAMES} fps={FPS} width={1080} height={1080} defaultProps={agenciesDefaults('en')} />
    <Composition id="Agencies-1x1-hu" component={Agencies} durationInFrames={AGENCIES_FRAMES} fps={FPS} width={1080} height={1080} defaultProps={agenciesDefaults('hu')} />
    <Composition id="Explainer-1x1" component={Explainer} durationInFrames={EXPLAINER_FRAMES} fps={FPS} width={1080} height={1080} defaultProps={explainerDefaults} />
    <Composition id="Explainer-16x9" component={Explainer} durationInFrames={EXPLAINER_FRAMES} fps={FPS} width={1920} height={1080} defaultProps={explainerDefaults} />
    <Composition id="Resilience-1x1" component={Resilience} durationInFrames={RESILIENCE_FRAMES} fps={FPS} width={1080} height={1080} defaultProps={resilienceDefaults} />
    <Composition id="Resilience-16x9" component={Resilience} durationInFrames={RESILIENCE_FRAMES} fps={FPS} width={1920} height={1080} defaultProps={resilienceDefaults} />
    <Composition id="Agencies-4x5-en" component={Agencies} durationInFrames={AGENCIES_FRAMES} fps={FPS} width={1080} height={1350} defaultProps={agenciesDefaults('en')} />
    <Composition id="Agencies-4x5-hu" component={Agencies} durationInFrames={AGENCIES_FRAMES} fps={FPS} width={1080} height={1350} defaultProps={agenciesDefaults('hu')} />
    <Composition id="Agencies-9x16-en" component={Agencies} durationInFrames={AGENCIES_FRAMES} fps={FPS} width={1080} height={1920} defaultProps={agenciesDefaults('en')} />
    <Composition id="Agencies-9x16-hu" component={Agencies} durationInFrames={AGENCIES_FRAMES} fps={FPS} width={1080} height={1920} defaultProps={agenciesDefaults('hu')} />
    <Composition id="Teaser-1x1-en" component={AgenciesTeaser} durationInFrames={TEASER_FRAMES} fps={FPS} width={1080} height={1080} defaultProps={agenciesDefaults('en')} />
    <Composition id="Teaser-1x1-hu" component={AgenciesTeaser} durationInFrames={TEASER_FRAMES} fps={FPS} width={1080} height={1080} defaultProps={agenciesDefaults('hu')} />
    <Composition id="RealRun-1x1" component={RealRun} durationInFrames={REALRUN_FRAMES} fps={FPS} width={1080} height={1080} defaultProps={realRunDefaults} />
    <Composition id="RealRun-16x9" component={RealRun} durationInFrames={REALRUN_FRAMES} fps={FPS} width={1920} height={1080} defaultProps={realRunDefaults} />
  </>
);
