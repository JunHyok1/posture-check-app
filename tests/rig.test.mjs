import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const glb = readFileSync(new URL('../assets/Mannequin.glb', import.meta.url));
const end = 20 + glb.readUInt32LE(12);
const doc = JSON.parse(glb.subarray(20, end));
const primitive = doc.meshes[0].primitives[0];
function buffer(id) {
  const accessor = doc.accessors[id],
    v = doc.bufferViews[accessor.bufferView];
  const T = { 5121: Uint8Array, 5123: Uint16Array, 5126: Float32Array }[accessor.componentType];
  return new T(glb.buffer, glb.byteOffset + end + 8 + v.byteOffset, v.byteLength / T.BYTES_PER_ELEMENT);
}
test('the shipped renderer embeds the current GLB with a single skinned surface', () => {
  assert.equal(glb.toString('ascii', 0, 4), 'glTF');
  assert.equal(glb.readUInt32LE(4), 2);
  assert.equal(glb.readUInt32LE(8), glb.length);
  assert.equal(doc.meshes.length, 1);
  assert.equal(doc.meshes[0].primitives.length, 1);
  assert.equal(doc.skins.length, 1);
  assert.ok(
    readFileSync(new URL('../src/threeBundle.js', import.meta.url), 'utf8').includes(glb.toString('base64')),
  );
  const count = doc.accessors[primitive.attributes.POSITION].count;
  assert.ok(count > 50000);
  const parent = Uint32Array.from({ length: count }, (_, i) => i);
  function root(i) {
    while (parent[i] !== i) {
      parent[i] = parent[parent[i]];
      i = parent[i];
    }
    return i;
  }
  const idx = buffer(primitive.indices);
  for (let i = 0; i < idx.length; i += 3) {
    const [a, b, c] = idx.subarray(i, i + 3);
    assert.ok(Math.max(a, b, c) < count);
    parent[root(b)] = root(a);
    parent[root(c)] = root(a);
  }
  for (let i = 0; i < count; i++) assert.equal(root(i), root(0));
});
test('weights sum to one and reference real joints, clips preserve limb lengths', () => {
  const names = doc.skins[0].joints.map((i) => doc.nodes[i].name);
  assert.equal(names.length, 52);
  const joint = buffer(primitive.attributes.JOINTS_0),
    weights = buffer(primitive.attributes.WEIGHTS_0);
  assert.equal(joint.length, weights.length);
  for (let i = 0; i < joint.length; i += 4) {
    let sum = 0;
    for (let j = i; j < i + 4; j++) {
      assert.ok(weights[j] >= 0 && joint[j] < names.length);
      sum += weights[j];
    }
    assert.ok(Math.abs(1 - sum) < 1e-5);
  }
  assert.deepEqual(
    doc.animations.map((a) => a.name),
    ['PostureShift', 'NeckTurn'],
  );
  const animated = new Set();
  for (const a of doc.animations)
    for (const channel of a.channels) {
      assert.equal(channel.target.path, 'rotation');
      animated.add(doc.nodes[channel.target.node].name);
      const sampler = a.samplers[channel.sampler],
        q = buffer(sampler.output);
      assert.equal(q.length, 4 * buffer(sampler.input).length);
      for (let i = 0; i < q.length; i += 4)
        assert.ok(Math.abs(1 - Math.hypot(...q.subarray(i, i + 4))) < 1e-5);
    }
  for (const name of [
    'Hips',
    'Spine',
    'Head',
    'Neck',
    'LeftShoulder',
    'RightShoulder',
    'RightLeg',
    'LeftLeg',
  ])
    assert.ok(animated.has(name), name);
});
