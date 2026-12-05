export type PlayerColor = 'white' | 'black';

export type GameMode = 'vs_ai' | 'pass_and_play';

export type AIDifficulty = 'easy' | 'medium' | 'hard';

export type GamePhase = 'rolling' | 'moving' | 'game_over';

export type WinType = 'oin' | 'mars' | 'home_mars';

export interface Move {
  from: number; // 0..23
  to: number; // 0..23 or 24 (bearing off)
  dieValue: number; // primary or first die value
  usedDice: number[]; // dice consumed by this move (e.g. [3], [3, 5], [4, 4])
  fromHead: boolean;
}

export interface TurnState {
  player: PlayerColor;
  dice: number[]; // e.g. [4, 2] or [5, 5, 5, 5]
  remainingDice: number[]; // dice yet to be used
  movesMade: Move[];
  headMovesCount: number; // how many checkers moved from head this turn
  isFirstTurnOfGame: boolean; // to check first double exception
}

export interface BoardPoint {
  index: number; // 0..23
  player: PlayerColor | null;
  count: number;
}

export interface GameStats {
  gamesPlayed: number;
  whiteWins: number;
  blackWins: number;
  marsWins: number;
  currentStreak: number;
  bestStreak: number;
  totalPlaySeconds?: number;
  averageGameSeconds?: number;
}

export interface MatchScore {
  targetPoints: number; // 1, 3, 5, 7
  white: number;
  black: number;
}
