import React from 'react';
import {Sequence, useCurrentFrame} from 'remotion';
import {
  Backdrop,
  BigText,
  BrandBar,
  Caption,
  EndCard,
  Frame,
  IllustrativeTag,
  Pill,
  Reveal,
  Scene,
  Surface,
  useProgress,
  useStage,
} from './kit';
import {C, mono, sans, SITE_URL} from './theme';
import {REAL} from './realRunData';

export type RealRunProps = {url: string};

const S1 = 100;
const S2 = 170;
const S3 = 230;
const S4 = 220;
const S5 = 130;
const S6 = 120;
export const REALRUN_FRAMES = S1 + S2 + S3 + S4 + S5 + S6;

const CURL = `curl -X POST https://www.multillm.link/api/query \\
  -H "Content-Type: application/json" \\
  -d '{"prompt":"${REAL.prompt}",
       "mode":"fast"}'`;

const typed = (text: string, frame: number, from: number, dur: number) =>
  text.slice(0, Math.max(0, Math.min(text.length, Math.floor(((frame - from) / dur) * text.length))));

const Curl: React.FC = () => {
  const {u} = useStage();
  const frame = useCurrentFrame();
  return (
    <Scene>
      <Backdrop />
      <BrandBar />
      <Frame>
        <Reveal at={4}>
          <Surface style={{padding: `${34 * u}px ${34 * u}px`, background: C.soft}}>
            <div
              style={{
                fontFamily: mono,
                fontSize: 29 * u,
                lineHeight: 1.55,
                whiteSpace: 'pre',
                color: C.ink,
                minHeight: 4 * 29 * 1.55 * u,
              }}
            >
              {typed(CURL, frame, 12, 90)}
              {frame % 16 < 8 ? <span style={{color: C.accent}}>▍</span> : null}
            </div>
          </Surface>
        </Reveal>
      </Frame>
      <Caption at={30}>A plain HTTP request. No signup, no API key.</Caption>
    </Scene>
  );
};

const Results: React.FC = () => {
  const {u} = useStage();
  return (
    <Scene>
      <Backdrop />
      <BrandBar />
      <Frame>
        <Reveal at={4} style={{display: 'flex', gap: 14 * u, flexWrap: 'wrap', marginBottom: 26 * u}}>
          <Pill tone="ok" size={32}>HTTP 200</Pill>
          <Pill tone="neutral" size={32}>{REAL.serverSeconds} s</Pill>
          <Pill tone="ok" size={32}>provider_failures: []</Pill>
        </Reveal>
        <div style={{display: 'flex', flexDirection: 'column', gap: 18 * u}}>
          {REAL.candidates.map((c, i) => (
            <Reveal key={c.provider} at={26 + i * 18}>
              <Surface style={{padding: `${22 * u}px ${30 * u}px`}}>
                <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'baseline'}}>
                  <div style={{fontFamily: mono, fontSize: 34 * u, color: C.ink}}>{c.provider}</div>
                  <div style={{fontFamily: mono, fontSize: 34 * u, color: C.ink}}>{c.total.toFixed(2)}</div>
                </div>
                <div style={{fontFamily: sans, fontSize: 26 * u, color: C.mid, margin: `${6 * u}px 0 ${14 * u}px`}}>
                  {c.persona}
                </div>
                <ScoreFill value={c.total} at={40 + i * 18} />
              </Surface>
            </Reveal>
          ))}
        </div>
      </Frame>
      <Caption at={90}>Three models answered. Each came back with its own answer and score.</Caption>
      <IllustrativeTag label="One real run · scores are a heuristic, not a ranking" />
    </Scene>
  );
};

const ScoreFill: React.FC<{value: number; at: number}> = ({value, at}) => {
  const {u} = useStage();
  const p = useProgress(at, 30);
  return (
    <div style={{height: 16 * u, borderRadius: 999, background: C.line, overflow: 'hidden'}}>
      <div style={{width: `${value * p * 100}%`, height: '100%', background: C.ink, borderRadius: 999}} />
    </div>
  );
};

const Answer: React.FC = () => {
  const {u} = useStage();
  const frame = useCurrentFrame();
  return (
    <Scene>
      <Backdrop />
      <BrandBar />
      <Frame>
        <Reveal at={4}>
          <Surface style={{padding: `${30 * u}px ${36 * u}px`, borderColor: C.ink}}>
            <div style={{fontFamily: mono, fontSize: 26 * u, color: C.accent, marginBottom: 16 * u, letterSpacing: '0.06em', textTransform: 'uppercase'}}>
              Merged answer, as returned
            </div>
            {/* Full text is laid out invisibly so the card keeps its final size while the visible copy types in. */}
            <div style={{position: 'relative', fontFamily: sans, fontSize: 31 * u, lineHeight: 1.38, letterSpacing: '-0.01em', color: C.ink}}>
              <div style={{visibility: 'hidden'}}>{REAL.answer}</div>
              <div style={{position: 'absolute', inset: 0}}>{typed(REAL.answer, frame, 14, 130)}</div>
            </div>
          </Surface>
        </Reveal>
      </Frame>
      <Caption at={20}>The merged answer, exactly as the API returned it.</Caption>
      <IllustrativeTag label={`Real output · ${REAL.date}`} />
    </Scene>
  );
};

export const RealRun: React.FC<RealRunProps> = ({url}) => {
  let from = 0;
  const at = (d: number) => {
    const f = from;
    from += d;
    return f;
  };
  return (
    <>
      <Sequence from={at(S1)} durationInFrames={S1}>
        <Scene>
          <Backdrop />
          <BrandBar />
          <BigText
            size={92}
            lines={[
              {text: 'One real request to the live API.', at: 6},
              {text: `Captured ${REAL.date}. Nothing mocked.`, at: 40, color: C.mid},
            ]}
          />
        </Scene>
      </Sequence>
      <Sequence from={at(S2)} durationInFrames={S2}>
        <Curl />
      </Sequence>
      <Sequence from={at(S3)} durationInFrames={S3}>
        <Results />
      </Sequence>
      <Sequence from={at(S4)} durationInFrames={S4}>
        <Answer />
      </Sequence>
      <Sequence from={at(S5)} durationInFrames={S5}>
        <Scene>
          <Backdrop />
          <BrandBar />
          <BigText
            size={76}
            lines={[
              {text: `${Math.round(REAL.serverSeconds)} seconds for one answer.`, at: 6, color: C.mid},
              {text: 'Slower than a single model. That is the trade-off.', at: 44, color: C.accent},
            ]}
          />
        </Scene>
      </Sequence>
      <Sequence from={at(S6)} durationInFrames={S6}>
        <EndCard
          headline="Try it yourself."
          url={url}
          note="Demo needs no signup (rate-limited)"
          tagline="Built in Budapest"
        />
      </Sequence>
    </>
  );
};

export const realRunDefaults: RealRunProps = {url: SITE_URL};
