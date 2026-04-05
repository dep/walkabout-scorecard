import { create } from 'zustand';
import { Course, Profile } from '../types';

export type ScoringMode = 'hole-by-hole' | 'quick';

interface MatchStoreState {
  course: Course | null;
  players: Profile[];  // does NOT include current user (added separately)
  isSolo: boolean;
  scoringMode: ScoringMode;
  setCourse: (course: Course) => void;
  setPlayers: (players: Profile[], isSolo: boolean) => void;
  setScoringMode: (mode: ScoringMode) => void;
  reset: () => void;
}

export const useMatchStore = create<MatchStoreState>((set) => ({
  course: null,
  players: [],
  isSolo: false,
  scoringMode: 'hole-by-hole',
  setCourse: (course) => set({ course, players: [], isSolo: false }),
  setPlayers: (players, isSolo) => set({ players, isSolo }),
  setScoringMode: (scoringMode) => set({ scoringMode }),
  reset: () => set({ course: null, players: [], isSolo: false, scoringMode: 'hole-by-hole' }),
}));
