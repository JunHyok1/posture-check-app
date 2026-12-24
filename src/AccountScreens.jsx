import React, { useEffect, useRef, useState } from 'react';
import { BackHandler, View, TextInput, useWindowDimensions } from 'react-native';
import { Page, Button, Type, Note, Tap, row, center, color, card, Row } from './ui';
import { Svg, Path, Circle } from 'react-native-svg';
import { genders, hours, profileValues, emailFormError } from './accounts.mjs';

function Field({ label, unit, secret = false, radius = 16, ...props }) {
  const [visible, setVisible] = useState(false);
  const [active, setActive] = useState(false);
  return (
    <View style={{ gap: 7 }}>
      <Type kind="small">{label}</Type>
      <View
        style={[
          row,
          {
            minHeight: 54,
            paddingHorizontal: 16,
            borderRadius: radius,
            borderWidth: 1,
            borderColor: active ? color.primary : color.line,
            backgroundColor: color.white,
          },
        ]}
      >
        <TextInput
          accessibilityLabel={label}
          secureTextEntry={secret && !visible}
          placeholderTextColor="#9298A1"
          autoCapitalize="none"
          autoCorrect={false}
          onFocus={() => setActive(true)}
          onBlur={() => setActive(false)}
          style={{
            flex: 1,
            height: 52,
            fontSize: 16,
            color: color.ink,
            fontFamily: 'Regular',
            backgroundColor: 'transparent',
            padding: 0,
            borderWidth: 0,
          }}
          {...props}
        />
        {unit && <Note>{unit}</Note>}
        {secret && (
          <Tap
            accessibilityLabel={visible ? '비밀번호 숨기기' : '비밀번호 표시'}
            style={[center, { width: 44, height: 44, marginRight: -10 }]}
            onPress={() => setVisible((v) => !v)}
          >
            <Svg
              width={20}
              height={20}
              viewBox="0 0 24 24"
              fill="none"
              stroke={color.sub}
              strokeWidth={1.7}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <Path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
              <Circle cx={12} cy={12} r={3} />
              {!visible && <Path d="M3 3l18 18" />}
            </Svg>
          </Tap>
        )}
      </View>
    </View>
  );
}
// Keep the provider marks as vectors so the same buttons work offline and in Expo.
const loginOptions = [
  {
    name: '이메일',
    label: '이메일로 계속하기',
    background: color.primary,
    ink: color.white,
    size: 21,
    path: 'M4 4.5h16a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-11a2 2 0 0 1 2-2ZM2.5 6l9.5 7L21.5 6',
  },
  {
    name: '카카오톡',
    label: '카카오톡으로 계속하기',
    background: '#FEE500',
    ink: '#000000',
    size: 23,
    path: 'M12 2C5.37 2 0 6.17 0 11.31c0 3.3 2.21 6.2 5.54 7.86l-1.4 4.18c-.12.4.35.7.68.48l5.07-3.36c.69.1 1.39.15 2.11.15 6.63 0 12-4.17 12-9.31S18.63 2 12 2Z',
  },
  {
    name: '네이버',
    label: '네이버로 계속하기',
    background: '#03A94D',
    ink: '#FFFFFF',
    size: 18,
    path: 'M0 0h8.11l7.43 11.17V0H24v24h-8.11L8.46 12.83V24H0Z',
  },
  {
    name: 'Apple',
    label: 'Apple로 계속하기',
    background: '#000000',
    ink: '#FFFFFF',
    size: 23,
    path: 'M17.05 12.54c-.03-3.04 2.49-4.52 2.61-4.59-1.43-2.09-3.65-2.38-4.44-2.41-1.87-.2-3.68 1.12-4.63 1.12-.97 0-2.44-1.1-4.03-1.07-2.04.03-3.95 1.21-5 3.04-2.16 3.74-.55 9.23 1.52 12.25 1.04 1.48 2.24 3.13 3.83 3.07 1.55-.06 2.13-.98 4-.98 1.85 0 2.4.98 4.02.94 1.66-.03 2.71-1.49 3.71-2.98 1.2-1.71 1.68-3.4 1.7-3.49-.04-.01-3.26-1.24-3.29-4.9ZM14 3.56C14.83 2.52 15.4 1.1 15.24 0c-1.17.05-2.64.82-3.48 1.8-.75.86-1.42 2.32-1.24 3.45 1.32.1 2.63-.65 3.48-1.69Z',
  },
];
const radius = 8;
const headline = { fontSize: 27, lineHeight: 37, letterSpacing: -0.9 };
const supporting = { fontSize: 15, lineHeight: 23, letterSpacing: -0.35 };
const action = { fontSize: 16, fontFamily: 'Bold', lineHeight: 24 };
function AuthAction({ children, onPress }) {
  return (
    <Tap
      onPress={onPress}
      style={[
        center,
        { backgroundColor: color.primary, borderRadius: radius, minHeight: 54, paddingHorizontal: 16 },
      ]}
    >
      <Type tone="white" align="center" style={action}>
        {children}
      </Type>
    </Tap>
  );
}
function ProviderButton({ item, onPress }) {
  const mail = item.name === '이메일';
  return (
    <Tap
      accessibilityLabel={item.label}
      onPress={onPress}
      style={[
        row,
        center,
        {
          minHeight: 50,
          borderRadius: radius,
          backgroundColor: item.background,
          paddingHorizontal: 16,
          gap: 8,
        },
      ]}
    >
      <Svg
        width={item.size}
        height={item.size}
        viewBox={item.name === 'Apple' ? '-1.5 0 24 24' : '0 0 24 24'}
      >
        <Path
          d={item.path}
          fill={mail ? 'none' : item.ink}
          stroke={mail ? item.ink : 'none'}
          strokeWidth={1.7}
          strokeLinejoin="round"
        />
      </Svg>
      <Type align="center" style={{ color: item.ink, fontSize: 15, lineHeight: 22, fontFamily: 'Medium' }}>
        {item.label}
      </Type>
    </Tap>
  );
}
function AuthLink({ children, onPress, sub = false }) {
  return (
    <Tap accessibilityRole="link" onPress={onPress} style={[center, { minHeight: 44, paddingHorizontal: 4 }]}>
      <Type
        tone={sub ? 'sub' : 'primary'}
        style={{ fontSize: sub ? 13 : 14, lineHeight: 20, fontFamily: sub ? 'Medium' : 'Bold' }}
      >
        {children}
      </Type>
    </Tap>
  );
}
function SignupLine({ onPress }) {
  return (
    <View style={[row, center, { gap: 3 }]}>
      <Note kind="caption">아직 계정이 없으신가요?</Note>
      <AuthLink onPress={onPress}>회원가입</AuthLink>
    </View>
  );
}
const steps = {
  login: {
    heading: '이메일로 로그인',
    description: '이메일과 비밀번호를 입력해 주세요.',
    cta: '로그인',
  },
  signup: { heading: '회원가입', description: '이메일과 비밀번호를 입력해 주세요.', cta: '다음' },
  forgot: {
    heading: '비밀번호 찾기',
    description: '가입할 때 사용한 이메일을 입력해 주세요.',
    cta: '재설정 링크 확인',
  },
  reset: {
    heading: '새 비밀번호 설정',
    description: '새 비밀번호를 두 번 입력해 주세요.',
    cta: '비밀번호 변경',
  },
};
function EmailScreen({ screen, go, back, choose, error, setError }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const signup = screen === 'signup',
    login = screen === 'login',
    reset = screen === 'reset';
  const info = steps[screen];
  const update = (setter) => (value) => {
    setError('');
    setter(value);
  };
  useEffect(() => {
    setPassword('');
    setConfirm('');
  }, [screen]);
  function submit() {
    const message = emailFormError(screen, email, password, confirm);
    if (message) {
      setError(message);
      return;
    }
    if (screen === 'forgot') return go('link');
    if (reset) return go('done');
    choose('이메일', signup);
  }
  if (screen === 'link' || screen === 'done') {
    const link = screen === 'link';
    return (
      <Page back={back} gap={26}>
        <View style={{ gap: 10 }}>
          <Type kind="title" style={headline}>
            {link ? '비밀번호 재설정 링크' : '비밀번호 입력 완료'}
          </Type>
          <Note style={supporting}>
            {link ? '아래에서 새 비밀번호를 입력해 주세요.' : '입력한 비밀번호는 저장되지 않아요.'}
          </Note>
        </View>
        <AuthAction onPress={() => go(link ? 'reset' : 'login')}>
          {link ? '새 비밀번호 설정하기' : '로그인으로 돌아가기'}
        </AuthAction>
        {link && (
          <AuthLink sub onPress={() => go('forgot')}>
            이메일 다시 입력하기
          </AuthLink>
        )}
      </Page>
    );
  }
  return (
    <Page back={back} gap={26}>
      <View style={{ gap: 8 }}>
        <Type kind="title" style={headline}>
          {info.heading}
        </Type>
        <Note style={supporting}>{info.description}</Note>
      </View>
      <View style={{ gap: 16 }}>
        {!reset && (
          <Field
            label="이메일"
            placeholder="name@example.com"
            keyboardType="email-address"
            autoComplete="off"
            radius={radius}
            value={email}
            onChangeText={update(setEmail)}
            onSubmitEditing={screen === 'forgot' ? submit : undefined}
          />
        )}
        {screen !== 'forgot' && (
          <Field
            key={screen}
            label={reset ? '새 비밀번호' : '비밀번호'}
            placeholder={login ? '비밀번호를 입력해 주세요' : '8자 이상 입력해 주세요'}
            radius={radius}
            secret
            autoComplete="off"
            value={password}
            onChangeText={update(setPassword)}
            onSubmitEditing={login ? submit : undefined}
          />
        )}
        {(signup || reset) && (
          <Field
            label={reset ? '새 비밀번호 확인' : '비밀번호 확인'}
            placeholder="한 번 더 입력해 주세요"
            radius={radius}
            secret
            autoComplete="off"
            value={confirm}
            onChangeText={update(setConfirm)}
            onSubmitEditing={submit}
          />
        )}
        {!!error && (
          <Note kind="caption" tone="danger">
            {error}
          </Note>
        )}
      </View>
      <View style={{ gap: 6 }}>
        <AuthAction onPress={submit}>{info.cta}</AuthAction>
        {login && (
          <AuthLink sub onPress={() => go('forgot')}>
            비밀번호 찾기
          </AuthLink>
        )}
        {signup && <AuthLink onPress={() => go('login')}>이메일로 로그인</AuthLink>}
      </View>
      {login && <SignupLine onPress={() => go('signup')} />}
    </Page>
  );
}
export function Login({ auth, enter }) {
  const [error, setError] = useState('');
  const [screen, setScreen] = useState('main');
  const { height, width } = useWindowDimensions();
  const busy = useRef(false);
  const compact = height < 710;
  function go(page) {
    setError('');
    setScreen(page);
  }
  function back() {
    go({ forgot: 'login', link: 'forgot', reset: 'link', done: 'login' }[screen] || 'main');
  }
  useEffect(() => {
    if (screen === 'main') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      back();
      return true;
    });
    return () => sub.remove();
  }, [screen]);
  async function choose(provider, signup = false) {
    if (busy.current) return;
    busy.current = true;
    try {
      if (signup && (await auth.hasProfile())) {
        setError('이미 저장된 프로필이 있어요. 로그인해 주세요.');
        return;
      }
      enter(await auth.login(provider), signup);
    } catch {
      setError('저장 공간을 확인하고 다시 시도해 주세요.');
    } finally {
      busy.current = false;
    }
  }
  if (screen !== 'main') return <EmailScreen {...{ screen, go, back, choose, error, setError }} />;
  return (
    <Page gap={compact ? 24 : 38}>
      <View style={{ gap: compact ? 6 : 10 }}>
        <Type kind="title" style={[headline, width < 350 && { fontSize: 24, lineHeight: 33 }]}>
          원하는 자세를 기준으로{'\n'}내 자세를 교정하세요
        </Type>
        <Note style={supporting}>촬영한 내 자세를 3D로 확인해 보세요.</Note>
      </View>
      <View style={{ gap: compact ? 8 : 10 }}>
        {loginOptions.map((item) => (
          <ProviderButton
            key={item.name}
            item={item}
            onPress={() => (item.name === '이메일' ? go('login') : choose(item.name))}
          />
        ))}
        {!!error && (
          <Note kind="caption" tone="danger" align="center">
            {error}
          </Note>
        )}
        <SignupLine onPress={() => go('signup')} />
      </View>
    </Page>
  );
}

function Options({ label, options, selected, onChange }) {
  return (
    <View style={{ gap: 8 }}>
      <Type kind="small">{label}</Type>
      <View style={[row, { gap: 6, flexWrap: 'wrap' }]}>
        {options.map((v) => {
          const active = v === selected;
          return (
            <Tap
              key={v}
              onPress={() => onChange(v)}
              accessibilityState={{ selected: active }}
              style={[
                center,
                {
                  flexGrow: 1,
                  minHeight: 46,
                  paddingHorizontal: 10,
                  borderRadius: 14,
                  borderWidth: 1,
                  borderColor: active ? color.primary : color.line,
                  backgroundColor: active ? color.soft : color.white,
                },
              ]}
            >
              <Type kind="small" tone={active ? 'primary' : 'ink'}>
                {v}
              </Type>
            </Tap>
          );
        })}
      </View>
    </View>
  );
}
export function PersonalInfo({ signup, first, profile, back, save }) {
  const [input, setInput] = useState({
    nickname: profile?.nickname || '',
    height: String(profile?.height ?? ''),
    gender: genders.includes(profile?.gender) ? profile.gender : '',
    sitting: profile?.sitting || null,
  });
  const [error, setError] = useState('');
  function change(k, v) {
    setInput({ ...input, [k]: v });
    setError('');
  }
  function finish() {
    const result = profileValues(input);
    if (result.error) return setError(result.error);
    save(result.profile);
  }
  return (
    <Page top title={signup ? '회원가입' : first ? '프로필 설정' : '프로필 수정'} back={back} gap={20}>
      <View style={{ gap: 6, paddingTop: 8 }}>
        <Type kind="title">{first ? '기본 정보를 알려주세요' : '내 기본 정보'}</Type>
        <Note kind="caption">
          {first ? '입력한 내용은 내 정보에서 수정할 수 있어요.' : '변경한 정보는 이 기기에 저장돼요.'}
        </Note>
      </View>
      <Field
        label="닉네임"
        placeholder="닉네임을 입력해 주세요"
        maxLength={20}
        value={input.nickname}
        onChangeText={(v) => change('nickname', v)}
      />
      <Field
        label="키"
        placeholder="175"
        unit="cm"
        keyboardType="decimal-pad"
        value={input.height}
        onChangeText={(v) => change('height', v.replace(',', '.'))}
      />
      <Options label="성별" options={genders} selected={input.gender} onChange={(v) => change('gender', v)} />
      <Options
        label="하루 평균 앉아 있는 시간 (선택)"
        options={hours}
        selected={input.sitting}
        onChange={(v) => change('sitting', input.sitting === v ? null : v)}
      />
      {!!error && (
        <Note tone="danger" kind="caption">
          {error}
        </Note>
      )}
      <Button onPress={finish}>{first ? '시작하기' : '저장'}</Button>
    </Page>
  );
}
export function AccountCard({ provider, profile, edit }) {
  return (
    <View style={[card, { paddingVertical: 12, gap: 8 }]}>
      <View style={{ gap: 2 }}>
        <Type kind="title" style={{ fontSize: 21, lineHeight: 30 }}>
          {profile.nickname}
        </Type>
        <Note kind="caption">{provider} 로그인</Note>
      </View>
      <Row
        title="프로필 수정"
        note={[
          profile.height + ' cm',
          genders.includes(profile.gender) ? profile.gender : null,
          profile.sitting,
        ]
          .filter(Boolean)
          .join(' · ')}
        onPress={edit}
      />
    </View>
  );
}
