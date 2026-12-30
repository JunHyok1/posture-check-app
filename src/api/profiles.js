// 프로필 API (profiles 테이블: id, username, birth_year, gender)
import { supabase, currentUserId } from '../lib/supabase';

function check(error) {
  if (error) throw new Error(error.message);
}

// 내 프로필. 아직 없으면 null (첫 로그인 → 온보딩으로)
export async function getProfile() {
  const id = await currentUserId();
  const { data, error } = await supabase.from('profiles').select().eq('id', id).maybeSingle();
  check(error);
  return data;
}

// 프로필 생성 또는 수정
// profile: { username, birthYear, gender } — 앱의 nickname은 username으로 넘김
export async function saveProfile({ username, birthYear = null, gender = null }) {
  const id = await currentUserId();
  const { data, error } = await supabase
    .from('profiles')
    .upsert({ id, username, birth_year: birthYear, gender })
    .select()
    .single();
  check(error);
  return data;
}
