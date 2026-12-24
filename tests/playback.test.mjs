import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import solver from '../tools/seatedRig.cjs';

const T = createRequire(import.meta.url)('three');
const glb = readFileSync(new URL('../assets/Mannequin.glb', import.meta.url));
const doc = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)));

function playbackRig(keyboard) {
  const root = new T.Group();
  const rig = {};
  for (const node of doc.nodes) {
    if (node.mesh != null) continue;
    const bone = (rig[node.name] = new T.Bone());
    bone.position.fromArray(node.translation);
    if (node.rotation) bone.quaternion.fromArray(node.rotation);
  }
  for (const node of doc.nodes)
    for (const child of node.children ?? []) rig[node.name].add(rig[doc.nodes[child].name]);
  root.add(rig.Hips);
  if (keyboard) root.position.y = 0.021;
  const feet = [new T.Object3D(), new T.Object3D()];
  const { articulate } = solver.seatedRig(T, rig, root, feet);
  const lower = Object.keys(rig).filter((name) => /Hips|Leg|Foot|Toe/.test(name));
  assert.ok(lower.length >= 7);
  return (state, tracked) => {
    articulate({ ...solver.zero, ...state }, tracked, ['left', 'right'], keyboard);
    return {
      legs: lower.map((name) => rig[name].matrixWorld.toArray()),
      shadows: feet.map((f) => f.position.toArray()),
      head: rig.Head.matrixWorld.toArray(),
    };
  };
}

for (const [mode, keyboard] of [['review', null], ['home', { y: 0.814, z: 0.72 }]]) {
  test(mode + ' keeps hips, knees and feet fixed during new and legacy playback', () => {
    const render = playbackRig(keyboard);
    const rest = render({}, true);
    for (const tracked of [true, false]) {
      for (const lean of [0.59, -0.27, 0.13, 0.4, 0]) {
        const pose = render({
          lean, knee: lean * 0.36, tilt: 0.05, shoulder: 0.08, drop: 0.23, nod: 0.2,
          leftArm: lean, rightFore: -lean,
        }, tracked);
        assert.deepEqual(pose.legs, rest.legs);
        assert.deepEqual(pose.shadows, rest.shadows);
        assert.notDeepEqual(pose.head, rest.head);
      }
    }
  });
}
