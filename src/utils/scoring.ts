import { LocalHoleScore, MatchParticipant } from '../types';

export function calculateTotal(holes: LocalHoleScore[]): number {
  return holes.reduce((sum, h) => sum + h.strokes, 0);
}

export function calculateRelativeToPar(holes: LocalHoleScore[]): number {
  return holes.reduce((sum, h) => sum + (h.strokes - h.par), 0);
}

export function formatRelativeToPar(value: number): string {
  if (value === 0) return 'E';
  return value > 0 ? `+${value}` : `${value}`;
}

export function getScoreColor(strokes: number, par: number): string {
  const diff = strokes - par;
  if (diff < -1) return '#4CAF50'; // Eagle or better — bright green
  if (diff === -1) return '#66BB6A'; // Birdie — green
  if (diff === 0) return '#212121'; // Par — neutral
  if (diff === 1) return '#EF5350'; // Bogey — red
  return '#B71C1C'; // Double bogey or worse — dark red
}

export function determineWinners(participants: { player_id: string; total_score: number | null }[]): string[] {
  const completed = participants.filter(p => p.total_score !== null);
  if (completed.length === 0) return [];
  const minScore = Math.min(...completed.map(p => p.total_score!));
  return completed.filter(p => p.total_score === minScore).map(p => p.player_id);
}

export function getHoleSummaryLabel(holeNumber: number): string {
  if (holeNumber <= 9) return 'Front 9';
  return 'Back 9';
}

/**
 * Distributes a total score across 18 holes.
 * Each hole starts at its par value; the remainder (total - sumOfPars) is
 * spread one stroke at a time across holes, starting from hole 1.
 * Minimum strokes per hole is 1.
 */
export function distributeTotal(total: number, holePars: number[]): number[] {
  const result = [...holePars];
  const parSum = result.reduce((a, b) => a + b, 0);
  let remainder = total - parSum;

  if (remainder === 0) return result;

  if (remainder > 0) {
    // Add strokes one at a time, cycling through holes
    let i = 0;
    while (remainder > 0) {
      result[i % result.length] += 1;
      remainder--;
      i++;
    }
  } else {
    // Remove strokes one at a time, cycling through holes, floor at 1
    let i = 0;
    while (remainder < 0) {
      const idx = i % result.length;
      if (result[idx] > 1) {
        result[idx] -= 1;
        remainder++;
      }
      i++;
    }
  }

  return result;
}
