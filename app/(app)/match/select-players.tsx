import React, { useState, useEffect } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Text, Button, Chip, Switch, Divider, Snackbar } from 'react-native-paper';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFriends } from '../../../src/hooks/useFriends';
import { FriendCard } from '../../../src/components/FriendCard';
import { useMatchStore, ScoringMode } from '../../../src/store/matchStore';
import { Profile } from '../../../src/types';

export default function SelectPlayersScreen() {
  const { friends } = useFriends();
  const { course, setPlayers, setScoringMode, scoringMode } = useMatchStore();
  const [isSolo, setIsSolo] = useState(false);
  const [selected, setSelected] = useState<Profile[]>([]);
  const [snack, setSnack] = useState('');

  function toggleFriend(friend: Profile) {
    setSelected(prev =>
      prev.some(p => p.id === friend.id)
        ? prev.filter(p => p.id !== friend.id)
        : [...prev, friend]
    );
  }

  function handleContinue() {
    if (!isSolo && selected.length === 0) {
      setSnack('Select at least one friend, or enable Solo mode.');
      return;
    }
    setPlayers(isSolo ? [] : selected, isSolo);
    router.push('/(app)/match/score-entry');
  }

  function toggleScoringMode() {
    setScoringMode(scoringMode === 'hole-by-hole' ? 'quick' : 'hole-by-hole');
  }

  useEffect(() => {
    if (!course) {
      router.back();
    }
  }, [course]);

  if (!course) {
    return null;
  }

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.courseInfo}>
          <Text variant="titleMedium" style={styles.courseName}>{course.name}</Text>
          <Text variant="bodySmall" style={styles.courseMeta}>
            {course.difficulty === 'hard' ? 'Hard' : 'Easy'} · Par {course.total_par}
          </Text>
        </View>

        <View style={styles.soloRow}>
          <View>
            <Text variant="bodyLarge" style={styles.soloLabel}>Solo round</Text>
            <Text variant="bodySmall" style={styles.soloSub}>Just tracking your own score</Text>
          </View>
          <Switch
            value={isSolo}
            onValueChange={v => { setIsSolo(v); setSelected([]); }}
            color="#2E7D32"
          />
        </View>

        <Divider style={styles.divider} />

        <View style={styles.soloRow}>
          <View style={styles.modeTextWrap}>
            <Text variant="bodyLarge" style={styles.soloLabel}>Quick mode</Text>
            <Text variant="bodySmall" style={styles.soloSub}>
              {scoringMode === 'quick'
                ? 'Enter final total only'
                : 'Score each hole individually'}
            </Text>
          </View>
          <Switch
            value={scoringMode === 'quick'}
            onValueChange={toggleScoringMode}
            color="#2E7D32"
          />
        </View>

        {!isSolo && (
          <>
            <Divider style={styles.divider} />
            <Text variant="labelMedium" style={styles.sectionLabel}>SELECT FRIENDS TO PLAY WITH</Text>
            {selected.length > 0 && (
              <View style={styles.chips}>
                {selected.map(p => (
                  <Chip
                    key={p.id}
                    onClose={() => toggleFriend(p)}
                    style={styles.selectedChip}
                    selectedColor="#1B5E20"
                  >
                    {p.display_name ?? p.username}
                  </Chip>
                ))}
              </View>
            )}
            {friends.length === 0 ? (
              <Text style={styles.noFriends}>You have no friends added yet. Add friends from the Friends tab.</Text>
            ) : (
              friends.map(f => (
                <FriendCard
                  key={f.id}
                  profile={f}
                  onPress={() => toggleFriend(f)}
                  right={
                    selected.some(p => p.id === f.id)
                      ? <View style={styles.checkIcon}><Text style={styles.check}>✓</Text></View>
                      : undefined
                  }
                />
              ))
            )}
          </>
        )}
      </ScrollView>

      <View style={styles.footer}>
        <Button
          mode="contained"
          onPress={handleContinue}
          contentStyle={styles.ctaContent}
          disabled={!isSolo && selected.length === 0}
        >
          {scoringMode === 'quick' ? 'Enter Totals' : 'Enter Scores'}
        </Button>
      </View>

      <Snackbar visible={!!snack} onDismiss={() => setSnack('')} duration={3000}>
        {snack}
      </Snackbar>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F1F8E9' },
  scroll: { padding: 16, paddingBottom: 32 },
  courseInfo: { backgroundColor: '#FFFFFF', borderRadius: 12, padding: 16, marginBottom: 16 },
  courseName: { color: '#1B5E20', fontWeight: '600' },
  courseMeta: { color: '#6B9B6E', marginTop: 2 },
  soloRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#FFFFFF', borderRadius: 12, padding: 16 },
  soloLabel: { color: '#212121', fontWeight: '500' },
  soloSub: { color: '#6B9B6E', marginTop: 2 },
  modeTextWrap: { flex: 1, marginRight: 12 },
  divider: { marginVertical: 16 },
  sectionLabel: { color: '#6B9B6E', letterSpacing: 0.5, marginBottom: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  selectedChip: { backgroundColor: '#C8E6C9' },
  noFriends: { color: '#6B9B6E', textAlign: 'center', paddingVertical: 24 },
  checkIcon: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#C8E6C9', justifyContent: 'center', alignItems: 'center', alignSelf: 'center' },
  check: { color: '#1B5E20', fontWeight: '700', fontSize: 16 },
  footer: { padding: 16, backgroundColor: '#FFFFFF', borderTopWidth: 1, borderTopColor: '#DCE9DC' },
  ctaContent: { paddingVertical: 6 },
});
