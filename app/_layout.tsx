import React, { useEffect } from 'react';
import { PaperProvider } from 'react-native-paper';
import { Stack, router, useSegments } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StatusBar } from 'expo-status-bar';
import { View, ActivityIndicator } from 'react-native';
import { AuthProvider, useAuth } from '../src/providers/AuthProvider';
import { PushNotificationProvider } from '../src/providers/PushNotificationProvider';
import { theme } from '../src/constants/theme';

// Inner component so it can use useAuth (which requires AuthProvider above it)
function RootNavigator() {
  const { session, isLoading, isDemo } = useAuth();
  const segments = useSegments();

  useEffect(() => {
    if (isLoading) return;

    const inAuthGroup = segments[0] === '(app)';
    const inResetFlow = segments[0] === 'reset-password';
    const isAuthed = !!session || isDemo;

    if (isAuthed && !inAuthGroup && !inResetFlow) {
      router.replace('/(app)/(tabs)');
    } else if (!isAuthed && inAuthGroup) {
      router.replace('/sign-in');
    }
  }, [session, isDemo, isLoading, segments]);

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F1F8E9' }}>
        <ActivityIndicator size="large" color="#2E7D32" />
      </View>
    );
  }

  return (
    <PushNotificationProvider>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="sign-in" />
        <Stack.Screen name="sign-up" />
        <Stack.Screen name="forgot-password" />
        <Stack.Screen name="reset-password" />
        <Stack.Screen name="(app)" />
      </Stack>
    </PushNotificationProvider>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <PaperProvider theme={theme}>
        <AuthProvider>
          <StatusBar style="dark" />
          <RootNavigator />
        </AuthProvider>
      </PaperProvider>
    </GestureHandlerRootView>
  );
}
