import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring } from 'react-native-reanimated';
import { useEffect } from 'react';
import { colors, fonts, radius, shadow } from '../theme';

function Chip({ icon, value, color }: { icon: string; value: number; color: string }) {
  const scale = useSharedValue(1);
  useEffect(() => {
    scale.value = withSequence(withSpring(1.25, { damping: 6 }), withSpring(1));
  }, [value, scale]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <Animated.View style={[styles.chip, style]}>
      <Text style={styles.icon}>{icon}</Text>
      <Text style={[styles.value, { color }]}>{value}</Text>
    </Animated.View>
  );
}

export function StatChips({ coins, streak, stars }: { coins: number; streak: number; stars?: number }) {
  return (
    <View style={styles.row}>
      <Chip icon="🔥" value={streak} color={colors.orange} />
      {stars !== undefined && <Chip icon="⭐" value={stars} color="#F9A825" />}
      <Chip icon="🪙" value={coins} color="#F9A825" />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.white,
    borderRadius: radius.round,
    paddingHorizontal: 12,
    paddingVertical: 4,
    ...shadow,
  },
  icon: { fontSize: 18 },
  value: { fontFamily: fonts.bold, fontSize: 18 },
});
