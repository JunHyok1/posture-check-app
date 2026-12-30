// Supabase 클라이언트 (Expo)
// 설치: npx expo install @supabase/supabase-js react-native-url-polyfill
//   EXPO_PUBLIC_SUPABASE_URL=https://zlsssfuhvxjlrrysizfy.supabase.co
//   EXPO_PUBLIC_SUPABASE_ANON_KEY=<Project Settings → API의 anon key>
import 'react-native-url-polyfill/auto';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

if (!url || !anonKey) {
  throw new Error('EXPO_PUBLIC_SUPABASE_URL, EXPO_PUBLIC_SUPABASE_ANON_KEY를 .env에 넣어 주세요.');
}

export const supabase = createClient(url, anonKey, {
  auth: {
    storage: AsyncStorage, // 로그인 상태를 기기에 보관
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: Platform.OS === 'web',
  },
});

// 로그인한 사용자 id. 없으면 에러
export async function currentUserId() {
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) throw new Error('로그인이 필요해요.');
  return data.user.id;
}
