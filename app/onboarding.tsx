import React, { useState } from 'react';
import { Dimensions, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import Animated, { Extrapolate, interpolate, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { ScreenContainer } from '@/components/ScreenContainer';
import { useTheme } from '@/theme/useTheme';
import { useOnboardingStore } from '@/store/onboardingStore';
import { useAuthStore } from '@/store/authStore';

const slides = [
  {
    icon: 'book-outline' as const,
    title: 'Learn at your own pace',
    body: 'Access hundreds of courses across tech, business, languages, and more. Start anytime, progress however you want.',
  },
  {
    icon: 'checkmark-circle-outline' as const,
    title: 'Track your progress',
    body: 'Complete lessons, take quizzes, and earn certificates. Your learning journey is always in your hands.',
  },
  {
    icon: 'school-outline' as const,
    title: 'Get better every day',
    body: 'Build streaks, unlock achievements, and stay motivated with personalized recommendations just for you.',
  },
];

const { width } = Dimensions.get('window');

export default function Onboarding() {
  const theme = useTheme();
  const completeOnboarding = useOnboardingStore((s) => s.completeOnboarding);
  const user = useAuthStore((s) => s.user);
  const [currentIndex, setCurrentIndex] = useState(0);
  const scrollX = useSharedValue(0);

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollX.value = event.contentOffset.x;
    },
  });

  const handleNext = () => {
    if (currentIndex < slides.length - 1) {
      setCurrentIndex(currentIndex + 1);
    } else {
      completeOnboarding();
      if (user) {
        router.replace('/(tabs)/home');
      } else {
        router.replace('/sign-in');
      }
    }
  };

  const handleSkip = () => {
    completeOnboarding();
    if (user) {
      router.replace('/(tabs)/home');
    } else {
      router.replace('/sign-in');
    }
  };

  return (
    <ScreenContainer>
      <Animated.ScrollView
        horizontal
        pagingEnabled
        scrollEventThrottle={16}
        onScroll={scrollHandler}
        scrollEnabled={false}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ width: width * slides.length }}
      >
        {slides.map((slide, index) => (
          <OnboardingSlide key={index} slide={slide} theme={theme} />
        ))}
      </Animated.ScrollView>

      <View style={[styles.dots, { paddingHorizontal: 20, marginBottom: 32 }]}>
        {slides.map((_, i) => (
          <Animated.View
            key={i}
            style={[
              styles.dot,
              {
                backgroundColor: i === currentIndex ? theme.colors.brand : theme.colors.border,
                width: i === currentIndex ? 28 : 8,
              },
            ]}
          />
        ))}
      </View>

      <View style={{ paddingHorizontal: 20, gap: 12, paddingBottom: 20 }}>
        <TouchableOpacity onPress={handleNext} style={[styles.button, { backgroundColor: theme.colors.brand }]}>
          <Text style={[theme.typography.bodyStrong, { color: theme.colors.brandOn }]}>
            {currentIndex === slides.length - 1 ? 'Get started' : 'Next'}
          </Text>
        </TouchableOpacity>
        {currentIndex < slides.length - 1 ? (
          <TouchableOpacity onPress={handleSkip} style={[styles.button, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderWidth: 1 }]}>
            <Text style={[theme.typography.bodyStrong, { color: theme.colors.textPrimary }]}>Skip</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    </ScreenContainer>
  );
}

function OnboardingSlide({
  slide,
  theme,
}: {
  slide: (typeof slides)[0];
  theme: ReturnType<typeof useTheme>;
}) {
  return (
    <View style={[styles.slide, { width }]}>
      <View style={[styles.iconWrap, { backgroundColor: theme.colors.brandMuted }]}>
        <Ionicons name={slide.icon} size={56} color={theme.colors.brand} />
      </View>
      <Text style={[theme.typography.displayMd, { color: theme.colors.textPrimary, marginTop: 32, textAlign: 'center' }]}>
        {slide.title}
      </Text>
      <Text style={[theme.typography.bodyLg, { color: theme.colors.textSecondary, marginTop: 16, textAlign: 'center', lineHeight: 24 }]}>
        {slide.body}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  slide: { justifyContent: 'center', alignItems: 'center', paddingHorizontal: 28, gap: 12 },
  iconWrap: { width: 112, height: 112, borderRadius: 56, alignItems: 'center', justifyContent: 'center' },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 8 },
  dot: { height: 8, borderRadius: 4 },
  button: { paddingVertical: 16, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
});
