import { useCallback, useEffect, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import * as Crypto from 'expo-crypto';
import { supabase } from '../lib/supabase';
import { Match } from '../types';
import { useAuth } from '../providers/AuthProvider';
import { notifyFriendsOfNewMatch } from '../lib/notifications';
import { DEMO_MATCHES, DEMO_USER_ID } from '../data/demoData';

export function useMatches(limit = 50) {
  const { user, isDemo } = useAuth();
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchMatches = useCallback(async () => {
    if (isDemo) {
      setMatches(DEMO_MATCHES.slice(0, limit));
      setLoading(false);
      return;
    }
    if (!user) return;
    setLoading(true);

    try {
      // First, get match IDs where user is a participant
      const { data: participantData, error: participantError } = await supabase
        .from('match_participants')
        .select('match_id')
        .eq('player_id', user.id);

      if (participantError) {
        console.error('Error fetching participant data:', participantError);
        setMatches([]);
        setLoading(false);
        return;
      }

      const matchIds = participantData?.map(p => p.match_id) ?? [];

      if (matchIds.length === 0) {
        console.log('No matches found where user is a participant');
        setMatches([]);
        setLoading(false);
        return;
      }

      console.log(`Found ${matchIds.length} matches where user is participant`);

      // Then fetch full match details for those matches
      const { data, error } = await supabase
        .from('matches')
        .select(`
          *,
          course:courses(*),
          participants:match_participants(
            *,
            player:profiles(*),
            hole_scores(*)
          )
        `)
        .eq('is_complete', true)
        .in('id', matchIds)
        .order('played_at', { ascending: false })
        .limit(limit);

      if (error) {
        console.error('Error fetching matches:', error);
        setMatches([]);
      } else {
        console.log(`Fetched ${data?.length ?? 0} matches`);
        setMatches((data ?? []) as Match[]);
      }
    } catch (err) {
      console.error('Unexpected error in fetchMatches:', err);
      setMatches([]);
    }
    
    setLoading(false);
  }, [user, isDemo, limit]);

  // Refresh on initial mount
  useEffect(() => { fetchMatches(); }, [fetchMatches]);

  // Refresh whenever the screen comes into focus
  useFocusEffect(
    useCallback(() => {
      fetchMatches();
    }, [fetchMatches])
  );

  return { matches, loading, refetch: fetchMatches };
}

export async function getMatch(matchId: string): Promise<Match | null> {
  // Return demo data without hitting Supabase
  if (matchId.startsWith('demo-')) {
    return DEMO_MATCHES.find(m => m.id === matchId) ?? null;
  }
  const { data } = await supabase
    .from('matches')
    .select(`
      *,
      course:courses(*),
      participants:match_participants(
        *,
        player:profiles(*),
        hole_scores(*)
      )
    `)
    .eq('id', matchId)
    .single();
  return data as Match | null;
}

export async function saveMatch(
  courseId: string,
  createdBy: string,
  playerIds: string[],
  holeScoresByPlayer: Record<string, { hole_number: number; strokes: number; par: number }[]>,
  totalScores: Record<string, number>,
  relativeScores: Record<string, number>,
  winnerIds: string[],
  notes?: string,
  playedAt?: string,
  scoringMode?: 'quick' | 'hole-by-hole'
): Promise<string | null> {
  // 1. Insert match — generate ID client-side to avoid a SELECT after insert
  const matchId = Crypto.randomUUID();
  const { error: matchError } = await supabase
    .from('matches')
    .insert({ 
      id: matchId, 
      course_id: courseId, 
      created_by: createdBy, 
      is_complete: true, 
      notes: notes || null, 
      played_at: playedAt || new Date().toISOString(),
      scoring_mode: scoringMode || 'hole-by-hole'
    });

  if (matchError) return matchError.message ?? 'Failed to create match';

  // 2. Insert participants — generate IDs client-side to avoid a SELECT after insert
  const participantMap: Record<string, string> = {};
  playerIds.forEach(playerId => {
    participantMap[playerId] = Crypto.randomUUID();
  });

  const participantRows = playerIds.map(playerId => ({
    id: participantMap[playerId],
    match_id: matchId,
    player_id: playerId,
    total_score: totalScores[playerId] ?? null,
    score_relative_to_par: relativeScores[playerId] ?? null,
    is_winner: winnerIds.includes(playerId),
  }));

  const { error: participantError } = await supabase
    .from('match_participants')
    .insert(participantRows);

  if (participantError) {
    return participantError.message ?? 'Failed to save participants';
  }

  // 3. Insert hole scores
  const holeRows: any[] = [];
  for (const playerId of playerIds) {
    const scores = holeScoresByPlayer[playerId] ?? [];
    const participantId = participantMap[playerId];
    if (!participantId) continue;
    scores.forEach(hs => {
      holeRows.push({
        match_participant_id: participantId,
        hole_number: hs.hole_number,
        strokes: hs.strokes,
        par: hs.par,
      });
    });
  }

  const { error: holeError } = await supabase.from('hole_scores').insert(holeRows);
  if (holeError) return holeError.message;

  // 4. Send push notifications to friends (don't block on this)
  // Only notify if there are other players besides the creator
  if (playerIds.length > 1) {
    notifyFriendsOfNewMatch(matchId, createdBy).catch(err => {
      console.error('Failed to send push notifications:', err);
    });
  }

  return null; // success
}

export async function deleteMatch(matchId: string): Promise<string | null> {
  const { error } = await supabase
    .from('matches')
    .delete()
    .eq('id', matchId);
  return error?.message ?? null;
}

export async function updateMatch(
  matchId: string,
  holeScoresByPlayer: Record<string, { hole_number: number; strokes: number; par: number }[]>,
  totalScores: Record<string, number>,
  relativeScores: Record<string, number>,
  winnerIds: string[],
  notes?: string,
  playedAt?: string,
  scoringMode?: 'quick' | 'hole-by-hole'
): Promise<string | null> {
  // 1. Get existing participants to map player IDs to participant IDs
  const { data: participants, error: fetchError } = await supabase
    .from('match_participants')
    .select('id, player_id')
    .eq('match_id', matchId);

  if (fetchError) return fetchError.message ?? 'Failed to fetch participants';
  if (!participants) return 'No participants found';

  const participantMap: Record<string, string> = {};
  participants.forEach(p => {
    participantMap[p.player_id] = p.id;
  });

  // 2. Update match notes and date
  const updateData: any = { 
    notes: notes || null, 
    updated_at: new Date().toISOString() 
  };
  if (playedAt) {
    updateData.played_at = playedAt;
  }
  if (scoringMode) {
    updateData.scoring_mode = scoringMode;
  }
  
  const { error: matchError } = await supabase
    .from('matches')
    .update(updateData)
    .eq('id', matchId);

  if (matchError) return matchError.message ?? 'Failed to update match';

  // 3. Update participants - totals, relative scores, and winner status
  for (const participant of participants) {
    const playerId = participant.player_id;
    const { error: participantError } = await supabase
      .from('match_participants')
      .update({
        total_score: totalScores[playerId] ?? null,
        score_relative_to_par: relativeScores[playerId] ?? null,
        is_winner: winnerIds.includes(playerId),
      })
      .eq('id', participant.id);

    if (participantError) return participantError.message ?? 'Failed to update participant';
  }

  // 4. Delete existing hole scores for all participants
  const participantIds = participants.map(p => p.id);
  
  // Delete hole scores one participant at a time to ensure proper deletion
  for (const participantId of participantIds) {
    const { error: deleteError } = await supabase
      .from('hole_scores')
      .delete()
      .eq('match_participant_id', participantId);

    if (deleteError) return deleteError.message ?? 'Failed to delete old scores';
  }

  // 5. Insert new hole scores
  const holeRows: any[] = [];
  for (const playerId of Object.keys(holeScoresByPlayer)) {
    const scores = holeScoresByPlayer[playerId] ?? [];
    const participantId = participantMap[playerId];
    if (!participantId) continue;
    
    scores.forEach(hs => {
      holeRows.push({
        match_participant_id: participantId,
        hole_number: hs.hole_number,
        strokes: hs.strokes,
        par: hs.par,
      });
    });
  }

  if (holeRows.length > 0) {
    const { error: holeError } = await supabase.from('hole_scores').insert(holeRows);
    if (holeError) return holeError.message;
  }

  return null; // success
}
