import React, { useEffect, useState, useCallback } from 'react';
import { ScrollView, StyleSheet, View, ActivityIndicator } from 'react-native';
import { Text, Avatar, Divider, Button, Dialog, Portal, Snackbar } from 'react-native-paper';
import { useLocalSearchParams, router, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { supabase } from '../../../src/lib/supabase';
import { useAuth } from '../../../src/providers/AuthProvider';
import { useFriends } from '../../../src/hooks/useFriends';
import { useHeadToHead } from '../../../src/hooks/useLeaderboard';
import { useMatches } from '../../../src/hooks/useMatches';
import { Profile } from '../../../src/types';
import { MatchCard } from '../../../src/components/MatchCard';
import { formatRelativeToPar } from '../../../src/utils/scoring';

export default function FriendDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const { removeFriend } = useFriends();
  const { record, loading: recordLoading } = useHeadToHead(id ?? null);
  const { matches, loading: matchesLoading } = useMatches(100);

  const [friend, setFriend] = useState<Profile | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [confirmVisible, setConfirmVisible] = useState(false);
  const [snack, setSnack] = useState('');

  useEffect(() => {
    if (id) {
      supabase.from('profiles').select('*').eq('id', id).single().then(({ data }) => {
        setFriend(data as Profile);
        setLoadingProfile(false);
      });
    }
  }, [id]);

  // Refresh matches when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      // matches are automatically refreshed by useMatches hook via focus effect
      // but we could add additional refresh logic here if needed
    }, [])
  );

  const sharedMatches = matches.filter(m =>
    m.participants?.some(p => p.player_id === id) &&
    m.participants?.some(p => p.player_id === user?.id)
  );

  async function handleRemove() {
    if (!id) return;
    await removeFriend(id);
    setConfirmVisible(false);
    router.back();
  }

  if (loadingProfile) {
    return <View style={styles.center}><ActivityIndicator size="large" color="#2E7D32" /></View>;
  }

  if (!friend) {
    return <View style={styles.center}><Text>User not found.</Text></View>;
  }

  const totalMatches = record ? Number(record.total_matches) : 0;

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Profile */}
        <View style={styles.profileSection}>
          <Avatar.Text
            size={64}
            label={friend.username.slice(0, 2).toUpperCase()}
            style={styles.avatar}
            labelStyle={styles.avatarLabel}
          />
          <Text variant="titleLarge" style={styles.displayName}>
            {friend.display_name ?? friend.username}
          </Text>
          <Text variant="bodyMedium" style={styles.username}>@{friend.username}</Text>
        </View>

        <Divider style={styles.divider} />

        {/* Head to head */}
        <Text variant="labelMedium" style={styles.sectionLabel}>HEAD TO HEAD</Text>
        {recordLoading ? (
          <ActivityIndicator color="#2E7D32" style={{ marginVertical: 16 }} />
        ) : totalMatches === 0 ? (
          <Text style={styles.noMatches}>No shared matches yet. Play a round together!</Text>
        ) : (
          <View style={styles.h2hRow}>
            <View style={styles.h2hStat}>
              <Text variant="headlineMedium" style={[styles.h2hNum, { color: '#2E7D32' }]}>
                {record?.player1_wins ?? 0}
              </Text>
              <Text variant="bodySmall" style={styles.h2hLabel}>Your Wins</Text>
            </View>
            <View style={styles.h2hStat}>
              <Text variant="headlineMedium" style={[styles.h2hNum, { color: '#6B9B6E' }]}>
                {record?.ties ?? 0}
              </Text>
              <Text variant="bodySmall" style={styles.h2hLabel}>Ties</Text>
            </View>
            <View style={styles.h2hStat}>
              <Text variant="headlineMedium" style={[styles.h2hNum, { color: '#D32F2F' }]}>
                {record?.player2_wins ?? 0}
              </Text>
              <Text variant="bodySmall" style={styles.h2hLabel}>Their Wins</Text>
            </View>
          </View>
        )}

        <Divider style={styles.divider} />

        {/* Shared match history */}
        <Text variant="labelMedium" style={styles.sectionLabel}>SHARED MATCHES ({sharedMatches.length})</Text>
        {sharedMatches.length === 0 ? (
          <Text style={styles.noMatches}>No shared matches found.</Text>
        ) : (
          sharedMatches.map(m => (
            <MatchCard
              key={m.id}
              match={m}
              currentUserId={user?.id ?? ''}
              onPress={() => router.push(`/(app)/match/${m.id}`)}
            />
          ))
        )}

        <Divider style={styles.divider} />

        <Button
          mode="outlined"
          icon="account-remove"
          onPress={() => setConfirmVisible(true)}
          textColor="#D32F2F"
          style={styles.removeBtn}
        >
          Remove Friend
        </Button>
      </ScrollView>

      <Portal>
        <Dialog visible={confirmVisible} onDismiss={() => setConfirmVisible(false)}>
          <Dialog.Title>Remove Friend?</Dialog.Title>
          <Dialog.Content>
            <Text>Are you sure you want to remove @{friend.username} from your friends?</Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setConfirmVisible(false)}>Cancel</Button>
            <Button onPress={handleRemove} textColor="#D32F2F">Remove</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>

      <Snackbar visible={!!snack} onDismiss={() => setSnack('')} duration={3000}>
        {snack}
      </Snackbar>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F1F8E9' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  scroll: { padding: 16, paddingBottom: 32 },
  profileSection: { alignItems: 'center', gap: 8, paddingVertical: 16 },
  avatar: { backgroundColor: '#A5D6A7' },
  avatarLabel: { color: '#1B5E20', fontWeight: '700' },
  displayName: { color: '#1B5E20', fontWeight: '700' },
  username: { color: '#6B9B6E' },
  divider: { marginVertical: 16 },
  sectionLabel: { color: '#6B9B6E', letterSpacing: 0.5, marginBottom: 8 },
  h2hRow: { flexDirection: 'row', justifyContent: 'space-around', backgroundColor: '#FFFFFF', borderRadius: 12, padding: 16 },
  h2hStat: { alignItems: 'center', gap: 4 },
  h2hNum: { fontWeight: '700' },
  h2hLabel: { color: '#6B9B6E' },
  noMatches: { color: '#6B9B6E', textAlign: 'center', paddingVertical: 16 },
  removeBtn: { marginTop: 8, borderColor: '#D32F2F' },
});
