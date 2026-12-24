import React, { forwardRef, useLayoutEffect, useImperativeHandle, useRef } from 'react';
import { viewerHtml } from './mannequinRuntime';
// An iframe takes its size from the host; a viewport tag would rescale it on high-DPI screens.
const html = (future) => viewerHtml(future).replace(/<meta name="viewport"[^>]*>/, '');
// Commands wait until the three.js page reports ready.
export default forwardRef(function Mannequin3D({ onData, avatar = false, future = false }, ref) {
  const frame = useRef(),
    ready = useRef(false),
    pending = useRef([]),
    listener = useRef(onData);
  listener.current = onData;
  useImperativeHandle(ref, () => ({
    send(command) {
      if (ready.current) frame.current?.contentWindow.postMessage(command, '*');
      else pending.current.push(command);
    },
  }));
  useLayoutEffect(() => {
    const receive = (e) => {
      if (e.source !== frame.current?.contentWindow) return;
      if (e.data?.ready) {
        ready.current = true;
        listener.current(e.data);
        pending.current.splice(0).forEach((c) => frame.current.contentWindow.postMessage(c, '*'));
        return;
      }
      listener.current(e.data);
    };
    window.addEventListener('message', receive);
    return () => window.removeEventListener('message', receive);
  }, []);
  return (
    <iframe
      title={future ? '3D 자세 시뮬레이션' : avatar ? '3D 아바타' : '3D 마네킹'}
      ref={frame}
      // The frame is isolated and receives only posture data.
      // It runs only the renderer above and receives landmark numbers.
      sandbox="allow-scripts"
      srcDoc={React.useMemo(() => html(future || avatar), [future, avatar])}
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0 }}
    />
  );
});
