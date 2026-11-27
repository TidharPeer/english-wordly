import { Redirect, router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { play } from '@/audio/sfx';
import { speak } from '@/audio/speak';
import { PipSays } from '@/components/PipSays';
import { SkyBackground } from '@/components/SkyBackground';
import { islands } from '@/content';
import { useActiveProfile } from '@/store/useStore';
import { colors, fonts, radius, shadow } from '@/theme';

/** Sticker album: one page per unit; collected stickers can be tapped to hear the word. */
export default function Album() {
  const profile = useActiveProfile();
  if (!profile) return <Redirect href="/" />;

  const owned = new Set(profile.stickers);
  const total = islands.reduce((n, i) => n + i.units.reduce((m, u) => m + u.words.length, 0), 0);

  return (
    <View style={{ flex: 1 }}>
      <SkyBackground top="#FFCC80" bottom="#FFF8E1" />
      <SafeAreaView style={{ flex: 1 }}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} hitSlop={12}>
            <Text style={styles.close}>✕</Text>
          </Pressable>
          <Text style={styles.title}>📒 האלבום שלי</Text>
          <Text style={styles.count}>
            {owned.size}/{total}
          </Text>
        </View>
        <PipSays en="Collect them all!" he="כל שיעור = מדבקה חדשה! אפשר גם לקנות ביצת הפתעה 🥚" size={70} />
        <ScrollView contentContainerStyle={styles.scroll}>
          {islands.flatMap((island) =>
            island.units.map((unit, ui) => {
              const got = unit.words.filter((w) => owned.has(w.id)).length;
              return (
                <Animated.View key={unit.id} entering={FadeInDown.delay(Math.min(ui, 6) * 60)} style={styles.page}>
                  <View style={styles.pageHeader}>
                    <Text style={styles.pageTitle}>
                      {unit.emoji} {unit.title}
                    </Text>
                    <Text style={[styles.pageCount, got === unit.words.length && { color: colors.correct }]}>
                      {got === unit.words.length ? '🏅 ' : ''}
                      {got}/{unit.words.length}
                    </Text>
                  </View>
                  <View style={styles.grid}>
                    {unit.words.map((w) =>
                      owned.has(w.id) ? (
                        <Animated.View key={w.id} entering={ZoomIn}>
                          <Pressable
                            style={[styles.slot, styles.slotOwned]}
                            onPress={() => {
                              play('pop');
                              speak(w.en);
                            }}
                          >
                            <Text style={styles.sticker}>{w.emoji}</Text>
                            <Text style={styles.label} numberOfLines={1}>
                              {w.en}
                            </Text>
                          </Pressable>
                        </Animated.View>
                      ) : (
                        <View key={w.id} style={styles.slot}>
                          <Text style={styles.unknown}>?</Text>
                        </View>
                      ),
                    )}
                  </View>
                </Animated.View>
              );
            }),
          )}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 8 },
  close: { fontFamily: fonts.bold, fontSize: 28, color: colors.ink },
  title: { fontFamily: fonts.bold, fontSize: 28, color: colors.ink },
  count: { fontFamily: fonts.bold, fontSize: 20, color: colors.inkSoft },
  scroll: { padding: 12, gap: 14, paddingBottom: 40 },
  page: { backgroundColor: colors.white, borderRadius: radius.l, padding: 12, ...shadow },
  pageHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  pageTitle: { fontFamily: fonts.bold, fontSize: 22, color: colors.ink },
  pageCount: { fontFamily: fonts.bold, fontSize: 18, color: colors.inkSoft },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' },
  slot: { width: 70, height: 78, borderRadius: radius.s, backgroundColor: '#ECEFF1', alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#CFD8DC', borderStyle: 'dashed' },
  slotOwned: { backgroundColor: '#FFFDE7', borderColor: colors.sun, borderStyle: 'solid' },
  sticker: { fontSize: 38 },
  label: { fontFamily: fonts.medium, fontSize: 12, color: colors.ink, maxWidth: 64 },
  unknown: { fontFamily: fonts.bold, fontSize: 28, color: '#B0BEC5' },
});
