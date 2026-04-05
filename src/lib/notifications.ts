import { supabase } from './supabase';
import { Match, MatchParticipant } from '../types';

const EXPO_PUSH_API_URL = 'https://exp.host/--/api/v2/push/send';

/**
 * Send push notification when a friend request is sent
 * @param addresseeId The ID of the user receiving the friend request
 * @param requesterName The display name of the user sending the request
 */
export async function notifyFriendRequest(addresseeId: string, requesterName: string): Promise<void> {
  try {
    // Get the recipient's push token
    const { data: recipient, error } = await supabase
      .from('profiles')
      .select('push_token, display_name, username')
      .eq('id', addresseeId)
      .single();

    if (error || !recipient || !recipient.push_token) {
      console.log('No push token found for recipient or error:', error);
      return;
    }

    const notification = {
      to: recipient.push_token,
      title: 'New Friend Request',
      body: `${requesterName} wants to be your friend!`,
      data: {
        type: 'friend_request',
        screen: '/(app)/(tabs)/friends',
      },
      sound: 'default',
    };

    await sendPushNotifications([notification]);
    console.log('Friend request notification sent');
  } catch (error) {
    console.error('Error sending friend request notification:', error);
  }
}

/**
 * Send push notifications to friends when a match is logged
 * @param matchId The ID of the match that was just created
 * @param currentUserId The ID of the user who logged the match (so we don't notify them)
 */
export async function notifyFriendsOfNewMatch(
  matchId: string,
  currentUserId: string
): Promise<void> {
  try {
    // Get match details with participants
    const { data: match, error: matchError } = await supabase
      .from('matches')
      .select(`
        *,
        course:courses(*),
        participants:match_participants(
          *,
          player:profiles(*)
        )
      `)
      .eq('id', matchId)
      .single();

    if (matchError || !match) {
      console.error('Error fetching match for notification:', matchError);
      return;
    }

    // Get the course name and current user's name
    const courseName = match.course?.name || 'Unknown Course';
    const currentUserParticipant = match.participants?.find(
      (p: MatchParticipant) => p.player_id === currentUserId
    );
    const currentUserName = 
      currentUserParticipant?.player?.display_name || 
      currentUserParticipant?.player?.username || 
      'Someone';

    // Find friends (other participants) to notify
    const friendsToNotify = match.participants?.filter(
      (p: MatchParticipant) => p.player_id !== currentUserId && p.player?.push_token
    ) || [];

    if (friendsToNotify.length === 0) {
      console.log('No friends with push tokens to notify');
      return;
    }

    // Prepare notifications for each friend
    const notifications = friendsToNotify.map((participant: MatchParticipant) => {
      const friendName = participant.player?.display_name || participant.player?.username;
      const totalScore = participant.total_score;
      const relativeToPar = participant.score_relative_to_par;
      
      let scoreText = '';
      if (totalScore !== null) {
        if (relativeToPar === 0) {
          scoreText = 'Even par';
        } else if (relativeToPar !== null && relativeToPar < 0) {
          scoreText = `${Math.abs(relativeToPar)} under par`;
        } else if (relativeToPar !== null && relativeToPar > 0) {
          scoreText = `${relativeToPar} over par`;
        }
      }

      return {
        to: participant.player?.push_token,
        title: `${currentUserName} logged a match with you!`,
        body: `You played ${courseName} and shot ${totalScore} (${scoreText})`,
        data: {
          matchId: matchId,
          type: 'new_match',
          courseName: courseName,
        },
        sound: 'default',
      };
    });

    // Send notifications via Expo Push API
    // Note: In production, you might want to use a server-side function or
    // Supabase Edge Function to keep the Expo access token secure
    await sendPushNotifications(notifications);

    console.log(`Sent ${notifications.length} push notifications`);
  } catch (error) {
    console.error('Error sending push notifications:', error);
  }
}

async function sendPushNotifications(notifications: any[]) {
  try {
    const response = await fetch(EXPO_PUSH_API_URL, {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Accept-encoding': 'gzip, deflate',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(notifications),
    });

    const responseData = await response.json();
    
    if (!response.ok) {
      console.error('Push notification API error:', responseData);
      throw new Error(responseData.message || 'Failed to send push notifications');
    }

    // Check for individual notification errors
    if (responseData.data) {
      responseData.data.forEach((result: any, index: number) => {
        if (result.status === 'error') {
          console.error(`Notification ${index} failed:`, result.message);
        }
      });
    }

    return responseData;
  } catch (error) {
    console.error('Error calling push notification API:', error);
    throw error;
  }
}

/**
 * Test function to send a notification to the current user
 */
export async function testPushNotification(pushToken: string): Promise<void> {
  try {
    const notification = {
      to: pushToken,
      title: 'Test Notification',
      body: 'Push notifications are working! 🎉',
      data: { type: 'test' },
      sound: 'default',
    };

    await sendPushNotifications([notification]);
    console.log('Test notification sent successfully');
  } catch (error) {
    console.error('Error sending test notification:', error);
    throw error;
  }
}
