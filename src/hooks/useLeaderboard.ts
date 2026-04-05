import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { BestScore, HeadToHead } from '../types';
import { useAuth } from '../providers/AuthProvider';
import { DEMO_BEST_SCORES, DEMO_STATS } from '../data/demoData';

export function useBestScores() {
  const { user, isDemo } = useAuth();
  const [bestScores, setBestScores] = useState<BestScore[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchBestScores = useCallback(async () => {
    if (isDemo) {
      setBestScores(DEMO_BEST_SCORES);
      setLoading(false);
      return;
    }
    if (!user) return;
    setLoading(true);
    const { data } = await supabase.rpc('get_best_scores', { target_player: user.id });
    setBestScores((data ?? []) as BestScore[]);
    setLoading(false);
  }, [user, isDemo]);

  useEffect(() => { fetchBestScores(); }, [fetchBestScores]);

  return { bestScores, loading, refetch: fetchBestScores };
}

export function useHeadToHead(friendId: string | null) {
  const { user } = useAuth();
  const [record, setRecord] = useState<HeadToHead | null>(null);
  const [loading, setLoading] = useState(false);

  const fetchRecord = useCallback(async () => {
    if (!user || !friendId) return;
    setLoading(true);
    const { data } = await supabase.rpc('get_head_to_head', {
      player1: user.id,
      player2: friendId,
    });
    if (data && data.length > 0) setRecord(data[0] as HeadToHead);
    setLoading(false);
  }, [user, friendId]);

  useEffect(() => { fetchRecord(); }, [fetchRecord]);

  return { record, loading, refetch: fetchRecord };
}

export function usePlayerStats() {
  const { user, isDemo } = useAuth();
  const [stats, setStats] = useState<{ total_matches: number; total_wins: number; total_ties: number; solo_matches: number } | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchStats = useCallback(async () => {
    if (isDemo) {
      setStats(DEMO_STATS);
      setLoading(false);
      return;
    }
    if (!user) return;
    setLoading(true);
    const { data } = await supabase.rpc('get_player_stats', { target_player: user.id });
    if (data && data.length > 0) setStats(data[0]);
    setLoading(false);
  }, [user, isDemo]);

  useEffect(() => { fetchStats(); }, [fetchStats]);

  return { stats, loading, refetch: fetchStats };
}
