/**
 * UNESCO/Millero seawater freezing-point depression (°C) as a function of salinity (PSU).
 * At normal polar seawater (~34 PSU), Tf ≈ -1.87°C. In expelled winter sea-ice brine (~115 PSU), Tf < -6°C!
 */
export function computeFreezingPointDepressionC(salinityPsu: number): number {
  const s = Math.max(0, salinityPsu);
  return Number((-0.0575 * s + 1.710523e-3 * Math.pow(s, 1.5) - 2.154996e-4 * s * s).toFixed(2));
}

/**
 * Positive density surplus (kg/m³) of concentrated cold brine relative to 34 PSU ambient polar seawater,
 * driving downward convective plume acceleration.
 */
export function computeBrineDensityExcess(salinityPsu: number, tempC: number): number {
  const dS = Math.max(0, salinityPsu - 34);
  const dT = Math.max(0, -1.9 - tempC);
  return Number((0.78 * dS + 0.04 * dT).toFixed(2));
}

/**
 * High-pressure water boiling curve up to water's critical pressure (~218 atm, 374°C).
 * Above ~218 atm (such as 241 atm at 2,400 m), water enters the supercritical regime and never boils into steam!
 */
export function computeWaterBoilingPoint(pressureAtm: number): {
  boilingPointC: number;
  isSupercritical: boolean;
} {
  const p = Math.max(1, pressureAtm);
  if (p >= 218) {
    return { boilingPointC: 374, isSupercritical: true };
  }
  if (p <= 1) {
    return { boilingPointC: 100, isSupercritical: false };
  }
  const frac = Math.log(p) / Math.log(218);
  const boilingPointC = Math.round(100 + 274 * Math.pow(frac, 1.25));
  return { boilingPointC, isSupercritical: false };
}

/**
 * Models turbulent hydrothermal plume temperature (°C) and upward buoyancy speed (px/s)
 * from the 380°C chimney orifice out to the ~20°C Yeti Crab Goldilocks zone and +1.1°C abyss.
 */
export function computeVentThermalProfile(
  distFromOrificePx: number,
  heightAboveOrificePx: number
): { tempC: number; buoyancyVelPx: number } {
  const d = Math.max(0, distFromOrificePx);
  const h = Math.max(0, heightAboveOrificePx);
  const ambientC = 1.1;

  if (d <= 12 && h <= 22) {
    return { tempC: 380, buoyancyVelPx: 88 };
  }

  // Mixing cone cools exponentially upward & laterally via cold abyssal seawater entrainment
  const radSpread = 16 + h * 0.42;
  const latFactor = Math.exp(-(d * d) / (2 * radSpread * radSpread));
  const axialCool = Math.exp(-h / 46);
  const flankWarmth = Math.exp(-(Math.max(0, d - 18) * Math.max(0, d - 18)) / (2 * 44 * 44)) * (h < 80 ? 1 : 0.3);

  const orificeContribution = 378.9 * axialCool * latFactor;
  const mixingZoneWarmth = 24 * flankWarmth;
  const tempC = Number(Math.min(380, ambientC + orificeContribution + mixingZoneWarmth).toFixed(1));

  // Upward plume slows toward neutral buoyancy ~190 px above the chimney orifice
  const neutralDecay = Math.max(0.08, 1 - h / 215);
  const buoyancyVelPx = Number((85 * neutralDecay * Math.max(0.15, latFactor)).toFixed(1));

  return {
    tempC,
    buoyancyVelPx,
  };
}

/**
 * First-principles seawater / hypersaline brine density (kg/m³) from salinity (PSU),
 * temperature (°C), and hydrostatic depth (m).
 * Demonstrates "Salt Beats Heat": warm 12°C, 165 PSU brine (~1,137 kg/m³) is ~101 kg/m³
 * denser than cold 2.2°C, 35 PSU abyssal seawater (~1,036 kg/m³) at 1,800 m!
 */
export function computeBrineDensityKgM3(
  salinityPsu: number,
  tempC: number,
  depthM = 1800
): number {
  const s = Math.max(0, salinityPsu);
  const d = Math.max(0, depthM);
  const rhoBase = 1000.0;
  const halineTerm = 0.79 * s;
  const thermalTerm = -0.16 * (tempC - 4.0);
  const pressureTerm = 0.0045 * d;
  return Number((rhoBase + halineTerm + thermalTerm + pressureTerm).toFixed(1));
}

/**
 * Slow reduced-gravity internal wave elevation (px, positive downward) along the
 * brine–seawater halocline, smoothly tapering to 0 at the left/right rocky shores.
 */
export function computeHaloclineWaveOffsetPx(
  dxFromCenterPx: number,
  wavePhase: number,
  disturbance: number,
  poolHalfWidthPx: number
): number {
  const halfW = Math.max(40, poolHalfWidthPx);
  const norm = Math.abs(dxFromCenterPx) / halfW;
  if (norm >= 1) return 0;
  // Smooth shoreline taper (zero slope at shore bank)
  const envelope = Math.pow(Math.cos(norm * Math.PI * 0.5), 1.35);
  const amp = 2.8 + Math.max(0, Math.min(1.5, disturbance)) * 7.2;
  const primary = Math.sin(dxFromCenterPx * 0.022 - wavePhase);
  const secondary = 0.45 * Math.sin(dxFromCenterPx * 0.047 + wavePhase * 0.72 + 1.1);
  return Number((envelope * amp * (primary + secondary)).toFixed(2));
}

/**
 * Exponential Beer-Lambert attenuation of narrow-band 475 nm downwelling blue skylight
 * with depth (m), showing why <10⁻⁸ of surface light reaches the 700 m twilight boundary.
 */
export function computeBlueAttenuation(depthM: number): number {
  const d = Math.max(0, depthM);
  return Math.max(1e-12, Math.exp(-0.026 * d));
}

export function smoothstep01(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}


export const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));

export function smoothRange(a: number, b: number, x: number): number {
  if (b <= a) return x >= a ? 1 : 0;
  return smoothstep01((x - a) / (b - a));
}

export function lerpNum(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function gnClamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

export function gnLerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function gnSmoothstep(a: number, b: number, x: number): number {
  const t = gnClamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}

export function sfClamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

export function sfLerp(a: number, b: number, t: number): number {
  return a + (b - a) * sfClamp(t, 0, 1);
}

export function sfSmooth(a: number, b: number, x: number): number {
  const t = sfClamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}
