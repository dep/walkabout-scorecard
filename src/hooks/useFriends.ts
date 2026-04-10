import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { Profile, Friendship } from '../types';
import { useAuth } from '../providers/AuthProvider';
import { notifyFriendRequest } from '../lib/notifications';
import { DEMO_FRIENDS, DEMO_SEARCHABLE_USERS } from '../data/demoData';

export function useFriends() {
  const { user, profile, isDemo } = useAuth();
  const [friends, setFriends] = useState<Profile[]>([]);
  const [incoming, setIncoming] = useState<Friendship[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchFriends = useCallback(async () => {
    if (isDemo) {
      setFriends(DEMO_FRIENDS);
      setIncoming([]);
      setLoading(false);
      return;
    }
    if (!user) return;
    setLoading(true);

    // Accepted friendships where current user is either side
    const { data: accepted } = await supabase
      .from('friendships')
      .select('*, requester:profiles!friendships_requester_id_fkey(*), addressee:profiles!friendships_addressee_id_fkey(*)')
      .eq('status', 'accepted')
      .or(`requester_id.eq.${user.id},addressee_id.eq.${user.id}`);

    const friendProfiles: Profile[] = (accepted ?? []).map((f: any) =>
      f.requester_id === user.id ? f.addressee : f.requester
    );
    setFriends(friendProfiles);

    // Pending requests addressed to current user
    const { data: pending } = await supabase
      .from('friendships')
      .select('*, requester:profiles!friendships_requester_id_fkey(*)')
      .eq('addressee_id', user.id)
      .eq('status', 'pending');

    setIncoming((pending ?? []) as Friendship[]);
    setLoading(false);
  }, [user, isDemo]);

  useEffect(() => { fetchFriends(); }, [fetchFriends]);

  async function sendRequest(addresseeId: string) {
    if (!user || !profile) return null;
    const { error } = await supabase.from('friendships').insert({
      requester_id: user.id,
      addressee_id: addresseeId,
    });
    
    if (error) {
      return error.message ?? null;
    }
    
    // Send push notification to the recipient
    const requesterName = profile.display_name || profile.username;
    notifyFriendRequest(addresseeId, requesterName).catch(err => {
      console.error('Failed to send friend request notification:', err);
    });
    
    return null;
  }

  async function respondToRequest(friendshipId: string, accept: boolean) {
    const { error } = await supabase
      .from('friendships')
      .update({ status: accept ? 'accepted' : 'declined', updated_at: new Date().toISOString() })
      .eq('id', friendshipId);
    if (!error) await fetchFriends();
    return error?.message ?? null;
  }

  async function removeFriend(friendId: string) {
    if (!user) return;
    await supabase
      .from('friendships')
      .delete()
      .or(
        `and(requester_id.eq.${user.id},addressee_id.eq.${friendId}),and(requester_id.eq.${friendId},addressee_id.eq.${user.id})`
      );
    await fetchFriends();
  }

  async function searchUsers(query: string): Promise<Profile[]> {
    if (query.length < 2) return [];
    if (isDemo) {
      const q = query.toLowerCase();
      return DEMO_SEARCHABLE_USERS.filter(u =>
        u.username.toLowerCase().includes(q) ||
        (u.display_name?.toLowerCase().includes(q) ?? false)
      );
    }
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .ilike('username', `%${query}%`)
      .neq('id', user?.id ?? '')
      .limit(20);
    return (data ?? []) as Profile[];
  }

  async function getFriendshipStatus(otherId: string): Promise<Friendship | null> {
    if (!user) return null;
    const { data } = await supabase
      .from('friendships')
      .select('*')
      .or(
        `and(requester_id.eq.${user.id},addressee_id.eq.${otherId}),and(requester_id.eq.${otherId},addressee_id.eq.${user.id})`
      )
      .maybeSingle();
    return data as Friendship | null;
  }

  return { friends, incoming, loading, refetch: fetchFriends, sendRequest, respondToRequest, removeFriend, searchUsers, getFriendshipStatus };
}
