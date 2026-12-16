import { type ReactNode, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  type TextInputProps,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useT } from '../i18n';
import { colors, fonts, radius } from '../theme';

export type Tab = 'workflows' | 'settings';

/** A page: title, content that scrolls, and the tabs when logged in. */
export function Screen({
  title,
  children,
  onBack,
  tab,
  onTab,
}: {
  title: string;
  children: ReactNode;
  onBack?: () => void;
  tab?: Tab;
  onTab?: (tab: Tab) => void;
}) {
  const t = useT();
  // The yellow mark follows the last line of the title, not the widest one.
  const [markWidth, setMarkWidth] = useState(0);
  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.header}>
        {onBack && (
          <Pressable
            onPress={onBack}
            accessibilityRole="button"
            accessibilityLabel={t.back}
            style={styles.back}
          >
            <Text style={styles.backArrow}>‹</Text>
          </Pressable>
        )}
        <View style={styles.titleBox}>
          <View style={[styles.titleMark, { width: markWidth }]} />
          <Text
            style={styles.title}
            accessibilityRole="header"
            onTextLayout={({ nativeEvent: { lines } }) =>
              setMarkWidth((lines[lines.length - 1]?.width ?? 0) + 8)
            }
          >
            {title}
          </Text>
        </View>
      </View>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {children}
      </ScrollView>
      {tab && onTab && (
        <View style={styles.tabs} accessibilityRole="tablist">
          {(['workflows', 'settings'] as const).map((name) => (
            <Pressable
              key={name}
              onPress={() => onTab(name)}
              accessibilityRole="tab"
              accessibilityState={{ selected: tab === name }}
              style={[styles.tab, tab === name && styles.tabSelected]}
            >
              <Text style={styles.tabText}>{t.tabs[name]}</Text>
            </Pressable>
          ))}
        </View>
      )}
    </SafeAreaView>
  );
}

export function Card({ children }: { children: ReactNode }) {
  return <View style={styles.card}>{children}</View>;
}

export function Button({
  label,
  onPress,
  kind = 'primary',
  disabled = false,
}: {
  label: string;
  onPress?: () => void;
  kind?: 'primary' | 'secondary' | 'danger';
  disabled?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      style={({ pressed }) => [
        styles.button,
        styles[kind],
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}
    >
      <Text style={[styles.buttonText, kind === 'danger' && styles.dangerText]}>{label}</Text>
    </Pressable>
  );
}

export function Field({ label, ...input }: TextInputProps & { label: string }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput {...input} style={styles.input} accessibilityLabel={label} />
    </View>
  );
}

const TONES = {
  success: [colors.successSoft, colors.success],
  danger: [colors.dangerSoft, colors.danger],
  neutral: [colors.neutralSoft, colors.textMuted],
} as const;

export function Badge({ text, tone }: { text: string; tone: keyof typeof TONES }) {
  const [background, color] = TONES[tone];
  return (
    <View style={[styles.badge, { backgroundColor: background }]}>
      <Text style={[styles.badgeText, { color }]}>{text}</Text>
    </View>
  );
}

/** The empty and error states. */
export function StateView({
  title,
  text,
  danger = false,
  children,
}: {
  title: string;
  text: string;
  danger?: boolean;
  children?: ReactNode;
}) {
  return (
    <View style={[styles.card, styles.state]} accessibilityLiveRegion="polite">
      <View
        style={[styles.stateIcon, danger && styles.stateIconDanger]}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <Text style={[styles.stateGlyph, danger && styles.dangerText]}>{danger ? '!' : '+'}</Text>
      </View>
      <Text style={styles.stateTitle} accessibilityRole="header">
        {title}
      </Text>
      <Text style={styles.muted}>{text}</Text>
      {children}
    </View>
  );
}

/** The words, then the shape of what is coming. */
export function Loading() {
  const t = useT();
  return (
    <View style={styles.list}>
      <Text style={styles.muted} accessibilityLiveRegion="polite">
        {t.loading}
      </Text>
      {[0, 1, 2].map((row) => (
        <View key={row} style={[styles.card, styles.skeleton]}>
          <View style={styles.skeletonCircle} />
          <View style={styles.skeletonLines}>
            <View style={styles.skeletonLine} />
            <View style={[styles.skeletonLine, styles.skeletonShort]} />
          </View>
        </View>
      ))}
    </View>
  );
}

export const textStyles = StyleSheet.create({
  body: { fontFamily: fonts.regular, fontSize: 15, color: colors.text },
  strong: { fontFamily: fonts.semibold, fontSize: 16, color: colors.text },
  muted: { fontFamily: fonts.regular, fontSize: 13, color: colors.textMuted },
  error: { fontFamily: fonts.medium, fontSize: 14, color: colors.danger },
  link: {
    fontFamily: fonts.medium,
    fontSize: 14,
    color: colors.text,
    textAlign: 'center',
    textDecorationLine: 'underline',
    paddingVertical: 14,
  },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
});

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.page },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 20, paddingTop: 12 },
  back: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  backArrow: { fontSize: 34, color: colors.text },
  titleBox: { flexShrink: 1, paddingHorizontal: 4 },
  titleMark: { position: 'absolute', left: 0, bottom: 4, height: 12, backgroundColor: colors.primary },
  title: { fontFamily: fonts.bold, fontSize: 28, color: colors.text },
  content: { padding: 20, gap: 14 },
  tabs: {
    flexDirection: 'row',
    gap: 8,
    marginHorizontal: 16,
    marginBottom: 8,
    padding: 6,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
  },
  tab: { flex: 1, minHeight: 52, alignItems: 'center', justifyContent: 'center', borderRadius: radius.full },
  // The outline, not only the yellow, shows which tab is open.
  tabSelected: { backgroundColor: colors.primary, borderWidth: 2, borderColor: colors.text },
  tabText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.text },
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: 18,
    gap: 12,
  },
  button: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 22,
    borderRadius: radius.full,
  },
  primary: { backgroundColor: colors.primary, borderBottomWidth: 4, borderColor: colors.primaryEdge },
  secondary: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.borderStrong },
  danger: { backgroundColor: colors.dangerSoft },
  pressed: { opacity: 0.8 },
  disabled: { opacity: 0.55 },
  buttonText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.text, textAlign: 'center' },
  dangerText: { color: colors.danger },
  field: { gap: 8 },
  label: { fontFamily: fonts.medium, fontSize: 14, color: colors.text },
  input: {
    minHeight: 48,
    paddingHorizontal: 18,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    fontFamily: fonts.regular,
    fontSize: 16,
    color: colors.text,
  },
  badge: { alignSelf: 'flex-start', borderRadius: radius.full, paddingHorizontal: 12, paddingVertical: 5 },
  badgeText: { fontFamily: fonts.semibold, fontSize: 12 },
  state: { alignItems: 'center', paddingVertical: 48 },
  stateIcon: {
    width: 64,
    height: 64,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accentSoft,
  },
  stateIconDanger: { backgroundColor: colors.dangerSoft },
  stateGlyph: { fontFamily: fonts.bold, fontSize: 28, color: colors.text },
  stateTitle: { fontFamily: fonts.bold, fontSize: 20, color: colors.text, textAlign: 'center' },
  muted: { fontFamily: fonts.regular, fontSize: 14, color: colors.textMuted, textAlign: 'center' },
  list: { gap: 14 },
  skeleton: { flexDirection: 'row', alignItems: 'center' },
  skeletonCircle: { width: 40, height: 40, borderRadius: radius.full, backgroundColor: colors.surfaceMuted },
  skeletonLines: { flex: 1, gap: 8 },
  skeletonLine: { width: '60%', height: 12, borderRadius: radius.full, backgroundColor: colors.surfaceMuted },
  skeletonShort: { width: '35%' },
});
