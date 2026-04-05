import React from 'react';
import { usePushNotifications } from '../hooks/usePushNotifications';

// This provider initializes push notifications for the authenticated user
export function PushNotificationProvider({ children }: { children: React.ReactNode }) {
  // This hook handles registration and listening for notifications
  usePushNotifications();
  
  return <>{children}</>;
}
