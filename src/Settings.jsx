import React, { useRef, useState } from 'react';
import { View, Platform, Linking } from 'react-native';
import { Page, Button, Tap, Type, Note, Sheet, Switch, row, center, color } from './ui';
import { Glyph } from './Glyph';
import { permissionStatus, requestPermission } from './reminders';
import { formatTime, repeatLabel, newAlarm, weekdays } from './schedule.mjs';

const card = { borderRadius: 20, borderWidth: 1, borderColor: color.line, paddingHorizontal: 18 };

// Asks for notification permission the way a phone app does: explain first, then the OS prompt.
export function usePermission() {
  const [asking, setAsking] = useState(null),
    [denied, setDenied] = useState(false);
  async function guard(apply) {
    const status = await permissionStatus();
    if (status === 'granted') return apply();
    if (status === 'denied') return setDenied(true);
    setAsking(() => apply);
  }
  async function allow() {
    const apply = asking;
    setAsking(null);
    if ((await requestPermission()) === 'granted') {
      setDenied(false);
      apply();
    } else setDenied(true);
  }
  const sheet = asking && (
    <Sheet
      dismiss={() => setAsking(null)}
      title="알림을 허용해 주세요"
      note="정한 시간에 자세를 확인하라고 알려드려요."
    >
      <Button onPress={allow}>허용</Button>
      <Button variant="text" onPress={() => setAsking(null)}>
        나중에
      </Button>
    </Sheet>
  );
  return { guard, denied, sheet };
}

function Denied() {
  return (
    <View style={{ gap: 4, padding: 18, borderRadius: 20, backgroundColor: color.surface }}>
      <Type>알림 권한이 꺼져 있어요</Type>
      <Note kind="caption">
        {Platform.OS === 'web'
          ? '브라우저 주소창의 사이트 설정에서 알림을 허용해 주세요.'
          : '기기 설정에서 자세 체크 알림을 허용해 주세요.'}
      </Note>
      {Platform.OS !== 'web' && (
        <Button variant="secondary" onPress={() => Linking.openSettings()} style={{ marginTop: 6 }}>
          설정 열기
        </Button>
      )}
    </View>
  );
}

// One alarm only: tap the time to change it, use the switch to turn it on or off.
export function ProfileAlarm({ data, change, edit, permission }) {
  const alarm = (data.alarms || [])[0] || newAlarm();
  const { guard, denied } = permission;
  function toggle(on) {
    const apply = () => change({ alarms: [{ ...alarm, on }] });
    on ? guard(apply) : apply();
  }
  const time = formatTime(alarm.hour, alarm.minute);
  return (
    <View style={{ gap: 12 }}>
      <Type>자세 체크 알림</Type>
      <View style={[card, row, { minHeight: 84, gap: 12 }]}>
        <Tap
          accessibilityLabel={time + ' 알림 편집'}
          onPress={() => edit(alarm)}
          style={{ flex: 1, paddingVertical: 12 }}
        >
          <Type kind="title" tone={alarm.on ? 'ink' : 'muted'} style={{ fontSize: 32, lineHeight: 40 }}>
            {time}
          </Type>
          <Note kind="caption" tone={alarm.on ? 'sub' : 'muted'}>
            {repeatLabel(alarm.days)}
          </Note>
        </Tap>
        <Switch label={time + ' 알림'} value={!!alarm.on} onChange={toggle} />
      </View>
      {denied && <Denied />}
    </View>
  );
}

const ROW = 40;
// One column of an iOS-style picker: drag, scroll or tap a value.
function Wheel({ items, index, onChange, width, loop = true, label }) {
  const start = useRef(null),
    last = useRef(0);
  const pick = (i) =>
    onChange(loop ? (i + items.length * 10) % items.length : Math.max(0, Math.min(items.length - 1, i)));
  return (
    <View
      accessibilityLabel={label}
      onWheel={(e) => {
        if (Math.abs(e.deltaY) > 2 && Date.now() - last.current > 90) {
          last.current = Date.now();
          pick(index + Math.sign(e.deltaY));
        }
      }}
      onStartShouldSetResponder={() => true}
      onMoveShouldSetResponder={() => true}
      onResponderGrant={(e) => (start.current = { y: e.nativeEvent.locationY, i: index, moved: false })}
      onResponderMove={(e) => {
        if (!start.current) return;
        const dy = e.nativeEvent.locationY - start.current.y;
        if (Math.abs(dy) > 6) start.current.moved = true;
        if (start.current.moved) pick(start.current.i - Math.round(dy / ROW));
      }}
      onResponderRelease={(e) => {
        if (start.current && !start.current.moved)
          pick(index + Math.round((e.nativeEvent.locationY - ROW * 2.5) / ROW));
        start.current = null;
      }}
      style={{ width, height: ROW * 5, overflow: 'hidden' }}
    >
      {[-2, -1, 0, 1, 2].map((d) => {
        const i = index + d,
          v = loop ? items[(i + items.length) % items.length] : items[i];
        return (
          <View
            key={d}
            pointerEvents="none"
            style={[center, { height: ROW, opacity: [0.3, 0.55, 1, 0.55, 0.3][d + 2] }]}
          >
            {v != null && (
              <Type kind="title" align="center" tone={d ? 'sub' : 'ink'} style={{ fontSize: d ? 20 : 24 }}>
                {v}
              </Type>
            )}
          </View>
        );
      })}
    </View>
  );
}

const hours = Array.from({ length: 12 }, (_, i) => String(i + 1));
const minutes = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'));
export function AlarmEditor({ alarm, data, change, back }) {
  const [draft, setDraft] = useState(() => alarm || newAlarm());
  const { guard, denied, sheet } = usePermission();
  const pm = draft.hour >= 12,
    h12 = draft.hour % 12;
  const set = (patch) => setDraft((d) => ({ ...d, ...patch }));
  function save() {
    const next = { ...draft, on: true };
    guard(() => change({ alarms: [next] }, back));
  }
  const days = draft.days,
    weekly = days.length !== 7;
  return (
    <View style={{ flex: 1 }}>
      <Page
        back={back}
        close
        title="알림"
        top
        right={
          <Tap
            accessibilityLabel="저장"
            onPress={save}
            style={[
              center,
              { width: 44, height: 44, borderRadius: 22, backgroundColor: color.primary, marginRight: 10 },
            ]}
          >
            <Glyph name="check" size={22} stroke="white" />
          </Tap>
        }
      >
        <View style={[row, center, { borderRadius: 20, backgroundColor: color.surface, paddingVertical: 8 }]}>
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              left: 12,
              right: 12,
              top: 8 + ROW * 2,
              height: ROW,
              borderRadius: 12,
              backgroundColor: 'white',
            }}
          />
          <Wheel
            label="시"
            items={hours}
            width={72}
            index={(h12 + 11) % 12}
            onChange={(i) => set({ hour: ((i + 1) % 12) + (pm ? 12 : 0) })}
          />
          <Wheel
            label="분"
            items={minutes}
            width={72}
            index={draft.minute || 0}
            onChange={(i) => set({ minute: i })}
          />
          <Wheel
            label="오전 오후"
            items={['오전', '오후']}
            width={72}
            loop={false}
            index={pm ? 1 : 0}
            onChange={(i) => set({ hour: h12 + (i ? 12 : 0) })}
          />
        </View>
        <View style={{ borderRadius: 20, backgroundColor: color.surface, padding: 16, gap: 14 }}>
          <Type>반복</Type>
          <View style={[row, { padding: 4, borderRadius: 12, backgroundColor: 'white' }]}>
            {[
              ['매일', false],
              ['매주', true],
            ].map(([text, w]) => (
              <Tap
                key={text}
                accessibilityRole="radio"
                accessibilityState={{ selected: weekly === w }}
                onPress={() =>
                  set({ days: w ? [weekly ? days[0] : new Date().getDay()] : [0, 1, 2, 3, 4, 5, 6] })
                }
                style={[
                  center,
                  {
                    flex: 1,
                    height: 40,
                    borderRadius: 8,
                    backgroundColor: weekly === w ? color.primary : 'white',
                  },
                ]}
              >
                <Type kind="small" align="center" tone={weekly === w ? 'white' : 'ink'}>
                  {text}
                </Type>
              </Tap>
            ))}
          </View>
          {weekly && (
            <View style={[row, { justifyContent: 'space-between' }]}>
              {[1, 2, 3, 4, 5, 6, 0].map((d) => {
                const on = days[0] === d;
                return (
                  <Tap
                    key={d}
                    accessibilityLabel={weekdays[d] + '요일'}
                    accessibilityState={{ selected: on }}
                    onPress={() => set({ days: [d] })}
                    style={[
                      center,
                      {
                        width: 40,
                        height: 40,
                        borderRadius: 20,
                        backgroundColor: on ? color.primary : 'white',
                      },
                    ]}
                  >
                    <Type align="center" tone={on ? 'white' : 'ink'}>
                      {weekdays[d]}
                    </Type>
                  </Tap>
                );
              })}
            </View>
          )}
          <Note kind="caption">
            {repeatLabel(days)} {formatTime(draft.hour, draft.minute)}에 알려드려요.
          </Note>
        </View>
        {denied && <Denied />}
      </Page>
      {sheet}
    </View>
  );
}
