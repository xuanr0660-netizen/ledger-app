import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Line, Rect } from 'react-native-svg';
import { radius, space } from '../theme';
import { useTheme } from '../theme-context';

/* --------------------------------- Screen -------------------------------- */

export function Screen({
  children,
  header,
  scroll = true,
  contentStyle,
  bottomInset = 0,
}: {
  children: React.ReactNode;
  header?: React.ReactNode;
  scroll?: boolean;
  contentStyle?: ViewStyle;
  bottomInset?: number;
}) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: insets.top }}>
      {header}
      {scroll ? (
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={[
            { paddingHorizontal: 16, paddingBottom: insets.bottom + 96 + bottomInset },
            contentStyle,
          ]}
          showsVerticalScrollIndicator={false}
        >
          {children}
        </ScrollView>
      ) : (
        <View style={{ flex: 1 }}>{children}</View>
      )}
    </View>
  );
}

export function PageHeader({
  title,
  subtitle,
  left,
  right,
}: {
  title: string;
  subtitle?: string;
  left?: React.ReactNode;
  right?: React.ReactNode;
}) {
  const t = useTheme();
  return (
    <View style={styles.header}>
      <View style={{ width: 88, alignItems: 'flex-start', paddingLeft: 6 }}>{left}</View>
      <View style={{ flex: 1, alignItems: 'center' }}>
        <Text style={{ color: t.text, fontSize: 16, fontWeight: '600' }}>{title}</Text>
        {subtitle ? (
          <Text style={{ color: t.textMuted, fontSize: 12, marginTop: 2 }}>{subtitle}</Text>
        ) : null}
      </View>
      <View style={{ width: 88, alignItems: 'flex-end', paddingRight: 10 }}>{right}</View>
    </View>
  );
}

/** 钱迹式返回箭头（只有图标，不带文字） */
export function BackArrow({ onPress }: { onPress: () => void }) {
  const t = useTheme();
  return (
    <Press onPress={onPress} hitSlop={16} style={{ paddingVertical: 6, paddingRight: 10 }}>
      <Text style={{ color: t.text, fontSize: 24, fontWeight: '300', lineHeight: 26 }}>←</Text>
    </Press>
  );
}

/* ---------------------------------- Card --------------------------------- */

export function Card({
  children,
  style,
  pad = 16,
}: {
  children: React.ReactNode;
  style?: ViewStyle | ViewStyle[];
  pad?: number;
}) {
  const t = useTheme();
  return (
    <View
      style={[
        { backgroundColor: t.card, borderRadius: radius.lg, padding: pad },
        style as ViewStyle,
      ]}
    >
      {children}
    </View>
  );
}

/* -------------------------------- Pressable ------------------------------ */

export function Press({
  children,
  onPress,
  onLongPress,
  style,
  disabled,
  hitSlop = 6,
}: {
  children: React.ReactNode;
  onPress?: () => void;
  onLongPress?: () => void;
  style?: ViewStyle | ViewStyle[];
  disabled?: boolean;
  hitSlop?: number;
}) {
  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      disabled={disabled}
      hitSlop={hitSlop}
      style={({ pressed }) => [
        style as ViewStyle,
        {
          opacity: disabled ? 0.4 : pressed ? 0.72 : 1,
          transform: [{ scale: pressed && !disabled ? 0.985 : 1 }],
        },
      ]}
    >
      {children}
    </Pressable>
  );
}

/* -------------------------------- Segmented ------------------------------ */

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  style,
}: {
  value: T;
  options: { value: T; label: string; color?: string }[];
  onChange: (v: T) => void;
  style?: ViewStyle;
}) {
  const t = useTheme();
  return (
    <View
      style={[
        {
          flexDirection: 'row',
          backgroundColor: t.cardAlt,
          borderRadius: radius.pill,
          padding: 3,
        },
        style,
      ]}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <Press
            key={opt.value}
            onPress={() => onChange(opt.value)}
            style={{
              flex: 1,
              paddingVertical: 7,
              borderRadius: radius.pill,
              alignItems: 'center',
              backgroundColor: active ? t.card : 'transparent',
            }}
          >
            <Text
              style={{
                fontSize: 13,
                fontWeight: active ? '600' : '500',
                color: active ? opt.color ?? t.text : t.textMuted,
              }}
            >
              {opt.label}
            </Text>
          </Press>
        );
      })}
    </View>
  );
}

/* ---------------------------------- Row ---------------------------------- */

export function ListRow({
  icon,
  title,
  subtitle,
  value,
  valueColor,
  onPress,
  onLongPress,
  right,
  showChevron,
}: {
  icon?: React.ReactNode;
  title: string;
  subtitle?: string;
  value?: string;
  valueColor?: string;
  onPress?: () => void;
  onLongPress?: () => void;
  right?: React.ReactNode;
  showChevron?: boolean;
}) {
  const t = useTheme();
  return (
    <Press
      onPress={onPress}
      onLongPress={onLongPress}
      style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 12 }}
    >
      {icon ? <View style={{ marginRight: 12 }}>{icon}</View> : null}
      <View style={{ flex: 1 }}>
        <Text style={{ color: t.text, fontSize: 15 }} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={{ color: t.textMuted, fontSize: 12, marginTop: 2 }} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {value ? (
        <Text style={{ color: valueColor ?? t.textSub, fontSize: 14, fontVariant: ['tabular-nums'] }}>
          {value}
        </Text>
      ) : null}
      {right}
      {showChevron ? <Text style={{ color: t.textMuted, fontSize: 16, marginLeft: 6 }}>›</Text> : null}
    </Press>
  );
}

/* -------------------------------- Badge / Btn ----------------------------- */

export function PrimaryButton({
  label,
  onPress,
  disabled,
  color,
  style,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  color?: string;
  style?: ViewStyle;
}) {
  const t = useTheme();
  return (
    <Press
      onPress={onPress}
      disabled={disabled}
      style={[
        {
          backgroundColor: color ?? t.primary,
          borderRadius: radius.md,
          paddingVertical: 16,
          alignItems: 'center',
        },
        style,
      ] as ViewStyle[]}
    >
      <Text style={{ color: t.onPrimary, fontSize: 16, fontWeight: '600' }}>{label}</Text>
    </Press>
  );
}

export function GhostButton({ label, onPress, color }: { label: string; onPress: () => void; color?: string }) {
  const t = useTheme();
  return (
    <Press onPress={onPress} style={{ paddingVertical: 10, paddingHorizontal: 12 }}>
      <Text style={{ color: color ?? t.primary, fontSize: 14, fontWeight: '500' }}>{label}</Text>
    </Press>
  );
}

/* -------------------------------- EmptyState ------------------------------ */

function EmptyArt({ color }: { color: string }) {
  return (
    <Svg width={132} height={99} viewBox="0 0 160 120" fill="none">
      <Rect
        x="28"
        y="14"
        width="104"
        height="92"
        rx="16"
        stroke={color}
        strokeWidth="2.4"
        strokeDasharray="7 6"
        opacity={0.7}
      />
      <Line x1="50" y1="44" x2="110" y2="44" stroke={color} strokeWidth="3.2" strokeLinecap="round" opacity={0.32} />
      <Line x1="50" y1="60" x2="96" y2="60" stroke={color} strokeWidth="3.2" strokeLinecap="round" opacity={0.2} />
      <Line x1="50" y1="76" x2="104" y2="76" stroke={color} strokeWidth="3.2" strokeLinecap="round" opacity={0.13} />
    </Svg>
  );
}

export function EmptyState({ emoji, title, hint }: { emoji?: string; title: string; hint?: string }) {
  const t = useTheme();
  return (
    <View style={{ alignItems: 'center', paddingVertical: 56 }}>
      <View style={{ marginBottom: 14 }}>
        <EmptyArt color={t.textMuted} />
      </View>
      <Text style={{ color: t.textSub, fontSize: 15, fontWeight: '500' }}>{title}</Text>
      {hint ? <Text style={{ color: t.textMuted, fontSize: 13, marginTop: 6 }}>{hint}</Text> : null}
    </View>
  );
}

/* ---------------------------------- Sheet -------------------------------- */

export function Sheet({
  visible,
  onClose,
  title,
  children,
  maxHeight = 0.86,
}: {
  visible: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  maxHeight?: number;
}) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [mounted, setMounted] = useState(visible);
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      setMounted(true);
      Animated.timing(anim, { toValue: 1, duration: 220, useNativeDriver: true }).start();
    } else {
      Animated.timing(anim, { toValue: 0, duration: 160, useNativeDriver: true }).start(() => setMounted(false));
    }
  }, [visible, anim]);

  if (!mounted) return null;

  return (
    <Modal transparent visible={mounted} animationType="none" onRequestClose={onClose}>
      <View style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Animated.View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', opacity: anim }}>
          <Pressable style={{ flex: 1 }} onPress={onClose} />
        </Animated.View>
        <Animated.View
          style={{
            backgroundColor: t.bg,
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            paddingBottom: insets.bottom + 12,
            maxHeight: `${(maxHeight * 100).toFixed(0)}%`,
            transform: [
              {
                translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [600, 0] }),
              },
            ],
          }}
        >
          <View style={{ alignItems: 'center', paddingTop: 8 }}>
            <View style={{ width: 36, height: 4, borderRadius: 2, backgroundColor: t.border }} />
          </View>
          {title ? (
            <View style={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: 4 }}>
              <Text style={{ fontSize: 17, fontWeight: '600', color: t.text }}>{title}</Text>
            </View>
          ) : null}
          <ScrollView
            style={{ maxHeight: '100%' }}
            contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 20 }}
            keyboardShouldPersistTaps="handled"
          >
            {children}
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
}

/* ---------------------------------- misc --------------------------------- */

export function Divider({ style }: { style?: ViewStyle }) {
  const t = useTheme();
  return (
    <View style={[{ height: StyleSheet.hairlineWidth, backgroundColor: t.border }, style]} />
  );
}

export function EmojiCircle({
  emoji,
  size = 40,
  bg,
}: {
  emoji: string;
  size?: number;
  bg?: string;
}) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: bg ?? 'rgba(120,130,150,0.12)',
      }}
    >
      <Text style={{ fontSize: size * 0.46 }}>{emoji}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingTop: 4,
    paddingBottom: 8,
    minHeight: 44,
  },
});

export { space };
