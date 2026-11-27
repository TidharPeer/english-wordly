import { Redirect, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, {
  BounceIn,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
  ZoomIn,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { play } from '@/audio/sfx';
import { speak } from '@/audio/speak';
import { BigButton } from '@/components/BigButton';
import { Bubble } from '@/components/Bubble';
import { Confetti } from '@/components/Confetti';
import { Mascot, type Mood } from '@/components/Mascot';
import { SkyBackground } from '@/components/SkyBackground';
import { getWord } from '@/content';
import { EGG_PRICE, shopItems } from '@/content/shop';
import { useActiveProfile, useStore } from '@/store/useStore';
import { colors, fonts, radius, shadow } from '@/theme';

function Egg({ shaking }: { shaking: boolean }) {
  const r = useSharedValue(0);
  useEffect(() => {
    if (shaking) r.set(withRepeat(withSequence(withTiming(-15, { duration: 70 }), withTiming(15, { duration: 70 })), 8, true));
  }, [shaking, r]);
  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${r.value}deg` }] }));
  return <Animated.Text style={[styles.egg, style]}>🥚</Animated.Text>;
}

/** Spend coins: dress up Pip or crack a mystery egg for a random sticker. */
export default function Shop() {
  const profile = useActiveProfile();
  const buyItem = useStore((s) => s.buyItem);
  const equipItem = useStore((s) => s.equipItem);
  const openEgg = useStore((s) => s.openEgg);
  const [mood, setMood] = useState<Mood>('happy');
  const [pulse, setPulse] = useState(0);
  const [line, setLine] = useState({ en: 'Welcome to my shop!', he: 'מה נקנה היום? 🛍️' });
  const [eggState, setEggState] = useState<'idle' | 'shaking' | 'open'>('idle');
  const [prize, setPrize] = useState<string | null>(null);

  if (!profile) return <Redirect href="/" />;

  const react = (m: Mood, en: string, he: string) => {
    setMood(m);
    setLine({ en, he });
    setPulse((p) => p + 1);
  };

  const crackEgg = () => {
    if (profile.coins < EGG_PRICE) {
      play('wrong');
      react('oops', 'Not enough coins', 'צריך עוד מטבעות – שחקו עוד שיעור! 🪙');
      return;
    }
    setEggState('shaking');
    play('whoosh');
    setTimeout(() => {
      const won = openEgg();
      if (!won) {
        setEggState('idle');
        react('happy', 'You have them all!', 'אספתם את כל המדבקות! 🏆');
        return;
      }
      const w = getWord(won);
      setPrize(won);
      setEggState('open');
      play('win');
      speak(w ? `You got a ${w.en}!` : 'Surprise!');
      react('cheer', 'Surprise!', 'מדבקה חדשה לאלבום! 🎉');
    }, 1200);
  };

  const prizeWord = prize ? getWord(prize) : undefined;

  return (
    <View style={{ flex: 1 }}>
      <SkyBackground top="#F8BBD0" bottom="#FFF8E1" />
      <SafeAreaView style={{ flex: 1 }}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} hitSlop={12}>
            <Text style={styles.close}>✕</Text>
          </Pressable>
          <Text style={styles.title}>🛍️ החנות של פיפ</Text>
          <View style={styles.coins}>
            <Text style={styles.coinsText}>🪙 {profile.coins}</Text>
          </View>
        </View>

        <View style={styles.pipRow}>
          <Mascot mood={mood} pulse={pulse} size={120} />
          <Bubble en={line.en} he={line.he} style={{ flex: 1 }} />
        </View>

        <ScrollView contentContainerStyle={styles.scroll}>
          <View style={styles.eggCard}>
            <Egg key={eggState === 'shaking' ? 's' : 'i'} shaking={eggState === 'shaking'} />
            <View style={{ flex: 1, gap: 8 }}>
              <Text style={styles.eggTitle}>ביצת הפתעה</Text>
              <Text style={styles.eggSub}>מדבקה אקראית לאלבום!</Text>
              <BigButton size="m" title={`🪙 ${EGG_PRICE}`} color={colors.purple} onPress={crackEgg} disabled={eggState === 'shaking'} />
            </View>
          </View>

          <Text style={styles.section}>🎩 בגדים לפיפ</Text>
          <View style={styles.grid}>
            {shopItems.map((item, i) => {
              const owned = profile.owned.includes(item.id);
              const worn = profile.hat === item.id;
              return (
                <Animated.View key={item.id} entering={ZoomIn.delay(i * 50)}>
                  <Pressable
                    style={[styles.item, worn && styles.itemWorn]}
                    onPress={() => {
                      if (owned) {
                        play('pop');
                        equipItem(worn ? null : item.id);
                        react('happy', worn ? 'Bye bye!' : 'I love it!', worn ? 'הורדתי 👋' : 'איזה יופי! 😍');
                      } else if (buyItem(item.id)) {
                        play('coin');
                        react('cheer', 'Thank you!', `קניתם ${item.nameHe}! 🎉`);
                      } else {
                        play('wrong');
                        react('oops', 'Not enough coins', `צריך ${item.price - profile.coins} מטבעות נוספים 🪙`);
                      }
                    }}
                  >
                    <Text style={styles.itemEmoji}>{item.emoji}</Text>
                    <Text style={styles.itemName}>{item.nameHe}</Text>
                    <Text style={[styles.itemPrice, owned && { color: colors.correct }]}>
                      {worn ? 'לובש ✓' : owned ? 'שלי' : `🪙 ${item.price}`}
                    </Text>
                  </Pressable>
                </Animated.View>
              );
            })}
          </View>
        </ScrollView>
      </SafeAreaView>

      {eggState === 'open' && prizeWord && (
        <Pressable style={styles.overlay} onPress={() => setEggState('idle')}>
          <Confetti />
          <Animated.View entering={BounceIn} style={styles.prize}>
            <Text style={styles.prizeEmoji}>{prizeWord.emoji}</Text>
            <Text style={styles.prizeWord}>{prizeWord.en}</Text>
            <Text style={styles.prizeHe}>{prizeWord.he}</Text>
            <Text style={styles.prizeTap}>לחצו להמשך</Text>
          </Animated.View>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 8 },
  close: { fontFamily: fonts.bold, fontSize: 28, color: colors.ink },
  title: { fontFamily: fonts.bold, fontSize: 26, color: colors.ink },
  coins: { backgroundColor: colors.white, borderRadius: radius.round, paddingHorizontal: 12, paddingVertical: 4, ...shadow },
  coinsText: { fontFamily: fonts.bold, fontSize: 20, color: '#F9A825' },
  pipRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16 },
  scroll: { padding: 16, gap: 14, paddingBottom: 40 },
  eggCard: { flexDirection: 'row', alignItems: 'center', gap: 16, backgroundColor: colors.white, borderRadius: radius.l, padding: 16, ...shadow },
  egg: { fontSize: 80 },
  eggTitle: { fontFamily: fonts.bold, fontSize: 24, color: colors.ink },
  eggSub: { fontFamily: fonts.regular, fontSize: 16, color: colors.inkSoft },
  section: { fontFamily: fonts.bold, fontSize: 22, color: colors.ink, marginTop: 6 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, justifyContent: 'center' },
  item: { width: 100, paddingVertical: 10, borderRadius: radius.m, backgroundColor: colors.white, alignItems: 'center', borderWidth: 3, borderColor: 'transparent', ...shadow },
  itemWorn: { borderColor: colors.correct, backgroundColor: '#E8F5E9' },
  itemEmoji: { fontSize: 42 },
  itemName: { fontFamily: fonts.medium, fontSize: 14, color: colors.ink },
  itemPrice: { fontFamily: fonts.bold, fontSize: 16, color: '#F9A825' },
  overlay: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center' },
  prize: { backgroundColor: colors.white, borderRadius: radius.l, padding: 30, alignItems: 'center', minWidth: 240, ...shadow },
  prizeEmoji: { fontSize: 110 },
  prizeWord: { fontFamily: fonts.bold, fontSize: 40, color: colors.ink },
  prizeHe: { fontFamily: fonts.medium, fontSize: 22, color: colors.inkSoft },
  prizeTap: { fontFamily: fonts.regular, fontSize: 14, color: colors.inkSoft, marginTop: 12 },
});
