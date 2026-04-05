-- Function to send push notification when a match is logged
-- This will be called from the application layer or via a trigger

-- Create a table to store pending notifications (optional, for retry logic)
CREATE TABLE IF NOT EXISTS public.push_notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_id UUID NOT NULL REFERENCES public.profiles(id),
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  data JSONB DEFAULT '{}',
  sent BOOLEAN DEFAULT FALSE,
  sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  error_message TEXT
);

CREATE INDEX idx_push_notifications_recipient ON public.push_notifications(recipient_id);
CREATE INDEX idx_push_notifications_sent ON public.push_notifications(sent);

-- Enable RLS
ALTER TABLE public.push_notifications ENABLE ROW LEVEL SECURITY;

-- Users can only view their own notifications
CREATE POLICY "Users can view own notifications"
  ON public.push_notifications FOR SELECT
  TO authenticated
  USING (recipient_id = auth.uid());

-- Only system can insert notifications
CREATE POLICY "System can insert notifications"
  ON public.push_notifications FOR INSERT
  TO authenticated
  WITH CHECK (true);
