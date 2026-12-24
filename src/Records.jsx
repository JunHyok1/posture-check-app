import React from 'react';
import { View } from 'react-native';
import { Page, Tap, Type, Note, Row, Icon, row, center, color, scoreTone, card } from './ui';
import { ScoreTrend, panel } from './Analysis';
import { stamp, headline } from './model.mjs';
import { Glyph } from './Glyph';

export function History({ nav, records, open, guide }) {
  if (!records.length)
    return (
      <Page {...nav} title="기록" top>
        <View style={panel}>
          <Type>아직 저장된 기록이 없어요</Type>
          <Note kind="caption">촬영하고 결과를 저장하면 여기에 쌓여요.</Note>
        </View>
      </Page>
    );
  return (
    <Page {...nav} title="기록" top>
      <ScoreTrend records={records} />
      <View style={{ gap: 10 }}>
        <Tap
          onPress={guide}
          style={[
            row,
            {
              minHeight: 56,
              paddingHorizontal: 18,
              borderRadius: 20,
              borderWidth: 1,
              borderColor: color.line,
              justifyContent: 'space-between',
            },
          ]}
        >
          <View style={[row, { gap: 10 }]}>
            <Glyph name="bulb" size={22} stroke={color.primary} />
            <Type>점수 자세히 보기</Type>
          </View>
          <Icon name="chevron" size={20} />
        </Tap>
      </View>
      <View style={{ gap: 12 }}>
        <Type>전체 기록</Type>
        <View
          style={{
            paddingHorizontal: 18,
            paddingVertical: 4,
            borderRadius: 20,
            borderWidth: 1,
            borderColor: color.line,
          }}
        >
          {records.map((v, i) => (
            <Row
              key={v.created}
              title={stamp(v.created)}
              note={headline(v)}
              height={76}
              border={i > 0}
              leading={
                <Type tone={scoreTone(v.score)} style={{ width: 58 }}>
                  {v.score}점
                </Type>
              }
              onPress={() => open(v)}
            />
          ))}
        </View>
      </View>
    </Page>
  );
}

// 30 small blocks, one per second: green when the posture held, red when it slipped.
function Seconds({ held }) {
  return (
    <View accessibilityLabel={'30초 중 ' + held + '초 유지'} style={[row, { gap: 3 }]}>
      {Array.from({ length: 30 }, (_, i) => (
        <View
          key={i}
          style={{
            flex: 1,
            height: 28,
            borderRadius: 3,
            backgroundColor: i < held ? color.positive : color.danger,
          }}
        />
      ))}
    </View>
  );
}
function Point({ n, title, children }) {
  return (
    <View style={[row, { gap: 12, alignItems: 'flex-start' }]}>
      <View style={[center, { width: 26, height: 26, borderRadius: 13, backgroundColor: color.primary }]}>
        <Type kind="small" tone="white" align="center">
          {n}
        </Type>
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Type>{title}</Type>
        {!!children && <Note kind="caption">{children}</Note>}
      </View>
    </View>
  );
}
const bands = [
  ['85점 이상', '아주 좋아요', 'positive'],
  ['60 – 84점', '괜찮아요', 'positive'],
  ['60점 미만', '자세를 신경 써 보세요', 'danger'],
];
// How the score works, in as few words as possible.
export function ScoreGuide({ back }) {
  return (
    <Page title="점수 자세히 보기" back={back} top>
      <View style={{ gap: 8 }}>
        <Type kind="title">처음 자세를 얼마나 유지했나요?</Type>
        <Note>30초 중 처음 자세를 지킨 시간이 길수록 점수가 높아요.</Note>
      </View>
      <View style={{ gap: 18 }}>
        <Point n={1} title="처음 자세를 기억해요">
          첫 5초 동안 귀와 어깨를 이은 선의 각도를 재고 중앙값을 기준으로 삼아요.
        </Point>
        <Point n={2} title="1초마다 고개를 확인해요">
          각도가 기준보다 5° 이상 작아진 순간은 유지 시간에서 빼요.
        </Point>
        <Point n={3} title="지킨 시간이 점수가 돼요">
          측정에 성공한 시간 중 자세를 유지한 비율이에요. 인식에 실패한 시간은 계산에서 빼요.
        </Point>
      </View>
      <View style={[card, { gap: 12 }]}>
        <Note kind="small">예시</Note>
        <Seconds held={24} />
        <View style={[row, { gap: 14 }]}>
          <View style={[row, { gap: 6 }]}>
            <View style={{ width: 10, height: 10, borderRadius: 2, backgroundColor: color.positive }} />
            <Note kind="caption">지킨 시간 24초</Note>
          </View>
          <View style={[row, { gap: 6 }]}>
            <View style={{ width: 10, height: 10, borderRadius: 2, backgroundColor: color.danger }} />
            <Note kind="caption">변화한 시간 6초</Note>
          </View>
        </View>
        <Type>
          24초 ÷ 30초 = <Type tone="positive">80점</Type>
        </Type>
      </View>
      <View style={{ gap: 4 }}>
        <Type style={{ marginBottom: 6 }}>점수 보는 법</Type>
        {bands.map(([label, text, tone], i) => (
          <View
            key={label}
            style={[
              row,
              { gap: 14, paddingVertical: 12, borderTopWidth: i ? 1 : 0, borderColor: color.line },
            ]}
          >
            <Type kind="small" tone={tone} style={{ width: 82 }}>
              {label}
            </Type>
            <Type kind="small">{text}</Type>
          </View>
        ))}
      </View>
      <View style={{ gap: 8, padding: 18, borderRadius: 20, backgroundColor: color.surface }}>
        <Type kind="small">알아 두세요</Type>
        <Note kind="caption">
          · 매번 같은 자리, 같은 높이에서 찍어야 점수를 비교할 수 있어요.{'\n'}· 처음부터 구부정하게 앉으면
          점수가 높게 나올 수 있어요. 바르게 앉고 시작해 주세요.{'\n'}· 마네킹의 색은 처음보다 고개나 상체가
          앞으로 기울어진 정도를 보여줘요.{'\n'}· 의학적 진단이 아니에요. 통증이 계속되면 전문가와 상담해
          주세요.
        </Note>
      </View>
    </Page>
  );
}
