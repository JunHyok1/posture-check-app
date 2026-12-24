import React, { useRef, useState, useEffect } from 'react';
import { View, useWindowDimensions } from 'react-native';
import { variants } from './wardrobe.mjs';
import { Glyph } from './Glyph';
import { Tap, Note, color, center, fill } from './ui';
import { featuredPose } from './model.mjs';
import Mannequin3D from './Mannequin3D';
import { MuscleMap } from './MuscleMap';
export function HomeModel({ record, found, look, shop }) {
  const stage = useRef(),
    { height } = useWindowDimensions(),
    [status, setStatus] = useState('loading');
  useEffect(() => {
    if (status !== 'loading') return;
    const id = setTimeout(() => setStatus('error'), 16000);
    return () => clearTimeout(id);
  }, [status]);
  function receive(msg) {
    if (msg.error) {
      setStatus('error');
      return;
    }
    if (!msg.ready) return;
    const selected = featuredPose(record);
    const notes = record
      ? [
          found.neck.title + ' · ' + record.valid + '초 측정',
          selected ? found.back.title : '어깨 위치가 확인된 촬영 기록이 필요해요.',
        ]
      : ['옆에서 촬영할 때 귀와 어깨가 보이게 앉아 주세요.', '어깨부터 허리까지 화면 안에 담아 주세요.'];
    stage.current?.send({ outfit: variants(look), home: { ...selected, notes } });
    setStatus('ready');
  }
  return (
    <View
      style={{
        backgroundColor: '#F6F8FC',
        overflow: 'hidden',
        borderRadius: 22,
        height: Math.min(436, Math.max(310, height - 444)),
        width: '100%',
      }}
    >
      {status === 'error' ? (
        <View style={[center, { flex: 1 }]}>
          <MuscleMap width={178} />
          <Note kind="caption">이 기기에서 3D를 열 수 없어요.</Note>
        </View>
      ) : (
        <Mannequin3D avatar ref={stage} onData={receive} />
      )}
      {status === 'loading' && (
        <View pointerEvents="none" style={[center, fill, { backgroundColor: color.surface }]}>
          <Note kind="small">3D 자세를 준비하고 있어요</Note>
        </View>
      )}
      <Tap
        accessibilityLabel="아바타 상점"
        onPress={shop}
        style={[
          center,
          {
            position: 'absolute',
            top: 12,
            left: 12,
            width: 40,
            height: 40,
            borderRadius: 14,
            backgroundColor: 'white',
            boxShadow: '0 3px 13px #33476c14',
          },
        ]}
      >
        <Glyph name="store" size={22} />
      </Tap>
    </View>
  );
}
