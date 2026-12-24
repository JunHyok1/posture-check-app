import { nextTime } from './schedule.mjs';
// The browser preview behaves like the phone: it asks for notification permission
// and shows each reminder at its time while the page is open.
let timers = [];
const supported = () => typeof window !== 'undefined' && 'Notification' in window;
const map = (p) => (p === 'granted' ? 'granted' : p === 'denied' ? 'denied' : 'undetermined');
export async function permissionStatus() {
  return supported() ? map(Notification.permission) : 'denied';
}
export async function requestPermission() {
  return supported() ? map(await Notification.requestPermission()) : 'denied';
}
export async function syncAlarms(alarms) {
  timers.forEach(clearTimeout);
  timers = [];
  const active = alarms.filter((a) => a.on);
  if (!active.length) return;
  if ((await permissionStatus()) !== 'granted') throw Error('permission');
  for (const a of active) {
    const arm = () => {
      const at = nextTime(a);
      if (!at) return;
      // setTimeout overflows past ~24.8 days, so wake up early and re-arm.
      const t = setTimeout(() => {
        if (Date.now() < at.getTime() - 1000) return arm();
        new Notification('자세 체크', { body: '앉은 자세를 확인할 시간이에요.' });
        if (a.days.length) arm();
      }, Math.min(Math.max(0, at - Date.now()), 2 ** 31 - 1));
      timers.push(t);
    };
    arm();
  }
}
