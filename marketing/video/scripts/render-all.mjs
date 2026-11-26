// Renders every video into out/ plus a cover image for each.
// Usage: npm run render:all                    (renders what is missing in out/)
//        npm run render:all -- Agencies         (only ids containing "Agencies")
//        npm run render:all -- --force          (re-render everything)
//
// Each render is muxed with a silent AAC track and +faststart. The compositions
// have no audio of their own, and some platforms are fussier about files with
// no audio stream. Needs ffmpeg on PATH; without it the raw render is kept.
import {spawnSync} from 'node:child_process';
import {copyFileSync, existsSync, mkdirSync} from 'node:fs';

const jobs = [
  // id, output name, cover frame
  ['Agencies-1x1-en', 'agencies-1x1-en', 100],
  ['Agencies-1x1-hu', 'agencies-1x1-hu', 100],
  ['Explainer-1x1', 'explainer-1x1', 70],
  ['Explainer-16x9', 'explainer-16x9', 70],
  ['Resilience-1x1', 'resilience-1x1', 60],
  ['Resilience-16x9', 'resilience-16x9', 60],
  ['RealRun-1x1', 'realrun-1x1', 50],
  ['RealRun-16x9', 'realrun-16x9', 50],
  ['Teaser-1x1-en', 'teaser-1x1-en', 60],
  ['Teaser-1x1-hu', 'teaser-1x1-hu', 60],
  ['Agencies-4x5-en', 'agencies-4x5-en', 100],
  ['Agencies-4x5-hu', 'agencies-4x5-hu', 100],
  ['Agencies-9x16-en', 'agencies-9x16-en', 100],
  ['Agencies-9x16-hu', 'agencies-9x16-hu', 100],
];

const args = process.argv.slice(2);
const force = args.includes('--force');
const filter = args.find((a) => !a.startsWith('--'));
mkdirSync('out/covers', {recursive: true});
mkdirSync('out/raw', {recursive: true});

const run = (cmd, args) => {
  const r = spawnSync(cmd, args, {stdio: 'inherit', shell: true});
  return r.status ?? 1;
};
const must = (cmd, args) => {
  const status = run(cmd, args);
  if (status !== 0) process.exit(status);
};

for (const [id, name, coverFrame] of jobs) {
  if (filter && !id.includes(filter)) continue;
  if (!force && existsSync(`out/${name}.mp4`)) continue;
  console.log(`\n== ${id}`);
  must('npx', ['remotion', 'render', 'src/index.ts', id, `out/raw/${name}.mp4`]);
  must('npx', ['remotion', 'still', 'src/index.ts', id, `out/covers/${name}.png`, `--frame=${coverFrame}`]);
  const muxed = run('ffmpeg', [
    '-v', 'error', '-y',
    '-i', `out/raw/${name}.mp4`,
    '-f', 'lavfi', '-i', 'anullsrc=channel_layout=stereo:sample_rate=44100',
    '-c:v', 'copy', '-c:a', 'aac', '-b:a', '64k', '-shortest',
    '-movflags', '+faststart',
    `out/${name}.mp4`,
  ]);
  if (muxed !== 0) {
    console.warn('ffmpeg mux failed; keeping the raw render');
    copyFileSync(`out/raw/${name}.mp4`, `out/${name}.mp4`);
  }
}
