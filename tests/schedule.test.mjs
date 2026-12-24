import test from 'node:test';
import assert from 'node:assert/strict';
import { nextTime, formatTime, repeatLabel, migrateAlarms } from '../src/schedule.mjs';

test('next alarm time follows the chosen weekdays', () => {
  const now = new Date(2026, 11, 17, 19, 0); // Thursday 19:00
  assert.equal(nextTime({ hour: 18, minute: 30, days: [4] }, +now).getDate(), 24);
  assert.equal(nextTime({ hour: 20, minute: 0, days: [4] }, +now).getDate(), 17);
  assert.equal(nextTime({ hour: 7, minute: 0, days: [1, 5] }, +now).getDate(), 18);
  assert.equal(nextTime({ hour: 7, minute: 15, days: [] }, +now).getDate(), 18);
  assert.equal(nextTime({ hour: 7, minute: 15, days: [] }, +now).getMinutes(), 15);
});
test('labels read like the iPhone clock', () => {
  assert.equal(formatTime(6, 5), '오전 6:05');
  assert.equal(formatTime(18), '오후 6:00');
  assert.equal(repeatLabel([1, 2, 3, 4, 5]), '주중');
  assert.equal(repeatLabel([0, 6]), '주말');
  assert.equal(repeatLabel([0, 1, 2, 3, 4, 5, 6]), '매일');
  assert.equal(repeatLabel([]), '한 번');
  assert.equal(repeatLabel([5, 1, 0]), '월, 금, 일');
});
test('the old single alarm becomes one list entry', () => {
  assert.deepEqual(migrateAlarms({ hour: 18, repeat: '매주', weekday: 5, reminder: true, reminderStart: 1 }), [
    { id: 'legacy', hour: 18, minute: 0, days: [5], on: true },
  ]);
  assert.deepEqual(migrateAlarms({ alarms: [] }), []);
});
test('one alarm: daily by default, weekly names the day', async () => {
  const { newAlarm } = await import('../src/schedule.mjs');
  assert.equal(repeatLabel(newAlarm().days), '매일');
  assert.equal(repeatLabel([5]), '매주 금요일');
});
