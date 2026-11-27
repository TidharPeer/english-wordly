import { useEffect, useMemo } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { seeded } from '../engine/random';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

const COLORS = ['#FF6B6B', '#FFD54F', '#4FC3F7', '#7ED957', '#BA68C8', '#FF9800', '#F48FB1'];

function Piece({ x, delay, color, w, h, drift, spin, height }: {
  x: number; delay: number; color: string; w: number; h: number; drift: number; spin: number; height: number;
}) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withDelay(delay, withTiming(1, { duration: 2200 + delay, easing: Easing.in(Easing.quad) }));
  }, [delay, t]);
  const style = useAnimatedStyle(() => ({
    opacity: t.value < 0.9 ? 1 : (1 - t.value) * 10,
    transform: [
      { translateX: x + Math.sin(t.value * 8) * drift },
      { translateY: -40 + t.value * (height + 80) },
      { rotate: `${t.value * spin}deg` },
    ],
  }));
  return <Animated.View style={[styles.piece, { width: w, height: h, backgroundColor: color }, style]} />;
}

/** A burst of falling confetti. Re-mount (change `key`) to replay. */
export function Confetti({ count = 60 }: { count?: number }) {
  const { width, height } = useWindowDimensions();
  const pieces = useMemo(() => {
    const rand = seeded(count * 7919 + Math.round(width));
    return Array.from({ length: count }, (_, i) => ({
        id: i,
        x: rand() * width,
        delay: rand() * 600,
        color: COLORS[i % COLORS.length],
        w: 8 + rand() * 8,
        h: 10 + rand() * 10,
        drift: 10 + rand() * 30,
        spin: (rand() > 0.5 ? 1 : -1) * (360 + rand() * 720),
    }));
  }, [count, width]);
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {pieces.map((p) => (
        <Piece key={p.id} {...p} height={height} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  piece: { position: 'absolute', top: 0, left: 0, borderRadius: 3 },
});
