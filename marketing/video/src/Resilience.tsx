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
  SkeletonLines,
  Spinner,
  StatusDot,
  Surface,
  useStage,
} from './kit';
import {C, mono, sans, SITE_URL} from './theme';

export type ResilienceProps = {url: string};

// Failure behaviour described here is what the code does (README.md in
// marketing/, section "Facts you can state"): a failed provider is reported
// in `provider_failures`, the rest still answer, rate-limited keys cool down,
// a breaker opens after 3 consecutive timeouts/5xx for 60 s (defaults), and
// if every provider fails the API returns 503. Provider names are generic on
// purpose: this is a mechanism diagram, not a claim about any real vendor.
const S1 = 100;
const S2 = 260;
const S3 = 200;
const S4 = 170;
const S5 = 120;
const S6 = 120;
export const RESILIENCE_FRAMES = S1 + S2 + S3 + S4 + S5 + S6;

const ILLUS = 'Illustrative · not a real run';
const NAMES = ['Provider A', 'Provider B', 'Provider C', 'Provider D'];
// Provider C is the one that fails. Others finish at these frames.
const DONE_AT = [96, 108, 0, 124];
const FAIL_AT = 118;

const ProviderCard: React.FC<{name: string; index: number}> = ({name, index}) => {
  const {u} = useStage();
  const frame = useCurrentFrame();
  const failing = index === 2;
  const failed = failing && frame >= FAIL_AT;
  const done = !failing && frame >= DONE_AT[index];
  return (
    <Reveal at={12 + index * 8} dur={16} dy={22}>
      <Surface
        style={{
          padding: `${26 * u}px ${28 * u}px`,
          borderColor: failed ? C.bad : C.line,
          background: failed ? C.badSoft : C.bg,
        }}
      >
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 * u}}>
          <div style={{fontFamily: mono, fontSize: 32 * u, color: C.ink}}>{name}</div>
          {failed ? <StatusDot kind="bad" /> : done ? <StatusDot kind="ok" /> : <Spinner />}
        </div>
        {failed ? (
          <Pill tone="bad">timeout</Pill>
        ) : (
          <SkeletonLines widths={[100, 82]} shimmer={!done} lineHeight={15} />
        )}
      </Surface>
    </Reveal>
  );
};

const Providers: React.FC = () => {
  const {u, portrait} = useStage();
  return (
    <Scene>
      <Backdrop />
      <BrandBar />
      <Frame>
        <Reveal at={4}>
          <Surface style={{padding: `${24 * u}px ${36 * u}px`}}>
            <span style={{fontFamily: mono, fontSize: 40 * u, color: C.ink}}>
              POST <span style={{color: C.accent}}>/api/query</span>
            </span>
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
          {NAMES.map((n, i) => (
            <ProviderCard key={n} name={n} index={i} />
          ))}
        </div>
        <Reveal at={140} style={{marginTop: 30 * u, textAlign: 'center'}}>
          <Pill tone="ok" size={32}>
            3 of 4 answered
          </Pill>
        </Reveal>
      </Frame>
      <Caption at={14} until={108}>
        Four providers answer in parallel.
      </Caption>
      <Caption at={116} until={176}>
        One of them times out.
      </Caption>
      <Caption at={184}>The rest keep going.</Caption>
      <IllustrativeTag label={ILLUS} />
    </Scene>
  );
};

const JSON_LINES: {text: string; hot?: boolean}[] = [
  {text: '{'},
  {text: '  "answer": "…",'},
  {text: '  "provider_failures": [', hot: true},
  {text: '    {', hot: true},
  {text: '      "provider_name": "Provider C",', hot: true},
  {text: '      "reason": "timeout"', hot: true},
  {text: '    }', hot: true},
  {text: '  ]', hot: true},
  {text: '}'},
];

const Response: React.FC = () => {
  const {u} = useStage();
  return (
    <Scene>
      <Backdrop />
      <BrandBar />
      <Frame>
        <Reveal at={4} style={{display: 'flex', gap: 16 * u, marginBottom: 26 * u}}>
          <Pill tone="ok" size={34}>
            HTTP 200
          </Pill>
          <Pill tone="neutral" size={34}>
            partial ensemble
          </Pill>
        </Reveal>
        <Reveal at={12}>
          <Surface style={{padding: `${30 * u}px ${34 * u}px`, background: C.soft}}>
            {JSON_LINES.map((l, i) => (
              <div
                key={i}
                style={{
                  fontFamily: mono,
                  fontSize: 33 * u,
                  lineHeight: 1.52,
                  whiteSpace: 'pre',
                  color: C.ink,
                  background: l.hot ? C.badSoft : 'transparent',
                  margin: `0 ${-34 * u}px`,
                  padding: `0 ${34 * u}px`,
                }}
              >
                {l.text}
              </div>
            ))}
          </Surface>
        </Reveal>
      </Frame>
      <Caption at={30}>You still get an answer, and a record of what failed.</Caption>
      <IllustrativeTag label={ILLUS} />
    </Scene>
  );
};

const Rules: React.FC = () => {
  const {u} = useStage();
  const rows = [
    {tag: 'rate_limited', text: 'Rate-limited key: cools down, honours Retry-After.'},
    {tag: 'breaker', text: '3 timeouts/5xx in a row: provider skipped for 60 s.'},
    {tag: '503', text: 'Every provider down: a clear error, no answer.'},
  ];
  return (
    <Scene>
      <Backdrop />
      <BrandBar />
      <Frame>
        <div style={{display: 'flex', flexDirection: 'column', gap: 20 * u}}>
          {rows.map((r, i) => (
            <Reveal key={r.tag} at={8 + i * 22}>
              <Surface style={{padding: `${28 * u}px ${34 * u}px`}}>
                <div style={{marginBottom: 14 * u}}>
                  <Pill tone={i === 2 ? 'bad' : 'accent'} size={30}>
                    {r.tag}
                  </Pill>
                </div>
                <div style={{fontFamily: sans, fontSize: 36 * u, lineHeight: 1.22, letterSpacing: '-0.02em', color: C.ink}}>
                  {r.text}
                </div>
              </Surface>
            </Reveal>
          ))}
        </div>
      </Frame>
      <Caption at={70}>Failure handling, in plain terms.</Caption>
      <div
        style={{
          position: 'absolute',
          bottom: 40 * u,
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
        Default settings
      </div>
    </Scene>
  );
};

export const Resilience: React.FC<ResilienceProps> = ({url}) => {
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
            size={88}
            lines={[
              {text: 'Call one AI provider and its outage is your outage.', at: 6},
            ]}
          />
        </Scene>
      </Sequence>
      <Sequence from={at(S2)} durationInFrames={S2}>
        <Providers />
      </Sequence>
      <Sequence from={at(S3)} durationInFrames={S3}>
        <Response />
      </Sequence>
      <Sequence from={at(S4)} durationInFrames={S4}>
        <Rules />
      </Sequence>
      <Sequence from={at(S5)} durationInFrames={S5}>
        <Scene>
          <Backdrop />
          <BrandBar />
          <BigText
            size={72}
            lines={[
              {text: 'Fewer models answering means less cross-checking.', at: 6, color: C.mid},
              {text: 'provider_failures tells you how many.', at: 44, color: C.accent},
            ]}
          />
        </Scene>
      </Sequence>
      <Sequence from={at(S6)} durationInFrames={S6}>
        <EndCard
          headline="Keeps answering when one provider fails."
          url={url}
          note="Demo needs no signup (rate-limited)"
          tagline="Built in Budapest"
        />
      </Sequence>
    </>
  );
};

export const resilienceDefaults: ResilienceProps = {url: SITE_URL};
