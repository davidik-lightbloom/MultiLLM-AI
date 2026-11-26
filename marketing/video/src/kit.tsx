import React from 'react';
import {
  AbsoluteFill,
  Easing,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {C, mono, sans} from './theme';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

/** Layout facts. `u` scales every size so 1080x1080 and 1920x1080 both work. */
export const useStage = () => {
  const {width, height, fps} = useVideoConfig();
  const u = Math.min(width, height) / 1080;
  return {width, height, fps, u, portrait: height >= width * 0.9, tall: height >= width * 1.7};
};

/** 0..1 progress between two frames (relative to the enclosing Sequence). */
export const useProgress = (from: number, dur: number, easing = Easing.out(Easing.cubic)) => {
  const frame = useCurrentFrame();
  return interpolate(frame, [from, from + dur], [0, 1], {...clamp, easing});
};

/** Fade + rise. */
export const Reveal: React.FC<{
  at: number;
  dur?: number;
  dy?: number;
  style?: React.CSSProperties;
  children: React.ReactNode;
}> = ({at, dur = 18, dy = 28, style, children}) => {
  const {u} = useStage();
  const p = useProgress(at, dur);
  return (
    <div style={{opacity: p, transform: `translateY(${(1 - p) * dy * u}px)`, ...style}}>
      {children}
    </div>
  );
};

/** Scene wrapper: soft fade in/out so cuts don't feel abrupt. */
export const Scene: React.FC<{children: React.ReactNode}> = ({children}) => {
  const frame = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  const opacity = interpolate(
    frame,
    [0, 8, durationInFrames - 8, durationInFrames],
    [0, 1, 1, 0],
    clamp,
  );
  return <AbsoluteFill style={{opacity}}>{children}</AbsoluteFill>;
};

export const Backdrop: React.FC = () => (
  <AbsoluteFill
    style={{
      backgroundColor: C.bg,
      backgroundImage: 'radial-gradient(circle at 1px 1px, rgba(0,0,0,0.075) 1.5px, transparent 0)',
      backgroundSize: '36px 36px',
    }}
  />
);

/** Centres content and keeps a safe margin; wide frames get a max width. */
export const Frame: React.FC<{children: React.ReactNode; style?: React.CSSProperties}> = ({
  children,
  style,
}) => {
  const {u, portrait, tall} = useStage();
  return (
    <AbsoluteFill
      style={{
        padding: `${(tall ? 220 : 130) * u}px ${72 * u}px ${(tall ? 560 : portrait ? 330 : 260) * u}px`,
        alignItems: 'center',
        ...style,
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: (portrait ? 936 : 1560) * u,
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
        }}
      >
        {children}
      </div>
    </AbsoluteFill>
  );
};

export const Wordmark: React.FC<{size?: number}> = ({size = 34}) => {
  const {u} = useStage();
  return (
    <div
      style={{
        fontFamily: sans,
        fontWeight: 600,
        fontSize: size * u,
        letterSpacing: '-0.03em',
        color: C.ink,
      }}
    >
      MultiLLM
    </div>
  );
};

export const BrandBar: React.FC = () => {
  const {u, tall} = useStage();
  return (
    <div style={{position: 'absolute', top: (tall ? 130 : 48) * u, left: 72 * u}}>
      <Wordmark />
    </div>
  );
};

/** Burned-in caption. Assume the viewer has the sound off. */
export const Caption: React.FC<{
  at: number;
  until?: number;
  step?: string;
  children: React.ReactNode;
}> = ({at, until, step, children}) => {
  const {u, portrait, tall} = useStage();
  const frame = useCurrentFrame();
  const out = until === undefined ? 1 : interpolate(frame, [until - 8, until], [1, 0], clamp);
  if (out <= 0) return null;
  return (
    <div
      style={{
        position: 'absolute',
        left: 72 * u,
        right: 72 * u,
        bottom: (tall ? 330 : portrait ? 118 : 96) * u,
        display: 'flex',
        justifyContent: 'center',
        opacity: out,
      }}
    >
      <Reveal at={at} dur={14} dy={18} style={{maxWidth: (portrait ? 936 : 1400) * u, textAlign: 'center'}}>
        {step ? (
          <div
            style={{
              fontFamily: mono,
              fontSize: 28 * u,
              color: C.accent,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              marginBottom: 14 * u,
            }}
          >
            {step}
          </div>
        ) : null}
        <div
          style={{
            fontFamily: sans,
            fontWeight: 500,
            fontSize: 52 * u,
            lineHeight: 1.18,
            letterSpacing: '-0.025em',
            color: C.ink,
            textWrap: 'balance',
          }}
        >
          {children}
        </div>
      </Reveal>
    </div>
  );
};

/** Honest-labelling: shown on every scene that depicts example data. */
export const IllustrativeTag: React.FC<{label: string}> = ({label}) => {
  const {u, tall} = useStage();
  return (
    <div
      style={{
        position: 'absolute',
        bottom: (tall ? 240 : 40) * u,
        left: 0,
        right: 0,
        textAlign: 'center',
        fontFamily: mono,
        fontSize: 24 * u,
        letterSpacing: '0.08em',
        textTransform: 'uppercase',
        color: C.mid,
      }}
    >
      {label}
    </div>
  );
};

export const Surface: React.FC<{
  children?: React.ReactNode;
  style?: React.CSSProperties;
}> = ({children, style}) => {
  const {u} = useStage();
  return (
    <div
      style={{
        background: C.bg,
        border: `${2 * u}px solid ${C.line}`,
        borderRadius: 24 * u,
        boxShadow: '0 1px 2px rgba(0,0,0,0.04), 0 8px 24px rgba(0,0,0,0.04)',
        ...style,
      }}
    >
      {children}
    </div>
  );
};

/** Grey placeholder text lines that shimmer while "loading". */
export const SkeletonLines: React.FC<{
  widths?: number[];
  shimmer?: boolean;
  lineHeight?: number;
}> = ({widths = [100, 88, 62], shimmer = false, lineHeight = 16}) => {
  const frame = useCurrentFrame();
  const {u} = useStage();
  const x = (frame * 5) % 300;
  return (
    <div style={{display: 'flex', flexDirection: 'column', gap: 12 * u}}>
      {widths.map((w, i) => (
        <div
          key={i}
          style={{
            width: `${w}%`,
            height: lineHeight * u,
            borderRadius: 999,
            background: shimmer
              ? `linear-gradient(90deg, ${C.line} ${x - 100}px, ${C.soft} ${x}px, ${C.line} ${x + 100}px)`
              : C.line,
          }}
        />
      ))}
    </div>
  );
};

export const Spinner: React.FC<{size?: number; color?: string}> = ({size = 30, color = C.mid}) => {
  const frame = useCurrentFrame();
  const {u} = useStage();
  return (
    <div
      style={{
        width: size * u,
        height: size * u,
        borderRadius: '50%',
        border: `${4 * u}px solid ${C.line}`,
        borderTopColor: color,
        transform: `rotate(${frame * 14}deg)`,
      }}
    />
  );
};

export const StatusDot: React.FC<{kind: 'ok' | 'bad' | 'warn'; size?: number}> = ({kind, size = 30}) => {
  const {u} = useStage();
  const color = kind === 'ok' ? C.ok : kind === 'bad' ? C.bad : C.warn;
  const glyph = kind === 'ok' ? '✓' : kind === 'bad' ? '✕' : '!';
  return (
    <div
      style={{
        width: size * u,
        height: size * u,
        borderRadius: '50%',
        background: color,
        color: '#fff',
        fontFamily: sans,
        fontWeight: 600,
        fontSize: size * 0.62 * u,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {glyph}
    </div>
  );
};

export const Pill: React.FC<{
  children: React.ReactNode;
  tone?: 'neutral' | 'accent' | 'ok' | 'bad' | 'warn' | 'dark';
  size?: number;
}> = ({children, tone = 'neutral', size = 26}) => {
  const {u} = useStage();
  const tones = {
    neutral: {bg: C.soft, fg: C.mid, bd: C.line},
    accent: {bg: C.accentSoft, fg: C.accent, bd: '#bfdbfe'},
    ok: {bg: C.okSoft, fg: '#047857', bd: '#a7f3d0'},
    bad: {bg: C.badSoft, fg: '#b91c1c', bd: '#fecaca'},
    warn: {bg: C.warnSoft, fg: C.warn, bd: '#fde68a'},
    dark: {bg: C.ink, fg: '#fff', bd: C.ink},
  }[tone];
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 8 * u,
        padding: `${6 * u}px ${16 * u}px`,
        borderRadius: 999,
        background: tones.bg,
        color: tones.fg,
        border: `${2 * u}px solid ${tones.bd}`,
        fontFamily: mono,
        fontSize: size * u,
        whiteSpace: 'nowrap',
      }}
    >
      {children}
    </span>
  );
};

/** Score bar that fills between two frames. */
export const ScoreBar: React.FC<{
  label: string;
  value: number;
  at: number;
  dur?: number;
  color?: string;
}> = ({label, value, at, dur = 36, color = C.ink}) => {
  const {u} = useStage();
  const p = useProgress(at, dur, Easing.out(Easing.quad));
  return (
    <div>
      <div
        style={{
          fontFamily: sans,
          fontWeight: 500,
          fontSize: 36 * u,
          color: C.ink,
          marginBottom: 12 * u,
          letterSpacing: '-0.02em',
        }}
      >
        {label}
      </div>
      <div style={{height: 26 * u, borderRadius: 999, background: C.line, overflow: 'hidden'}}>
        <div style={{width: `${value * p * 100}%`, height: '100%', background: color, borderRadius: 999}} />
      </div>
    </div>
  );
};

export const EndCard: React.FC<{
  headline: string;
  url: string;
  note?: string;
  tagline?: string;
}> = ({headline, url, note, tagline}) => {
  const {u} = useStage();
  return (
    <Scene>
      <Backdrop />
      <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: 72 * u}}>
        <Reveal at={4}>
          <Wordmark size={96} />
        </Reveal>
        <Reveal at={16} style={{marginTop: 40 * u}}>
          <div
            style={{
              fontFamily: sans,
              fontWeight: 500,
              fontSize: 60 * u,
              letterSpacing: '-0.03em',
              color: C.ink,
            }}
          >
            {headline}
          </div>
        </Reveal>
        <Reveal at={30} style={{marginTop: 44 * u}}>
          <div
            style={{
              display: 'inline-block',
              background: C.ink,
              color: '#fff',
              fontFamily: mono,
              fontWeight: 500,
              fontSize: 64 * u,
              padding: `${22 * u}px ${48 * u}px`,
              borderRadius: 20 * u,
            }}
          >
            {url}
          </div>
        </Reveal>
        {note ? (
          <Reveal at={44} style={{marginTop: 36 * u}}>
            <div style={{fontFamily: sans, fontSize: 36 * u, color: C.mid}}>{note}</div>
          </Reveal>
        ) : null}
        {tagline ? (
          <Reveal at={54} style={{marginTop: 20 * u}}>
            <div style={{fontFamily: mono, fontSize: 28 * u, color: C.faint, letterSpacing: '0.06em'}}>
              {tagline}
            </div>
          </Reveal>
        ) : null}
      </AbsoluteFill>
    </Scene>
  );
};

/** Big statement slide with words that rise in one after another. */
export const BigText: React.FC<{
  lines: {text: string; at: number; color?: string}[];
  size?: number;
}> = ({lines, size = 104}) => {
  const {u, portrait} = useStage();
  return (
    <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', padding: `0 ${72 * u}px`}}>
      <div style={{maxWidth: (portrait ? 936 : 1400) * u, textAlign: 'center'}}>
        {lines.map((l, i) => (
          <Reveal key={i} at={l.at} dur={22} dy={36} style={{marginTop: i ? 28 * u : 0}}>
            <div
              style={{
                fontFamily: sans,
                fontWeight: 600,
                fontSize: size * u,
                lineHeight: 1.04,
                letterSpacing: '-0.045em',
                color: l.color ?? C.ink,
                textWrap: 'balance',
              }}
            >
              {l.text}
            </div>
          </Reveal>
        ))}
      </div>
    </AbsoluteFill>
  );
};
