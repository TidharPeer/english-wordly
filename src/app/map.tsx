import { Redirect, router } from 'expo-router';
import { useEffect, useRef } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View, type ScrollViewInstance } from 'react-native';
import Animated, {
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { play } from '@/audio/sfx';
import { speak } from '@/audio/speak';
import { Mascot } from '@/components/Mascot';
import { SkyBackground } from '@/components/SkyBackground';
import { StatChips } from '@/components/StatChips';
import { allUnits, islands } from '@/content';
import type { Island, Unit } from '@/content/schema';
import { isIslandUnlocked, isUnitUnlocked, nextUnitId } from '@/engine/progress';
import { displayStreak } from '@/engine/rewards';
import { MIN_MIX_UNITS, MIN_REVIEW_WORDS, MIX_ID, REVIEW_ID } from '@/engine/lessonBuilder';
import { chestReady, claimableCount, ensureToday, isDone } from '@/engine/quests';
import { dayKey, dueWords } from '@/engine/srs';
import { useActiveProfile } from '@/store/useStore';
import { colors, fonts, radius, shadow } from '@/theme';

const NODE = 86;
const ROW = 128;

function Pulse({ color }: { color: string }) {
  const s = useSharedValue(1);
  useEffect(() => {
    s.value = withRepeat(withSequence(withTiming(1.35, { duration: 800 }), withTiming(1, { duration: 0 })), -1);
  }, [s]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: s.value }], opacity: 1.6 - s.value }));
  return <Animated.View style={[styles.pulse, { borderColor: color }, style]} />;
}

function UnitNode({ unit, unlocked, stars, isNext, onPress }: {
  unit: Unit;
  unlocked: boolean;
  stars: number;
  isNext: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={styles.nodeWrap}>
      {isNext && <Pulse color={unit.color} />}
      <View style={[styles.node, { backgroundColor: unlocked ? unit.color : colors.locked }]}>
        <Text style={[styles.nodeEmoji, !unlocked && { opacity: 0.4 }]}>{unit.emoji}</Text>
        {!unlocked && <Text style={styles.lock}>🔒</Text>}
      </View>
      <View style={styles.stars}>
        {[1, 2, 3].map((n) => (
          <Text key={n} style={[styles.star, n > stars && styles.starOff]}>
            ⭐
          </Text>
        ))}
      </View>
      <View style={styles.label}>
        <Text style={styles.labelText}>{unit.title}</Text>
      </View>
    </Pressable>
  );
}

function IslandSection({ island, children, locked, width }: { island: Island; children: React.ReactNode; locked: boolean; width: number }) {
  return (
    <View style={[styles.island, { backgroundColor: island.color, width: width - 24 }]}>
      <View style={styles.islandHeader}>
        <Text style={styles.islandEmoji}>{island.emoji}</Text>
        <View>
          <Text style={styles.islandName}>{island.name}</Text>
          <Text style={styles.islandHe}>
            {island.nameHe} · כיתה {['ג', 'ד', 'ה', 'ו'][island.grade - 3]}׳
          </Text>
        </View>
        {locked && <Text style={styles.islandLock}>🔒</Text>}
      </View>
      {children}
    </View>
  );
}

export default function MapScreen() {
  const profile = useActiveProfile();
  const { width } = useWindowDimensions();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const islandY = useRef<Record<number, number>>({});

  const next = profile ? nextUnitId(islands, profile) : null;

  useEffect(() => {
    // Scroll so the next unit is in view.
    const t = setTimeout(() => {
      const island = islands.find((i) => i.units.some((u) => u.id === next));
      const base = island ? islandY.current[island.grade] : undefined;
      const y = island && base !== undefined ? base + 80 + island.units.findIndex((u) => u.id === next) * ROW : undefined;
      if (y !== undefined) scrollRef.current?.scrollTo({ y: Math.max(0, y - 200), animated: true });
    }, 400);
    return () => clearTimeout(t);
  }, [next]);

  if (!profile) return <Redirect href="/" />;

  const totalStars = Object.values(profile.stars).reduce((a, b) => a + b, 0);
  const dueCount = dueWords(profile.words, dayKey()).length;
  const daily = ensureToday(profile.daily, dayKey(), profile.id);
  const questBadge = claimableCount(daily) + (chestReady(daily) ? 1 : 0);
  const questsLeft = daily.quests.filter((q) => !isDone(q)).length;
  const innerW = width - 24;
  const xFor = (i: number) => innerW / 2 + Math.sin(i * 1.3) * (innerW / 2 - NODE);

  return (
    <View style={{ flex: 1 }}>
      <SkyBackground top="#4FC3F7" bottom="#B3E5FC" />
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <View style={styles.header}>
          <Pressable onPress={() => router.replace('/')} style={styles.me}>
            <Text style={{ fontSize: 30 }}>{profile.avatar}</Text>
            <Text style={styles.meName}>{profile.name}</Text>
          </Pressable>
          <StatChips coins={profile.coins} streak={displayStreak(profile.streak, dayKey())} stars={totalStars} />
        </View>

        <ScrollView ref={scrollRef} contentContainerStyle={styles.scroll}>
          {islands.map((island, ii) => {
            const islandOpen = isIslandUnlocked(islands, island, profile);
            const h = Math.max(1, island.units.length) * ROW + 40;
            return (
              <Animated.View
                key={island.grade}
                entering={FadeInDown.delay(ii * 120)}
                onLayout={(e) => (islandY.current[island.grade] = e.nativeEvent.layout.y)}
              >
                <IslandSection island={island} locked={!islandOpen} width={width}>
                  {island.units.length === 0 ? (
                    <Text style={styles.soon}>בקרוב... 🛠️ Coming soon!</Text>
                  ) : (
                    <View style={{ height: h }}>
                      <Svg width={innerW} height={h} style={StyleSheet.absoluteFill}>
                        <Path
                          d={island.units
                            .map((_, i) => `${i === 0 ? 'M' : 'L'} ${xFor(i)} ${i * ROW + NODE / 2 + 10}`)
                            .join(' ')}
                          stroke="rgba(255,255,255,0.9)"
                          strokeWidth={10}
                          strokeDasharray="2 18"
                          strokeLinecap="round"
                          fill="none"
                        />
                      </Svg>
                      {island.units.map((unit, i) => {
                        const unlocked = isUnitUnlocked(islands, island, i, profile);
                        const isNext = unit.id === next;
                        const x = xFor(i);
                        return (
                          <View
                            key={unit.id}
                            style={[styles.nodePos, { left: x - NODE / 2 - 20, top: i * ROW + 10 }]}
                          >
                            <UnitNode
                              unit={unit}
                              unlocked={unlocked}
                              isNext={isNext}
                              stars={profile.stars[unit.id] ?? 0}
                              onPress={() => {
                                if (!unlocked) {
                                  play('wrong');
                                  return;
                                }
                                play('pop');
                                speak(unit.title);
                                router.push({ pathname: '/unit/[unitId]', params: { unitId: unit.id } });
                              }}
                            />
                            {isNext && (
                              <Mascot
                                size={70}
                                mood="idle"
                                style={{ position: 'absolute', top: 0, [x > innerW / 2 ? 'left' : 'right']: -60 }}
                              />
                            )}
                          </View>
                        );
                      })}
                    </View>
                  )}
                </IslandSection>
              </Animated.View>
            );
          })}
        </ScrollView>
        {allUnits.filter((u) => profile.stars[u.id]).length >= MIN_MIX_UNITS && <MixButton />}
        <View style={styles.dock}>
          <DockButton
            emoji="📜"
            label={questsLeft ? `משימות ${3 - questsLeft}/3` : 'משימות'}
            badge={questBadge}
            onPress={() => router.push('/quests')}
          />
          <DockButton emoji="📒" label="אלבום" onPress={() => router.push('/album')} />
          {dueCount >= MIN_REVIEW_WORDS && (
            <DockButton
              emoji="💎"
              label={`חזרה (${dueCount})`}
              highlight
              onPress={() => router.push({ pathname: '/lesson/[unitId]', params: { unitId: REVIEW_ID } })}
            />
          )}
          <DockButton emoji="🛍️" label="חנות" onPress={() => router.push('/shop')} />
        </View>
      </SafeAreaView>
    </View>
  );
}

/** Floating 🎲 button: a surprise lesson mixing words from every unit played so far. */
function MixButton() {
  const r = useSharedValue(0);
  useEffect(() => {
    r.set(
      withRepeat(
        withSequence(
          withTiming(0, { duration: 2200 }),
          withTiming(-14, { duration: 90 }),
          withTiming(14, { duration: 90 }),
          withTiming(-8, { duration: 90 }),
          withTiming(0, { duration: 90 }),
        ),
        -1,
      ),
    );
  }, [r]);
  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${r.value}deg` }] }));
  return (
    <Pressable
      style={styles.mix}
      onPress={() => {
        play('pop');
        speak('Surprise!');
        router.push({ pathname: '/lesson/[unitId]', params: { unitId: MIX_ID } });
      }}
    >
      <Animated.Text style={[styles.mixEmoji, style]}>🎲</Animated.Text>
      <Text style={styles.mixLabel}>הפתעה</Text>
    </Pressable>
  );
}

function DockButton({
  emoji,
  label,
  onPress,
  highlight,
  badge = 0,
}: {
  emoji: string;
  label: string;
  onPress: () => void;
  highlight?: boolean;
  badge?: number;
}) {
  return (
    <Pressable
      onPress={() => {
        play('pop');
        onPress();
      }}
      style={[styles.dockBtn, highlight && styles.dockHighlight]}
    >
      {highlight && <Pulse color={colors.sun} />}
      <Text style={styles.dockEmoji}>{emoji}</Text>
      <Text style={styles.dockLabel}>{label}</Text>
      {badge > 0 && (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{badge}</Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, paddingVertical: 8 },
  me: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.white, borderRadius: radius.round, paddingHorizontal: 12, paddingVertical: 2, ...shadow },
  meName: { fontFamily: fonts.bold, fontSize: 18, color: colors.ink },
  scroll: { alignItems: 'center', paddingBottom: 130, gap: 24, paddingTop: 8 },
  dock: { position: 'absolute', bottom: 16, left: 16, right: 16, flexDirection: 'row', justifyContent: 'space-around', backgroundColor: 'rgba(255,255,255,0.95)', borderRadius: 30, paddingVertical: 8, ...shadow },
  mix: { position: 'absolute', right: 20, bottom: 112, width: 78, height: 78, borderRadius: 39, backgroundColor: colors.purple, alignItems: 'center', justifyContent: 'center', borderWidth: 4, borderColor: colors.white, ...shadow },
  mixEmoji: { fontSize: 34, marginTop: -4 },
  mixLabel: { fontFamily: fonts.bold, fontSize: 13, color: colors.white, marginTop: -4 },
  dockBtn: { alignItems: 'center', justifyContent: 'center', minWidth: 72 },
  badge: { position: 'absolute', top: -4, right: 6, minWidth: 22, height: 22, borderRadius: 11, backgroundColor: colors.coral, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5 },
  badgeText: { fontFamily: fonts.bold, fontSize: 14, color: colors.white },
  dockHighlight: { transform: [{ scale: 1.08 }] },
  dockEmoji: { fontSize: 34 },
  dockLabel: { fontFamily: fonts.bold, fontSize: 14, color: colors.ink },
  island: { borderRadius: 40, paddingVertical: 16, borderWidth: 6, borderColor: '#FFF8E1', ...shadow },
  islandHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 18, marginBottom: 8 },
  islandEmoji: { fontSize: 44 },
  islandName: { fontFamily: fonts.bold, fontSize: 26, color: colors.ink },
  islandHe: { fontFamily: fonts.medium, fontSize: 16, color: colors.inkSoft },
  islandLock: { fontSize: 28, marginLeft: 'auto' },
  soon: { fontFamily: fonts.medium, fontSize: 20, color: colors.inkSoft, textAlign: 'center', paddingVertical: 24 },
  nodePos: { position: 'absolute', width: NODE + 40, alignItems: 'center' },
  nodeWrap: { alignItems: 'center' },
  node: {
    width: NODE,
    height: NODE,
    borderRadius: NODE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 5,
    borderColor: colors.white,
    borderBottomWidth: 9,
    ...shadow,
  },
  pulse: { position: 'absolute', width: NODE, height: NODE, borderRadius: NODE / 2, borderWidth: 6 },
  nodeEmoji: { fontSize: 40 },
  lock: { position: 'absolute', bottom: -6, right: -6, fontSize: 22 },
  stars: { flexDirection: 'row', marginTop: -10 },
  star: { fontSize: 18 },
  starOff: { opacity: 0.25 },
  label: { backgroundColor: 'rgba(255,255,255,0.9)', borderRadius: radius.round, paddingHorizontal: 10, marginTop: 2 },
  labelText: { fontFamily: fonts.bold, fontSize: 15, color: colors.ink },
});
