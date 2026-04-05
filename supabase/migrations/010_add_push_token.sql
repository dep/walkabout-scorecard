-- Add push notification token column to profiles
ALTER TABLE public.profiles ADD COLUMN push_token TEXT;

-- Add comment for documentation
COMMENT ON COLUMN public.profiles.push_token IS 'Expo push notification token for sending notifications';

-- Create RLS policy for updating push token (users can only update their own)
CREATE POLICY "Users can update own push token"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);
