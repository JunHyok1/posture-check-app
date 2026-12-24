import test from 'node:test';
import assert from 'node:assert/strict';
import { providers, previewSession, profileValues, startPage, emailFormError } from '../src/accounts.mjs';

test('preview login and logout only change the selected provider', async () => {
  const original = JSON.stringify({ records: [{ score: 90 }], profileComplete: true });
  const data = new Map([['posture-check.v2', original]]);
  const store = { getItem: (k) => data.get(k), setItem: (k, v) => data.set(k, v) };
  const auth = previewSession(store);
  assert.equal(await auth.restore(), null);
  assert.equal(await auth.hasProfile(), true);
  assert.equal(await previewSession({ getItem: () => null }).hasProfile(), false);
  assert.deepEqual(providers, ['이메일', '카카오톡', '네이버', 'Apple']);
  await assert.rejects(auth.login('guest'));
  for (const name of providers) {
    assert.equal(await auth.login(name), name);
    assert.equal(await previewSession(store).restore(), name);
    await auth.logout();
    assert.equal(await auth.restore(), null);
    assert.equal(data.get('posture-check.v2'), original);
  }
});
test('first setup is required until a profile is saved', () => {
  assert.equal(startPage({}), 'onboard');
  assert.equal(startPage({ profile: {}, records: [{ score: 87 }] }), 'onboard');
  assert.equal(startPage({ profileComplete: true }), 'home');
});
test('validates profile data and the available gender choices', () => {
  const p = { nickname: ' Demo ', height: '178.5', gender: '여성' };
  assert.deepEqual(profileValues(p).profile, {
    nickname: 'Demo',
    height: 178.5,
    gender: p.gender,
    sitting: null,
  });
  assert.equal(profileValues({ ...p, sitting: '4~8시간' }).profile.sitting, '4~8시간');
  for (const height of ['', 'abc', '-1', '251', '10', '1e2'])
    assert.ok(profileValues({ ...p, height }).error);
  assert.equal(profileValues({ ...p, gender: '남성' }).profile.gender, '남성');
  for (const gender of ['', '기타', '선택 안 함']) assert.ok(profileValues({ ...p, gender }).error);
  assert.ok(profileValues({ ...p, nickname: '  ' }).error);
});

test('email preview validates only fields required for each step', () => {
  const email = 'test@example.invalid';
  assert.ok(emailFormError('login', 'name', 'password'));
  assert.ok(emailFormError('login', email, ''));
  assert.equal(emailFormError('login', email, 'test'), '');
  assert.equal(emailFormError('forgot', email), '');
  assert.ok(emailFormError('forgot', ''));
  for (const step of ['signup', 'reset']) {
    assert.ok(emailFormError(step, email, 'test', 'test'));
    assert.ok(emailFormError(step, email, 'test-pass', 'test-fail'));
    assert.equal(emailFormError(step, email, 'test-pass', 'test-pass'), '');
  }
});
