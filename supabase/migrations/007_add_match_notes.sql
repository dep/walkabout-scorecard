-- Add notes column to matches table
ALTER TABLE public.matches ADD COLUMN notes TEXT;

-- Add comment for documentation
COMMENT ON COLUMN public.matches.notes IS 'Optional user notes about the match';
