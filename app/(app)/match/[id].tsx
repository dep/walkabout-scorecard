import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View, ActivityIndicator, TouchableOpacity } from 'react-native';
import { Text, Chip, Divider } from 'react-native-paper';
import { useLocalSearchParams, router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getMatch } from '../../../src/hooks/useMatches';
import { useAuth } from '../../../src/providers/AuthProvider';
import { Match, MatchParticipant } from '../../../src/types';
import { formatDate } from '../../../src/utils/formatting';
import { formatRelativeToPar, getScoreColor } from '../../../src/utils/scoring';

export default function MatchDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user, profile, isDemo } = useAuth();
  const isDemoMatch = isDemo || (typeof id === 'string' && id.startsWith('demo-'));
  const currentUserId = profile?.id ?? user?.id;
  const [match, setMatch] = useState<Match | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id) {
      getMatch(id).then(m => { setMatch(m); setLoading(false); });
    }
  }, [id]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#2E7D32" />
      </View>
    );
  }

  if (!match) {
    return (
      <View style={styles.center}>
        <Text>Match not found.</Text>
      </View>
    );
  }

  const isSolo = (match.participants?.length ?? 0) === 1;
  const holePars = match.course?.hole_pars ?? Array(18).fill(3);

  function renderParticipant(p: MatchParticipant) {
    const isMe = p.player_id === currentUserId;
    const name = isMe ? 'Me' : (p.player?.display_name ?? p.player?.username ?? '?');

    return (
      <View key={p.id} style={[styles.participantCard, p.is_winner && styles.winnerCard]}>
        <View style={styles.participantHeader}>
          <Text variant="titleSmall" style={styles.playerName}>{name}</Text>
          {p.is_winner && !isSolo && <Chip compact style={styles.winnerChip} textStyle={styles.winnerChipText}>Winner</Chip>}
          <View style={styles.scoreSummary}>
            <Text variant="titleMedium" style={styles.totalScore}>{p.total_score}</Text>
            <Text style={[styles.relScore, { color: (p.score_relative_to_par ?? 0) <= 0 ? '#2E7D32' : '#D32F2F' }]}>
              {formatRelativeToPar(p.score_relative_to_par ?? 0)}
            </Text>
          </View>
        </View>

        {/* Hole-by-hole scores - only show if not in quick mode */}
        {match?.scoring_mode !== 'quick' && p.hole_scores && p.hole_scores.length > 0 && (
          <View style={styles.holeGrid}>
            {/* Front 9 */}
            <View style={styles.nineRow}>
              {p.hole_scores.filter(h => h.hole_number <= 9).sort((a, b) => a.hole_number - b.hole_number).map(h => (
                <View key={h.hole_number} style={styles.holeCell}>
                  <Text style={styles.holeNum}>{h.hole_number}</Text>
                  <Text style={[styles.holeScore, { color: getScoreColor(h.strokes, h.par) }]}>{h.strokes}</Text>
                  <Text style={styles.holePar}>{h.par}</Text>
                </View>
              ))}
            </View>
            {/* Back 9 */}
            <View style={styles.nineRow}>
              {p.hole_scores.filter(h => h.hole_number > 9).sort((a, b) => a.hole_number - b.hole_number).map(h => (
                <View key={h.hole_number} style={styles.holeCell}>
                  <Text style={styles.holeNum}>{h.hole_number}</Text>
                  <Text style={[styles.holeScore, { color: getScoreColor(h.strokes, h.par) }]}>{h.strokes}</Text>
                  <Text style={styles.holePar}>{h.par}</Text>
                </View>
              ))}
            </View>
          </View>
        )}
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Match info */}
        <View style={styles.matchInfo}>
          <Text variant="titleLarge" style={styles.courseName}>{match.course?.name}</Text>
          <Text variant="bodyMedium" style={styles.courseMeta}>
            {match.course?.difficulty === 'hard' ? 'Hard' : 'Easy'} · Par {match.course?.total_par} · {formatDate(match.played_at)}
          </Text>
          
          {/* Edit Button - hidden in demo mode */}
          {!isDemoMatch && (
            <TouchableOpacity
              style={styles.editButton}
              onPress={() => router.push(`/(app)/match/score-entry?matchId=${match.id}`)}
            >
              <Text style={styles.editButtonText}>Edit Match</Text>
            </TouchableOpacity>
          )}
        </View>

        <Divider style={styles.divider} />

        {/* Notes */}
        {match.notes && (
          <View style={styles.notesSection}>
            <Text variant="labelSmall" style={styles.notesLabel}>Notes</Text>
            <Text variant="bodyMedium" style={styles.notesText}>{match.notes}</Text>
          </View>
        )}

        {match.notes && <Divider style={styles.divider} />}

        {/* Scorecard legend - only show if not in quick mode */}
        {match?.scoring_mode !== 'quick' && (
          <View style={styles.legend}>
            <Text style={styles.legendLabel}>score  /  par</Text>
            <View style={styles.legendItems}>
              <Text style={[styles.legendItem, { color: '#4CAF50' }]}>● Eagle+</Text>
              <Text style={[styles.legendItem, { color: '#66BB6A' }]}>● Birdie</Text>
              <Text style={[styles.legendItem, { color: '#212121' }]}>● Par</Text>
              <Text style={[styles.legendItem, { color: '#EF5350' }]}>● Bogey</Text>
              <Text style={[styles.legendItem, { color: '#B71C1C' }]}>● Dbl+</Text>
            </View>
          </View>
        )}

        {match.participants?.sort((a, b) => (a.total_score ?? 99) - (b.total_score ?? 99)).map(renderParticipant)}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F1F8E9' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  scroll: { padding: 16, paddingBottom: 32 },
  matchInfo: { marginBottom: 8 },
  courseName: { color: '#1B5E20', fontWeight: '700' },
  courseMeta: { color: '#6B9B6E', marginTop: 4 },
  divider: { marginVertical: 12 },
  legend: { marginBottom: 12 },
  legendLabel: { color: '#6B9B6E', fontSize: 11, marginBottom: 4 },
  legendItems: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  legendItem: { fontSize: 11, fontWeight: '500' },
  participantCard: { backgroundColor: '#FFFFFF', borderRadius: 12, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: '#DCE9DC' },
  winnerCard: { borderColor: '#FF8F00', borderWidth: 2 },
  participantHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  playerName: { flex: 1, color: '#1B5E20', fontWeight: '600' },
  winnerChip: { backgroundColor: '#FFE082', marginRight: 8 },
  winnerChipText: { color: '#E65100', fontSize: 11 },
  scoreSummary: { alignItems: 'flex-end' },
  totalScore: { fontWeight: '700', color: '#212121' },
  relScore: { fontSize: 12, fontWeight: '600' },
  holeGrid: { gap: 8 },
  nineRow: { flexDirection: 'row', gap: 2 },
  holeCell: { flex: 1, alignItems: 'center', backgroundColor: '#F9FBF9', borderRadius: 4, paddingVertical: 6 },
  holeNum: { fontSize: 10, color: '#9E9E9E' },
  holeScore: { fontSize: 15, fontWeight: '700' },
  holePar: { fontSize: 10, color: '#9E9E9E' },

  // Notes
  notesSection: { marginBottom: 16, backgroundColor: '#FFFFFF', borderRadius: 12, padding: 16, borderWidth: 1, borderColor: '#DCE9DC' },
  notesLabel: { color: '#6B9B6E', marginBottom: 8, fontWeight: '600' },
  notesText: { color: '#212121', lineHeight: 20 },

  // Edit Button
  editButton: { 
    alignSelf: 'flex-start', 
    marginTop: 12, 
    paddingHorizontal: 16, 
    paddingVertical: 8, 
    backgroundColor: '#E8F5E9', 
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#2E7D32',
  },
  editButtonText: { 
    color: '#2E7D32', 
    fontWeight: '600', 
    fontSize: 14,
  },
});
