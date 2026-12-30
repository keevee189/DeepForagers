import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { buildDiverSpine, sampleSpine } from '../../ts/render/spine25d.js';

describe('spine25d procedural spine kinematics', () => {
  it('builds a 12-node spine for whale and seal and inactive identity for rigid divers', () => {
    const whaleSpine = buildDiverSpine('whale', 1.2, 1.0, 0.4, false);
    assert.equal(whaleSpine.active, true);
    assert.equal(whaleSpine.nodes.length, 12);

    const sealSpine = buildDiverSpine('seal', 0.8, 1.0, -0.3, false);
    assert.equal(sealSpine.active, true);
    assert.equal(sealSpine.nodes.length, 12);

    const penguinSpine = buildDiverSpine('penguin', 1.2, 1.0, 0.5, false);
    assert.equal(penguinSpine.active, false);
    const pt = sampleSpine(penguinSpine, 42, -12);
    assert.deepEqual(pt, { x: 42, y: -12, tangentRad: 0 });
  });

  it('keeps the anterior whale head/thorax rigid against swimming waves when turnRateRad is 0', () => {
    const s1 = buildDiverSpine('whale', 0.0, 1.0, 0, false);
    const s2 = buildDiverSpine('whale', Math.PI * 0.5, 1.0, 0, false);
    const s3 = buildDiverSpine('whale', Math.PI, 1.0, 0, false);

    // Anterior spermaceti & lung stations (lx >= -10) have zero wave displacement
    for (const lx of [76, 29, 10, -10]) {
      const p1 = sampleSpine(s1, lx, -15);
      const p2 = sampleSpine(s2, lx, -15);
      const p3 = sampleSpine(s3, lx, -15);
      assert.equal(p1.y, -15);
      assert.equal(p2.y, -15);
      assert.equal(p3.y, -15);
    }

    // Posterior lumbar/peduncle station (lx = -64) flexes significantly across opposite half-cycles
    const tail1 = sampleSpine(s1, -64, 0);
    const tail3 = sampleSpine(s3, -64, 0);
    assert.ok(Math.abs(tail1.y - tail3.y) > 2.5, 'Posterior whale spine should flex with swim phase');
  });

  it('produces C^0 continuous centerline and tangent across the rigid-to-lumbar transition', () => {
    const spine = buildDiverSpine('whale', 1.1, 1.0, 0.6, false);
    const prev = sampleSpine(spine, -9.99, 0);
    const at = sampleSpine(spine, -10.0, 0);
    const next = sampleSpine(spine, -10.01, 0);

    assert.ok(Math.abs(prev.y - at.y) < 0.01);
    assert.ok(Math.abs(next.y - at.y) < 0.01);
    assert.ok(Math.abs(prev.tangentRad - at.tangentRad) < 0.01);
    assert.ok(Math.abs(next.tangentRad - at.tangentRad) < 0.01);
  });

  it('locks X-Ray organ anchors onto the deformed spine centerline', () => {
    const spine = buildDiverSpine('whale', Math.PI * 0.5, 1.0, 0.9, false);
    const center = sampleSpine(spine, -28, 0);
    const dorsal = sampleSpine(spine, -28, -16);
    const dist = Math.hypot(dorsal.x - center.x, dorsal.y - center.y);
    assert.ok(Math.abs(dist - 16) < 1e-6, 'Normal offset must preserve exact organ-to-centerline thickness');
  });

  it('zeroes swimming wave amplitude when sleeping', () => {
    const awake = buildDiverSpine('seal', Math.PI * 0.5, 1.0, 0, false);
    const asleep = buildDiverSpine('seal', Math.PI * 0.5, 1.0, 0, true);
    const pAwake = sampleSpine(awake, -50, 0);
    const pAsleep = sampleSpine(asleep, -50, 0);
    assert.notEqual(pAwake.y, 0);
    assert.equal(pAsleep.y, 0);
  });

  it('activates 12-node spine for weddell, narwhal, beaked_whale, and bluefin_tuna while keeping leatherback exempt', () => {
    for (const species of ['weddell', 'narwhal', 'beaked_whale', 'bluefin_tuna'] as const) {
      const spine = buildDiverSpine(species, 1.1, 1.0, 0.3, false);
      assert.equal(spine.active, true, `${species} should have an active spine`);
      assert.equal(spine.nodes.length, 12);

      // Anterior rigid check with turnRateRad = 0
      const s0 = buildDiverSpine(species, 0, 1.0, 0, false);
      const sPi = buildDiverSpine(species, Math.PI, 1.0, 0, false);
      assert.equal(sampleSpine(s0, 20, -5).y, -5);
      assert.equal(sampleSpine(sPi, 20, -5).y, -5);

      // Posterior tail station flexes across half-cycles
      const tail0 = sampleSpine(s0, spine.tailLx, 0);
      const tailPi = sampleSpine(sPi, spine.tailLx, 0);
      assert.ok(Math.abs(tail0.y - tailPi.y) > 1.5, `${species} posterior spine should flex`);
    }

    const leatherback = buildDiverSpine('leatherback', 1.2, 1.0, 0.5, false);
    assert.equal(leatherback.active, false);
    assert.deepEqual(sampleSpine(leatherback, -30, 8), { x: -30, y: 8, tangentRad: 0 });
  });
});
