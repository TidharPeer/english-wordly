import { useEffect } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Defs, Ellipse, LinearGradient, Rect, Stop } from 'react-native-svg';

function Cloud({ top, duration, scale, startX }: { top: number; duration: number; scale: number; startX: number }) {
  const { width } = useWindowDimensions();
  const x = useSharedValue(startX);
  useEffect(() => {
    x.value = withRepeat(withTiming(width + 40, { duration, easing: Easing.linear }), -1, false);
  }, [duration, width, x]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: x.value - 140 }, { scale }] }));
  return (
    <Animated.View style={[{ position: 'absolute', top }, style]}>
      <Svg width={140} height={60} viewBox="0 0 140 60">
        <Ellipse cx="45" cy="38" rx="35" ry="20" fill="#fff" opacity={0.9} />
        <Ellipse cx="80" cy="28" rx="35" ry="24" fill="#fff" opacity={0.9} />
        <Ellipse cx="105" cy="40" rx="28" ry="17" fill="#fff" opacity={0.9} />
      </Svg>
    </Animated.View>
  );
}

/** Soft sky gradient with drifting clouds. */
export function SkyBackground({ top = '#7FD3FF', bottom = '#E1F5FE' }: { top?: string; bottom?: string }) {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={top} />
            <Stop offset="1" stopColor={bottom} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#sky)" />
      </Svg>
      <Cloud top={70} duration={38000} scale={1} startX={-20} />
      <Cloud top={180} duration={52000} scale={0.7} startX={200} />
      <Cloud top={330} duration={45000} scale={0.85} startX={90} />
    </View>
  );
}
