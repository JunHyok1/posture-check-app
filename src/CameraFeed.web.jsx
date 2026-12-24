import { sampleCount } from './tracking.mjs';
import React, { useEffect, useRef } from 'react';

export const openSettings = null;
export function CameraFeed({ facing, onReady, onError, onPause }) {
  const ref = useRef(null);
  useEffect(() => {
    const video = ref.current;
    let active = true,
      stream;
    function release() {
      active = false;
      stream?.getTracks().forEach((track) => track.stop());
      video.srcObject = null;
    }
    function hide() {
      if (document.hidden && active) {
        release();
        onPause();
      }
    }
    function leave() {
      if (active) {
        release();
        onPause();
      }
    }
    function take() {
      if (!active || video.readyState < 2 || !video.videoWidth) throw Error('No camera frame');
      const canvas = document.createElement('canvas');
      const ratio = 3 / 4;
      const w = video.videoWidth,
        h = video.videoHeight;
      canvas.width = 360;
      canvas.height = Math.round(canvas.width / ratio);
      const ctx = canvas.getContext('2d');
      if (facing === 'front') {
        ctx.translate(canvas.width, 0);
        ctx.scale(-1, 1);
      }
      ctx.fillStyle = '#888';
      ctx.fillRect(0, 0, 360, 480);
      const scale = Math.min(360 / w, 480 / h);
      ctx.drawImage(
        video,
        (video.videoWidth - w) / 2,
        (video.videoHeight - h) / 2,
        w,
        h,
        (360 - w * scale) / 2,
        (480 - h * scale) / 2,
        w * scale,
        h * scale,
      );
      return canvas.toDataURL('image/jpeg', 0.86);
    }
    async function record(progress) {
      const samples = Array(sampleCount).fill(null),
        chunks = [];
      const recorder = new MediaRecorder(stream, { videoBitsPerSecond: 2600000 });
      const completed = new Promise((resolve) => {
        recorder.ondataavailable = (e) => {
          if (e.data.size) chunks.push(e.data);
        };
        recorder.onerror = () => resolve(null);
        recorder.onstop = () => resolve(new Blob(chunks, { type: recorder.mimeType || chunks[0]?.type }));
      });
      recorder.start(1000);
      const start = performance.now(),
        created = Date.now();
      const wait = (ms) =>
        new Promise((resolve) => setTimeout(resolve, Math.max(0, start + ms - performance.now())));
      let last = -1;
      try {
        for (let i = 0; i < sampleCount; i++) {
          await wait(((i + 0.5) * 30000) / sampleCount);
          if (!active || recorder.state !== 'recording') throw Error('cancel');
          if (
            performance.now() - start < ((i + 1) * 30000) / sampleCount &&
            video.readyState >= 2 &&
            video.currentTime > last
          ) {
            samples[i] = take();
            last = video.currentTime;
          }
          progress(Math.floor(((i + 1) * 30) / sampleCount));
        }
        await wait(30000);
        if (!active) throw Error('cancel');
      } finally {
        if (recorder.state === 'recording') recorder.stop();
      }
      const media = await completed;
      if (!media?.size) throw Error('video');
      return { frames: samples, media, created, mirror: facing === 'front' };
    }
    async function start() {
      if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) return onError('unsupported');
      try {
        // getUserMedia reuses a valid browser grant without an extra in-app dialog.
        stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: {
            facingMode: { ideal: facing === 'front' ? 'user' : 'environment' },
            width: { ideal: 960 },
            height: { ideal: 1280 },
            aspectRatio: { ideal: 0.75 },
          },
        });
        if (!active) {
          release();
          return;
        }
        const track = stream.getVideoTracks()[0];
        track.onended = () => {
          if (active) {
            release();
            onError('unavailable');
          }
        };
        video.srcObject = stream;
        await video.play();
        if (active) onReady(record);
      } catch (error) {
        if (!active) return;
        release();
        onError(
          error.name === 'NotAllowedError' || error.name === 'SecurityError'
            ? 'denied'
            : error.name === 'NotFoundError'
              ? 'missing'
              : 'unavailable',
        );
      }
    }
    document.addEventListener('visibilitychange', hide);
    window.addEventListener('pagehide', leave);
    if (document.hidden) hide();
    else start();
    return () => {
      document.removeEventListener('visibilitychange', hide);
      window.removeEventListener('pagehide', leave);
      release();
    };
  }, [facing]);
  return (
    <video
      ref={ref}
      aria-label="실시간 카메라"
      muted
      autoPlay
      playsInline
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        objectFit: 'cover',
        objectPosition: 'center',
        transform: facing === 'front' ? 'scaleX(-1)' : 'none',
      }}
    />
  );
}
