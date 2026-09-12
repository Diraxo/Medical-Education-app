import React, { useState } from 'react';
import { Image, ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { ScreenContainer } from '@/components/ScreenContainer';
import { LoadingState, ErrorState } from '@/components/StateViews';
import { Tappable } from '@/components/Tappable';
import { useTheme } from '@/theme/useTheme';
import { useTranslation } from '@/localization';
import { useAuthStore } from '@/store/authStore';
import { useAsyncData } from '@/hooks/useAsyncData';
import { useThemeStore } from '@/store/themeStore';
import { useLocaleStore } from '@/localization';
import { useNotificationPreferencesStore } from '@/store/notificationPreferencesStore';
import { services } from '@/services';

export default function Profile() {
  const theme = useTheme();
  const { t } = useTranslation();
  const user = useAuthStore((s) => s.user);
  const signOut = useAuthStore((s) => s.signOut);
  const themeMode = useThemeStore((s) => s.mode);
  const setTheme = useThemeStore((s) => s.setMode);
  const locale = useLocaleStore((s) => s.locale);
  const setLocale = useLocaleStore((s) => s.setLocale);
  const allNotifications = useNotificationPreferencesStore((s) => s.allNotifications);
  const setAllNotifications = useNotificationPreferencesStore((s) => s.setAllNotifications);
  const emailNotifications = useNotificationPreferencesStore((s) => s.emailNotifications);
  const setEmailNotifications = useNotificationPreferencesStore((s) => s.setEmailNotifications);
  const [settingsOpen, setSettingsOpen] = useState<string | null>(null);

  const { data, loading, error } = useAsyncData(async () => {
    if (!user) return undefined;
    const [enrollments, inProgress, certificates, achievements] = await Promise.all([
      services.enrollment.listEnrollments(user.id),
      services.progress.listInProgressCourses(user.id),
      services.certificate.listCertificates(user.id),
      services.achievement.listUserAchievements(user.id),
    ]);
    return { enrollments, inProgress, certificates, achievements };
  }, [user?.id]);

  if (!user) {
    return (
      <ScreenContainer>
        <ErrorState message="Not signed in" onRetry={() => router.push('/sign-in')} />
      </ScreenContainer>
    );
  }

  if (loading) return (<ScreenContainer><LoadingState /></ScreenContainer>);

  return (
    <ScreenContainer>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {/* PROFILE HEADER */}
        <View style={[styles.headerCard, { backgroundColor: theme.colors.surfaceElevated }]}>
          {user.avatarUrl ? (
            <Image source={{ uri: user.avatarUrl }} style={styles.avatar} />
          ) : (
            <View style={[styles.avatarPlaceholder, { backgroundColor: theme.colors.brand }]}>
              <Ionicons name="person" size={36} color={theme.colors.brandOn} />
            </View>
          )}
          <Text style={[theme.typography.h1, { color: theme.colors.textPrimary, marginTop: 12 }]}>{user.name}</Text>
          <Text style={[theme.typography.caption, { color: theme.colors.textSecondary, marginTop: 2 }]}>{user.email}</Text>
          {user.streak.currentStreakDays > 0 ? (
            <View style={[styles.streakPill, { backgroundColor: theme.colors.gold + '20' }]}>
              <Text style={{ fontSize: 14 }}>🔥</Text>
              <Text style={[theme.typography.bodyStrong, { color: theme.colors.gold, marginLeft: 4 }]}>
                {user.streak.currentStreakDays} day streak
              </Text>
            </View>
          ) : null}
        </View>

        {/* LEARNING SUMMARY */}
        <SectionHeader title="Learning Summary" theme={theme} />
        {data && (
          <View style={[styles.statsRow, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
            <StatPill label="Enrolled" value={String(data.enrollments.length)} icon="book-outline" theme={theme} />
            <StatDivider theme={theme} />
            <StatPill label="In Progress" value={String(data.inProgress.length)} icon="play-circle-outline" theme={theme} />
            <StatDivider theme={theme} />
            <StatPill label="Certificates" value={String(data.certificates.length)} icon="ribbon-outline" theme={theme} />
            <StatDivider theme={theme} />
            <StatPill label="Achievements" value={String(data.achievements.length)} icon="star-outline" theme={theme} gold />
          </View>
        )}

        {/* ACCOUNT / PLAN */}
        <SectionHeader title="Account & Plan" theme={theme} />
        <GroupCard theme={theme}>
          <GroupRow
            theme={theme}
            icon="shield-checkmark-outline"
            label={user.trialStatus === 'active' ? 'Free trial active' : 'Manage subscription'}
            onPress={() => router.push('/subscription')}
            isLast
          />
        </GroupCard>

        {/* LEARNING TOOLS */}
        <SectionHeader title="Learning Tools" theme={theme} />
        <GroupCard theme={theme}>
          <GroupRow theme={theme} icon="bookmark-outline" label="Notes, Bookmarks & Certificates" onPress={() => router.push('/library')} />
          <GroupRow theme={theme} icon="star-outline" label="Achievements" onPress={() => router.push('/achievements')} />
          <GroupRow theme={theme} icon="notifications-outline" label="Notifications" onPress={() => router.push('/notifications')} isLast />
        </GroupCard>

        {/* PREFERENCES */}
        <SectionHeader title="Preferences" theme={theme} />
        <GroupCard theme={theme}>
          <GroupRow
            theme={theme}
            icon="moon-outline"
            label="Theme"
            value={themeMode === 'system' ? 'System' : themeMode === 'light' ? 'Light' : 'Dark'}
            onPress={() => setSettingsOpen(settingsOpen === 'theme' ? null : 'theme')}
          />
          {settingsOpen === 'theme' && (
            <View style={[styles.subMenu, { backgroundColor: theme.colors.surfaceElevated, borderColor: theme.colors.border }]}>
              {(['light', 'dark', 'system'] as const).map((mode) => (
                <TouchableOpacity
                  key={mode}
                  onPress={() => {
                    setTheme(mode);
                    setSettingsOpen(null);
                  }}
                  style={[styles.subMenuItem, { borderBottomColor: theme.colors.border }]}
                >
                  <Text style={[theme.typography.body, { color: mode === themeMode ? theme.colors.brand : theme.colors.textPrimary, flex: 1 }]}>
                    {mode === 'light' ? 'Light' : mode === 'dark' ? 'Dark' : 'System'}
                  </Text>
                  {mode === themeMode ? <Ionicons name="checkmark" size={18} color={theme.colors.brand} /> : null}
                </TouchableOpacity>
              ))}
            </View>
          )}

          <GroupRow
            theme={theme}
            icon="language-outline"
            label="Language"
            value={locale === 'en' ? 'English' : locale === 'so' ? 'Somali' : 'Amharic'}
            onPress={() => setSettingsOpen(settingsOpen === 'language' ? null : 'language')}
          />
          {settingsOpen === 'language' && (
            <View style={[styles.subMenu, { backgroundColor: theme.colors.surfaceElevated, borderColor: theme.colors.border }]}>
              {(['en', 'so', 'am'] as const).map((lang) => (
                <TouchableOpacity
                  key={lang}
                  onPress={() => {
                    setLocale(lang);
                    setSettingsOpen(null);
                  }}
                  style={[styles.subMenuItem, { borderBottomColor: theme.colors.border }]}
                >
                  <Text style={[theme.typography.body, { color: lang === locale ? theme.colors.brand : theme.colors.textPrimary, flex: 1 }]}>
                    {lang === 'en' ? 'English' : lang === 'so' ? 'Somali' : 'Amharic'}
                  </Text>
                  {lang === locale ? <Ionicons name="checkmark" size={18} color={theme.colors.brand} /> : null}
                </TouchableOpacity>
              ))}
            </View>
          )}

          <GroupRow
            theme={theme}
            icon="notifications-outline"
            label="Push notifications"
            isToggle
            toggleValue={allNotifications}
            onToggle={setAllNotifications}
          />
          <GroupRow
            theme={theme}
            icon="mail-outline"
            label="Email notifications"
            isToggle
            toggleValue={emailNotifications}
            onToggle={setEmailNotifications}
            isLast
          />
        </GroupCard>

        {/* SUPPORT */}
        <SectionHeader title="Support" theme={theme} />
        <GroupCard theme={theme}>
          <GroupRow theme={theme} icon="help-circle-outline" label="Help & Feedback" />
          <GroupRow theme={theme} icon="shield-checkmark-outline" label="Privacy Policy" />
          <GroupRow theme={theme} icon="document-text-outline" label="Terms of Service" isLast />
        </GroupCard>

        <Tappable
          onPress={async () => {
            await signOut();
            router.replace('/sign-in');
          }}
          style={[styles.signOutRow, { backgroundColor: theme.colors.danger + '12', borderColor: theme.colors.danger + '40' }]}
        >
          <Ionicons name="log-out-outline" size={19} color={theme.colors.danger} />
          <Text style={[theme.typography.bodyStrong, { color: theme.colors.danger, marginLeft: 10 }]}>Sign out</Text>
        </Tappable>

        <Text style={[theme.typography.caption, { color: theme.colors.textSecondary, textAlign: 'center', marginTop: 24, marginBottom: 8 }]}>
          Learnora v1.0.0
        </Text>
      </ScrollView>
    </ScreenContainer>
  );
}

function SectionHeader({ title, theme }: { title: string; theme: ReturnType<typeof useTheme> }) {
  return (
    <Text style={[theme.typography.bodyStrong, { color: theme.colors.textSecondary, marginTop: 22, marginBottom: 10, paddingHorizontal: 20, textTransform: 'uppercase', fontSize: 11.5, letterSpacing: 0.4 }]}>
      {title}
    </Text>
  );
}

function StatDivider({ theme }: { theme: ReturnType<typeof useTheme> }) {
  return <View style={{ width: StyleSheet.hairlineWidth, backgroundColor: theme.colors.border, alignSelf: 'stretch' }} />;
}

function StatPill({
  label,
  value,
  icon,
  theme,
  gold,
}: {
  label: string;
  value: string;
  icon: keyof typeof Ionicons.glyphMap;
  theme: ReturnType<typeof useTheme>;
  gold?: boolean;
}) {
  return (
    <View style={{ alignItems: 'center', flex: 1 }}>
      <Ionicons name={icon} size={22} color={gold ? theme.colors.gold : theme.colors.brand} />
      <Text style={[theme.typography.h2, { color: theme.colors.textPrimary, marginTop: 6 }]}>{value}</Text>
      <Text style={[theme.typography.caption, { color: theme.colors.textSecondary, marginTop: 2 }]}>{label}</Text>
    </View>
  );
}

function GroupCard({ children, theme }: { children: React.ReactNode; theme: ReturnType<typeof useTheme> }) {
  return <View style={[styles.groupCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>{children}</View>;
}

function GroupRow({
  label,
  icon,
  value,
  isToggle,
  toggleValue,
  onToggle,
  onPress,
  theme,
  isLast,
}: {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  value?: string;
  isToggle?: boolean;
  toggleValue?: boolean;
  onToggle?: (value: boolean) => void;
  onPress?: () => void;
  theme: ReturnType<typeof useTheme>;
  isLast?: boolean;
}) {
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={!onPress && !isToggle}
      style={[styles.groupRow, !isLast && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: theme.colors.border }]}
    >
      <Ionicons name={icon} size={19} color={theme.colors.textSecondary} />
      <Text style={[theme.typography.body, { color: theme.colors.textPrimary, flex: 1, marginLeft: 12 }]}>{label}</Text>
      {isToggle ? (
        <Switch value={toggleValue} onValueChange={onToggle} trackColor={{ false: theme.colors.border, true: theme.colors.brand }} />
      ) : (
        <>
          {value && <Text style={[theme.typography.body, { color: theme.colors.textSecondary, marginRight: 6 }]}>{value}</Text>}
          <Ionicons name="chevron-forward" size={17} color={theme.colors.textSecondary} />
        </>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  scrollContent: { paddingBottom: 32 },
  headerCard: { marginHorizontal: 20, marginBottom: 8, padding: 24, borderRadius: 20, alignItems: 'center' },
  avatar: { width: 76, height: 76, borderRadius: 38 },
  avatarPlaceholder: { width: 76, height: 76, borderRadius: 38, alignItems: 'center', justifyContent: 'center' },
  streakPill: { flexDirection: 'row', alignItems: 'center', marginTop: 12, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999 },
  statsRow: { marginHorizontal: 20, padding: 16, borderRadius: 16, borderWidth: 1, flexDirection: 'row', alignItems: 'stretch' },
  groupCard: { marginHorizontal: 20, borderRadius: 14, borderWidth: 1, overflow: 'hidden' },
  groupRow: { paddingHorizontal: 14, paddingVertical: 14, flexDirection: 'row', alignItems: 'center' },
  subMenu: { marginHorizontal: 14, marginBottom: 6, marginTop: -2, borderRadius: 10, borderWidth: 1, overflow: 'hidden' },
  subMenuItem: { paddingVertical: 13, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', borderBottomWidth: StyleSheet.hairlineWidth },
  signOutRow: { marginHorizontal: 20, marginTop: 20, padding: 14, borderRadius: 14, borderWidth: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
});
