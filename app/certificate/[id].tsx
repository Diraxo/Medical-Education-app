import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ScreenContainer } from '@/components/ScreenContainer';
import { LoadingState, ErrorState } from '@/components/StateViews';
import { useTheme } from '@/theme/useTheme';
import { useAuthStore } from '@/store/authStore';
import { useAsyncData } from '@/hooks/useAsyncData';
import { services } from '@/services';

export default function CertificateDetails() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const user = useAuthStore((s) => s.user);

  const { data, loading, error, refetch } = useAsyncData(async () => {
    if (!user) return undefined;
    const certificates = await services.certificate.listCertificates(user.id);
    const certificate = certificates.find((c) => c.id === id);
    if (!certificate) return undefined;
    const [course, instructor] = await Promise.all([
      services.course.getCourse(certificate.courseId),
      services.instructor.getInstructor(certificate.instructorId),
    ]);
    return { certificate, course, instructor };
  }, [id, user?.id]);

  if (loading) return (<ScreenContainer><LoadingState /></ScreenContainer>);
  if (error || !data) return (<ScreenContainer><ErrorState message={error?.message ?? 'Certificate not found'} onRetry={refetch} /></ScreenContainer>);

  const { certificate, course, instructor } = data;

  return (
    <ScreenContainer>
      <ScrollView contentContainerStyle={styles.content}>
        <TouchableOpacity onPress={() => router.back()} style={styles.closeButton}>
          <Ionicons name="close" size={24} color={theme.colors.textPrimary} />
        </TouchableOpacity>

        <View style={[styles.certificateCard, theme.shadow.floating, { backgroundColor: theme.colors.surface, borderColor: theme.colors.gold }]}>
          <Ionicons name="ribbon" size={40} color={theme.colors.gold} />
          <Text style={[theme.typography.overline, { color: theme.colors.textSecondary, marginTop: 12 }]}>CERTIFICATE OF COMPLETION</Text>
          <Text style={[theme.typography.displayMd, { color: theme.colors.textPrimary, textAlign: 'center', marginTop: 8 }]}>
            {user?.name}
          </Text>
          <Text style={[theme.typography.body, { color: theme.colors.textSecondary, marginTop: 4 }]}>has successfully completed</Text>
          <Text style={[theme.typography.h1, { color: theme.colors.brand, textAlign: 'center', marginTop: 8 }]}>{course?.title}</Text>
          <Text style={[theme.typography.caption, { color: theme.colors.textSecondary, marginTop: 12 }]}>
            Instructor: {instructor?.name}
          </Text>
          <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
            Issued {new Date(certificate.issuedAt).toLocaleDateString()}
          </Text>
          <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
            Certificate No. {certificate.certificateNumber}
          </Text>

          <View style={[styles.qrPlaceholder, { borderColor: theme.colors.border }]}>
            <Ionicons name="qr-code-outline" size={40} color={theme.colors.textSecondary} />
          </View>
          <Text style={[theme.typography.caption, { color: theme.colors.textSecondary, textAlign: 'center' }]}>
            Verifiable at {certificate.verificationUrl}
          </Text>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, alignItems: 'center' },
  closeButton: { alignSelf: 'flex-end', marginBottom: 8 },
  certificateCard: { width: '100%', borderWidth: 2, borderRadius: 20, padding: 28, alignItems: 'center' },
  qrPlaceholder: { width: 80, height: 80, borderWidth: 1, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginTop: 20, marginBottom: 8 },
});
