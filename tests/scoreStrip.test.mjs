import test from 'node:test';
import assert from 'node:assert/strict';
import { secondScores } from '../src/tracking.mjs';
test('score strip respects one-second boundaries and excludes missing comparisons', () => {
  const series = Array(90).fill(null);
  series.splice(0, 6, 0.9, null, 0.8, 0, 0, 0);
  series[89] = 1;
  const scores = secondScores(series);
  assert.equal(scores.length, 30);
  assert.deepEqual(scores.slice(0, 3), [85, 0, null]);
  assert.equal(scores.at(-1), 100);
  assert.deepEqual(secondScores(undefined), []);
});
