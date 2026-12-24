import React, { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { variants } from './wardrobe.mjs';
import Mannequin3D from './Mannequin3D';
import { Page, Button, Type, Note, Picture, color, center, fill } from './ui';

export const moveNames = ['목 좌우 돌리기', '어깨 앞뒤 돌리기'];
const sides = [
  ['왼쪽', '오른쪽'],
  ['앞으로', '뒤로'],
];
// Prepare and play in one screen: the mannequin shows the move, 5 times each way.
export function Exercise({ move, look, back, finish }) {
  const stage = useRef();
  const [state, setState] = useState({ rep: 1, side: 0, playing: false, progress: 0 }),
    [ready, setReady] = useState(false),
    [failed, setFailed] = useState(false);
  useEffect(() => {
    if (ready || failed) return;
    const timeout = setTimeout(() => setFailed(true), 16000);
    return () => clearTimeout(timeout);
  }, [ready, failed]);
  // Without the 3D model (offline), a timer keeps the same pace: 2 seconds per turn, 10 turns.
  const clock = useRef(0);
  useEffect(() => {
    if (!failed || !state.playing) return;
    const id = setInterval(() => {
      clock.current = Math.min(20, clock.current + 0.25);
      const k = Math.min(9, Math.floor(clock.current / 2)),
        ended = clock.current >= 20;
      setState({ rep: Math.floor(k / 2) + 1, side: k % 2, playing: !ended, progress: clock.current / 20 });
    }, 250);
    return () => clearInterval(id);
  }, [failed, state.playing]);
  function control(play) {
    if (!failed) return stage.current?.send({ play });
    if (play && clock.current >= 20) clock.current = 0;
    setState((s) => ({ ...s, playing: play, progress: clock.current / 20 }));
  }
  function receive(m) {
    if (m.error) return setFailed(true);
    if (m.ready) {
      stage.current?.send({ exercise: { move }, outfit: variants(look) });
      return;
    }
    if (m.exerciseVisible) setReady(true);
    if (m.rep) setState(m);
  }
  const started = state.playing || state.progress > 0,
    ended = state.progress >= 1;
  return (
    <Page
      back={back}
      title={moveNames[move]}
      top
      actions={
        ended ? (
          <>
            <Button onPress={finish}>완료</Button>
            <Button variant="text" onPress={() => control(true)}>
              다시 하기
            </Button>
          </>
        ) : (
          <Button
            disabled={!ready && !failed}
            variant={state.playing ? 'secondary' : 'primary'}
            onPress={() => control(!state.playing)}
          >
            {state.playing ? '일시정지' : started ? '계속' : '시작'}
          </Button>
        )
      }
    >
      <View
        style={{
          width: '100%',
          aspectRatio: 3 / 4,
          maxHeight: 420,
          borderRadius: 20,
          overflow: 'hidden',
          backgroundColor: color.surface,
        }}
      >
        {failed ? (
          <Picture name={move ? 'shoulder' : 'neck'} />
        ) : (
          <>
            <Mannequin3D avatar ref={stage} onData={receive} />
            {!ready && (
              <View pointerEvents="none" style={[center, fill, { backgroundColor: color.surface }]}>
                <Note kind="small">아바타를 준비하고 있어요</Note>
              </View>
            )}
          </>
        )}
      </View>
      <View style={{ gap: 10 }}>
        <Type kind="title" tone={ended ? 'positive' : 'ink'}>
          {ended ? '잘했어요' : started ? sides[move][state.side] + '  ' + state.rep + ' / 5' : '동작 준비'}
        </Type>
        {started ? (
          <View style={{ height: 6, borderRadius: 3, backgroundColor: color.line }}>
            <View
              style={{
                width: state.progress * 100 + '%',
                height: 6,
                borderRadius: 3,
                backgroundColor: color.primary,
              }}
            />
          </View>
        ) : (
          <Note>{move ? '앞·뒤 5번씩' : '왼쪽·오른쪽 5번씩'} · 20초</Note>
        )}
      </View>
    </Page>
  );
}
