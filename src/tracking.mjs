// Sample centers in seconds. Angles are in radians, positive toward the subject's front.
export const fps = 3;
export const duration = 30;
export const sampleCount = duration * fps;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const round = (x) => Math.round(x * 10000) / 10000;
function median(xs) {
  const a = xs.filter(Number.isFinite).sort((x, y) => x - y);
  return a.length ? (a[Math.floor((a.length - 1) / 2)] + a[Math.floor(a.length / 2)]) / 2 : null;
}
function validPoint(p) {
  return Array.isArray(p) && p.length === 2 && p.every((x) => Number.isFinite(x) && x > 0 && x < 1);
}
function frame(p, dir) {
  if (!validPoint(p?.ear) || !validPoint(p?.shoulder)) return null;
  const [x, y] = p.shoulder,
    [ex, ey] = p.ear;
  const dy = (y - ey) * 480,
    dx = dir * (ex - x) * 360;
  if (dy < 10 || Math.hypot(dx, dy) < 25) return null;
  const neck = Math.atan2(dx, dy);
  if (neck < -0.48 || neck > 1.42) return null;
  let head = null,
    torso = null;
  if (validPoint(p.nose)) {
    const forward = dir * (p.nose[0] - ex) * 360;
    if (forward < 6) return null;
    head = Math.atan2((p.nose[1] - ey) * 480, forward);
    if (Math.abs(head) > 1.38) return null;
  }
  if (validPoint(p.hip)) {
    const h = (p.hip[1] - y) * 480;
    if (h > Math.max(61, dy * 1.5)) {
      const a = Math.atan2((x - p.hip[0]) * 360 * dir, h);
      if (a > -0.31 && a < 0.83) torso = a;
    }
  }
  // Limit arm tracking to clear side views with both segments in view.
  const result = { neck, head, torso };
  for (const side of ['left', 'right']) {
    const joints = p[side];
    if (!joints?.every(validPoint)) continue;
    const [s, e, w] = joints;
    const dx = (e[0] - s[0]) * 360 * dir,
      dy = (e[1] - s[1]) * 480;
    const fx = (w[0] - e[0]) * 360 * dir,
      fy = (e[1] - w[1]) * 480;
    const ratio = Math.hypot(dx, dy) / Math.hypot(fx, fy);
    if (dy < 25 || fx < 20 || ratio < 0.53 || ratio > 1.85) continue;
    result[side + 'Arm'] = clamp(Math.atan2(dx, dy), -0.47, 0.96);
    result[side + 'Fore'] = clamp(Math.atan2(fy, fx), -0.45, 0.95);
  }
  return result;
}
function stable(seq, key) {
  const raw = seq.map((f) => f?.[key] ?? null);
  // Centered windows avoid introducing a systematic lag relative to the video.
  const clean = raw.map((x, i) => {
    if (x == null) return null;
    const m = median(raw.slice(Math.max(0, i - 1), i + 2));
    const a = raw[i - 1],
      b = raw[i + 1];
    const isolated = Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) < 0.04;
    return Math.abs(x - m) > (isolated ? 0.045 : 0.17) ? m : x;
  });
  return clean.map((x, i) => {
    if (x == null) return null;
    const a = clean[i - 1] ?? x,
      b = clean[i + 1] ?? x;
    return round((a + 4 * x + b) / 6);
  });
}
// Missing values never count toward the score. Only interpolate short gaps for playback.
function visualCurve(xs, fallback) {
  let last = -1;
  return xs.map((x, i) => {
    if (x != null) {
      last = i;
      return x;
    }
    const next = xs.findIndex((v, j) => j > i && v != null);
    if (last < 0) return xs[next] ?? fallback;
    if (next < 0 || next - last > fps + 1) return xs[last];
    return xs[last] + ((xs[next] - xs[last]) * (i - last)) / (next - last);
  });
}
function poseAt(neck, torso, head) {
  const lean = clamp(torso, -0.27, 0.59);
  const drop = clamp(neck - lean, -0.4, 0.86);
  return {
    lean: round(lean),
    drop: round(drop),
    nod: round(clamp(head - 0.12, -0.44, 0.78)),
    shoulder: round(clamp(drop * 0.09 + lean * 0.08, -0.06, 0.14)),
  };
}
export const suggested = Object.freeze({ neck: 0, torso: 0 });
export const degrees = (x) => Math.round((x * 180) / Math.PI);
const rad = (x) => (x * Math.PI) / 180;
export const goalTrack = (g) => poseAt(rad(g.neck), rad(g.torso), 0.12);
export const goalLabel = (g) => (g.neck === 0 && g.torso === 0 ? '추천 자세' : '내 기준 자세');
export const displayAngle = (x) => (x === 0 ? '0°' : (x > 0 ? '앞 ' : '뒤 ') + Math.abs(x) + '°');
export const goalText = (g) => '목 ' + displayAngle(g.neck) + ' · 상체 ' + displayAngle(g.torso);
export function motion(points) {
  const forward = median(
    points.map((p) => (validPoint(p?.nose) && validPoint(p.ear) ? p.nose[0] - p.ear[0] : null)),
  );
  const direction =
    (forward ??
      median(
        points.map((p) => (validPoint(p?.ear) && validPoint(p.shoulder) ? p.ear[0] - p.shoulder[0] : null)),
      )) < 0
      ? -1
      : 1;
  const frames = points.map((p) => frame(p, direction));
  const neck = stable(frames, 'neck'),
    head = stable(frames, 'head'),
    hip = stable(frames, 'torso');
  const enough = (xs) => xs.filter(Number.isFinite).length >= Math.ceil(points.length * 0.8);
  const torso = enough(hip) ? hip : hip.map(() => null);
  const count = neck.filter(Number.isFinite).length;
  if (
    count < Math.ceil((points.length * 2) / 3) ||
    !neck.slice(0, 5 * fps).some(Number.isFinite) ||
    !neck.slice(-5 * fps).some(Number.isFinite)
  )
    return null;
  const angles = neck.map((n, i) => (n == null ? null : [n, head[i], torso[i]]));
  const n = visualCurve(neck, 0.18),
    h = visualCurve(head, 0.12),
    t = visualCurve(torso, 0.06);
  const tracks = n.map((value, i) => poseAt(value, t[i], h[i]));
  const arms = [];
  for (const side of ['left', 'right']) {
    const arm = stable(frames, side + 'Arm'),
      fore = stable(frames, side + 'Fore');
    if (!enough(arm) || !enough(fore)) continue;
    arms.push(side);
    const a = visualCurve(arm, 0),
      f = visualCurve(fore, 0);
    tracks.forEach((t, i) => {
      t[side + 'Arm'] = a[i];
      t[side + 'Fore'] = f[i];
    });
  }
  // Constrain changes after tracking gaps. Do not alter body scale or infer unseen leg motion.
  for (let i = 1; i < tracks.length; i++)
    for (const key in tracks[i]) {
      const limit = key === 'lean' ? 0.104 : 0.2;
      tracks[i][key] = round(clamp(tracks[i][key], tracks[i - 1][key] - limit, tracks[i - 1][key] + limit));
    }
  return {
    angles,
    tracks,
    arms,
    direction,
    upperOnly: !enough(hip),
    valid: Math.round((duration * count) / points.length),
    fps: points.length / duration,
  };
}
// Cosine of concatenated unit direction vectors. A joint contributes only if seen in both clips.
export function compare(a, b) {
  if (!a?.length || a.length !== b?.length) return null;
  const series = a.map((angles, i) => {
    if (!angles || !b[i]) return null;
    const dots = angles.flatMap((x, j) =>
      Number.isFinite(x) && Number.isFinite(b[i][j]) ? [Math.cos(x - b[i][j])] : [],
    );
    return dots.length ? round(dots.reduce((v, x) => v + x, 0) / dots.length) : null;
  });
  const overlap = series.filter(Number.isFinite);
  if (overlap.length < a.length / 2) return null;
  const mean = overlap.reduce((v, x) => v + x, 0) / overlap.length;
  return {
    score: Math.round(100 * clamp(mean, 0, 1)),
    series,
    compared: Math.round((duration * overlap.length) / a.length),
  };
}
export function measured(points, created, goal, method) {
  if (points.length !== sampleCount) return null;
  const tracking = motion(points);
  if (!tracking) return null;
  const { neck, torso } = goal ?? suggested;
  // Compare only the two directions the user can set. Head pitch and arms are animation channels.
  const baseline = Array(sampleCount).fill([rad(neck), null, rad(torso)]);
  const match = compare(tracking.angles, baseline);
  const typical = [0, 2].map((j) => {
    const values = tracking.angles.map((a) => a?.[j]).filter(Number.isFinite);
    return values.length ? degrees(median(values)) : null;
  });
  return {
    created,
    method,
    tracking,
    goal: { neck, torso },
    typical,
    referenceId: neck + ':' + torso,
    valid: tracking.valid,
    ...match,
  };
}

export function secondScores(series) {
  if (!Array.isArray(series) || !series.length) return [];
  return Array.from({ length: duration }, (_, i) => {
    const part = series
      .slice(Math.round((i * series.length) / duration), Math.round(((i + 1) * series.length) / duration))
      .filter(Number.isFinite);
    return part.length ? Math.round(100 * clamp(part.reduce((a, b) => a + b, 0) / part.length, 0, 1)) : null;
  });
}
