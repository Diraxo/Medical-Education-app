import React from 'react';
import { Redirect } from 'expo-router';
import { useOnboardingStore } from '@/store/onboardingStore';
import { useAuthStore } from '@/store/authStore';
import { LoadingState } from '@/components/StateViews';
import { ScreenContainer } from '@/components/ScreenContainer';

export default function Index() {
  const hasCompletedOnboarding = useOnboardingStore((s) => s.hasCompletedOnboarding);
  const authStatus = useAuthStore((s) => s.status);

  if (authStatus === 'idle' || authStatus === 'loading') {
    return (
      <ScreenContainer>
        <LoadingState />
      </ScreenContainer>
    );
  }

  if (!hasCompletedOnboarding) return <Redirect href="/onboarding" />;
  if (authStatus !== 'authenticated') return <Redirect href="/sign-in" />;
  return <Redirect href="/(tabs)/home" />;
}
