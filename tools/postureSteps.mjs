// Illustrative rotations in radians. They are only used by the future viewer.
// Keep the measured pose intact, including at the limits of the tracking range.
export function postureSteps(initial) {
  const add = (value, offset, limit) => value + Math.min(offset, Math.max(0, limit - value));
  const head = {
    ...initial,
    drop: add(initial.drop, 0.3, 0.86),
    shoulder: add(initial.shoulder, 0.12, 0.21),
    lean: add(initial.lean, 0.13, 0.66),
  };
  return [initial, head];
}
