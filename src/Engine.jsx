import React, { useRef, useMemo } from 'react';
import { View } from 'react-native';
import { WebView } from 'react-native-webview';
import { html } from './poseRuntime';
export default function Engine({ payload, onData }) {
  const ref = useRef();
  // Send bounded groups of frames instead of placing a whole 30 s capture in one bridge message.
  function transfer(start = 0) {
    const end = Math.min(payload.frames.length, start + 4);
    const batch = JSON.stringify(payload.frames.slice(start, end));
    const next =
      end === payload.frames.length
        ? 'window.run({frames:window.framesToAnalyze,marks:' +
          JSON.stringify(payload.marks ?? null) +
          '});window.framesToAnalyze=null;'
        : 'window.ReactNativeWebView.postMessage(JSON.stringify({nextBatch:' + end + '}));';
    ref.current?.injectJavaScript(
      (start === 0 ? 'window.framesToAnalyze=[];' : '') +
        'window.framesToAnalyze.push(...' +
        batch +
        ');' +
        next +
        'true;',
    );
  }
  const source = useMemo(() => ({ html }), []);
  return (
    <View pointerEvents="none" style={{ position: 'absolute', width: 1, height: 1, opacity: 0 }}>
      <WebView
        ref={ref}
        source={source}
        originWhitelist={['*']}
        javaScriptEnabled
        onLoad={() => transfer()}
        onError={() => onData({ error: 'load' })}
        onMessage={(e) => {
          const msg = JSON.parse(e.nativeEvent.data);
          if (msg.nextBatch) transfer(msg.nextBatch);
          else onData(msg);
        }}
      />
    </View>
  );
}
