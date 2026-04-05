import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Card, Text } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';

interface Props {
  label: string;
  value: string | number;
  icon: string;
  color?: string;
  onPress?: () => void;
}

export function StatCard({ label, value, icon, color = '#2E7D32', onPress }: Props) {
  return (
    <Card style={styles.card} mode="elevated" onPress={onPress}>
      <Card.Content style={styles.content}>
        <MaterialCommunityIcons name={icon as any} size={28} color={color} />
        <Text variant="headlineMedium" style={[styles.value, { color }]}>{value}</Text>
        <Text variant="bodySmall" style={styles.label}>{label}</Text>
      </Card.Content>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, minWidth: 80, margin: 2 },
  content: { alignItems: 'center', gap: 4, paddingVertical: 12, paddingHorizontal: 4 },
  value: { fontWeight: '700', fontSize: 22 },
  label: { color: '#6B9B6E', textAlign: 'center', fontSize: 12 },
});
