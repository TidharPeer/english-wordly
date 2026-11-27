import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { play } from '../audio/sfx';
import { colors, fonts, radius } from '../theme';

interface Props {
  title?: string;
  children?: ReactNode;
  onPress?: () => void;
  color?: string;
  textColor?: string;
  disabled?: boolean;
  style?: ViewStyle;
  size?: 'm' | 'l';
  sound?: boolean;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/** Chunky, bouncy, 3D-looking button. */
export function BigButton({
  title,
  children,
  onPress,
  color = colors.orange,
  textColor = colors.white,
  disabled,
  style,
  size = 'l',
  sound = true,
}: Props) {
  const scale = useSharedValue(1);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <AnimatedPressable
      disabled={disabled}
      onPressIn={() => scale.set(withSpring(0.92, { damping: 12 }))}
      onPressOut={() => scale.set(withSpring(1, { damping: 8 }))}
      onPress={() => {
        if (sound) play('tap');
        onPress?.();
      }}
      style={[
        styles.btn,
        size === 'm' && styles.medium,
        { backgroundColor: disabled ? colors.locked : color, borderBottomColor: 'rgba(0,0,0,0.22)' },
        style,
        anim,
      ]}
    >
      {children ?? <Text style={[styles.text, size === 'm' && styles.textM, { color: textColor }]}>{title}</Text>}
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    minHeight: 64,
    paddingHorizontal: 28,
    borderRadius: radius.l,
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: 6,
  },
  medium: { minHeight: 50, paddingHorizontal: 20, borderBottomWidth: 5 },
  text: { fontFamily: fonts.bold, fontSize: 26 },
  textM: { fontSize: 20 },
});
