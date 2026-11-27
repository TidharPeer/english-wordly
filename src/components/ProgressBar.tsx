import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, withSpring } from 'react-native-reanimated';
import { colors, radius } from '../theme';

export function ProgressBar({ value, color = colors.grass }: { value: number; color?: string }) {
  const [trackWidth, setTrackWidth] = useState(0);
  const target = trackWidth * Math.max(0.04, Math.min(1, value));
  const fill = useAnimatedStyle(() => ({ width: withSpring(target, { damping: 15 }) }), [target]);
  return (
    <View style={styles.track} onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}>
      <Animated.View style={[styles.fill, { backgroundColor: color }, fill]}>
        <View style={styles.shine} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  track: { height: 20, flex: 1, backgroundColor: 'rgba(255,255,255,0.7)', borderRadius: radius.round, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: radius.round },
  shine: { position: 'absolute', top: 4, left: 8, right: 8, height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.45)' },
});
