-- Head-to-head record between two players
CREATE OR REPLACE FUNCTION public.get_head_to_head(player1 UUID, player2 UUID)
RETURNS TABLE (
  player1_wins BIGINT,
  player2_wins BIGINT,
  ties BIGINT,
  total_matches BIGINT
) AS $$
  WITH shared_matches AS (
    SELECT
      mp1.total_score AS p1_score,
      mp2.total_score AS p2_score
    FROM public.matches m
    JOIN public.match_participants mp1 ON mp1.match_id = m.id AND mp1.player_id = player1
    JOIN public.match_participants mp2 ON mp2.match_id = m.id AND mp2.player_id = player2
    WHERE m.is_complete = TRUE
      AND mp1.total_score IS NOT NULL
      AND mp2.total_score IS NOT NULL
  )
  SELECT
    COUNT(*) FILTER (WHERE p1_score < p2_score) AS player1_wins,
    COUNT(*) FILTER (WHERE p2_score < p1_score) AS player2_wins,
    COUNT(*) FILTER (WHERE p1_score = p2_score) AS ties,
    COUNT(*) AS total_matches
  FROM shared_matches;
$$ LANGUAGE sql SECURITY DEFINER;

-- Best scores per course for a player
CREATE OR REPLACE FUNCTION public.get_best_scores(target_player UUID)
RETURNS TABLE (
  course_id UUID,
  course_name TEXT,
  difficulty TEXT,
  best_score INTEGER,
  best_relative_to_par INTEGER,
  times_played BIGINT
) AS $$
  SELECT
    c.id AS course_id,
    c.name AS course_name,
    c.difficulty,
    MIN(mp.total_score) AS best_score,
    MIN(mp.score_relative_to_par) AS best_relative_to_par,
    COUNT(*) AS times_played
  FROM public.match_participants mp
  JOIN public.matches m ON m.id = mp.match_id
  JOIN public.courses c ON c.id = m.course_id
  WHERE mp.player_id = target_player AND m.is_complete = TRUE
  GROUP BY c.id, c.name, c.difficulty
  ORDER BY c.name, c.difficulty;
$$ LANGUAGE sql SECURITY DEFINER;

-- Overall stats for a player
CREATE OR REPLACE FUNCTION public.get_player_stats(target_player UUID)
RETURNS TABLE (
  total_matches BIGINT,
  total_wins BIGINT,
  total_ties BIGINT,
  solo_matches BIGINT
) AS $$
  SELECT
    COUNT(DISTINCT m.id) AS total_matches,
    -- Only count as a win if you're the SOLE winner (not a tie)
    COUNT(DISTINCT m.id) FILTER (
      WHERE mp.is_winner = TRUE
        AND (SELECT COUNT(*) FROM public.match_participants mp2 WHERE mp2.match_id = m.id AND mp2.is_winner = TRUE) = 1
    ) AS total_wins,
    -- Count ties separately (multiple winners)
    COUNT(DISTINCT m.id) FILTER (
      WHERE mp.is_winner = TRUE
        AND (SELECT COUNT(*) FROM public.match_participants mp2 WHERE mp2.match_id = m.id AND mp2.is_winner = TRUE) > 1
    ) AS total_ties,
    COUNT(DISTINCT m.id) FILTER (
      WHERE (SELECT COUNT(*) FROM public.match_participants mp3 WHERE mp3.match_id = m.id) = 1
    ) AS solo_matches
  FROM public.matches m
  JOIN public.match_participants mp ON mp.match_id = m.id AND mp.player_id = target_player
  WHERE m.is_complete = TRUE;
$$ LANGUAGE sql SECURITY DEFINER;

-- Allow users to delete their own account
-- This runs with elevated privileges to delete auth.users record
CREATE OR REPLACE FUNCTION public.delete_user_account()
RETURNS void AS $$
DECLARE
  user_id UUID;
BEGIN
  -- Get the current user ID
  user_id := auth.uid();

  IF user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  -- Delete friendships
  DELETE FROM public.friendships WHERE requester_id = user_id OR addressee_id = user_id;

  -- Delete match_players entries
  DELETE FROM public.match_players WHERE player_id = user_id;

  -- Delete matches created by this user (cascade will handle scores and match_players)
  DELETE FROM public.matches WHERE created_by = user_id;

  -- Delete profile
  DELETE FROM public.profiles WHERE id = user_id;

  -- Delete the auth user (this will cascade to all auth-related data)
  DELETE FROM auth.users WHERE id = user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
