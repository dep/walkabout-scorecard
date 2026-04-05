import React, { useState } from 'react';
import { View, StyleSheet, KeyboardAvoidingView, ScrollView, Alert } from 'react-native';
import { Text, TextInput, Button, HelperText } from 'react-native-paper';
import { Link } from 'expo-router';
import { useAuth } from '../src/providers/AuthProvider';
import { MaterialCommunityIcons } from '@expo/vector-icons';

export default function SignUpScreen() {
  const { signUp } = useAuth();
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [needsConfirmation, setNeedsConfirmation] = useState(false);

  async function handleSignUp() {
    setError(null);
    if (!email.trim() || !username.trim() || !password || !confirm) {
      setError('Please fill in all fields.');
      return;
    }
    if (!/^[a-z0-9_]{3,20}$/i.test(username)) {
      setError('Username must be 3–20 characters: letters, numbers, and underscores only.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      const result = await signUp(email.trim().toLowerCase(), password, username.trim().toLowerCase());
      if (result.error) {
        setError(result.error);
        Alert.alert('Sign Up Failed', result.error);
      } else if (result.needsConfirmation) {
        setNeedsConfirmation(true);
      }
      // If neither: session created immediately, onAuthStateChange handles navigation.
    } catch (e: any) {
      const msg = e?.message ?? 'Something went wrong. Please try again.';
      setError(msg);
      Alert.alert('Sign Up Error', msg);
    } finally {
      setLoading(false);
    }
  }

  // Email confirmation pending screen
  if (needsConfirmation) {
    return (
      <View style={styles.confirmContainer}>
        <MaterialCommunityIcons name="email-check-outline" size={72} color="#2E7D32" />
        <Text variant="headlineSmall" style={styles.confirmTitle}>Check your email</Text>
        <Text variant="bodyMedium" style={styles.confirmBody}>
          We sent a confirmation link to{'\n'}
          <Text style={styles.confirmEmail}>{email}</Text>
          {'\n\n'}Click the link to activate your account, then come back and sign in.
        </Text>
        <Link href="/sign-in" asChild>
          <Button mode="contained" style={styles.confirmButton}>Go to Sign In</Button>
        </Link>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.flex}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <MaterialCommunityIcons name="golf" size={56} color="#2E7D32" />
          <Text variant="headlineSmall" style={styles.title}>Create Account</Text>
          <Text variant="bodyMedium" style={styles.subtitle}>Join Walkabout Scorecard</Text>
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
            label="Username"
            value={username}
            onChangeText={setUsername}
            autoCapitalize="none"
            mode="outlined"
            style={styles.input}
            left={<TextInput.Icon icon="at" />}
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
          <TextInput
            label="Confirm Password"
            value={confirm}
            onChangeText={setConfirm}
            secureTextEntry={!showPassword}
            mode="outlined"
            style={styles.input}
            left={<TextInput.Icon icon="lock-check" />}
          />
          {error && <HelperText type="error" visible>{error}</HelperText>}
          <Button
            mode="contained"
            onPress={handleSignUp}
            loading={loading}
            disabled={loading}
            style={styles.button}
            contentStyle={styles.buttonContent}
          >
            Create Account
          </Button>
        </View>

        <View style={styles.footer}>
          <Text variant="bodyMedium" style={styles.footerText}>Already have an account? </Text>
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
  header: { alignItems: 'center', marginBottom: 32, gap: 8 },
  title: { color: '#1B5E20', fontWeight: '700' },
  subtitle: { color: '#6B9B6E' },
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
