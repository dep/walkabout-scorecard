import React from 'react';
import { Stack } from 'expo-router';

export default function AppLayout() {
  return (
    <Stack screenOptions={{ 
      headerShown: false,
      headerBackTitle: '',
    }}>
      <Stack.Screen name="(tabs)" options={{ headerBackTitle: '' }} />
      <Stack.Screen
        name="match/select-course"
        options={{ 
          headerShown: true, 
          title: 'Select Course', 
          headerTintColor: '#2E7D32',
          headerBackTitle: '',
        }}
      />
      <Stack.Screen
        name="match/select-players"
        options={{ 
          headerShown: true, 
          title: 'Select Players', 
          headerTintColor: '#2E7D32',
          headerBackTitle: '',
        }}
      />
      <Stack.Screen
        name="match/score-entry"
        options={{ 
          headerShown: true, 
          title: 'Enter Scores', 
          headerTintColor: '#2E7D32',
          headerBackTitle: '',
        }}
      />
      <Stack.Screen
        name="match/[id]"
        options={{ 
          headerShown: true, 
          title: 'Match Details', 
          headerTintColor: '#2E7D32',
          headerBackTitle: '',
        }}
      />
      <Stack.Screen
        name="friend/[id]"
        options={{ 
          headerShown: true, 
          title: 'Friend', 
          headerTintColor: '#2E7D32',
          headerBackTitle: '',
        }}
      />
    </Stack>
  );
}
