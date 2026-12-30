import test from 'node:test';
import assert from 'node:assert/strict';

import {
  computeBodyRepulsionOffset,
  computeWaterlineSplashPacket,
  computeSplashCrown,
  computeFluidBendImpulse,
  computeWakeTrailPoints,
  computeTurbulentPlumePuffs,
  computeBurstPlumePuffs,
} from '../../ts/episodePhysics.js';

test('computeBodyRepulsionOffset: deterministic, bounded, smooth C0, zero NaN', () => {
  const actors = [{ x: 200, y: 150, rx: 60, ry: 30, angle: 0.25, vx: 40, vy: 0 }];

  // Inside envelope produces nonzero outward push; identical across repeated calls (seek-safe)
  const a = computeBodyRepulsionOffset(220, 155, actors);
  const b = computeBodyRepulsionOffset(220, 155, actors);
  assert.deepEqual(a, b);
  assert.ok(Math.hypot(a.dx, a.dy) > 1);
  assert.ok(a.intensity > 0 && a.intensity <= 1);

  // Outside envelope produces exact zero
  const outside = computeBodyRepulsionOffset(400, 400, actors);
  assert.equal(outside.dx, 0);
  assert.equal(outside.dy, 0);
  assert.equal(outside.intensity, 0);

  // Exact center never produces NaN
  const center = computeBodyRepulsionOffset(200, 150, actors);
  assert.ok(Number.isFinite(center.dx) && Number.isFinite(center.dy));
  assert.equal(center.intensity, 1);

  // C0 continuity across boundary
  const justInside = computeBodyRepulsionOffset(259.5, 150, [{ x: 200, y: 150, rx: 60 }]);
  const atEdge = computeBodyRepulsionOffset(260.0, 150, [{ x: 200, y: 150, rx: 60 }]);
  assert.ok(Math.hypot(justInside.dx - atEdge.dx, justInside.dy - atEdge.dy) < 0.5);
});

test('computeWaterlineSplashPacket & computeSplashCrown: causal, decays to zero, deterministic', () => {
  const ev = { x: 300, tCross: 5.0, strength: 1.2, radius: 50, direction: 'down' as const };

  // Before crossing: exact zero
  const before = computeWaterlineSplashPacket(300, [ev], 4.99);
  assert.equal(before.waveDy, 0);
  assert.equal(before.foamAlpha, 0);
  assert.equal(computeSplashCrown(ev, 100, 4.99).active, false);

  // Shortly after crossing: active wave & crown droplets
  const active = computeWaterlineSplashPacket(300, [ev], 5.18);
  assert.ok(Math.abs(active.waveDy) > 0.5);
  assert.ok(active.foamAlpha > 0.1);

  const crown = computeSplashCrown(ev, 100, 5.18, 10);
  assert.equal(crown.active, true);
  assert.ok(crown.crownHeight > 2);
  assert.ok(crown.ringAlpha > 0);
  assert.ok(crown.droplets.length > 0);
  for (const d of crown.droplets) {
    assert.ok(Number.isFinite(d.x) && Number.isFinite(d.y) && Number.isFinite(d.alpha));
  }

  // Long after crossing: cleanly decayed back to zero
  const after = computeWaterlineSplashPacket(300, [ev], 9.0);
  assert.equal(after.waveDy, 0);
  assert.equal(after.foamAlpha, 0);
  assert.equal(computeSplashCrown(ev, 100, 9.0).active, false);
});

test('computeFluidBendImpulse: respects direction, wave timing, and clamps angle', () => {
  const passing = [{ x: 100, y: 200, vx: 60, radius: 90, strength: 0.5 }];
  const bend = computeFluidBendImpulse(120, passing, 2.5, 200);
  assert.ok(bend.bendRad > 0.1);
  assert.ok(bend.bendRad <= 1.05);
  assert.ok(bend.intensity > 0);

  // Shockwave pulse is causal (0 before tOrigin)
  const pulse = [{ x: 100, y: 200, radius: 120, strength: 0.7, tOrigin: 4.0, waveSpeed: 150 }];
  const pre = computeFluidBendImpulse(160, pulse, 3.9, 200);
  assert.equal(pre.intensity, 0);
  assert.equal(pre.bendRad, 0);

  const hit = computeFluidBendImpulse(160, pulse, 4.4, 200);
  assert.ok(hit.intensity > 0.2);
  assert.ok(hit.bendRad > 0.1);
});

test('computeWakeTrailPoints: seek-safe backward sampling with bounded output', () => {
  const pose = (st: number) => ({ x: st * 50, y: 100 + Math.sin(st) * 10, radius: 5, intensity: 0.8 });
  const pts1 = computeWakeTrailPoints(pose, 4.0, 8, 0.1);
  const pts2 = computeWakeTrailPoints(pose, 4.0, 8, 0.1);
  assert.deepEqual(pts1, pts2);
  assert.equal(pts1.length, 8);
  assert.equal(pts1[0].ageSec, 0);
  assert.ok(pts1[0].alpha >= pts1[7].alpha);
  assert.ok(pts1[7].radius > pts1[0].radius);

  // Near t = 0 gracefully stops before negative time
  const early = computeWakeTrailPoints(pose, 0.15, 8, 0.1);
  assert.equal(early.length, 2);
});

test('computeTurbulentPlumePuffs & computeBurstPlumePuffs: deterministic, bounded, C0 fades', () => {
  const origin = (st: number) => ({ x: 100 + st * 20, y: 300, vx: 0, vy: -8, baseRadius: 10 });
  const puffsA = computeTurbulentPlumePuffs(origin, 12.3, 14, 18, 2.4);
  const puffsB = computeTurbulentPlumePuffs(origin, 12.3, 14, 18, 2.4);
  assert.deepEqual(puffsA, puffsB);
  assert.ok(puffsA.length > 0 && puffsA.length <= 14);
  for (const p of puffsA) {
    assert.ok(Number.isFinite(p.x) && Number.isFinite(p.y) && p.radius > 0);
    assert.ok(p.alpha > 0 && p.alpha <= 1);
  }

  // Burst plume is causal and finishes cleanly
  assert.equal(computeBurstPlumePuffs(200, 300, 5.0, 4.9, 12, 24, 1.5).length, 0);
  const burstMid = computeBurstPlumePuffs(200, 300, 5.0, 5.4, 12, 24, 1.5);
  assert.equal(burstMid.length, 12);
  assert.equal(computeBurstPlumePuffs(200, 300, 5.0, 6.6, 12, 24, 1.5).length, 0);
});

test('edge cases & guards: NaN/Infinity inputs, stacked caps, sign flips, null callbacks, count clamps', () => {
  // 1. Body repulsion: NaN inputs, stacked maxPush cap, bow-wave boost (ahead > behind)
  assert.deepEqual(computeBodyRepulsionOffset(Number.NaN, 100, [{ x: 100, y: 100, rx: 50 }]), { dx: 0, dy: 0, intensity: 0 });
  const stacked = Array.from({ length: 10 }, () => ({ x: 100, y: 100, rx: 80, strength: 100 }));
  const capped = computeBodyRepulsionOffset(110, 100, stacked, 1.0);
  assert.ok(Math.hypot(capped.dx, capped.dy) <= 140.001);
  const bowActor = [{ x: 100, y: 100, rx: 60, vx: 100, vy: 0, strength: 40 }];
  const ahead = computeBodyRepulsionOffset(130, 100, bowActor);
  const behind = computeBodyRepulsionOffset(70, 100, bowActor);
  assert.ok(Math.abs(ahead.dx) > Math.abs(behind.dx));

  // 2. Waterline splash packet: up vs down sign flip, [-26, 26] clamp, NaN guard
  const downPkt = computeWaterlineSplashPacket(200, [{ x: 200, tCross: 1.0, direction: 'down' }], 1.1);
  const upPkt = computeWaterlineSplashPacket(200, [{ x: 200, tCross: 1.0, direction: 'up' }], 1.1);
  assert.ok(Math.abs(downPkt.waveDy + upPkt.waveDy) < 1e-6);
  const hugeEvents = Array.from({ length: 12 }, () => ({ x: 200, tCross: 1.0, strength: 3, direction: 'down' as const }));
  const clampedWave = computeWaterlineSplashPacket(200, hugeEvents, 1.08);
  assert.ok(clampedWave.waveDy >= -26 && clampedWave.waveDy <= 26);
  assert.deepEqual(computeWaterlineSplashPacket(Number.NaN, hugeEvents, 1.08), { waveDy: 0, foamAlpha: 0 });

  // 3. Splash crown: dropletCount clamping (0, negative, > 24), up vs down height, NaN guard
  assert.equal(computeSplashCrown({ x: 100, tCross: 1 }, 100, 1.15, 0).droplets.length, 0);
  assert.equal(computeSplashCrown({ x: 100, tCross: 1 }, 100, 1.15, -5).droplets.length, 0);
  assert.ok(computeSplashCrown({ x: 100, tCross: 1 }, 100, 1.15, 100).droplets.length <= 24);
  assert.equal(computeSplashCrown({ x: Number.NaN, tCross: 1 }, 100, 1.15, 8).active, false);

  // 4. Fluid bend impulse: [-1.05, 1.05] clamp, vx < 0 vs vx > 0 sign, propX === s.x fallback, pulse decay
  const heavySources = Array.from({ length: 8 }, () => ({ x: 100, y: 200, vx: 80, radius: 100, strength: 0.9 }));
  const clampedBend = computeFluidBendImpulse(110, heavySources, 2.0, 200);
  assert.ok(clampedBend.bendRad <= 1.05 && clampedBend.bendRad >= -1.05);
  const leftBend = computeFluidBendImpulse(110, [{ x: 100, y: 200, vx: -80, radius: 100, strength: 0.5 }], 2.0, 200);
  assert.ok(leftBend.bendRad < 0);
  const zeroDxBend = computeFluidBendImpulse(100, [{ x: 100, y: 200, radius: 80, strength: 0.4 }], 2.0, 200);
  assert.ok(Number.isFinite(zeroDxBend.bendRad));
  const decayedPulse = computeFluidBendImpulse(160, [{ x: 100, y: 200, radius: 120, strength: 0.7, tOrigin: 4.0, decaySec: 1.0 }], 6.6, 200);
  assert.equal(decayedPulse.intensity, 0);

  // 5. Wake trail: null/NaN callback, count > 24 cap, stepSec <= 0
  assert.equal(computeWakeTrailPoints(() => null, 5.0, 8, 0.1).length, 0);
  assert.equal(computeWakeTrailPoints(() => ({ x: Number.NaN, y: 10 }), 5.0, 8, 0.1).length, 0);
  assert.ok(computeWakeTrailPoints((st) => ({ x: st * 10, y: 50 }), 10.0, 100, 0.1).length <= 24);
  assert.equal(computeWakeTrailPoints((st) => ({ x: st * 10, y: 50 }), 5.0, 8, 0).length, 0);

  // 6. Turbulent & burst plumes: null callback, tiny lifetime, count caps (40 / 32)
  assert.equal(computeTurbulentPlumePuffs(() => null, 5.0, 10, 10, 2.0).length, 0);
  assert.equal(computeTurbulentPlumePuffs((st) => ({ x: st, y: 0 }), 5.0, 10, 10, 0.01).length, 0);
  assert.ok(computeTurbulentPlumePuffs((st) => ({ x: st, y: 0 }), 20.0, 100, 10, 2.0).length <= 40);
  assert.ok(computeBurstPlumePuffs(100, 100, 1.0, 1.5, 100, 20, 2.0).length <= 32);
  assert.equal(computeBurstPlumePuffs(Number.NaN, 100, 1.0, 1.5, 10, 20, 2.0).length, 0);
});

test('computeBodyRepulsionOffset: depth-gated repulsion matches 2D when omitted or same plane, and falls off across planes', () => {
  const actor2d = [{ x: 200, y: 150, rx: 60, ry: 30 }];
  const actorZ = [{ x: 200, y: 150, rx: 60, ry: 30, z: 0 }];

  const base = computeBodyRepulsionOffset(220, 155, actor2d);
  const samePlane = computeBodyRepulsionOffset(220, 155, actorZ, 1, 0.04);
  assert.deepEqual(samePlane, base, 'within dz <= 0.08 must match 2D baseline');

  const midPlane = computeBodyRepulsionOffset(220, 155, actorZ, 1, 0.22);
  assert.ok(midPlane.intensity > 0 && midPlane.intensity < base.intensity, 'intermediate dz must attenuate');
  assert.ok(Math.hypot(midPlane.dx, midPlane.dy) < Math.hypot(base.dx, base.dy));

  const farPlane = computeBodyRepulsionOffset(220, 155, actorZ, 1, 0.40);
  assert.deepEqual(farPlane, { dx: 0, dy: 0, intensity: 0 }, 'far dz >= 0.36 must produce zero repulsion');
});
