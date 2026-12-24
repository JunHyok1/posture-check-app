import React, { useState, useRef, useEffect } from 'react';
import { View } from 'react-native';
import { Svg, Circle, Line, Path } from 'react-native-svg';
import { measured, sampleCount } from './tracking.mjs';
import Engine from './Engine';

import { Page, Button, Type, Note, Title, Picture, Tap, color, row, center, fill, card } from './ui';
import { angle, stamp } from './model.mjs';
export const panel = { padding: 18, borderRadius: 20, backgroundColor: color.surface, gap: 8 };
export function Plot({ values, labels, max = 100, spans = [], unit = '점', cursor }) {
  const x = (i) => (values.length === 1 ? 150 : 8 + (i * 284) / (values.length - 1)),
    y = (v) => 101 - (92 * v) / max;
  const d = values
    .map((v, i) => (v == null ? '' : (values[i - 1] == null ? 'M' : 'L') + x(i) + ' ' + y(v)))
    .join(' ');
  return (
    <View
      style={{ gap: 4 }}
      accessibilityLabel={values.map((v, i) => (v == null ? '' : labels[i] + ' ' + v + unit)).join(' ')}
    >
      <Svg viewBox="0 0 300 110" width="100%" height={110}>
        {[9, 55, 101].map((t) => (
          <Line key={t} x1={5} x2={295} y1={t} y2={t} stroke={color.line} strokeDasharray="4 4" />
        ))}
        {spans.map(([a, b]) => (
          <Path
            key={a}
            d={'M' + (x(a - 1) - 4) + ' 5 H' + (x(b - 1) + 4) + ' V105 H' + (x(a - 1) - 4) + 'Z'}
            fill="#FFE8DA"
          />
        ))}
        {cursor != null && (
          <Line x1={x(cursor)} x2={x(cursor)} y1={5} y2={105} stroke={color.ink} strokeWidth={1.2} />
        )}
        {!!d && <Path d={d} fill="none" stroke={color.primary} strokeWidth={2.5} strokeLinejoin="round" />}
        {values.map((v, i) =>
          v == null ? null : (
            <Circle
              key={i}
              cx={x(i)}
              cy={y(v)}
              r={values.length > 7 ? 2.6 : 5}
              fill={color.primary}
              stroke="white"
              strokeWidth={1}
            />
          ),
        )}
      </Svg>
      <View style={[row, { justifyContent: labels.length === 1 ? 'center' : 'space-between' }]}>
        {labels.map(
          (s, i) =>
            !!s && (
              <Note key={i} kind="caption">
                {s}
              </Note>
            ),
        )}
      </View>
    </View>
  );
}
function Photo({ uri, points, mark }) {
  const width = useRef(0),
    [ear, shoulder] = points;
  return (
    <Picture
      w={270}
      h={360}
      source={{ uri }}
      fit="contain"
      label="촬영한 옆모습"
      style={{ borderRadius: 20 }}
    >
      <View pointerEvents="none" style={fill}>
        <Svg width="100%" height="100%" viewBox="0 0 360 480">
          {shoulder && (
            <>
              <Line
                x1={shoulder[0] * 360}
                x2={ear[0] * 360}
                y1={shoulder[1] * 480}
                y2={ear[1] * 480}
                stroke={color.primary}
                strokeWidth={4}
              />
              <Line
                x1={0}
                x2={360}
                y1={shoulder[1] * 480}
                y2={shoulder[1] * 480}
                stroke="white"
                strokeWidth={2}
                strokeDasharray="7 6"
              />
            </>
          )}
          {points.map(([x, y], i) => (
            <Circle
              key={i}
              cx={x * 360}
              cy={y * 480}
              r={7}
              fill={color.primary}
              stroke="white"
              strokeWidth={3}
            />
          ))}
        </Svg>
      </View>
      {mark && (
        <View
          accessibilityLabel="사진에 지점 표시"
          style={fill}
          onLayout={(e) => (width.current = e.nativeEvent.layout.width)}
          onStartShouldSetResponder={() => true}
          onResponderGrant={({ nativeEvent: e }) => {
            if (width.current) mark([e.locationX / width.current, (e.locationY * 0.75) / width.current]);
          }}
        />
      )}
    </Picture>
  );
}
export function Analyze({ clip, done, retry, back, goal }) {
  const [payload, setPayload] = useState(() => ({ frames: clip.frames })),
    [issue, setIssue] = useState(''),
    [marks, setMarks] = useState([]),
    [progress, setProgress] = useState(0);
  const ref = useRef(false);
  useEffect(() => {
    if (!payload) return;
    ref.current = false;
    const t = setTimeout(() => {
      if (!ref.current) fail('load');
    }, 135000);
    return () => clearTimeout(t);
  }, [payload]);
  function fail(reason) {
    ref.current = true;
    setIssue(reason);
    setProgress(0);
    setMarks([]);
    setPayload(null);
  }
  function receive(message) {
    if (ref.current) return;
    if (message.progress) return setProgress(message.progress);
    if (message.error) return fail(message.error);
    const r = measured(message.points, clip.created, goal, payload.marks ? 'manual' : 'mediapipe');
    if (!r) return fail(payload.marks ? 'track' : 'detect');

    ref.current = true;
    done(r);
  }
  const usable = clip.frames.find(Boolean);
  const ok = marks.length === 2 && angle({ ear: marks[0], shoulder: marks[1] }) != null;
  if (!payload)
    return (
      <Page
        title="측정 확인"
        top
        back={back}
        actions={
          <>
            {ok && (
              <Button onPress={() => setPayload({ frames: clip.frames, marks })}>표시한 지점 추적하기</Button>
            )}
            <Button variant={ok ? 'text' : 'primary'} onPress={retry}>
              다시 찍기
            </Button>
          </>
        }
      >
        <Type>
          {issue === 'load'
            ? '분석 모델을 불러오지 못했어요'
            : issue === 'track'
              ? '두 지점을 계속 추적하기 어려워요'
              : '옆모습이 충분히 인식되지 않았어요'}
        </Type>
        {usable && (
          <>
            <Note kind="caption">
              첫 사진에서 귀와 어깨를 차례로 눌러 주세요. 직접 표시하면 목 각도만 추적해요.
            </Note>
            <Photo
              uri={usable}
              points={marks}
              mark={(p) => setMarks(marks.length === 2 ? [p] : [...marks, p])}
            />
            <Type tone="primary">
              {
                [
                  '1  귀 중앙',
                  '2  어깨 관절',
                  ok ? '두 지점을 확인해 주세요' : '귀보다 아래에 있는 어깨를 표시해 주세요',
                ][marks.length]
              }
            </Type>
            {marks.length > 0 && (
              <Button variant="text" onPress={() => setMarks([])}>
                다시 표시
              </Button>
            )}
          </>
        )}
      </Page>
    );
  return (
    <Page title="자세 분석" back={back} close>
      <Engine payload={payload} onData={receive} />
      <Title>{progress ? '자세 변화를 확인하고 있어요' : '옆모습을 분석하고 있어요'}</Title>
      <View style={{ height: 6, backgroundColor: color.line, borderRadius: 4 }}>
        <View
          style={{
            width: (progress / sampleCount) * 100 + '%',
            height: 6,
            borderRadius: 4,
            backgroundColor: color.primary,
          }}
        />
      </View>
    </Page>
  );
}
// Score over the latest measurements, oldest to newest, so improvement reads left to right.
export function ScoreTrend({ records }) {
  const list = records.slice(0, 10).reverse(),
    n = list.length;
  const W = 300,
    H = 150,
    pad = 14;
  const x = (i) => (n === 1 ? W / 2 : pad + (i * (W - pad * 2)) / (n - 1)),
    y = (v) => H - 12 - ((H - 40) * v) / 100;
  const line = list.map((r, i) => (i ? 'L' : 'M') + x(i) + ' ' + y(r.score)).join(' ');
  const area = n > 1 ? line + ' L' + x(n - 1) + ' ' + H + ' L' + x(0) + ' ' + H + 'Z' : '';
  const last = list[n - 1];
  return (
    <View style={[card, { gap: 12 }]}>
      <View accessibilityLabel={list.map((r) => stamp(r.created, true) + ' ' + r.score + '점').join(', ')}>
        <Svg viewBox={'0 0 ' + W + ' ' + H} width="100%" height={H}>
          {[0, 50, 100].map((v) => (
            <Line key={v} x1={0} x2={W} y1={y(v)} y2={y(v)} stroke={color.line} strokeDasharray="4 4" />
          ))}
          {n > 1 && (
            <Path d={line} fill="none" stroke={color.primary} strokeWidth={3} strokeLinejoin="round" />
          )}
          {list.map((r, i) => (
            <Circle
              key={r.created}
              cx={x(i)}
              cy={y(r.score)}
              r={i === n - 1 ? 7 : 4.5}
              fill={i === n - 1 ? color.primary : 'white'}
              stroke={color.primary}
              strokeWidth={2.5}
            />
          ))}
        </Svg>
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: (x(n - 1) / W) * 100 + '%',
            top: y(last.score) - 34,
            marginLeft: n === 1 ? -22 : -40,
            width: 44,
          }}
        >
          <Type kind="small" tone="primary" align="center">
            {last.score}점
          </Type>
        </View>
      </View>
      <View style={[row, { justifyContent: n > 1 ? 'space-between' : 'center' }]}>
        <Note kind="caption">{stamp(list[0].created, true)}</Note>
        {n > 1 && <Note kind="caption">{stamp(last.created, true)}</Note>}
      </View>
    </View>
  );
}
