import React, { useState } from 'react';
import { FlatList, StyleSheet, View, RefreshControl } from 'react-native';
import { Text, Searchbar, Button, Divider, ActivityIndicator, Snackbar } from 'react-native-paper';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFriends } from '../../../src/hooks/useFriends';
import { FriendCard } from '../../../src/components/FriendCard';
import { EmptyState } from '../../../src/components/EmptyState';
import { Profile, Friendship } from '../../../src/types';

export default function FriendsTab() {
  const { friends, incoming, loading, refetch, sendRequest, respondToRequest, searchUsers } = useFriends();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Profile[]>([]);
  const [searching, setSearching] = useState(false);
  const [snack, setSnack] = useState('');

  async function handleSearch(text: string) {
    setQuery(text);
    if (text.length < 2) { setResults([]); return; }
    setSearching(true);
    const found = await searchUsers(text);
    setResults(found);
    setSearching(false);
  }

  async function handleSendRequest(userId: string, username: string) {
    const err = await sendRequest(userId);
    setSnack(err ? err : `Friend request sent to @${username}!`);
    setResults([]);
    setQuery('');
  }

  async function handleRespond(friendship: Friendship, accept: boolean) {
    await respondToRequest(friendship.id, accept);
    setSnack(accept ? 'Friend request accepted!' : 'Friend request declined.');
  }

  const showSearch = query.length > 0;

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <Searchbar
        placeholder="Search by username"
        value={query}
        onChangeText={handleSearch}
        style={styles.search}
        iconColor="#2E7D32"
      />

      {showSearch ? (
        <View style={styles.section}>
          <Text variant="labelMedium" style={styles.sectionLabel}>SEARCH RESULTS</Text>
          {searching && <ActivityIndicator color="#2E7D32" style={{ marginTop: 16 }} />}
          {!searching && results.length === 0 && query.length >= 2 && (
            <Text style={styles.noResults}>No users found for "{query}"</Text>
          )}
          {results.map(p => (
            <FriendCard
              key={p.id}
              profile={p}
              right={
                <Button
                  compact
                  mode="contained-tonal"
                  onPress={() => handleSendRequest(p.id, p.username)}
                  style={{ alignSelf: 'center' }}
                >
                  Add
                </Button>
              }
            />
          ))}
        </View>
      ) : (
        <FlatList
          data={friends}
          keyExtractor={f => f.id}
          refreshControl={<RefreshControl refreshing={loading} onRefresh={refetch} tintColor="#2E7D32" />}
          contentContainerStyle={friends.length === 0 && incoming.length === 0 ? styles.emptyContainer : styles.list}
          ListHeaderComponent={
            incoming.length > 0 ? (
              <View style={styles.section}>
                <Text variant="labelMedium" style={styles.sectionLabel}>FRIEND REQUESTS</Text>
                {incoming.map((f) => (
                  <View key={f.id}>
                    <FriendCard
                      profile={f.requester!}
                      right={
                        <View style={styles.requestButtons}>
                          <Button compact mode="contained" onPress={() => handleRespond(f, true)} style={styles.acceptBtn}>
                            Accept
                          </Button>
                          <Button compact mode="outlined" onPress={() => handleRespond(f, false)}>
                            Decline
                          </Button>
                        </View>
                      }
                    />
                  </View>
                ))}
                <Divider style={styles.divider} />
                <Text variant="labelMedium" style={styles.sectionLabel}>FRIENDS</Text>
              </View>
            ) : null
          }
          renderItem={({ item }) => (
            <FriendCard
              profile={item}
              onPress={() => router.push(`/(app)/friend/${item.id}`)}
            />
          )}
          ListEmptyComponent={
            !loading && incoming.length === 0 ? (
              <EmptyState
                icon="account-group"
                title="No friends yet"
                subtitle="Search for players by username to add them."
              />
            ) : null
          }
        />
      )}

      <Snackbar visible={!!snack} onDismiss={() => setSnack('')} duration={3000}>
        {snack}
      </Snackbar>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F1F8E9' },
  search: { margin: 16, backgroundColor: '#FFFFFF' },
  section: { paddingHorizontal: 16 },
  sectionLabel: { color: '#6B9B6E', marginBottom: 8, letterSpacing: 0.5 },
  noResults: { color: '#6B9B6E', paddingVertical: 16, textAlign: 'center' },
  requestButtons: { flexDirection: 'row', gap: 8, alignSelf: 'center' },
  acceptBtn: {},
  divider: { marginVertical: 16 },
  list: { paddingBottom: 24 },
  emptyContainer: { flex: 1 },
});
