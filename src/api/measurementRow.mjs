// 앱 기록(record) <-> measurements 행 변환. Supabase에 의존하지 않아 테스트 가능.
// record: src/tracking.mjs measured()의 반환값
// 테이블: id, user_id, cva_min, cva_max, cva_avg, overall_score, max_score, min_score,
//         cva_timeline(jsonb), started_at, ended_at, video_path
//
// 앱의 "목 각도"(어깨→귀 선과 수직선 사이 각도, 앞으로 기울면 +)를 cva 컬럼에 저장함.
// 임상 CVA(두개척추각)와는 정의가 다름.

const DEFAULT_FPS = 3;
const toDeg = (r) => (Number.isFinite(r) ? Math.round((r * 1800) / Math.PI) / 10 : null);
const round1 = (x) => Math.round(x * 10) / 10;
const finite = (list) => list.filter(Number.isFinite);

export function toRow(record) {
  if (!record || !Number.isFinite(record.created)) throw new Error('기록에 created가 없어요.');
  const angles = record.tracking?.angles;
  if (!Array.isArray(angles) || !angles.length) throw new Error('기록에 각도 데이터가 없어요.');
  if (!Number.isFinite(record.score)) throw new Error('점수가 없는 기록은 저장할 수 없어요.');

  const fps = record.tracking.fps || DEFAULT_FPS;
  const series = Array.isArray(record.series) ? record.series : [];

  // 시점별: 시간(초), 목 각도, 상체 각도, 그 시점 점수(0~100)
  const timeline = angles.map((a, i) => ({
    t: round1(i / fps),
    cva: toDeg(a?.[0]),
    torso: toDeg(a?.[2]),
    score: Number.isFinite(series[i]) ? Math.round(series[i] * 100) : null,
  }));

  const cvas = finite(timeline.map((p) => p.cva));
  const scores = finite(timeline.map((p) => p.score));
  if (!cvas.length) throw new Error('인식된 목 각도가 없어요.');

  return {
    cva_min: Math.min(...cvas),
    cva_max: Math.max(...cvas),
    cva_avg: round1(cvas.reduce((s, x) => s + x, 0) / cvas.length),
    overall_score: record.score,
    max_score: scores.length ? Math.max(...scores) : record.score,
    min_score: scores.length ? Math.min(...scores) : record.score,
    cva_timeline: timeline,
    started_at: new Date(record.created).toISOString(),
    ended_at: new Date(record.created + (angles.length / fps) * 1000).toISOString(),
  };
}

export function fromRow(row) {
  const timeline = Array.isArray(row.cva_timeline) ? row.cva_timeline : null;
  return {
    id: row.id,
    created: new Date(row.started_at).getTime(),
    endedAt: row.ended_at ? new Date(row.ended_at).getTime() : null,
    score: row.overall_score,
    maxScore: row.max_score,
    minScore: row.min_score,
    cva: { min: row.cva_min, max: row.cva_max, avg: row.cva_avg },
    timeline, // [{ t, cva, torso, score }]; 목록 조회에서는 null
    videoPath: row.video_path ?? null,
  };
}

// 기록 목록 화면용 가벼운 컬럼 (cva_timeline 제외)
export const summaryColumns =
  'id, started_at, ended_at, overall_score, max_score, min_score, cva_min, cva_max, cva_avg, video_path';
