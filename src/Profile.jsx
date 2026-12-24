import React from 'react';
import { View } from 'react-native';
import { Page, Button, Tap, Type, Note, row, center, color, card } from './ui';
import { Glyph } from './Glyph';
import { ProfileAlarm, usePermission } from './Settings';
import { initial } from './model.mjs';

// A row of choices; multi allows several at once.
function Chips({ options, value, onChange, multi, label }) {
  const on = (v) => (multi ? value.includes(v) : value === v);
  return (
    <View accessibilityLabel={label} style={[row, { flexWrap: 'wrap', gap: 8 }]}>
      {options.map(([v, text]) => (
        <Tap
          key={v}
          accessibilityRole={multi ? 'checkbox' : 'radio'}
          accessibilityState={multi ? { checked: on(v) } : { selected: on(v) }}
          onPress={() =>
            onChange(multi ? (on(v) ? value.filter((x) => x !== v) : [...value, v]) : on(v) ? null : v)
          }
          style={{
            minHeight: 40,
            paddingHorizontal: 16,
            justifyContent: 'center',
            borderRadius: 999,
            backgroundColor: on(v) ? color.primary : color.surface,
          }}
        >
          <Type kind="small" tone={on(v) ? 'white' : 'ink'}>
            {text}
          </Type>
        </Tap>
      ))}
    </View>
  );
}
function Section({ title, note, children }) {
  return (
    <View style={[card, { gap: 12 }]}>
      <View style={{ gap: 2 }}>
        <Type>{title}</Type>
        {!!note && <Note kind="caption">{note}</Note>}
      </View>
      {children}
    </View>
  );
}

// What the user tells us about themselves, so tips fit how they sit and where it hurts.
export function Profile({ data, change, back, edit, logout }) {
  const permission = usePermission();
  const me = { ...initial.profile, ...data.profile },
    set = (patch) => change({ profile: { ...me, ...patch } });
  return (
    <View style={{ flex: 1 }}>
      <Page title="내 정보" back={back} top gap={18}>
        <View style={[row, { gap: 14, paddingVertical: 8 }]}>
          <View style={[center, { width: 56, height: 56, borderRadius: 28, backgroundColor: color.surface }]}>
            <Glyph name="user" size={30} stroke={color.ink} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Type kind="title" style={{ fontSize: 20, lineHeight: 28 }}>
              맞춤 설정
            </Type>
            <Note kind="caption">알려주시면 나에게 맞는 교정법을 보여드려요.</Note>
          </View>
        </View>
        <Section title="아픈 곳" note="이곳의 교정법을 먼저 보여드려요.">
          <Chips
            multi
            label="아픈 곳"
            options={['목', '어깨', '등', '허리'].map((v) => [v, v])}
            value={me.pain}
            onChange={(pain) => set({ pain })}
          />
        </Section>
        <Section title="주로 보는 화면" note="화면에 맞게 자세 교정법이 바뀌어요.">
          <Chips
            label="주로 보는 화면"
            options={[
              ['laptop', '노트북'],
              ['monitor', '모니터'],
              ['phone', '휴대폰'],
            ]}
            value={me.desk}
            onChange={(desk) => set({ desk })}
          />
        </Section>
        <Section title="의자 등받이">
          <Chips
            label="의자 등받이"
            options={[
              ['back', '있어요'],
              ['none', '없어요'],
            ]}
            value={me.chair}
            onChange={(chair) => set({ chair })}
          />
        </Section>
        <ProfileAlarm data={data} change={change} edit={edit} permission={permission} />
        <Button variant="danger" onPress={logout}>
          로그아웃
        </Button>
      </Page>
      {permission.sheet}
    </View>
  );
}
