import { StyleSheet, View } from 'react-native';
import { Bubble } from './Bubble';
import { Mascot, type Mood } from './Mascot';

interface Props {
  en?: string;
  he?: string;
  mood?: Mood;
  pulse?: number;
  size?: number;
}

/** Pip + speech bubble row used at the top of games and screens. */
export function PipSays({ en, he, mood = 'idle', pulse, size = 84 }: Props) {
  return (
    <View style={styles.row}>
      <Mascot mood={mood} pulse={pulse} size={size} />
      <Bubble en={en} he={he} style={styles.bubble} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12 },
  bubble: { flex: 1 },
});
