import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import Mannequin3D from './Mannequin3D';
import { featuredPose } from './model.mjs';
import { panel } from './Analysis';
import { Page, Type, Note, Button, color, center, fill } from './ui';

export function Future({ nav, record }) {
  const stage = useRef();
  const selected = useMemo(() => featuredPose(record), [record]);
  const [status, setStatus] = useState('loading');
  const [attempt, retry] = useState(0);
  useEffect(() => {
    if (!selected || status !== 'loading') return;
    const id = setTimeout(() => setStatus('error'), 16000);
    return () => clearTimeout(id);
  }, [status, attempt, selected]);
  if (!selected) {
    return (
      <Page {...nav} title="이 자세가 계속된다면?" top>
        <View style={panel}>
          <Type>{record ? '최근 기록에 3D 자세 정보가 없어요' : '아직 저장된 기록이 없어요'}</Type>
          <Note kind="caption">
            {record
              ? '옆모습이 잘 보이도록 다시 촬영하고 저장해 주세요.'
              : '자세를 촬영하고 결과를 저장하면 변화를 볼 수 있어요.'}
          </Note>
        </View>
      </Page>
    );
  }
  function receive(msg) {
    if (msg.error) return setStatus('error');
    if (!msg.ready) return;
    stage.current?.send({
      future: {
        pose: selected.poses[selected.start],
        base: selected.poses[0],
        source: '최근 촬영',
      },
    });
    setStatus('ready');
  }
  return (
    <Page {...nav} title="이 자세가 계속된다면?" top>
      <View
        style={{
          flexGrow: 1,
          minHeight: 410,
          width: '100%',
          overflow: 'hidden',
          backgroundColor: '#F6F8FC',
          borderRadius: 22,
        }}
      >
        {status === 'error' ? (
          <View style={[center, { flex: 1, padding: 22, gap: 16 }]}>
            <Note kind="caption">3D 보기를 열 수 없어요. WebGL 지원을 확인해 주세요.</Note>
            <Button
              variant="secondary"
              onPress={() => {
                retry(attempt + 1);
                setStatus('loading');
              }}
            >
              다시 시도
            </Button>
          </View>
        ) : (
          <Mannequin3D future key={attempt} ref={stage} onData={receive} />
        )}
        {status === 'loading' && (
          <View pointerEvents="none" style={[fill, center, { backgroundColor: color.surface }]}>
            <Note kind="small">3D 자세를 준비하고 있어요</Note>
          </View>
        )}
      </View>
    </Page>
  );
}
