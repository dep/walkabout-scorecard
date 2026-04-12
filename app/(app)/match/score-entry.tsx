import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { ScrollView, StyleSheet, View, TouchableOpacity, TextInput as RNTextInput, KeyboardAvoidingView, Platform, useWindowDimensions } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Text, Button, Snackbar } from 'react-native-paper';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../../src/providers/AuthProvider';
import { useMatchStore } from '../../../src/store/matchStore';
import { saveMatch, updateMatch, getMatch } from '../../../src/hooks/useMatches';
import { determineWinners, getScoreColor, formatRelativeToPar, distributeTotal } from '../../../src/utils/scoring';
import { Match, Profile } from '../../../src/types';
import { formatDate } from '../../../src/utils/formatting';

interface HoleScores {
  [playerId: string]: number[];  // index = hole (0-17), value = strokes
}

function StrokeInput({ value, onChange, par }: { value: number; onChange: (n: number) => void; par: number }) {
  const color = getScoreColor(value, par);
  return (
    <View style={styles.strokeInput}>
      <TouchableOpacity
        onPress={() => onChange(Math.max(1, value - 1))}
        style={styles.stepBtn}
        hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
      >
        <Text style={styles.stepText}>−</Text>
      </TouchableOpacity>
      <Text style={[styles.strokeValue, { color }]}>{value}</Text>
      <TouchableOpacity
        onPress={() => onChange(Math.min(20, value + 1))}
        style={styles.stepBtn}
        hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
      >
        <Text style={styles.stepText}>+</Text>
      </TouchableOpacity>
    </View>
  );
}

export default function ScoreEntryScreen() {
  const { user, profile, isDemo } = useAuth();
  const { course, players, isSolo, scoringMode, reset, setCourse, setPlayers, setScoringMode } = useMatchStore();
  const { matchId } = useLocalSearchParams<{ matchId?: string }>();
  const isEditMode = !!matchId;
  
  const [existingMatch, setExistingMatch] = useState<Match | null>(null);
  const [loading, setLoading] = useState(isEditMode);

  // All participants: current user + selected friends
  const allPlayers = useMemo(() => {
    if (!profile) return [];
    return [profile, ...(isSolo ? [] : players)];
  }, [profile, players, isSolo]);

  // Calculate player column width: expand to fill screen when few players
  const { width: screenWidth } = useWindowDimensions();
  const playerW = useMemo(() => {
    const count = allPlayers.length;
    if (count === 0) return PLAYER_W;
    const available = screenWidth - HOLE_W - PAR_W;
    const perPlayer = Math.floor(available / count);
    return Math.max(PLAYER_W, perPlayer);
  }, [allPlayers.length, screenWidth]);

  // Initialize scores: each player starts at par for each hole
  const [scores, setScores] = useState<HoleScores>(() => {
    const init: HoleScores = {};
    allPlayers.forEach(p => {
      init[p.id] = (course?.hole_pars ?? Array(18).fill(3)).map(par => par);
    });
    return init;
  });

  const [saving, setSaving] = useState(false);
  const [snack, setSnack] = useState('');
  const [notes, setNotes] = useState('');
  const [playedAt, setPlayedAt] = useState<Date>(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);

  // Quick mode: total score per player (stored as string for text input)
  const [quickTotals, setQuickTotals] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {};
    allPlayers.forEach(p => { init[p.id] = String(course?.total_par ?? 54); });
    return init;
  });

  const holePars = course?.hole_pars ?? Array(18).fill(3);

  const updateScore = useCallback((playerId: string, holeIndex: number, strokes: number) => {
    setScores(prev => {
      const playerScores = [...(prev[playerId] ?? holePars)];
      playerScores[holeIndex] = strokes;
      return { ...prev, [playerId]: playerScores };
    });
  }, [holePars]);

  const totals = useMemo(() => {
    const result: Record<string, number> = {};
    allPlayers.forEach(p => {
      result[p.id] = (scores[p.id] ?? []).reduce((a, b) => a + b, 0);
    });
    return result;
  }, [scores, allPlayers]);

  const relatives = useMemo(() => {
    const result: Record<string, number> = {};
    allPlayers.forEach(p => {
      const playerScores = scores[p.id] ?? [];
      result[p.id] = playerScores.reduce((sum, s, i) => sum + (s - (holePars[i] ?? 3)), 0);
    });
    return result;
  }, [scores, allPlayers, holePars]);

  async function handleSave() {
    if (!course || !user || !profile || isDemo) return;

    // Quick mode validation
    if (scoringMode === 'quick') {
      for (const p of allPlayers) {
        const val = parseInt(quickTotals[p.id] ?? '', 10);
        if (isNaN(val) || val < 1 || val > 999) {
          setSnack('Please enter a valid total score for each player.');
          return;
        }
      }
    }

    setSaving(true);

    const holeScoresByPlayer: Record<string, { hole_number: number; strokes: number; par: number }[]> = {};
    const playerTotals: Record<string, number> = {};
    const playerRelatives: Record<string, number> = {};

    if (scoringMode === 'quick') {
      allPlayers.forEach(p => {
        const total = parseInt(quickTotals[p.id] ?? '', 10);
        const distributed = distributeTotal(total, holePars);
        holeScoresByPlayer[p.id] = distributed.map((strokes, i) => ({
          hole_number: i + 1,
          strokes,
          par: holePars[i] ?? 3,
        }));
        playerTotals[p.id] = total;
        playerRelatives[p.id] = total - course.total_par;
      });
    } else {
      allPlayers.forEach(p => {
        holeScoresByPlayer[p.id] = (scores[p.id] ?? []).map((strokes, i) => ({
          hole_number: i + 1,
          strokes,
          par: holePars[i] ?? 3,
        }));
        playerTotals[p.id] = totals[p.id];
        playerRelatives[p.id] = relatives[p.id];
      });
    }

    const winnerIds = determineWinners(allPlayers.map(p => ({ player_id: p.id, total_score: playerTotals[p.id] })));

    let error: string | null;
    
    const playedAtString = playedAt.toISOString();
    
    if (isEditMode && matchId) {
      error = await updateMatch(
        matchId,
        holeScoresByPlayer,
        playerTotals,
        playerRelatives,
        winnerIds,
        notes,
        playedAtString,
        scoringMode
      );
    } else {
      error = await saveMatch(
        course.id,
        profile.id,
        allPlayers.map(p => p.id),
        holeScoresByPlayer,
        playerTotals,
        playerRelatives,
        winnerIds,
        notes,
        playedAtString,
        scoringMode
      );
    }

    setSaving(false);

    if (error) {
      setSnack(`Error: ${error}`);
    } else {
      reset();
      if (isEditMode && matchId) {
        router.replace(`/(app)/match/${matchId}`);
      } else {
        router.replace('/(app)/(tabs)');
      }
    }
  }

  useEffect(() => {
    if (!course || !profile || (!user && !isDemo)) {
      router.back();
    }
  }, [course, profile, user, isDemo]);

  // Load existing match data when in edit mode
  useEffect(() => {
    if (isEditMode && matchId) {
      getMatch(matchId).then(match => {
        if (match && match.course) {
          setExistingMatch(match);
          setCourse(match.course);
          
          // Extract players from participants (excluding current user)
          const matchPlayers = match.participants?.filter(p => p.player_id !== user?.id) || [];
          const playerProfiles: Profile[] = matchPlayers.map(p => ({
            id: p.player_id,
            username: p.player?.username || '',
            display_name: p.player?.display_name || null,
            avatar_url: p.player?.avatar_url || null,
            push_token: p.player?.push_token || null,
            created_at: p.player?.created_at || '',
            updated_at: p.player?.updated_at || '',
          }));
          
          const isMatchSolo = (match.participants?.length || 0) === 1;
          setPlayers(playerProfiles, isMatchSolo);
          
          // Load existing scores
          const initScores: HoleScores = {};
          match.participants?.forEach(p => {
            const scores = p.hole_scores?.sort((a, b) => a.hole_number - b.hole_number) || [];
            initScores[p.player_id] = scores.map(s => s.strokes);
          });
          
          if (Object.keys(initScores).length > 0) {
            setScores(initScores);
          }
          
          // Load existing totals for quick mode
          const initQuickTotals: Record<string, string> = {};
          match.participants?.forEach(p => {
            if (p.total_score) {
              initQuickTotals[p.player_id] = String(p.total_score);
            }
          });
          
          if (Object.keys(initQuickTotals).length > 0) {
            setQuickTotals(initQuickTotals);
          }
          
          // Load notes
          if (match.notes) {
            setNotes(match.notes);
          }
          
          // Load date
          if (match.played_at) {
            setPlayedAt(new Date(match.played_at));
          }
          
          // Load scoring mode
          if (match.scoring_mode) {
            setScoringMode(match.scoring_mode);
          }
        }
        setLoading(false);
      });
    }
  }, [isEditMode, matchId, user?.id, setCourse, setPlayers, setScoringMode]);

  if (!course || !profile || (!user && !isDemo) || loading) {
    return (
      <SafeAreaView style={styles.container} edges={['bottom']}>
        <View style={styles.center}>
          <Text>{isEditMode ? 'Loading match...' : 'Loading...'}</Text>
        </View>
      </SafeAreaView>
    );
  }

  const front9Par = holePars.slice(0, 9).reduce((a, b) => a + b, 0);
  const back9Par = holePars.slice(9).reduce((a, b) => a + b, 0);

  return (
    <KeyboardAvoidingView 
      style={{ flex: 1 }} 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      <SafeAreaView style={styles.container} edges={['bottom']}>
        <ScrollView 
          contentContainerStyle={styles.scroll} 
          horizontal={false}
          keyboardShouldPersistTaps="handled"
        >
          <Text variant="labelMedium" style={styles.courseLabel}>
            {isEditMode ? 'Edit Match' : 'New Match'} · {course.name} · {course.difficulty === 'hard' ? 'Hard' : 'Easy'} · Par {course.total_par}
          </Text>

          {/* Date Picker */}
          <View style={styles.dateContainer}>
            <Text variant="labelSmall" style={styles.dateLabel}>Match Date</Text>
            <TouchableOpacity 
              style={styles.dateButton}
              onPress={() => setShowDatePicker(true)}
            >
              <Text style={styles.dateText}>{formatDate(playedAt.toISOString())}</Text>
            </TouchableOpacity>
            {showDatePicker && (
              <DateTimePicker
                value={playedAt}
                mode="date"
                display="default"
                onChange={(event, selectedDate) => {
                  setShowDatePicker(false);
                  if (selectedDate) {
                    setPlayedAt(selectedDate);
                  }
                }}
                maximumDate={new Date()}
              />
            )}
          </View>

        {/* Quick mode UI */}
        {scoringMode === 'quick' && (
          <View style={styles.quickContainer}>
            <Text variant="bodySmall" style={styles.quickHint}>
              Enter each player's final total score.
            </Text>
            {allPlayers.map(p => {
              const label = p.id === profile.id ? 'Me' : (p.display_name ?? p.username);
              const val = quickTotals[p.id] ?? '';
              const num = parseInt(val, 10);
              const rel = !isNaN(num) ? num - course.total_par : null;
              return (
                <View key={p.id} style={styles.quickRow}>
                  <View style={styles.quickPlayerInfo}>
                    <View style={styles.quickAvatar}>
                      <Text style={styles.quickAvatarText}>{label.charAt(0).toUpperCase()}</Text>
                    </View>
                    <Text variant="bodyLarge" style={styles.quickPlayerName}>{label}</Text>
                  </View>
                  <View style={styles.quickInputWrap}>
                    <TouchableOpacity
                      onPress={() => {
                        const cur = parseInt(quickTotals[p.id] ?? '0', 10);
                        if (!isNaN(cur) && cur > 1) {
                          setQuickTotals(prev => ({ ...prev, [p.id]: String(cur - 1) }));
                        }
                      }}
                      style={styles.quickStepBtn}
                      hitSlop={{ top: 10, bottom: 10, left: 8, right: 8 }}
                    >
                      <Text style={styles.quickStepText}>−</Text>
                    </TouchableOpacity>
                    <RNTextInput
                      style={styles.quickInput}
                      value={val}
                      onChangeText={t => setQuickTotals(prev => ({ ...prev, [p.id]: t.replace(/[^0-9]/g, '') }))}
                      keyboardType="number-pad"
                      maxLength={3}
                      selectTextOnFocus
                    />
                    <TouchableOpacity
                      onPress={() => {
                        const cur = parseInt(quickTotals[p.id] ?? '0', 10);
                        if (!isNaN(cur) && cur < 999) {
                          setQuickTotals(prev => ({ ...prev, [p.id]: String(cur + 1) }));
                        }
                      }}
                      style={styles.quickStepBtn}
                      hitSlop={{ top: 10, bottom: 10, left: 8, right: 8 }}
                    >
                      <Text style={styles.quickStepText}>+</Text>
                    </TouchableOpacity>
                    {rel !== null && (
                      <Text style={[styles.quickRel, { color: rel <= 0 ? '#2E7D32' : '#D32F2F' }]}>
                        {formatRelativeToPar(rel)}
                      </Text>
                    )}
                  </View>
                </View>
              );
            })}
          </View>
        )}

        {/* Hole-by-hole UI */}
        {scoringMode === 'hole-by-hole' && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View>
            {/* Column headers */}
            <View style={styles.headerRow}>
              <View style={styles.holeCell}><Text style={styles.headerText}>Hole</Text></View>
              <View style={styles.parCell}><Text style={styles.headerText}>Par</Text></View>
              {allPlayers.map(p => (
                <View key={p.id} style={{ width: playerW, alignItems: 'center' }}>
                  <Text style={styles.headerText} numberOfLines={1}>
                    {p.id === profile.id ? 'Me' : (p.display_name ?? p.username)}
                  </Text>
                </View>
              ))}
            </View>

            {/* Holes 1-9 */}
            {Array.from({ length: 9 }, (_, i) => i).map(i => (
              <View key={i} style={[styles.row, i % 2 === 0 && styles.rowAlt]}>
                <View style={styles.holeCell}>
                  <Text style={styles.holeNum}>{i + 1}</Text>
                </View>
                <View style={styles.parCell}>
                  <Text style={styles.parNum}>{holePars[i]}</Text>
                </View>
                {allPlayers.map(p => (
                  <View key={p.id} style={{ width: playerW, alignItems: 'center' }}>
                    <StrokeInput
                      value={scores[p.id]?.[i] ?? holePars[i]}
                      onChange={n => updateScore(p.id, i, n)}
                      par={holePars[i]}
                    />
                  </View>
                ))}
              </View>
            ))}

            {/* Front 9 subtotal */}
            <View style={styles.subtotalRow}>
              <View style={styles.holeCell}><Text style={styles.subtotalLabel}>Out</Text></View>
              <View style={styles.parCell}><Text style={styles.subtotalPar}>{front9Par}</Text></View>
              {allPlayers.map(p => {
                const front9 = (scores[p.id] ?? []).slice(0, 9).reduce((a, b) => a + b, 0);
                return (
                  <View key={p.id} style={{ width: playerW, alignItems: 'center' }}>
                    <Text style={styles.subtotalScore}>{front9}</Text>
                  </View>
                );
              })}
            </View>

            {/* Holes 10-18 */}
            {Array.from({ length: 9 }, (_, i) => i + 9).map(i => (
              <View key={i} style={[styles.row, i % 2 === 0 && styles.rowAlt]}>
                <View style={styles.holeCell}>
                  <Text style={styles.holeNum}>{i + 1}</Text>
                </View>
                <View style={styles.parCell}>
                  <Text style={styles.parNum}>{holePars[i]}</Text>
                </View>
                {allPlayers.map(p => (
                  <View key={p.id} style={{ width: playerW, alignItems: 'center' }}>
                    <StrokeInput
                      value={scores[p.id]?.[i] ?? holePars[i]}
                      onChange={n => updateScore(p.id, i, n)}
                      par={holePars[i]}
                    />
                  </View>
                ))}
              </View>
            ))}

            {/* Back 9 subtotal */}
            <View style={styles.subtotalRow}>
              <View style={styles.holeCell}><Text style={styles.subtotalLabel}>In</Text></View>
              <View style={styles.parCell}><Text style={styles.subtotalPar}>{back9Par}</Text></View>
              {allPlayers.map(p => {
                const back9 = (scores[p.id] ?? []).slice(9).reduce((a, b) => a + b, 0);
                return (
                  <View key={p.id} style={{ width: playerW, alignItems: 'center' }}>
                    <Text style={styles.subtotalScore}>{back9}</Text>
                  </View>
                );
              })}
            </View>

            {/* Total row */}
            <View style={styles.totalRow}>
              <View style={styles.holeCell}><Text style={styles.totalLabel}>Total</Text></View>
              <View style={styles.parCell}><Text style={styles.totalPar}>{course.total_par}</Text></View>
              {allPlayers.map(p => (
                <View key={p.id} style={{ width: playerW, alignItems: 'center' }}>
                  <Text style={styles.totalScore}>{totals[p.id]}</Text>
                  <Text style={[styles.relScore, { color: relatives[p.id] <= 0 ? '#2E7D32' : '#D32F2F' }]}>
                    {formatRelativeToPar(relatives[p.id])}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        </ScrollView>
        )}
      </ScrollView>

      {/* Notes Input - Fixed above footer */}
      <View style={styles.notesContainer}>
        <Text variant="labelSmall" style={styles.notesLabel}>Notes (optional)</Text>
        <RNTextInput
          style={styles.notesInput}
          value={notes}
          onChangeText={setNotes}
          placeholder="Add any notes about this match..."
          placeholderTextColor="#9E9E9E"
          multiline
          maxLength={500}
          numberOfLines={2}
        />
      </View>

      <View style={styles.footer}>
        {isDemo && (
          <Text style={styles.demoNotice}>
            Sign up for a free account to save matches.
          </Text>
        )}
        <Button
          mode="contained"
          onPress={handleSave}
          loading={saving}
          disabled={saving || loading || isDemo}
          contentStyle={styles.saveContent}
          icon={isEditMode ? "pencil" : "content-save"}
        >
          {isEditMode ? 'Update Match' : 'Save Match'}
        </Button>
      </View>

      <Snackbar visible={!!snack} onDismiss={() => setSnack('')} duration={4000}>
        {snack}
      </Snackbar>
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
}

const HOLE_W = 44;
const PAR_W = 40;
const PLAYER_W = 110;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F1F8E9' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  scroll: { paddingBottom: 16 },
  courseLabel: { color: '#6B9B6E', padding: 12, paddingBottom: 8, letterSpacing: 0.3 },

  headerRow: { flexDirection: 'row', backgroundColor: '#2E7D32', paddingVertical: 10 },
  headerText: { color: '#FFFFFF', fontWeight: '700', fontSize: 12, textAlign: 'center' },

  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 4, backgroundColor: '#FFFFFF' },
  rowAlt: { backgroundColor: '#F9FBF9' },

  holeCell: { width: HOLE_W, alignItems: 'center' },
  parCell: { width: PAR_W, alignItems: 'center' },
  holeNum: { fontSize: 13, fontWeight: '500', color: '#212121' },
  parNum: { fontSize: 13, color: '#6B9B6E' },

  subtotalRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, backgroundColor: '#DCE9DC' },
  subtotalLabel: { width: HOLE_W, textAlign: 'center', fontWeight: '700', color: '#1B5E20', fontSize: 12 },
  subtotalPar: { width: PAR_W, textAlign: 'center', color: '#3D5E40', fontSize: 12, fontWeight: '600' },
  subtotalScore: { textAlign: 'center', fontWeight: '600', color: '#1B5E20', fontSize: 13 },

  totalRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, backgroundColor: '#1B5E20' },
  totalLabel: { width: HOLE_W, textAlign: 'center', fontWeight: '700', color: '#FFFFFF', fontSize: 13 },
  totalPar: { width: PAR_W, textAlign: 'center', color: '#A5D6A7', fontSize: 13, fontWeight: '600' },
  totalScore: { textAlign: 'center', fontWeight: '700', color: '#FFFFFF', fontSize: 15 },
  relScore: { textAlign: 'center', fontSize: 11, fontWeight: '600' },

  strokeInput: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  stepBtn: { width: 24, height: 24, borderRadius: 12, backgroundColor: '#E8F5E9', justifyContent: 'center', alignItems: 'center' },
  stepText: { fontSize: 16, color: '#2E7D32', fontWeight: '700', lineHeight: 20 },
  strokeValue: { fontSize: 15, fontWeight: '700', minWidth: 20, textAlign: 'center' },

  footer: { padding: 16, backgroundColor: '#FFFFFF', borderTopWidth: 1, borderTopColor: '#DCE9DC' },
  saveContent: { paddingVertical: 6 },
  demoNotice: { textAlign: 'center', color: '#6B9B6E', fontSize: 12, marginBottom: 8 },

  // Quick mode
  quickContainer: { padding: 16, gap: 12 },
  quickHint: { color: '#6B9B6E', marginBottom: 4 },
  quickRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#DCE9DC',
  },
  quickPlayerInfo: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  quickAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#C8E6C9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  quickAvatarText: { color: '#1B5E20', fontWeight: '700', fontSize: 16 },
  quickPlayerName: { color: '#212121', fontWeight: '500' },
  quickInputWrap: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  quickStepBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#E8F5E9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  quickStepText: { fontSize: 18, color: '#2E7D32', fontWeight: '700', lineHeight: 22 },
  quickInput: {
    width: 56,
    height: 44,
    borderWidth: 1.5,
    borderColor: '#2E7D32',
    borderRadius: 8,
    textAlign: 'center',
    fontSize: 20,
    fontWeight: '700',
    color: '#1B5E20',
    backgroundColor: '#F9FBF9',
  },
  quickRel: {
    fontSize: 13,
    fontWeight: '700',
    minWidth: 32,
    textAlign: 'center',
  },

  // Notes
  notesContainer: { paddingHorizontal: 16, paddingVertical: 12, backgroundColor: '#FFFFFF', borderTopWidth: 1, borderTopColor: '#DCE9DC' },
  notesLabel: { color: '#6B9B6E', marginBottom: 6, fontWeight: '500' },
  notesInput: {
    borderWidth: 1,
    borderColor: '#DCE9DC',
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    color: '#212121',
    backgroundColor: '#F9FBF9',
    minHeight: 60,
    textAlignVertical: 'top',
  },

  // Date Picker
  dateContainer: { paddingHorizontal: 16, paddingVertical: 12, backgroundColor: '#FFFFFF', borderTopWidth: 1, borderTopColor: '#DCE9DC' },
  dateLabel: { color: '#6B9B6E', marginBottom: 6, fontWeight: '500' },
  dateButton: {
    borderWidth: 1,
    borderColor: '#DCE9DC',
    borderRadius: 8,
    padding: 12,
    backgroundColor: '#F9FBF9',
  },
  dateText: { fontSize: 14, color: '#212121', fontWeight: '500' },
});
