import React, { useState } from 'react';
import { View, StyleSheet, KeyboardAvoidingView, ScrollView, Alert } from 'react-native';
import { Text, TextInput, Button, HelperText } from 'react-native-paper';
import { Link } from 'expo-router';
import { useAuth } from '../src/providers/AuthProvider';
import { MaterialCommunityIcons } from '@expo/vector-icons';

export default function SignInScreen() {
  const { signIn, enterDemoMode } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSignIn() {
    if (!email.trim() || !password) {
      const msg = 'Please enter your email and password.';
      setError(msg);
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const err = await signIn(email.trim().toLowerCase(), password);
      if (err) {
        setError(err);
        Alert.alert('Sign In Failed', err);
      }
      // If err is null, sign-in succeeded — onAuthStateChange will navigate us.
    } catch (e: any) {
      const msg = e?.message ?? 'Something went wrong. Please try again.';
      setError(msg);
      Alert.alert('Sign In Error', msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.flex}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <MaterialCommunityIcons name="golf" size={64} color="#2E7D32" />
          <Text variant="headlineMedium" style={styles.title}>Walkabout Scorecard</Text>
          <Text variant="bodyMedium" style={styles.subtitle}>Track your mini golf matches</Text>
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
          <TextInput
            label="Password"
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
          {error ? <HelperText type="error" visible>{error}</HelperText> : null}
          <Link href="/forgot-password" asChild>
            <Text variant="bodySmall" style={styles.forgotLink}>Forgot password?</Text>
          </Link>
          <Button
            mode="contained"
            onPress={handleSignIn}
            loading={loading}
            disabled={loading}
            style={styles.button}
            contentStyle={styles.buttonContent}
          >
            Sign In
          </Button>
        </View>

        <View style={styles.dividerRow}>
          <View style={styles.dividerLine} />
          <Text variant="bodySmall" style={styles.dividerText}>or</Text>
          <View style={styles.dividerLine} />
        </View>

        <Button
          mode="outlined"
          onPress={enterDemoMode}
          style={styles.demoButton}
          contentStyle={styles.buttonContent}
          textColor="#6B9B6E"
        >
          Try Demo
        </Button>

        <View style={styles.footer}>
          <Text variant="bodyMedium" style={styles.footerText}>Don't have an account? </Text>
          <Link href="/sign-up" asChild>
            <Text variant="bodyMedium" style={styles.link}>Sign Up</Text>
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
  demoButton: { marginTop: 4, borderColor: '#A5D6A7' },
  dividerRow: { flexDirection: 'row', alignItems: 'center', marginTop: 16, marginBottom: 4, gap: 8 },
  dividerLine: { flex: 1, height: 1, backgroundColor: '#C8E6C9' },
  dividerText: { color: '#6B9B6E' },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: 32, flexWrap: 'wrap' },
  footerText: { color: '#6B9B6E' },
  link: { color: '#2E7D32', fontWeight: '600' },
  forgotLink: { color: '#2E7D32', textAlign: 'right', marginTop: 2 },
});
