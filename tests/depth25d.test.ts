import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeCreatureDepth,
  computeRollForeshortening,
  createBioCloudParticles,
  createDepthSnowField,
  depthHazeAlpha,
  projectCreatureScreenX,
  projectZ,
} from '../ts/render/depth25d.js';

test('projectZ: foreground z < 0 magnifies, background z > 0 shrinks, and extreme negative z clamps safely', () => {
  assert.equal(projectZ(0), 1);
  assert.ok(projectZ(-0.35) > 1.3, 'foreground particle should scale above 1');
  assert.ok(projectZ(1.0) === 0.5, 'z = focal should halve scale');
  assert.ok(projectZ(2.0) < 0.4, 'distant particle should shrink');
  assert.equal(projectZ(-100), 4, 'extreme negative z must clamp denominator to 0.25');
});

test('depthHazeAlpha: fades monotonically from nearAlpha to farAlpha and clamps bounds', () => {
  const near = depthHazeAlpha(0, 0.72, 0.14);
  const mid = depthHazeAlpha(1.1, 0.72, 0.14);
  const far = depthHazeAlpha(2.2, 0.72, 0.14);
  const beyond = depthHazeAlpha(10, 0.72, 0.14);

  assert.equal(near, 0.72);
  assert.ok(mid < near && mid > far);
  assert.equal(far, 0.14);
  assert.equal(beyond, 0.14);
});

test('computeRollForeshortening: identity at 0 rad and bounded foreshortening across full 360° roll', () => {
  const flat = computeRollForeshortening(0);
  assert.equal(flat.scaleY, 1);
  assert.equal(flat.lightShift, 0);

  const quarter = computeRollForeshortening(Math.PI / 2);
  assert.ok(Math.abs(quarter.scaleY - 0.86) < 1e-9);
  assert.ok(Math.abs(quarter.lightShift - 0.16) < 1e-9);

  const inverted = computeRollForeshortening(Math.PI);
  assert.ok(Math.abs(inverted.scaleY - 1) < 1e-9);
});

test('createDepthSnowField: deterministic split of foreground (z < 0) and background (z > 0) particles', () => {
  const a = createDepthSnowField(100, 0.15);
  const b = createDepthSnowField(100, 0.15);
  assert.deepEqual(a, b, 'snow field must be deterministic');
  assert.equal(a.length, 100);

  const fg = a.filter((p) => p.fg);
  const bg = a.filter((p) => !p.fg);
  assert.equal(fg.length, 15);
  assert.equal(bg.length, 85);
  assert.ok(fg.every((p) => p.z < 0 && p.size >= 14), 'all foreground bokeh particles have z < 0');
  assert.ok(bg.every((p) => p.z > 0 && p.size < 5), 'all background snow particles have z > 0');
});

test('createBioCloudParticles: spans both back (zOff >= 0) and front (zOff < 0) depth layers', () => {
  const cloud = createBioCloudParticles(38);
  assert.equal(cloud.length, 38);
  const front = cloud.filter((p) => p.zOff < 0);
  const back = cloud.filter((p) => p.zOff >= 0);
  assert.ok(front.length > 10, 'must have front bloom layer');
  assert.ok(back.length > 10, 'must have back bloom layer');
});

test('computeCreatureDepth: large wildlife never enters foreground; small wildlife spans far/mid/front', () => {
  for (let uid = 1; uid <= 60; uid++) {
    const orca = computeCreatureDepth(uid, 42, 'orca');
    assert.equal(orca.foreground, false, 'orca must never block hero in foreground');
    assert.ok(orca.z > 0 && orca.scale <= 1 && orca.alpha >= 0.55);
  }

  let fgCount = 0;
  let farCount = 0;
  for (let uid = 1; uid <= 120; uid++) {
    const krill = computeCreatureDepth(uid, 16, 'krill');
    if (krill.foreground) {
      fgCount++;
      assert.ok(krill.z < 0 && krill.scale > 1);
    } else if (krill.z >= 0.34) {
      farCount++;
      assert.ok(krill.scale < 0.76 && krill.alpha <= 0.85);
    }
  }
  assert.ok(fgCount > 10, 'some small wildlife should pass in front of hero');
  assert.ok(farCount > 20, 'some small wildlife should recede into far haze');
});

test('projectCreatureScreenX: center is invariant and far creatures parallax less than near ones', () => {
  assert.equal(projectCreatureScreenX(640, 0, 1280, 0.5), 640);
  const farX = projectCreatureScreenX(900, 0, 1280, 0.55);
  const nearX = projectCreatureScreenX(900, 0, 1280, 1.15);
  assert.ok(farX < 900 && nearX > 900, 'far should compress toward center, near should expand outward');
});
