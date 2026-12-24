import test from 'node:test';
import assert from 'node:assert/strict';
import { angle, summarize, previous, trend, recordTimestamp, DAY } from '../src/model.mjs';
const base = { ear: [0.5, 0.25], shoulder: [0.5, 0.5] },
  low = { ...base, ear: [5 / 6, 0.25] };
test('pixel aspect, missing and invalid points', () => {
  assert.equal(angle(low), 45);
  assert.equal(angle(base), 90);
  assert.equal(angle(null), null);
  assert.equal(angle({ ...low, ear: [0.3, 0.9] }), null);
});
test('score and persistent dips ignore gaps', () => {
  const p = Array(30).fill(base);
  p.fill(low, 5, 8);
  p[8] = null;
  p[9] = low;
  p.fill(low, 25);
  const r = summarize(p, 1, 'auto');
  assert.deepEqual(r.spans, [
    [6, 8],
    [26, 30],
  ]);
  assert.equal(r.valid, 29);
  assert.equal(r.first, 90);
  assert.equal(r.last, 45);
  assert.equal(r.score, 69);
});
test('insufficient samples never produce scores', () => {
  for (const [s, e] of [
    [0, 3],
    [5, 16],
    [27, 30],
  ])
    assert.equal(summarize(Array(30).fill(base).fill(null, s, e)), null);
});
test('at least 24h between measurements in trend', () => {
  const rows = [2 * DAY, DAY + 1, DAY, 0].map((created) => ({ created }));
  assert.equal(previous(rows, rows[0]), rows[2]);
  assert.deepEqual(trend(rows), [rows[3], rows[2], rows[0]]);
  assert.equal(previous(rows, rows[3]), undefined);
});

import { fillPoses, joints } from '../src/model.mjs';
test('pose gaps are filled from neighbours and lone detections are rejected', () => {
  const frame = (v) => Array(joints.length * 3).fill(v);
  assert.equal(fillPoses([frame(0), null, null]), null);
  const out = fillPoses([null, frame(0), null, frame(2), null]);
  assert.equal(out.length, 5);
  assert.ok(out.every((p) => p.length === joints.length * 3));
  // Before the first detection holds it, the gap interpolates, smoothing keeps order.
  assert.deepEqual(
    out.map((p) => p[0]),
    [0, 0.25, 1, 1.75, 2],
  );
});

import { lean, heat } from '../src/model.mjs';
test('upper body lean is signed toward the face and heat rises with the change', () => {
  const frame = (dx) => {
    const f = Array(joints.length * 3).fill(0);
    const set = (i, x, y, z) => f.splice(3 * i, 3, x, y, z);
    set(0, 0.1 + dx, 0.6, 0); // nose ahead (+x)
    set(3, dx, 0.5, -0.15);
    set(4, dx, 0.5, 0.15);
    set(9, 0, 0, -0.1);
    set(10, 0, 0, 0.1);
    return f;
  };
  assert.equal(lean(frame(0)), 0);
  assert.equal(lean(frame(0.5 * Math.tan(Math.PI / 12))), 15);
  const poses = [0, 0, 0, 0, 0, 0.5 * Math.tan(Math.PI / 12)].map(frame);
  const record = { first: 80, angles: [80, 80, null, 80, 80, 66] };
  const h = heat(record, poses);
  assert.deepEqual(h.neck, [0, 0, 0, 0, 0, 1]);
  assert.deepEqual(h.back, [0, 0, 0, 0, 0, 1]);
  assert.deepEqual(h.peak, { neck: 14, back: 15 });
});

test('feedback is in plain words, without angles', async () => {
  const { insights, verdict, headline } = await import('../src/model.mjs');
  const angles = Array.from({ length: 30 }, (_, i) => (i < 15 ? 90 : 76));
  const r = { angles, first: 90, last: 76, spans: [[16, 30]], score: 50 };
  const found = insights(r);
  assert.equal(found.neck.level, 2);
  assert.equal(found.neck.title, '고개가 앞으로 숙여졌어요');
  assert.equal(headline(r), '고개가 앞으로 숙여졌어요');
  assert.doesNotMatch(JSON.stringify(found) + verdict(50), /°/);
  const steady = { angles: Array(30).fill(88), first: 88, last: 88, spans: [], score: 100 };
  assert.equal(headline(steady), '자세를 잘 유지했어요');
  assert.equal(verdict(100), '30초 내내 바른 자세를 잘 유지했어요.');
});

test('pain map: forward head hurts the neck and puts shoulders and upper back at risk', async () => {
  const { painMap } = await import('../src/model.mjs');
  const angles = Array.from({ length: 30 }, (_, i) => (i < 15 ? 90 : 76));
  assert.deepEqual(painMap({ angles, first: 90, last: 76, spans: [[16, 30]], score: 50 }), {
    neck: 2,
    shoulders: 1,
    upperBack: 1,
    lowerBack: 0,
  });
  assert.deepEqual(painMap({ angles: Array(30).fill(88), first: 88, last: 88, spans: [], score: 100 }), {
    neck: 0,
    shoulders: 0,
    upperBack: 0,
    lowerBack: 0,
  });
});

test('profile changes the tip and marks sore areas', async () => {
  const { insights } = await import('../src/model.mjs');
  const angles = Array.from({ length: 30 }, (_, i) => (i < 15 ? 90 : 76));
  const r = { angles, first: 90, last: 76, spans: [[16, 30]], score: 50 };
  const i = insights(r, { desk: 'laptop', pain: ['목'] });
  assert.match(i.neck.tip, /노트북/);
  assert.equal(i.neck.sore, true);
  assert.equal(insights(r).neck.sore, false);
});

test('home and the future illustration share a tracked pose and reject missing samples', async () => {
  const { featuredPose, joints } = await import('../src/model.mjs');
  const pose = Array(joints.length * 3).fill(0);
  pose[10] = pose[13] = 0.5;
  pose[0] = 0.2;
  assert.equal(featuredPose(undefined), null);
  assert.equal(featuredPose({ angles: [66, 64], pose: [pose, null] }), null);
  const r = {
    first: 60,
    angles: [60, 60, 60, 60, 60, 47, 35],
    pose: [pose, pose, pose, pose, pose, pose, null],
  };
  const chosen = featuredPose(r);
  assert.equal(chosen.start, 5);
  assert.equal(chosen.poses.length, 7);
  assert.equal(r.pose[6], null);
});

test('record list separates local date from time, including midnight', () => {
  assert.deepEqual(recordTimestamp(new Date(2026, 0, 9, 0, 5).getTime()), {
    date: '2026.01.09',
    time: '00:05',
  });
});
