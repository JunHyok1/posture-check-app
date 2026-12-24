import React, { useState, useEffect } from 'react';
import { View } from 'react-native';
import { color, center, row, Type, Picture } from './ui';
export function RepCounter({ move, finish, pace = 3 }) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const timer = setTimeout(() => {
      if (step === 9) finish();
      else setStep(step + 1);
    }, pace * 1000);
    return () => clearTimeout(timer);
  }, [step, finish, pace]);
  const count = Math.floor(step / 2) + 1;
  return (
    <>
      <Picture name={move === 0 ? 'neck' : 'shoulder'} />
      <View style={{ gap: 12 }}>
        <Type kind="display" tone="primary">
          {(move === 0 ? ['왼쪽', '오른쪽'] : ['앞으로', '뒤로'])[step % 2]} {count} / 5
        </Type>
        <View style={[row, center, { gap: 6 }]}>
          {[1, 2, 3, 4, 5].map((i) => (
            <View
              key={i}
              style={{
                height: 6,
                width: 40,
                borderRadius: 3,
                backgroundColor: i <= count ? color.primary : color.line,
              }}
            />
          ))}
        </View>
      </View>
    </>
  );
}
