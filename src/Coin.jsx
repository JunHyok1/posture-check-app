import React from 'react';
import { Svg, Path, Circle } from 'react-native-svg';

export function Coin({ size = 18 }) {
  return (
    <Svg viewBox="0 0 24 24" width={size} height={size}>
      <Circle cx="12" cy="12" r="11" fill="#E9980A" />
      <Circle cx="12" cy="11.3" r="10.5" fill="#FFCB40" />
      <Circle cx="12" cy="11.4" r="7.8" stroke="#EAA019" strokeWidth="1.25" fill="#FFB624" />
      <Path d="M12 5.6 13.9 9.5 18 11.4 13.9 13.4 12 17.3 10 13.4 6 11.4 10 9.5Z" fill="#FFF8D8" />
    </Svg>
  );
}
