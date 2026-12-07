/**
 * Pure formatters for the live HUD text that names an animal or a place (zone pill, light label,
 * vitals, glide tooltip, sonar, brand line). `HudController.updateHUD` and `DeepForagersApp._applyDiverUI`
 * write these strings unchanged; `tests/runtime-text.test.ts` reads them headlessly for every experience
 * (`plans/fixes/runtime-text-guard`). No DOM access here.
 */
import {
  computeHydrostaticPressure,
  computeOceanTemperature,
  getNegativeBuoyancyThreshold,
  getZoneForDepth,
} from '../data.js';
import { getDiverSpec } from '../divers.js';
import {
  EPISODE_CATALOG,
  getEpisodeSurfaceZoneName,
  getEpisodeTelemetry,
  isPolarEpisode,
} from '../episodes.js';
import type { DiverSpecies, OceanZone, RareEpisodeId, SimulationState } from '../types.js';

export interface HudGlideText {
  effort: string;
  tooltipTitle: string;
  tooltipBody: string;
}

export interface HudIdentityText {
  /** Rounded depth in metres that drives the ruler, zone and temperature. */
  depthM: number;
  /** Text shown instead of metres for episodes without a sourced depth, else `null`. */
  depthText: string | null;
  zone: OceanZone;
  zoneName: string;
  zoneRange: string;
  zoneLightLabel: string;
  /** One-word zone for the mobile bar. */
  shortZone: string;
  heartRate: string;
  lungs: string;
  lungsLabel: string;
  lungPct: number;
  /** Glide-mode chip and tooltip; `null` during Rare Ocean Episodes (the chip is hidden). */
  glide: HudGlideText | null;
  pressureAtm: number;
  pressureText: string;
  tempText: string;
  sonar: string;
  /** The episode shows the Depth / Pressure / Temp strip on its mission card. */
  showEnvStrip: boolean;
}

/** Builds every identity-bearing HUD string for the current frame. */
export function buildHudIdentityText(s: SimulationState): HudIdentityText {
  const w = s.whale;
  const spec = getDiverSpec(s.diver);
  const epTel = s.episode ? getEpisodeTelemetry(s.episode) : null;
  const rawDepth = epTel ? epTel.depthM : w.depth;
  const depthM = Math.max(0, Math.round(rawDepth));

  // Episodes without a sourced depth (Ep 21, C24) show text instead of metres everywhere depth is printed.
  const depthText = epTel?.depthText ?? null;
  const zone = getZoneForDepth(depthM);
  const epPolar = s.episode ? isPolarEpisode(s.episode.kind) : false;
  const zoneName =
    zone.id === 'surface'
      ? s.episode
        ? getEpisodeSurfaceZoneName(s.episode.kind)
        : spec.surfaceZoneName
      : zone.name;
  const zoneRange =
    s.episode && zone.id === 'surface' && depthText
      ? /^\d+(\.\d+)?$/.test(depthText)
        ? `${depthText} m`
        : depthText
      : zone.range;
  const rawLightLabel = zone.lightLabel.replace(/^[^\p{L}\p{N}]+/u, '').trim();
  const shouldStripPolar = s.episode
    ? !epPolar
    : spec.region === 'north_atlantic' || spec.region === 'north_pacific';
  const zoneLightLabel =
    shouldStripPolar && zone.id === 'surface' ? rawLightLabel.replace(/^Polar\s+/i, '') : rawLightLabel;

  const bpm = Math.round(w.bpm);
  const heartRate =
    spec.heartRateMode === 'trend'
      ? s.phase === 'SLEEPING' ||
        ((s.phase === 'DESCENDING' || s.phase === 'REPOSITIONING') && depthM >= 10) ||
        s.phase === 'FORAGING' ||
        s.phase === 'HUNTING'
        ? 'slowing'
        : 'steady'
      : `${bpm} bpm`;

  const lungPct = Math.round((w.lungVolume ?? 1) * 100);
  const lungs =
    s.diver === 'bluefin_tuna'
      ? 'Gills • 24/7 Ram'
      : lungPct <= 22
        ? `${lungPct}% • ${s.diver === 'beaked_whale' ? 'N₂ Limited' : 'No Bends'}`
        : spec.exhalesBeforeDive && lungPct <= 48
          ? `${lungPct}% Exhaled`
          : `${lungPct}% Full`;
  const lungsLabel = s.diver === 'bluefin_tuna' ? 'Gill Flow' : 'Lung Volume';

  const glide = s.episode ? null : buildGlideText(s);

  const pressureAtm = epTel ? epTel.pressureAtm : computeHydrostaticPressure(depthM);
  const pressureText = epTel?.pressureText ?? `${pressureAtm} atm`;
  const tempC = spec.computeWaterTemp ? spec.computeWaterTemp(depthM) : computeOceanTemperature(depthM);
  const tempText = epTel ? epTel.tempText : `${tempC.toFixed(1)}°C`;

  const shortZone =
    zone.id === 'surface'
      ? 'Surface'
      : zone.id === 'sunlight'
        ? 'Sunlight'
        : zone.id === 'twilight'
          ? 'Twilight'
          : 'Midnight';

  return {
    depthM,
    depthText,
    zone,
    zoneName,
    zoneRange,
    zoneLightLabel,
    shortZone,
    heartRate,
    lungs,
    lungsLabel,
    lungPct,
    glide,
    pressureAtm,
    pressureText,
    tempText,
    sonar: s.sonarLabel || 'Quiet',
    showEnvStrip: epTel?.showEnvStrip ?? false,
  };
}

function buildGlideText(s: SimulationState): HudGlideText {
  const w = s.whale;
  const spec = getDiverSpec(s.diver);
  const isGliding = (w.glideFactor ?? 0) >= 0.5;
  const isResting = !isGliding && s.phase === 'SLEEPING';
  const thresholdM = getNegativeBuoyancyThreshold(s.diver);
  if (isGliding) {
    const effortPct = w.flukeEffortPct ?? 0;
    return {
      effort: 'Gliding (Freefall)',
      tooltipTitle:
        s.diver === 'beaked_whale'
          ? `Negative Buoyancy • ${effortPct}% Fluke Effort • Passive Glide`
          : `Negative Buoyancy • ${effortPct}% Fluke Effort • -50% O₂`,
      tooltipBody:
        s.diver === 'beaked_whale'
          ? `Past ${thresholdM} m, progressive lung compression makes the diver denser than seawater—coasting motionless in controlled freefall to conserve stroke energy.`
          : `Past ${thresholdM} m, water pressure folds the lungs flat so the diver becomes denser than seawater—coasting motionless in controlled freefall to cut oxygen burn in half!`,
    };
  }
  if (isResting) {
    if (s.diver === 'bluefin_tuna') {
      return {
        effort: '24/7 Ram-Cruise',
        tooltipTitle: 'Steady Ram-Cruise • Continuous Swim',
        tooltipBody:
          'As obligate ram ventilators, bluefin never stop swimming—even at night they keep gliding forward to keep water flowing over their gills.',
      };
    }
    return {
      effort: 'Resting',
      tooltipTitle: 'Sleep Mode • 0% Fluke Effort',
      tooltipBody: 'Minimal heart rate and stillness stretch oxygen reserves during deep ocean rest.',
    };
  }
  return {
    effort: spec.locomotionLabel ?? 'Stroking',
    tooltipTitle: `Active Swimming • ${w.flukeEffortPct ?? 100}% Fluke Effort`,
    tooltipBody: `Above ${thresholdM} m (or while hunting and ascending), the diver actively strokes flukes or flippers against buoyancy and gravity.`,
  };
}

export interface BrandText {
  title: string;
  subtitle: string;
  senseLabel: string;
}

/** Brand header line and the HUD sense label for `diver` (and the running episode, if any). */
export function buildBrandText(diver: DiverSpecies, episodeId?: RareEpisodeId | null): BrandText {
  const spec = getDiverSpec(diver);
  const subtitle = episodeId
    ? `${EPISODE_CATALOG[episodeId].shortTitle} • ${EPISODE_CATALOG[episodeId].location.region}`
    : spec.brandSubtitle;
  return { title: 'Living Ocean Atlas', subtitle, senseLabel: spec.senseLabel.text };
}
