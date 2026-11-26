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
  ScoreBar,
  SkeletonLines,
  Spinner,
  StatusDot,
  Surface,
  useProgress,
  useStage,
} from './kit';
import {C, mono, sans, SITE_URL} from './theme';

export type ExplainerProps = {url: string};

// The four providers configured in production on 2026-11-25
// (GET /api/query on www.multillm.link). Names only, no logos.
const PROVIDERS = ['OpenRouter', 'Google Gemini', 'Mistral', 'Groq'];

const S1 = 110;
const S2 = 210;
const S3 = 180;
const S4 = 210;
const S5 = 180;
const S6 = 120;
export const EXPLAINER_FRAMES = S1 + S2 + S3 + S4 + S5 + S6;

const ILLUS = 'Illustrative · not a real run';

const typed = (text: string, frame: number, from: number, dur: number) =>
  text.slice(0, Math.max(0, Math.min(text.length, Math.floor(((frame - from) / dur) * text.length))));

const ProviderCard: React.FC<{name: string; index: number}> = ({name, index}) => {
  const {u} = useStage();
  const frame = useCurrentFrame();
  const doneAt = 118 + index * 14;
  const done = frame >= doneAt;
  return (
    <Reveal at={62 + index * 8} dur={16} dy={22}>
      <Surface style={{padding: `${26 * u}px ${28 * u}px`}}>
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 22 * u}}>
          <div style={{fontFamily: mono, fontSize: 32 * u, color: C.ink}}>{name}</div>
          {done ? <StatusDot kind="ok" /> : <Spinner />}
        </div>
        <SkeletonLines widths={[100, 86, 58]} shimmer={!done} lineHeight={15} />
      </Surface>
    </Reveal>
  );
};

const FanOut: React.FC = () => {
  const {u, portrait} = useStage();
  const frame = useCurrentFrame();
  const sent = frame > 56;
  return (
    <Scene>
      <Backdrop />
      <BrandBar />
      <Frame>
        <Reveal at={4}>
          <Surface
            style={{
              padding: `${22 * u}px ${24 * u}px ${22 * u}px ${36 * u}px`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              borderColor: sent ? C.accent : C.line,
            }}
          >
            <div style={{fontFamily: sans, fontSize: 46 * u, letterSpacing: '-0.03em', color: C.ink}}>
              {typed('Explain quantum computing', frame, 10, 40)}
              {frame < 56 && Math.floor(frame / 8) % 2 === 0 ? (
                <span style={{color: C.accent}}>|</span>
              ) : null}
            </div>
            <div
              style={{
                background: C.ink,
                color: '#fff',
                fontFamily: sans,
                fontWeight: 500,
                fontSize: 38 * u,
                padding: `${16 * u}px ${34 * u}px`,
                borderRadius: 16 * u,
                transform: `scale(${sent && frame < 66 ? 0.94 : 1})`,
              }}
            >
              Ask
            </div>
          </Surface>
        </Reveal>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: portrait ? '1fr 1fr' : 'repeat(4, 1fr)',
            gap: 24 * u,
            marginTop: 34 * u,
          }}
        >
          {PROVIDERS.map((p, i) => (
            <ProviderCard key={p} name={p} index={i} />
          ))}
        </div>
      </Frame>
      <Caption at={70} step="01">
        One prompt goes to several models at once.
      </Caption>
      <IllustrativeTag label={ILLUS} />
    </Scene>
  );
};

const Scoring: React.FC = () => {
  const {u} = useStage();
  return (
    <Scene>
      <Backdrop />
      <BrandBar />
      <Frame>
        <Reveal at={4}>
          <Surface style={{padding: `${36 * u}px ${44 * u}px`}}>
            <div style={{fontFamily: mono, fontSize: 32 * u, color: C.mid, marginBottom: 22 * u}}>One model’s answer</div>
            <SkeletonLines widths={[100, 90]} lineHeight={16} />
            <div style={{height: 2 * u, background: C.line, margin: `${34 * u}px 0`}} />
            <div style={{display: 'flex', flexDirection: 'column', gap: 30 * u}}>
              <ScoreBar label="Source support" value={0.82} at={26} />
              <ScoreBar label="Bias" value={0.74} at={46} />
              <ScoreBar label="Clarity" value={0.9} at={66} />
            </div>
          </Surface>
        </Reveal>
      </Frame>
      <Caption at={20} step="02">
        Each answer is scored on source support, bias and clarity.
      </Caption>
      <IllustrativeTag label={ILLUS} />
    </Scene>
  );
};

const MiniCard: React.FC<{label: string; index: number; similar?: boolean; collapsed?: boolean}> = ({
  label,
  index,
  similar,
  collapsed,
}) => {
  const {u, portrait} = useStage();
  const mark = useProgress(40, 12);
  const drop = useProgress(84, 16);
  const on = similar ? mark : 0;
  return (
    <Reveal at={4 + index * 6} dur={14} dy={18}>
      <div
        style={{
          padding: `${22 * u}px ${24 * u}px`,
          borderRadius: 22 * u,
          background: C.bg,
          border: `${3 * u}px ${on > 0.5 ? 'dashed' : 'solid'} ${on > 0.5 ? C.accent : C.line}`,
          opacity: collapsed ? 1 - drop * 0.7 : 1,
          transform: `scale(${collapsed ? 1 - drop * 0.04 : 1})`,
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: portrait ? 'row' : 'column',
            justifyContent: 'space-between',
            alignItems: portrait ? 'center' : 'flex-start',
            gap: 10 * u,
            marginBottom: 16 * u,
          }}
        >
          <div style={{fontFamily: mono, fontSize: 30 * u, color: C.ink, whiteSpace: 'nowrap'}}>{label}</div>
          <div style={{height: 40 * u, opacity: on}}>
            {similar ? <Pill tone="accent" size={22}>{collapsed && drop > 0.5 ? 'collapsed' : 'near-identical'}</Pill> : null}
          </div>
        </div>
        <SkeletonLines widths={[100, 80]} lineHeight={14} />
      </div>
    </Reveal>
  );
};

const Merge: React.FC = () => {
  const {u, portrait} = useStage();
  return (
    <Scene>
      <Backdrop />
      <BrandBar />
      <Frame>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: portrait ? '1fr 1fr' : 'repeat(4, 1fr)',
            gap: 22 * u,
          }}
        >
          <MiniCard label="Model A" index={0} />
          <MiniCard label="Model B" index={1} similar />
          <MiniCard label="Model C" index={2} />
          <MiniCard label="Model D" index={3} similar collapsed />
        </div>
        <Reveal at={118} dy={30} style={{marginTop: 30 * u}}>
          <Surface style={{padding: `${30 * u}px ${40 * u}px`, borderColor: C.ink}}>
            <div style={{fontFamily: sans, fontWeight: 600, fontSize: 42 * u, letterSpacing: '-0.03em', marginBottom: 20 * u}}>
              One merged answer
            </div>
            <SkeletonLines widths={[100, 94, 64]} lineHeight={17} />
          </Surface>
        </Reveal>
      </Frame>
      <Caption at={26} until={104} step="03">
        Near-identical answers are collapsed.
      </Caption>
      <Caption at={112} step="03">
        One synthesis step merges the rest.
      </Caption>
      <IllustrativeTag label={ILLUS} />
    </Scene>
  );
};

const SeeAll: React.FC = () => {
  const {u} = useStage();
  const open = useProgress(46, 24);
  const rows = [0.82, 0.78, 0.7, 0.86];
  return (
    <Scene>
      <Backdrop />
      <BrandBar />
      <Frame>
        <Reveal at={4}>
          <Surface style={{padding: `${32 * u}px ${40 * u}px`}}>
            <div style={{fontFamily: sans, fontWeight: 600, fontSize: 42 * u, letterSpacing: '-0.03em', marginBottom: 20 * u}}>
              One merged answer
            </div>
            <SkeletonLines widths={[100, 92]} lineHeight={16} />
            <div style={{height: 2 * u, background: C.line, margin: `${26 * u}px 0 ${22 * u}px`}} />
            <div style={{display: 'flex', alignItems: 'center', gap: 16 * u, fontFamily: mono, fontSize: 32 * u, color: C.ink}}>
              <span style={{display: 'inline-block', transform: `rotate(${open * 90}deg)`}}>▸</span>
              See all model answers
              <Pill tone="neutral" size={24}>4</Pill>
            </div>
            <div style={{height: open * rows.length * 84 * u, overflow: 'hidden', opacity: open}}>
              {['Model A', 'Model B', 'Model C', 'Model D'].map((p, i) => (
                <div
                  key={p}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginTop: 14 * u,
                    height: 70 * u,
                    padding: `0 ${20 * u}px`,
                    borderRadius: 14 * u,
                    background: C.soft,
                    fontFamily: mono,
                    fontSize: 32 * u,
                  }}
                >
                  <span>{p}</span>
                  <div style={{width: 200 * u, height: 16 * u, borderRadius: 999, background: C.line, overflow: 'hidden'}}>
                    <div style={{width: `${rows[i] * 100}%`, height: '100%', background: C.ink}} />
                  </div>
                </div>
              ))}
            </div>
          </Surface>
        </Reveal>
      </Frame>
      <Caption at={30} step="04">
        Every model’s own answer is still there to read.
      </Caption>
      <IllustrativeTag label={ILLUS} />
    </Scene>
  );
};

export const Explainer: React.FC<ExplainerProps> = ({url}) => {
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
            size={96}
            lines={[
              {text: 'One model can be wrong and sound sure.', at: 6},
              {text: 'So ask several.', at: 52, color: C.accent},
            ]}
          />
        </Scene>
      </Sequence>
      <Sequence from={at(S2)} durationInFrames={S2}>
        <FanOut />
      </Sequence>
      <Sequence from={at(S3)} durationInFrames={S3}>
        <Scoring />
      </Sequence>
      <Sequence from={at(S4)} durationInFrames={S4}>
        <Merge />
      </Sequence>
      <Sequence from={at(S5)} durationInFrames={S5}>
        <SeeAll />
      </Sequence>
      <Sequence from={at(S6)} durationInFrames={S6}>
        <EndCard
          headline="One answer from several models."
          url={url}
          note="Demo needs no signup (rate-limited)"
          tagline="Built in Budapest"
        />
      </Sequence>
    </>
  );
};

export const explainerDefaults: ExplainerProps = {url: SITE_URL};
