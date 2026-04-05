import React from 'react';
import { Tabs, router } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';

function TabIcon({ name, color, size }: { name: string; color: string; size: number }) {
  return <MaterialCommunityIcons name={name as any} size={size} color={color} />;
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: '#2E7D32',
        tabBarInactiveTintColor: '#6B9B6E',
        tabBarStyle: { backgroundColor: '#FFFFFF', borderTopColor: '#DCE9DC' },
        headerStyle: { backgroundColor: '#FFFFFF' },
        headerTintColor: '#1B5E20',
        headerTitleStyle: { fontWeight: '600' },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ color, size }) => <TabIcon name="home" color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="new-match"
        options={{
          title: 'New Match',
          tabBarIcon: ({ color, size }) => <TabIcon name="plus-circle" color={color} size={size} />,
        }}
        listeners={{
          tabPress: (e) => {
            // Prevent default tab navigation
            e.preventDefault();
            // Navigate directly to course selection
            router.push('/(app)/match/select-course');
          },
        }}
      />
      <Tabs.Screen
        name="history"
        options={{
          title: 'History',
          tabBarIcon: ({ color, size }) => <TabIcon name="clock-outline" color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="friends"
        options={{
          title: 'Friends',
          tabBarIcon: ({ color, size }) => <TabIcon name="account-group" color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ color, size }) => <TabIcon name="account-circle" color={color} size={size} />,
        }}
      />
    </Tabs>
  );
}
