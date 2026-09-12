import React from 'react';
import { FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { ScreenContainer } from '@/components/ScreenContainer';
import { LoadingState, ErrorState, EmptyState } from '@/components/StateViews';
import { useTheme } from '@/theme/useTheme';
import { useAuthStore } from '@/store/authStore';
import { useAsyncData } from '@/hooks/useAsyncData';
import { services } from '@/services';
import type { AppNotification } from '@/types/entities';

export default function Notifications() {
  const theme = useTheme();
  const user = useAuthStore((s) => s.user);

  const { data: notifications, loading, error, refetch } = useAsyncData(async () => {
    if (!user) return [];
    return services.notification.listNotifications(user.id);
  }, [user?.id]);

  if (loading) return (<ScreenContainer><LoadingState /></ScreenContainer>);
  if (error) return (<ScreenContainer><ErrorState message={error.message} onRetry={refetch} /></ScreenContainer>);

  const unreadCount = (notifications || []).filter((n) => !n.isRead).length;

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={26} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <Text style={[theme.typography.h1, { color: theme.colors.textPrimary, marginLeft: 8, flex: 1 }]}>
          Notifications
        </Text>
        {unreadCount > 0 ? (
          <View style={[styles.badge, { backgroundColor: theme.colors.danger }]}>
            <Text style={styles.badgeText}>{unreadCount}</Text>
          </View>
        ) : null}
      </View>

      {!notifications || notifications.length === 0 ? (
        <EmptyState icon="notifications-outline" title="No notifications" body="You're all caught up! Check back later." />
      ) : (
        <FlatList
          data={notifications}
          keyExtractor={(n) => n.id}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <NotificationCard notification={item} theme={theme} onRead={() => refetch()} />
          )}
        />
      )}
    </ScreenContainer>
  );
}

function NotificationCard({
  notification,
  theme,
  onRead,
}: {
  notification: AppNotification;
  theme: ReturnType<typeof useTheme>;
  onRead: () => void;
}) {
  const getIconName = (kind: string) => {
    switch (kind) {
      case 'course_update':
        return 'book-outline';
      case 'promotion':
        return 'pricetag-outline';
      case 'streak_reminder':
        return 'flame-outline';
      case 'achievement':
        return 'star-outline';
      case 'certificate_ready':
        return 'ribbon-outline';
      case 'quiz_reminder':
        return 'help-circle-outline';
      default:
        return 'notifications-outline';
    }
  };

  return (
    <TouchableOpacity
      onPress={async () => {
        if (!notification.isRead) await services.notification.markRead(notification.id);
        onRead();
      }}
      style={[
        styles.card,
        {
          backgroundColor: notification.isRead ? theme.colors.surface : theme.colors.surfaceElevated,
          borderColor: theme.colors.border,
          opacity: notification.isRead ? 0.7 : 1,
        },
      ]}
    >
      <View style={[styles.iconWrap, { backgroundColor: theme.colors.brandMuted }]}>
        <Ionicons name={getIconName(notification.kind)} size={18} color={theme.colors.brand} />
      </View>
      <View style={{ flex: 1 }}>
        <Text numberOfLines={1} style={[theme.typography.bodyStrong, { color: theme.colors.textPrimary }]}>
          {notification.title}
        </Text>
        <Text numberOfLines={2} style={[theme.typography.body, { color: theme.colors.textSecondary, marginTop: 2 }]}>
          {notification.body}
        </Text>
        <Text style={[theme.typography.caption, { color: theme.colors.textSecondary, marginTop: 4 }]}>
          {formatTime(new Date(notification.createdAt))}
        </Text>
      </View>
      {!notification.isRead ? (
        <View style={[styles.unreadDot, { backgroundColor: theme.colors.brand }]} />
      ) : null}
    </TouchableOpacity>
  );
}

function formatTime(date: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffMins < 1) return 'now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays === 1) return 'yesterday';
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString();
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, marginBottom: 16, paddingTop: 8 },
  badge: { minWidth: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  badgeText: { color: '#fff', fontFamily: 'Inter_700Bold', fontSize: 12 },
  listContent: { paddingHorizontal: 20, paddingVertical: 8 },
  card: { padding: 14, borderRadius: 12, borderWidth: 1, marginBottom: 10, flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconWrap: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  unreadDot: { width: 10, height: 10, borderRadius: 5 },
});
