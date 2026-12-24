// Preview only. All login options share the existing device profile and media.
export const providers = ['이메일', '카카오톡', '네이버', 'Apple'];
export const profileKey = 'posture-check.v2';
const sessionKey = 'posture-check.preview-provider';
export function previewSession(storage) {
  return {
    async hasProfile() {
      const profile = JSON.parse((await storage.getItem(profileKey)) || '{}');
      return !!profile.profileComplete;
    },
    async restore() {
      const provider = await storage.getItem(sessionKey);
      return providers.includes(provider) ? provider : null;
    },
    async login(provider) {
      if (!providers.includes(provider)) throw new Error('Unknown login option');
      await storage.setItem(sessionKey, provider);
      return provider;
    },
    async logout() {
      await storage.setItem(sessionKey, '');
    },
  };
}
export const startPage = (data) => (data.profileComplete ? 'home' : 'onboard');
export const genders = ['남성', '여성'];
export const hours = ['4시간 미만', '4~8시간', '8시간 이상'];

export function profileValues(input) {
  const nickname = input.nickname.trim();
  const height = Number(input.height);
  if (!nickname || nickname.length > 20) return { error: '닉네임을 1~20자로 입력해 주세요.' };
  if (!/^\d{2,3}(\.\d)?$/.test(input.height.trim()) || height < 50 || height > 250)
    return { error: '키를 50~250cm 사이로 입력해 주세요.' };
  if (!genders.includes(input.gender)) return { error: '성별을 선택해 주세요.' };
  return {
    profile: {
      nickname,
      height,
      gender: input.gender,
      sitting: hours.includes(input.sitting) ? input.sitting : null,
    },
  };
}

// Preview validation only. Credentials never enter the stored session.
export function emailFormError(step, email, password, confirm) {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return '이메일 주소를 확인해 주세요.';
  if (step === 'forgot') return '';
  if (!password.trim()) return '비밀번호를 입력해 주세요.';
  if (step === 'login') return '';
  if (password.length < 8) return '비밀번호를 8자 이상 입력해 주세요.';
  if (password !== confirm) return '비밀번호가 일치하지 않아요.';
  return '';
}
