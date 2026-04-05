-- Add scoring_mode column to matches table to track quick vs hole-by-hole mode
ALTER TABLE public.matches ADD COLUMN scoring_mode TEXT DEFAULT 'hole-by-hole';

-- Add comment for documentation
COMMENT ON COLUMN public.matches.scoring_mode IS 'Scoring mode used: quick or hole-by-hole';
