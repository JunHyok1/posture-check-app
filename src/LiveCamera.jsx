import { sampleCount } from './tracking.mjs';

import { discard } from './media';
import React, { useEffect, useRef, useState } from 'react';
import { View, useWindowDimensions } from 'react-native';
import { CameraFeed, openSettings } from './CameraFeed';
import { Page, Type, Note, Button, center, fill, color } from './ui';
const errors = {
  unavailable: '카메라를 사용할 수 없어요. 다른 앱이 사용 중인지 확인해 주세요.',
  missing: '연결된 카메라가 없어요.',
  blocked: '기기 설정에서 카메라 접근을 허용해 주세요.',
  denied: '카메라 권한을 허용해 주세요.',
  unsupported: 'HTTPS 또는 localhost에서 열어 주세요.',
  paused: '촬영이 중단됐어요.',
  failed: '30초 동안 촬영하지 못했어요. 다시 시도해 주세요.',
};
// Fixed setup: front camera so the user can see themselves and a 3 second countdown.
const countdown = 3;
export function LiveCamera({ back, done }) {
  const [facing, setFacing] = useState('front');
  const [retry, setRetry] = useState(0),
    [error, setError] = useState(''),
    [ready, setReady] = useState(false);
  const [progress, setProgress] = useState(null),
    [count, setCount] = useState(0);
  const record = useRef(),
    session = useRef(0),
    busy = progress != null || count > 0;
  const { height } = useWindowDimensions();
  useEffect(
    () => () => {
      session.current++;
    },
    [],
  );
  function fail(e) {
    session.current++;
    setError(e);
    setReady(false);
    setProgress(null);
    setCount(0);
  }
  function reset() {
    setReady(false);
    setError('');
    setRetry(retry + 1);
  }
  async function shoot() {
    if (busy || !ready) return;
    const token = ++session.current;
    for (let n = countdown; n > 0; n--) {
      setCount(n);
      await new Promise((resolve) => setTimeout(resolve, 1000));
      if (token !== session.current) return;
    }
    setCount(0);
    setProgress({ sec: 0 });
    try {
      const clip = await record.current((sec, frame) => {
        if (token === session.current) setProgress({ sec, frame });
      });
      if (token === session.current) done(clip);
      else discard(clip.media);
    } catch {
      if (token === session.current) fail('failed');
    }
  }
  return (
    <Page
      title="자세 촬영"
      right={
        !busy && !error ? (
          <Button
            variant="text"
            icon={facing}
            onPress={() => {
              setFacing(facing === 'front' ? 'back' : 'front');
              reset();
            }}
          >
            {facing === 'front' ? '후면 전환' : '전면 전환'}
          </Button>
        ) : null
      }
      back={back}
      close
      top
      actions={
        error ? (
          <>
            <Button onPress={() => reset()}>다시 시도</Button>
            {openSettings && ['blocked', 'denied'].includes(error) && (
              <Button variant="text" onPress={openSettings}>
                권한 설정
              </Button>
            )}
          </>
        ) : busy ? (
          <Button variant="secondary" onPress={back}>
            촬영 취소
          </Button>
        ) : (
          <Button onPress={shoot} disabled={!ready}>
            {ready ? '촬영 시작' : '카메라 준비 중'}
          </Button>
        )
      }
    >
      <View style={{ gap: 4 }}>
        <Type>옆에서 귀와 어깨가 보이게 앉아 주세요</Type>
      </View>
      <View
        style={[
          center,
          {
            backgroundColor: color.surface,
            width: '100%',
            maxWidth: Math.max(194, Math.min(342, (height - 350) * 0.75)),
            alignSelf: 'center',
            aspectRatio: 0.75,
            overflow: 'hidden',
            borderRadius: 20,
          },
        ]}
      >
        {error ? (
          <Note style={{ padding: 18 }}>{errors[error]}</Note>
        ) : (
          <>
            <CameraFeed
              key={retry}
              facing={facing}
              retry={retry > 0}
              onReady={(fn) => {
                record.current = fn;
                setReady(true);
              }}
              onError={fail}
              onPause={() => fail('paused')}
            />
            {count > 0 && (
              <View style={[fill, center, { backgroundColor: '#06142B66' }]}>
                <Type kind="display" tone="white">
                  {count}
                </Type>
              </View>
            )}
            {progress && (
              <View
                style={{
                  position: 'absolute',
                  bottom: 16,
                  backgroundColor: '#0F1B33D9',
                  borderRadius: 999,
                  paddingVertical: 8,
                  paddingHorizontal: 18,
                }}
              >
                <Type tone="white">
                  {progress.frame
                    ? '분석 준비 중  ' + progress.frame + ' / ' + sampleCount
                    : '●  ' + String(progress.sec).padStart(2, '0') + ' / 30초'}
                </Type>
              </View>
            )}
          </>
        )}
      </View>
      {busy ? (
        <Note kind="caption">
          {progress?.frame ? '촬영이 끝났어요. 잠시만 기다려 주세요.' : '옆모습을 유지해 주세요.'}
        </Note>
      ) : !error ? (
        <Note kind="caption">골반까지 보이면 상체도 비교해요. 30초 영상은 저장할 때만 기기에 남아요.</Note>
      ) : null}
    </Page>
  );
}
