import { BoardPoint, PlayerColor, Move, TurnState, AIDifficulty } from '../types/nardi';
import { BossTraitType } from './audio';
import {
  findMaxTurnSequences,
  applyMove,
  getPipCount,
  getTrackPosition,
  getPointFromTrack,
  areAllCheckersInHome,
  BEAR_OFF_POINT,
  WHITE_HEAD_INDEX,
  BLACK_HEAD_INDEX,
} from './rules';

/**
 * Evaluates board state from the perspective of the given player,
 * tuned dynamically to AI difficulty and optional Story Boss personality trait.
 */
function evaluateBoard(
  board: BoardPoint[],
  player: PlayerColor,
  offCount: { white: number; black: number },
  deepAnalysis: boolean = false,
  bossTrait?: BossTraitType
): number {
  const opponent: PlayerColor = player === 'white' ? 'black' : 'white';
  const playerPips = getPipCount(board, player);
  const opponentPips = getPipCount(board, opponent);

  let score = 0;

  // 1. Borne off checkers (highest priority in endgame)
  const bearOffWeight = bossTrait === 'corrupt_warden' ? 76 : 68;
  score += offCount[player] * bearOffWeight;
  score -= offCount[opponent] * bearOffWeight;

  // 2. Pip count race weight tuned per personality
  const pipWeight =
    bossTrait === 'talkative'
      ? 2.25
      : bossTrait === 'nervous'
      ? 0.95
      : bossTrait === 'wall_builder'
      ? 1.15
      : 1.5;
  score += (opponentPips - playerPips) * pipWeight;

  // 3. Head status: leaving checkers on head vs escaping
  const headIdx = player === 'white' ? WHITE_HEAD_INDEX : BLACK_HEAD_INDEX;
  const checkersOnHead = board[headIdx].player === player ? board[headIdx].count : 0;
  const headPenalty =
    bossTrait === 'nervous'
      ? 2.2
      : bossTrait === 'grandmaster'
      ? 6.8
      : deepAnalysis
      ? 6.0
      : 4.2;
  score -= checkersOnHead * headPenalty;

  // 4. All checkers inside home
  const allInHome = areAllCheckersInHome(board, player, offCount[player]);
  if (allInHome) {
    score += 95;
  }

  // 5. Block & Prime creation + forward presence
  let consecutivePoints = 0;
  let maxConsecutive = 0;
  let primeScore = 0;
  let isolatedSingletons = 0;

  for (let track = 0; track < 24; track++) {
    const ptIdx = getPointFromTrack(player, track);
    const pt = board[ptIdx];
    if (pt.player === player && pt.count > 0) {
      consecutivePoints++;
      if (consecutivePoints > maxConsecutive) {
        maxConsecutive = consecutivePoints;
      }
      if (pt.count === 1 && track > 2 && track < 18) {
        isolatedSingletons++;
      }
      if (pt.count >= 2) {
        score += bossTrait === 'nervous' ? 4.4 : 2.8;
      }
      if (deepAnalysis || bossTrait === 'wall_builder') {
        if (track >= 10 && track <= 17) score += bossTrait === 'wall_builder' ? 4.2 : 2.7;
        if (track >= 18) score += 3.8;
        if (track > 0 && track < 18 && pt.count > 5) {
          score -= (pt.count - 5) * (bossTrait === 'academic' ? 5.2 : 4.2);
        }
      }
    } else {
      if (consecutivePoints >= 3) {
        primeScore += consecutivePoints * consecutivePoints * 1.9;
      }
      consecutivePoints = 0;
    }
  }
  if (consecutivePoints >= 3) {
    primeScore += consecutivePoints * consecutivePoints * 1.9;
  }

  const primeMultiplier =
    bossTrait === 'wall_builder'
      ? 2.15
      : bossTrait === 'talkative'
      ? 0.65
      : bossTrait === 'grandmaster'
      ? 1.35
      : 1.0;

  score += primeScore * primeMultiplier;
  if (maxConsecutive >= 5) score += bossTrait === 'wall_builder' ? 55 : 32;
  else if (maxConsecutive >= 4) score += bossTrait === 'wall_builder' ? 34 : 18;
  else if (maxConsecutive >= 3) score += bossTrait === 'wall_builder' ? 16 : 8;

  // Nervous bot dislikes leaving singletons scattered without backup
  if (bossTrait === 'nervous') {
    score -= isolatedSingletons * 3.5;
  }

  // 6. Deep Master & Wall/Warden analysis: blocking opponent's path
  if (deepAnalysis || bossTrait === 'wall_builder' || bossTrait === 'corrupt_warden') {
    let blockedOpponentMoves = 0;
    for (let i = 0; i < 24; i++) {
      const oppPt = board[i];
      if (oppPt.player === opponent && oppPt.count > 0) {
        const oppTrack = getTrackPosition(opponent, i);
        for (let d = 1; d <= 6; d++) {
          if (oppTrack + d < 24) {
            const targetIdx = getPointFromTrack(opponent, oppTrack + d);
            if (board[targetIdx].player === player && board[targetIdx].count > 0) {
              blockedOpponentMoves += oppPt.count >= 2 ? 1.4 : 1.0;
            }
          }
        }
      }
    }
    const blockWeight =
      bossTrait === 'wall_builder' || bossTrait === 'corrupt_warden' ? 3.2 : 2.5;
    score += blockedOpponentMoves * blockWeight;
  }

  return score;
}

/**
 * Chooses the best move sequence for AI according to difficulty level and optional boss trait.
 * Uses memoized classic rules engine (`findMaxTurnSequences`) for zero lag even on doubles.
 */
export function getAIMoveSequence(
  board: BoardPoint[],
  turn: TurnState,
  offCount: { white: number; black: number },
  difficulty: AIDifficulty,
  distracted: boolean = false,
  bossTrait?: BossTraitType
): Move[] {
  const validSequences = findMaxTurnSequences(board, turn, offCount);

  if (validSequences.length === 0) {
    return [];
  }

  // Easy without special strategic trait (or distracted easy boss)
  if (difficulty === 'easy' && !bossTrait) {
    const sorted = [...validSequences].sort((a, b) => {
      const aBear = a.filter(m => m.to === BEAR_OFF_POINT).length;
      const bBear = b.filter(m => m.to === BEAR_OFF_POINT).length;
      if (aBear !== bBear) return bBear - aBear;
      return Math.random() - 0.5;
    });
    const idx = Math.floor(Math.random() * Math.max(1, Math.min(sorted.length, 4)));
    return sorted[idx];
  }

  const useDeep =
    (difficulty === 'hard' || bossTrait === 'academic' || bossTrait === 'grandmaster') &&
    !distracted;

  const scored: { seq: Move[]; score: number }[] = [];

  for (const seq of validSequences) {
    let simulatedBoard = board.map(p => ({ ...p }));
    let simulatedOff = { ...offCount };

    for (const move of seq) {
      const result = applyMove(simulatedBoard, move, turn.player, simulatedOff);
      simulatedBoard = result.newBoard;
      simulatedOff = result.newOffCount;
    }

    let score = evaluateBoard(simulatedBoard, turn.player, simulatedOff, useDeep, bossTrait);

    if (useDeep) {
      const headIdx = turn.player === 'white' ? WHITE_HEAD_INDEX : BLACK_HEAD_INDEX;
      if (simulatedBoard[headIdx].count < board[headIdx].count) {
        score += 15;
      }
    } else if (difficulty === 'easy') {
      // Easy story bosses still follow their personality tendencies with natural human-like noise
      score += (Math.random() - 0.5) * (distracted ? 34 : 18);
    } else if (difficulty === 'medium' || distracted) {
      score += (Math.random() - 0.5) * (distracted ? 26 : 8);
    }

    scored.push({ seq, score });
  }

  scored.sort((a, b) => b.score - a.score);

  if (distracted && scored.length > 1) {
    const pickIdx =
      Math.random() < 0.65 ? Math.min(scored.length - 1, 1 + Math.floor(Math.random() * 2)) : 0;
    return scored[pickIdx].seq;
  }

  return scored[0].seq;
}
