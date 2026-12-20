/**
 * @fileoverview Inline SVG icon and polar-diver silhouette library for the Living Ocean Atlas HUD.
 * Provides crisp, dependency-free vector markup for toolbar buttons, vitals meters, and
 * species badges (Bull Sperm Whale, Southern Elephant Seal, Weddell Seal, Arctic Narwhal).
 */

import type { DiverSpecies } from './types.js';

export type IconName =
  | 'play'
  | 'pause'
  | 'gauge'
  | 'scan'
  | 'xray'
  | 'settings'
  | 'eye'
  | 'eyeOff'
  | 'volume2'
  | 'volumeX'
  | 'bookOpen'
  | 'shuffle'
  | 'x'
  | 'wind'
  | 'heart'
  | 'lungs'
  | 'pressure'
  | 'thermometer'
  | 'sonar'
  | 'whiskers'
  | 'vision'
  | 'clock'
  | 'target'
  | 'moon'
  | 'arrowUp'
  | 'sparkles'
  | 'compass'
  | 'fish'
  | 'trophy'
  | 'info'
  | 'keyboard'
  | 'mic'
  | 'micOff'
  | 'download'
  | 'copy'
  | 'check'
  | 'rotateCcw'
  | 'maximize2'
  | 'minimize2'
  | 'square'
  | 'archive'
  | 'trash'
  | 'share2';

const ICON_PATHS: Record<IconName, string> = {
  play: '<polygon points="6 3 20 12 6 21 6 3" fill="currentColor" stroke="none"/>',
  pause: '<rect x="6" y="4" width="4" height="16" rx="1" fill="currentColor" stroke="none"/><rect x="14" y="4" width="4" height="16" rx="1" fill="currentColor" stroke="none"/>',
  gauge: '<path d="m12 14 4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/>',
  scan: '<path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><circle cx="12" cy="12" r="3"/><path d="M12 5v2"/><path d="M12 17v2"/><path d="M5 12h2"/><path d="M17 12h2"/>',
  xray: '<path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><path d="M12 7v10"/><path d="M8 9.5c1.2-.8 2.6-1 4-1s2.8.2 4 1"/><path d="M7.5 12.5c1.4-.7 3-.9 4.5-.9s3.1.2 4.5.9"/><path d="M8.5 15.5c1.1-.6 2.3-.8 3.5-.8s2.4.2 3.5.8"/>',
  settings: '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
  eye: '<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/>',
  eyeOff: '<path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49"/><path d="M14.084 14.158a3 3 0 0 1-4.242-4.242"/><path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143"/><path d="m2 2 20 20"/>',
  volume2: '<path d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z"/><path d="M16 9a5 5 0 0 1 0 6"/><path d="M19.364 18.364a9 9 0 0 0 0-12.728"/>',
  volumeX: '<path d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z"/><line x1="22" x2="16" y1="9" y2="15"/><line x1="16" x2="22" y1="9" y2="15"/>',
  bookOpen: '<path d="M12 7v14"/><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"/>',
  shuffle: '<path d="m18 14 4 4-4 4"/><path d="m18 2 4 4-4 4"/><path d="M2 18h1.973a4 4 0 0 0 3.3-1.7l5.454-8.6a4 4 0 0 1 3.3-1.7H22"/><path d="M2 6h1.972a4 4 0 0 1 3.6 2.2"/><path d="M22 18h-6.041a4 4 0 0 1-3.3-1.8l-.359-.45"/>',
  x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  wind: '<path d="M12.8 19.6A2 2 0 1 0 14 16H2"/><path d="M17.5 8a2.5 2.5 0 1 1 2 4H2"/><path d="M9.8 4.4A2 2 0 1 1 11 8H2"/>',
  heart: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
  lungs: '<path d="M12 4v7"/><path d="M12 11 8.5 13.5"/><path d="M12 11l3.5 2.5"/><path d="M9 9.5C5.5 10.5 3.5 14 3.5 17.5A2.5 2.5 0 0 0 6 20h2.5A1.5 1.5 0 0 0 10 18.5V11"/><path d="M15 9.5c3.5 1 5.5 4.5 5.5 8A2.5 2.5 0 0 1 18 20h-2.5a1.5 1.5 0 0 1-1.5-1.5V11"/>',
  pressure: '<path d="M12 3v12"/><path d="m8 11 4 4 4-4"/><path d="M4 19h16"/>',
  thermometer: '<path d="M14 4v10.54a4 4 0 1 1-4 0V4a2 2 0 0 1 4 0Z"/>',
  sonar: '<path d="M4.9 19.1C1 15.2 1 8.8 4.9 4.9"/><path d="M7.8 16.2c-2.3-2.3-2.3-6.1 0-8.5"/><circle cx="12" cy="12" r="2"/><path d="M16.2 7.8c2.3 2.3 2.3 6.1 0 8.5"/><path d="M19.1 4.9C23 8.8 23 15.1 19.1 19"/>',
  whiskers: '<path d="M2 7c2.5-2 5.5-2 8 0s5.5 2 8 0 4-1 4-1"/><path d="M2 12c2.5-2 5.5-2 8 0s5.5 2 8 0 4-1 4-1"/><path d="M2 17c2.5-2 5.5-2 8 0s5.5 2 8 0 4-1 4-1"/>',
  vision: '<path d="M2.5 12s3.8-6.5 9.5-6.5S21.5 12 21.5 12s-3.8 6.5-9.5 6.5S2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/><path d="M12 3.2v1.6"/><path d="M12 19.2v1.6"/>',
  clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/>',
  moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
  arrowUp: '<path d="m5 12 7-7 7 7"/><path d="M12 19V5"/>',
  sparkles: '<path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/>',
  compass: '<circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>',
  fish: '<path d="M6.5 12c.94-3.46 4.94-6 8.5-6 3.56 0 6.06 2.54 7 6-.94 3.47-3.44 6-7 6s-7.56-2.53-8.5-6Z"/><path d="M18 12v.5"/><path d="M16 17.93a9.77 9.77 0 0 1 0-11.86"/><path d="M7 10.67C7 8 5.58 5.97 2.73 5.5c-1 1.5-1 5 .23 6.5-1.24 1.5-1.24 5-.23 6.5C5.58 18.03 7 16 7 13.33"/>',
  trophy: '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>',
  info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
  keyboard: '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="M6 8h.001"/><path d="M10 8h.001"/><path d="M14 8h.001"/><path d="M18 8h.001"/><path d="M8 12h.001"/><path d="M12 12h.001"/><path d="M16 12h.001"/><path d="M7 16h10"/>',
  mic: '<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/>',
  micOff: '<line x1="2" x2="22" y1="2" y2="22"/><path d="M18.89 13.23A7.12 7.12 0 0 0 19 12v-2"/><path d="M5 10v2a7 7 0 0 0 12 5"/><path d="M15 9.34V5a3 3 0 0 0-5.68-1.33"/><path d="M9 9v3a3 3 0 0 0 5.12 2.12"/><line x1="12" x2="12" y1="19" y2="22"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/>',
  copy: '<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
  share2: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" x2="15.42" y1="13.51" y2="17.49"/><line x1="15.41" x2="8.59" y1="6.51" y2="10.49"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  rotateCcw: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
  maximize2: '<polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" x2="14" y1="3" y2="10"/><line x1="3" x2="10" y1="21" y2="14"/>',
  minimize2: '<polyline points="4 14 10 14 10 20"/><polyline points="20 10 14 10 14 4"/><line x1="14" x2="21" y1="10" y2="3"/><line x1="3" x2="10" y1="21" y2="14"/>',
  square: '<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" stroke="none"/>',
  archive: '<rect width="20" height="5" x="2" y="3" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8"/><path d="M10 12h4"/>',
  trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
};

/** Returns an inline Lucide-style `<svg>` string for a named UI icon. */
export function iconHtml(name: IconName, className = 'icon'): string {
  return `<svg class="${className}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON_PATHS[name]}</svg>`;
}

export type KameLifeStage = 'hatchling' | 'juvenile' | 'adult' | 'elder';

export interface KameIconOptions {
  stage?: KameLifeStage;
  detail?: 'compact' | 'full';
}

/** Computes Kame's life stage (`hatchling` → `elder`) from normalized chapter/phase progress. */
export function getKameLifeStage(chapter?: number, chapterCount?: number): KameLifeStage {
  if (!chapter || !chapterCount || chapterCount <= 1 || chapter <= 1) {
    return chapterCount === 1 ? 'elder' : 'hatchling';
  }
  const progress = Math.max(0, Math.min(1, (chapter - 1) / (chapterCount - 1)));
  if (progress < 0.25) return 'hatchling';
  if (progress < 0.55) return 'juvenile';
  if (progress < 0.85) return 'adult';
  return 'elder';
}

/**
 * Returns the bespoke Kame (sea-sage turtle) guide icon SVG (`120x120` viewBox)
 * in dorsal view across 4 life stages (`hatchling` → `elder`).
 */
export function kameIconSvg(
  className = 'kame-icon-svg',
  options: KameIconOptions = {}
): string {
  const stage = options.stage ?? 'adult';
  const detail = options.detail ?? 'compact';
  const shellColor =
    stage === 'hatchling'
      ? '#263842'
      : stage === 'juvenile'
        ? '#5f7440'
        : stage === 'elder'
          ? '#277c5c'
          : '#2f8f6a';
  const scuteStroke = stage === 'hatchling' ? '#8eaab8' : '#bfe8a8';
  const headR = stage === 'hatchling' ? 21.5 : 19.5;
  const eyeRx = stage === 'hatchling' ? 4.8 : 4.2;
  const eyeRy = stage === 'hatchling' ? 5.6 : 5.2;

  const barnacle1 =
    stage === 'adult' || stage === 'elder'
      ? `<circle cx="74" cy="77" r="4.8" fill="#d8cfc0" stroke="#7d7264" stroke-width="1.2"/>
         <circle cx="74" cy="77" r="1.8" fill="#5e5449"/>`
      : '';
  const elderCompact =
    stage === 'elder'
      ? `<path d="M51 54c4-3 14-3 18 0 2 3-2 7-9 7s-11-4-9-7z" fill="#8cc63f" stroke="#5c8e22" stroke-width="1.2"/>
         <path d="M46 25.5q5.5-2.8 10.5 0M63.5 25.5q5.5-2.8 10.5 0" stroke="#f0f7f4" stroke-width="2.6" fill="none" stroke-linecap="round"/>
         <path d="M43 41.5q2.5 1.8 5 0M72 41.5q2.5 1.8 5 0" stroke="#3c7a56" stroke-width="1.4" fill="none" stroke-linecap="round"/>`
      : '';
  const elderFull =
    stage === 'elder' && detail === 'full'
      ? `<circle cx="47" cy="82" r="4" fill="#d8cfc0" stroke="#7d7264" stroke-width="1.1"/>
         <circle cx="47" cy="82" r="1.4" fill="#5e5449"/>
         <path d="M52 97c-1 6-3 10-2 13M60 99c0 6 1 10 0 14M68 97c1 6 3 10 2 13" stroke="#78b434" stroke-width="2.6" fill="none" stroke-linecap="round"/>`
      : '';

  return `<svg class="${className}" viewBox="0 0 120 120" aria-hidden="true">
    <ellipse cx="28" cy="60" rx="15.5" ry="7.8" transform="rotate(-25 28 60)" fill="#5fbf6a"/>
    <ellipse cx="92" cy="60" rx="15.5" ry="7.8" transform="rotate(25 92 60)" fill="#5fbf6a"/>
    <ellipse cx="36" cy="93" rx="10.5" ry="5.8" transform="rotate(30 36 93)" fill="#5fbf6a"/>
    <ellipse cx="84" cy="93" rx="10.5" ry="5.8" transform="rotate(-30 84 93)" fill="#5fbf6a"/>
    ${elderFull}
    <ellipse cx="60" cy="74" rx="29" ry="25" fill="${shellColor}"/>
    <path d="M60 53l10 8-4 12h-12l-4-12zM44 65l10 8M76 65l-10 8M48 86l6-14M72 86l-6-14M54 73h12" stroke="${scuteStroke}" stroke-width="2" fill="none" stroke-linejoin="round"/>
    ${barnacle1}
    ${elderCompact}
    <circle cx="60" cy="34" r="${headR}" fill="#7fd48a"/>
    <ellipse cx="52" cy="33" rx="${eyeRx}" ry="${eyeRy}" fill="#1b2340"/>
    <ellipse cx="68" cy="33" rx="${eyeRx}" ry="${eyeRy}" fill="#1b2340"/>
    <circle cx="53.6" cy="30.8" r="1.6" fill="#fff"/>
    <circle cx="69.6" cy="30.8" r="1.6" fill="#fff"/>
    <path d="M53.5 42.5q6.5 5 13 0" stroke="#1b5f3a" stroke-width="2.2" fill="none" stroke-linecap="round"/>
    <circle cx="44.5" cy="40" r="2.8" fill="#ffb3b3" opacity=".7"/>
    <circle cx="75.5" cy="40" r="2.8" fill="#ffb3b3" opacity=".7"/>
    <g fill="rgba(255,255,255,.22)" stroke="#b4690e" stroke-width="2.8">
      <circle cx="52" cy="33" r="7.8"/>
      <circle cx="68" cy="33" r="7.8"/>
    </g>
    <path d="M59.6 32.2q0.4-2.2 0.8 0" stroke="#b4690e" stroke-width="2.6" fill="none"/>
    <path d="M44.2 32l-5.2-2.2M75.8 32l5.2-2.2" stroke="#b4690e" stroke-width="2.4" stroke-linecap="round"/>
    <path fill="#0f294a" d="M92 14l2.2 6.2 6.2 2.2-6.2 2.2-2.2 6.2-2.2-6.2-6.2-2.2 6.2-2.2z"/>
  </svg>`;
}

/** Returns Kame's pale ventral (belly) SVG for the chapter-beat flip animation. */
export function kameVentralIconSvg(
  stage: KameLifeStage = 'adult',
  className = 'kame-icon-svg'
): string {
  const headR = stage === 'hatchling' ? 20.5 : 18.5;
  return `<svg class="${className}" viewBox="0 0 120 120" aria-hidden="true">
    <ellipse cx="28" cy="60" rx="15.5" ry="7.8" transform="rotate(-25 28 60)" fill="#77cf81"/>
    <ellipse cx="92" cy="60" rx="15.5" ry="7.8" transform="rotate(25 92 60)" fill="#77cf81"/>
    <ellipse cx="36" cy="93" rx="10.5" ry="5.8" transform="rotate(30 36 93)" fill="#77cf81"/>
    <ellipse cx="84" cy="93" rx="10.5" ry="5.8" transform="rotate(-30 84 93)" fill="#77cf81"/>
    <ellipse cx="60" cy="74" rx="29" ry="25" fill="#2c7a5c"/>
    <ellipse cx="60" cy="74" rx="23.5" ry="20" fill="#e4f3d8" stroke="#b6d6a8" stroke-width="1.8"/>
    <path d="M60 55v38M43 66h34M41 76h38M46 86h28" stroke="#9ec492" stroke-width="1.7" fill="none" stroke-linecap="round"/>
    <circle cx="60" cy="35" r="${headR}" fill="#90de9a"/>
    <path d="M51 39q9 5 18 0" stroke="#2d7249" stroke-width="2" fill="none" stroke-linecap="round"/>
    <circle cx="48" cy="35" r="2.4" fill="#ffb3b3" opacity=".6"/>
    <circle cx="72" cy="35" r="2.4" fill="#ffb3b3" opacity=".6"/>
    <path fill="#0f294a" d="M26 14l2.2 6.2 6.2 2.2-6.2 2.2-2.2 6.2-2.2-6.2-6.2-2.2 6.2-2.2z"/>
  </svg>`;
}

/** Custom sleek museum silhouette SVG for Sperm Whale, Elephant Seal, Weddell Seal, Arctic Narwhal, or Emperor Penguin. */
export function diverSilhouetteSvg(diver: DiverSpecies, className = 'diver-svg'): string {
  if (diver === 'bluefin_tuna') {
    // Sleek Pacific Bluefin Tuna silhouette (fusiform torpedo, lunate tail, 2nd dorsal & anal fins, finlets)
    return `<svg class="${className}" viewBox="0 0 46 22" fill="currentColor" aria-hidden="true">
      <path d="M36.8 8.4c2.9.6 5.2 1.6 6.8 2.6.4.3.3.8-.3 1-1.9.6-4.2 1.1-6.7 1.3-3.5 1.8-8.2 2.9-13.4 2.9-1.1 1.6-2.4 2.8-3.6 3.2-.5.2-.8-.3-.5-.8.6-.9 1.1-1.8 1.3-2.5-4.3-.4-8.2-1.8-11.2-3.4-2.5 1.4-5.2 3.3-7.6 3.8-.6.1-.9-.5-.4-1.1 1.3-1.4 2.8-2.9 4.1-4.1-1.3-1.2-2.8-2.7-4-4.1-.5-.6-.2-1.2.4-1.1 2.4.5 5.1 2.4 7.6 3.8 3-1.6 6.9-3 11.2-3.4-.2-.7-.7-1.6-1.3-2.5-.3-.5 0-1 .5-.8 1.2.4 2.5 1.6 3.6 3.2 5.2 0 9.9 1 13.3 2z"/>
    </svg>`;
  }
  if (diver === 'beaked_whale') {
    // Sleek Cuvier's Beaked Whale silhouette (goose-beaked rostrum, far-back falcate dorsal fin, tucked flipper)
    return `<svg class="${className}" viewBox="0 0 46 22" fill="currentColor" aria-hidden="true">
      <path d="M36.5 9.2c2.8.5 5.4 1.3 7.2 2.2.5.3.4.9-.2 1.1-2.1.6-4.7.9-7.1 1-3.8 1.5-8.6 2.2-14.2 2.1-5.1-.1-10.1-1.3-13.8-2.9-2.6.8-5.1 2-7.3 2.1-.6 0-.9-.5-.4-1 1-.9 2.1-1.8 3.2-2.4-1.1-.6-2.2-1.4-3.1-2.2-.4-.4-.1-1 .5-1 2.1.1 4.6 1.1 7.1 2 3.3-1.5 7.4-2.6 11.7-2.9-.3-.9-.9-1.7-1.7-2.3-.4-.3-.1-.8.4-.7 1.7.3 3.2 1.4 3.9 2.9 4.5.1 9 .9 12.8 2.1z"/>
      <path d="M27.2 14.3c-1.4 1.4-3.1 2.5-4.7 2.8-.4.1-.7-.3-.4-.7.8-1 1.5-1.9 1.8-2.6z" opacity="0.82"/>
    </svg>`;
  }
  if (diver === 'leatherback') {
    // Sleek Leatherback Sea Turtle silhouette (teardrop 7-ridge carapace, sweeping wing-like front flippers, small hind flippers)
    return `<svg class="${className}" viewBox="0 0 46 22" fill="currentColor" aria-hidden="true">
      <path d="M35.2 9.4c2.1-.6 4.4-.5 5.9.6 1.3 1 1.3 2.5-.1 3.3-1.4.8-3.6.7-5.6.1-1.9 1.3-5.2 2.2-9.6 2.3-4.9.1-9.8-.9-13.8-2.6-2.8.8-5.7 1.7-8.1 1.6-.7 0-1-.6-.4-1.1 1.2-1 2.5-1.9 3.8-2.4-1.3-.7-2.6-1.5-3.6-2.4-.5-.5-.2-1.1.5-1.1 2.3.1 5.2.9 7.9 1.7 4-1.7 8.9-2.8 13.8-2.7 4.4.1 7.6 1.2 9.3 2.7z"/>
      <path d="M27.6 13.7c-2.2 3.3-5.4 6.2-8.2 6.8-.7.2-1.2-.5-.7-1.1 1.6-2.1 2.8-4.2 3.3-6z" opacity="0.88"/>
      <path d="M24.2 7.8c-1.8-2.6-4.4-4.9-6.8-5.4-.6-.1-1 .4-.6 1 1.3 1.7 2.4 3.4 2.8 4.8z" opacity="0.72"/>
    </svg>`;
  }
  if (diver === 'penguin') {
    // Sleek Emperor Penguin underwater-flight torpedo silhouette (tapered beak, hydrofoil wing, trailing feet)
    return `<svg class="${className}" viewBox="0 0 44 22" fill="currentColor" aria-hidden="true">
      <path d="M35.4 8.2L42.8 10.6l-7.2 2c-1.5 1.8-4.7 3.1-9.6 3.5-5.6.5-11.5-.3-16.2-1.9-2.7.9-5.5 1.8-7.7 1.8-.6 0-.9-.5-.4-1 1-.9 2-1.8 2.9-2.4-1.1-.6-2.1-1.3-2.9-2-.5-.5-.2-1.1.5-1 2.2.1 5 .9 7.6 1.8 4.9-2.1 11.2-3.5 17.5-3.4 4.2.1 6.8.6 8.1 0.2z"/>
      <path d="M23.5 14.1c-1.5 2.4-3.7 4.4-5.7 5-.5.1-.9-.4-.5-.9 1.1-1.5 1.9-3 2.1-4.3z" opacity="0.86"/>
      <path d="M21 8.5c-1.2-1.8-3-3.4-4.7-3.9-.4-.1-.8.3-.4.8.9 1.1 1.6 2.3 1.9 3.4z" opacity="0.7"/>
    </svg>`;
  }
  if (diver === 'narwhal') {
    // Iconic Arctic Narwhal silhouette (rounded melon forehead, no dorsal fin, sweeping flukes, 3m forward tusk!)
    return `<svg class="${className}" viewBox="0 0 50 22" fill="currentColor" aria-hidden="true">
      <path d="M34.5 9.8L49 8.7l-14.2 2.4c-.9 2-2.9 3.3-5.8 3.9-3.6.7-7.8.7-11.5-.6-2.4-.8-4.5-1.9-6.6-1.4-2.1 1.4-4.7 3.2-7 3.8-.7.2-1.2-.5-.8-1.1 1.1-1.7 2.4-3.3 3.4-4.4-1.1-1-2.5-2.4-3.5-4.1-.4-.6.2-1.3.9-1.1 2.2.7 4.7 2.2 6.8 3.5 2.5-1.6 6-3 10.4-3.2 4.4-.2 7.8.8 10.1 1.9 1.6.8 2.8 1 3.3 1.5z"/>
      <path d="M26 14.3c-.4 1.4-1.4 2.6-2.6 3.1-.5.2-.9-.3-.7-.8.4-1 .7-1.9.7-2.6z" opacity="0.8"/>
    </svg>`;
  }
  if (diver === 'weddell') {
    // Sleek cat-headed Weddell Seal silhouette (smaller rounded head, slender fusiform torso, swept flippers)
    return `<svg class="${className}" viewBox="0 0 40 22" fill="currentColor" aria-hidden="true">
      <path d="M34.8 8.4c1.3.1 2.4.9 2.5 2.1.1 1.2-.8 2.1-2.2 2.4-1.4.3-2.6.5-4.3 1.2-2.7 1.1-6.2 1.9-10.2 1.8-3.6-.1-7-.9-9.8-2.1-1.8.8-4.2 2-6.5 2.3-.7.1-1.2-.5-.8-1.1 1-1.4 2.1-2.5 3-3.2-1.1-.7-2.4-1.7-3.4-2.9-.4-.6.1-1.2.8-1.1 2.2.4 4.6 1.3 6.5 2 2.9-1.5 6.6-2.5 11.1-2.4 4.3.1 7.6 1.1 9.9 1.6 1.1-.5 2.2-.7 3.4-.6z"/>
      <path d="M25.6 14.3c-.6 1.5-2 2.8-3.5 3.2-.5.1-.9-.4-.6-.8.6-1 1-2 1-2.8z" opacity="0.82"/>
    </svg>`;
  }
  if (diver === 'seal') {
    // Bull Southern Elephant Seal silhouette (bulbous proboscis, torpedo torso, twin rear flippers)
    return `<svg class="${className}" viewBox="0 0 40 22" fill="currentColor" aria-hidden="true">
      <path d="M35.5 9.2c1.4.4 2.4 1.5 2.3 2.8-.1 1.4-1.3 2.4-2.8 2.5-1.1.1-2.2-.2-3.4.3-2.5 1.1-5.8 2.2-10.2 2.2-3.9 0-7.5-.9-10.5-2.1-1.9.7-4.5 2-6.9 2.3-.7.1-1.2-.5-.8-1.1 1-1.5 2.2-2.7 3.1-3.4-1.2-.7-2.6-1.8-3.6-3.1-.4-.6.1-1.2.8-1.1 2.4.4 5 1.4 6.9 2.1 2.9-1.6 6.8-2.9 11.4-2.9 4.7 0 8.2 1.1 10.6 1.7.9-.4 2.1-.6 3.1-.2z"/>
      <path d="M25.5 14.8c-.5 1.6-1.8 3.2-3.3 3.7-.5.2-.9-.3-.7-.8.5-1.2.8-2.3.8-3.2z" opacity="0.82"/>
    </svg>`;
  }
  // Bull Sperm Whale silhouette (distinctive boxy spermaceti head, narrow lower jaw, dorsal hump, sweeping flukes)
  return `<svg class="${className}" viewBox="0 0 44 22" fill="currentColor" aria-hidden="true">
    <path d="M37.5 4.8c2.2.2 3.8 1.5 4 3.8.2 2.2-.3 4.5-1.6 5.4-1.2.8-3.4.8-5.5.8-1.6 0-3.1-.2-4.6.4-2.8 1.1-6.5 1.8-10.6 1.5-3.2-.2-6.1-1.1-8.7-2.2-2.2 1.5-4.8 3.4-7.1 4.1-.7.2-1.3-.4-.9-1.1 1.2-2 2.6-3.9 3.6-5.2-1.2-1.1-2.8-2.8-3.9-4.7-.4-.7.2-1.3.9-1.1 2.4.7 5.1 2.5 7.3 3.9 2.9-1.6 6.3-2.9 10.3-3.5 1.3-.2 2.4-.9 3.6-.8 1.4.1 2.2.7 3.7.4 3.3-.6 6.8-1.9 9.5-1.7z"/>
    <path d="M27.8 14.3c-.4 1.5-1.5 2.9-2.8 3.5-.5.2-.9-.3-.7-.8.4-1.1.7-2.1.7-2.9z" opacity="0.8"/>
  </svg>`;
}
