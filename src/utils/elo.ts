import { UserRank } from '../types/online';
import { WinType } from '../types/nardi';

export function getRankFromRating(rating: number): UserRank {
  if (rating >= 1800) return 'Гросмейстер';
  if (rating >= 1500) return 'Майстер';
  if (rating >= 1300) return 'Любитель';
  return 'Новачок';
}

export function getRankBadge(rank: UserRank): { icon: string; color: string } {
  switch (rank) {
    case 'Гросмейстер':
      return { icon: '👑', color: 'text-amber-400 bg-amber-500/20 border-amber-400/40' };
    case 'Майстер':
      return { icon: '🥇', color: 'text-yellow-300 bg-yellow-500/20 border-yellow-400/40' };
    case 'Любитель':
      return { icon: '🥈', color: 'text-stone-300 bg-stone-500/20 border-stone-400/40' };
    case 'Новачок':
    default:
      return { icon: '🥉', color: 'text-amber-600 bg-amber-700/20 border-amber-600/40' };
  }
}

export function getRankBadgeLabel(rank: UserRank): string {
  const badge = getRankBadge(rank);
  return `${badge.icon} ${rank}`;
}

/**
 * Calculates ELO delta for winner and loser.
 * Normal win: K = 32
 * Mars win: K = 48
 * Home Mars: K = 64
 */
export function calculateEloDelta(
  winnerRating: number,
  loserRating: number,
  winType: WinType = 'oin'
): { winnerGain: number; loserLoss: number } {
  let kFactor = 32;
  if (winType === 'mars') kFactor = 48;
  else if (winType === 'home_mars') kFactor = 64;

  const expectedWinner = 1 / (1 + Math.pow(10, (loserRating - winnerRating) / 400));
  const change = Math.round(kFactor * (1 - expectedWinner));

  // Minimum 5 ELO gain/loss to always reward victory
  const finalDelta = Math.max(change, 6);

  return {
    winnerGain: finalDelta,
    loserLoss: finalDelta,
  };
}
