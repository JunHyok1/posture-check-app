export const moves = ['목', '어깨'];
export const initial = {
  facing: 'front',
  delay: 3,
  guide: true,
  pace: 3,
  reminderStart: null,
  records: [],
  reminder: false,
  hour: 18,
  repeat: '매주',
  weekday: null,
  scheduledAt: null,
  feedback: null,
  alarms: null,
  profile: { pain: [], desk: null, chair: null },
};
export const DAY = 86400000;
export function hourLabel(h) {
  return (h < 12 ? '오전 ' : '오후 ') + (h % 12 || 12) + '시';
}
export function recordTimestamp(t) {
  const d = new Date(t);
  const pad = (n) => String(n).padStart(2, '0');
  return {
    date: [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join('.'),
    time: pad(d.getHours()) + ':' + pad(d.getMinutes()),
  };
}
export function stamp(t, short = false) {
  const d = new Date(t);
  return d.getMonth() + 1 + '/' + d.getDate() + (short ? '' : '  ' + recordTimestamp(t).time);
}
export function previous(records, r) {
  return records.find((x) => r.created - x.created >= DAY);
}
export function trend(records) {
  const list = [];
  for (const r of records) {
    if (!list.length || list.at(-1).created - r.created >= DAY) list.push(r);
    if (list.length === 7) break;
  }
  return list.reverse();
}
const round = (x) => Math.round(x * 10) / 10;
function median(values) {
  const v = values.filter(Number.isFinite).sort((a, b) => a - b);
  return round((v[Math.floor((v.length - 1) / 2)] + v[Math.floor(v.length / 2)]) / 2);
}
// Points are normalized on the 360 x 480 image shown in the result.
export function angle(p) {
  if (!p || ![...p.ear, ...p.shoulder].every((v) => Number.isFinite(v) && v >= 0 && v <= 1)) return null;
  const dx = Math.abs(p.ear[0] - p.shoulder[0]) * 360,
    dy = (p.shoulder[1] - p.ear[1]) * 480;
  if (dy < 10 || Math.hypot(dx, dy) < 25) return null;
  return round((Math.atan2(dy, dx) * 180) / Math.PI);
}
export function summarize(points, created, method) {
  const angles = points.map(angle);
  const valid = angles.filter(Number.isFinite);
  const start = angles.slice(0, 5).filter(Number.isFinite),
    end = angles.slice(-5).filter(Number.isFinite);
  if (angles.length !== 30 || valid.length < 20 || start.length < 3 || end.length < 3) return null;
  const first = median(start),
    last = median(end);
  const drops = angles.map((a) => a != null && first - a >= 5 - 1e-8);
  const spans = [];
  let run = 0;
  for (let i = 0; i <= angles.length; i++) {
    if (drops[i]) run++;
    else {
      if (run >= 3) spans.push([i - run + 1, i]);
      run = 0;
    }
  }
  return {
    created,
    method,
    angles,
    first,
    last,
    typical: median(valid),
    valid: valid.length,
    score: Math.round(100 * (1 - drops.filter(Boolean).length / valid.length)),
    spans,
  };
}
export function change(a, b) {
  const d = round(b - a);
  return d === 0 ? '변화 없음' : Math.abs(d) + '° ' + (d > 0 ? '증가' : '감소');
}
// Landmarks kept by poseRuntime, in order. Each frame is a flat [x, y, z, ...] array in metres.
export const joints = [
  'nose',
  'leftEar',
  'rightEar',
  'leftShoulder',
  'rightShoulder',
  'leftElbow',
  'rightElbow',
  'leftWrist',
  'rightWrist',
  'leftHip',
  'rightHip',
  'leftKnee',
  'rightKnee',
  'leftAnkle',
  'rightAnkle',
  'leftHeel',
  'rightHeel',
  'leftToe',
  'rightToe',
];
// Fill seconds without a detection from the nearest detected seconds, then
// smooth jitter with a [1 2 1] kernel. Returns null if fewer than two seconds were found.
export function fillPoses(poses) {
  const size = joints.length * 3;
  if (!Array.isArray(poses)) return null;
  const found = poses
    .map((p, i) => (Array.isArray(p) && p.length === size && p.every(Number.isFinite) ? i : -1))
    .filter((i) => i >= 0);
  if (found.length < 2) return null;
  const filled = poses.map((_, i) => {
    const after = found.find((j) => j >= i),
      before = found.findLast((j) => j <= i);
    if (before == null) return poses[after];
    if (after == null || after === before) return poses[before];
    const f = (i - before) / (after - before);
    return poses[before].map((v, k) => v + (poses[after][k] - v) * f);
  });
  return filled.map((p, i) => {
    const a = filled[Math.max(0, i - 1)],
      b = filled[Math.min(filled.length - 1, i + 1)];
    return p.map((v, k) => Math.round(((a[k] + 2 * v + b[k]) / 4) * 1000) / 1000);
  });
}
// Forward lean of the upper body in degrees: shoulder centre vs hip centre,
// measured from vertical; positive means toward the face (nose side).
export function lean(f) {
  const mid = (a, b) => [0, 1, 2].map((k) => (f[3 * a + k] + f[3 * b + k]) / 2);
  const s = mid(3, 4),
    h = mid(9, 10);
  const dx = s[0] - h[0],
    dy = s[1] - h[1],
    dz = s[2] - h[2];
  const nx = f[0] - s[0],
    nz = f[2] - s[2];
  const sign = dx * nx + dz * nz < 0 ? -1 : 1;
  return round((sign * Math.atan2(Math.hypot(dx, dz), dy) * 180) / Math.PI);
}
// Heat per second for the replay: how far the neck angle dropped and the upper body
// leaned forward compared with the first 5 seconds. 0 = unchanged, 1 = 14 degrees or more.
export function heat(record, poses) {
  const level = (d) => Math.round(Math.min(1, Math.max(0, (d - 2) / 12)) * 100) / 100;
  const near = (list, i) => {
    for (let d = 0; d < list.length; d++) {
      if (Number.isFinite(list[i - d])) return list[i - d];
      if (Number.isFinite(list[i + d])) return list[i + d];
    }
    return null;
  };
  const neckDrop = record.angles.map((_, i) => {
    const a = near(record.angles, i);
    return a == null ? 0 : record.first - a;
  });
  const leans = poses ? poses.map(lean) : [];
  const base = leans.length ? median(leans.slice(0, 5)) : 0;
  const backDrop = leans.map((v) => v - base);
  const peak = (list) => round(Math.max(0, ...list));
  return {
    neck: neckDrop.map(level),
    back: backDrop.map(level),
    peak: { neck: peak(neckDrop), back: peak(backDrop) },
  };
}
// What the user should know about one measurement, in plain words with no angles.
// level: 0 = kept well, 1 = a little, 2 = clearly worse than at the start.
const grade = (peak) => (peak >= 8 ? 2 : peak >= 3 ? 1 : 0);
// Tips follow what the user set in their profile.
const neckTips = {
  laptop: '노트북 거치대로 화면을 눈높이까지 올리고, 외장 키보드를 써 보세요.',
  monitor: '모니터 윗부분이 눈높이에 오게 올리고, 턱을 살짝 당겨 보세요.',
  phone: '휴대폰을 눈높이까지 들어 올리고, 고개 대신 눈을 내려 보세요.',
};
const backTips = {
  none: '등받이가 없으면 허리 뒤에 쿠션을 받치고, 50분마다 일어나 보세요.',
};
export function insights(record, profile = {}) {
  const pain = profile.pain || [];
  const poses = record.pose ? fillPoses(record.pose) : null;
  const h = heat(record, poses);
  const neck = grade(h.peak.neck),
    back = poses ? grade(h.peak.back) : 0;
  return {
    neck: {
      part: '목',
      level: neck,
      title: neck ? '고개가 앞으로 숙여졌어요' : '고개 각도 변화가 작았어요',
      tip: neck ? neckTips[profile.desk] || '화면을 눈높이로 올리고 턱을 살짝 당겨 보세요.' : '',
      sore: pain.includes('목'),
      move: 0,
    },
    back: {
      part: '어깨',
      level: back,
      title: back ? '상체가 앞으로 기울었어요' : '상체 기울기 변화가 작았어요',
      tip: back ? backTips[profile.chair] || '엉덩이를 의자 안쪽에 붙이고 등받이에 기대 보세요.' : '',
      sore: pain.some((p) => p === '어깨' || p === '등' || p === '허리'),
      move: 1,
    },
  };
}
// One sentence that explains the score without numbers the user has to interpret.
export function verdict(score) {
  if (score >= 85) return '30초 내내 바른 자세를 잘 유지했어요.';
  if (score >= 60) return '대부분 바른 자세였지만 중간에 조금 흐트러졌어요.';
  if (score >= 35) return '절반쯤 지나면서 자세가 무너졌어요.';
  return '시작하고 얼마 지나지 않아 자세가 무너졌어요.';
}
// The most important thing to fix in a record, for list rows and cards.
export function headline(record) {
  const i = insights(record);
  const worst = [i.neck, i.back].sort((a, b) => b.level - a.level)[0];
  return worst.level ? worst.title : '자세를 잘 유지했어요';
}
// Where this posture tends to hurt (2) and where it can lead to injury later if it continues (1).
// Forward head loads the back of the neck first, then the shoulders and upper back;
// a forward-leaning trunk loads the upper back first, then the lower back.
export const areas = ['neck', 'shoulders', 'upperBack', 'lowerBack'];
export const areaNames = { neck: '목 뒤', shoulders: '어깨', upperBack: '등 위쪽', lowerBack: '허리' };
export function painMap(record) {
  const i = insights(record),
    map = { neck: 0, shoulders: 0, upperBack: 0, lowerBack: 0 };
  const mark = (k, v) => (map[k] = Math.max(map[k], v));
  if (i.neck.level === 2) (mark('neck', 2), mark('shoulders', 1), mark('upperBack', 1));
  if (i.neck.level === 1) mark('neck', 1);
  if (i.back.level === 2) (mark('upperBack', 2), mark('lowerBack', 1), mark('shoulders', 1));
  if (i.back.level === 1) mark('upperBack', 1);
  return map;
}

// Share the same measured moment between the home view and the staged illustration.
// Only the pose is carried forward. No future angle, pain or score is inferred.
export function featuredPose(record) {
  const poses = fillPoses(record?.pose);
  if (!poses || poses.length !== record.angles?.length) return null;
  const levels = heat(record, poses);
  const values = levels.neck.map((v, i) =>
    Number.isFinite(record.angles[i]) &&
    record.pose[i]?.length === joints.length * 3 &&
    record.pose[i].every(Number.isFinite)
      ? Math.max(v, levels.back[i])
      : -1,
  );
  const max = Math.max(...values);
  return max < 0 ? null : { poses, heat: levels, start: values.indexOf(max) };
}
