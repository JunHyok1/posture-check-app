import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { measured } from '../src/tracking.mjs';

// Exercise filtering and frame flow without a webcam or model download.
function runner() {
  const src = readFileSync(new URL('../src/poseRuntime.js', import.meta.url), 'utf8')
    .split('<script>')[1]
    .split('</script>')[0];
  const window = { addEventListener() {} },
    responses = [];
  const canvas = { getContext: () => ({ drawImage() {}, fillRect() {} }), toDataURL: () => 'synthetic' };
  class Image {
    width = 360;
    height = 480;
    set src(v) {
      this.onload();
    }
  }
  const globals = {
    window,
    document: { createElement: () => canvas },
    Image,
    parent: { postMessage: (data) => responses.push(data) },
    setTimeout: (fn, ms) => {
      if (!ms) fn();
    },
  };
  runInNewContext(src, globals);
  return { globals, responses };
}
function pose(front = false) {
  const l = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 1 }));
  l[7] = { x: 0.55, y: 0.25, visibility: 0.97 };
  l[8] = { ...l[7], visibility: 0.32 };
  l[0].x = 0.68;
  l[12].x = front ? 0.95 : 0.51;
  return l;
}
test('MediaPipe adapter rejects frontal, low-confidence, and missing detections', () => {
  const { globals: g } = runner();
  assert.equal(g.locate(pose(true)), null);
  assert.equal(g.locate(undefined), null);
  const low = pose();
  low[7].visibility = 0.2;
  assert.equal(g.locate(low), null);
  assert.equal(g.locate(pose()).ear[0], 0.55);
});
test('90 detector outputs are mapped to the right timestamps, as body landmarks only', async () => {
  const { globals: g, responses } = runner();
  let i = 0,
    closed = false;
  g.load = async () => ({
    detectForVideo: (_, t) => {
      assert.equal(t, Math.round(((i + 0.5) * 30000) / 90));
      const p = pose();
      if (i >= 15) {
        p[7].x = 0.65;
        p[0].x = 0.78;
      }
      const world = p.map((q) => ({ x: q.x - 0.5, y: q.y - 0.5, z: 0.1 }));
      return i++ === 10 ? { landmarks: [], worldLandmarks: [] } : { landmarks: [p], worldLandmarks: [world] };
    },
    close: () => {
      closed = true;
    },
  });
  await g.window.run({ frames: Array(90).fill('synthetic') });
  const packet = responses.at(-1);
  assert.equal(i, 90);
  assert.equal(closed, true);
  // Automatic analysis sends no image of the person.
  assert.equal(packet.pictures, undefined);
  assert.ok(!JSON.stringify(packet).includes('synthetic'));
  assert.equal(packet.points.length, 90);
  assert.equal(packet.points[10], null);
  const r = measured(packet.points, 1, null, 'mediapipe');
  assert.equal(r.tracking.angles[10], null);
  assert.equal(r.tracking.upperOnly, true);
});
