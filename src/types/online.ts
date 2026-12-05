import { BoardPoint, PlayerColor, GamePhase, WinType } from './nardi';

export type UserRank = 'Новачок' | 'Любитель' | 'Майстер' | 'Гросмейстер';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  nickname: string;
  rating: number; // ELO rating (e.g. 1200 start)
  rank: UserRank;
  wins: number;
  losses: number;
  marsWins: number;
  friends: string[]; // uids of friends
  passwordHash?: string;
  isOnline?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface OnlineRoom {
  id: string;
  code: string; // 6-character room code (e.g. NRD-391)
  hostId: string;
  guestId: string | null;
  hostName: string;
  guestName: string | null;
  hostRating: number;
  guestRating: number | null;
  status: 'waiting' | 'playing' | 'finished' | 'abandoned';
  isRanked: boolean;
  board: BoardPoint[];
  turn: PlayerColor;
  dice: number[];
  remainingDice: number[];
  offCount: { white: number; black: number };
  phase: GamePhase;
  winner: PlayerColor | null;
  winType: WinType | null;
  eloDelta: { white: number; black: number } | null;
  headMovesCount: number;
  whiteFirstTurn: boolean;
  blackFirstTurn: boolean;
  liveDrag?: { player: PlayerColor; fromPoint: number | null } | null;
  updatedAt: number;
}

export interface GameInvite {
  id: string;
  fromUid: string;
  toUid: string;
  fromName: string;
  toName: string;
  fromRating: number;
  gameId: string;
  gameCode: string;
  status: 'pending' | 'accepted' | 'declined';
  createdAt: number;
}

export interface DirectChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  createdAt: number;
}
