import {loadFont as loadGeist} from '@remotion/google-fonts/Geist';
import {loadFont as loadGeistMono} from '@remotion/google-fonts/GeistMono';

// Same system as the site (vercel-deployment/tailwind.config.js): monochrome
// "ink" surfaces, one blue accent, Geist type.
export const C = {
  bg: '#ffffff',
  soft: '#fafafa',
  line: '#e5e5e5',
  lineStrong: '#d4d4d4',
  faint: '#a3a3a3',
  mid: '#737373',
  ink: '#0a0a0a',
  accent: '#0070f3',
  accentSoft: '#eff6ff',
  ok: '#10b981',
  okSoft: '#ecfdf5',
  bad: '#e5484d',
  badSoft: '#fef2f2',
  warn: '#d97706',
  warnSoft: '#fffbeb',
} as const;

// latin-ext is required for Hungarian (ő, ű).
export const sans = loadGeist('normal', {
  weights: ['400', '500', '600'],
  subsets: ['latin', 'latin-ext'],
}).fontFamily;

export const mono = loadGeistMono('normal', {
  weights: ['400', '500'],
  subsets: ['latin', 'latin-ext'],
}).fontFamily;

// Single source of truth for the URL shown on end cards. Override per render
// with: npx remotion render <id> out/x.mp4 --props='{"url":"example.com"}'
export const SITE_URL = 'multillm.link';
