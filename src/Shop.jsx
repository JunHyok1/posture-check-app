import React, { useState, useRef, useEffect } from 'react';
import { View, ScrollView, Image, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Coin } from './Coin';
import { Button, Sheet, Tap, Type, Note, Icon, color, row, center, fill } from './ui';
import { Glyph } from './Glyph';
import Mannequin3D from './Mannequin3D';
import { items, variants, rates, wear } from './wardrobe.mjs';
import { shopArt } from './shopArt';

function Fitting({ look, focus }) {
  const ref = useRef();
  const [status, setStatus] = useState('loading');
  const [attempt, retry] = useState(0);
  useEffect(() => {
    if (status !== 'loading') return;
    const t = setTimeout(() => setStatus('error'), 16000);
    return () => clearTimeout(t);
  }, [status, attempt]);
  useEffect(() => {
    if (status === 'ready')
      ref.current?.send({
        outfit: variants(look),
        preview: focus !== 'all' ? focus : null,
        reset: focus === 'all',
      });
  }, [status, look.top, look.bottom, look.face, focus]);
  function receive(d) {
    if (d.error) setStatus('error');
    else if (d.ready) {
      ref.current?.send({ shop: true, outfit: variants(look) });
      setStatus('ready');
    }
  }
  return (
    <>
      {status !== 'error' && <Mannequin3D ref={ref} key={attempt} onData={receive} />}
      {status === 'loading' && (
        <View style={[fill, center, { backgroundColor: '#F4F7FC' }]}>
          <Note kind="small">아바타를 준비하고 있어요</Note>
        </View>
      )}
      {status === 'error' && (
        <View style={[fill, center]}>
          <Note kind="small">3D 미리보기를 열 수 없어요.</Note>
          <Button
            variant="text"
            onPress={() => {
              retry(attempt + 1);
              setStatus('loading');
            }}
          >
            다시 시도
          </Button>
        </View>
      )}
    </>
  );
}
const categories = [
  ['all', '전체'],
  ['bottom', '하의'],
  ['face', '얼굴'],
];
export function Shop({ wallet, commit, back, camera, sheet, setSheet, notify }) {
  const { bottom } = useSafeAreaInsets();
  const { height, width } = useWindowDimensions();
  const [closet, setCloset] = useState(false);
  const [filter, setFilter] = useState('all');
  const [choice, select] = useState(null);
  const [focus, setFocus] = useState(null);
  const owns = (i) => wallet.owned.includes(i.id);
  const wearing = (i) => wallet.look[i.slot] === i.id;
  const products = items.filter(
    (i) => i.slot !== 'top' && (filter === 'all' || i.slot === filter) && (closet ? owns(i) : i.cost > 0),
  );
  const selected = choice || products.find((i) => (closet ? wearing(i) : !owns(i))) || products[0];
  const owned = owns(selected),
    active = wearing(selected),
    price = selected.cost;
  const short = price - wallet.coins;
  const look = { ...wallet.look, [selected.slot]: selected.id };
  function choose(item) {
    select(item);
    setFocus(item.slot);
  }
  function browse(nextCloset, nextFilter) {
    setCloset(nextCloset);
    setFilter(nextFilter);
    select(null);
    setFocus(nextFilter);
  }
  function apply() {
    const next = wear(wallet, selected.id, sheet === 'buy');
    if (!next) return;
    commit({ wallet: next }, () => {
      setSheet(null);
      select(selected);
      notify(selected.name + (owned ? ' 착용 완료' : ' 구매 및 착용 완료'));
    });
  }
  const small = width < 355;
  const compact = height < 735;
  const margin = small ? 16 : 24;
  return (
    <View style={{ flex: 1 }}>
      <View style={[row, { justifyContent: 'space-between', paddingHorizontal: 12, minHeight: 58 }]}>
        <View style={{ flex: 1 }}>
          <Tap accessibilityLabel="뒤로가기" onPress={back} style={[center, { width: 42, height: 44 }]}>
            <Icon name="arrow" />
          </Tap>
        </View>
        <View style={[row, { backgroundColor: color.surface, borderRadius: 20, padding: 3 }]}>
          {['상점', '옷장'].map((v, i) => {
            const on = !!i === closet;
            return (
              <Tap
                key={v}
                onPress={() => browse(!!i, 'all')}
                accessibilityState={{ selected: on }}
                style={[
                  center,
                  { minHeight: 34, width: small ? 53 : 66, borderRadius: 18 },
                  on && { backgroundColor: 'white', boxShadow: '0px 1px 5px rgba(20,40,80,.12)' },
                ]}
              >
                <Type
                  kind="small"
                  tone={on ? 'ink' : 'sub'}
                  style={{ fontFamily: on ? 'Bold' : 'Medium', fontSize: 14 }}
                >
                  {v}
                </Type>
              </Tap>
            );
          })}
        </View>
        <View style={{ flex: 1, alignItems: 'flex-end' }}>
          <Tap
            accessibilityLabel={'보유 코인 ' + wallet.coins + '개, 코인 모으는 방법'}
            onPress={() => setSheet('coins')}
            style={[
              row,
              center,
              {
                minHeight: 36,
                gap: 4,
                borderRadius: 19,
                backgroundColor: '#FFF7E4',
                paddingHorizontal: small ? 6 : 10,
              },
            ]}
          >
            <Coin size={19} />
            <Type kind="small" style={{ fontFamily: 'Bold', fontSize: 14 }}>
              {wallet.coins}
            </Type>
            <Glyph name="plus" size={13} stroke="#956007" />
          </Tap>
        </View>
      </View>
      <View
        style={{
          marginLeft: margin,
          marginRight: margin,
          marginTop: 5,
          borderRadius: 22,
          overflow: 'hidden',
          height: Math.min(300, Math.max(166, height * 0.318)),
          backgroundColor: '#F4F7FC',
        }}
      >
        <Fitting look={look} focus={focus} />
        <View
          pointerEvents="none"
          style={[
            row,
            {
              position: 'absolute',
              top: 13,
              left: 12,
              backgroundColor: '#FFFFFFE8',
              borderRadius: 20,
              paddingHorizontal: 10,
              paddingVertical: 5,
              gap: 4,
            },
          ]}
        >
          {active && <Glyph name="check" size={14} stroke={color.primary} />}
          <Type kind="small" tone={active ? 'primary' : 'sub'} style={{ fontSize: 12 }}>
            {active ? '착용 중' : '미리보기'}
          </Type>
        </View>
        <View pointerEvents="none" style={[row, { position: 'absolute', left: 14, bottom: 11, gap: 4 }]}>
          <Glyph name="rotate" size={18} stroke="#6A7892" />
          <Note kind="caption" style={{ fontSize: 11, color: '#62708A' }}>
            360°
          </Note>
        </View>
      </View>
      <View
        style={[
          row,
          {
            marginLeft: margin,
            marginRight: margin,
            borderBottomWidth: 1,
            borderColor: '#EDF0F5',
            gap: small ? 18 : 24,
            marginTop: compact ? 3 : 7,
          },
        ]}
      >
        {categories.map(([slot, label]) => (
          <Tap
            key={slot}
            accessibilityState={{ selected: filter === slot }}
            onPress={() => browse(closet, slot)}
            style={[
              center,
              {
                borderBottomWidth: 2,
                borderColor: filter === slot ? color.primary : 'transparent',
                minHeight: 46,
                paddingHorizontal: 3,
              },
            ]}
          >
            <Type
              tone={filter === slot ? 'primary' : 'sub'}
              style={{ fontSize: 15, fontFamily: filter === slot ? 'Bold' : 'Medium' }}
            >
              {label}
            </Type>
          </Tap>
        ))}
      </View>
      <ScrollView
        key={String(closet) + filter}
        showsVerticalScrollIndicator={false}
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingHorizontal: margin, paddingTop: 14, paddingBottom: 18, gap: 14 }}
      >
        {Array.from({ length: Math.ceil(products.length / 3) }, (_, index) => (
          <View key={index} style={[row, { gap: 10, alignItems: 'flex-start' }]}>
            {[0, 1, 2].map((j) => {
              const i = products[index * 3 + j];
              if (!i) return <View key={j} style={{ flex: 1 }} />;
              const picked = selected.id === i.id;
              const tag = wearing(i) ? '착용 중' : owns(i) ? '보유 중' : null;
              return (
                <Tap
                  key={i.id}
                  accessibilityLabel={i.name + ' ' + (tag || i.cost + '코인') + ' 미리보기'}
                  accessibilityState={{ selected: picked }}
                  onPress={() => choose(i)}
                  style={{ flex: 1, gap: 5, alignItems: 'stretch' }}
                >
                  <View
                    style={[
                      center,
                      {
                        width: '100%',
                        aspectRatio: 1.1,
                        backgroundColor: picked ? '#EDF3FF' : '#F4F5F8',
                        borderRadius: 15,
                        overflow: 'hidden',
                        borderWidth: 2,
                        borderColor: picked ? color.primary : 'transparent',
                      },
                    ]}
                  >
                    <Image
                      source={shopArt[i.id]}
                      resizeMode="contain"
                      style={{ width: '94%', height: '94%' }}
                    />
                    {picked && (
                      <View
                        style={[
                          center,
                          {
                            position: 'absolute',
                            right: 4,
                            top: 4,
                            width: 18,
                            height: 18,
                            borderRadius: 10,
                            backgroundColor: color.primary,
                          },
                        ]}
                      >
                        <Glyph name="check" size={13} stroke="white" />
                      </View>
                    )}
                  </View>
                  <View style={{ paddingLeft: 3, gap: 2 }}>
                    <Type kind="small" style={{ fontSize: small ? 12 : 13 }}>
                      {i.name}
                    </Type>
                    <View style={[row, { gap: 4 }]}>
                      {!tag && <Coin size={15} />}
                      <Note kind="small" tone={wearing(i) ? 'primary' : 'sub'} style={{ fontSize: 12 }}>
                        {tag || i.cost}
                      </Note>
                    </View>
                  </View>
                </Tap>
              );
            })}
          </View>
        ))}
      </ScrollView>
      <View
        style={[
          row,
          {
            gap: 12,
            paddingHorizontal: margin,
            paddingTop: 12,
            paddingBottom: Math.max(bottom, compact ? 14 : 22),
            borderTopWidth: 1,
            borderColor: '#EDEFF4',
          },
        ]}
      >
        <View style={{ flex: 1, gap: 2 }}>
          <Type style={{ fontFamily: 'Bold', fontSize: small ? 14 : 16 }}>{selected.name}</Type>
          {!owned ? (
            <View style={[row, { gap: 4 }]}>
              <Coin size={16} />
              <Type kind="small">{price}</Type>
            </View>
          ) : (
            <Note kind="caption">내 옷장</Note>
          )}
        </View>
        <Button
          style={{ minHeight: 50, width: '53%' }}
          disabled={active}
          onPress={() => (owned ? apply() : setSheet(short > 0 ? 'short' : 'buy'))}
        >
          {active ? '착용 중' : owned ? '착용하기' : short > 0 ? '코인 모으기' : '구매하기'}
        </Button>
      </View>
      {sheet === 'buy' && (
        <Sheet
          title={selected.name + ' 구매하기'}
          note={price + '코인을 사용하면 바로 착용하고 옷장에 보관해요.'}
          dismiss={() => setSheet(null)}
        >
          <View style={[row, { justifyContent: 'space-between', paddingBottom: 18 }]}>
            <Note>구매 후 잔액</Note>
            <View style={[row, { gap: 6 }]}>
              <Coin />
              <Type>{wallet.coins - price}코인</Type>
            </View>
          </View>
          <Button onPress={apply}>{price}코인으로 구매 및 착용</Button>
          <Button variant="text" onPress={() => setSheet(null)}>
            취소
          </Button>
        </Sheet>
      )}
      {(sheet === 'coins' || sheet === 'short') && (
        <Sheet
          title={sheet === 'short' ? short + '코인이 더 필요해요' : '코인 모으기'}
          note={'현재 ' + wallet.coins + '코인을 보유하고 있어요.'}
          dismiss={() => setSheet(null)}
        >
          {[
            ['처음 받은 코인', rates.welcome],
            ['촬영 분석 완료마다', rates.check],
            ['직전 저장 점수보다 오르면 추가', rates.gain],
          ].map(([name, n]) => (
            <View key={name} style={[row, { gap: 6, minHeight: 43 }]}>
              <Type kind="small" style={{ flex: 1 }}>
                {name}
              </Type>
              <Coin />
              <Type>+{n}</Type>
            </View>
          ))}
          <View style={{ height: 10 }} />
          <Button onPress={camera}>자세 촬영하기</Button>
          <Button variant="text" onPress={() => setSheet(null)}>
            닫기
          </Button>
        </Sheet>
      )}
    </View>
  );
}
