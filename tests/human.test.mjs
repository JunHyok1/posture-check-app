import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const glb = readFileSync(new URL('../assets/Human.glb', import.meta.url));
const doc = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)));
test('the future viewer ships one dressed, rigged character and an age morph', () => {
  assert.equal(glb.readUInt32LE(8), glb.length);
  assert.equal(doc.skins.length, 1);
  assert.equal(doc.skins[0].joints.length, 52);
  for (const name of ['Skin', 'Hair', 'Brow', 'Eyes', 'Fabric', 'Shoes']) {
    const node = doc.nodes.find((n) => n.name === name);
    assert.equal(node.skin, 0);
    const prim = doc.meshes[node.mesh].primitives[0];
    const count = doc.accessors[prim.attributes.POSITION].count;
    for (const attr of ['NORMAL', 'TEXCOORD_0', 'JOINTS_0', 'WEIGHTS_0'])
      assert.equal(doc.accessors[prim.attributes[attr]].count, count);
    if (name !== 'Skin') continue;
    const mat = doc.materials[prim.material];
    assert.notEqual(mat.extras.ageTexture, mat.pbrMetallicRoughness.baseColorTexture.index);
    assert.ok(doc.images[doc.textures[mat.extras.ageTexture].source]);
    for (const key of ['POSITION', 'NORMAL']) assert.equal(doc.accessors[prim.targets[0][key]].count, count);
  }
  assert.ok(
    readFileSync(new URL('../src/threeBundle.js', import.meta.url), 'utf8').includes(glb.toString('base64')),
  );
});
