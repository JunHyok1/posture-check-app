import React, { useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import Mannequin3D from './Mannequin3D';
import { Glyph } from './Glyph';
import { Tap, Type, Note, row, center, color } from './ui';
import { fillPoses, heat } from './model.mjs';

// Replays the 30 seconds as a mannequin rebuilt from the stored body landmarks.
export function Replay({ record, onTime }) {
  const poses = useMemo(() => fillPoses(record.pose), [record]);
  const map = useMemo(() => poses && heat(record, poses), [record, poses]);
  // Open on the second where the posture changed most, so the heat map is visible at once.
  const worst = useMemo(() => {
    if (!map) return 0;
    const level = map.neck.map((v, i) =>
      record.pose[i] && record.angles[i] != null ? Math.max(v, map.back[i]) : -1,
    );
    const top = Math.max(...level);
    return top > 0 ? level.indexOf(top) : 0;
  }, [map, record]);
  const firstPlay = useRef(true);
  const stage = useRef(),
    width = useRef(0);
  const [t, setT] = useState(worst),
    [playing, setPlaying] = useState(false),
    [status, setStatus] = useState('loading');
  if (!poses) return null;
  const end = poses.length - 1;
  function receive(m) {
    if (m.error) return setStatus('error');
    if (m.ready) {
      setStatus('ready');
      stage.current.send({ init: { poses, heat: map, spans: record.spans, start: worst }, speed: 3 });
      return;
    }
    if (m.t != null) {
      setT(m.t);
      setPlaying(m.playing);
      onTime?.(m.t);
    }
  }
  function seek(x) {
    if (!width.current) return;
    firstPlay.current = false;
    const s = Math.max(0, Math.min(end, (x / width.current) * end));
    setT(s);
    onTime?.(s);
    stage.current.send({ seek: s });
  }
  const sec = Math.round(t);
  return (
    <View style={{ gap: 12 }}>
      <View
        style={{
          width: '100%',
          aspectRatio: 1,
          borderRadius: 20,
          overflow: 'hidden',
          backgroundColor: color.surface,
        }}
      >
        <Mannequin3D ref={stage} onData={receive} />
        {sec === worst && (map.peak.neck > 2 || map.peak.back > 2) && (
          <View
            pointerEvents="none"
            style={[
              row,
              {
                position: 'absolute',
                left: 12,
                top: 12,
                gap: 6,
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderRadius: 999,
                backgroundColor: 'white',
              },
            ]}
          >
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: color.danger }} />
            <Type kind="small">변화가 가장 큰 순간</Type>
          </View>
        )}
        {status !== 'ready' && (
          <View
            pointerEvents="none"
            style={[center, { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, padding: 24 }]}
          >
            <Note kind="caption">
              {status === 'error'
                ? '3D 마네킹을 불러오지 못했어요. 기기의 WebGL 지원을 확인해 주세요.'
                : '3D 마네킹을 만들고 있어요'}
            </Note>
          </View>
        )}
      </View>
      <View style={[row, { justifyContent: 'space-between' }]}>
        <Type kind="small">
          {sec + 1} / {poses.length}초
        </Type>
        <Note kind="caption">
          {record.angles[sec] != null && record.pose[sec]
            ? '귀–어깨 각도 ' + record.angles[sec] + '°'
            : '측정 누락 · 추정 자세'}
        </Note>
      </View>
      <View style={[row, { gap: 12 }]}>
        <Tap
          accessibilityLabel={playing ? '일시정지' : '재생'}
          onPress={() => {
            stage.current.send(firstPlay.current ? { seek: 0, play: true } : { play: !playing });
            firstPlay.current = false;
          }}
          style={[center, { width: 44, height: 44, borderRadius: 22, backgroundColor: color.soft }]}
        >
          <Glyph name={playing ? 'pause' : 'play'} size={22} stroke={color.primary} />
        </Tap>
        <View
          accessibilityLabel="재생 위치"
          accessibilityValue={{ now: sec + 1 }}
          onAccessibilityAction={(e) =>
            seek(((sec + (e.nativeEvent.actionName === 'increment' ? 1 : -1)) / end) * width.current)
          }
          onLayout={(e) => (width.current = e.nativeEvent.layout.width)}
          onStartShouldSetResponder={() => true}
          onMoveShouldSetResponder={() => true}
          onResponderGrant={(e) => seek(e.nativeEvent.locationX)}
          onResponderMove={(e) => seek(e.nativeEvent.locationX)}
          style={{ flex: 1, height: 44, justifyContent: 'center' }}
        >
          <View pointerEvents="none" style={{ height: 6, borderRadius: 3, backgroundColor: color.line }}>
            {record.spans.map(([s, e]) => (
              <View
                key={s}
                style={{
                  position: 'absolute',
                  left: ((s - 1) / end) * 100 + '%',
                  width: ((e - s) / end) * 100 + '%',
                  height: 6,
                  backgroundColor: '#F4A6A0',
                }}
              />
            ))}
            <View
              style={{
                width: (t / end) * 100 + '%',
                height: 6,
                borderRadius: 3,
                backgroundColor: color.primary,
              }}
            />
          </View>
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              left: (t / end) * 100 + '%',
              marginLeft: -9,
              width: 18,
              height: 18,
              borderRadius: 9,
              borderWidth: 3,
              borderColor: 'white',
              backgroundColor: color.primary,
              boxShadow: '0px 1px 4px rgba(15,27,51,0.25)',
            }}
          />
        </View>
      </View>
      <Note kind="caption">첫 5초보다 고개나 상체가 앞으로 기울수록 해당 부위의 주황색이 짙어져요.</Note>
    </View>
  );
}
