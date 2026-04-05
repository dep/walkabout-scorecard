-- Add DELETE policy for hole_scores to allow editing matches
CREATE POLICY "hole_scores_delete"
  ON public.hole_scores FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.match_participants mp
      JOIN public.matches m ON m.id = mp.match_id
      WHERE mp.id = match_participant_id AND m.created_by = auth.uid()
    )
  );
