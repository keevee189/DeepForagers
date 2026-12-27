import type { HudLayout } from './hudLayout.js';
import { cuttlefishStageLift } from './hudLayout.js';
import {
  depthToScreenY,
  invertHeroInspect,
  isInspectHeroTarget,
  sameInspectHeroGroup,
} from '../data.js';
import { DIVER_SPECS } from '../divers.js';
import {
  AERIAL_TILT_Y_SCALE,
  computeCoralSpawningActorScreenCoords,
  computeDolphinMudRingActorScreenCoords,
  computeElectricRayActorScreenCoords,
  computeHammerheadActorScreenCoords,
  computeHumboldtActorScreenCoords,
  computeLarvaceanActorScreenCoords,
  computeMantaActorScreenCoords,
  computeMantisActorScreenCoords,
  computeOctopusActorScreenCoords,
  computeOrcaSpyCamMix,
  computeOrcaSpyhopSideLayout,
  computeSailfishActorScreenCoords,
  computeThresherScreenLayout,
  gannetAltToWorldDepth,
  iguanaSceneDepthToWorld,
  projectAerialToScreen,
  swordfishSceneDepthToWorld,
  ventScale,
  whaleFallScale,
} from '../episodes.js';
import { isOnBubbleNetLead } from './episodes.js';
import {
  computeEpisodeHeroInspectTransform,
  computeHeroScreenPosition,
  getViewportHeroScale,
  is25dScene,
  projectCreature25d,
} from './sceneMath.js';
import type {
  HoveredTarget,
  SimulationState,
} from '../types.js';

/**
 * Pure canvas hit-tester matching rendered screen geometry (prey, wildlife, episode features, and rotated/zoomed hero).
 * While an episode hero is under the 2× Inspect Zoom, its features are tested where they are drawn (magnified);
 * everything else keeps its unzoomed hitbox.
 */
export function hitTestScene(
  state: SimulationState,
  cx: number,
  cy: number,
  viewportWidth: number,
  viewportHeight: number,
  hudLayout?: HudLayout | null
): HoveredTarget | null {
  const xf = computeEpisodeHeroInspectTransform(state, viewportWidth, viewportHeight, hudLayout);
  if (!xf) return hitTestSceneUnzoomed(state, cx, cy, viewportWidth, viewportHeight);
  const kind = state.episode?.kind ?? null;
  // Only the zoomed hero animal moves; a second hero (the orca episode's seal) keeps its unzoomed hitbox.
  const isZoomedHero = (hit: HoveredTarget | null): boolean =>
    isInspectHeroTarget(kind, hit) &&
    hit?.kind === 'episode_feature' &&
    sameInspectHeroGroup(kind, xf.featureId, hit.featureId);
  const p = invertHeroInspect(xf, cx, cy);
  const zoomedHit = hitTestSceneUnzoomed(state, p.x, p.y, viewportWidth, viewportHeight);
  if (isZoomedHero(zoomedHit)) return zoomedHit;
  const rawHit = hitTestSceneUnzoomed(state, cx, cy, viewportWidth, viewportHeight);
  return isZoomedHero(rawHit) ? null : rawHit;
}

function hitTestSceneUnzoomed(
  state: SimulationState,
  cx: number,
  cy: number,
  viewportWidth: number,
  viewportHeight: number
): HoveredTarget | null {
  const worldX = cx + state.cameraX;
  const { cameraDepth, pxPerMeter } = state;

  if (state.prey && state.prey.visible) {
    const py = depthToScreenY(state.prey.depth, cameraDepth, pxPerMeter, viewportHeight);
    if (Math.hypot(worldX - state.prey.x, cy - py) < 72 * state.prey.data.size) {
      return { kind: 'prey' };
    }
  }

  const is25d = is25dScene(state);
  if (is25d) {
    const sorted = state.creatures
      .map((c) => {
        const { depthInfo, sx } = projectCreature25d(c, state.cameraX, viewportWidth);
        return { c, depthInfo, sx };
      })
      .sort((a, b) => a.depthInfo.z - b.depthInfo.z);
    for (const { c, depthInfo, sx } of sorted) {
      const sy = depthToScreenY(c.depth, cameraDepth, pxPerMeter, viewportHeight);
      const hitR = Math.max(36, (c.data.size + 14) * depthInfo.scale);
      if (Math.hypot(cx - sx, cy - sy) < hitR) {
        return { kind: 'creature', creatureId: c.data.id };
      }
    }
  } else {
    for (const c of state.creatures) {
      const sy = depthToScreenY(c.depth, cameraDepth, pxPerMeter, viewportHeight);
      if (Math.hypot(worldX - c.x, cy - sy) < Math.max(40, c.data.size + 14)) {
        return { kind: 'creature', creatureId: c.data.id };
      }
    }
  }

  if (state.diver === 'penguin' && state.penguinLeopardDodge?.active && state.episode === null) {
    const dodge = state.penguinLeopardDodge;
    const ly = depthToScreenY(dodge.depth, cameraDepth, pxPerMeter, viewportHeight);
    if (Math.hypot(worldX - dodge.x, cy - ly) < 78) {
      return { kind: 'creature', creatureId: 'leopard_seal' };
    }
  }

  if (state.episode?.kind === 'brinicle') {
    const ep = state.episode;
    const ceilY = depthToScreenY(ep.ceilingDepth, cameraDepth, pxPerMeter, viewportHeight);
    const tipY = depthToScreenY(ep.tipDepth, cameraDepth, pxPerMeter, viewportHeight);
    if (
      Math.abs(worldX - ep.anchorX) < ep.chimneyRadiusPx + 30 &&
      cy >= Math.min(ceilY, tipY) - 18 &&
      cy <= Math.max(ceilY, tipY) + 26
    ) {
      return { kind: 'episode_feature', featureId: 'brinicle_chimney' };
    }
  } else if (state.episode?.kind === 'hydrothermal') {
    const ep = state.episode;
    const floorY = depthToScreenY(ep.seafloorDepth, cameraDepth, pxPerMeter, viewportHeight);
    const { sx, sy } = ventScale(viewportWidth, viewportHeight);
    if (Math.abs(worldX - ep.anchorX) < 64 * sx && cy >= floorY - 165 * sy && cy <= floorY + 24) {
      return { kind: 'episode_feature', featureId: 'black_smoker' };
    }
  } else if (state.episode?.kind === 'whalefall') {
    const ep = state.episode;
    const k = whaleFallScale(ep, viewportWidth, viewportHeight);
    const centerY =
      ep.chapter === 0
        ? depthToScreenY(ep.carcassDepth, cameraDepth, pxPerMeter, viewportHeight)
        : depthToScreenY(ep.seafloorDepth, cameraDepth, pxPerMeter, viewportHeight) - 24 * k;
    const dxEp = (worldX - ep.anchorX) / (148 * k);
    const dyEp = (cy - centerY) / (56 * k);
    if (dxEp * dxEp + dyEp * dyEp <= 1) {
      return { kind: 'episode_feature', featureId: 'whalefall_reef' };
    }
  } else if (state.episode?.kind === 'dvm') {
    const ep = state.episode;
    const isolumeY = depthToScreenY(ep.isolumeDepthM, cameraDepth, pxPerMeter, viewportHeight);
    const halfBandPx = Math.max(46, (ep.layerThicknessM * 0.5) * pxPerMeter);
    if (Math.abs(cy - isolumeY) <= halfBandPx + 8) {
      return { kind: 'episode_feature', featureId: 'dvm_layer' };
    }
  } else if (state.episode?.kind === 'bubble_net') {
    const ep = state.episode;
    const minY =
      depthToScreenY(Math.min(ep.baitballDepthM, ep.leadWhaleDepthM), cameraDepth, pxPerMeter, viewportHeight) -
      48;
    const maxY =
      depthToScreenY(Math.max(ep.leadWhaleDepthM, ep.flankerDepthM), cameraDepth, pxPerMeter, viewportHeight) +
      52;
    // The lead humpback is the X-Ray hero; the rest of the pod opens the same card but never zooms.
    const leadY = depthToScreenY(ep.leadWhaleDepthM, cameraDepth, pxPerMeter, viewportHeight);
    if (isOnBubbleNetLead(ep, ep.anchorX - state.cameraX, leadY, cx, cy)) {
      return { kind: 'episode_feature', featureId: 'bubble_net_pod' };
    }
    if (Math.abs(worldX - ep.anchorX) <= 156 && cy >= minY && cy <= maxY) {
      return { kind: 'episode_feature', featureId: 'bubble_net_pod', groupMember: true };
    }
  } else if (state.episode?.kind === 'orca_wave_wash') {
    const ep = state.episode;
    if (computeOrcaSpyCamMix(ep.storyTimeSec) > 0.5) {
      const layout = computeOrcaSpyhopSideLayout(ep, viewportWidth, viewportHeight);
      if (ep.sealState !== 'captured' && Math.hypot(cx - layout.sealAnchor.x, cy - layout.sealAnchor.y) <= 44) {
        return { kind: 'episode_feature', featureId: 'orca_wave_seal' };
      }
      if (
        Math.hypot(cx - layout.leadAnchor.x, cy - layout.leadAnchor.y) <= 56 ||
        Math.hypot(cx - layout.leadX, cy - layout.leadY) <= 56
      ) {
        return { kind: 'episode_feature', featureId: 'orca_wave_pod' };
      }
      for (const comp of layout.companions) {
        if (Math.hypot(cx - comp.x, cy - comp.y) <= Math.max(30, comp.length * 0.45)) {
          return { kind: 'episode_feature', featureId: 'orca_wave_pod', groupMember: true };
        }
      }
      if (
        cx >= layout.floeRect.x - 10 &&
        cx <= layout.floeRect.x + layout.floeRect.w + 10 &&
        cy >= layout.floeRect.y - 10 &&
        cy <= layout.floeRect.y + layout.floeRect.h + 10
      ) {
        return { kind: 'episode_feature', featureId: 'orca_wave_floe' };
      }
      return null;
    }

    const proj = (sx: number, sy: number, zm: number) =>
      projectAerialToScreen(sx, sy, zm, ep.anchorX, state.cameraX, viewportHeight);

    // 1. Weddell Seal (highest priority so seal on floe is always independently clickable until captured)
    if (ep.sealState !== 'captured') {
      const sealPos = proj(ep.sealX, ep.sealY, ep.sealZ);
      if (Math.hypot(cx - sealPos.x, cy - sealPos.y) <= 42) {
        return { kind: 'episode_feature', featureId: 'orca_wave_seal' };
      }
    }

    // 2. Constructive Wave Crest & Kelvin Wake Zone (above water ahead of pod in Ch 1–2)
    if (ep.waveActive && ep.waveAmplitudeM > 0.25) {
      const cp = proj(ep.waveCrestX, 0, ep.waveAmplitudeM);
      if (Math.abs(cx - cp.x) <= 32 && Math.abs(cy - cp.y) <= 165) {
        return { kind: 'episode_feature', featureId: 'orca_wave_crest' };
      }
    }

    // 3. Any of the 4 Type B1 Antarctic Orcas (rotated elliptical body envelope)
    for (const orca of ep.pod) {
      const op = proj(orca.x, orca.y, orca.z);
      const odx = cx - op.x;
      // Only the lead orca (it carries the X-Ray pill) is the inspect hero; the others share its card.
      const ody = cy - op.y;
      const cos = Math.cos(-orca.headingRad);
      const sin = Math.sin(-orca.headingRad);
      const lx = odx * cos - ody * sin;
      const ly = odx * sin + ody * cos;
      if ((lx * lx) / (66 * 66) + (ly * ly) / (28 * 28) <= 1) {
        return orca === ep.pod[0]
          ? { kind: 'episode_feature', featureId: 'orca_wave_pod' }
          : { kind: 'episode_feature', featureId: 'orca_wave_pod', groupMember: true };
      }
    }

    // 4. Drifting Tabular Floe, Calved Slabs, or Solid Fast-Ice Shelf
    const floePos = proj(ep.floeX, ep.floeY, 0);
    if (
      Math.abs(cx - floePos.x) <= ep.floeHalfW + 14 &&
      Math.abs(cy - floePos.y) <= ep.floeHalfH * AERIAL_TILT_Y_SCALE + 14
    ) {
      return { kind: 'episode_feature', featureId: 'orca_wave_floe' };
    }
    for (const slab of ep.calvedSlabs) {
      const sp = proj(slab.x, slab.y, 0.35);
      if (
        Math.abs(cx - sp.x) <= slab.halfW + 10 &&
        Math.abs(cy - sp.y) <= slab.halfH * AERIAL_TILT_Y_SCALE + 10
      ) {
        return { kind: 'episode_feature', featureId: 'orca_wave_floe' };
      }
    }
    const fastEdge = proj(ep.fastIceEdgeX, 0, 0);
    if (cx >= fastEdge.x - 10) {
      return { kind: 'episode_feature', featureId: 'orca_wave_floe' };
    }
  } else if (state.episode?.kind === 'brine_pool') {
    const ep = state.episode;
    const centerX = ep.anchorX - state.cameraX;
    const haloclineY = depthToScreenY(ep.haloclineDepthM, cameraDepth, pxPerMeter, viewportHeight);
    const halfW = ep.poolHalfWidthPx;

    // 0. Visiting Abyssal Predators (Sixgill/Sleeper Shark & Deep-Sea Squid)
    for (const pred of ep.predators) {
      if (!pred.active) continue;
      const px = centerX + pred.x;
      const py = depthToScreenY(pred.depthM, cameraDepth, pxPerMeter, viewportHeight);
      const hitRadius = pred.kind === 'shark' ? 56 : 42;
      if (Math.hypot(cx - px, cy - py) <= hitRadius) {
        return { kind: 'episode_feature', featureId: 'brine_predator' };
      }
    }

    // 1. Cutthroat Eels (highest priority near the halocline)
    for (const eel of ep.eels) {
      const ex = centerX + eel.x;
      const ey = depthToScreenY(eel.depthM, cameraDepth, pxPerMeter, viewportHeight);
      if (Math.hypot(cx - ex, cy - ey) <= 38) {
        return { kind: 'episode_feature', featureId: 'brine_eel' };
      }
    }

    // 2. Bathymodiolus Mussel Rim & Rim Grazers (left or right bank)
    const leftShoreX = centerX - halfW;
    const rightShoreX = centerX + halfW;
    if (
      ((cx >= leftShoreX - 150 && cx <= leftShoreX + 8) ||
        (cx >= rightShoreX - 8 && cx <= rightShoreX + 150)) &&
      cy >= haloclineY - 62 &&
      cy <= haloclineY + 12
    ) {
      return { kind: 'episode_feature', featureId: 'brine_mussels' };
    }

    // 3. Rising CH₄ Methane Seep Plumes above either rim
    if (
      ((cx >= leftShoreX - 135 && cx <= leftShoreX + 10) ||
        (cx >= rightShoreX - 10 && cx <= rightShoreX + 135)) &&
      cy >= haloclineY - 150 &&
      cy < haloclineY - 62
    ) {
      return { kind: 'episode_feature', featureId: 'brine_seep' };
    }

    // 4. Two-Liquid Halocline Frontier & Dense Brine Lake
    if (
      cx >= leftShoreX - 8 &&
      cx <= rightShoreX + 8 &&
      cy >= haloclineY - 22 &&
      cy <= haloclineY + 145
    ) {
      return { kind: 'episode_feature', featureId: 'brine_halocline' };
    }
  } else if (state.episode?.kind === 'barreleye_thief') {
    const ep = state.episode;
    const fishSx = ep.fishX - state.cameraX;
    const fishSy = depthToScreenY(ep.fishDepthM, cameraDepth, pxPerMeter, viewportHeight);
    const eyeSx = ep.eyeWorldX - state.cameraX;
    const eyeSy = depthToScreenY(ep.eyeWorldDepthM, cameraDepth, pxPerMeter, viewportHeight);
    const preySx = ep.preyX - state.cameraX;
    const preySy = depthToScreenY(ep.preyDepthM, cameraDepth, pxPerMeter, viewportHeight);
    const siphSx = ep.siphonophoreX - state.cameraX;
    const siphSy = depthToScreenY(ep.siphonophoreDepthM, cameraDepth, pxPerMeter, viewportHeight);

    // 1. Rotating Emerald Tubular Eyes (highest priority inside transparent dome)
    if (Math.hypot(cx - eyeSx, cy - eyeSy) <= 26) {
      return { kind: 'episode_feature', featureId: 'barreleye_eyes' };
    }
    // 2. Transparent Fluid-Filled Skull Dome & Barreleye Body (rotated into fish local frame)
    const dx = cx - fishSx;
    const dy = cy - fishSy;
    const cos = Math.cos(-ep.bodyPitchRad);
    const sin = Math.sin(-ep.bodyPitchRad);
    const localX = dx * cos - dy * sin;
    const localY = dx * sin + dy * cos;
    if (localX >= -145 && localX <= 86 && localY >= -60 && localY <= 40) {
      return { kind: 'episode_feature', featureId: 'barreleye_dome' };
    }
    // 3. Snared Twilight Copepod
    if (!ep.preyEaten && Math.hypot(cx - preySx, cy - preySy) <= 28) {
      return { kind: 'episode_feature', featureId: 'barreleye_prey' };
    }
    // 4. 10 m Colonial Siphonophore Chandelier & Stinging Curtain
    const siphStartX = siphSx - ep.siphSpanPx * 0.5;
    if (
      cx >= siphStartX - 10 &&
      cx <= siphStartX + ep.siphSpanPx + 10 &&
      cy >= siphSy - 30 &&
      cy <= siphSy + 145
    ) {
      return { kind: 'episode_feature', featureId: 'barreleye_siphonophore' };
    }
  } else if (state.episode?.kind === 'thresher_whip') {
    const ep = state.episode;
    // Close-up lens layout shared with the renderer (true 3.1 m shark, 11.6 cm sardines)
    const layout = computeThresherScreenLayout(ep);
    const L = layout.sharkScale;

    // 1. Scythe Caudal Whip Tip (highest priority)
    if (Math.hypot(cx - layout.tipX, cy - layout.tipY) <= Math.max(36, 30 * L)) {
      return { kind: 'episode_feature', featureId: 'thresher_tail' };
    }
    // 2. Pectoral fins (stall the lunge)
    if (Math.hypot(cx - (layout.sharkX + 10 * L * ep.sharkFacing), cy - (layout.sharkY + 30 * L)) <= Math.max(30, 28 * L)) {
      return { kind: 'episode_feature', featureId: 'thresher_pectorals' };
    }
    // 3. Tail-tip bubble plume (during active strike / slow-mo replay)
    if (ep.cavitationAlpha > 0.05 && Math.hypot(cx - layout.bubbleX, cy - layout.bubbleY) <= Math.max(48, 0.45 * layout.lens.pxPerM)) {
      return { kind: 'episode_feature', featureId: 'thresher_cavitation' };
    }
    // 4. Pelagic Sardine Baitball
    if (Math.hypot(cx - layout.ballX, cy - layout.ballY) <= Math.max(54, layout.ballRadiusPx)) {
      return { kind: 'episode_feature', featureId: 'thresher_baitball' };
    }
    // 5. Fallback click on shark body -> scythe tail fact card
    if (Math.hypot(cx - layout.sharkX, cy - layout.sharkY) <= Math.max(60, 70 * L)) {
      return { kind: 'episode_feature', featureId: 'thresher_tail' };
    }
  } else if (state.episode?.kind === 'blue_whale_gulp') {
    const ep = state.episode;
    const L = ep.bodyLengthPx;
    const toS = (x: number, d: number): { x: number; y: number } => ({
      x: x - state.cameraX,
      y: depthToScreenY(d, cameraDepth, pxPerMeter, viewportHeight),
    });
    const heart = toS(ep.heartX, ep.heartDepthM);
    const baleen = toS(ep.baleenX, ep.baleenDepthM);
    const pouch = toS(ep.pouchX, ep.pouchDepthM);
    const swarm = toS(ep.swarmX, ep.swarmDepthM);
    const body = toS(ep.whaleX, ep.whaleDepthM);

    // 1. Giant heart (small target, highest priority)
    if (Math.hypot(cx - heart.x, cy - heart.y) <= 30) {
      return { kind: 'episode_feature', featureId: 'bluewhale_heart' };
    }
    // 2. Baleen sieve at the mouth
    if (Math.hypot(cx - baleen.x, cy - baleen.y) <= 38) {
      return { kind: 'episode_feature', featureId: 'bluewhale_baleen' };
    }
    // 3. Pleated throat pouch (grows as it balloons)
    if (Math.hypot(cx - pouch.x, cy - pouch.y) <= Math.max(44, L * (0.08 + ep.pouchInflation * 0.1))) {
      return { kind: 'episode_feature', featureId: 'bluewhale_pouch' };
    }
    // 4. Krill swarm
    const swarmR = ep.swarmRadiusPx * (1 + ep.swarmDispersal * 0.8);
    if (Math.hypot((cx - swarm.x) / swarmR, (cy - swarm.y) / (swarmR * 0.66)) <= 1) {
      return { kind: 'episode_feature', featureId: 'bluewhale_krill' };
    }
    // 5. Anywhere else on the long body -> pouch fact card (rotated ellipse test)
    const c = Math.cos(-ep.pitchRad);
    const s = Math.sin(-ep.pitchRad);
    const lx = ((cx - body.x) * c - (cy - body.y) * s) / L;
    const ly = ((cx - body.x) * s + (cy - body.y) * c) / L;
    if ((lx / 0.5) ** 2 + (ly / 0.08) ** 2 <= 1) {
      return { kind: 'episode_feature', featureId: 'bluewhale_pouch' };
    }
  } else if (state.episode?.kind === 'iguana_cold_dive') {
    const ep = state.episode;
    const L = ep.bodyLengthPx;
    const toS = (x: number, depthM: number): { x: number; y: number } => ({
      x: x - state.cameraX,
      y: depthToScreenY(iguanaSceneDepthToWorld(depthM, pxPerMeter, ep.scenePxPerM), cameraDepth, pxPerMeter, viewportHeight),
    });
    const head = toS(ep.headX, ep.headDepthM);
    const claw = toS(ep.clawX, ep.clawDepthM);
    const body = toS(ep.iguanaX, ep.iguanaDepthM);
    const algae = toS(ep.algaeX, ep.algaeDepthM);

    // 1. Salt-sneezing nose (small target on the head, highest priority)
    if (Math.hypot(cx - head.x, cy - head.y) <= 24) {
      return { kind: 'episode_feature', featureId: 'iguana_salt_gland' };
    }
    // 2. Rock-gripping front claws
    if (Math.hypot(cx - claw.x, cy - claw.y) <= 22) {
      return { kind: 'episode_feature', featureId: 'iguana_claws' };
    }
    // 3. Body + tail (rotated ellipse centred slightly behind the torso to cover the long tail)
    const c = Math.cos(-ep.pitchRad);
    const sn = Math.sin(-ep.pitchRad);
    const lx = (((cx - body.x) * c - (cy - body.y) * sn) / L) * ep.dirScale;
    const ly = ((cx - body.x) * sn + (cy - body.y) * c) / L;
    if (((lx + 0.14) / 0.5) ** 2 + (ly / 0.12) ** 2 <= 1) {
      return { kind: 'episode_feature', featureId: 'iguana_body' };
    }
    // 4. Red algae garden on the reef
    const ax = (cx - algae.x) / (ep.sceneWidthPx * 0.12);
    const ay = (cy - algae.y) / (ep.scenePxPerM * 0.8);
    if (ax * ax + ay * ay <= 1) {
      return { kind: 'episode_feature', featureId: 'iguana_algae' };
    }
  } else if (state.episode?.kind === 'swordfish_bullet_time') {
    const ep = state.episode;
    const L = ep.bodyLengthPx;
    const toS = (x: number, depthM: number): { x: number; y: number } => ({
      x: x - state.cameraX,
      y: depthToScreenY(
        swordfishSceneDepthToWorld(depthM, ep.cameraDepthM, pxPerMeter, ep.scenePxPerM),
        cameraDepth,
        pxPerMeter,
        viewportHeight
      ),
    });
    const eye = toS(ep.eyeX, ep.eyeDepthM);
    const heater = toS(ep.heaterX, ep.heaterDepthM);
    const base = toS(ep.billBaseX, ep.billBaseDepthM);
    const tip = toS(ep.billTipX, ep.billTipDepthM);

    // 1. Giant eye (small target, highest priority)
    if (Math.hypot(cx - eye.x, cy - eye.y) <= Math.max(14, L * 0.03)) {
      return { kind: 'episode_feature', featureId: 'swordfish_eye' };
    }
    // 2. Heater organ just behind the eye
    if (Math.hypot(cx - heater.x, cy - heater.y) <= Math.max(16, L * 0.04)) {
      return { kind: 'episode_feature', featureId: 'swordfish_heater' };
    }
    // 3. Flat sword: distance to the bill segment
    const bx = tip.x - base.x;
    const by = tip.y - base.y;
    const len2 = bx * bx + by * by || 1;
    const u = Math.max(0, Math.min(1, ((cx - base.x) * bx + (cy - base.y) * by) / len2));
    if (Math.hypot(cx - (base.x + bx * u), cy - (base.y + by * u)) <= 12) {
      return { kind: 'episode_feature', featureId: 'swordfish_bill' };
    }
    // 4. Any visible squid in the school
    for (const q of ep.squid) {
      if (q.alpha < 0.2) continue;
      const p = toS(q.x, q.depthM);
      if (Math.hypot(cx - p.x, cy - p.y) <= Math.max(18, L * 0.06 * q.size)) {
        return { kind: 'episode_feature', featureId: 'swordfish_squid' };
      }
    }
  } else if (state.episode?.kind === 'gannet_plunge_dive') {
    const ep = state.episode;
    const L = Math.max(88, Math.min(138, viewportWidth * 0.11));
    const anchorScreenX = ep.anchorX - state.cameraX;
    const altToY = (altM: number): number =>
      depthToScreenY(
        gannetAltToWorldDepth(altM, ep.cameraAltM, pxPerMeter, ep.scenePxPerM),
        cameraDepth,
        pxPerMeter,
        viewportHeight
      );
    const birdX = anchorScreenX + ep.birdOffsetX;
    const birdY = altToY(ep.altM);
    const cosP = Math.cos(ep.pitchRad);
    const sinP = Math.sin(ep.pitchRad);
    const toScreen = (nx: number, ny: number): { x: number; y: number } => {
      const sx = nx * L * ep.facing;
      const sy = ny * L;
      return { x: birdX + sx * cosP - sy * sinP, y: birdY + sx * sinP + sy * cosP };
    };
    const beak = toScreen(0.66, -0.01);
    const airbags = toScreen(0.24, 0.06);
    const wings = toScreen(-0.12, 0.28);
    if (Math.hypot(cx - beak.x, cy - beak.y) <= Math.max(22, L * 0.25)) {
      return { kind: 'episode_feature', featureId: 'gannet_beak_skull' };
    }
    if (Math.hypot(cx - airbags.x, cy - airbags.y) <= Math.max(26, L * 0.28)) {
      return { kind: 'episode_feature', featureId: 'gannet_airbags' };
    }
    if (Math.hypot(cx - wings.x, cy - wings.y) <= Math.max(30, L * 0.36)) {
      return { kind: 'episode_feature', featureId: 'gannet_wings' };
    }
    const ballY = altToY(-9.0);
    if (Math.hypot((cx - anchorScreenX) / 160, (cy - ballY) / 86) <= 1) {
      return { kind: 'episode_feature', featureId: 'gannet_baitball' };
    }
  } else if (state.episode?.kind === 'cuttlefish_hypnosis') {
    const ep = state.episode;
    // Test the pointer in unlifted stage coordinates (compact phone stage lift, plans/fixed/xray-pill-followup).
    const py = cy + cuttlefishStageLift(viewportWidth, viewportHeight);
    const L = Math.min(viewportWidth, viewportHeight) * 0.32;
    const cutX = ep.cx * viewportWidth;
    const cutY = ep.cy * viewportHeight;
    const cosP = Math.cos(ep.pitchRad);
    const sinP = Math.sin(ep.pitchRad);
    const toScreen = (lx: number, ly: number): { x: number; y: number } => ({
      x: cutX + (lx * cosP - ly * sinP) * L,
      y: cutY + (lx * sinP + ly * cosP) * L,
    });
    if (ep.inkActive && ep.inkAlpha > 0.15) {
      const ix = ep.inkX * viewportWidth;
      const iy = ep.inkY * viewportHeight;
      if (Math.hypot(cx - ix, py - iy) <= Math.max(44, L * 0.34)) {
        return { kind: 'episode_feature', featureId: 'cuttlefish_ink_decoy' };
      }
    }
    const tentacles = toScreen(0.42 + ep.tentacleExt * 0.25, 0.04);
    if (Math.hypot(cx - tentacles.x, py - tentacles.y) <= Math.max(30, L * 0.22)) {
      return { kind: 'episode_feature', featureId: 'cuttlefish_tentacles' };
    }
    const cuttlebone = toScreen(-0.14, -0.1);
    if (Math.hypot(cx - cuttlebone.x, py - cuttlebone.y) <= Math.max(28, L * 0.2)) {
      return { kind: 'episode_feature', featureId: 'cuttlefish_cuttlebone' };
    }
    if (Math.hypot((cx - cutX) / (L * 0.56), (py - cutY) / (L * 0.28)) <= 1) {
      return { kind: 'episode_feature', featureId: 'cuttlefish_skin' };
    }
  } else if (state.episode?.kind === 'mantis_shrimp_strike') {
    const ep = state.episode;
    const layout = computeMantisActorScreenCoords(ep, viewportWidth, viewportHeight);
    const L = layout.L;
    const mx = layout.shrimpX;
    const my = layout.shrimpY;
    const cosP = Math.cos(ep.pitchRad);
    const sinP = Math.sin(ep.pitchRad);
    const toScreen = (lx: number, ly: number): { x: number; y: number } => {
      const sx = mx + (lx * cosP - ly * sinP) * L;
      const sy = my + (lx * sinP + ly * cosP) * L;
      return {
        x: layout.zoomPivotX + (sx - layout.zoomPivotX) * layout.zoom,
        y: layout.zoomPivotY + (sy - layout.zoomPivotY) * layout.zoom,
      };
    };
    const contactZ = {
      x: layout.zoomPivotX + (layout.contactX - layout.zoomPivotX) * layout.zoom,
      y: layout.zoomPivotY + (layout.contactY - layout.zoomPivotY) * layout.zoom,
    };
    if (
      (ep.cavBubbleR > 0.05 || ep.flashAlpha > 0.05 || ep.hit2Wave > 0.05) &&
      Math.hypot(cx - contactZ.x, cy - contactZ.y) <= Math.max(46, L * 0.28)
    ) {
      return { kind: 'episode_feature', featureId: 'mantis_cavitation_flash' };
    }
    const club = toScreen(0.25 + ep.clubExt * 0.26, 0.095 - ep.clubExt * 0.075);
    if (Math.hypot(cx - club.x, cy - club.y) <= Math.max(28, L * 0.18)) {
      return { kind: 'episode_feature', featureId: 'mantis_dactyl_club' };
    }
    const eyes = toScreen(0.29, -0.11);
    if (Math.hypot(cx - eyes.x, cy - eyes.y) <= Math.max(26, L * 0.16)) {
      return { kind: 'episode_feature', featureId: 'mantis_trinocular_eyes' };
    }
    const bodyCenter = toScreen(0, 0);
    if (Math.hypot((cx - bodyCenter.x) / (L * 0.54), (cy - bodyCenter.y) / (L * 0.24)) <= 1) {
      return { kind: 'episode_feature', featureId: 'mantis_saddle_spring' };
    }
  } else if (state.episode?.kind === 'manta_ricochet') {
    const ep = state.episode;
    const layout = computeMantaActorScreenCoords(ep, viewportWidth, viewportHeight);
    if (Math.hypot(cx - layout.lobesX, cy - layout.lobesY) <= Math.max(30, 42 * layout.scale)) {
      return { kind: 'episode_feature', featureId: 'manta_cephalic_lobes' };
    }
    if (Math.hypot(cx - layout.mouthX, cy - layout.mouthY) <= Math.max(34, 46 * layout.scale)) {
      return { kind: 'episode_feature', featureId: 'manta_ricochet_lobes' };
    }
    if (Math.hypot(cx - layout.cx, cy - layout.cy) <= Math.max(66, 98 * layout.scale)) {
      return { kind: 'episode_feature', featureId: 'manta_pectoral_wings' };
    }
    if (Math.hypot(cx - layout.planktonX, cy - layout.planktonY) <= Math.max(58, viewportWidth * 0.08)) {
      return { kind: 'episode_feature', featureId: 'manta_plankton_bloom' };
    }
  } else if (state.episode?.kind === 'electric_ray_battery') {
    const ep = state.episode;
    const layout = computeElectricRayActorScreenCoords(ep, viewportWidth, viewportHeight);
    const L = layout.L;
    const zoomPt = (sx: number, sy: number) => ({
      x: layout.zoomPivotX + (sx - layout.zoomPivotX) * layout.zoom,
      y: layout.zoomPivotY + (sy - layout.zoomPivotY) * layout.zoom,
    });
    const spirZ = zoomPt(layout.spiracleX, layout.spiracleY);
    if (Math.hypot(cx - spirZ.x, cy - spirZ.y) <= Math.max(22, L * 0.085)) {
      return { kind: 'episode_feature', featureId: 'electric_ray_spiracles' };
    }
    const lorZ = zoomPt(layout.snoutX, layout.snoutY);
    if (Math.hypot(cx - lorZ.x, cy - lorZ.y) <= Math.max(28, L * 0.12)) {
      return { kind: 'episode_feature', featureId: 'electric_ray_lorenzini' };
    }
    const orgZ = zoomPt(layout.organX, layout.organY);
    if (Math.hypot(cx - orgZ.x, cy - orgZ.y) <= Math.max(36, L * 0.16)) {
      return { kind: 'episode_feature', featureId: 'electric_ray_organs' };
    }
    const rayZ = zoomPt(layout.rayX, layout.rayY);
    if (Math.hypot((cx - rayZ.x) / (L * 0.44), (cy - rayZ.y) / (L * 0.2)) <= 1) {
      return {
        kind: 'episode_feature',
        featureId: ep.dipoleAlpha > 0.15 ? 'electric_ray_dipole' : 'electric_ray_organs',
      };
    }
  } else if (state.episode?.kind === 'hammerhead_breath_hold') {
    const ep = state.episode;
    const layout = computeHammerheadActorScreenCoords(ep, viewportWidth, viewportHeight);
    const L = layout.L;
    if (ep.squidBiolum > 0.08 && ep.squidCaptured < 0.92 && Math.hypot(cx - layout.squidX, cy - layout.squidY) <= 38) {
      return { kind: 'episode_feature', featureId: 'hammerhead_squid' };
    }
    if (Math.hypot(cx - layout.cephalofoilX, cy - layout.cephalofoilY) <= Math.max(26, L * 0.12)) {
      return { kind: 'episode_feature', featureId: 'hammerhead_cephalofoil' };
    }
    if (Math.hypot(cx - layout.gillX, cy - layout.gillY) <= Math.max(26, L * 0.11)) {
      return { kind: 'episode_feature', featureId: 'hammerhead_gills' };
    }
    if (Math.hypot((cx - layout.sharkX) / (L * 0.52), (cy - layout.sharkY) / (L * 0.22)) <= 1) {
      return { kind: 'episode_feature', featureId: 'hammerhead_hero' };
    }
  } else if (state.episode?.kind === 'sailfish_invisible_sword') {
    const ep = state.episode;
    const layout = computeSailfishActorScreenCoords(ep, viewportWidth, viewportHeight);
    const L = layout.L;
    if (Math.hypot(cx - layout.billTipX, cy - layout.billTipY) <= Math.max(26, L * 0.14)) {
      return { kind: 'episode_feature', featureId: 'sailfish_bill' };
    }
    if (Math.hypot(cx - layout.sailX, cy - layout.sailY) <= Math.max(28, L * 0.18)) {
      return { kind: 'episode_feature', featureId: 'sailfish_sail' };
    }
    if (Math.hypot(cx - layout.ballX, cy - layout.ballY) <= Math.max(28, layout.ballR * 1.15)) {
      return { kind: 'episode_feature', featureId: 'sailfish_sardines' };
    }
    if (
      (ep.chapter === 0 || ep.chapter === 3) &&
      Math.hypot(cx - layout.packX, cy - layout.packY) <= Math.max(32, L * 0.22)
    ) {
      return { kind: 'episode_feature', featureId: 'sailfish_pack' };
    }
    if (Math.hypot((cx - layout.heroX) / (L * 0.52), (cy - layout.heroY) / (L * 0.22)) <= 1) {
      return { kind: 'episode_feature', featureId: 'sailfish_pack' };
    }
  } else if (state.episode?.kind === 'larvacean_mucus_palace') {
    const ep = state.episode;
    const L = computeLarvaceanActorScreenCoords(ep, viewportWidth, viewportHeight);
    if (ep.chapter < 3 && L.heroX - L.heroL < viewportWidth && Math.hypot((cx - L.heroX) / Math.max(18, L.heroL * 0.5), (cy - L.heroY) / Math.max(12, L.heroL * 0.22)) <= 1) {
      return { kind: 'episode_feature', featureId: 'larvacean_hero' };
    }
    if (Math.hypot((cx - L.sinkerX) / Math.max(20, L.houseRx), (cy - L.sinkerY) / Math.max(14, L.houseRy)) <= 1) {
      return { kind: 'episode_feature', featureId: ep.chapter === 3 ? 'larvacean_sinker' : 'larvacean_house' };
    }
  } else if (state.episode?.kind === 'octopus_long_watch') {
    const ep = state.episode;
    const layout = computeOctopusActorScreenCoords(ep, viewportWidth, viewportHeight);
    const s = layout.s;
    if (Math.hypot(cx - layout.opticX, cy - layout.opticY) <= Math.max(16, s * 0.14)) {
      return { kind: 'episode_feature', featureId: 'octopus_optic_glands' };
    }
    if (ep.scene === 'release' && ep.hatch > 0.05 && Math.hypot(cx - layout.spiralX, cy - layout.spiralY) <= Math.max(40, s * 1.4)) {
      return { kind: 'episode_feature', featureId: 'octopus_hatchlings' };
    }
    if (
      ep.scene === 'den' &&
      ep.eggStrings > 1 &&
      Math.abs(cx - layout.eggsX) <= layout.denRx * 0.66 &&
      cy >= layout.denCy - layout.denRy && cy <= layout.eggsY + layout.denRy * 0.35
    ) {
      return { kind: 'episode_feature', featureId: 'octopus_egg_strings' };
    }
    if (Math.hypot((cx - layout.mantleX) / (s * 0.5), (cy - (layout.mantleY + layout.heroY) / 2) / (s * 0.95)) <= 1) {
      return { kind: 'episode_feature', featureId: 'octopus_mother' };
    }
  } else if (state.episode?.kind === 'humboldt_squid_double_life') {
    const ep = state.episode;
    const layout = computeHumboldtActorScreenCoords(ep, viewportWidth, viewportHeight);
    const L = layout.L;
    if (Math.hypot(cx - layout.beakX, cy - layout.beakY) <= Math.max(24, L * 0.14)) {
      return { kind: 'episode_feature', featureId: 'humboldt_beak' };
    }
    if (ep.chapter === 2 && ep.catchesCount === 0 && Math.hypot(cx - layout.lanternfishX, cy - layout.lanternfishY) <= 30) {
      return { kind: 'episode_feature', featureId: 'humboldt_lanternfish' };
    }
    if (ep.chapter === 3 && ep.whaleApproach > 0.1 && Math.hypot((cx - layout.whaleX) / 130, (cy - layout.whaleY) / 42) <= 1) {
      return { kind: 'episode_feature', featureId: 'humboldt_sperm_whale' };
    }
    if (Math.hypot((cx - layout.heroX) / (L * 0.56), (cy - layout.heroY) / (L * 0.24)) <= 1) {
      return { kind: 'episode_feature', featureId: 'humboldt_squid' };
    }
  } else if (state.episode?.kind === 'coral_spawning') {
    const ep = state.episode;
    const layout = computeCoralSpawningActorScreenCoords(ep, viewportWidth, viewportHeight);
    if (Math.hypot(cx - layout.polypX, cy - layout.polypY) <= 28) {
      return { kind: 'episode_feature', featureId: 'coral_cryptochrome' };
    }
    if ((ep.bundleSet > 0.1 || ep.spawnSnow > 0.1) && Math.hypot(cx - layout.bundleX, cy - layout.bundleY) <= 26) {
      return { kind: 'episode_feature', featureId: 'coral_egg_bundle' };
    }
    if (ep.planulaSettle > 0.05 && Math.hypot(cx - layout.planulaX, cy - layout.planulaY) <= 26) {
      return { kind: 'episode_feature', featureId: 'coral_planula' };
    }
    if (
      Math.hypot(
        (cx - layout.colonyX) / Math.max(40, layout.colonyRx * 0.85),
        (cy - (layout.colonyY - layout.colonyRy * 0.35)) / Math.max(36, layout.colonyRy * 0.72)
      ) <= 1
    ) {
      return { kind: 'episode_feature', featureId: 'coral_polyp_colony' };
    }
  } else if (state.episode?.kind === 'dolphin_mud_ring') {
    const ep = state.episode;
    const layout = computeDolphinMudRingActorScreenCoords(ep, viewportWidth, viewportHeight);
    if (Math.hypot(cx - layout.mulletX, cy - layout.mulletY) <= 34 * layout.k) {
      return { kind: 'episode_feature', featureId: 'dolphin_leaping_mullet' };
    }
    if (Math.hypot((cx - layout.heroX) / (68 * layout.k), (cy - layout.heroY) / (34 * layout.k)) <= 1) {
      return { kind: 'episode_feature', featureId: 'dolphin_ring_maker' };
    }
    if (Math.hypot((cx - layout.catcherX) / (56 * layout.k), (cy - layout.catcherY) / (36 * layout.k)) <= 1) {
      return { kind: 'episode_feature', featureId: 'dolphin_catcher' };
    }
    if (ep.siltWall > 0.08 && Math.hypot((cx - layout.siltX) / (70 * layout.k), (cy - layout.siltY) / (52 * layout.k)) <= 1) {
      return { kind: 'episode_feature', featureId: 'dolphin_mud_curtain' };
    }
  }

  // Check active hero diver in rotated local body coordinates (hidden during Rare Ocean Episodes)
  if (state.episode !== null) {
    return null;
  }
  const { x: hx, y: hy } = computeHeroScreenPosition(state, viewportWidth, viewportHeight);
  const dx = cx - hx;
  const dy = cy - hy;
  const cos = Math.cos(-state.whale.angle);
  const sin = Math.sin(-state.whale.angle);
  const lx = dx * cos - dy * sin;
  const ly = dx * sin + dy * cos;
  const scale = getViewportHeroScale(
    DIVER_SPECS[state.diver],
    viewportWidth,
    state.whale.scale || 1,
    state.heroInspectZoom ?? 1
  );
  const { rx: baseRx, ry: baseRy } = DIVER_SPECS[state.diver].hitTestEnvelope;
  const rx = baseRx * scale;
  const ry = baseRy * scale;
  if ((lx * lx) / (rx * rx) + (ly * ly) / (ry * ry) <= 1) {
    return { kind: 'hero' };
  }

  return null;
}
