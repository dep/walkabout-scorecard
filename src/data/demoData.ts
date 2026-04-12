import { Match, Profile, Friendship, BestScore, HoleScore } from '../types';

export const DEMO_USER_ID = 'demo';

const alice: Profile = {
  id: 'demo-friend-1',
  username: 'alice_putts',
  display_name: 'Alice',
  avatar_url: null,
  push_token: null,
  created_at: '2024-01-10T00:00:00Z',
  updated_at: '2024-01-10T00:00:00Z',
};

const bob: Profile = {
  id: 'demo-friend-2',
  username: 'bogey_bob',
  display_name: 'Bob',
  avatar_url: null,
  push_token: null,
  created_at: '2024-02-01T00:00:00Z',
  updated_at: '2024-02-01T00:00:00Z',
};

const demoPlayer: Profile = {
  id: DEMO_USER_ID,
  username: 'demo',
  display_name: 'Demo Player',
  avatar_url: null,
  push_token: null,
  created_at: '2024-01-01T00:00:00Z',
  updated_at: '2024-01-01T00:00:00Z',
};

const demoCourse1 = {
  id: 'demo-course-1',
  name: 'Sunset Pines',
  difficulty: 'regular' as const,
  total_par: 36,
  hole_pars: Array(18).fill(2),
  created_at: '2024-01-01T00:00:00Z',
};

const demoCourse2 = {
  id: 'demo-course-2',
  name: 'Ocean Breeze',
  difficulty: 'hard' as const,
  total_par: 54,
  hole_pars: Array(18).fill(3),
  created_at: '2024-01-01T00:00:00Z',
};

// Generate hole scores for a participant given their total and the course hole pars
function makeHoleScores(participantId: string, holePars: number[], total: number): HoleScore[] {
  // Distribute total across holes proportionally to par, then adjust to hit exact total
  const base = holePars.map(p => p);
  let baseTotal = base.reduce((a, b) => a + b, 0);
  let diff = total - baseTotal;
  // Spread the difference across holes (add/subtract 1 at a time)
  let i = 0;
  while (diff !== 0) {
    const delta = diff > 0 ? 1 : -1;
    const next = base[i % 18] + delta;
    if (next >= 1) {
      base[i % 18] = next;
      diff -= delta;
    }
    i++;
  }
  return base.map((strokes, idx) => ({
    id: `${participantId}-h${idx + 1}`,
    match_participant_id: participantId,
    hole_number: idx + 1,
    strokes,
    par: holePars[idx],
    created_at: '',
  }));
}

export const DEMO_MATCHES: Match[] = [
  {
    id: 'demo-match-1',
    course_id: 'demo-course-1',
    created_by: DEMO_USER_ID,
    played_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    is_complete: true,
    notes: null,
    scoring_mode: 'hole-by-hole',
    created_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    course: demoCourse1,
    participants: [
      {
        id: 'demo-p1-1',
        match_id: 'demo-match-1',
        player_id: DEMO_USER_ID,
        total_score: 33,
        score_relative_to_par: -3,
        is_winner: true,
        created_at: '',
        player: demoPlayer,
        hole_scores: makeHoleScores('demo-p1-1', demoCourse1.hole_pars, 33),
      },
      {
        id: 'demo-p1-2',
        match_id: 'demo-match-1',
        player_id: alice.id,
        total_score: 37,
        score_relative_to_par: 1,
        is_winner: false,
        created_at: '',
        player: alice,
        hole_scores: makeHoleScores('demo-p1-2', demoCourse1.hole_pars, 37),
      },
    ],
  },
  {
    id: 'demo-match-2',
    course_id: 'demo-course-2',
    created_by: DEMO_USER_ID,
    played_at: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
    is_complete: true,
    notes: 'Great game!',
    scoring_mode: 'hole-by-hole',
    created_at: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
    course: demoCourse2,
    participants: [
      {
        id: 'demo-p2-1',
        match_id: 'demo-match-2',
        player_id: DEMO_USER_ID,
        total_score: 58,
        score_relative_to_par: 4,
        is_winner: false,
        created_at: '',
        player: demoPlayer,
        hole_scores: makeHoleScores('demo-p2-1', demoCourse2.hole_pars, 58),
      },
      {
        id: 'demo-p2-2',
        match_id: 'demo-match-2',
        player_id: bob.id,
        total_score: 55,
        score_relative_to_par: 1,
        is_winner: true,
        created_at: '',
        player: bob,
        hole_scores: makeHoleScores('demo-p2-2', demoCourse2.hole_pars, 55),
      },
    ],
  },
  {
    id: 'demo-match-3',
    course_id: 'demo-course-1',
    created_by: DEMO_USER_ID,
    played_at: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString(),
    is_complete: true,
    notes: null,
    scoring_mode: 'quick',
    created_at: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString(),
    course: demoCourse1,
    participants: [
      {
        id: 'demo-p3-1',
        match_id: 'demo-match-3',
        player_id: DEMO_USER_ID,
        total_score: 35,
        score_relative_to_par: -1,
        is_winner: true,
        created_at: '',
        player: demoPlayer,
        hole_scores: [],
      },
      {
        id: 'demo-p3-2',
        match_id: 'demo-match-3',
        player_id: alice.id,
        total_score: 35,
        score_relative_to_par: -1,
        is_winner: true,
        created_at: '',
        player: alice,
        hole_scores: [],
      },
    ],
  },
  {
    id: 'demo-match-4',
    course_id: 'demo-course-2',
    created_by: DEMO_USER_ID,
    played_at: new Date(Date.now() - 21 * 24 * 60 * 60 * 1000).toISOString(),
    is_complete: true,
    notes: null,
    scoring_mode: 'hole-by-hole',
    created_at: new Date(Date.now() - 21 * 24 * 60 * 60 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 21 * 24 * 60 * 60 * 1000).toISOString(),
    course: demoCourse2,
    participants: [
      {
        id: 'demo-p4-1',
        match_id: 'demo-match-4',
        player_id: DEMO_USER_ID,
        total_score: 52,
        score_relative_to_par: -2,
        is_winner: true,
        created_at: '',
        player: demoPlayer,
        hole_scores: makeHoleScores('demo-p4-1', demoCourse2.hole_pars, 52),
      },
    ],
  },
];

export const DEMO_STATS = {
  total_matches: 4,
  total_wins: 3,
  total_ties: 1,
  solo_matches: 1,
};

export const DEMO_BEST_SCORES: BestScore[] = [
  {
    course_id: 'demo-course-1',
    course_name: 'Sunset Pines',
    difficulty: 'regular',
    best_score: 33,
    best_relative_to_par: -3,
    times_played: 2,
  },
  {
    course_id: 'demo-course-2',
    course_name: 'Ocean Breeze',
    difficulty: 'hard',
    best_score: 52,
    best_relative_to_par: -2,
    times_played: 2,
  },
];

export const DEMO_FRIENDS: Profile[] = [alice, bob];

export const DEMO_SEARCHABLE_USERS: Profile[] = [
  { id: 'demo-user-3', username: 'charlie_chips', display_name: 'Charlie', avatar_url: null, push_token: null, created_at: '2024-03-01T00:00:00Z', updated_at: '2024-03-01T00:00:00Z' },
  { id: 'demo-user-4', username: 'diana_drives', display_name: 'Diana', avatar_url: null, push_token: null, created_at: '2024-03-05T00:00:00Z', updated_at: '2024-03-05T00:00:00Z' },
  { id: 'demo-user-5', username: 'eagle_eddie', display_name: 'Eddie', avatar_url: null, push_token: null, created_at: '2024-03-10T00:00:00Z', updated_at: '2024-03-10T00:00:00Z' },
  { id: 'demo-user-6', username: 'fairway_fiona', display_name: 'Fiona', avatar_url: null, push_token: null, created_at: '2024-03-15T00:00:00Z', updated_at: '2024-03-15T00:00:00Z' },
  { id: 'demo-user-7', username: 'green_greg', display_name: 'Greg', avatar_url: null, push_token: null, created_at: '2024-04-01T00:00:00Z', updated_at: '2024-04-01T00:00:00Z' },
  { id: 'demo-user-8', username: 'hole_in_one_hannah', display_name: 'Hannah', avatar_url: null, push_token: null, created_at: '2024-04-05T00:00:00Z', updated_at: '2024-04-05T00:00:00Z' },
  { id: 'demo-user-9', username: 'iron_ivan', display_name: 'Ivan', avatar_url: null, push_token: null, created_at: '2024-04-10T00:00:00Z', updated_at: '2024-04-10T00:00:00Z' },
  { id: 'demo-user-10', username: 'junior_jake', display_name: 'Jake', avatar_url: null, push_token: null, created_at: '2024-04-15T00:00:00Z', updated_at: '2024-04-15T00:00:00Z' },
];

export const DEMO_FRIENDSHIPS: Friendship[] = [
  {
    id: 'demo-fs-1',
    requester_id: DEMO_USER_ID,
    addressee_id: alice.id,
    status: 'accepted',
    created_at: '2024-01-15T00:00:00Z',
    updated_at: '2024-01-15T00:00:00Z',
    requester: demoPlayer,
    addressee: alice,
  },
  {
    id: 'demo-fs-2',
    requester_id: bob.id,
    addressee_id: DEMO_USER_ID,
    status: 'accepted',
    created_at: '2024-02-05T00:00:00Z',
    updated_at: '2024-02-05T00:00:00Z',
    requester: bob,
    addressee: demoPlayer,
  },
];
