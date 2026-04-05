-- Matches table
CREATE TABLE public.matches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES public.courses(id),
  created_by UUID NOT NULL REFERENCES public.profiles(id),
  played_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  is_complete BOOLEAN DEFAULT FALSE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE INDEX idx_matches_created_by ON public.matches (created_by);
CREATE INDEX idx_matches_course ON public.matches (course_id);
CREATE INDEX idx_matches_played_at ON public.matches (played_at DESC);

-- Match participants
CREATE TABLE public.match_participants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id UUID NOT NULL REFERENCES public.matches(id) ON DELETE CASCADE,
  player_id UUID NOT NULL REFERENCES public.profiles(id),
  total_score INTEGER,
  score_relative_to_par INTEGER,
  is_winner BOOLEAN DEFAULT FALSE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  CONSTRAINT unique_match_player UNIQUE (match_id, player_id)
);

CREATE INDEX idx_match_participants_player ON public.match_participants (player_id);
CREATE INDEX idx_match_participants_match ON public.match_participants (match_id);

-- Hole scores
CREATE TABLE public.hole_scores (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  match_participant_id UUID NOT NULL REFERENCES public.match_participants(id) ON DELETE CASCADE,
  hole_number INTEGER NOT NULL CHECK (hole_number BETWEEN 1 AND 18),
  strokes INTEGER NOT NULL CHECK (strokes BETWEEN 1 AND 20),
  par INTEGER NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  CONSTRAINT unique_hole_score UNIQUE (match_participant_id, hole_number)
);

CREATE INDEX idx_hole_scores_participant ON public.hole_scores (match_participant_id);

-- RLS: matches
ALTER TABLE public.matches ENABLE ROW LEVEL SECURITY;

CREATE POLICY "matches_select"
  ON public.matches FOR SELECT TO authenticated
  USING (created_by = auth.uid());

CREATE POLICY "matches_insert"
  ON public.matches FOR INSERT TO authenticated
  WITH CHECK (created_by = auth.uid());

CREATE POLICY "matches_update"
  ON public.matches FOR UPDATE TO authenticated
  USING (created_by = auth.uid());

CREATE POLICY "matches_delete"
  ON public.matches FOR DELETE TO authenticated
  USING (created_by = auth.uid());

-- RLS: match_participants
ALTER TABLE public.match_participants ENABLE ROW LEVEL SECURITY;

CREATE POLICY "participants_select"
  ON public.match_participants FOR SELECT TO authenticated
  USING (
    player_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.matches m
      WHERE m.id = match_id AND m.created_by = auth.uid()
    )
  );

CREATE POLICY "participants_insert"
  ON public.match_participants FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.matches m
      WHERE m.id = match_id AND m.created_by = auth.uid()
    )
  );

CREATE POLICY "participants_update"
  ON public.match_participants FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.matches m
      WHERE m.id = match_id AND m.created_by = auth.uid()
    )
  );

-- RLS: hole_scores
ALTER TABLE public.hole_scores ENABLE ROW LEVEL SECURITY;

CREATE POLICY "hole_scores_select"
  ON public.hole_scores FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.match_participants mp
      WHERE mp.id = match_participant_id AND mp.player_id = auth.uid()
    )
  );

CREATE POLICY "hole_scores_insert"
  ON public.hole_scores FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.match_participants mp
      JOIN public.matches m ON m.id = mp.match_id
      WHERE mp.id = match_participant_id AND m.created_by = auth.uid()
    )
  );
