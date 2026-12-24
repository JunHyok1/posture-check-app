import React from 'react';
import { Pressable, View, Image, Text, ScrollView, useWindowDimensions, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Glyph } from './Glyph';
import { art } from './art';

export const color = {
  white: '#FFFFFF',
  ink: '#111111',
  sub: '#6B6B6B',
  line: '#E8E8E8',
  // Primary actions and emphasis are blue; state colours carry meaning.
  primary: '#2563FF',
  soft: '#EEF4FF',
  surface: '#F4F4F5',
  bg: '#FFFFFF',
  muted: '#B4B4B4',
  disabled: '#D4D4D4',
  positive: '#1FA45B',
  positiveSoft: '#EAF7EF',
  danger: '#E5372C',
  dangerSoft: '#FDEEEC',
};
// One spacing and corner scale for every screen.
export const space = { xs: 4, sm: 8, md: 12, lg: 16, section: 24 };
export const radius = { inner: 12, button: 16, card: 20, sheet: 24 };
// Every outlined box uses this.
export const card = { padding: 18, borderRadius: 20, borderWidth: 1, borderColor: '#E8E8E8' };
// Good scores read green, low scores red.
export const scoreTone = (score) => (score >= 60 ? 'positive' : 'danger');
export const row = { flexDirection: 'row', alignItems: 'center' };
export const center = { alignItems: 'center', justifyContent: 'center' };
export const fill = StyleSheet.absoluteFillObject;
const styles = {
  title: [24, 34, 'Bold'],
  body: [16, 24, 'Regular'],
  label: [16, 24, 'Medium'],
  caption: [13, 18, 'Regular'],
  small: [13, 18, 'Medium'],
  display: [36, 48, 'Bold'],
};
export function Type({ kind = 'label', tone = 'ink', align = 'left', style, children }) {
  const [fontSize, lineHeight, fontFamily] = styles[kind];
  return (
    <Text
      accessibilityRole={kind === 'title' ? 'header' : undefined}
      style={[
        {
          color: color[tone],
          fontFamily,
          fontSize,
          lineHeight,
          textAlign: align,
          includeFontPadding: false,
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}
export const Title = (props) => <Type kind="title" {...props} />;
export const Note = (props) => <Type kind="body" tone="sub" {...props} />;
export function Tap({ style, onPress, children, ...props }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      {...props}
      style={({ pressed }) => [style, pressed && { opacity: 0.64 }]}
    >
      {children}
    </Pressable>
  );
}
export function Button({ children, onPress, variant = 'primary', style, disabled, icon }) {
  const plain = variant === 'text',
    danger = variant === 'danger',
    strong = variant === 'primary' || danger;
  return (
    <Tap
      onPress={disabled ? undefined : onPress}
      disabled={disabled}
      accessibilityState={{ disabled: !!disabled }}
      style={[
        center,
        {
          minHeight: plain ? 44 : 56,
          paddingHorizontal: 10,
          paddingVertical: 8,
          borderRadius: 16,
          backgroundColor: plain
            ? 'transparent'
            : disabled
              ? color.disabled
              : danger
                ? color.danger
                : strong
                  ? color.primary
                  : color.soft,
        },
        style,
      ]}
    >
      <View style={[row, { gap: 8 }]}>
        {icon && <Glyph name={icon} size={20} stroke={strong && !disabled ? color.white : color.primary} />}
        <Type
          align="center"
          tone={plain ? (disabled ? 'muted' : 'sub') : disabled || strong ? 'white' : 'primary'}
        >
          {children}
        </Type>
      </View>
    </Tap>
  );
}
export function Icon({ name, size = 24, width = size, height = size, tone }) {
  return (
    <Image
      source={art[name]}
      resizeMode="contain"
      style={{ width, height, tintColor: tone ? color[tone] : undefined }}
    />
  );
}
export function Picture({ name, source, fit = 'stretch', w = 342, h = w, children, label, style }) {
  return (
    <View
      style={[
        { width: '100%', maxWidth: w, aspectRatio: w / h, alignSelf: 'center', overflow: 'hidden' },
        style,
      ]}
    >
      <Image
        source={source || art[name]}
        accessibilityLabel={label}
        accessible={!!label}
        resizeMode={fit}
        fadeDuration={0}
        style={{ width: '100%', height: '100%' }}
      />
      {children}
    </View>
  );
}
export function Choice({ children, selected, onPress }) {
  return (
    <Tap
      onPress={onPress}
      accessibilityState={{ selected }}
      style={[
        row,
        {
          paddingHorizontal: 20,
          minHeight: 64,
          borderRadius: 16,
          borderWidth: selected ? 2 : 1,
          borderColor: selected ? color.primary : color.line,
          backgroundColor: selected ? color.soft : color.white,
          justifyContent: 'space-between',
        },
      ]}
    >
      <Type tone={selected ? 'primary' : 'ink'}>{children}</Type>
      {selected && <Icon name="check" />}
    </Tap>
  );
}
export function Chips({ items, value, onChange, centered = false }) {
  const small = useWindowDimensions().width < 350;
  return (
    <View style={[row, { gap: 8, flexWrap: 'wrap', justifyContent: centered ? 'center' : 'flex-start' }]}>
      {items.map((item) => (
        <Tap
          key={item}
          onPress={() => onChange(item)}
          accessibilityState={{ selected: value === item }}
          style={[
            center,
            {
              minHeight: 44,
              borderRadius: 999,
              paddingHorizontal: small ? 10 : 16,
              backgroundColor: item === value ? color.primary : color.surface,
            },
          ]}
        >
          <Type tone={item === value ? 'white' : 'ink'}>{item}</Type>
        </Tap>
      ))}
    </View>
  );
}
export function Row({ title, note, icon, leading, onPress, height = 62, border = true, selected = false }) {
  const Host = onPress ? Tap : View;
  return (
    <Host
      onPress={onPress}
      style={[
        row,
        {
          minHeight: height,
          gap: 16,
          borderTopWidth: border ? 1 : 0,
          borderColor: color.line,
          paddingVertical: 6,
        },
      ]}
    >
      {leading}
      {icon && <Icon name={icon} size={44} />}
      <View style={{ flex: 1, gap: 2 }}>
        <Type align="left" tone={selected ? 'primary' : 'ink'}>
          {title}
        </Type>
        {!!note && (
          <Note kind="caption" align="left">
            {note}
          </Note>
        )}
      </View>
      {onPress && <Icon name={selected ? 'check' : 'chevron'} size={20} />}
    </Host>
  );
}
const tabs = [
  ['home', '홈'],
  ['camera', '촬영'],
  ['records', '기록'],
];
// White rounded box on the gray page background.
export const box = { backgroundColor: '#FFFFFF', borderRadius: 20 };
export function Page({
  floating,
  title,
  tab,
  goTab,
  back,
  close = false,
  actions,
  children,
  gap = 24,
  top = false,
  right,
  profile,
  lead,
}) {
  const { bottom } = useSafeAreaInsets();
  const home = tab === 'home';
  return (
    <View style={{ flex: 1, backgroundColor: color.bg }}>
      {home ? null : tab ? (
        <View style={{ paddingHorizontal: 24, paddingTop: 10, paddingBottom: 10 }}>
          <View style={[row, { justifyContent: 'space-between', alignItems: 'center', minHeight: 44 }]}>
            {lead || (title ? <Title align="left">{title}</Title> : <View />)}
            {profile && (
              <Tap
                accessibilityLabel="내 정보"
                onPress={profile}
                style={[center, { width: 40, height: 40, borderRadius: 20, backgroundColor: color.surface }]}
              >
                <Glyph name="user" size={22} stroke={color.ink} />
              </Tap>
            )}
          </View>
        </View>
      ) : back ? (
        <View style={[row, { minHeight: 48, paddingHorizontal: 6 }]}>
          <Tap
            accessibilityLabel={close ? '닫기' : '뒤로가기'}
            style={[center, { width: 44, height: 44 }]}
            onPress={back}
          >
            <Icon name={close ? 'close' : 'arrow'} />
          </Tap>
          <Type style={{ flex: 1, marginLeft: 4 }}>{title}</Type>
          {right || <View style={{ width: 44 }} />}
        </View>
      ) : null}
      {home ? (
        <View style={{ flex: 1, overflow: 'hidden' }}>
          {children}
          <Tap
            accessibilityLabel="내 정보"
            onPress={profile}
            style={[
              center,
              {
                position: 'absolute',
                top: 16,
                right: 16,
                width: 44,
                height: 44,
                borderRadius: 22,
                backgroundColor: 'white',
                boxShadow: '0px 3px 12px #1C30431C',
              },
            ]}
          >
            <Glyph name="user" size={22} stroke={color.ink} />
          </Tap>
        </View>
      ) : (
        <ScrollView
          style={{ flex: 1 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets
          contentContainerStyle={{
            flexGrow: 1,
            paddingHorizontal: 24,
            paddingTop: 8,
            gap,
            justifyContent: top ? 'flex-start' : 'center',
            paddingBottom: actions ? 0 : 12,
          }}
        >
          {children}
        </ScrollView>
      )}
      {!!floating && (
        <View style={{ position: 'absolute', right: 24, bottom: Math.max(20, bottom) + 82 }}>{floating}</View>
      )}
      {!!actions && (
        <View
          style={{
            gap: 4,
            paddingHorizontal: 24,
            paddingTop: 8,
            paddingBottom: tab ? 16 : Math.max(28, bottom),
          }}
        >
          {actions}
        </View>
      )}
      {!!tab && (
        <View
          style={[
            row,
            {
              borderTopWidth: 1,
              borderColor: color.line,
              backgroundColor: color.white,
              paddingTop: 8,
              paddingHorizontal: 24,
              paddingBottom: Math.max(20, bottom),
            },
          ]}
        >
          {tabs.map(([name, label]) =>
            name === 'camera' ? (
              <View key="camera" style={[center, { flex: 1, height: 55 }]}>
                <Tap
                  accessibilityLabel="자세 촬영"
                  onPress={() => goTab('camera')}
                  style={[
                    center,
                    {
                      position: 'absolute',
                      top: -26,
                      width: 66,
                      height: 66,
                      backgroundColor: color.primary,
                      borderWidth: 5,
                      borderColor: 'white',
                      borderRadius: 34,
                      boxShadow: '0px 5px 14px rgba(37,99,255,.19)',
                    },
                  ]}
                >
                  <Glyph name="camera" size={27} stroke="white" />
                </Tap>
              </View>
            ) : (
              <Tap
                key={name}
                onPress={() => goTab(name)}
                accessibilityRole="tab"
                accessibilityState={{ selected: tab === name }}
                style={[center, { flex: 1, minHeight: 55, gap: 4 }]}
              >
                {
                  <Icon
                    name={
                      name === 'home'
                        ? tab === name
                          ? 'home'
                          : 'homeOff'
                        : tab === name
                          ? name + 'On'
                          : name
                    }
                    tone={tab === name ? 'primary' : 'sub'}
                  />
                }
                <Type kind="small" align="center" tone={name === tab ? 'primary' : 'sub'}>
                  {label}
                </Type>
              </Tap>
            ),
          )}
        </View>
      )}
    </View>
  );
}
export function Sheet({ title, note, children, dismiss }) {
  const { bottom } = useSafeAreaInsets();
  return (
    <View
      accessibilityViewIsModal
      style={[fill, { justifyContent: 'flex-end', backgroundColor: 'rgba(15,27,51,0.4)' }]}
    >
      <Pressable accessibilityLabel="닫기" onPress={dismiss} style={fill} />
      <View
        style={{
          backgroundColor: 'white',
          paddingTop: 32,
          paddingHorizontal: 24,
          paddingBottom: Math.max(28, bottom),
          borderTopLeftRadius: 24,
          borderTopRightRadius: 24,
          gap: 20,
          maxHeight: '95%',
        }}
      >
        <View style={{ gap: 8 }}>
          <Title>{title}</Title>
          {!!note && <Note>{note}</Note>}
        </View>
        <ScrollView style={{ flexGrow: 0, flexShrink: 1 }} contentContainerStyle={{ gap: 4 }}>
          {children}
        </ScrollView>
      </View>
    </View>
  );
}

// iOS-style switch. Tapping it flips the value.
export function Switch({ value, onChange, label }) {
  return (
    <Tap
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value }}
      onPress={() => onChange(!value)}
      style={{
        width: 51,
        height: 31,
        borderRadius: 16,
        padding: 2,
        backgroundColor: value ? color.positive : color.disabled,
      }}
    >
      <View
        style={{
          width: 27,
          height: 27,
          borderRadius: 14,
          backgroundColor: 'white',
          marginLeft: value ? 20 : 0,
          boxShadow: '0px 2px 4px rgba(15,27,51,0.18)',
          shadowColor: '#0F1B33',
          shadowOpacity: 0.18,
          shadowRadius: 3,
          shadowOffset: { width: 0, height: 2 },
        }}
      />
    </Tap>
  );
}
