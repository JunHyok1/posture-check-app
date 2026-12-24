import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { nextTime } from './schedule.mjs';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: false,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});
const content = { title: '자세 체크', body: '앉은 자세를 확인할 시간이에요.' };

// Replaces every scheduled reminder with the alarms that are on.
export async function syncAlarms(alarms) {
  await Notifications.cancelAllScheduledNotificationsAsync();
  const active = alarms.filter((a) => a.on);
  if (!active.length) return;
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('posture', {
      name: '자세 체크 알림',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }
  if (!(await Notifications.getPermissionsAsync()).granted) throw Error('permission');
  const types = Notifications.SchedulableTriggerInputTypes;
  for (const a of active) {
    const at = { hour: a.hour, minute: a.minute || 0, channelId: 'posture' };
    const triggers = !a.days.length
      ? [{ type: types.DATE, date: nextTime(a), channelId: 'posture' }]
      : a.days.length === 7
        ? [{ ...at, type: types.DAILY }]
        : a.days.map((d) => ({ ...at, type: types.WEEKLY, weekday: d + 1 }));
    for (const [i, trigger] of triggers.entries())
      await Notifications.scheduleNotificationAsync({ identifier: 'posture-' + a.id + '-' + i, content, trigger });
  }
}
// 'granted' | 'undetermined' | 'denied' (denied means the OS will not ask again).
export async function permissionStatus() {
  const p = await Notifications.getPermissionsAsync();
  if (p.granted) return 'granted';
  return p.canAskAgain ? 'undetermined' : 'denied';
}
// Shows the OS notification prompt.
export async function requestPermission() {
  const p = await Notifications.requestPermissionsAsync();
  return p.granted ? 'granted' : p.canAskAgain ? 'undetermined' : 'denied';
}
