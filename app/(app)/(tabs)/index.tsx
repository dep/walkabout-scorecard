import React, { useCallback } from 'react';
import { ScrollView, StyleSheet, View, RefreshControl } from 'react-native';
import { Text, Button, Divider } from 'react-native-paper';
import { router, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../../src/providers/AuthProvider';
import { useMatches } from '../../../src/hooks/useMatches';
import { usePlayerStats } from '../../../src/hooks/useLeaderboard';
import { MatchCard } from '../../../src/components/MatchCard';
import { StatCard } from '../../../src/components/StatCard';
import { EmptyState } from '../../../src/components/EmptyState';

export default function HomeTab() {
  const { profile } = useAuth();
  const { matches, loading: matchesLoading, refetch: refetchMatches } = useMatches(25);
  const { stats, loading: statsLoading, refetch: refetchStats } = usePlayerStats();

  const isLoading = matchesLoading || statsLoading;

  // Win rate = wins / (matches that had a winner: total - solo - ties)
  const competitiveMatches = stats
    ? stats.total_matches - stats.solo_matches - (stats.total_ties ?? 0)
    : 0;
  const winRate = competitiveMatches > 0
    ? Math.round((stats!.total_wins / competitiveMatches) * 100)
    : 0;

  const handleRefresh = () => {
    refetchMatches();
    refetchStats();
  };

  // Refresh data when screen comes into focus (e.g., after saving a match)
  useFocusEffect(
    useCallback(() => {
      refetchMatches();
      refetchStats();
    }, [refetchMatches, refetchStats])
  );

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={isLoading} onRefresh={handleRefresh} tintColor="#2E7D32" />}
      >
        {/* Greeting */}
        <View style={styles.greeting}>
          <Text variant="headlineSmall" style={styles.greetingText}>
            Hey, {profile?.display_name ?? profile?.username ?? 'Player'} ⛳
          </Text>
          <Text variant="bodyMedium" style={styles.greetingSubtitle}>
            Ready for a round?
          </Text>
        </View>

        {/* Quick action */}
        <Button
          mode="contained"
          icon="plus"
          onPress={() => router.push('/(app)/match/select-course')}
          style={styles.ctaButton}
          contentStyle={styles.ctaContent}
        >
          Start New Match
        </Button>

        {/* Stats */}
        <Text variant="labelMedium" style={styles.sectionLabel}>YOUR STATS</Text>
        <View style={styles.statsRow}>
          <StatCard
            label="Matches"
            value={stats?.total_matches ?? 0}
            icon="golf"
            onPress={() => router.push('/(app)/(tabs)/history')}
          />
          <StatCard
            label="Wins"
            value={stats?.total_wins ?? 0}
            icon="trophy"
            color="#FF8F00"
            onPress={() => router.push({ pathname: '/(app)/(tabs)/history', params: { filter: 'wins' } })}
          />
          <StatCard
            label="Ties"
            value={stats?.total_ties ?? 0}
            icon="handshake"
            color="#FF9800"
            onPress={() => router.push({ pathname: '/(app)/(tabs)/history', params: { filter: 'ties' } })}
          />
          <StatCard label="Win Rate" value={`${winRate}%`} icon="percent" color="#1565C0" />
        </View>

        <Divider style={styles.divider} />

        {/* Recent matches */}
        <View style={styles.sectionHeader}>
          <Text variant="labelMedium" style={styles.sectionLabel}>RECENT MATCHES</Text>
          {matches.length > 0 && (
            <Button compact mode="text" onPress={() => router.push('/(app)/(tabs)/history')} textColor="#2E7D32">
              See All
            </Button>
          )}
        </View>

        {matches.length === 0 && !isLoading ? (
          <EmptyState
            icon="golf"
            title="No matches yet"
            subtitle="Start your first match to see it here."
          />
        ) : (
          matches.map(m => (
            <MatchCard
              key={m.id}
              match={m}
              currentUserId={profile?.id ?? ''}
              onPress={() => router.push(`/(app)/match/${m.id}`)}
            />
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F1F8E9' },
  scroll: { padding: 16, paddingBottom: 32 },
  greeting: { marginBottom: 16 },
  greetingText: { color: '#1B5E20', fontWeight: '700' },
  greetingSubtitle: { color: '#6B9B6E', marginTop: 2 },
  ctaButton: { marginBottom: 24 },
  ctaContent: { paddingVertical: 6 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionLabel: { color: '#6B9B6E', letterSpacing: 0.5, marginBottom: 8 },
  statsRow: { flexDirection: 'row', gap: 4, marginBottom: 8, flexWrap: 'wrap', justifyContent: 'space-between' },
  divider: { marginVertical: 16 },
});
