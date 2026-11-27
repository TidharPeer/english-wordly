import { Redirect, router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { play } from '@/audio/sfx';
import { speak } from '@/audio/speak';
import { Bubble } from '@/components/Bubble';
import { Mascot } from '@/components/Mascot';
import { SkyBackground } from '@/components/SkyBackground';
import { useStore } from '@/store/useStore';
import { colors, fonts, radius, shadow } from '@/theme';

/** "Who's playing?" – pick a kid profile. */
export default function ProfilePicker() {
  const profiles = useStore((s) => s.profiles);
  const setActive = useStore((s) => s.setActive);

  if (profiles.length === 0) return <Redirect href="/onboarding" />;

  return (
    <View style={{ flex: 1 }}>
      <SkyBackground />
      <SafeAreaView style={{ flex: 1 }}>
        <Text style={styles.title}>Wordy Island</Text>
        <View style={styles.pipRow}>
          <Mascot mood="happy" size={120} />
          <Bubble en="Who is playing?" he="מי משחק היום?" />
        </View>
        <ScrollView contentContainerStyle={styles.grid}>
          {profiles.map((p, i) => (
            <Animated.View key={p.id} entering={ZoomIn.delay(i * 100).springify()}>
              <Pressable
                style={styles.card}
                onPress={() => {
                  play('pop');
                  speak(`Hi ${p.name}!`);
                  setActive(p.id);
                  router.push('/map');
                }}
              >
                <Text style={styles.avatar}>{p.avatar}</Text>
                <Text style={styles.name}>{p.name}</Text>
                <Text style={styles.meta}>
                  🪙 {p.coins} · 📒 {p.stickers.length}
                </Text>
              </Pressable>
            </Animated.View>
          ))}
          <Animated.View entering={ZoomIn.delay(profiles.length * 100).springify()}>
            <Pressable style={[styles.card, styles.add]} onPress={() => router.push('/onboarding')}>
              <Text style={styles.avatar}>➕</Text>
              <Text style={styles.name}>שחקן חדש</Text>
            </Pressable>
          </Animated.View>
        </ScrollView>
        <Pressable style={styles.parent} onPress={() => router.push('/parent')} hitSlop={10}>
          <Text style={styles.parentText}>👨‍👩‍👧 הורים</Text>
        </Pressable>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  title: {
    fontFamily: fonts.bold,
    fontSize: 44,
    color: colors.white,
    textAlign: 'center',
    marginTop: 12,
    textShadowColor: 'rgba(0,0,0,0.25)',
    textShadowOffset: { width: 0, height: 3 },
    textShadowRadius: 4,
  },
  pipRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, marginVertical: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 16, padding: 16 },
  card: {
    width: 150,
    height: 170,
    backgroundColor: colors.white,
    borderRadius: radius.l,
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: 6,
    borderBottomColor: '#CFD8DC',
    ...shadow,
  },
  add: { backgroundColor: 'rgba(255,255,255,0.6)' },
  avatar: { fontSize: 64 },
  name: { fontFamily: fonts.bold, fontSize: 24, color: colors.ink, marginTop: 4 },
  meta: { fontFamily: fonts.medium, fontSize: 16, color: colors.inkSoft },
  parent: { alignSelf: 'center', marginBottom: 16, paddingHorizontal: 16, paddingVertical: 6, borderRadius: radius.round, backgroundColor: 'rgba(255,255,255,0.6)' },
  parentText: { fontFamily: fonts.medium, fontSize: 16, color: colors.inkSoft },
});
