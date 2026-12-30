// The offline GLB clips and live renderer share one solver.
const zero = {
  lean: 0,
  drop: 0,
  shoulder: 0,
  tilt: 0,
  knee: 0,
  turn: 0,
  lift: 0,
  roll: 0,
  nod: 0,
  leftArm: 0,
  rightArm: 0,
  leftFore: 0,
  rightFore: 0,
};
function seatedRig(T, rig, root, feet, { clothed = false, animateLegs = false } = {}) {
  const V = (...a) => new T.Vector3(...a),
    Q = () => new T.Quaternion(),
    clamp = T.MathUtils.clamp;
  const rest = Object.fromEntries(Object.keys(rig).map((n) => [n, rig[n].position.clone()]));
  const world = (n) => rig[n].getWorldPosition(V());
  function globalRotation(name, q) {
    const joint = rig[name];
    joint.quaternion.copy(joint.parent.getWorldQuaternion(Q()).invert().multiply(q));
  }
  function aim(name, next, direction, twist = 0) {
    const axis = direction.clone().normalize();
    const q = Q().setFromUnitVectors(rest[next].clone().normalize(), axis);
    if (twist) q.premultiply(Q().setFromAxisAngle(axis, twist));
    globalRotation(name, q);
  }

  // Tracking changes only bone rotations. All rest lengths and bilateral anchors stay fixed.
  function articulate(state, tracked = false, arms = [], keyboard = null, idle = null) {
    // Only the idle room passes an elapsed time. Leave recorded arms untouched.
    const phase = idle == null ? 0 : idle % 17;
    const scratch = T.MathUtils.smoothstep(phase, 7, 7.9) * (1 - T.MathUtils.smoothstep(phase, 9.4, 10.3));
    const rub = Math.sin((phase - 7.9) * Math.PI * 4);
    const { lean, drop, shoulder, tilt, knee, turn, lift, roll, nod = 0 } = state;
    // Only the offline demo clip animates the pelvis. In playback its share of
    // the torso angle belongs to the lumbar spine, keeping both hip sockets fixed.
    const basePitch = clamp(lean * 0.19, -0.05, 0.1);
    rig.Hips.position.set(0, 0.566, 0);
    rig.Hips.rotation.set(animateLegs ? basePitch : 0, 0, 0);
    rig.Spine.rotation.set(lean * 0.23 + (animateLegs ? 0 : basePitch), 0, tilt * 0.2);
    rig.Spine1.rotation.set(lean * 0.28, 0, tilt * 0.35);
    const bend = tracked ? drop * 0.49 : 0;
    rig.Spine2.rotation.set(lean * 0.3 + bend, 0, tilt * 0.45);
    rig.Neck.rotation.set((tracked ? 0 : 0.09) + drop * 0.8 - bend * 0.52, turn * 0.33, 0);
    // A nose/ear angle is in camera space. Remove inherited spine and neck rotation before applying it.
    const headPitch = tracked
      ? clamp(nod - basePitch - lean * 0.81 - bend * 0.48 - drop * 0.8, -0.78, 0.74)
      : -0.08 - lean * 0.63 - drop * 0.36;
    rig.Head.rotation.set(headPitch, turn * 0.67, 0);
    for (const [i, prefix] of ['Left', 'Right'].entries()) {
      const sign = i === 0 ? 1 : -1;
      const arm = prefix + 'Arm',
        elbow = prefix + 'ForeArm',
        hand = prefix + 'Hand',
        hip = prefix + 'UpLeg',
        shin = prefix + 'Leg',
        ankle = prefix + 'Foot';
      rig[prefix + 'Shoulder'].rotation.set(0, -sign * (0.05 + shoulder + roll), sign * (0.045 + lift));
      const a = world(hip),
        h = a.y - 0.496;
      const length = rest[shin].length();
      aim(hip, shin, V(sign * 0.023, -h, Math.sqrt(Math.max(0.01, length * length - h * h))));
      // In the room, solve the seated shin angle from the rug and ankle height.
      const kn = world(shin);
      const lower = rest[ankle].length();
      const rise = clamp(kn.y - 0.091, 0, lower);
      const tuck = Math.sqrt(Math.max(0, lower * lower - rise * rise));
      aim(shin, ankle, keyboard ? V(0, -rise, -tuck) : V(sign * 0.008, -1, 0.014 + (animateLegs ? knee : 0)));
      globalRotation(ankle, Q().setFromAxisAngle(V(0, 1, 0), sign * 0.085));
      const ft = world(ankle);
      feet?.[i].position.set(ft.x, keyboard ? 0.021 : 0.002, ft.z + 0.062);
      const sh = world(arm);
      const reachHead = i === 1 ? scratch : 0;
      const beat = (idle ?? 0) * 6 + (i * Math.PI) / 2;
      const tap = idle == null ? 0 : (1 - scratch) * Math.sin(beat) ** 4;
      // As the shoulder moves forward, shorten the reach to keep the elbow clear of the desk edge.
      const reach = keyboard ? keyboard.z - 0.102 - clamp((sh.z - 0.075) * 0.22, 0, 0.037) : 0;
      const wrist = keyboard
        ? V(sign * 0.115, keyboard.y + 0.053 + 0.009 * tap, Math.min(reach, keyboard.z - 0.118))
        : V(sign * 0.139, kn.y + (clothed ? 0.152 : 0.148), kn.z - 0.175);
      const L1 = rest[elbow].length(),
        L2 = rest[hand].length();
      const side = prefix.toLowerCase();
      if (idle == null && arms.includes(side)) {
        const a = state[side + 'Arm'],
          f = state[side + 'Fore'];
        // Convert observed segment directions to a wrist target on the fixed-length rig.
        wrist.z = sh.z + L1 * Math.sin(a) + L2 * Math.cos(f);
        wrist.y = Math.max(kn.y + 0.148, sh.y - L1 * Math.cos(a) + L2 * Math.sin(f));
        if (keyboard) {
          // Keep the wrists above the work surface without changing the tracked head or trunk.
          wrist.y = Math.max(keyboard.y + 0.061, wrist.y);
          wrist.z = clamp(wrist.z, keyboard.z - 0.144, reach);
        }
      }
      if (reachHead) {
        const temple = world('Head').add(V(-0.139, 0.004 + 0.013 * rub, 0.066));
        wrist.lerp(temple, reachHead);
        wrist.x -= 0.145 * Math.sin(Math.PI * reachHead);
      }
      const line = wrist.clone().sub(sh),
        len = clamp(line.length(), 0.06, L1 + L2 - 0.001);
      line.normalize();
      const along = (len * len + L1 * L1 - L2 * L2) / (2 * len);
      const bend = V(sign * (0.28 + reachHead), -0.42, -1 + 1.28 * reachHead);
      bend.addScaledVector(line, -line.dot(bend)).normalize();
      const hum = line
        .clone()
        .multiplyScalar(along)
        .addScaledVector(bend, Math.sqrt(Math.max(0, L1 * L1 - along * along)));
      aim(arm, elbow, hum);
      aim(elbow, hand, wrist.clone().sub(world(elbow)));
      const mid = rest[hand + 'Middle1'].clone().normalize(),
        across = rest[hand + 'Pinky1'].clone().sub(rest[hand + 'Index1']);
      const frame = (u, v) => {
        const normal = u.clone().cross(v).normalize();
        return Q().setFromRotationMatrix(new T.Matrix4().makeBasis(u, normal.clone().cross(u), normal));
      };
      const newDir = V(-sign * (keyboard ? 0.18 : 0.095), keyboard ? -0.065 + 0.034 * tap : -0.14, 1)
        .lerp(V(0.13, 1, -0.36), reachHead)
        .normalize();
      globalRotation(
        hand,
        frame(newDir, V(sign, keyboard ? -0.035 : -0.26, 0).lerp(V(0, 0, 1), reachHead)).multiply(
          frame(mid, across).invert(),
        ),
      );
      if (keyboard) {
        // Curl around the palm's lateral axis so the two hands mirror each other.
        const axis = across.clone().normalize();
        for (const [j, name] of ['Index', 'Middle', 'Ring', 'Pinky'].entries()) {
          const finger = rig[hand + name + '1'];
          if (!finger) continue;
          const press = idle == null ? 0 : (1 - scratch) * Math.max(0, Math.cos(beat + j * 1.57)) ** 6;
          finger.quaternion.setFromAxisAngle(
            axis,
            sign * (0.06 + 0.14 * press + reachHead * (0.14 + 0.07 * rub)),
          );
        }
      }
    }
    root.updateMatrixWorld(true);
  }

  // Use the same skeleton for all previews. Only rotate the limbs out of the bind pose.
  function stand() {
    for (const [i, prefix] of ['Left', 'Right'].entries()) {
      const sign = i === 0 ? 1 : -1;
      aim(prefix + 'Arm', prefix + 'ForeArm', V(sign * 0.21, -1, -0.05));
      aim(prefix + 'ForeArm', prefix + 'Hand', V(sign * 0.05, -1, 0.22));
      aim(prefix + 'Hand', prefix + 'HandMiddle1', V(-sign * 0.07, -1, 0.1));
      const foot = world(prefix + 'Foot');
      feet[i].position.set(foot.x, 0.002, foot.z + 0.055);
    }
    root.updateMatrixWorld(true);
  }
  return { world, articulate, stand };
}
module.exports = { seatedRig, zero };
