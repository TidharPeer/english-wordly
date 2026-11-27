import { StyleSheet, Text, View, type ViewStyle } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { useGendered } from '../store/useStore';
import { colors, fonts, radius, shadow } from '../theme';

interface Props {
  /** English line (big). */
  en?: string;
  /** Hebrew helper line (small, right-to-left). */
  he?: string;
  style?: ViewStyle;
  tail?: 'left' | 'none';
}

const hasHebrew = (s: string) => /[֐-׿]/.test(s);

/** Pip's speech bubble: English on top, Hebrew helper text below. */
export function Bubble({ en, he: rawHe, style, tail = 'left' }: Props) {
  const g = useGendered();
  const he = rawHe ? g(rawHe) : rawHe;
  return (
    <Animated.View key={`${en}|${he}`} entering={ZoomIn.springify().damping(14)} style={[styles.bubble, style]}>
      {tail === 'left' && <View style={styles.tail} />}
      {!!en && <Text style={[styles.en, hasHebrew(en) && styles.rtl]}>{en}</Text>}
      {!!he && <Text style={[styles.he, !en && styles.heBig]}>{he}</Text>}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  bubble: {
    flexShrink: 1,
    backgroundColor: colors.white,
    borderRadius: radius.m,
    paddingVertical: 10,
    paddingHorizontal: 16,
    ...shadow,
  },
  tail: {
    position: 'absolute',
    left: -10,
    top: 22,
    width: 0,
    height: 0,
    borderTopWidth: 10,
    borderBottomWidth: 10,
    borderRightWidth: 12,
    borderTopColor: 'transparent',
    borderBottomColor: 'transparent',
    borderRightColor: colors.white,
  },
  en: { fontFamily: fonts.bold, fontSize: 22, color: colors.ink },
  he: { fontFamily: fonts.regular, fontSize: 17, color: colors.inkSoft, textAlign: 'right', writingDirection: 'rtl' },
  heBig: { fontSize: 20, color: colors.ink, fontFamily: fonts.medium },
  rtl: { textAlign: 'right', writingDirection: 'rtl' },
});
