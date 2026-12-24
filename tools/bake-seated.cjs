// Run after importing the MPFB skin. Keep the inverse bind matrices of the standing base.
const fs = require('node:fs'),
  path = require('node:path');
const T = require(require.resolve('three', { paths: [process.cwd(), __dirname] }));
const { seatedRig, zero } = require('./seatedRig.cjs');
const file = path.join(__dirname, '../assets/Mannequin.glb');
const src = fs.readFileSync(file),
  end = 20 + src.readUInt32LE(12);
const doc = JSON.parse(src.subarray(20, end));
if (doc.animations.some((a) => a.name === 'PostureShift'))
  throw Error('Already seated. Reimport the raw mesh before baking.');
const root = new T.Group(),
  rig = {};
for (const node of doc.nodes) {
  if (node.mesh != null) continue;
  const b = (rig[node.name] = new T.Bone());
  b.position.fromArray(node.translation);
}
for (const node of doc.nodes) for (const c of node.children || []) rig[node.name].add(rig[doc.nodes[c].name]);
root.add(rig.Hips);
const { articulate } = seatedRig(T, rig, root, undefined, { animateLegs: true });
articulate(zero);
for (const node of doc.nodes) {
  const b = rig[node.name];
  if (!b) continue;
  node.translation = b.position.toArray();
  node.rotation = b.quaternion.normalize().toArray();
}
let data = src.subarray(end + 8);
function add(values, type, count, bounds = {}) {
  const bytes = Buffer.from(new Float32Array(values).buffer);
  const view = doc.bufferViews.push({ buffer: 0, byteOffset: data.length, byteLength: bytes.length }) - 1;
  data = Buffer.concat([data, bytes]);
  return doc.accessors.push({ bufferView: view, componentType: 5126, type, count, ...bounds }) - 1;
}
const track = (name, fn) => {
  const anim = { name, samplers: [], channels: [] },
    n = 33;
  const time = Array.from({ length: n }, (_, i) => (4 * i) / (n - 1));
  const input = add(time, 'SCALAR', n, { min: [0], max: [4] });
  const frames = time.map((t) => {
    articulate({ ...zero, ...fn(t) });
    return doc.nodes.map((node) => rig[node.name]?.quaternion.clone().normalize().toArray());
  });
  for (const i of doc.skins[0].joints) {
    const keys = frames.map((f) => f[i]);
    if (keys.every((q) => q.every((v, k) => Math.abs(v - keys[0][k]) < 1e-6))) continue;
    anim.channels.push({ sampler: anim.samplers.length, target: { node: i, path: 'rotation' } });
    anim.samplers.push({ input, output: add(keys.flat(), 'VEC4', n), interpolation: 'LINEAR' });
  }
  return anim;
};
doc.animations = [
  track('PostureShift', (t) => {
    const f = (1 - Math.cos((Math.PI * t) / 2)) / 2;
    return { lean: 0.26 * f, drop: 0.37 * f, shoulder: 0.09 * f, knee: 0.075 * f };
  }),
  track('NeckTurn', (t) => ({ turn: 0.83 * Math.sin((Math.PI * t) / 2) })),
];
doc.buffers[0].byteLength = data.length;
const json = Buffer.from(JSON.stringify(doc));
const padded = Buffer.alloc(Math.ceil(json.length / 4) * 4, 32);
json.copy(padded);
const header = Buffer.alloc(20),
  binary = Buffer.alloc(8);
header.write('glTF');
header.writeUInt32LE(2, 4);
header.writeUInt32LE(28 + padded.length + data.length, 8);
header.writeUInt32LE(padded.length, 12);
header.write('JSON', 16);
binary.writeUInt32LE(data.length);
binary.write('BIN', 4);
fs.writeFileSync(file, Buffer.concat([header, padded, binary, data]));
