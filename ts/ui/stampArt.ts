import type { ExperienceId, PassportMedal } from '../passportStore.js';

export type StampVisualTier = 'mockup' | 'watched' | 'bronze' | 'silver' | 'gold';

export interface StampRenderInput {
  id: ExperienceId;
  name: string;
  maxDepthLabel: string;
  tier: StampVisualTier;
  score: number | null;
  total?: number;
  instanceKey?: string;
}

interface TierPalette {
  outerRing: string;
  innerRing: string;
  bgInner: string;
  bgOuter: string;
  textColor: string;
  pillBg: string;
  pillText: string;
  accent: string;
  dashed: boolean;
}

const TIER_PALETTES: Record<StampVisualTier, TierPalette> = {
  mockup: {
    outerRing: '#7ea2b8',
    innerRing: '#a8c3d4',
    bgInner: '#f4f8fb',
    bgOuter: '#e8f1f7',
    textColor: '#3e5e74',
    pillBg: '#64859b',
    pillText: '#ffffff',
    accent: '#94b3c7',
    dashed: true,
  },
  watched: {
    outerRing: '#0f5c73',
    innerRing: '#22879e',
    bgInner: '#eff9fc',
    bgOuter: '#d9eff6',
    textColor: '#0e4759',
    pillBg: '#12647c',
    pillText: '#ffffff',
    accent: '#38bdf8',
    dashed: false,
  },
  bronze: {
    outerRing: '#9a4e1c',
    innerRing: '#cc7a3d',
    bgInner: '#fdf5ee',
    bgOuter: '#f7e4d2',
    textColor: '#723710',
    pillBg: '#b25e25',
    pillText: '#ffffff',
    accent: '#e09153',
    dashed: false,
  },
  silver: {
    outerRing: '#4e6378',
    innerRing: '#8aa0b8',
    bgInner: '#f6f9fc',
    bgOuter: '#e2ebf3',
    textColor: '#334659',
    pillBg: '#5e768e',
    pillText: '#ffffff',
    accent: '#cbd5e1',
    dashed: false,
  },
  gold: {
    outerRing: '#a96b08',
    innerRing: '#e4a922',
    bgInner: '#fffbeb',
    bgOuter: '#fef0b8',
    textColor: '#754604',
    pillBg: '#c9850b',
    pillText: '#ffffff',
    accent: '#fbbf24',
    dashed: false,
  },
};

export const PREGENERATED_STAMP_IDS: ReadonlySet<ExperienceId> = new Set<ExperienceId>([
  'penguin',
  'whale',
  'seal',
  'weddell',
  'narwhal',
  'leatherback',
  'beaked_whale',
  'bluefin_tuna',
  'brinicle',
  'hydrothermal',
  'whalefall',
  'dvm',
  'brine_pool',
  'bubble_net',
  'orca_wave_wash',
  'blue_whale_gulp',
  'gannet_plunge_dive',
  'dolphin_mud_ring',
  'thresher_whip',
  'swordfish_bullet_time',
  'hammerhead_breath_hold',
  'sailfish_invisible_sword',
  'iguana_cold_dive',
  'cuttlefish_hypnosis',
  'mantis_shrimp_strike',
  'manta_ricochet',
  'electric_ray_battery',
  'barreleye_thief',
  'octopus_long_watch',
  'humboldt_squid_double_life',
  'larvacean_mucus_palace',
  'coral_spawning',
]);

export function medalToStampTier(medal: PassportMedal): StampVisualTier {
  if (medal === 'gold') return 'gold';
  if (medal === 'silver') return 'silver';
  if (medal === 'bronze') return 'bronze';
  return 'watched';
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function compactDepthLabel(raw: string): string {
  return raw.replace(/\s*Max Dive/i, '').replace(/\s+/g, ' ').trim();
}

/**
 * Full-color cute flat-vector creature artwork centered inside a 100×100 coordinate box
 * (center 50,50), matching the Emperor Penguin & Sperm Whale progression mockups.
 */
function creatureVectorArt(id: ExperienceId): string {
  switch (id) {
    case 'penguin':
      return `
        <g transform="translate(50,52)">
          <ellipse cx="0" cy="18" rx="15" ry="4" fill="#0f3d52" opacity="0.14"/>
          <path d="M-12 16 C-15 6 -14 -12 -6 -19 C-3 -22 3 -22 6 -19 C14 -12 15 6 12 16 Z" fill="#1e293b"/>
          <path d="M-8 15 C-10 4 -9 -8 0 -10 C9 -8 10 4 8 15 Z" fill="#f8fafc"/>
          <path d="M-14 0 C-20 4 -20 11 -13 13 C-11 9 -11 4 -12 0 Z" fill="#334155"/>
          <path d="M14 0 C20 4 20 11 13 13 C11 9 11 4 12 0 Z" fill="#334155"/>
          <path d="M-7 -12 C-4 -10 -2 -7 -4 -5 C-7 -5 -9 -8 -7 -12 Z" fill="#f59e0b"/>
          <path d="M7 -12 C4 -10 2 -7 4 -5 C7 -5 9 -8 7 -12 Z" fill="#f59e0b"/>
          <path d="M-2 -14 L2 -14 L0 -9 Z" fill="#fb923c"/>
          <circle cx="-4" cy="-14" r="1.6" fill="#0f172a"/>
          <circle cx="4" cy="-14" r="1.6" fill="#0f172a"/>
          <circle cx="-3.5" cy="-14.5" r="0.6" fill="#ffffff"/>
          <circle cx="4.5" cy="-14.5" r="0.6" fill="#ffffff"/>
          <ellipse cx="-5" cy="16" rx="4" ry="2" fill="#f97316"/>
          <ellipse cx="5" cy="16" rx="4" ry="2" fill="#f97316"/>
        </g>`;
    case 'whale':
      return `
        <g transform="translate(50,52)">
          <ellipse cx="0" cy="16" rx="22" ry="3.5" fill="#0f3d52" opacity="0.14"/>
          <path d="M-22 -4 C-22 -14 -8 -15 6 -12 C14 -10 19 -5 22 0 C26 -6 30 -8 30 -3 C28 1 25 2 22 2 C25 4 28 7 26 10 C22 10 19 6 17 4 C10 8 -4 10 -15 8 C-21 6 -22 2 -22 -4 Z" fill="#3b6e8c"/>
          <path d="M-20 2 C-12 6 2 7 12 3 C4 8 -10 9 -18 5 Z" fill="#cbd5e1" opacity="0.75"/>
          <path d="M-19 -6 C-12 -11 2 -11 10 -9" stroke="#6ea5c4" stroke-width="2" fill="none" stroke-linecap="round"/>
          <circle cx="-13" cy="-2" r="1.8" fill="#0f172a"/>
          <circle cx="-12.4" cy="-2.6" r="0.65" fill="#ffffff"/>
          <path d="M-6 5 C-4 11 1 11 3 6 Z" fill="#2c5670"/>
          <circle cx="-21" cy="-14" r="1.8" fill="#7dd3fc" opacity="0.8"/>
          <circle cx="-17" cy="-18" r="1.3" fill="#bae6fd" opacity="0.8"/>
        </g>`;
    case 'seal':
    case 'weddell':
      return `
        <g transform="translate(50,52)">
          <ellipse cx="0" cy="16" rx="19" ry="3.5" fill="#0f3d52" opacity="0.14"/>
          <path d="M-18 6 C-20 -6 -10 -14 2 -12 C12 -10 18 -2 22 6 C25 4 28 6 26 10 C22 12 16 11 11 11 L-12 12 C-16 12 -18 9 -18 6 Z" fill="#64748b"/>
          <path d="M-13 5 C-11 -2 -4 -6 6 -4 C12 -2 15 4 14 10 L-10 10 Z" fill="#cbd5e1"/>
          <circle cx="-10" cy="-3" r="1.8" fill="#0f172a"/>
          <circle cx="-9.5" cy="-3.5" r="0.6" fill="#ffffff"/>
          <circle cx="-15" cy="0" r="1.5" fill="#334155"/>
          <path d="M-17 2 L-22 1 M-17 4 L-22 5" stroke="#475569" stroke-width="1" stroke-linecap="round"/>
          <circle cx="2" cy="0" r="1.6" fill="#475569" opacity="0.5"/>
          <circle cx="8" cy="3" r="1.8" fill="#475569" opacity="0.5"/>
        </g>`;
    case 'narwhal':
      return `
        <g transform="translate(50,52)">
          <path d="M-10 -2 L-29 -8 L-10 2 Z" fill="#fde68a" stroke="#d97706" stroke-width="0.7"/>
          <path d="M-12 -5 C-8 -13 6 -13 15 -6 C21 -1 24 3 28 0 C29 4 26 7 22 7 C25 9 26 13 22 14 C18 12 16 8 13 7 C4 11 -8 10 -12 3 Z" fill="#5b7fa6"/>
          <path d="M-9 3 C-3 7 8 7 14 3 C7 8 -3 8 -9 5 Z" fill="#e2e8f0"/>
          <circle cx="-6" cy="-1" r="1.6" fill="#0f172a"/>
          <circle cx="-5.5" cy="-1.5" r="0.55" fill="#ffffff"/>
          <circle cx="3" cy="-5" r="1.5" fill="#93c5fd" opacity="0.7"/>
          <circle cx="9" cy="-2" r="1.8" fill="#93c5fd" opacity="0.7"/>
        </g>`;
    case 'leatherback':
      return `
        <g transform="translate(50,52)">
          <path d="M-4 -14 C6 -14 15 -7 15 3 C15 11 7 16 -4 16 C-13 16 -18 10 -18 2 C-18 -7 -12 -14 -4 -14 Z" fill="#1e3a5f"/>
          <path d="M-12 -2 C-20 -10 -26 -8 -23 0 C-20 4 -15 5 -12 2 Z" fill="#334155"/>
          <path d="M8 -2 C18 -10 24 -7 21 1 C18 5 12 5 9 2 Z" fill="#334155"/>
          <circle cx="-3" cy="-15" r="5" fill="#475569"/>
          <circle cx="-5" cy="-16" r="1.2" fill="#0f172a"/>
          <circle cx="-1" cy="-16" r="1.2" fill="#0f172a"/>
          <path d="M-4 -11 L-4 13 M-10 -9 L-10 11 M2 -9 L2 11" stroke="#60a5fa" stroke-width="1.2" stroke-dasharray="2 2"/>
        </g>`;
    case 'beaked_whale':
      return `
        <g transform="translate(50,52)">
          <path d="M-23 1 L-15 -2 C-12 -10 4 -12 16 -6 C21 -2 24 0 28 -4 C29 0 26 3 22 3 C25 6 27 9 23 11 C19 9 17 6 14 5 C4 10 -10 9 -16 4 L-23 3 Z" fill="#475569"/>
          <path d="M-14 3 C-6 7 6 7 13 3" fill="#cbd5e1" opacity="0.7"/>
          <circle cx="-11" cy="0" r="1.5" fill="#0f172a"/>
          <path d="M-3 -3 L4 -7 M1 0 L8 -4" stroke="#94a3b8" stroke-width="1" stroke-linecap="round"/>
        </g>`;
    case 'bluefin_tuna':
    case 'sailfish_invisible_sword':
    case 'swordfish_bullet_time':
      return `
        <g transform="translate(50,52)">
          ${id !== 'bluefin_tuna' ? '<path d="M-14 -1 L-29 -3 L-14 2 Z" fill="#1e3a8a"/>' : ''}
          ${id === 'sailfish_invisible_sword' ? '<path d="M-8 -6 C-4 -19 8 -19 13 -6 Z" fill="#38bdf8"/>' : ''}
          <path d="M-16 0 C-10 -10 6 -10 16 -2 L25 -8 L21 0 L25 8 L16 2 C6 10 -10 10 -16 0 Z" fill="#1d4ed8"/>
          <path d="M-13 1 C-6 6 6 6 14 1 C6 8 -6 8 -13 1 Z" fill="#e0f2fe"/>
          <path d="M-4 -8 L1 -14 L4 -7 Z" fill="#fbbf24"/>
          <circle cx="-9" cy="-1.5" r="1.6" fill="#0f172a"/>
          <circle cx="-8.5" cy="-2" r="0.5" fill="#ffffff"/>
        </g>`;
    case 'orca_wave_wash':
      return `
        <g transform="translate(50,52)">
          <path d="M-20 2 C-18 -8 -6 -13 4 -9 L7 -18 L11 -7 C17 -4 21 0 26 -5 C27 -1 24 2 20 3 C23 6 25 9 21 11 C17 9 15 6 12 5 C2 10 -14 10 -20 2 Z" fill="#0f172a"/>
          <ellipse cx="-11" cy="-2" rx="4" ry="2.2" fill="#f8fafc" transform="rotate(-12 -11 -2)"/>
          <path d="M-12 5 C-4 8 6 8 13 4 C6 9 -5 9 -12 5 Z" fill="#f8fafc"/>
          <circle cx="-14" cy="-1" r="1.3" fill="#0f172a"/>
        </g>`;
    case 'blue_whale_gulp':
      return `
        <g transform="translate(50,52)">
          <path d="M-24 0 C-20 -11 -2 -14 14 -7 C20 -4 24 -1 28 -6 C29 -2 26 2 22 3 C25 6 27 9 23 11 C18 9 15 6 12 5 C0 11 -18 11 -24 0 Z" fill="#2563eb"/>
          <path d="M-22 2 C-14 9 0 9 10 5" stroke="#93c5fd" stroke-width="1.5" fill="none"/>
          <path d="M-20 4 C-12 10 0 10 8 6" stroke="#bae6fd" stroke-width="1.2" fill="none"/>
          <circle cx="-15" cy="-2" r="1.5" fill="#0f172a"/>
        </g>`;
    case 'manta_ricochet':
      return `
        <g transform="translate(50,52)">
          <path d="M0 -13 C7 -8 20 -4 24 2 C15 6 7 8 2 12 L0 21 L-2 12 C-7 8 -15 6 -24 2 C-20 -4 -7 -8 0 -13 Z" fill="#1e293b"/>
          <path d="M-10 -2 C-5 -6 5 -6 10 -2 C6 4 -6 4 -10 -2 Z" fill="#e2e8f0"/>
          <circle cx="-7" cy="-5" r="1.4" fill="#0f172a"/>
          <circle cx="7" cy="-5" r="1.4" fill="#0f172a"/>
        </g>`;
    case 'octopus_long_watch':
    case 'cuttlefish_hypnosis':
    case 'humboldt_squid_double_life':
      return `
        <g transform="translate(50,50)">
          <ellipse cx="0" cy="-6" rx="12" ry="11" fill="${id === 'octopus_long_watch' ? '#e11d48' : id === 'cuttlefish_hypnosis' ? '#7c3aed' : '#dc2626'}"/>
          <path d="M-10 3 C-16 10 -15 17 -10 16 C-6 14 -6 8 -5 4 M-4 5 C-6 12 -4 19 0 18 C3 16 2 10 1 5 M4 5 C6 12 4 19 9 17 C12 14 10 8 7 4 M9 3 C15 9 17 15 13 16" stroke="${id === 'octopus_long_watch' ? '#be123c' : id === 'cuttlefish_hypnosis' ? '#6d28d9' : '#b91c1c'}" stroke-width="3" fill="none" stroke-linecap="round"/>
          <circle cx="-4" cy="-5" r="2.2" fill="#fef08a"/>
          <circle cx="4" cy="-5" r="2.2" fill="#fef08a"/>
          <circle cx="-4" cy="-5" r="1" fill="#0f172a"/>
          <circle cx="4" cy="-5" r="1" fill="#0f172a"/>
        </g>`;
    case 'mantis_shrimp_strike':
      return `
        <g transform="translate(50,52)">
          <path d="M-16 4 C-14 -7 -2 -10 10 -6 L20 2 L14 8 L-10 8 Z" fill="#10b981"/>
          <path d="M-12 2 C-16 -2 -18 4 -12 8" stroke="#f97316" stroke-width="3.5" fill="none" stroke-linecap="round"/>
          <circle cx="-11" cy="-9" r="3" fill="#ec4899"/>
          <circle cx="-5" cy="-10" r="3" fill="#06b6d4"/>
          <circle cx="-11" cy="-9" r="1" fill="#0f172a"/>
          <circle cx="-5" cy="-10" r="1" fill="#0f172a"/>
        </g>`;
    case 'hammerhead_breath_hold':
    case 'thresher_whip':
      return `
        <g transform="translate(50,52)">
          <path d="M-19 0 C-12 -9 4 -9 14 -2 L25 -10 L20 0 L24 8 L14 2 C4 9 -12 9 -19 0 Z" fill="#475569"/>
          <path d="M-3 -7 L2 -16 L6 -6 Z" fill="#334155"/>
          ${id === 'hammerhead_breath_hold' ? '<rect x="-22" y="-7" width="6" height="14" rx="3" fill="#334155"/>' : ''}
          <circle cx="-17" cy="-3" r="1.4" fill="#0f172a"/>
          <path d="M-11 4 C-4 7 6 7 12 3" fill="#e2e8f0" opacity="0.8"/>
        </g>`;
    case 'electric_ray_battery':
      return `
        <g transform="translate(50,52)">
          <circle cx="0" cy="-2" r="15" fill="#0284c7"/>
          <path d="M-4 11 L0 21 L4 11 Z" fill="#0369a1"/>
          <path d="M-7 -4 L-2 -4 L-5 2 L0 2" stroke="#fde047" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="M4 -4 L9 -4 L6 2 L11 2" stroke="#fde047" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
        </g>`;
    case 'coral_spawning':
      return `
        <g transform="translate(50,54)">
          <path d="M-10 12 L-10 -2 M-10 4 L-17 -3 M-10 0 L-4 -6 M4 12 L4 -4 M4 3 L12 -5 M4 6 L-1 1" stroke="#fb7185" stroke-width="4" stroke-linecap="round" fill="none"/>
          <circle cx="-12" cy="-11" r="2.2" fill="#fda4af"/>
          <circle cx="-3" cy="-14" r="2" fill="#fde047"/>
          <circle cx="6" cy="-12" r="2.4" fill="#fda4af"/>
          <circle cx="13" cy="-9" r="1.8" fill="#bae6fd"/>
        </g>`;
    case 'brinicle':
      return `
        <g transform="translate(50,50)">
          <path d="M-18 -14 L18 -14 L15 -9 L-15 -9 Z" fill="#bae6fd"/>
          <path d="M-5 -9 L5 -9 L2 14 L0 19 L-2 14 Z" fill="#38bdf8"/>
          <path d="M-2 -9 L2 -9 L1 12 L-1 12 Z" fill="#e0f2fe"/>
          <circle cx="-9" cy="4" r="2" fill="#7dd3fc"/>
          <circle cx="10" cy="8" r="1.6" fill="#7dd3fc"/>
        </g>`;
    case 'hydrothermal':
    case 'brine_pool':
      return `
        <g transform="translate(50,54)">
          <path d="M-16 12 L-10 -6 L-3 -6 L0 12 Z" fill="#334155"/>
          <path d="M1 12 L5 -10 L12 -10 L16 12 Z" fill="#1e293b"/>
          <circle cx="-6" cy="-12" r="4" fill="#fb923c" opacity="0.85"/>
          <circle cx="8" cy="-16" r="4.5" fill="#f97316" opacity="0.85"/>
          <circle cx="1" cy="-19" r="3" fill="#fde047" opacity="0.8"/>
        </g>`;
    default:
      // Remaining episodes (whalefall, dvm, bubble_net, barreleye_thief, iguana_cold_dive,
      // gannet_plunge_dive, larvacean_mucus_palace, dolphin_mud_ring) get bright tailored ocean creature art
      return `
        <g transform="translate(50,52)">
          <ellipse cx="0" cy="15" rx="18" ry="3" fill="#0f3d52" opacity="0.14"/>
          <path d="M-18 0 C-14 -11 2 -13 14 -5 C19 -1 23 1 26 -4 C27 0 24 3 20 4 C23 7 24 10 20 11 C16 9 14 6 11 5 C1 10 -14 9 -18 0 Z" fill="#0ea5e9"/>
          <path d="M-14 2 C-6 7 6 7 12 3" fill="#e0f2fe" opacity="0.8"/>
          <circle cx="-10" cy="-2" r="1.7" fill="#0f172a"/>
          <circle cx="-9.4" cy="-2.5" r="0.6" fill="#ffffff"/>
          <circle cx="18" cy="-12" r="2" fill="#7dd3fc"/>
          <circle cx="22" cy="-16" r="1.4" fill="#bae6fd"/>
        </g>`;
  }
}

export function renderStampSvg(input: StampRenderInput): string {
  if (PREGENERATED_STAMP_IDS.has(input.id)) {
    const fileTier = input.tier === 'mockup' ? 'watched' : input.tier;
    const altLabel =
      input.tier === 'mockup'
        ? `${input.name} sample stamp`
        : `${input.name} (${fileTier === 'watched' ? 'logged' : fileTier} stamp)`;
    return `<img class="passport-stamp-img tier-${input.tier}" src="/icons/stamps/${input.id}-${fileTier}.png?v=2" alt="${escapeXml(altLabel)}" decoding="async" />`;
  }

  const palette = TIER_PALETTES[input.tier];
  const uid = `st-${input.id}-${input.instanceKey ?? '0'}`.replace(/[^a-zA-Z0-9_-]/g, '');
  const topArcId = `${uid}-top`;
  const bottomArcId = `${uid}-bot`;
  const shortName = escapeXml(input.name.toUpperCase());

  let bottomLabel = `LOGGED • ${compactDepthLabel(input.maxDepthLabel).toUpperCase()}`;
  let pillLabel = 'LOGGED';
  if (input.tier === 'mockup') {
    bottomLabel = 'SAMPLE STAMP';
    pillLabel = 'SAMPLE';
  } else if (input.tier === 'bronze') {
    bottomLabel = 'BRONZE';
    pillLabel = 'BRONZE';
  } else if (input.tier === 'silver') {
    bottomLabel = 'SILVER';
    pillLabel = 'SILVER';
  } else if (input.tier === 'gold') {
    bottomLabel = 'GOLD';
    pillLabel = 'GOLD';
  }

  const starAccents =
    input.tier === 'bronze' || input.tier === 'silver' || input.tier === 'gold'
      ? `
        <text x="12" y="54" font-size="9" text-anchor="middle" fill="${palette.accent}">★</text>
        <text x="88" y="54" font-size="9" text-anchor="middle" fill="${palette.accent}">★</text>`
      : '';

  const goldSparkles =
    input.tier === 'gold'
      ? `
        <circle cx="23" cy="24" r="1.5" fill="#fbbf24"/>
        <circle cx="77" cy="24" r="1.5" fill="#fbbf24"/>
        <circle cx="50" cy="12" r="1.6" fill="#f59e0b"/>`
      : '';

  const dashAttr = palette.dashed ? 'stroke-dasharray="4 3"' : '';

  return `
    <svg class="passport-stamp-svg tier-${input.tier}" viewBox="0 0 100 108" aria-hidden="true">
      <defs>
        <path id="${topArcId}" d="M 16 50 A 34 34 0 0 1 84 50" />
        <path id="${bottomArcId}" d="M 16 54 A 34 34 0 0 0 84 54" />
      </defs>
      <circle cx="50" cy="50" r="45" fill="${palette.bgOuter}" stroke="${palette.outerRing}" stroke-width="2.6" ${dashAttr}/>
      <circle cx="50" cy="50" r="39" fill="${palette.bgInner}" stroke="${palette.innerRing}" stroke-width="1.3" ${dashAttr}/>
      ${goldSparkles}
      ${starAccents}
      ${creatureVectorArt(input.id)}
      <text font-size="6.4" font-weight="800" letter-spacing="0.8" fill="${palette.textColor}">
        <textPath href="#${topArcId}" startOffset="50%" text-anchor="middle">${shortName}</textPath>
      </text>
      <text font-size="5.6" font-weight="700" letter-spacing="0.6" fill="${palette.textColor}" opacity="0.85">
        <textPath href="#${bottomArcId}" startOffset="50%" text-anchor="middle">${escapeXml(bottomLabel)}</textPath>
      </text>
      <rect x="20" y="90" width="60" height="14" rx="7" fill="${palette.pillBg}" />
      <text x="50" y="99.5" font-size="6.8" font-weight="800" letter-spacing="0.7" text-anchor="middle" fill="${palette.pillText}">${escapeXml(pillLabel)}</text>
    </svg>
  `.trim();
}
