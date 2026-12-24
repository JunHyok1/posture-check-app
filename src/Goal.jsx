import React, { useEffect, useRef, useState } from 'react';
import { View, useWindowDimensions } from 'react-native';
import { Page, Tap, Button, Type, Note, color, card, fill, center, row } from './ui';
import Mannequin3D from './Mannequin3D';
import { variants } from './wardrobe.mjs';
import { suggested, goalTrack, displayAngle } from './tracking.mjs';

function Angle({ name, hint, value, min, max, change }) {
  const width = useRef(1);
  const adjust = (v) => change(Math.min(max, Math.max(min, Math.round(v))));
  const pointer = (e) => adjust(min + ((max - min) * e.nativeEvent.locationX) / width.current);
  const pos = (v) => (100 * (v - min)) / (max - min) + '%';
  const step = (d) => (
    <Tap
      accessibilityLabel={name + (d < 0 ? ' 뒤로' : ' 앞으로')}
      onPress={() => adjust(value + d)}
      style={[center, { width: 40, height: 40, backgroundColor: color.soft, borderRadius: 14 }]}
    >
      <Type tone="primary" style={{ fontSize: 21 }}>
        {d < 0 ? '−' : '+'}
      </Type>
    </Tap>
  );
  return (
    <View style={{ gap: 6 }}>
      <View style={[row, { gap: 8 }]}>
        <Type>{name}</Type>
        <Note kind="caption" style={{ flex: 1 }}>
          {hint}
        </Note>
        <Type tone="primary">{displayAngle(value)}</Type>
      </View>
      <View style={[row, { gap: 14 }]}>
        {step(-1)}
        <View
          style={{ flex: 1, height: 44, justifyContent: 'center' }}
          onLayout={(e) => (width.current = e.nativeEvent.layout.width)}
          accessibilityRole="adjustable"
          accessibilityLabel={name + ' 기울기'}
          accessibilityValue={{ min, max, now: value }}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={(e) => adjust(value + (e.nativeEvent.actionName === 'increment' ? 1 : -1))}
          onStartShouldSetResponder={() => true}
          onMoveShouldSetResponder={() => true}
          onResponderGrant={pointer}
          onResponderMove={pointer}
        >
          <View pointerEvents="none" style={{ height: 5, borderRadius: 5, backgroundColor: '#E3EAF5' }}>
            <View
              style={{
                position: 'absolute',
                height: 5,
                left: pos(Math.min(value, 0)),
                width: pos(min + Math.abs(value)),
                backgroundColor: color.primary,
              }}
            />
            <View
              style={{
                position: 'absolute',
                top: -4,
                left: pos(0),
                width: 2,
                height: 13,
                backgroundColor: '#8591AA',
              }}
            />
            <View
              style={{
                position: 'absolute',
                top: -8,
                left: pos(value),
                marginLeft: -10,
                width: 21,
                height: 21,
                backgroundColor: color.primary,
                borderWidth: 3,
                borderColor: 'white',
                borderRadius: 11,
                boxShadow: '0 1px 6px #24509955',
              }}
            />
          </View>
        </View>
        {step(1)}
      </View>
    </View>
  );
}
export function Goal({ look, goal, back, save }) {
  const [target, set] = useState(goal),
    stage = useRef(),
    [ready, setReady] = useState(false),
    [error, setError] = useState(false);
  const { height } = useWindowDimensions();
  function receive(d) {
    if (d.ready)
      stage.current?.send({ studio: { room: false, tracks: [goalTrack(target)] }, outfit: variants(look) });
    if (d.studioVisible) setReady(true);
    if (d.error) setError(true);
  }
  useEffect(() => {
    if (ready) stage.current?.send({ target: goalTrack(target) });
  }, [target, ready]);
  return (
    <Page
      title="추천 자세"
      back={back}
      top
      gap={16}
      actions={<Button onPress={() => save(target)}>이 자세로 저장</Button>}
    >
      <View style={{ gap: 6 }}>
        <Type kind="title">어떤 자세가 편한가요?</Type>
        <Note kind="caption">
          귀가 어깨 위에 오고 상체가 곧게 선 자세를 추천해요. 수직이 0°예요. 편한 각도로 조절해 보세요.
        </Note>
      </View>
      <View
        style={{
          height: Math.max(185, Math.min(304, height - 552)),
          overflow: 'hidden',
          borderRadius: 20,
          backgroundColor: '#F3F7FE',
        }}
      >
        <Mannequin3D ref={stage} onData={receive} />
        {!ready && (
          <View style={[fill, center]} pointerEvents="none">
            <Note>{error ? '3D 화면을 열 수 없어요' : '3D 준비 중'}</Note>
          </View>
        )}
        <Tap
          onPress={() => set(suggested)}
          accessibilityLabel="추천 자세로 초기화"
          style={[
            center,
            {
              position: 'absolute',
              top: 12,
              right: 12,
              borderRadius: 14,
              backgroundColor: 'white',
              minHeight: 40,
              paddingHorizontal: 12,
            },
          ]}
        >
          <Type kind="small" tone="primary">
            추천 자세
          </Type>
        </Tap>
      </View>
      <View style={[card, { gap: 16, paddingVertical: 14 }]}>
        <Angle
          name="목"
          hint="어깨에서 귀까지"
          value={target.neck}
          min={-10}
          max={45}
          change={(neck) => set({ ...target, neck })}
        />
        <Angle
          name="상체"
          hint="골반에서 어깨까지"
          value={target.torso}
          min={-15}
          max={30}
          change={(torso) => set({ ...target, torso })}
        />
      </View>
      <Note kind="caption">다음 촬영부터 선택한 각도와 비교해요. 기존 점수는 유지돼요.</Note>
    </Page>
  );
}
