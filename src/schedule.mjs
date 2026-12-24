// Alarms: { id, hour 0-23, minute 0-59, days: weekday numbers (0 = Sunday, empty = once), on }.
export const weekdays = '일월화수목금토';
export function newAlarm(now = Date.now()) {
  return { id: 'main', hour: 18, minute: 0, days: [0, 1, 2, 3, 4, 5, 6], on: false };
}
export function nextTime(alarm, now = Date.now()) {
  const base = new Date(now);
  for (let add = 0; add <= 7; add++) {
    const d = new Date(base);
    d.setDate(base.getDate() + add);
    d.setHours(alarm.hour, alarm.minute || 0, 0, 0);
    if (d.getTime() <= now) continue;
    if (!alarm.days?.length || alarm.days.includes(d.getDay())) return d;
  }
  return null;
}
export function formatTime(hour, minute = 0) {
  return (hour < 12 ? '오전 ' : '오후 ') + (hour % 12 || 12) + ':' + String(minute).padStart(2, '0');
}
export function repeatLabel(days = []) {
  const set = [...days].sort((a, b) => a - b).join('');
  if (!set) return '한 번';
  if (set === '0123456') return '매일';
  if (days.length === 1) return '매주 ' + weekdays[days[0]] + '요일';
  if (set === '12345') return '주중';
  if (set === '06') return '주말';
  return [...days].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map((d) => weekdays[d]).join(', ');
}
// Alarms saved before the alarm list existed: one alarm with a single hour and repeat mode.
export function migrateAlarms(data) {
  if (Array.isArray(data.alarms)) return data.alarms;
  if (data.reminderStart == null && !data.reminder) return [];
  const day = data.weekday ?? new Date().getDay();
  const days = data.repeat === '매일' ? [0, 1, 2, 3, 4, 5, 6] : data.repeat === '한 번' ? [] : [day];
  return [{ id: 'legacy', hour: data.hour, minute: 0, days, on: !!data.reminder }];
}
