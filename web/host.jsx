import React from 'react';
export const SafeAreaProvider = React.Fragment;
export const Platform = { OS: 'web', select: (opts) => opts.web },
  StyleSheet = { absoluteFillObject: { position: 'absolute', inset: 0 } };
export const useSafeAreaInsets = () => ({ top: 44, bottom: 0 });
export function useWindowDimensions() {
  const host = document.getElementById('app');
  const measure = () => ({ width: host.clientWidth, height: host.clientHeight });
  const [size, update] = React.useState(measure);
  React.useLayoutEffect(() => {
    const observer = new ResizeObserver(() =>
      update((old) => (old.width === host.clientWidth && old.height === host.clientHeight ? old : measure())),
    );
    observer.observe(host);
    return () => observer.disconnect();
  }, [host]);
  return size;
}
export const NotoSansKR_400Regular = 1,
  NotoSansKR_500Medium = 2,
  NotoSansKR_700Bold = 3;
export const useFonts = () => [true];
export const AccessibilityInfo = {
  isReduceMotionEnabled: async () => matchMedia('(prefers-reduced-motion: reduce)').matches,
};
export const BackHandler = {
  addEventListener(_, fn) {
    const key = (e) => {
      if (e.key === 'Escape') fn();
    };
    document.addEventListener('keydown', key);
    return { remove: () => document.removeEventListener('keydown', key) };
  },
};
let memory;
export default {
  async getItem(key) {
    try {
      return localStorage.getItem(key);
    } catch {
      return memory;
    }
  },
  async setItem(key, data) {
    try {
      localStorage.setItem(key, data);
    } catch {
      memory = data;
    }
  },
};
function css(raw) {
  let s = Object.assign({}, ...[raw].flat(5).filter(Boolean));
  if (s.paddingHorizontal != null) {
    s.paddingInline = s.paddingHorizontal;
    delete s.paddingHorizontal;
  }
  if (s.paddingVertical != null) {
    s.paddingBlock = s.paddingVertical;
    delete s.paddingVertical;
  }
  if (s.lineHeight) s.lineHeight += 'px';
  if (s.fontFamily) {
    s.fontWeight = { Regular: 400, Medium: 500, Bold: 700 }[s.fontFamily];
    delete s.fontFamily;
  }
  if (s.transform) {
    s.animation = 'scan 1.45s linear infinite';
    delete s.transform;
  }
  if (s.flex) {
    s.flexShrink = 1;
    s.flexBasis = 0;
  }
  if (s.aspectRatio && !s.width) s.width = '100%';
  delete s.includeFontPadding;
  delete s.tintColor;
  return s;
}
export const View = React.forwardRef(function View(
  {
    style,
    children,
    onWheel,
    onTouchStart,
    onTouchEnd,
    pointerEvents,
    accessibilityRole,
    accessibilityLabel,
    onLayout,
    onResponderGrant,
    onResponderMove,
    onResponderRelease,
    accessibilityValue,
    onAccessibilityAction,
  },
  ref,
) {
  const el = React.useRef(null);
  React.useLayoutEffect(() => {
    if (!onLayout) return;
    const f = () => onLayout({ nativeEvent: { layout: el.current.getBoundingClientRect() } });
    f();
    window.addEventListener('resize', f);
    return () => window.removeEventListener('resize', f);
  }, [onLayout]);
  const evt = (e) => ({
    nativeEvent: {
      locationY: e.clientY - el.current.getBoundingClientRect().top,
      locationX: e.clientX - el.current.getBoundingClientRect().left,
    },
  });
  return (
    <div
      ref={el}
      onWheel={onWheel}
      onTouchStart={onTouchStart ? (e) => onTouchStart({ nativeEvent: e.changedTouches[0] }) : undefined}
      onTouchEnd={onTouchEnd ? (e) => onTouchEnd({ nativeEvent: e.changedTouches[0] }) : undefined}
      style={{
        ...css(style),
        pointerEvents,
        ...(onResponderGrant ? { touchAction: 'none', cursor: 'pointer' } : {}),
      }}
      tabIndex={onResponderGrant ? 0 : undefined}
      role={onResponderGrant ? 'slider' : undefined}
      aria-label={accessibilityLabel}
      aria-valuenow={accessibilityValue?.now}
      onPointerDown={
        onResponderGrant
          ? (e) => {
              el.current.setPointerCapture(e.pointerId);
              onResponderGrant(evt(e));
            }
          : undefined
      }
      onPointerMove={
        onResponderMove
          ? (e) => {
              if (e.buttons) onResponderMove(evt(e));
            }
          : undefined
      }
      onPointerUp={onResponderRelease ? (e) => onResponderRelease(evt(e)) : undefined}
      onKeyDown={
        onAccessibilityAction
          ? (e) => {
              if (['ArrowLeft', 'ArrowRight'].includes(e.key))
                onAccessibilityAction({
                  nativeEvent: { actionName: e.key === 'ArrowLeft' ? 'decrement' : 'increment' },
                });
            }
          : undefined
      }
    >
      {children}
    </div>
  );
});
export const Animated = {
  View,
  Value: class {},
  loop: () => ({ start() {}, stop() {} }),
  timing: () => null,
};
export const LinearGradient = ({ colors, style }) => (
  <div style={{ ...css(style), background: 'linear-gradient(' + colors.join(',') + ')' }} />
);
export const Text = ({ style, children }) => <span style={css(style)}>{children}</span>;
export const Image = ({ source, style, accessibilityLabel, resizeMode }) => {
  const s = css(style);
  if (style?.tintColor)
    return (
      <i
        style={{
          ...s,
          maskImage: 'url(' + source + ')',
          maskSize: '100% 100%',
          WebkitMaskImage: 'url(' + source + ')',
          WebkitMaskSize: '100% 100%',
          backgroundColor: style.tintColor,
        }}
      />
    );
  return (
    <img
      draggable="false"
      alt={accessibilityLabel || ''}
      src={source.uri || source}
      style={{ ...s, objectFit: resizeMode === 'stretch' ? 'fill' : resizeMode }}
    />
  );
};
export const Pressable = ({
  style,
  children,
  onPress,
  accessibilityLabel,
  accessibilityRole,
  accessibilityState,
  disabled,
}) => (
  <button
    role={accessibilityRole === 'switch' ? 'switch' : accessibilityRole === 'link' ? 'link' : undefined}
    aria-checked={accessibilityState?.checked}
    disabled={disabled}
    aria-label={accessibilityLabel}
    onClick={onPress}
    style={css(typeof style === 'function' ? style({ pressed: false }) : style)}
  >
    {children}
  </button>
);
export const ScrollView = ({ style, contentContainerStyle, children }) => (
  <div style={{ ...css(style), overflowY: 'auto', minHeight: 0 }}>
    <div style={css(contentContainerStyle)}>{children}</div>
  </div>
);
export const StatusBar = () => null;
export const ActivityIndicator = () => null;

export const Svg = 'svg',
  Path = 'path',
  Circle = 'circle',
  Line = 'line',
  Defs = 'defs',
  RadialGradient = 'radialGradient',
  Stop = 'stop',
  Ellipse = 'ellipse';
export const Linking = { openSettings() {} };
export const Share = {
  share() {
    return Promise.resolve();
  },
};
export const TextInput = ({
  style,
  value,
  onChangeText,
  onSubmitEditing,
  placeholder,
  secureTextEntry,
  keyboardType,
  accessibilityLabel,
  autoComplete,
  autoCapitalize,
  maxLength,
  onBlur,
  onFocus,
  editable,
}) => (
  <input
    aria-label={accessibilityLabel}
    placeholder={placeholder}
    autoComplete={
      autoComplete === 'new-password'
        ? 'new-password'
        : autoComplete === 'password'
          ? 'current-password'
          : autoComplete
    }
    autoCapitalize={autoCapitalize}
    maxLength={maxLength}
    disabled={editable === false}
    onFocus={onFocus}
    onBlur={onBlur}
    inputMode={
      keyboardType === 'number-pad' ? 'numeric' : keyboardType === 'decimal-pad' ? 'decimal' : undefined
    }
    type={secureTextEntry ? 'password' : keyboardType === 'email-address' ? 'email' : 'text'}
    value={value}
    onChange={(e) => onChangeText(e.target.value)}
    onKeyDown={(e) => {
      if (e.key === 'Enter' && !e.nativeEvent.isComposing) onSubmitEditing?.();
    }}
    style={{
      font: 'inherit',
      fontSize: '16px',
      outline: 'none',
      userSelect: 'text',
      ...css(style),
      borderStyle: 'solid',
      minWidth: 0,
    }}
  />
);
