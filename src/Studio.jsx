import React, { useRef, useState, useEffect, useMemo } from 'react';
import { View, useWindowDimensions } from 'react-native';
import { Original } from './media';
import { variants } from './wardrobe.mjs';
import { fillPoses, stamp } from './model.mjs';
import { Page, Tap, Button, Type, Note, color, fill, row, center } from './ui';
import { Glyph } from './Glyph';
import Mannequin3D from './Mannequin3D';
import { duration, displayAngle } from './tracking.mjs';

const time = (t) => '0:' + String(Math.floor(t)).padStart(2, '0');
function Controls({ t, play, playing, seek, ready }) {
  const width = useRef(1);
  const pointer = (e) => seek(duration * Math.max(0, Math.min(1, e.nativeEvent.locationX / width.current)));
  return (
    <View style={[row, { gap: 12 }]}>
      <Tap
        accessibilityLabel={playing ? '일시정지' : t >= duration ? '다시 재생' : '재생'}
        onPress={play}
        disabled={!ready}
        style={[
          center,
          {
            width: 42,
            height: 42,
            backgroundColor: ready ? color.primary : color.disabled,
            borderRadius: 22,
          },
        ]}
      >
        <Glyph name={playing ? 'pause' : t >= duration ? 'replay' : 'play'} size={22} stroke="white" />
      </Tap>
      <View
        style={{ flex: 1, height: 42, justifyContent: 'center' }}
        onLayout={(e) => (width.current = e.nativeEvent.layout.width)}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderGrant={pointer}
        onResponderMove={pointer}
        accessibilityRole="adjustable"
        accessibilityLabel="재생 위치"
        accessibilityValue={{ min: 0, max: duration, now: Math.round(t) }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) => seek(t + (e.nativeEvent.actionName === 'increment' ? 1 : -1))}
      >
        <View pointerEvents="none" style={{ backgroundColor: '#DFE7F4', height: 5, borderRadius: 5 }}>
          <View
            style={{
              backgroundColor: color.primary,
              borderRadius: 5,
              width: (100 * t) / duration + '%',
              height: 5,
            }}
          />
          <View
            style={{
              position: 'absolute',
              left: (100 * t) / duration + '%',
              marginLeft: -7,
              top: -5,
              width: 15,
              height: 15,
              borderRadius: 9,
              backgroundColor: color.primary,
              borderWidth: 2,
              borderColor: 'white',
              boxShadow: '0 1px 4px #17429D55',
            }}
          />
        </View>
      </View>
      <Note kind="small" style={{ fontVariant: ['tabular-nums'] }}>
        {time(t)} / 0:30
      </Note>
    </View>
  );
}
// For paired playback the decoded video clock drives the rig, including stalls and seeks.
export function Studio({ room = false, look, record: r, media }) {
  const stage = useRef(),
    video = useRef(),
    timeRef = useRef(0);
  const [t, setT] = useState(0),
    [playing, setPlaying] = useState(false),
    [ready, setReady] = useState(false),
    [loaded, setLoaded] = useState(false),
    [missing, setMissing] = useState(false),
    [error, setError] = useState(false),
    [solo, setSolo] = useState(false);
  const { width, height } = useWindowDimensions();
  const tracking = r?.tracking;
  const old = useMemo(() => (!tracking && r?.pose ? fillPoses(r.pose) : null), [r]);
  const exists = !!(tracking || old);
  // Home replays the 3D track on its own clock. Only the review screen needs the original video.
  const videoAvailable = !room && !!r?.video && !missing;
  const size = Math.max(192, Math.min(350, width * 0.76, height - (media ? 595 : 404)));
  function clock(value) {
    const seconds = Math.max(0, Math.min(duration, value));
    timeRef.current = seconds;
    setT(seconds);
    stage.current?.send({ time: seconds });
  }
  function receive(msg) {
    if (msg.error) setError(true);
    if (msg.ready && stage.current) {
      stage.current.send({
        outfit: variants(look),
        studio: {
          room,
          hasRecording: exists,
          arms: tracking?.arms,
          tracks: tracking?.tracks,
          poses: old,
          fps: tracking?.fps || 1,
          direction: tracking?.direction,
          upperOnly: tracking?.upperOnly,
        },
        time: timeRef.current,
      });
    }
    if (msg.studioVisible) setReady(true);
  }
  useEffect(() => {
    if (!playing || videoAvailable) return;
    const start = Date.now() - timeRef.current * 1000;
    const id = setInterval(() => {
      const value = (Date.now() - start) / 1000;
      clock(value);
      if (value >= duration) setPlaying(false);
    }, 50);
    return () => clearInterval(id);
  }, [playing, videoAvailable]);
  function seek(value) {
    const seconds = Math.min(duration, Math.max(0, value));
    if (videoAvailable && loaded) video.current?.seek(seconds);
    clock(seconds);
  }
  async function play() {
    if (playing) {
      video.current?.pause();
      setPlaying(false);
      return;
    }
    if (timeRef.current >= duration - 0.04) seek(0);
    try {
      if (videoAvailable) await video.current.play();
      setPlaying(true);
    } catch {
      setMissing(true);
      setPlaying(false);
    }
  }
  const model = (
    <View style={{ flex: 1, overflow: 'hidden', borderRadius: room ? 0 : 16, backgroundColor: '#EEF3FA' }}>
      {!error && <Mannequin3D ref={stage} onData={receive} />}
      {!ready && (
        <View pointerEvents="none" style={[center, fill, { backgroundColor: '#F3F6FC' }]}>
          <Note kind="caption" align="center">
            {error ? '3D 화면을 열 수 없어요' : '3D 준비 중'}
          </Note>
        </View>
      )}
    </View>
  );
  const source = videoAvailable && (
    <View style={{ flex: 1, backgroundColor: '#1B2637', borderRadius: 16, overflow: 'hidden' }}>
      <Original
        ref={video}
        id={r.created}
        media={media}
        mirror={r.mirror}
        onReady={() => setLoaded(true)}
        onMissing={() => setMissing(true)}
        onClock={clock}
        onStop={(ended) => {
          setPlaying(false);
          if (ended) clock(duration);
        }}
      />
    </View>
  );
  const controls = exists && (
    <Controls
      t={t}
      ready={(ready || error) && (!videoAvailable || loaded)}
      play={play}
      playing={playing}
      seek={seek}
    />
  );
  if (room)
    return (
      <View style={{ flex: 1 }}>
        {model}
        {exists && (
          <View
            style={[
              row,
              {
                position: 'absolute',
                left: 14,
                right: 14,
                bottom: 32,
                gap: 10,
                padding: 10,
                backgroundColor: '#FFFFFFF5',
                borderRadius: 20,
                boxShadow: '0px 4px 18px #17345120',
              },
            ]}
          >
            <View style={{ flex: 1 }}>{controls}</View>
          </View>
        )}
      </View>
    );
  return (
    <View style={{ gap: 12 }}>
      <View style={[row, { gap: 10 }]}>
        {source && (
          <Type kind="small" style={{ flex: 1 }}>
            촬영 원본
          </Type>
        )}
        {!solo && (
          <Type kind="small" style={{ flex: 1 }}>
            3D 변환
          </Type>
        )}
        {source && (
          <Tap
            accessibilityLabel={solo ? '나란히 보기' : '원본 크게 보기'}
            onPress={() => setSolo(!solo)}
            style={[center, { width: 36, height: 34, backgroundColor: color.soft, borderRadius: 12 }]}
          >
            <Glyph name={solo ? 'compare' : 'expand'} size={18} stroke={color.primary} />
          </Tap>
        )}
      </View>
      <View
        style={[
          row,
          { height: solo && source ? Math.min(440, width * 1.12) : size, gap: 8, alignItems: 'stretch' },
        ]}
      >
        {source}
        <View
          style={solo && source ? { width: 1, opacity: 0, position: 'absolute', height: 1 } : { flex: 1 }}
        >
          {model}
        </View>
      </View>
      {controls}
      {tracking && (
        <Note kind="caption">
          {tracking.angles[Math.min(tracking.angles.length - 1, Math.floor(t * tracking.fps))] === null
            ? '추적이 끊긴 구간이에요. 점수에서 제외했어요.'
            : r.method === 'manual'
              ? '직접 표시한 귀와 어깨로 목 각도만 추적했어요.'
              : tracking.upperOnly
                ? '골반이 보이지 않아 목 각도만 점수에 반영했어요.'
                : '머리·목·상체를 추적했어요. 하체는 앉은 자세로 고정돼요.'}
        </Note>
      )}
    </View>
  );
}
export function Review({ record: r, media, look, back, save, retry }) {
  const modern = !!r.tracking;
  return (
    <Page
      back={back}
      title={save ? '촬영 결과' : stamp(r.created)}
      top
      gap={13}
      actions={
        save ? (
          <>
            <Button onPress={save}>{r.reference ? '기준으로 저장' : '저장'}</Button>
            <Button variant="text" onPress={retry}>
              다시 찍기
            </Button>
          </>
        ) : null
      }
    >
      <View style={{ gap: 4 }}>
        <Note kind="small">
          {r.reference ? '비교용 영상' : modern ? '기준 자세와의 유사도' : '자세 유지 점수'}
        </Note>
        <Type kind={save || r.reference || r.score == null ? 'title' : 'display'}>
          {r.reference ? '기준 자세' : r.score == null ? '비교 구간 부족' : r.score + '점'}
        </Type>
      </View>
      {modern || r.pose ? (
        <Studio record={r} look={look} media={media} />
      ) : (
        <Note>저장된 원본 영상과 3D 정보가 없어요.</Note>
      )}
      {modern && (
        <View style={{ backgroundColor: '#F5F7FB', padding: 13, gap: 4, borderRadius: 16 }}>
          <Type kind="small">
            {r.goal
              ? '30초 중 ' + r.compared + '초 비교'
              : r.reference
                ? '비교 기준 · ' + r.valid + '초 인식'
                : r.compared
                  ? '30초 중 ' + r.compared + '초 비교'
                  : '두 영상에서 공통으로 인식된 구간이 짧아요'}
          </Type>
          {r.goal ? (
            <>
              <Note kind="caption">
                측정　목 {displayAngle(r.typical[0])} · 상체{' '}
                {r.typical[1] == null ? '미측정' : displayAngle(r.typical[1])}
              </Note>
              <Note kind="caption">각도는 중앙값, 점수는 시점별 코사인 유사도의 평균이에요.</Note>
            </>
          ) : (
            <Note kind="caption">
              {r.reference
                ? '다음 촬영부터 이 영상과 같은 시점의 관절 각도를 비교해요.'
                : '같은 시점에 보이는 관절 각도의 코사인 유사도를 평균했어요. 100점에 가까울수록 기준과 비슷해요.'}
            </Note>
          )}
        </View>
      )}
    </Page>
  );
}
