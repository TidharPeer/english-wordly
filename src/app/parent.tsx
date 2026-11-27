import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { islands, getWord } from '@/content';
import type { Grade } from '@/content/schema';
import { displayStreak } from '@/engine/rewards';
import { addDays, dayKey, isMastered } from '@/engine/srs';
import { useStore, type Profile } from '@/store/useStore';
import { colors, fonts, radius, shadow } from '@/theme';

const GRADE_HE: Record<Grade, string> = { 3: 'ג׳', 4: 'ד׳', 5: 'ה׳', 6: 'ו׳' };

function PinPad({ title, onDone }: { title: string; onDone: (pin: string) => void }) {
  const [pin, setPin] = useState('');
  const press = (d: string) => {
    const next = (pin + d).slice(0, 4);
    setPin(next);
    if (next.length === 4) {
      setTimeout(() => {
        onDone(next);
        setPin('');
      }, 150);
    }
  };
  return (
    <View style={styles.pinWrap}>
      <Text style={styles.pinTitle}>{title}</Text>
      <View style={styles.pinDots}>
        {[0, 1, 2, 3].map((i) => (
          <View key={i} style={[styles.pinDot, i < pin.length && styles.pinDotOn]} />
        ))}
      </View>
      <View style={styles.keys}>
        {['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', ''].map((k, i) => (
          <Pressable
            key={i}
            style={[styles.key, !k && { opacity: 0 }]}
            disabled={!k}
            onPress={() => (k === '⌫' ? setPin(pin.slice(0, -1)) : press(k))}
          >
            <Text style={styles.keyText}>{k}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function KidCard({ p }: { p: Profile }) {
  const updateProfile = useStore((s) => s.updateProfile);
  const removeProfile = useStore((s) => s.removeProfile);
  const today = dayKey();
  const practiced = Object.keys(p.words).length;
  const mastered = Object.values(p.words).filter(isMastered).length;
  const weak = Object.entries(p.words)
    .filter(([, w]) => w.wrong > 0)
    .sort(([, a], [, b]) => b.wrong - b.correct - (a.wrong - a.correct))
    .slice(0, 8)
    .map(([id]) => getWord(id))
    .filter((w) => !!w);
  const week = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
  const maxDay = Math.max(1, ...week.map((d) => p.history[d] ?? 0));

  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Text style={{ fontSize: 40 }}>{p.avatar}</Text>
        <View style={{ flex: 1 }}>
          <Text style={styles.kidName}>{p.name}</Text>
          <Text style={styles.kidSub}>כיתה {GRADE_HE[p.grade]}</Text>
        </View>
      </View>

      <View style={styles.stats}>
        <Stat label="שיעורים" value={p.lessonsPlayed} />
        <Stat label="רצף ימים" value={displayStreak(p.streak, today)} />
        <Stat label="מילים תורגלו" value={practiced} />
        <Stat label="מילים נשלטו" value={mastered} />
      </View>

      <Text style={styles.h}>השבוע האחרון</Text>
      <View style={styles.week}>
        {week.map((d) => {
          const n = p.history[d] ?? 0;
          return (
            <View key={d} style={styles.dayCol}>
              <View style={styles.barTrack}>
                <View style={[styles.bar, { height: `${(n / maxDay) * 100}%` }]} />
              </View>
              <Text style={styles.dayNum}>{n}</Text>
              <Text style={styles.dayLabel}>{d.slice(8)}</Text>
            </View>
          );
        })}
      </View>

      <Text style={styles.h}>התקדמות לפי אי</Text>
      {islands
        .filter((i) => i.units.length)
        .map((i) => {
          const done = i.units.filter((u) => p.stars[u.id]).length;
          const stars = i.units.reduce((n, u) => n + (p.stars[u.id] ?? 0), 0);
          return (
            <Text key={i.grade} style={styles.line}>
              {i.emoji} {i.nameHe}: {done}/{i.units.length} יחידות · ⭐ {stars}/{i.units.length * 3}
            </Text>
          );
        })}

      <Text style={styles.h}>מילים שכדאי לתרגל</Text>
      {weak.length === 0 ? (
        <Text style={styles.line}>אין עדיין 👍</Text>
      ) : (
        <View style={styles.weakRow}>
          {weak.map((w) => (
            <View key={w.id} style={styles.weak}>
              <Text style={styles.weakText}>
                {w.emoji} {w.en} · {w.he}
              </Text>
            </View>
          ))}
        </View>
      )}

      <Text style={styles.h}>פנייה בעברית</Text>
      <View style={styles.chips}>
        {(['boy', 'girl'] as const).map((g) => {
          const on = (p.gender ?? 'boy') === g;
          return (
            <Pressable key={g} style={[styles.chip, on && styles.chipOn]} onPress={() => updateProfile(p.id, { gender: g })}>
              <Text style={[styles.chipText, on && { color: colors.white }]}>{g === 'boy' ? '👦 בן' : '👧 בת'}</Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={styles.h}>כיתה</Text>
      <View style={styles.chips}>
        {([3, 4, 5, 6] as Grade[]).map((g) => (
          <Pressable key={g} style={[styles.chip, p.grade === g && styles.chipOn]} onPress={() => updateProfile(p.id, { grade: g })}>
            <Text style={[styles.chipText, p.grade === g && { color: colors.white }]}>{GRADE_HE[g]}</Text>
          </Pressable>
        ))}
      </View>

      <Pressable
        style={styles.delete}
        onPress={() =>
          Alert.alert('מחיקת פרופיל', `למחוק את ${p.name} וכל ההתקדמות?`, [
            { text: 'ביטול', style: 'cancel' },
            { text: 'מחק', style: 'destructive', onPress: () => removeProfile(p.id) },
          ])
        }
      >
        <Text style={styles.deleteText}>🗑️ מחיקת פרופיל</Text>
      </Pressable>
    </View>
  );
}

/** PIN-protected parent area: progress per child and settings. */
export default function ParentScreen() {
  const profiles = useStore((s) => s.profiles);
  const settings = useStore((s) => s.settings);
  const setSettings = useStore((s) => s.setSettings);
  const [unlocked, setUnlocked] = useState(false);
  const [firstPin, setFirstPin] = useState<string | null>(null);
  const [error, setError] = useState('');

  if (!unlocked) {
    const creating = !settings.parentPin;
    return (
      <SafeAreaView style={styles.screen}>
        <Pressable onPress={() => router.back()} hitSlop={12} style={styles.closeBtn}>
          <Text style={styles.close}>✕</Text>
        </Pressable>
        <PinPad
          key={`${creating}-${firstPin}`}
          title={creating ? (firstPin ? 'הקלידו שוב לאישור' : 'בחרו קוד הורים (4 ספרות)') : 'קוד הורים'}
          onDone={(pin) => {
            if (!creating) {
              if (pin === settings.parentPin) setUnlocked(true);
              else setError('קוד שגוי');
              return;
            }
            if (!firstPin) {
              setFirstPin(pin);
              setError('');
            } else if (pin === firstPin) {
              setSettings({ parentPin: pin });
              setUnlocked(true);
            } else {
              setFirstPin(null);
              setError('הקודים לא תואמים, נסו שוב');
            }
          }}
        />
        {!!error && <Text style={styles.error}>{error}</Text>}
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Text style={styles.close}>✕</Text>
        </Pressable>
        <Text style={styles.title}>👨‍👩‍👧 אזור הורים</Text>
        <View style={{ width: 28 }} />
      </View>
      <ScrollView contentContainerStyle={styles.scroll}>
        {profiles.map((p) => (
          <KidCard key={p.id} p={p} />
        ))}

        <View style={styles.card}>
          <Text style={styles.h}>הגדרות</Text>
          <View style={styles.settingRow}>
            <Text style={styles.line}>צלילים</Text>
            <Switch value={settings.soundOn} onValueChange={(v) => setSettings({ soundOn: v })} />
          </View>
          <View style={styles.settingRow}>
            <Text style={styles.line}>מהירות הקראה</Text>
            <View style={styles.chips}>
              {[
                { v: 0.7, l: 'איטי' },
                { v: 0.85, l: 'רגיל' },
                { v: 1, l: 'מהיר' },
              ].map((o) => (
                <Pressable key={o.v} style={[styles.chip, settings.speechRate === o.v && styles.chipOn]} onPress={() => setSettings({ speechRate: o.v })}>
                  <Text style={[styles.chipText, settings.speechRate === o.v && { color: colors.white }]}>{o.l}</Text>
                </Pressable>
              ))}
            </View>
          </View>
          <Pressable
            style={styles.delete}
            onPress={() => {
              setSettings({ parentPin: null });
              setUnlocked(false);
            }}
          >
            <Text style={[styles.deleteText, { color: colors.skyDeep }]}>🔑 החלפת קוד הורים</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F1F5F9' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 8 },
  closeBtn: { position: 'absolute', top: 40, left: 16, zIndex: 2 },
  close: { fontFamily: fonts.bold, fontSize: 28, color: colors.ink },
  title: { fontFamily: fonts.bold, fontSize: 24, color: colors.ink },
  scroll: { padding: 16, gap: 16, paddingBottom: 40 },
  card: { backgroundColor: colors.white, borderRadius: radius.m, padding: 16, gap: 6, ...shadow },
  cardHeader: { flexDirection: 'row-reverse', alignItems: 'center', gap: 12 },
  kidName: { fontFamily: fonts.bold, fontSize: 24, color: colors.ink, textAlign: 'right' },
  kidSub: { fontFamily: fonts.regular, fontSize: 16, color: colors.inkSoft, textAlign: 'right' },
  stats: { flexDirection: 'row-reverse', justifyContent: 'space-between', marginVertical: 8 },
  stat: { alignItems: 'center', flex: 1 },
  statValue: { fontFamily: fonts.bold, fontSize: 26, color: colors.skyDeep },
  statLabel: { fontFamily: fonts.regular, fontSize: 13, color: colors.inkSoft },
  h: { fontFamily: fonts.bold, fontSize: 18, color: colors.ink, textAlign: 'right', marginTop: 10 },
  line: { fontFamily: fonts.regular, fontSize: 16, color: colors.ink, textAlign: 'right' },
  week: { flexDirection: 'row', justifyContent: 'space-between', height: 110, marginTop: 4 },
  dayCol: { alignItems: 'center', flex: 1 },
  barTrack: { flex: 1, width: 18, justifyContent: 'flex-end', backgroundColor: '#ECEFF1', borderRadius: 6, overflow: 'hidden' },
  bar: { width: '100%', backgroundColor: colors.grass, borderRadius: 6 },
  dayNum: { fontFamily: fonts.bold, fontSize: 12, color: colors.ink },
  dayLabel: { fontFamily: fonts.regular, fontSize: 11, color: colors.inkSoft },
  weakRow: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 6 },
  weak: { backgroundColor: '#FFF3E0', borderRadius: radius.round, paddingHorizontal: 10, paddingVertical: 4 },
  weakText: { fontFamily: fonts.medium, fontSize: 15, color: colors.ink },
  chips: { flexDirection: 'row-reverse', gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: radius.round, backgroundColor: '#ECEFF1' },
  chipOn: { backgroundColor: colors.skyDeep },
  chipText: { fontFamily: fonts.bold, fontSize: 16, color: colors.ink },
  delete: { marginTop: 12, alignSelf: 'flex-end' },
  deleteText: { fontFamily: fonts.medium, fontSize: 16, color: colors.coral },
  settingRow: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 },
  pinWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 24 },
  pinTitle: { fontFamily: fonts.bold, fontSize: 24, color: colors.ink },
  pinDots: { flexDirection: 'row', gap: 16 },
  pinDot: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: colors.inkSoft },
  pinDotOn: { backgroundColor: colors.ink },
  keys: { flexDirection: 'row', flexWrap: 'wrap', width: 270, gap: 12, justifyContent: 'center' },
  key: { width: 76, height: 76, borderRadius: 38, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', ...shadow },
  keyText: { fontFamily: fonts.bold, fontSize: 30, color: colors.ink },
  error: { textAlign: 'center', fontFamily: fonts.medium, fontSize: 18, color: colors.coral, marginBottom: 40 },
});
