import { Fredoka_400Regular, Fredoka_500Medium, Fredoka_700Bold, useFonts } from '@expo-google-fonts/fredoka';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useSyncExternalStore } from 'react';
import { I18nManager } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { initSfx } from '@/audio/sfx';
import { warmUpSpeech } from '@/audio/speak';
import { useStore } from '@/store/useStore';

SplashScreen.preventAutoHideAsync().catch(() => undefined);

// English letters and word order must always run left-to-right, even on a Hebrew phone.
// (app.json also turns RTL off natively via the expo-localization plugin.)
I18nManager.allowRTL(false);
I18nManager.forceRTL(false);

const subscribeHydration = (cb: () => void) => useStore.persist.onFinishHydration(cb);
const getHydrated = () => useStore.persist.hasHydrated();

/** True once saved profiles have been loaded from storage. */
const useHydrated = () => useSyncExternalStore(subscribeHydration, getHydrated);

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({ Fredoka_400Regular, Fredoka_500Medium, Fredoka_700Bold });
  const hydrated = useHydrated();
  const ready = (fontsLoaded || !!fontError) && hydrated;

  useEffect(() => {
    initSfx();
    warmUpSpeech();
  }, []);

  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => undefined);
  }, [ready]);

  if (!ready) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1, direction: 'ltr' }}>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false, animation: 'fade_from_bottom' }} />
    </GestureHandlerRootView>
  );
}
