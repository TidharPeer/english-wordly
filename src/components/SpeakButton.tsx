import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring } from 'react-native-reanimated';
import { speak, useSpeechPending } from '../audio/speak';
import { colors, shadow } from '../theme';

/** Round 🔊 button that says a word/sentence out loud. Shows a spinner while the voice is loading. */
export function SpeakButton({ text, size = 56, slow }: { text: string; size?: number; slow?: boolean }) {
  const scale = useSharedValue(1);
  const pending = useSpeechPending(text);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <Pressable
      hitSlop={10}
      accessibilityLabel={`Say ${text}`}
      onPress={() => {
        scale.set(withSequence(withSpring(1.25, { damping: 5 }), withSpring(1)));
        speak(text, slow ? { rate: 0.6 } : {});
      }}
    >
      <Animated.View style={[styles.btn, { width: size, height: size, borderRadius: size / 2 }, style]}>
        {pending ? (
          <ActivityIndicator size={size > 50 ? 'large' : 'small'} color={colors.ink} />
        ) : (
          <Text style={{ fontSize: size * 0.5 }}>{slow ? '🐢' : '🔊'}</Text>
        )}
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: { backgroundColor: colors.sun, alignItems: 'center', justifyContent: 'center', ...shadow },
});
