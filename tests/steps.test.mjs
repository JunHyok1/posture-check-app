import test from 'node:test';
import assert from 'node:assert/strict';
import { postureSteps } from '../tools/postureSteps.mjs';

test('only the next step adds flexion, leaving the captured frame and lower body intact', () => {
  const initial = Object.freeze({ drop: 0.18, lean: 0.16, shoulder: 0.05, knee: -0.1, tilt: 0.02 });
  const steps = postureSteps(initial);
  assert.equal(steps.length, 2);
  const [current, head] = steps;
  assert.deepEqual(current, initial);
  assert.ok(head.drop > current.drop);
  assert.ok(head.shoulder > current.shoulder);
  assert.ok(head.lean > current.lean);
  assert.equal(head.knee, current.knee);
  assert.equal(head.tilt, current.tilt);
});

test('example rotations respect limits at the edge of the capture range', () => {
  const [, head] = postureSteps({ drop: 0.74, lean: 0.61, shoulder: 0.21 });
  assert.ok(head.drop <= 0.86);
  assert.ok(head.lean <= 0.66);
  assert.equal(head.shoulder, 0.21);
});
