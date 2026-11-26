import React from 'react';
import {Sequence} from 'remotion';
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
  Surface,
  useProgress,
  useStage,
} from './kit';
import {C, mono, sans, SITE_URL} from './theme';

export type Lang = 'en' | 'hu';
export type AgenciesProps = {lang: Lang; url: string};

// Claims here are limited to what the product does today: it asks several
// models, returns every model's own answer, and is slower than one model.
// It does NOT claim better accuracy. Example data is labelled illustrative.
const COPY = {
  en: {
    hook1: 'Your team uses AI every day.',
    hook2: 'Who checks the answer before it reaches the client?',
    question: 'What notice period does the contract require?',
    models: ['Model A', 'Model B', 'Model C'],
    answers: ['30 days', '30 days', '60 days'],
    differs: 'differs',
    cap2: 'Ask several models. Differences are easy to spot.',
    cap3: 'One merged answer, plus every model’s own answer to compare.',
    merged: 'One merged answer',
    seeAll: 'See all model answers',
    honest: ['Slower: about 10–30 seconds.', 'No guarantee it is right.', 'It shows you where to look.'],
    endHeadline: 'Try it free',
    endNote: 'Demo needs no signup (rate-limited)',
    tagline: 'Built in Budapest',
    illus: 'Illustrative example · not a real run',
  },
  hu: {
    hook1: 'A csapatod naponta használ AI-t.',
    hook2: 'Ki ellenőrzi a választ, mielőtt az ügyfélhez kerül?',
    question: 'Milyen felmondási idő szerepel a szerződésben?',
    models: ['A modell', 'B modell', 'C modell'],
    answers: ['30 nap', '30 nap', '60 nap'],
    differs: 'eltér',
    cap2: 'Egy kérdés, több modell. Az eltérések azonnal látszanak.',
    cap3: 'Egy összefésült válasz, mellette minden modell saját válasza.',
    merged: 'Egy összefésült válasz',
    seeAll: 'Minden modell válasza',
    honest: ['Lassabb: kb. 10–30 másodperc.', 'Nem garantálja, hogy igaz.', 'Megmutatja, hol érdemes ellenőrizni.'],
    endHeadline: 'Próbáld ki ingyen',
    endNote: 'Regisztráció nélkül, korlátozott használattal',
    tagline: 'Budapesten készült',
    illus: 'Szemléltető példa · nem valódi futtatás',
  },
} as const;

const S1 = 170;
const S2 = 250;
const S3 = 180;
const S4 = 160;
const S5 = 140;
export const AGENCIES_FRAMES = S1 + S2 + S3 + S4 + S5;

const AnswerCard: React.FC<{
  label: string;
  answer: string;
  index: number;
  differs?: string;
  appearAt?: number;
  flagAt?: number;
}> = ({label, answer, index, differs, appearAt = 64, flagAt = 120}) => {
  const {u} = useStage();
  const flag = useProgress(flagAt, 14);
  const hot = differs ? flag : 0;
  return (
    <Reveal at={appearAt + index * 10} style={{flex: 1}}>
      <Surface
        style={{
          padding: `${28 * u}px ${24 * u}px`,
          textAlign: 'center',
          borderColor: hot > 0.5 ? C.warn : C.line,
          background: hot > 0.5 ? C.warnSoft : C.bg,
          height: 270 * u,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <div style={{fontFamily: mono, fontSize: 30 * u, color: C.mid}}>{label}</div>
        <div
          style={{
            fontFamily: sans,
            fontWeight: 600,
            fontSize: 56 * u,
            letterSpacing: '-0.04em',
            color: C.ink,
            lineHeight: 1,
            whiteSpace: 'nowrap',
          }}
        >
          {answer}
        </div>
        <div style={{height: 44 * u, opacity: hot}}>{differs ? <Pill tone="warn">{differs}</Pill> : null}</div>
      </Surface>
    </Reveal>
  );
};

const Compare: React.FC<{t: (typeof COPY)[Lang]; fast?: boolean}> = ({t, fast}) => {
  const {u} = useStage();
  return (
    <Scene>
      <Backdrop />
      <BrandBar />
      <Frame>
        <Reveal at={6}>
          <Surface style={{padding: `${30 * u}px ${36 * u}px`}}>
            <div style={{fontFamily: sans, fontWeight: 500, fontSize: 46 * u, letterSpacing: '-0.03em', color: C.ink}}>
              {t.question}
            </div>
          </Surface>
        </Reveal>
        <div style={{display: 'flex', gap: 22 * u, marginTop: 36 * u}}>
          {t.models.map((m, i) => (
            <AnswerCard
              key={m}
              label={m}
              answer={t.answers[i]}
              index={i}
              differs={i === 2 ? t.differs : undefined}
              appearAt={fast ? 20 : 64}
              flagAt={fast ? 62 : 120}
            />
          ))}
        </div>
      </Frame>
      <Caption at={fast ? 56 : 110}>{t.cap2}</Caption>
      <IllustrativeTag label={t.illus} />
    </Scene>
  );
};

const Merged: React.FC<{t: (typeof COPY)[Lang]}> = ({t}) => {
  const {u} = useStage();
  const open = useProgress(60, 22);
  return (
    <Scene>
      <Backdrop />
      <BrandBar />
      <Frame>
        <Reveal at={4}>
          <Surface style={{padding: `${34 * u}px ${40 * u}px`}}>
            <div style={{fontFamily: sans, fontWeight: 600, fontSize: 44 * u, letterSpacing: '-0.03em', marginBottom: 26 * u}}>
              {t.merged}
            </div>
            <SkeletonLines widths={[100, 92, 70]} lineHeight={20} />
            <div style={{height: 2 * u, background: C.line, margin: `${30 * u}px 0`}} />
            <div style={{display: 'flex', alignItems: 'center', gap: 16 * u, fontFamily: mono, fontSize: 32 * u, color: C.ink}}>
              <span style={{display: 'inline-block', transform: `rotate(${open * 90}deg)`}}>▸</span>
              {t.seeAll}
            </div>
            <div style={{height: open * 3 * 82 * u, overflow: 'hidden', opacity: open}}>
              {t.models.map((m, i) => (
                <div
                  key={m}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginTop: 18 * u,
                    height: 64 * u,
                    padding: `0 ${20 * u}px`,
                    borderRadius: 14 * u,
                    background: i === 2 ? C.warnSoft : C.soft,
                    fontFamily: mono,
                    fontSize: 32 * u,
                    color: C.ink,
                  }}
                >
                  <span>{m}</span>
                  <span>{t.answers[i]}</span>
                </div>
              ))}
            </div>
          </Surface>
        </Reveal>
      </Frame>
      <Caption at={50}>{t.cap3}</Caption>
      <IllustrativeTag label={t.illus} />
    </Scene>
  );
};

export const Agencies: React.FC<AgenciesProps> = ({lang, url}) => {
  const t = COPY[lang];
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
              {text: t.hook1, at: 6, color: C.mid},
              {text: t.hook2, at: 46},
            ]}
          />
        </Scene>
      </Sequence>
      <Sequence from={at(S2)} durationInFrames={S2}>
        <Compare t={t} />
      </Sequence>
      <Sequence from={at(S3)} durationInFrames={S3}>
        <Merged t={t} />
      </Sequence>
      <Sequence from={at(S4)} durationInFrames={S4}>
        <Scene>
          <Backdrop />
          <BrandBar />
          <BigText
            size={76}
            lines={[
              {text: t.honest[0], at: 6, color: C.mid},
              {text: t.honest[1], at: 40, color: C.mid},
              {text: t.honest[2], at: 80, color: C.accent},
            ]}
          />
        </Scene>
      </Sequence>
      <Sequence from={at(S5)} durationInFrames={S5}>
        <EndCard headline={t.endHeadline} url={url} note={t.endNote} tagline={t.tagline} />
      </Sequence>
    </>
  );
};

export const agenciesDefaults = (lang: Lang): AgenciesProps => ({lang, url: SITE_URL});

// ~14 s cut for feeds where short videos complete best: hook, the
// disagreement, the honest limits, URL. Same claims as the full video.
const T1 = 100;
const T2 = 150;
const T3 = 100;
const T4 = 90;
export const TEASER_FRAMES = T1 + T2 + T3 + T4;

export const AgenciesTeaser: React.FC<AgenciesProps> = ({lang, url}) => {
  const t = COPY[lang];
  return (
    <>
      <Sequence from={0} durationInFrames={T1}>
        <Scene>
          <Backdrop />
          <BrandBar />
          <BigText
            size={88}
            lines={[
              {text: t.hook1, at: 4, color: C.mid},
              {text: t.hook2, at: 24},
            ]}
          />
        </Scene>
      </Sequence>
      <Sequence from={T1} durationInFrames={T2}>
        <Compare t={t} fast />
      </Sequence>
      <Sequence from={T1 + T2} durationInFrames={T3}>
        <Scene>
          <Backdrop />
          <BrandBar />
          <BigText
            size={76}
            lines={[
              {text: t.honest[1], at: 4, color: C.mid},
              {text: t.honest[2], at: 30, color: C.accent},
            ]}
          />
        </Scene>
      </Sequence>
      <Sequence from={T1 + T2 + T3} durationInFrames={T4}>
        <EndCard headline={t.endHeadline} url={url} note={t.endNote} tagline={t.tagline} />
      </Sequence>
    </>
  );
};
