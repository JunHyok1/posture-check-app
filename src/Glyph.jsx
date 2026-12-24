import React from 'react';
import { Svg, Path, Circle } from 'react-native-svg';
const paths = {
  expand: 'M8 4H4v4m12-4h4v4M4 16v4h4m8 0h4v-4M4 4l5 5m11-5-5 5M4 20l5-5m11 5-5-5',
  compare: 'M3 5h18v14H3zM12 5v14M6 12h3m6 0h3',
  replay: 'M4 10a8 8 0 1 1 1 7M4 4v6h6',
  film: 'M3 5h18v14H3zM10 9l5 3-5 3z',
  store:
    'M4 10v9a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-9 M2 8.5l2-5.3h16l2 5.3a3.33 3.33 0 0 1-6.67 0 3.33 3.33 0 0 1-6.66 0 3.33 3.33 0 0 1-6.67 0Z M8.67 8.5l.8-5.3 M15.33 8.5l-.8-5.3 M9.5 21v-6h5v6',
  rotate: 'M5 9c-5 2-4 7 7 7s12-5 7-7M9 12l4 4-4 4M9 5h6',

  future: 'M19.8 7.5A9 9 0 1 0 20.7 15 M20 3v5h-5 M12 7.5V12l3.3 2.1',
  alarm: 'M4 17h16l-2-3V9a6 6 0 0 0-12 0v5z M10 20q2 2 4 0 M12 2v1',
  plus: 'M4 12h16M12 4v16',
  share: 'M12 14.5V3.5 M7.8 7.7L12 3.5l4.2 4.2 M5 11.5v7q0 2 2 2h10q2 0 2-2v-7',
  report: 'M7 3h7l4.5 4.5V19q0 2-2 2H7q-2 0-2-2V5q0-2 2-2z M14 3v4.5h4.5 M8.5 12.5h7 M8.5 16.5h5',
  user: 'M4.5 20.5q1.2-5 7.5-5t7.5 5',
  bulb: 'M9.2 17.5h5.6 M10 21h4 M12 3a6 6 0 0 0-3.6 10.8q.8.7.8 1.7v2h5.6v-2q0-1 .8-1.7A6 6 0 0 0 12 3z',
  spine: 'M12.6 8.4q-2.2 2 -.6 4.3t-.6 4.6 M9.6 21h5',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  camera: 'M8 6.5l1.6-2.3h4.8L16 6.5h3q1.8 0 1.8 1.8v9.4q0 1.8-1.8 1.8H5q-1.8 0-1.8-1.8V8.3q0-1.8 1.8-1.8z',
  front: 'M7 6l2-3h6l2 3h3q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V8q0-2 2-2z M8 17q4-5 8 0',
  back: 'M7 6l2-3h6l2 3h3q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V8q0-2 2-2z M18 9h.2',
  close: 'M6 6l12 12M6 18L18 6',
  play: 'M8 5.5v13l10.5-6.5z',
  pause: 'M9 5.5v13M15 5.5v13',
};
export function Glyph({ name, size = 24, stroke = '#0F1B33' }) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={stroke}
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <Path d={paths[name]} />
      {name === 'front' && <Circle cx={12} cy={11} r={2} />}
      {name === 'back' && <Circle cx={12} cy={13} r={4} />}
      {name === 'camera' && <Circle cx={12} cy={12.6} r={3.4} />}
      {name === 'user' && <Circle cx={12} cy={8.5} r={3.8} />}
      {name === 'spine' && <Circle cx={13} cy={4.6} r={2} />}
    </Svg>
  );
}
