import 'react-native-gesture-handler';
import React, { useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { Stack } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import * as SplashScreen from 'expo-splash-screen';
import { initServices } from '@/services';
import { useAuthStore } from '@/store/authStore';
import { useTheme } from '@/theme/useTheme';
import { useAppFonts } from '@/theme/useAppFonts';

SplashScreen.preventAutoHideAsync().catch(() => {});

function RootNavigator() {
  const theme = useTheme();
  return (
    <>
      <StatusBar style={theme.resolvedScheme === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.colors.background } }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="onboarding" />
        <Stack.Screen name="sign-in" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="course/[id]" options={{ presentation: 'card' }} />
        <Stack.Screen name="learn/[lessonId]" options={{ presentation: 'fullScreenModal' }} />
        <Stack.Screen name="instructor/[id]" options={{ presentation: 'card' }} />
        <Stack.Screen name="certificate/[id]" options={{ presentation: 'modal' }} />
        <Stack.Screen name="subject/[id]" options={{ presentation: 'card' }} />
        <Stack.Screen name="chapter/[id]" options={{ presentation: 'card' }} />
        <Stack.Screen name="topic/[id]" options={{ presentation: 'fullScreenModal' }} />
        <Stack.Screen name="qbank" options={{ presentation: 'card' }} />
        <Stack.Screen name="qbank/session" options={{ presentation: 'fullScreenModal' }} />
        <Stack.Screen name="tests" options={{ presentation: 'card' }} />
        <Stack.Screen name="tests/[id]" options={{ presentation: 'card' }} />
        <Stack.Screen name="custom-module/create" options={{ presentation: 'card' }} />
        <Stack.Screen name="custom-module/[id]" options={{ presentation: 'card' }} />
        <Stack.Screen name="library" options={{ presentation: 'card' }} />
        <Stack.Screen name="notifications" options={{ presentation: 'card' }} />
        <Stack.Screen name="purchases" options={{ presentation: 'card' }} />
        <Stack.Screen name="achievements" options={{ presentation: 'card' }} />
        <Stack.Screen name="bundle/[id]" options={{ presentation: 'card' }} />
        <Stack.Screen name="+not-found" />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  const [isReady, setIsReady] = useState(false);
  const [fontsLoaded, fontError] = useAppFonts();
  const bootstrap = useAuthStore((s) => s.bootstrap);

  useEffect(() => {
    (async () => {
      await initServices();
      await bootstrap();
      setIsReady(true);
    })();
  }, [bootstrap]);

  useEffect(() => {
    if (isReady && (fontsLoaded || fontError)) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [isReady, fontsLoaded, fontError]);

  if (!isReady || (!fontsLoaded && !fontError)) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <RootNavigator />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
