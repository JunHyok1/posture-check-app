import React from 'react';
import { View, useWindowDimensions } from 'react-native';
import { Svg, Path } from 'react-native-svg';
import { card, row, Tap, Type, Note, fill } from './ui';
import { stamp, recordTimestamp } from './model.mjs';

const green = '#398574';
const height = 152;
export function HistoryChart({ records, open }) {
  const { width } = useWindowDimensions();
  const recent = records
    .filter((r) => !r.reference && Number.isFinite(r.score))
    .slice(0, 7)
    .reverse();
  if (!recent.length) return null;
  const scores = recent.map((r) => r.score);
  const mean = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
  const floor = Math.max(0, Math.min(80, Math.floor(Math.min(...scores) / 20) * 20));
  const ticks = Array.from({ length: 5 }, (_, i) => 100 - (i * (100 - floor)) / 4);
  const points = recent.map((r, i) => ({
    r,
    x: (100 * (i + 0.5)) / recent.length,
    y: (height * (100 - r.score)) / (100 - floor),
    date: stamp(r.created, true),
    time: recordTimestamp(r.created).time,
  }));
  const duplicate = new Set(points.map((p) => p.date)).size < points.length;
  const line = points.map(({ x, y }, i) => (i ? 'L' : 'M') + x + ' ' + y).join(' ');
  const grid =
    ticks.map((_, i) => 'M0 ' + (i * height) / 4 + 'h100').join(' ') +
    points.map(({ x }) => 'M' + x + ' 0v' + height).join(' ');
  return (
    <View style={[card, { paddingHorizontal: 14, gap: 16 }]}>
      <View style={[row, { justifyContent: 'space-between' }]}>
        <Type>자세 점수 추이</Type>
        <Type kind="small" style={{ color: green }}>
          최근 {recent.length}회 평균 {mean}점
        </Type>
      </View>
      <View style={{ flexDirection: 'row', paddingTop: 9, paddingBottom: duplicate ? 46 : 30 }}>
        <View style={{ width: 29 }}>
          {ticks.map((v, i) => (
            <Note
              key={v}
              kind="caption"
              style={{ position: 'absolute', right: 7, top: (i * height) / 4 - 9, fontSize: 11 }}
            >
              {v}
            </Note>
          ))}
        </View>
        <View style={{ height, flex: 1 }}>
          <Svg width="100%" height={height} viewBox={'0 0 100 ' + height} preserveAspectRatio="none">
            <Path d={grid} fill="none" stroke="#DFE7E5" strokeWidth={1} vectorEffect="non-scaling-stroke" />
            <Path
              d={line}
              fill="none"
              stroke={green}
              strokeWidth={2.5}
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
          </Svg>
          <View style={[fill, { flexDirection: 'row' }]}>
            {points.map(({ r, y, date, time }, i) => (
              <Tap
                key={r.created}
                onPress={() => open(r)}
                accessibilityLabel={stamp(r.created) + ' ' + r.score + '점 3D 자세 보기'}
                style={{ flex: 1, alignItems: 'center' }}
              >
                <View
                  style={{
                    position: 'absolute',
                    top: y - 6,
                    width: 12,
                    height: 12,
                    borderRadius: 6,
                    backgroundColor: green,
                    borderWidth: 1.5,
                    borderColor: 'white',
                  }}
                />
                <View style={{ position: 'absolute', top: height + 9, alignItems: 'center' }}>
                  <Note kind="caption" style={{ fontSize: width < 360 ? 9 : 11 }}>
                    {date}
                  </Note>
                  {duplicate && (
                    <Note kind="caption" style={{ fontSize: 9, lineHeight: 13 }}>
                      {time}
                    </Note>
                  )}
                </View>
              </Tap>
            ))}
          </View>
        </View>
      </View>
    </View>
  );
}
