import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { play } from '@/audio/sfx';
import { speak } from '@/audio/speak';
import { BigButton } from '@/components/BigButton';
import { LetterHelper } from '@/components/LetterHelper';
import { PipSays } from '@/components/PipSays';
import { SkyBackground } from '@/components/SkyBackground';
import { getUnit } from '@/content';
import type { Word } from '@/content/schema';
import { colors, fonts, radius, shadow } from '@/theme';

function WordCard({ word, index, heard, onPress }: { word: Word; index: number; heard: boolean; onPress: () => void }) {
  return (
    <Animated.View entering={ZoomIn.delay(index * 60).springify()}>
      <Pressable onPress={onPress} style={[styles.card, heard && styles.cardHeard]}>
        <Text style={styles.emoji}>{word.emoji}</Text>
        <Text style={styles.en}>{word.en}</Text>
        <Text style={styles.he}>{word.he}</Text>
        {heard && <Text style={styles.check}>✅</Text>}
      </Pressable>
    </Animated.View>
  );
}

/** Meet the words of a unit before playing. */
export default function UnitScreen() {
  const { unitId } = useLocalSearchParams<{ unitId: string }>();
  const unit = getUnit(unitId);
  const [heard, setHeard] = useState<Set<string>>(new Set());

  if (!unit) return <Redirect href="/map" />;

  return (
    <View style={{ flex: 1 }}>
      <SkyBackground top={unit.color} bottom="#FFF8E1" />
      <SafeAreaView style={{ flex: 1 }}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} hitSlop={12}>
            <Text style={styles.back}>✕</Text>
          </Pressable>
          <Text style={styles.title}>
            {unit.emoji} {unit.title}
          </Text>
          <LetterHelper />
        </View>
        <PipSays en="Tap a card to hear it!" he={unit.tipHe ?? 'הקישו על כרטיס כדי לשמוע 👂'} mood="talk" />
        <ScrollView contentContainerStyle={styles.grid}>
          {unit.words.map((w, i) => (
            <WordCard
              key={w.id}
              word={w}
              index={i}
              heard={heard.has(w.id)}
              onPress={() => {
                play('tap');
                speak(w.en);
                setHeard((h) => new Set(h).add(w.id));
              }}
            />
          ))}
        </ScrollView>
        <View style={styles.footer}>
          <BigButton
            title="Let's play! 🎮"
            color={colors.grassDark}
            onPress={() => router.push({ pathname: '/lesson/[unitId]', params: { unitId: unit.id } })}
          />
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 8 },
  back: { fontFamily: fonts.bold, fontSize: 28, color: colors.ink },
  title: { fontFamily: fonts.bold, fontSize: 30, color: colors.ink },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 12, padding: 12, paddingBottom: 24 },
  card: {
    width: 150,
    paddingVertical: 12,
    backgroundColor: colors.white,
    borderRadius: radius.l,
    alignItems: 'center',
    borderBottomWidth: 6,
    borderBottomColor: '#CFD8DC',
    ...shadow,
  },
  cardHeard: { borderBottomColor: colors.grass },
  emoji: { fontSize: 54 },
  en: { fontFamily: fonts.bold, fontSize: 26, color: colors.ink },
  he: { fontFamily: fonts.regular, fontSize: 18, color: colors.inkSoft },
  check: { position: 'absolute', top: 6, right: 8, fontSize: 18 },
  footer: { padding: 16 },
});
