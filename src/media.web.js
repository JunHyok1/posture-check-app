import React, { forwardRef, useEffect, useRef, useImperativeHandle } from 'react';
function access(mode, operation) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('posture-check-media', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('clips');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction('clips', mode);
      const request = operation(tx.objectStore('clips'));
      tx.oncomplete = () => {
        db.close();
        resolve(request.result);
      };
      tx.onabort = () => {
        db.close();
        reject(tx.error);
      };
    };
  });
}
export const persist = (id, blob) => access('readwrite', (s) => s.put(blob, id));
export const removeMedia = (ids) =>
  ids.length ? access('readwrite', (s) => ids.map((id) => s.delete(id)).at(-1)) : Promise.resolve();
export const discard = () => {};
export const Original = forwardRef(function Original(
  { id, media, mirror, onClock, onReady, onMissing, onStop },
  ref,
) {
  const view = useRef();
  useImperativeHandle(ref, () => ({
    seek: (t) => {
      view.current.currentTime = t;
    },
    pause: () => view.current.pause(),
    play: () => view.current.play(),
  }));
  useEffect(() => {
    const el = view.current;
    let url,
      raf,
      live = true,
      prev = -1;
    const sync = () => {
      if (live) onClock(el.currentTime);
    };
    function frame() {
      if (!live) return;
      if (Math.abs(el.currentTime - prev) > 0.048) {
        sync();
        prev = el.currentTime;
      }
      raf = requestAnimationFrame(frame);
    }
    el.onplay = () => {
      cancelAnimationFrame(raf);
      frame();
    };
    el.onpause = () => {
      cancelAnimationFrame(raf);
      sync();
      onStop(false);
    };
    el.onended = () => {
      sync();
      onStop(true);
    };
    el.onseeked = sync;
    el.onloadeddata = () => onReady();
    el.onerror = () => live && onMissing();
    (async () => {
      const blob = media || (await access('readonly', (s) => s.get(id)));
      if (!live) return;
      if (!blob) return onMissing();
      url = URL.createObjectURL(blob);
      el.src = url;
    })().catch(() => live && onMissing());
    return () => {
      live = false;
      cancelAnimationFrame(raf);
      el.onpause = el.onplay = el.onended = el.onerror = el.onloadeddata = el.onseeked = null;
      el.pause();
      el.removeAttribute('src');
      el.load();
      if (url) URL.revokeObjectURL(url);
    };
  }, [id, media]);
  return (
    <video
      ref={view}
      aria-label="촬영 원본"
      playsInline
      muted
      preload="auto"
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        objectFit: 'cover',
        objectPosition: 'center',
        transform: mirror ? 'scaleX(-1)' : 'none',
      }}
    />
  );
});
