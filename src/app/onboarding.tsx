import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, { FadeInRight, ZoomIn } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { play } from '@/audio/sfx';
import { speak } from '@/audio/speak';
import { BigButton } from '@/components/BigButton';
import { PipSays } from '@/components/PipSays';
import { SkyBackground } from '@/components/SkyBackground';
import { gendered, type Gender } from '@/content/gender';
import type { Grade } from '@/content/schema';
import { useStore } from '@/store/useStore';
import { colors, fonts, radius, shadow } from '@/theme';

const AVATARS = ['🦊', '🐼', '🐯', '🦄', '🐸', '🐵', '🐨', '🐰', '🦁', '🐙', '🐲', '🦖'];
const GRADES: { grade: Grade; he: string }[] = [
  { grade: 3, he: 'כיתה ג׳' },
  { grade: 4, he: 'כיתה ד׳' },
  { grade: 5, he: 'כיתה ה׳' },
  { grade: 6, he: 'כיתה ו׳' },
];

export default function Onboarding() {
  const addProfile = useStore((s) => s.addProfile);
  const hasProfiles = useStore((s) => s.profiles.length > 0);
  const [stage, setStage] = useState<0 | 1 | 2 | 3>(0);
  const [gender, setGender] = useState<Gender | null>(null);
  const [name, setName] = useState('');
  const [avatar, setAvatar] = useState<string | null>(null);
  const [grade, setGrade] = useState<Grade | null>(null);

  const finish = () => {
    if (!avatar || !grade) return;
    addProfile({ name: name.trim(), avatar, grade, gender: gender ?? undefined });
    play('win');
    speak(`Welcome to Wordy Island, ${name.trim()}!`);
    router.replace('/map');
  };

  const lines = [
    { en: "Hi! I'm Pip!", he: 'היי! אני פיפ 🦜 איך קוראים לך?' },
    { en: `Nice to meet you, ${name.trim()}!`, he: 'בן או בת? 🙂' },
    { en: 'Pick your buddy!', he: '{בחר|בחרי} דמות 👇' },
    { en: 'What grade are you in?', he: 'באיזו כיתה {אתה|את}?' },
  ];

  return (
    <View style={{ flex: 1 }}>
      <SkyBackground />
      <SafeAreaView style={{ flex: 1 }}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          {hasProfiles && (
            <Pressable onPress={() => router.back()} style={styles.close} hitSlop={12}>
              <Text style={styles.closeText}>✕</Text>
            </Pressable>
          )}
          <View style={{ marginTop: 24 }}>
            <PipSays en={lines[stage].en} he={gendered(lines[stage].he, gender)} mood={stage === 0 ? 'happy' : 'talk'} pulse={stage} size={110} />
          </View>

          <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
            {stage === 0 && (
              <Animated.View entering={FadeInRight} style={styles.section}>
                <TextInput
                  value={name}
                  onChangeText={setName}
                  placeholder="השם שלי"
                  placeholderTextColor={colors.locked}
                  style={styles.input}
                  maxLength={14}
                  autoFocus
                  textAlign="center"
                />
                <BigButton title="המשך ➜" disabled={!name.trim()} onPress={() => setStage(1)} />
              </Animated.View>
            )}

            {stage === 1 && (
              <Animated.View entering={FadeInRight} style={styles.genderRow}>
                {([
                  ['boy', '👦', 'בן'],
                  ['girl', '👧', 'בת'],
                ] as const).map(([g, emoji, label]) => (
                  <Pressable
                    key={g}
                    style={styles.genderBtn}
                    onPress={() => {
                      play('pop');
                      setGender(g);
                      setStage(2);
                    }}
                  >
                    <Text style={{ fontSize: 64 }}>{emoji}</Text>
                    <Text style={styles.gradeText}>{label}</Text>
                  </Pressable>
                ))}
              </Animated.View>
            )}

            {stage === 2 && (
              <Animated.View entering={FadeInRight} style={styles.section}>
                <View style={styles.avatarGrid}>
                  {AVATARS.map((a, i) => (
                    <Animated.View key={a} entering={ZoomIn.delay(i * 40)}>
                      <Pressable
                        onPress={() => {
                          play('pop');
                          setAvatar(a);
                        }}
                        style={[styles.avatar, avatar === a && styles.selected]}
                      >
                        <Text style={{ fontSize: 46 }}>{a}</Text>
                      </Pressable>
                    </Animated.View>
                  ))}
                </View>
                <BigButton title="המשך ➜" disabled={!avatar} onPress={() => setStage(3)} />
              </Animated.View>
            )}

            {stage === 3 && (
              <Animated.View entering={FadeInRight} style={styles.section}>
                <View style={styles.gradeGrid}>
                  {GRADES.map((g) => (
                    <Pressable
                      key={g.grade}
                      onPress={() => {
                        play('pop');
                        setGrade(g.grade);
                      }}
                      style={[styles.grade, grade === g.grade && styles.selected]}
                    >
                      <Text style={styles.gradeText}>{g.he}</Text>
                    </Pressable>
                  ))}
                </View>
                <BigButton title="יוצאים לדרך! 🚀" color={colors.grassDark} disabled={!grade} onPress={finish} />
              </Animated.View>
            )}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  close: { position: 'absolute', top: 8, left: 16, zIndex: 2 },
  closeText: { fontSize: 28, color: colors.ink, fontFamily: fonts.bold },
  body: { padding: 24, flexGrow: 1 },
  section: { gap: 24 },
  input: {
    backgroundColor: colors.white,
    borderRadius: radius.l,
    fontFamily: fonts.bold,
    fontSize: 32,
    paddingVertical: 14,
    color: colors.ink,
    ...shadow,
  },
  avatarGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 12 },
  avatar: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: 'transparent',
    ...shadow,
  },
  selected: { borderColor: colors.orange, backgroundColor: '#FFF3E0', transform: [{ scale: 1.08 }] },
  gradeGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 14 },
  grade: {
    width: '45%',
    paddingVertical: 22,
    borderRadius: radius.l,
    backgroundColor: colors.white,
    alignItems: 'center',
    borderWidth: 4,
    borderColor: 'transparent',
    ...shadow,
  },
  gradeText: { fontFamily: fonts.bold, fontSize: 26, color: colors.ink },
  genderRow: { flexDirection: 'row', justifyContent: 'center', gap: 20 },
  genderBtn: { width: 140, paddingVertical: 20, borderRadius: radius.l, backgroundColor: colors.white, alignItems: 'center', ...shadow },
});
