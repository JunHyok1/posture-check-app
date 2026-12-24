import React, { forwardRef, useImperativeHandle, useMemo, useRef } from 'react';
import { View } from 'react-native';
import { WebView } from 'react-native-webview';
import { viewerHtml } from './mannequinRuntime';
export default forwardRef(function Mannequin3D({ onData, avatar = false, future = false }, ref) {
  const view = useRef(),
    ready = useRef(false),
    pending = useRef([]);
  const source = useMemo(() => ({ html: viewerHtml(future || avatar) }), [future, avatar]);
  const inject = (c) => view.current?.injectJavaScript('window.cmd(' + JSON.stringify(c) + ');true;');
  useImperativeHandle(ref, () => ({
    send(command) {
      if (ready.current) inject(command);
      else pending.current.push(command);
    },
  }));
  return (
    <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}>
      <WebView
        ref={view}
        source={source}
        originWhitelist={['*']}
        javaScriptEnabled
        scrollEnabled={false}
        style={{ backgroundColor: 'transparent' }}
        onError={() => onData({ error: 'load' })}
        onMessage={(e) => {
          const data = JSON.parse(e.nativeEvent.data);
          if (data.ready) {
            ready.current = true;
            onData(data);
            pending.current.splice(0).forEach(inject);
            return;
          }
          onData(data);
        }}
      />
    </View>
  );
});
