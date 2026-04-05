import React, { useState } from 'react';
import { View, StyleSheet, KeyboardAvoidingView, ScrollView } from 'react-native';
import { Text, TextInput, Button, HelperText } from 'react-native-paper';
import { Link } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { supabase } from '../src/lib/supabase';

export default function ForgotPasswordScreen() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  async function handleReset() {
    const trimmed = email.trim().toLowerCase();
    if (!trimmed) {
      setError('Please enter your email address.');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const { error: supaErr } = await supabase.auth.resetPasswordForEmail(trimmed, {
        redirectTo: 'walkaboutscorecard://reset-password',
      });
      if (supaErr) {
        setError(supaErr.message);
      } else {
        setSent(true);
      }
    } catch (e: any) {
      setError(e?.message ?? 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  if (sent) {
    return (
      <View style={styles.confirmContainer}>
        <MaterialCommunityIcons name="email-check-outline" size={72} color="#2E7D32" />
        <Text variant="headlineSmall" style={styles.confirmTitle}>Check your email</Text>
        <Text variant="bodyMedium" style={styles.confirmBody}>
          If an account exists for{'\n'}
          <Text style={styles.confirmEmail}>{email.trim()}</Text>
          {'\n\n'}we've sent a password reset link. Check your inbox and follow the instructions.
        </Text>
        <Link href="/sign-in" asChild>
          <Button mode="contained" style={styles.confirmButton}>Back to Sign In</Button>
        </Link>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.flex}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <MaterialCommunityIcons name="lock-reset" size={64} color="#2E7D32" />
          <Text variant="headlineMedium" style={styles.title}>Reset Password</Text>
          <Text variant="bodyMedium" style={styles.subtitle}>
            Enter your email and we'll send you a reset link.
          </Text>
        </View>

        <View style={styles.form}>
          <TextInput
            label="Email"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            mode="outlined"
            style={styles.input}
            left={<TextInput.Icon icon="email" />}
          />
          {error ? <HelperText type="error" visible>{error}</HelperText> : null}
          <Button
            mode="contained"
            onPress={handleReset}
            loading={loading}
            disabled={loading}
            style={styles.button}
            contentStyle={styles.buttonContent}
          >
            Send Reset Link
          </Button>
        </View>

        <View style={styles.footer}>
          <Text variant="bodyMedium" style={styles.footerText}>Remember your password? </Text>
          <Link href="/sign-in" asChild>
            <Text variant="bodyMedium" style={styles.link}>Sign In</Text>
          </Link>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: '#F1F8E9' },
  container: { flexGrow: 1, padding: 24, justifyContent: 'center', paddingBottom: 48 },
  header: { alignItems: 'center', marginBottom: 40, gap: 8 },
  title: { color: '#1B5E20', fontWeight: '700', textAlign: 'center' },
  subtitle: { color: '#6B9B6E', textAlign: 'center' },
  form: { gap: 8 },
  input: { backgroundColor: '#FFFFFF' },
  button: { marginTop: 8 },
  buttonContent: { paddingVertical: 6 },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: 32, flexWrap: 'wrap' },
  footerText: { color: '#6B9B6E' },
  link: { color: '#2E7D32', fontWeight: '600' },
  // Confirmation screen
  confirmContainer: {
    flex: 1,
    backgroundColor: '#F1F8E9',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    gap: 16,
  },
  confirmTitle: { color: '#1B5E20', fontWeight: '700', textAlign: 'center' },
  confirmBody: { color: '#3D5E40', textAlign: 'center', lineHeight: 24 },
  confirmEmail: { color: '#1B5E20', fontWeight: '700' },
  confirmButton: { marginTop: 8, width: '100%' },
});
