import React, { useMemo, useState, useRef, useEffect, useCallback } from 'react';
import { FlatList, StyleSheet, View, RefreshControl, Alert, TouchableOpacity } from 'react-native';
import { Text, Chip, Searchbar } from 'react-native-paper';
import { router, useLocalSearchParams, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Swipeable } from 'react-native-gesture-handler';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useMatches, deleteMatch } from '../../../src/hooks/useMatches';
import { useAuth } from '../../../src/providers/AuthProvider';
import { MatchCard } from '../../../src/components/MatchCard';
import { EmptyState } from '../../../src/components/EmptyState';
import { Match } from '../../../src/types';

type Filter = 'all' | 'solo' | 'multi' | 'wins' | 'ties' | 'losses';

const TYPE_FILTERS: Filter[] = ['all', 'solo', 'multi'];
const RESULT_FILTERS: Filter[] = ['wins', 'ties', 'losses'];

const FILTER_CONFIG: Record<Filter, { label: string; icon: string; color: string }> = {
  all: { label: 'All', icon: 'filter-variant', color: '#2E7D32' },
  solo: { label: 'Solo', icon: 'account', color: '#2E7D32' },
  multi: { label: 'Friends', icon: 'account-group', color: '#2E7D32' },
  wins: { label: 'Wins', icon: 'trophy', color: '#4CAF50' },
  ties: { label: 'Ties', icon: 'handshake', color: '#FF9800' },
  losses: { label: 'Losses', icon: 'emoticon-sad', color: '#F44336' },
};

export default function HistoryTab() {
  const { user, profile, isDemo } = useAuth();
  const currentUserId = profile?.id ?? user?.id;
  const { matches, loading, refetch } = useMatches();
  const params = useLocalSearchParams<{ filter?: string }>();
  const [filter, setFilter] = useState<Filter>('all');
  const [search, setSearch] = useState('');
  const [deletingIds, setDeletingIds] = useState<Set<string>>(new Set());
  const swipeableRefs = useRef<Map<string, Swipeable>>(new Map());

  // Handle initial filter from query params
  useEffect(() => {
    if (params.filter && ['wins', 'ties', 'all', 'solo', 'multi', 'losses'].includes(params.filter)) {
      setFilter(params.filter as Filter);
    }
  }, [params.filter]);

  // Refresh matches when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      refetch();
    }, [refetch])
  );

  const filtered = useMemo(() => {
    if (!user && !isDemo) return [];
    let list = matches.filter(m => !deletingIds.has(m.id));

    // Apply filter type
    if (filter === 'solo') {
      list = list.filter(m => (m.participants?.length ?? 0) === 1);
    } else if (filter === 'multi') {
      list = list.filter(m => (m.participants?.length ?? 0) > 1);
    } else if (filter === 'wins') {
      list = list.filter(m => {
        if ((m.participants?.length ?? 0) === 1) return false; // Solo matches don't count
        const myParticipant = m.participants?.find(p => p.player_id === currentUserId);
        if (!myParticipant?.is_winner) return false;
        // Must be sole winner (not a tie)
        const winnerCount = m.participants?.filter(p => p.is_winner).length ?? 0;
        return winnerCount === 1;
      });
    } else if (filter === 'ties') {
      list = list.filter(m => {
        if ((m.participants?.length ?? 0) === 1) return false;
        const myParticipant = m.participants?.find(p => p.player_id === currentUserId);
        if (!myParticipant?.is_winner) return false;
        // Must have multiple winners
        const winnerCount = m.participants?.filter(p => p.is_winner).length ?? 0;
        return winnerCount > 1;
      });
    } else if (filter === 'losses') {
      list = list.filter(m => {
        if ((m.participants?.length ?? 0) === 1) return false;
        const myParticipant = m.participants?.find(p => p.player_id === currentUserId);
        return myParticipant && !myParticipant.is_winner;
      });
    }

    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(m => m.course?.name.toLowerCase().includes(q));
    }
    return list;
  }, [matches, filter, search, deletingIds, currentUserId]);

  function handleDelete(item: Match) {
    swipeableRefs.current.get(item.id)?.close();
    Alert.alert(
      'Delete Match',
      `Delete your round at ${item.course?.name ?? 'this course'}? This can't be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setDeletingIds(prev => new Set(prev).add(item.id));
            const error = await deleteMatch(item.id);
            if (error) {
              setDeletingIds(prev => { const s = new Set(prev); s.delete(item.id); return s; });
              Alert.alert('Error', error);
            }
          },
        },
      ]
    );
  }

  function renderRightActions(item: Match) {
    return (
      <TouchableOpacity
        style={styles.deleteAction}
        onPress={() => handleDelete(item)}
      >
        <MaterialCommunityIcons name="trash-can-outline" size={24} color="#fff" />
        <Text style={styles.deleteText}>Delete</Text>
      </TouchableOpacity>
    );
  }

  function renderMatch({ item }: { item: Match }) {
    if (isDemo) {
      return (
        <MatchCard
          match={item}
          currentUserId={currentUserId ?? ''}
          onPress={() => router.push(`/(app)/match/${item.id}`)}
        />
      );
    }
    return (
      <Swipeable
        ref={ref => {
          if (ref) swipeableRefs.current.set(item.id, ref);
          else swipeableRefs.current.delete(item.id);
        }}
        renderRightActions={() => renderRightActions(item)}
        rightThreshold={60}
        overshootRight={false}
      >
        <MatchCard
          match={item}
          currentUserId={currentUserId ?? ''}
          onPress={() => router.push(`/(app)/match/${item.id}`)}
        />
      </Swipeable>
    );
  }

  function renderFilterPill(f: Filter) {
    const config = FILTER_CONFIG[f];
    const isActive = filter === f;
    return (
      <TouchableOpacity
        key={f}
        onPress={() => setFilter(f)}
        style={[
          styles.filterPill,
          isActive && { backgroundColor: config.color },
        ]}
        activeOpacity={0.8}
      >
        <MaterialCommunityIcons
          name={config.icon as any}
          size={14}
          color={isActive ? '#FFFFFF' : config.color}
          style={styles.filterIcon}
        />
        <Text style={[styles.filterText, isActive && styles.filterTextActive]}>
          {config.label}
        </Text>
      </TouchableOpacity>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      {/* Filter Section */}
      <View style={styles.filterSection}>
        <Text style={styles.filterLabel}>Match Type</Text>
        <View style={styles.filterRow}>
          {TYPE_FILTERS.map(renderFilterPill)}
        </View>

        <Text style={[styles.filterLabel, styles.resultLabel]}>Results</Text>
        <View style={styles.filterRow}>
          {RESULT_FILTERS.map(renderFilterPill)}
        </View>
      </View>

      <Searchbar
        placeholder="Search by course"
        value={search}
        onChangeText={setSearch}
        style={styles.search}
        iconColor="#2E7D32"
      />
      <FlatList
        data={filtered}
        keyExtractor={m => m.id}
        renderItem={renderMatch}
        contentContainerStyle={filtered.length === 0 ? styles.emptyContainer : styles.list}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={refetch} tintColor="#2E7D32" />}
        ListEmptyComponent={
          !loading ? (
            <EmptyState
              icon={filter === 'wins' ? 'trophy' : filter === 'ties' ? 'handshake' : filter === 'losses' ? 'emoticon-sad' : 'golf'}
              title={
                filter === 'wins' ? 'No wins yet' :
                filter === 'ties' ? 'No ties yet' :
                filter === 'losses' ? 'No losses (nice!)' :
                filter === 'solo' ? 'No solo matches' :
                'No matches yet'
              }
              subtitle={
                filter === 'wins' ? 'Win some matches to see them here.' :
                filter === 'ties' ? 'Tie some matches to see them here.' :
                filter === 'losses' ? 'Keep up the good work!' :
                'Complete a match to see it here.'
              }
            />
          ) : null
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F1F8E9' },
  filterSection: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 8,
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  filterLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#6B9B6E',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  resultLabel: {
    marginTop: 12,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  filterPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#F1F8E9',
    borderWidth: 1,
    borderColor: '#E8F5E9',
  },
  filterIcon: {
    marginRight: 4,
  },
  filterText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#2E7D32',
  },
  filterTextActive: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  search: { marginHorizontal: 16, marginVertical: 8, backgroundColor: '#FFFFFF' },
  list: { paddingBottom: 24 },
  emptyContainer: { flex: 1 },
  deleteAction: {
    backgroundColor: '#D32F2F',
    justifyContent: 'center',
    alignItems: 'center',
    width: 80,
    marginVertical: 6,
    marginRight: 16,
    borderRadius: 12,
    gap: 4,
  },
  deleteText: { color: '#fff', fontSize: 11, fontWeight: '600' },
});
