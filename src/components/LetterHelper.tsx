import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';
import { play } from '../audio/sfx';
import { speak } from '../audio/speak';
import { alphabet, type LetterSound } from '../content/alphabet';
import { colors, fonts, radius, shadow } from '../theme';

/**
 * Always-available "ABC" button: opens the alphabet; tapping a letter says it with an example word
 * ("B… ball") and shows the matching Hebrew sound.
 */
export function LetterHelper() {
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<LetterSound | null>(null);

  const say = (l: LetterSound) => {
    setPicked(l);
    play('tap');
    speak(`${l.letter.toUpperCase()}. ${l.word}`, { rate: 0.7 });
  };

  return (
    <>
      <Pressable
        hitSlop={8}
        accessibilityLabel="Letter sounds"
        onPress={() => {
          play('pop');
          setOpen(true);
        }}
        style={styles.button}
      >
        <Text style={styles.buttonText}>ABC</Text>
      </Pressable>

      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <View style={styles.backdrop}>
          <View style={styles.sheet}>
            <View style={styles.sheetHeader}>
              <Pressable onPress={() => setOpen(false)} hitSlop={12}>
                <Text style={styles.close}>✕</Text>
              </Pressable>
              <Text style={styles.title}>🔤 הצלילים של האותיות</Text>
            </View>

            <View style={styles.card}>
              {picked ? (
                <Animated.View key={picked.letter} entering={ZoomIn.springify().damping(12)} style={styles.cardInner}>
                  <Text style={styles.bigLetter}>
                    {picked.letter.toUpperCase()}
                    {picked.letter}
                  </Text>
                  <Text style={styles.example}>
                    {picked.emoji} {picked.word}
                  </Text>
                  <Text style={styles.he}>{picked.he}</Text>
                </Animated.View>
              ) : (
                <Animated.Text entering={FadeIn} style={styles.he}>
                  לחצו על אות כדי לשמוע איך היא נשמעת 👂
                </Animated.Text>
              )}
            </View>

            <ScrollView contentContainerStyle={styles.grid}>
              {alphabet.map((l) => (
                <Pressable key={l.letter} onPress={() => say(l)}>
                  <View style={[styles.tile, picked?.letter === l.letter && styles.tileOn]}>
                    <Text style={styles.tileLetter}>
                      {l.letter.toUpperCase()}
                      {l.letter}
                    </Text>
                    <Text style={styles.tileEmoji}>{l.emoji}</Text>
                  </View>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  button: { backgroundColor: colors.white, borderRadius: radius.round, paddingHorizontal: 10, paddingVertical: 4, borderWidth: 3, borderColor: colors.sky, ...shadow },
  buttonText: { fontFamily: fonts.bold, fontSize: 16, color: colors.skyDeep },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', justifyContent: 'flex-end' },
  sheet: { height: '82%', backgroundColor: '#FFF8E1', borderTopLeftRadius: 30, borderTopRightRadius: 30, paddingTop: 12 },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18 },
  close: { fontFamily: fonts.bold, fontSize: 26, color: colors.inkSoft },
  title: { fontFamily: fonts.bold, fontSize: 22, color: colors.ink },
  card: { margin: 14, minHeight: 150, backgroundColor: colors.white, borderRadius: radius.l, alignItems: 'center', justifyContent: 'center', padding: 12, ...shadow },
  cardInner: { alignItems: 'center', gap: 2 },
  bigLetter: { fontFamily: fonts.bold, fontSize: 56, color: colors.skyDeep, lineHeight: 64 },
  example: { fontFamily: fonts.bold, fontSize: 28, color: colors.ink },
  he: { fontFamily: fonts.medium, fontSize: 20, color: colors.inkSoft, textAlign: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, paddingHorizontal: 10, paddingBottom: 30 },
  tile: { width: 64, height: 72, borderRadius: radius.m, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 4, borderBottomColor: '#CFD8DC', ...shadow },
  tileOn: { backgroundColor: '#FFF59D', borderBottomColor: colors.sun },
  tileLetter: { fontFamily: fonts.bold, fontSize: 24, color: colors.ink },
  tileEmoji: { fontSize: 20 },
});
