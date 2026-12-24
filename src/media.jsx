import React, { forwardRef, useImperativeHandle, useEffect } from 'react';
import { useVideoPlayer, VideoView } from 'expo-video';
import { documentDirectory, deleteAsync, copyAsync } from 'expo-file-system/legacy';
const uri = (id) => documentDirectory + 'posture-' + Number(id) + '.mp4';
export const persist = (id, media) => copyAsync({ from: media, to: uri(id) });
export const discard = (media) => media && deleteAsync(media, { idempotent: true }).catch(() => {});
export const removeMedia = (ids) => Promise.all(ids.map((id) => deleteAsync(uri(id), { idempotent: true })));
export const Original = forwardRef(function Original(
  { id, media, onClock, onReady, onMissing, onStop },
  ref,
) {
  const player = useVideoPlayer(media || uri(id), (p) => {
    p.muted = true;
    p.timeUpdateEventInterval = 0.06;
  });
  useImperativeHandle(
    ref,
    () => ({
      seek: (t) => {
        player.currentTime = t;
      },
      play: () => player.play(),
      pause: () => player.pause(),
    }),
    [player],
  );
  useEffect(() => {
    function status({ status }) {
      if (status === 'readyToPlay') onReady();
      if (status === 'error') onMissing();
    }
    const subs = [
      player.addListener('statusChange', status),
      player.addListener('playToEnd', () => onStop(true)),
      player.addListener('timeUpdate', (e) => onClock(e.currentTime)),
    ];
    status(player);
    return () => subs.forEach((sub) => sub.remove());
  }, [player]);
  return (
    <VideoView
      style={{ width: '100%', height: '100%' }}
      surfaceType="textureView"
      nativeControls={false}
      contentFit="cover"
      player={player}
    />
  );
});
