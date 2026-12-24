import { sampleCount } from './tracking.mjs';
import React, { useEffect, useRef, useState } from 'react';
import { AppState, Linking, StyleSheet } from 'react-native';
import { CameraView, Camera } from 'expo-camera';
import { getThumbnailAsync } from 'expo-video-thumbnails';
import { readAsStringAsync, EncodingType, deleteAsync } from 'expo-file-system/legacy';
import { cameraAccess } from './permission.mjs';

export function CameraFeed({ facing, onReady, onError, retry, onPause }) {
  const ref = useRef(null),
    active = useRef(true);
  const [allowed, setAllowed] = useState(false);
  useEffect(() => {
    let mounted = true;
    active.current = true;
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'background') onPause();
    });
    cameraAccess(
      () => Camera.getCameraPermissionsAsync(),
      () => Camera.requestCameraPermissionsAsync(),
      retry,
    )
      .then((status) => {
        if (!mounted) return;
        if (status.granted) setAllowed(true);
        else onError(status.canAskAgain ? 'denied' : 'blocked');
      })
      .catch(() => {
        if (mounted) onError('unavailable');
      });
    return () => {
      mounted = false;
      active.current = false;
      subscription.remove();
    };
  }, []);
  async function record(progress) {
    const start = Date.now();
    const timer = setInterval(() => progress(Math.min(30, Math.floor((Date.now() - start) / 1000))), 500);
    let video,
      delivered = false;
    try {
      video = await ref.current.recordAsync({ maxDuration: 30 });
      if (!video?.uri || Date.now() - start < 29000) throw Error('interrupted');
      clearInterval(timer);
      const frames = Array(sampleCount).fill(null);
      for (let i = 0; i < sampleCount; i++) {
        if (!active.current) throw Error('cancel');
        progress(30, i + 1);
        let frame;
        try {
          frame = await getThumbnailAsync(video.uri, {
            time: Math.round(((i + 0.5) * 30000) / sampleCount),
            quality: 0.7,
          });
          frames[i] =
            'data:image/jpeg;base64,' +
            (await readAsStringAsync(frame.uri, { encoding: EncodingType.Base64 }));
        } catch {
          /* an undecodable frame stays missing */
        } finally {
          if (frame?.uri) await deleteAsync(frame.uri, { idempotent: true });
        }
      }
      delivered = true;
      return { frames, media: video.uri, created: start, mirror: false };
    } finally {
      clearInterval(timer);
      if (!delivered && video?.uri) await deleteAsync(video.uri, { idempotent: true });
    }
  }
  if (!allowed) return null;
  return (
    <CameraView
      ref={ref}
      style={StyleSheet.absoluteFill}
      facing={facing}
      mirror={facing === 'front'}
      mode="video"
      mute
      videoQuality="480p"
      onCameraReady={() => onReady(record)}
      onMountError={() => onError('unavailable')}
    />
  );
}
export const openSettings = () => Linking.openSettings();
