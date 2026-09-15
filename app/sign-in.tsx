import React, { useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { ScreenContainer } from '@/components/ScreenContainer';
import { useTheme } from '@/theme/useTheme';
import { useTranslation } from '@/localization';
import { useAuthStore } from '@/store/authStore';

export default function SignIn() {
  const theme = useTheme();
  const { t } = useTranslation();
  const signIn = useAuthStore((s) => s.signIn);
  const [email, setEmail] = useState('student@example.com');
  const [password, setPassword] = useState('password');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const handleSignIn = async () => {
    setError('');
    setLoading(true);
    try {
      await signIn(email, password);
      router.replace('/(tabs)/home');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Sign in failed');
      setLoading(false);
    }
  };

  return (
    <ScreenContainer>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.logoWrap}>
          <View style={[styles.logoBg, { backgroundColor: theme.colors.brandMuted }]}>
            <Ionicons name="school-outline" size={44} color={theme.colors.brand} />
          </View>
          <Text style={[theme.typography.displayMd, { color: theme.colors.textPrimary, marginTop: 20, textAlign: 'center' }]}>
            Welcome to Learnora
          </Text>
          <Text style={[theme.typography.bodyLg, { color: theme.colors.textSecondary, marginTop: 8, textAlign: 'center' }]}>
            Unlock your learning potential
          </Text>
        </View>

        <View style={styles.form}>
          <Text style={[theme.typography.bodyStrong, { color: theme.colors.textPrimary, marginBottom: 6 }]}>
            Email address
          </Text>
          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder="student@example.com"
            placeholderTextColor={theme.colors.textSecondary}
            editable={!loading}
            style={[
              styles.input,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.border,
                color: theme.colors.textPrimary,
                fontFamily: 'Inter_400Regular',
              },
            ]}
            keyboardType="email-address"
            autoCapitalize="none"
          />

          <Text style={[theme.typography.bodyStrong, { color: theme.colors.textPrimary, marginBottom: 6, marginTop: 16 }]}>
            Password
          </Text>
          <View style={[styles.passwordWrap, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
            <TextInput
              value={password}
              onChangeText={setPassword}
              placeholder="••••••••"
              placeholderTextColor={theme.colors.textSecondary}
              editable={!loading}
              style={[
                styles.passwordInput,
                {
                  color: theme.colors.textPrimary,
                  fontFamily: 'Inter_400Regular',
                },
              ]}
              secureTextEntry={!showPassword}
            />
            <TouchableOpacity onPress={() => setShowPassword(!showPassword)} disabled={loading}>
              <Ionicons name={showPassword ? 'eye-outline' : 'eye-off-outline'} size={18} color={theme.colors.textSecondary} />
            </TouchableOpacity>
          </View>

          {error ? (
            <View style={[styles.errorBox, { backgroundColor: theme.colors.danger + '15', borderColor: theme.colors.danger }]}>
              <Ionicons name="alert-circle-outline" size={16} color={theme.colors.danger} />
              <Text style={[theme.typography.body, { color: theme.colors.danger, marginLeft: 8, flex: 1 }]}>
                {error}
              </Text>
            </View>
          ) : null}

          <TouchableOpacity
            onPress={handleSignIn}
            disabled={loading}
            style={[styles.button, { backgroundColor: theme.colors.brand, opacity: loading ? 0.6 : 1 }]}
          >
            {loading ? (
              <ActivityIndicator color={theme.colors.brandOn} />
            ) : (
              <Text style={[theme.typography.bodyStrong, { color: theme.colors.brandOn }]}>Sign in</Text>
            )}
          </TouchableOpacity>

          <View style={styles.demoBox}>
            <Text style={[theme.typography.caption, { color: theme.colors.textSecondary, textAlign: 'center' }]}>
              Demo credentials (pre-filled):
            </Text>
            <Text style={[theme.typography.caption, { color: theme.colors.textSecondary, marginTop: 6, textAlign: 'center' }]}>
              student@example.com / password
            </Text>
            <Text style={[theme.typography.caption, { color: theme.colors.textSecondary, marginTop: 10, textAlign: 'center' }]}>
              New learner demo (no purchases yet):
            </Text>
            <Text style={[theme.typography.caption, { color: theme.colors.textSecondary, marginTop: 6, textAlign: 'center' }]}>
              newlearner@example.com / password
            </Text>
          </View>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 1, justifyContent: 'center', paddingVertical: 32 },
  logoWrap: { alignItems: 'center', marginBottom: 48 },
  logoBg: { width: 80, height: 80, borderRadius: 40, alignItems: 'center', justifyContent: 'center' },
  form: { paddingHorizontal: 20 },
  input: { paddingHorizontal: 14, paddingVertical: 12, borderRadius: 10, borderWidth: 1, fontSize: 14 },
  passwordWrap: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, borderRadius: 10, borderWidth: 1, gap: 10 },
  passwordInput: { flex: 1, paddingVertical: 12, fontSize: 14 },
  errorBox: { flexDirection: 'row', alignItems: 'center', marginTop: 16, padding: 12, borderRadius: 10, borderWidth: 1 },
  button: { paddingVertical: 16, borderRadius: 999, alignItems: 'center', justifyContent: 'center', marginTop: 24 },
  demoBox: { marginTop: 28, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 10, backgroundColor: 'rgba(0,0,0,0.02)' },
});
