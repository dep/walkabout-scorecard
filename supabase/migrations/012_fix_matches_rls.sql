-- Update RLS policies for matches to allow participants (not just creators) to view matches

-- Drop existing restrictive policies
DROP POLICY IF EXISTS "matches_select" ON public.matches;
DROP POLICY IF EXISTS "matches_update" ON public.matches;
DROP POLICY IF EXISTS "matches_delete" ON public.matches;

-- Create new policy: allow select if user is creator OR participant
CREATE POLICY "matches_select"
  ON public.matches FOR SELECT TO authenticated
  USING (
    created_by = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.match_participants mp
      WHERE mp.match_id = matches.id AND mp.player_id = auth.uid()
    )
  );

-- Keep update restricted to creator only (only creator can edit match details)
CREATE POLICY "matches_update"
  ON public.matches FOR UPDATE TO authenticated
  USING (created_by = auth.uid());

-- Keep delete restricted to creator only (only creator can delete a match)
CREATE POLICY "matches_delete"
  ON public.matches FOR DELETE TO authenticated
  USING (created_by = auth.uid());

-- Also update match_participants select policy to be more permissive
DROP POLICY IF EXISTS "participants_select" ON public.match_participants;

CREATE POLICY "participants_select"
  ON public.match_participants FOR SELECT TO authenticated
  USING (true);
