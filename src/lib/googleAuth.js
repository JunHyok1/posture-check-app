import * as WebBrowser from 'expo-web-browser'
import { supabase } from './supabase'

const redirectTo = 'posturecheck://google-auth'

export async function signInWithGoogle() {
  const { data, error } =
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo, skipBrowserRedirect: true },
    })
  if (error || !data.url) {
    console.log('Google 로그인 시작 실패', error)
    return
  }

  const res = await WebBrowser.openAuthSessionAsync(
    data.url,
    redirectTo,
  )
  if (res.type !== 'success') return

  const hash = res.url.split('#')[1] || ''
  const p = Object.fromEntries(
    hash.split('&').map((kv) => kv.split('=')),
  )

  const { error: sessionError } =
    await supabase.auth.setSession({
      access_token: p.access_token,
      refresh_token: p.refresh_token,
    })
  if (sessionError) {
    console.log('세션 저장 실패', sessionError)
  }
}