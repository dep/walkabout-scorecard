import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Card, Text, Avatar } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Match } from '../types';
import { formatRelativeDate } from '../utils/formatting';
import { formatRelativeToPar } from '../utils/scoring';

interface Props {
  match: Match;
  currentUserId: string;
  onPress?: () => void;
}

export function MatchCard({ match, currentUserId, onPress }: Props) {
  const myParticipant = match.participants?.find(p => p.player_id === currentUserId);
  const isSolo = (match.participants?.length ?? 0) === 1;
  const isWinner = myParticipant?.is_winner ?? false;
  const relToPar = myParticipant?.score_relative_to_par ?? null;

  // Determine if there was a tie (multiple winners in a multiplayer match)
  const winnerCount = match.participants?.filter(p => p.is_winner).length ?? 0;
  const isTie = !isSolo && winnerCount > 1 && isWinner;

  // Get status chip config
  const getStatusConfig = () => {
    if (isSolo) {
      return { label: 'Solo', bgColor: '#E8F5E9', textColor: '#2E7D32', icon: 'golf' as const };
    }
    if (isTie) {
      return { label: 'Tie', bgColor: '#FFF3E0', textColor: '#FF8F00', icon: 'handshake' as const };
    }
    if (isWinner) {
      return { label: 'Winner', bgColor: '#C8E6C9', textColor: '#1B5E20', icon: 'trophy' as const };
    }
    return { label: 'Lost', bgColor: '#FFCDD2', textColor: '#B71C1C', icon: 'close' as const };
  };

  const status = getStatusConfig();

  // Get icon name for the result
  const getResultIcon = () => {
    if (isSolo) return 'golf' as const;
    if (isTie) return 'handshake' as const;
    if (isWinner) return 'trophy' as const;
    return 'close' as const;
  };

  // Get user-facing result text
  const getResultText = () => {
    if (isSolo) return 'Solo';
    if (isTie) return 'Tie';
    if (isWinner) return 'You Won!';
    return 'You Lost';
  };

  const iconName = getResultIcon();
  const resultText = getResultText();
  const cardBgColor = isSolo ? '#FFFFFF' : isWinner ? '#E8F5E9' : isTie ? '#FFF8E1' : '#FFEBEE';

  return (
    <Card
      style={[styles.card, { backgroundColor: cardBgColor }]}
      onPress={onPress}
      mode="elevated"
    >
      <Card.Content style={styles.content}>
        {/* Left: Result indicator */}
        {!isSolo && (
          <View style={[styles.resultIndicator, { backgroundColor: status.bgColor }]}>
            <MaterialCommunityIcons name={iconName} size={28} color={status.textColor} />
          </View>
        )}

        {/* Middle: Match info */}
        <View style={styles.middle}>
          <Text variant="titleSmall" numberOfLines={1} style={styles.courseName}>
            {match.course?.name ?? 'Unknown Course'}
          </Text>
          <Text variant="bodySmall" style={styles.meta}>
            {match.course?.difficulty === 'hard' ? 'Hard' : 'Easy'} · {formatRelativeDate(match.played_at)}
          </Text>
          {!isSolo && (
            <Text variant="bodySmall" style={styles.players} numberOfLines={1}>
              vs {match.participants?.filter(p => p.player_id !== currentUserId).map(p => p.player?.username ?? '?').join(', ')}
            </Text>
          )}
        </View>

        {/* Right: Score & status */}
        <View style={styles.right}>
          {relToPar !== null && (
            <Text variant="titleLarge" style={[styles.score, { color: relToPar <= 0 ? '#2E7D32' : '#D32F2F' }]}>
              {formatRelativeToPar(relToPar)}
            </Text>
          )}
          {myParticipant?.total_score != null && (
            <Text variant="bodySmall" style={styles.totalScore}>{myParticipant.total_score} strokes</Text>
          )}
          <Text style={[styles.resultLabel, { color: status.textColor }]}>
            {resultText}
          </Text>
        </View>
      </Card.Content>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { marginHorizontal: 16, marginVertical: 6 },
  content: { flexDirection: 'row', alignItems: 'center' },
  resultIndicator: {
    width: 52,
    height: 52,
    borderRadius: 26,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  middle: { flex: 1, marginRight: 12 },
  right: { alignItems: 'flex-end', minWidth: 80 },
  courseName: { fontWeight: '600', color: '#1B5E20' },
  meta: { color: '#6B9B6E', marginTop: 2 },
  players: { color: '#3D5E40', marginTop: 2 },
  score: { fontWeight: '700', fontSize: 22 },
  totalScore: { color: '#6B9B6E', marginTop: 2 },
  resultLabel: {
    fontSize: 12,
    fontWeight: '700',
    marginTop: 4,
  },
});
