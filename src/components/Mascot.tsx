import { useEffect } from 'react';
import { Text, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg';
import { getShopItem } from '../content/shop';
import { useStore } from '../store/useStore';

export type Mood = 'idle' | 'happy' | 'oops' | 'talk' | 'cheer';

interface Props {
  mood?: Mood;
  size?: number;
  style?: ViewStyle;
  /** Changing this key replays the mood animation (e.g. after each answer). */
  pulse?: number;
  /** Hide the shop accessory (e.g. in previews). */
  bare?: boolean;
}

/** Pip the parrot – the app's friendly guide. */
export function Mascot({ mood = 'idle', size = 110, style, pulse = 0, bare }: Props) {
  const hatId = useStore((st) => st.profiles.find((p) => p.id === st.activeId)?.hat);
  const item = bare ? undefined : getShopItem(hatId);
  const y = useSharedValue(0);
  const rot = useSharedValue(0);
  const scale = useSharedValue(1);
  const wing = useSharedValue(0);

  useEffect(() => {
    // Gentle idle bobbing, always on.
    y.value = withRepeat(withTiming(-6, { duration: 900, easing: Easing.inOut(Easing.quad) }), -1, true);
  }, [y]);

  useEffect(() => {
    if (mood === 'happy' || mood === 'cheer') {
      scale.value = withSequence(withSpring(1.2, { damping: 6 }), withSpring(1));
      rot.value = withSequence(withTiming(-12, { duration: 120 }), withTiming(12, { duration: 160 }), withSpring(0));
      wing.value = withRepeat(withTiming(1, { duration: 120 }), mood === 'cheer' ? 10 : 4, true);
    } else if (mood === 'oops') {
      rot.value = withSequence(withTiming(-8, { duration: 150 }), withTiming(8, { duration: 150 }), withSpring(0));
      scale.value = withSequence(withTiming(0.92, { duration: 150 }), withSpring(1));
      wing.value = withTiming(0);
    } else if (mood === 'talk') {
      scale.value = withSequence(withTiming(1.06, { duration: 150 }), withSpring(1));
      wing.value = withRepeat(withTiming(0.5, { duration: 200 }), 4, true);
    } else {
      wing.value = withTiming(0);
    }
  }, [mood, pulse, rot, scale, wing]);

  const body = useAnimatedStyle(() => ({
    transform: [{ translateY: y.value }, { rotate: `${rot.value}deg` }, { scale: scale.value }],
  }));
  const wingStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${-wing.value * 35}deg` }],
  }));

  const happy = mood === 'happy' || mood === 'cheer';
  const s = size / 120;

  return (
    <Animated.View style={[{ width: size, height: size }, style, body]}>
      <Svg width={size} height={size} viewBox="0 0 120 120">
        {/* tail */}
        <Path d="M50 92 L38 118 L52 112 L58 118 L62 96 Z" fill="#1E88E5" />
        {/* crest */}
        <Path d="M55 18 Q50 2 62 8 Q64 0 72 10 Q80 6 74 22 Z" fill="#E53935" />
        {/* body */}
        <Ellipse cx="62" cy="62" rx="34" ry="40" fill="#43C463" />
        <Ellipse cx="64" cy="76" rx="20" ry="22" fill="#FFE066" />
        {/* cheeks */}
        <Circle cx="44" cy="54" r="6" fill="#FF8A80" opacity={0.7} />
        <Circle cx="84" cy="54" r="6" fill="#FF8A80" opacity={0.7} />
        {/* eyes */}
        <G>
          <Ellipse cx="50" cy="42" rx="10" ry="11" fill="#fff" />
          <Ellipse cx="76" cy="42" rx="10" ry="11" fill="#fff" />
          {happy ? (
            <>
              <Path d="M43 44 Q50 36 57 44" stroke="#263238" strokeWidth={3.5} fill="none" strokeLinecap="round" />
              <Path d="M69 44 Q76 36 83 44" stroke="#263238" strokeWidth={3.5} fill="none" strokeLinecap="round" />
            </>
          ) : (
            <>
              <Circle cx={mood === 'oops' ? 49 : 52} cy="43" r="5" fill="#263238" />
              <Circle cx={mood === 'oops' ? 75 : 78} cy="43" r="5" fill="#263238" />
              <Circle cx={mood === 'oops' ? 50.5 : 53.5} cy="41" r="1.6" fill="#fff" />
              <Circle cx={mood === 'oops' ? 76.5 : 79.5} cy="41" r="1.6" fill="#fff" />
            </>
          )}
        </G>
        {/* beak */}
        <Path d="M56 52 Q63 48 70 52 Q66 66 63 66 Q60 66 56 52 Z" fill="#FF9800" />
        {(happy || mood === 'talk') && <Path d="M58 56 Q63 62 68 56" stroke="#E65100" strokeWidth={2} fill="none" />}
        {/* feet */}
        <Path d="M52 100 l-4 8 M52 100 l0 9 M52 100 l4 8" stroke="#FF9800" strokeWidth={3} strokeLinecap="round" />
        <Path d="M72 100 l-4 8 M72 100 l0 9 M72 100 l4 8" stroke="#FF9800" strokeWidth={3} strokeLinecap="round" />
      </Svg>
      {/* waving wing, animated separately */}
      <Animated.View
        style={[
          { position: 'absolute', left: 14 * s, top: 52 * s, width: 30 * s, height: 40 * s, transformOrigin: 'top right' },
          wingStyle,
        ]}
      >
        <Svg width={30 * s} height={40 * s} viewBox="0 0 30 40">
          <Path d="M28 2 Q2 6 4 34 Q14 30 28 18 Z" fill="#2E9E4C" />
          <Path d="M24 8 Q8 12 8 28" stroke="#1E88E5" strokeWidth={4} fill="none" strokeLinecap="round" />
        </Svg>
      </Animated.View>
      {item && (
        <Text
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            textAlign: 'center',
            top: item.slot === 'hat' ? -16 * s : 14 * s,
            fontSize: (item.slot === 'hat' ? 44 : 46) * s,
            transform: [{ translateX: 3 * s }, { rotate: item.slot === 'hat' ? '-8deg' : '0deg' }],
          }}
        >
          {item.emoji}
        </Text>
      )}
    </Animated.View>
  );
}
