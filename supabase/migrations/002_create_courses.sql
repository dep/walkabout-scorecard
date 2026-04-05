-- Courses table (predefined, seeded data)
CREATE TABLE public.courses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  difficulty TEXT NOT NULL CHECK (difficulty IN ('regular', 'hard')),
  total_par INTEGER NOT NULL,
  hole_pars INTEGER[] NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  CONSTRAINT unique_course_difficulty UNIQUE (name, difficulty)
);

CREATE INDEX idx_courses_name ON public.courses (name);

-- RLS: authenticated users can read, no client writes
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Courses viewable by authenticated users"
  ON public.courses FOR SELECT
  TO authenticated
  USING (true);
