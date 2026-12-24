import React, { useEffect, useRef } from 'react';
import { html } from './poseRuntime';
export default function Engine({ payload, onData }) {
  const ref = useRef(),
    listener = useRef(onData);
  listener.current = onData;
  useEffect(() => {
    const receive = (e) => {
      if (e.source === ref.current?.contentWindow) listener.current(e.data);
    };
    window.addEventListener('message', receive);
    return () => window.removeEventListener('message', receive);
  }, []);
  return (
    <iframe
      title="자세 분석"
      aria-hidden="true"
      ref={ref}
      tabIndex={-1}
      sandbox="allow-scripts"
      srcDoc={html}
      style={{ position: 'absolute', width: 1, height: 1, opacity: 0, pointerEvents: 'none' }}
      onLoad={() =>
        ref.current?.contentWindow.postMessage(
          { ...payload, offline: payload.marks ? null : document.getElementById('mp-offline')?.textContent },
          '*',
        )
      }
    />
  );
}
