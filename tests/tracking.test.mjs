import test from 'node:test';
import assert from 'node:assert/strict';
import { sampleCount, motion, compare, measured } from '../src/tracking.mjs';
const profile = { ear: [0.57, 0.26], nose: [0.69, 0.27], shoulder: [0.5, 0.44], hip: [0.45, 0.88] };
const seq = (p) => Array.from({ length: sampleCount }, () => ({ ...p }));
const mirror = (p) => Object.fromEntries(Object.entries(p).map(([k, [x, y]]) => [k, [1 - x, y]]));
test('Suggested alignment scores the first capture and a custom target changes only later scores', () => {
  const goal = { neck: 16, torso: 5 };
  const base = measured(seq(profile), 21, null, 'mediapipe');
  const next = measured(seq(mirror(profile)), 22, goal, 'mediapipe');
  assert.equal(base.referenceId, '0:0');
  assert.ok(base.score < 100);
  assert.equal(next.referenceId, '16:5');
  assert.equal(next.score, 100);
  assert.equal(next.compared, 30);
  assert.equal(next.tracking.direction, -1);
  assert.deepEqual(next.tracking.tracks, base.tracking.tracks);
  assert.deepEqual(next.typical, [16, 5]);
});
test('Upper-body capture ignores unreliable hips and legs and rejects a one-frame spike', () => {
  const partial = seq({ ...profile, hip: null });
  for (let i = 0; i < 16; i++) partial[i].hip = [0.27, 0.9];
  partial[40].ear = [0.42, 0.26];
  partial[40].knee = [9, -53];
  const m = motion(partial);
  assert.ok(m.upperOnly);
  assert.ok(m.angles.every((a) => a[2] === null));
  assert.deepEqual(m.tracks[40], m.tracks[0]);
  assert.ok(m.tracks.every((t) => t.lean === 0.06));
  assert.equal(compare(m.angles, motion(seq(profile)).angles).score, 100);
});
test('Gaps are for display only. Incomplete or reversed observations do not earn points', () => {
  const s = seq(profile);
  s.fill(null, 15, 30);
  s[43] = mirror(profile);
  const m = motion(s);
  assert.ok(m.tracks.every((t) => Object.values(t).every(Number.isFinite)));
  assert.equal(m.angles[43], null);
  const c = compare(m.angles, motion(seq(profile)).angles);
  assert.equal(c.compared, 25);
  assert.equal(c.series[24], null);
  s.fill(null, 5, 40);
  assert.equal(motion(s), null);
  assert.equal(measured(s.slice(5), 1, null, 'manual'), null);
});
test('Cosine similarity is paired by time and joint, with at least half the clip in common', () => {
  const a = [[0, 0, null], [0, null, null], null, null];
  const b = [[Math.PI / 2, 0, 1], [Math.PI / 3, 1, 1], [0], null];
  assert.deepEqual(compare(a, b), { score: 50, series: [0.5, 0.5, null, null], compared: 15 });
  b[0] = null;
  assert.equal(compare(a, b), null);
});
test('An unseen torso never affects the score, arms only animate when stable and visible', () => {
  const points = seq({
    ...profile,
    hip: null,
    left: [
      [0.5, 0.44],
      [0.51, 0.67],
      [0.75, 0.64],
    ],
  });
  const first = measured(points, 30, { neck: 16, torso: -15 }, 'mediapipe');
  assert.equal(first.score, 100);
  assert.deepEqual(first.typical, [16, null]);
  assert.deepEqual(first.tracking.arms, ['left']);
  const second = measured(points, 31, { neck: -10, torso: 30 }, 'mediapipe');
  assert.equal(second.score, 90);
  assert.equal(first.score, 100);
  for (let i = 0; i < 40; i++) points[i].left = null;
  assert.deepEqual(motion(points).arms, []);
});
