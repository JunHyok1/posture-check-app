import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

// The seated pelvis is the origin of the workstation. All distances are in metres.
export function makeRoom(scene) {
  const group = new T.Group();
  scene.add(group);
  const mats = new Map();
  function mat(c) {
    if (!mats.has(c)) mats.set(c, new T.MeshStandardMaterial({ color: c, roughness: 0.87 }));
    return mats.get(c);
  }
  function obj(parent, geo, c, x, y, z) {
    const m = new T.Mesh(geo, mat(c));
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    parent.add(m);
    return m;
  }
  const box = (p, c, x, y, z, w, h, d, r = 0.014) =>
    obj(
      p,
      r ? new RoundedBoxGeometry(w, h, d, 2, Math.min(w / 2, h / 2, d / 2, r)) : new T.BoxGeometry(w, h, d),
      c,
      x,
      y,
      z,
    );
  const round = (p, c, x, y, z, r, h, b = r) => obj(p, new T.CylinderGeometry(r, b, h, 32), c, x, y, z);
  const wood = 0xd99758,
    maple = 0xffcd8d,
    cream = 0xfff4d9,
    dark = 0x3c4d64;
  box(group, 0xb17646, 0, -0.115, 0, 3.23, 0.2, 3.23, 0.068);
  for (let i = 0; i < 14; i++) {
    const x = -1.49 + i * 0.229;
    const tint = [0xf4c991, 0xefbc85, 0xffd49f, 0xf3c18f][i % 4];
    const split = [-0.48, 0.74, 0.03][i % 3];
    box(group, tint, x, -0.018, (-1.6 + split) / 2, 0.227, 0.04, 1.596 + split, 0.006);
    box(group, tint, x, -0.018, (1.6 + split) / 2, 0.227, 0.04, 1.596 - split, 0.006);
  }
  // Woven oval rug.
  for (const [r, y, c] of [
    [1.15, 0.008, 0x4d948d],
    [1.09, 0.012, 0xc6ebd7],
    [1.063, 0.016, 0x76b8ab],
  ]) {
    const rug = round(group, c, 0, y, 0.04, r, 0.008);
    rug.scale.x = 0.81;
  }
  // Pull the chair and the seated person closer by translating the whole desk relative to them.
  const desk = new T.Group();
  group.add(desk);
  desk.position.set(0, -0.036, -0.315);
  // Desk with rounded edges, keyboard, monitor, notebook and ceramic cup.
  box(desk, maple, 0, 0.733, 0.88, 1.5, 0.085, 0.64, 0.036);
  box(desk, wood, 0, 0.661, 1.08, 1.35, 0.1, 0.07);
  for (const x of [-0.65, 0.65])
    for (const z of [0.65, 1.09]) box(desk, wood, x, 0.35, z, 0.082, 0.69, 0.082, 0.017);
  box(desk, 0x47536b, 0, 0.795, 1, 0.27, 0.034, 0.16);
  box(desk, dark, 0, 0.914, 1, 0.055, 0.25, 0.045);
  box(desk, 0x33435b, 0, 1.129, 1, 0.646, 0.398, 0.057, 0.028);
  box(desk, 0x9bc4ec, 0, 1.129, 0.969, 0.593, 0.342, 0.016);
  box(desk, 0xdfedff, 0, 1.154, 0.958, 0.465, 0.23, 0.01);
  for (let i = 0; i < 3; i++) box(desk, 0x83a8db, -0.05, 1.2 - i * 0.054, 0.95, 0.28, 0.016, 0.006);
  box(desk, cream, 0, 0.797, 0.72, 0.425, 0.025, 0.145);
  for (let i = 0; i < 4; i++) box(desk, 0xa7b3c0, 0, 0.812, 0.67 + 0.03 * i, 0.384, 0.003, 0.012, 0);
  box(desk, 0xf08a57, -0.51, 0.79, 1.035, 0.265, 0.027, 0.296).rotation.y = 0.12;
  round(desk, cream, -0.51, 0.883, 1.04, 0.068, 0.146, 0.056);
  round(desk, 0x835632, -0.51, 0.957, 1.04, 0.057, 0.004);
  obj(desk, new T.TorusGeometry(0.047, 0.012, 8, 20), cream, -0.572, 0.882, 1.04);
  // The desk holds the only plant.
  function plant(g, x, y, z, s) {
    round(g, 0xe48652, x, y + s * 0.14, z, s * 0.19, s * 0.28, s * 0.144);
    round(g, 0xffaf72, x, y + s * 0.274, z, s * 0.211, s * 0.057);
    round(g, 0x705445, x, y + s * 0.307, z, s * 0.18, 0.008);
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4;
      const leaf = obj(
        g,
        new T.SphereGeometry(1, 14, 10),
        [0x46946c, 0x80b956, 0x397765][i % 3],
        x + Math.sin(a) * s * 0.13,
        y + s * (0.46 + 0.045 * (i % 3)),
        z + Math.cos(a) * s * 0.13,
      );
      leaf.scale.set(0.085 * s, s * (0.23 + 0.05 * (i % 3)), s * 0.067);
      leaf.rotation.set(Math.cos(a) * 0.57, a * 0.12, -Math.sin(a) * 0.66);
    }
  }
  plant(desk, 0.53, 0.78, 0.835, 0.39);
  const cabinet = new T.Group();
  group.add(cabinet);
  box(cabinet, wood, 0.94, 0.345, -1.2, 0.91, 0.68, 0.5, 0.045);
  for (const y of [0.209, 0.503]) {
    box(cabinet, maple, 0.94, y, -0.944, 0.825, 0.262, 0.045);
    round(cabinet, 0x995d3b, 0.94, y, -0.907, 0.035, 0.047).rotation.x = Math.PI / 2;
  }
  // A longer cushion supports the thighs. Leave room for both heels between the front legs.
  box(group, 0xaa6e43, 0, 0.395, 0.099, 0.47, 0.068, 0.447, 0.031);
  box(group, 0xe9a054, 0, 0.433, 0.099, 0.46, 0.048, 0.44, 0.023);
  const rest = new T.Group();
  rest.position.set(0, 0.434, -0.115);
  group.add(rest);
  for (const x of [-0.208, 0.208]) {
    for (const z of [-0.088, 0.284]) box(group, wood, x * 1.06, 0.197, z, 0.04, 0.372, 0.046, 0.012);
    box(rest, wood, x, 0.207, -0.011, 0.041, 0.473, 0.038, 0.012);
  }
  box(rest, maple, 0, 0.392, -0.016, 0.466, 0.28, 0.056, 0.027);
  box(rest, 0xe9a054, 0, 0.391, 0.023, 0.396, 0.232, 0.034, 0.017);
  return {
    group,
    keyboard: { y: desk.position.y + 0.814, z: desk.position.z + 0.72 },
    orient(yaw, lean) {
      cabinet.visible = Math.cos(yaw) > 0.055;
      rest.rotation.x = Math.min(0, lean) * 0.76 - 0.036;
    },
  };
}
