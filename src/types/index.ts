export interface Profile {
  id: string;
  username: string;
  display_name: string | null;
  avatar_url: string | null;
  push_token: string | null;
  created_at: string;
  updated_at: string;
}

export interface Course {
  id: string;
  name: string;
  difficulty: 'regular' | 'hard';
  total_par: number;
  hole_pars: number[];
  created_at: string;
}

export type FriendshipStatus = 'pending' | 'accepted' | 'declined';

export interface Friendship {
  id: string;
  requester_id: string;
  addressee_id: string;
  status: FriendshipStatus;
  created_at: string;
  updated_at: string;
  // Joined fields
  requester?: Profile;
  addressee?: Profile;
}

export interface Match {
  id: string;
  course_id: string;
  created_by: string;
  played_at: string;
  is_complete: boolean;
  notes: string | null;
  scoring_mode: 'quick' | 'hole-by-hole' | null;
  created_at: string;
  updated_at: string;
  // Joined fields
  course?: Course;
  participants?: MatchParticipant[];
}

export interface MatchParticipant {
  id: string;
  match_id: string;
  player_id: string;
  total_score: number | null;
  score_relative_to_par: number | null;
  is_winner: boolean;
  created_at: string;
  // Joined fields
  player?: Profile;
  hole_scores?: HoleScore[];
}

export interface HoleScore {
  id: string;
  match_participant_id: string;
  hole_number: number;
  strokes: number;
  par: number;
  created_at: string;
}

export interface HeadToHead {
  player1_wins: number;
  player2_wins: number;
  ties: number;
  total_matches: number;
}

export interface BestScore {
  course_id: string;
  course_name: string;
  difficulty: 'regular' | 'hard';
  best_score: number;
  best_relative_to_par: number;
  times_played: number;
}

// Local state type used during score entry
export interface LocalHoleScore {
  hole_number: number;
  strokes: number;
  par: number;
}

export interface NewMatchState {
  courseId: string | null;
  courseName: string | null;
  holePars: number[];
  playerIds: string[];  // includes current user
  isSolo: boolean;
}
