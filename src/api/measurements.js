// 측정 기록 API (measurements 테이블)
import { supabase, currentUserId } from '../lib/supabase';
import { toRow, fromRow, summaryColumns } from './measurementRow.mjs';

function check(error) {
  if (error) throw new Error(error.message);
}

// 측정 저장 (촬영 결과 화면의 "저장")
// record: src/tracking.mjs measured()의 반환값
export async function saveMeasurement(record, { videoPath = null } = {}) {
  const user_id = await currentUserId();
  const { data, error } = await supabase
    .from('measurements')
    .insert({ user_id, ...toRow(record), video_path: videoPath })
    .select()
    .single();
  check(error);
  return fromRow(data);
}

// 기록 목록 (최신순). cva_timeline은 빼고 가져옴
// before: 이 시각(ms)보다 이전 기록만 (더 보기)
export async function listMeasurements({ limit = 50, before } = {}) {
  let query = supabase
    .from('measurements')
    .select(summaryColumns)
    .order('started_at', { ascending: false })
    .limit(limit);
  if (before) query = query.lt('started_at', new Date(before).toISOString());
  const { data, error } = await query;
  check(error);
  return data.map(fromRow);
}

// 기록 상세 (cva_timeline 포함)
export async function getMeasurement(id) {
  const { data, error } = await supabase.from('measurements').select().eq('id', id).single();
  check(error);
  return fromRow(data);
}

// 홈: 가장 최근 기록 1개 (cva_timeline 포함). 없으면 null
export async function latestMeasurement() {
  const { data, error } = await supabase
    .from('measurements')
    .select()
    .order('started_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  check(error);
  return data ? fromRow(data) : null;
}

// 점수 추이 그래프용: 최근 n개의 시각과 점수
export async function scoreHistory(limit = 10) {
  const { data, error } = await supabase
    .from('measurements')
    .select('id, started_at, overall_score')
    .order('started_at', { ascending: false })
    .limit(limit);
  check(error);
  return data.map((r) => ({ id: r.id, created: new Date(r.started_at).getTime(), score: r.overall_score }));
}

// 기록 삭제
export async function deleteMeasurement(id) {
  const { error } = await supabase.from('measurements').delete().eq('id', id);
  check(error);
}
