import React, { useState, useEffect } from 'react';
import { View, StyleSheet, KeyboardAvoidingView, ScrollView } from 'react-native';
import { Text, TextInput, Button, HelperText } from 'react-native-paper';
import { router } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { supabase } from '../src/lib/supabase';

export default function ResetPasswordScreen() {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [ready, setReady] = useState(false);

  // Supabase emits PASSWORD_RECOVERY once it has exchanged the token from the deep link.
  // We wait for that before allowing the form to submit.
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        setReady(true);
      }
    });
    return () => subscription.unsubscribe();
  }, []);

  async function handleUpdate() {
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const { error: supaErr } = await supabase.auth.updateUser({ password });
      if (supaErr) {
        setError(supaErr.message);
      } else {
        setDone(true);
      }
    } catch (e: any) {
      setError(e?.message ?? 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  if (done) {
    return (
      <View style={styles.confirmContainer}>
        <MaterialCommunityIcons name="check-circle-outline" size={72} color="#2E7D32" />
        <Text variant="headlineSmall" style={styles.confirmTitle}>Password updated</Text>
        <Text variant="bodyMedium" style={styles.confirmBody}>
          Your password has been changed. You can now sign in with your new password.
        </Text>
        <Button mode="contained" style={styles.confirmButton} onPress={() => router.replace('/sign-in')}>
          Go to Sign In
        </Button>
      </View>
    );
  }

  if (!ready) {
    return (
      <View style={styles.confirmContainer}>
        <MaterialCommunityIcons name="lock-clock" size={64} color="#6B9B6E" />
        <Text variant="bodyMedium" style={styles.confirmBody}>Verifying reset link…</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.flex}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <MaterialCommunityIcons name="lock-reset" size={64} color="#2E7D32" />
          <Text variant="headlineMedium" style={styles.title}>New Password</Text>
          <Text variant="bodyMedium" style={styles.subtitle}>Choose a new password for your account.</Text>
        </View>

        <View style={styles.form}>
          <TextInput
            label="New Password"
            value={password}
            onChangeText={setPassword}
            secureTextEntry={!showPassword}
            mode="outlined"
            style={styles.input}
            left={<TextInput.Icon icon="lock" />}
            right={
              <TextInput.Icon
                icon={showPassword ? 'eye-off' : 'eye'}
                onPress={() => setShowPassword(v => !v)}
              />
            }
          />
          <TextInput
            label="Confirm Password"
            value={confirm}
            onChangeText={setConfirm}
            secureTextEntry={!showPassword}
            mode="outlined"
            style={styles.input}
            left={<TextInput.Icon icon="lock-check" />}
          />
          {error ? <HelperText type="error" visible>{error}</HelperText> : null}
          <Button
            mode="contained"
            onPress={handleUpdate}
            loading={loading}
            disabled={loading}
            style={styles.button}
            contentStyle={styles.buttonContent}
          >
            Update Password
          </Button>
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
  confirmButton: { marginTop: 8, width: '100%' },
});
