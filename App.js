import React, { useState, useRef, useEffect } from 'react';
import { View, Platform, BackHandler, ActivityIndicator } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFonts } from 'expo-font';
import {
  NotoSansKR_400Regular,
  NotoSansKR_500Medium,
  NotoSansKR_700Bold,
} from '@expo-google-fonts/noto-sans-kr';
import { Page, Sheet, Button, Type, Note, Row, color, center, card } from './src/ui';
import { LiveCamera } from './src/LiveCamera';
import { Analyze } from './src/Analysis';
import { Goal } from './src/Goal';
import { suggested, goalText } from './src/tracking.mjs';
import { Studio, Review } from './src/Studio';
import DeviceBar from './src/DeviceBar';
import { baseLook, walletFrom, reward } from './src/wardrobe.mjs';
import { initial, recordTimestamp } from './src/model.mjs';
import { persist, discard, removeMedia } from './src/media';
import { previewSession, startPage, profileKey as key } from './src/accounts.mjs';
import { Login, PersonalInfo, AccountCard } from './src/AccountScreens';
const auth = previewSession(AsyncStorage);

export default function App() {
  return (
    <SafeAreaProvider>
      <Root />
    </SafeAreaProvider>
  );
}
function Root() {
  const [loaded, fontError] = useFonts({
    Regular: NotoSansKR_400Regular,
    Medium: NotoSansKR_500Medium,
    Bold: NotoSansKR_700Bold,
  });
  const insets = useSafeAreaInsets();
  const [signup, setSignup] = useState(false);
  const [account, setAccount] = useState(undefined);
  const [error, setError] = useState('');
  useEffect(() => {
    let live = true;
    auth
      .restore()
      .then((user) => {
        if (live) setAccount(user);
      })
      .catch(() => {
        if (live) setAccount(null);
      });
    return () => {
      live = false;
    };
  }, []);
  async function logout() {
    try {
      await auth.logout();
      setAccount(null);
      setError('');
    } catch {
      setError('로그아웃하지 못했어요. 다시 시도해 주세요.');
    }
  }
  return (
    <View style={{ flex: 1, backgroundColor: color.bg, paddingTop: Platform.OS === 'web' ? 0 : insets.top }}>
      <DeviceBar />
      {account === undefined || (!loaded && !fontError) ? (
        <View style={[center, { flex: 1 }]}>
          <ActivityIndicator />
        </View>
      ) : account ? (
        <Workspace signup={signup} key={account} provider={account} logout={logout} />
      ) : (
        <Login
          auth={auth}
          enter={(provider, register) => {
            setSignup(register);
            setAccount(provider);
          }}
        />
      )}
      {!!error && (
        <Note tone="danger" align="center">
          {error}
        </Note>
      )}
    </View>
  );
}
function Workspace({ provider, logout, signup }) {
  const [data, setData] = useState(() => ({ ...initial, wallet: walletFrom() })),
    [page, setPage] = useState(null),
    [notice, setNotice] = useState(''),
    [clip, setClip] = useState(null),
    [selected, setSelected] = useState(null),
    [from, setFrom] = useState('home'),
    [showExit, setShowExit] = useState(false);
  const busy = useRef(false);
  const { records, wallet } = data,
    look = { ...baseLook, face: wallet.look.face };
  const goal = data.goal ?? suggested;
  const latest = records[0];
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const raw = JSON.parse((await AsyncStorage.getItem(key)) || '{}');
        if (active) {
          setData({ ...initial, ...raw, wallet: walletFrom(raw.wallet) });
          setPage(startPage(raw));
        }
      } catch {
        if (active) setPage('storageError');
      }
    })();
    return () => {
      active = false;
    };
  }, []);
  async function commit(patch, success) {
    if (busy.current) return false;
    busy.current = true;
    try {
      const next = { ...data, ...patch };
      await AsyncStorage.setItem(key, JSON.stringify(next));
      setData(next);
      success?.();
      return true;
    } catch {
      setNotice('저장 공간을 확인하고 다시 시도해 주세요.');
      return false;
    } finally {
      busy.current = false;
    }
  }
  function tab(name) {
    if (clip?.media) discard(clip.media);
    setClip(null);
    setSelected(null);
    setShowExit(false);
    setNotice('');
    setPage(name);
  }
  function detail(record) {
    setFrom(page);
    setSelected(record);
    setPage('detail');
  }
  function back() {
    if (busy.current || saving.current) return;
    if (showExit) return setShowExit(false);
    if (page === 'onboard' || page === 'storageError') return logout();
    if (page === 'editProfile') return tab('profile');
    if (page === 'goal') return tab('profile');
    if (page === 'result') return setShowExit(true);
    if (page === 'detail' || page === 'profile') return tab(from);
    tab('home');
  }
  useEffect(() => {
    const listener = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!showExit && page === 'home') return false;
      back();
      return true;
    });
    return () => listener.remove();
  });
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(''), 3000);
    return () => clearTimeout(t);
  }, [notice]);
  const saving = useRef(false);
  async function save() {
    if (saving.current || busy.current) return;
    saving.current = true;
    const id = selected.created;
    try {
      await persist(id, clip.media);
      const ok = await commit({ records: [selected, ...records] }, () => tab('home'));
      if (!ok) await removeMedia([id]);
    } catch {
      setShowExit(false);
      setNotice('영상을 저장하지 못했어요. 저장 공간을 확인해 주세요.');
    } finally {
      saving.current = false;
    }
  }
  const nav = {
    tab: page,
    goTab: tab,
    profile: () => {
      setFrom(page);
      setPage('profile');
    },
  };
  if (!page)
    return (
      <View style={[center, { flex: 1 }]}>
        <ActivityIndicator />
      </View>
    );
  function screen() {
    switch (page) {
      case 'storageError':
        return (
          <Page>
            <Type>저장된 기록을 열 수 없어요.</Type>
            <Button onPress={logout}>로그인 화면으로</Button>
          </Page>
        );
      case 'onboard':
      case 'editProfile':
        return (
          <PersonalInfo
            first={page === 'onboard'}
            signup={signup && page === 'onboard'}
            profile={data.profile}
            back={back}
            save={(values) =>
              commit({ profile: { ...data.profile, ...values }, profileComplete: true }, () =>
                tab(page === 'onboard' ? 'home' : 'profile'),
              )
            }
          />
        );
      case 'home':
        return (
          <Page {...nav}>
            <Studio room look={look} record={latest} />
          </Page>
        );
      case 'goal':
        return (
          <Goal
            look={look}
            goal={goal}
            back={back}
            save={(next) => commit({ goal: next }, () => tab('profile'))}
          />
        );
      case 'camera':
        return (
          <LiveCamera
            back={back}
            done={(v) => {
              setClip(v);
              setPage('analyze');
            }}
          />
        );
      case 'analyze':
        return (
          <Analyze
            clip={clip}
            goal={goal}
            back={back}
            retry={() => tab('camera')}
            done={async (record) => {
              const earned = reward(
                wallet,
                record,
                records.find(
                  (r) => r.tracking && r.referenceId === record.referenceId && Number.isFinite(r.score),
                ),
              );
              if (earned) await commit({ wallet: earned.wallet });
              setSelected({ ...record, video: true, mirror: clip.mirror });
              setClip({ media: clip.media });
              setPage('result');
            }}
          />
        );
      case 'result':
        return (
          <Review
            look={look}
            record={selected}
            media={clip.media}
            save={save}
            retry={() => tab('camera')}
            back={back}
          />
        );
      case 'records':
        return (
          <Page {...nav} title="기록" top gap={14}>
            {records.length ? (
              <View style={[card, { paddingVertical: 4 }]}>
                {records.map((r, i) => {
                  const { date, time } = recordTimestamp(r.created);
                  const scored = !r.reference && Number.isFinite(r.score);
                  return (
                    <Row
                      key={r.created}
                      border={i > 0}
                      height={88}
                      leading={
                        scored ? (
                          <Type
                            kind="display"
                            tone="primary"
                            style={{ minWidth: 88, fontSize: 30, lineHeight: 42 }}
                          >
                            {r.score}
                            <Type tone="primary">점</Type>
                          </Type>
                        ) : (
                          <Type kind="small" tone="sub" style={{ minWidth: 88 }}>
                            {r.reference ? '기준 자세' : '비교 구간 부족'}
                          </Type>
                        )
                      }
                      title={date}
                      note={time}
                      onPress={() => detail(r)}
                    />
                  );
                })}
              </View>
            ) : (
              <View style={[card, { gap: 6 }]}>
                <Type>아직 저장된 기록이 없어요</Type>
                <Note kind="caption">촬영한 영상과 3D 결과를 저장하면 여기에서 볼 수 있어요.</Note>
              </View>
            )}
          </Page>
        );
      case 'detail':
        return <Review record={selected} look={look} back={back} />;
      case 'profile':
        return (
          <Page title="내 정보" back={back} top gap={18}>
            <AccountCard provider={provider} profile={data.profile} edit={() => setPage('editProfile')} />
            <View style={[card, { paddingVertical: 8 }]}>
              <Row title="추천 자세" note={goalText(goal)} border={false} onPress={() => setPage('goal')} />
            </View>
            <Button variant="danger" onPress={logout}>
              로그아웃
            </Button>
          </Page>
        );
    }
  }
  return (
    <View style={{ flex: 1 }}>
      <View key={page} style={{ flex: 1 }}>
        {screen()}
      </View>
      {showExit && (
        <Sheet
          dismiss={() => setShowExit(false)}
          title="결과를 저장할까요?"
          note="저장하지 않으면 이번 촬영 영상도 사라져요."
        >
          <Button onPress={save}>저장</Button>
          <Button variant="text" onPress={() => tab('home')}>
            저장하지 않기
          </Button>
        </Sheet>
      )}
      {!!notice && (
        <View
          pointerEvents="none"
          style={{ position: 'absolute', left: 20, right: 20, bottom: 104, alignItems: 'center' }}
        >
          <View
            style={{
              paddingHorizontal: 18,
              paddingVertical: 10,
              borderRadius: 20,
              backgroundColor: '#0F1B33E6',
            }}
          >
            <Note kind="caption" tone="white">
              {notice}
            </Note>
          </View>
        </View>
      )}
    </View>
  );
}
