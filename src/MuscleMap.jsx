import React from 'react';
import { View, Image } from 'react-native';
import { art } from './art';
import { areas } from './model.mjs';

export const painColor = ['transparent', '#FF9A8F', '#E8291F'];
const layer = { neck: 'muscleNeck', shoulders: 'muscleShoulders', upperBack: 'muscleUpperBack', lowerBack: 'muscleLowerBack' };
// The anatomical mannequin with each affected muscle group tinted:
// red where pain is likely, light red where it can lead to injury later.
// crop < 1 shows only the top part of the picture (the upper body).
export function MuscleMap({ map, width = 342, crop = 1, children, label = '근육 상태를 표시한 마네킹' }) {
  const h = width * 1.5;
  return (
    <View
      accessibilityLabel={label}
      style={{ width: '100%', maxWidth: width, aspectRatio: 1 / (1.5 * crop), alignSelf: 'center', overflow: 'hidden' }}
    >
      <View style={{ position: 'absolute', left: 0, right: 0, top: 0, aspectRatio: 1 / 1.5 }}>
        <Image source={art.body} resizeMode="stretch" fadeDuration={0} style={{ width: '100%', height: '100%' }} />
        {map &&
          areas.map((k) =>
            map[k] ? (
              <Image
                key={k}
                source={art[layer[k]]}
                resizeMode="stretch"
                fadeDuration={0}
                style={{
                  position: 'absolute',
                  left: 0,
                  top: 0,
                  width: '100%',
                  height: '100%',
                  tintColor: painColor[map[k]],
                  opacity: map[k] === 2 ? 0.72 : 0.62,
                }}
              />
            ) : null,
          )}
        {children}
      </View>
    </View>
  );
}
