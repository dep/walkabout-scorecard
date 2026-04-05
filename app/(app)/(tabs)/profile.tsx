import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, Alert } from 'react-native';
import { Text, Button, Avatar, Divider, List, Dialog, Portal, TextInput } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useAuth } from '../../../src/providers/AuthProvider';
import { usePlayerStats } from '../../../src/hooks/useLeaderboard';
import { useBestScores } from '../../../src/hooks/useLeaderboard';
import { StatCard } from '../../../src/components/StatCard';
import { formatRelativeToPar } from '../../../src/utils/scoring';
import { supabase } from '../../../src/lib/supabase';

export default function ProfileTab() {
  const { profile, signOut, refreshProfile, deleteAccount, isDemo } = useAuth();
  const { stats } = usePlayerStats();
  const { bestScores } = useBestScores();
  const [editVisible, setEditVisible] = useState(false);
  const [displayName, setDisplayName] = useState(profile?.display_name ?? '');
  const [saving, setSaving] = useState(false);
  const [deleteVisible, setDeleteVisible] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deleting, setDeleting] = useState(false);

  const winRate = stats && stats.total_matches > 0
    ? Math.round((stats.total_wins / stats.total_matches) * 100)
    : 0;

  async function saveDisplayName() {
    setSaving(true);
    await supabase.from('profiles').update({ display_name: displayName, updated_at: new Date().toISOString() }).eq('id', profile!.id);
    await refreshProfile();
    setSaving(false);
    setEditVisible(false);
  }

  const top3 = bestScores.slice(0, 3);

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Avatar + name */}
        <View style={styles.profileHeader}>
          <Avatar.Text
            size={72}
            label={(profile?.username ?? 'U').slice(0, 2).toUpperCase()}
            style={styles.avatar}
            labelStyle={styles.avatarLabel}
          />
          <Text variant="headlineSmall" style={styles.displayName}>
            {profile?.display_name ?? profile?.username ?? ''}
          </Text>
          <Text variant="bodyMedium" style={styles.username}>@{profile?.username ?? ''}</Text>
          {!isDemo && (
            <Button
              mode="text"
              compact
              icon="pencil"
              onPress={() => { setDisplayName(profile?.display_name ?? ''); setEditVisible(true); }}
              textColor="#2E7D32"
            >
              Edit Name
            </Button>
          )}
        </View>

        <Divider style={styles.divider} />

        {/* Stats row */}
        <View style={styles.statsRow}>
          <StatCard label="Matches" value={stats?.total_matches ?? 0} icon="golf" />
          <StatCard label="Wins" value={stats?.total_wins ?? 0} icon="trophy" color="#FF8F00" />
          <StatCard label="Win Rate" value={`${winRate}%`} icon="percent" color="#1565C0" />
        </View>

        {/* Best scores */}
        {top3.length > 0 && (
          <>
            <Text variant="labelMedium" style={styles.sectionLabel}>PERSONAL BESTS</Text>
            {top3.map(s => (
              <List.Item
                key={`${s.course_id}-${s.difficulty}`}
                title={s.course_name}
                description={`${s.difficulty === 'hard' ? 'Hard' : 'Easy'} · ${s.times_played} round${s.times_played !== 1 ? 's' : ''}`}
                right={() => (
                  <Text variant="titleMedium" style={{ alignSelf: 'center', color: s.best_relative_to_par <= 0 ? '#2E7D32' : '#D32F2F', fontWeight: '700' }}>
                    {formatRelativeToPar(s.best_relative_to_par)}
                  </Text>
                )}
                style={styles.listItem}
              />
            ))}
          </>
        )}

        <Divider style={styles.divider} />

        {isDemo ? (
          <>
            <Text variant="bodySmall" style={styles.demoNote}>
              You're in demo mode. Sign up for a free account to save matches and track your stats.
            </Text>
            <Button
              mode="contained"
              icon="account-plus"
              onPress={async () => { await signOut(); router.replace('/sign-up'); }}
              style={styles.signOutBtn}
            >
              Exit Demo & Sign Up
            </Button>
          </>
        ) : (
          <>
            <Button
              mode="outlined"
              icon="logout"
              onPress={signOut}
              style={styles.signOutBtn}
              textColor="#D32F2F"
            >
              Sign Out
            </Button>

            <Divider style={styles.divider} />

            <Button
              mode="text"
              icon="delete-forever"
              onPress={() => setDeleteVisible(true)}
              style={styles.deleteBtn}
              textColor="#B71C1C"
            >
              Delete Account
            </Button>
          </>
        )}
      </ScrollView>

      {/* Edit name dialog */}
      <Portal>
        <Dialog visible={editVisible} onDismiss={() => setEditVisible(false)}>
          <Dialog.Title>Edit Display Name</Dialog.Title>
          <Dialog.Content>
            <TextInput
              label="Display Name"
              value={displayName}
              onChangeText={setDisplayName}
              mode="outlined"
            />
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setEditVisible(false)}>Cancel</Button>
            <Button onPress={saveDisplayName} loading={saving}>Save</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>

      {/* Delete account dialog */}
      <Portal>
        <Dialog visible={deleteVisible} onDismiss={() => { setDeleteVisible(false); setDeleteConfirmText(''); }}>
          <Dialog.Title style={{ color: '#B71C1C' }}>Delete Account</Dialog.Title>
          <Dialog.Content>
            <Text variant="bodyMedium" style={{ marginBottom: 12 }}>
              This will permanently delete your account and all associated data, including:
            </Text>
            <Text variant="bodySmall" style={{ marginBottom: 8 }}>• Your profile and username</Text>
            <Text variant="bodySmall" style={{ marginBottom: 8 }}>• Match history and scores</Text>
            <Text variant="bodySmall" style={{ marginBottom: 16 }}>• Friend connections</Text>
            <Text variant="bodyMedium" style={{ marginBottom: 8, fontWeight: '600' }}>
              This action cannot be undone.
            </Text>
            <TextInput
              label="Type DELETE to confirm"
              value={deleteConfirmText}
              onChangeText={setDeleteConfirmText}
              mode="outlined"
              autoCapitalize="characters"
              style={{ marginTop: 8 }}
            />
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => { setDeleteVisible(false); setDeleteConfirmText(''); }}>Cancel</Button>
            <Button
              onPress={async () => {
                if (deleteConfirmText !== 'DELETE') {
                  Alert.alert('Confirmation Required', 'Please type DELETE to confirm account deletion.');
                  return;
                }
                setDeleting(true);
                const error = await deleteAccount();
                setDeleting(false);
                if (error) {
                  Alert.alert('Delete Failed', error);
                }
                // On success, auth state change will handle navigation
              }}
              loading={deleting}
              textColor="#B71C1C"
              disabled={deleteConfirmText !== 'DELETE'}
            >
              Delete
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F1F8E9' },
  scroll: { padding: 16, gap: 4 },
  profileHeader: { alignItems: 'center', gap: 4, paddingVertical: 16 },
  avatar: { backgroundColor: '#A5D6A7' },
  avatarLabel: { color: '#1B5E20', fontWeight: '700' },
  displayName: { color: '#1B5E20', fontWeight: '700' },
  username: { color: '#6B9B6E' },
  divider: { marginVertical: 16 },
  statsRow: { flexDirection: 'row', gap: 4 },
  sectionLabel: { color: '#6B9B6E', letterSpacing: 0.5, marginTop: 8, marginBottom: 4 },
  listItem: { backgroundColor: '#FFFFFF', marginVertical: 2, borderRadius: 8 },
  signOutBtn: { marginTop: 8, borderColor: '#D32F2F' },
  deleteBtn: { marginTop: 8 },
  demoNote: { color: '#6B9B6E', textAlign: 'center', marginBottom: 12, lineHeight: 18 },
});
