import { Redirect, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, {
  BounceIn,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { play } from '@/audio/sfx';
import { speak } from '@/audio/speak';
import { BigButton } from '@/components/BigButton';
import { Confetti } from '@/components/Confetti';
import { PipSays } from '@/components/PipSays';
import { ProgressBar } from '@/components/ProgressBar';
import { SkyBackground } from '@/components/SkyBackground';
import { getWord } from '@/content';
import { chestReady, ensureToday, getQuestDef, isDone, type ChestReward } from '@/engine/quests';
import { dayKey } from '@/engine/srs';
import { useActiveProfile, useGendered, useStore } from '@/store/useStore';
import { colors, fonts, radius, shadow } from '@/theme';

function Chest({ ready, opening }: { ready: boolean; opening: boolean }) {
  const r = useSharedValue(0);
  const s = useSharedValue(1);
  useEffect(() => {
    if (opening) r.set(withRepeat(withSequence(withTiming(-12, { duration: 60 }), withTiming(12, { duration: 60 })), 10, true));
    else if (ready) s.set(withRepeat(withSequence(withTiming(1.12, { duration: 500 }), withTiming(1, { duration: 500 })), -1));
    else s.set(withTiming(1));
  }, [ready, opening, r, s]);
  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${r.value}deg` }, { scale: s.value }] }));
  return <Animated.Text style={[styles.chest, !ready && { opacity: 0.45 }, style]}>{ready ? '🎁' : '🔒'}</Animated.Text>;
}

/** Three daily quests + a surprise chest when all are claimed. */
export default function Quests() {
  const profile = useActiveProfile();
  const claimQuest = useStore((s) => s.claimQuest);
  const openChest = useStore((s) => s.openChest);
  const g = useGendered();
  const [opening, setOpening] = useState(false);
  const [prize, setPrize] = useState<(ChestReward & { sticker?: string }) | null>(null);

  if (!profile) return <Redirect href="/" />;
  const dq = ensureToday(profile.daily, dayKey(), profile.id);
  const ready = chestReady(dq);
  const allDone = dq.quests.every((q) => q.claimed);

  const open = () => {
    setOpening(true);
    play('whoosh');
    setTimeout(() => {
      const reward = openChest();
      setOpening(false);
      if (!reward) return;
      setPrize(reward);
      play('win');
      speak(reward.kind === 'jackpot' ? 'Jackpot!' : 'Surprise!');
    }, 1300);
  };

  const prizeSticker = prize?.sticker ? getWord(prize.sticker) : undefined;

  return (
    <View style={{ flex: 1 }}>
      <SkyBackground top="#B39DDB" bottom="#FFF8E1" />
      <SafeAreaView style={{ flex: 1 }}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} hitSlop={12}>
            <Text style={styles.close}>✕</Text>
          </Pressable>
          <Text style={styles.title}>📜 משימות היום</Text>
          <View style={styles.coins}>
            <Text style={styles.coinsText}>🪙 {profile.coins}</Text>
          </View>
        </View>
        <PipSays
          en={dq.chestClaimed ? 'See you tomorrow!' : 'Daily quests!'}
          he={dq.chestClaimed ? 'כל הכבוד! משימות חדשות מחכות מחר 🌅' : 'השלימו 3 משימות ופתחו את תיבת ההפתעה 🎁'}
          mood={dq.chestClaimed ? 'cheer' : 'talk'}
          size={80}
        />
        <ScrollView contentContainerStyle={styles.scroll}>
          {dq.quests.map((q, i) => {
            const def = getQuestDef(q.kind);
            const done = isDone(q);
            return (
              <Animated.View key={q.kind} entering={FadeInDown.delay(i * 120)} style={[styles.quest, q.claimed && styles.questClaimed]}>
                <Text style={styles.questEmoji}>{def.emoji}</Text>
                <View style={{ flex: 1, gap: 6 }}>
                  <Text style={styles.questText}>{g(def.he)}</Text>
                  <View style={styles.progressRow}>
                    <Text style={styles.progressText}>
                      {q.progress}/{q.target}
                    </Text>
                    <ProgressBar value={q.progress / q.target} color={done ? colors.grass : colors.sky} />
                  </View>
                </View>
                {q.claimed ? (
                  <Text style={styles.check}>✅</Text>
                ) : done ? (
                  <BigButton
                    size="m"
                    title={`🪙 ${def.reward}`}
                    color={colors.orange}
                    onPress={() => {
                      if (claimQuest(i) > 0) play('coin');
                    }}
                  />
                ) : (
                  <Text style={styles.rewardHint}>🪙 {def.reward}</Text>
                )}
              </Animated.View>
            );
          })}

          <View style={styles.chestCard}>
            <Chest ready={ready} opening={opening} />
            {dq.chestClaimed ? (
              <Text style={styles.chestText}>התיבה נפתחה היום ✓</Text>
            ) : ready ? (
              <BigButton title="פתחו את התיבה!" color={colors.purple} onPress={open} disabled={opening} />
            ) : (
              <Text style={styles.chestText}>{allDone ? '' : 'אספו את כל הפרסים כדי לפתוח 🔑'}</Text>
            )}
          </View>
        </ScrollView>
      </SafeAreaView>

      {prize && (
        <Pressable style={styles.overlay} onPress={() => setPrize(null)}>
          <Confetti count={80} />
          <Animated.View entering={BounceIn} style={styles.prize}>
            {prize.kind === 'sticker' && prizeSticker ? (
              <>
                <Text style={styles.prizeEmoji}>{prizeSticker.emoji}</Text>
                <Text style={styles.prizeTitle}>{prizeSticker.en}</Text>
                <Text style={styles.prizeSub}>מדבקה חדשה לאלבום!</Text>
              </>
            ) : prize.kind !== 'sticker' ? (
              <>
                <Text style={styles.prizeEmoji}>{prize.kind === 'jackpot' ? '💰' : '🪙'}</Text>
                <Text style={styles.prizeTitle}>
                  {prize.kind === 'jackpot' ? 'JACKPOT! ' : ''}+{prize.amount}
                </Text>
                <Text style={styles.prizeSub}>{prize.kind === 'jackpot' ? 'זכייה ענקית!!! 🤩' : 'מטבעות!'}</Text>
              </>
            ) : null}
            <Text style={styles.tap}>לחצו להמשך</Text>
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
  scroll: { padding: 16, gap: 14, paddingBottom: 40 },
  quest: { flexDirection: 'row-reverse', alignItems: 'center', gap: 12, backgroundColor: colors.white, borderRadius: radius.l, padding: 14, ...shadow },
  questClaimed: { backgroundColor: '#E8F5E9' },
  questEmoji: { fontSize: 40 },
  questText: { fontFamily: fonts.bold, fontSize: 19, color: colors.ink, textAlign: 'right' },
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  progressText: { fontFamily: fonts.bold, fontSize: 15, color: colors.inkSoft, minWidth: 36 },
  check: { fontSize: 32 },
  rewardHint: { fontFamily: fonts.bold, fontSize: 16, color: colors.inkSoft },
  chestCard: { alignItems: 'center', gap: 12, marginTop: 10, padding: 20, backgroundColor: 'rgba(255,255,255,0.75)', borderRadius: radius.l },
  chest: { fontSize: 100 },
  chestText: { fontFamily: fonts.medium, fontSize: 18, color: colors.inkSoft, textAlign: 'center' },
  overlay: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center' },
  prize: { backgroundColor: colors.white, borderRadius: radius.l, padding: 30, alignItems: 'center', minWidth: 250, ...shadow },
  prizeEmoji: { fontSize: 110 },
  prizeTitle: { fontFamily: fonts.bold, fontSize: 38, color: colors.ink },
  prizeSub: { fontFamily: fonts.medium, fontSize: 20, color: colors.inkSoft },
  tap: { fontFamily: fonts.regular, fontSize: 14, color: colors.inkSoft, marginTop: 12 },
});
