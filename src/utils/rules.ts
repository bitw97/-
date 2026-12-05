import { BoardPoint, PlayerColor, Move, TurnState, WinType } from '../types/nardi';

export const BEAR_OFF_POINT = 24;
export const WHITE_HEAD_INDEX = 0; // Point 1
export const BLACK_HEAD_INDEX = 12; // Point 13

export function getInitialBoard(): BoardPoint[] {
  const points: BoardPoint[] = [];
  for (let i = 0; i < 24; i++) {
    if (i === WHITE_HEAD_INDEX) {
      points.push({ index: i, player: 'white', count: 15 });
    } else if (i === BLACK_HEAD_INDEX) {
      points.push({ index: i, player: 'black', count: 15 });
    } else {
      points.push({ index: i, player: null, count: 0 });
    }
  }
  return points;
}

/**
 * Returns track index [0..23] relative to the player's path:
 * White: 0..23 corresponds to board points 0..23
 * Black: starts at 12 (track 0), up to 23 (track 11), then 0 (track 12) up to 11 (track 23).
 */
export function getTrackPosition(player: PlayerColor, pointIndex: number): number {
  if (player === 'white') {
    return pointIndex;
  }
  if (pointIndex >= 12) {
    return pointIndex - 12;
  }
  return pointIndex + 12;
}

/**
 * Converts track position [0..23] back to the physical board point index [0..23]
 */
export function getPointFromTrack(player: PlayerColor, trackPos: number): number {
  if (player === 'white') {
    return trackPos;
  }
  if (trackPos < 12) {
    return trackPos + 12;
  }
  return trackPos - 12;
}

/**
 * Check if a physical board point is in the player's Home (Дім):
 * White Home: points 18..23 (Points 19..24)
 * Black Home: points 6..11 (Points 7..12)
 */
export function isPointInHome(player: PlayerColor, pointIndex: number): boolean {
  const track = getTrackPosition(player, pointIndex);
  return track >= 18 && track <= 23;
}

/**
 * Check if all checkers of a player are in their home quadrant (or already borne off).
 */
export function areAllCheckersInHome(
  board: BoardPoint[],
  player: PlayerColor,
  offCount: number
): boolean {
  if (offCount === 15) return true;
  let homeCheckersCount = 0;

  for (let i = 0; i < 24; i++) {
    const pt = board[i];
    if (pt.player === player && pt.count > 0) {
      if (!isPointInHome(player, i)) {
        return false;
      }
      homeCheckersCount += pt.count;
    }
  }

  return homeCheckersCount + offCount === 15;
}

/**
 * Calculate total pip count (remaining points to bear off all checkers)
 */
export function getPipCount(board: BoardPoint[], player: PlayerColor): number {
  let totalPips = 0;
  for (let i = 0; i < 24; i++) {
    const pt = board[i];
    if (pt.player === player && pt.count > 0) {
      const trackPos = getTrackPosition(player, i);
      const distToBearOff = 24 - trackPos;
      totalPips += distToBearOff * pt.count;
    }
  }
  return totalPips;
}

/**
 * Classic Long Backgammon Head Rule:
 * - On normal turns: strictly max 1 checker from the head per turn.
 * - Exception ONLY on the player's very first turn of the game when rolling 6-6, 4-4, or 3-3:
 *   up to 2 checkers may be taken from the head because opponent's head blocks point 13 (track 12).
 */
export function getMaxHeadMovesAllowed(turn: TurnState): number {
  const diceSource =
    turn.dice && turn.dice.length >= 2 ? turn.dice : turn.remainingDice || [];
  const isDouble =
    diceSource.length === 4 ||
    (diceSource.length >= 2 && diceSource[0] === diceSource[1]);

  if (turn.isFirstTurnOfGame && isDouble) {
    const val = diceSource[0];
    if (val === 6 || val === 4 || val === 3) {
      return 2;
    }
  }

  return 1;
}

/**
 * Classic Circular 6-Block Rule ("Правило шести"):
 * A player cannot build a continuous wall of 6 consecutive points if it blocks opponent's checkers
 * behind it with NO opponent checker ahead of the wall (along the opponent's path toward bear-off).
 */
export function hasIllegalSixBlock(
  board: BoardPoint[],
  player: PlayerColor,
  opponentOffCount: number
): boolean {
  if (opponentOffCount > 0) {
    return false;
  }

  const opponent: PlayerColor = player === 'white' ? 'black' : 'white';

  // Collect all occupied opponent tracks (from opponent's path perspective 0..23)
  let minOppCheckerTrack = 24;
  let maxOppCheckerTrack = -1;
  for (let i = 0; i < 24; i++) {
    if (board[i].player === opponent && board[i].count > 0) {
      const oppTrack = getTrackPosition(opponent, i);
      if (oppTrack < minOppCheckerTrack) minOppCheckerTrack = oppTrack;
      if (oppTrack > maxOppCheckerTrack) maxOppCheckerTrack = oppTrack;
    }
  }

  // Check all 6-consecutive blocks along player's track 0..23
  for (let startTrack = 0; startTrack <= 18; startTrack++) {
    let continuousCount = 0;
    let minPrimeOppTrack = 24;
    let maxPrimeOppTrack = -1;

    for (let offset = 0; offset < 6; offset++) {
      const trackIdx = startTrack + offset;
      const ptIdx = getPointFromTrack(player, trackIdx);
      if (board[ptIdx].player === player && board[ptIdx].count > 0) {
        continuousCount++;
        const oppTrack = getTrackPosition(opponent, ptIdx);
        if (oppTrack < minPrimeOppTrack) minPrimeOppTrack = oppTrack;
        if (oppTrack > maxPrimeOppTrack) maxPrimeOppTrack = oppTrack;
      } else {
        break;
      }
    }

    if (continuousCount === 6) {
      // Only forms a contiguous 6-point barrier on opponent's path if it doesn't wrap over opponent's bear-off
      if (maxPrimeOppTrack - minPrimeOppTrack === 5) {
        const hasOpponentBehind = minOppCheckerTrack < minPrimeOppTrack;
        const hasOpponentAhead = maxOppCheckerTrack > maxPrimeOppTrack;
        if (hasOpponentBehind && !hasOpponentAhead) {
          return true;
        }
      }
    }
  }

  return false;
}

/**
 * Generates raw immediate legal moves for a single checker WITHOUT turn-level lookahead filtering.
 */
function getRawMovesForChecker(
  board: BoardPoint[],
  fromIndex: number,
  turn: TurnState,
  offCount: { white: number; black: number }
): Move[] {
  const { player, remainingDice, headMovesCount } = turn;
  const pt = board[fromIndex];

  if (!pt || pt.player !== player || pt.count <= 0 || remainingDice.length === 0) {
    return [];
  }

  const headIndex = player === 'white' ? WHITE_HEAD_INDEX : BLACK_HEAD_INDEX;
  const isFromHead = fromIndex === headIndex;

  const maxHeadMoves = getMaxHeadMovesAllowed(turn);
  if (isFromHead && headMovesCount >= maxHeadMoves) {
    return [];
  }

  const playerOff = offCount[player];
  const opponent: PlayerColor = player === 'white' ? 'black' : 'white';
  const opponentOff = offCount[opponent];
  const allInHome = areAllCheckersInHome(board, player, playerOff);

  const fromTrack = getTrackPosition(player, fromIndex);
  const moves: Move[] = [];
  const uniqueDice = Array.from(new Set(remainingDice));

  const isTrackBlocked = (trackPos: number): boolean => {
    if (trackPos >= 24) return false;
    const ptIdx = getPointFromTrack(player, trackPos);
    const targetPt = board[ptIdx];
    return targetPt.player === opponent && targetPt.count > 0;
  };

  // 1. Single-die moves
  for (const die of uniqueDice) {
    const destTrack = fromTrack + die;

    if (destTrack < 24) {
      const destPointIdx = getPointFromTrack(player, destTrack);
      const destPt = board[destPointIdx];

      if (destPt.player === opponent && destPt.count > 0) {
        continue;
      }

      const simulatedBoard: BoardPoint[] = board.map(p => ({ ...p }));
      simulatedBoard[fromIndex].count--;
      if (simulatedBoard[fromIndex].count === 0) {
        simulatedBoard[fromIndex].player = null;
      }
      simulatedBoard[destPointIdx].count++;
      simulatedBoard[destPointIdx].player = player;

      if (hasIllegalSixBlock(simulatedBoard, player, opponentOff)) {
        continue;
      }

      moves.push({
        from: fromIndex,
        to: destPointIdx,
        dieValue: die,
        usedDice: [die],
        fromHead: isFromHead,
      });
    } else if (allInHome && isPointInHome(player, fromIndex)) {
      const distNeeded = 24 - fromTrack;

      if (die === distNeeded) {
        moves.push({
          from: fromIndex,
          to: BEAR_OFF_POINT,
          dieValue: die,
          usedDice: [die],
          fromHead: false,
        });
      } else if (die > distNeeded) {
        let hasFartherChecker = false;
        for (let track = 18; track < fromTrack; track++) {
          const ptIdx = getPointFromTrack(player, track);
          if (board[ptIdx].player === player && board[ptIdx].count > 0) {
            hasFartherChecker = true;
            break;
          }
        }

        if (!hasFartherChecker) {
          moves.push({
            from: fromIndex,
            to: BEAR_OFF_POINT,
            dieValue: die,
            usedDice: [die],
            fromHead: false,
          });
        }
      }
    }
  }

  // 2. Combined Multi-Dice Moves (single checker moving sum of 2+ dice cleanly in 1 drag/tap)
  if (remainingDice.length >= 2) {
    if (uniqueDice.length >= 2) {
      const d1 = uniqueDice[0];
      const d2 = uniqueDice[1];
      const sum = d1 + d2;
      const destTrack = fromTrack + sum;

      // Only allow 2-die combined on-board move (or exact bear-off if single die doesn't already bear off)
      const path1Clear = !isTrackBlocked(fromTrack + d1);
      const path2Clear = !isTrackBlocked(fromTrack + d2);

      if (path1Clear || path2Clear) {
        if (destTrack < 24) {
          const destPointIdx = getPointFromTrack(player, destTrack);
          const destPt = board[destPointIdx];

          if (destPt.player !== opponent || destPt.count === 0) {
            const simulatedBoard: BoardPoint[] = board.map(p => ({ ...p }));
            simulatedBoard[fromIndex].count--;
            if (simulatedBoard[fromIndex].count === 0) {
              simulatedBoard[fromIndex].player = null;
            }
            simulatedBoard[destPointIdx].count++;
            simulatedBoard[destPointIdx].player = player;

            if (!hasIllegalSixBlock(simulatedBoard, player, opponentOff)) {
              if (!moves.some(m => m.to === destPointIdx && m.usedDice.length === 2)) {
                moves.push({
                  from: fromIndex,
                  to: destPointIdx,
                  dieValue: sum,
                  usedDice: [d1, d2],
                  fromHead: isFromHead,
                });
              }
            }
          }
        } else if (
          allInHome &&
          isPointInHome(player, fromIndex) &&
          !moves.some(m => m.to === BEAR_OFF_POINT)
        ) {
          // Only offer combined bear-off when a single die alone can't bear this checker off
          const distNeeded = 24 - fromTrack;
          let canBearOff = false;
          if (sum === distNeeded) {
            canBearOff = true;
          } else if (sum > distNeeded) {
            let hasFartherChecker = false;
            for (let track = 18; track < fromTrack; track++) {
              const ptIdx = getPointFromTrack(player, track);
              if (board[ptIdx].player === player && board[ptIdx].count > 0) {
                hasFartherChecker = true;
                break;
              }
            }
            canBearOff = !hasFartherChecker;
          }

          if (canBearOff) {
            moves.push({
              from: fromIndex,
              to: BEAR_OFF_POINT,
              dieValue: sum,
              usedDice: [d1, d2],
              fromHead: false,
            });
          }
        }
      }
    } else {
      // Doubles (identical dice)
      const d = remainingDice[0];
      const maxSteps = remainingDice.length;

      for (let steps = 2; steps <= maxSteps; steps++) {
        const intermediateTrack = fromTrack + (steps - 1) * d;
        if (intermediateTrack >= 24 || isTrackBlocked(intermediateTrack)) {
          break;
        }

        const destTrack = fromTrack + steps * d;
        const sum = steps * d;
        const used = Array(steps).fill(d);

        if (destTrack < 24) {
          const destPointIdx = getPointFromTrack(player, destTrack);
          const destPt = board[destPointIdx];

          if (destPt.player !== opponent || destPt.count === 0) {
            const simulatedBoard: BoardPoint[] = board.map(p => ({ ...p }));
            simulatedBoard[fromIndex].count--;
            if (simulatedBoard[fromIndex].count === 0) {
              simulatedBoard[fromIndex].player = null;
            }
            simulatedBoard[destPointIdx].count++;
            simulatedBoard[destPointIdx].player = player;

            if (!hasIllegalSixBlock(simulatedBoard, player, opponentOff)) {
              if (!moves.some(m => m.to === destPointIdx && m.usedDice.length === steps)) {
                moves.push({
                  from: fromIndex,
                  to: destPointIdx,
                  dieValue: sum,
                  usedDice: used,
                  fromHead: isFromHead,
                });
              }
            }
          }
        } else if (
          allInHome &&
          isPointInHome(player, fromIndex) &&
          !moves.some(m => m.to === BEAR_OFF_POINT)
        ) {
          const distNeeded = 24 - fromTrack;
          let canBearOff = false;
          if (sum === distNeeded) {
            canBearOff = true;
          } else if (sum > distNeeded) {
            let hasFartherChecker = false;
            for (let track = 18; track < fromTrack; track++) {
              const ptIdx = getPointFromTrack(player, track);
              if (board[ptIdx].player === player && board[ptIdx].count > 0) {
                hasFartherChecker = true;
                break;
              }
            }
            canBearOff = !hasFartherChecker;
          }

          if (canBearOff) {
            moves.push({
              from: fromIndex,
              to: BEAR_OFF_POINT,
              dieValue: sum,
              usedDice: used,
              fromHead: false,
            });
          }
          break;
        }
      }
    }
  }

  return moves;
}

function getAllRawMoves(
  board: BoardPoint[],
  turn: TurnState,
  offCount: { white: number; black: number }
): { from: number; moves: Move[] }[] {
  const result: { from: number; moves: Move[] }[] = [];
  for (let i = 0; i < 24; i++) {
    const pt = board[i];
    if (pt.player === turn.player && pt.count > 0) {
      const moves = getRawMovesForChecker(board, i, turn, offCount);
      if (moves.length > 0) {
        result.push({ from: i, moves });
      }
    }
  }
  return result;
}

function serializeSearchState(
  board: BoardPoint[],
  remainingDice: number[],
  headMoves: number
): string {
  let bStr = '';
  for (let i = 0; i < 24; i++) {
    const pt = board[i];
    if (pt.count > 0 && pt.player) {
      bStr += `${i}${pt.player === 'white' ? 'w' : 'b'}${pt.count},`;
    }
  }
  const dStr = [...remainingDice].sort((a, b) => a - b).join('.');
  return `${bStr}|${dStr}|${headMoves}`;
}

/**
 * Computes the maximum (diceCount, diceSum) achievable from a given state (memoized).
 */
function computeBestOutcome(
  board: BoardPoint[],
  turn: TurnState,
  offCount: { white: number; black: number },
  memo: Map<string, { diceCount: number; diceSum: number }>
): { diceCount: number; diceSum: number } {
  if (turn.remainingDice.length === 0) {
    return { diceCount: 0, diceSum: 0 };
  }

  const key = serializeSearchState(board, turn.remainingDice, turn.headMovesCount);
  const cached = memo.get(key);
  if (cached) return cached;

  const sources = getAllRawMoves(board, turn, offCount);
  let best = { diceCount: 0, diceSum: 0 };

  for (const src of sources) {
    for (const move of src.moves) {
      const { newBoard, newOffCount } = applyMove(board, move, turn.player, offCount);
      const nextRemaining = [...turn.remainingDice];
      const used = move.usedDice || [move.dieValue];
      for (const d of used) {
        const idx = nextRemaining.indexOf(d);
        if (idx !== -1) nextRemaining.splice(idx, 1);
      }
      const nextHead = move.fromHead ? turn.headMovesCount + 1 : turn.headMovesCount;

      const sub = computeBestOutcome(
        newBoard,
        {
          ...turn,
          remainingDice: nextRemaining,
          headMovesCount: nextHead,
        },
        newOffCount,
        memo
      );

      const totalCount = used.length + sub.diceCount;
      const totalSum = used.reduce((a, b) => a + b, 0) + sub.diceSum;

      if (
        totalCount > best.diceCount ||
        (totalCount === best.diceCount && totalSum > best.diceSum)
      ) {
        best = { diceCount: totalCount, diceSum: totalSum };
      }
    }
  }

  memo.set(key, best);
  return best;
}

/**
 * Finds all optimal complete turn move sequences (single-die steps) achieving maximum dice usage.
 * Deduplicates identical resulting board states at each depth for instant AI evaluation even on doubles.
 */
export function findMaxTurnSequences(
  board: BoardPoint[],
  turn: TurnState,
  offCount: { white: number; black: number }
): Move[][] {
  if (turn.remainingDice.length === 0) return [];

  const memo = new Map<string, { diceCount: number; diceSum: number }>();
  const target = computeBestOutcome(board, turn, offCount, memo);
  if (target.diceCount === 0) return [];

  const sequences: Move[][] = [];
  const visitedAtEnd = new Set<string>();

  function dfs(
    curBoard: BoardPoint[],
    curOff: { white: number; black: number },
    remainingDice: number[],
    headMoves: number,
    usedCountSoFar: number,
    usedSumSoFar: number,
    path: Move[]
  ) {
    if (
      usedCountSoFar === target.diceCount &&
      usedSumSoFar === target.diceSum
    ) {
      const endKey = serializeSearchState(curBoard, remainingDice, headMoves);
      if (!visitedAtEnd.has(endKey)) {
        visitedAtEnd.add(endKey);
        sequences.push([...path]);
      }
      return;
    }

    if (remainingDice.length === 0) return;

    const curTurn: TurnState = {
      ...turn,
      remainingDice,
      headMovesCount: headMoves,
    };

    // Use only single-die steps inside sequence expansion so AI animates each checker step cleanly
    const uniqueDice = Array.from(new Set(remainingDice));
    const singleTurn: TurnState = {
      ...curTurn,
      remainingDice: uniqueDice.length === 1 ? [uniqueDice[0]] : uniqueDice,
    };

    const rawSources = getAllRawMoves(curBoard, curTurn, curOff);
    for (const src of rawSources) {
      for (const move of src.moves) {
        // Prefer single-die steps for AI clean animation unless combined is strictly identical
        if ((move.usedDice?.length || 1) > 1) continue;

        const { newBoard, newOffCount } = applyMove(curBoard, move, turn.player, curOff);
        const nextRemaining = [...remainingDice];
        const dieIdx = nextRemaining.indexOf(move.dieValue);
        if (dieIdx !== -1) nextRemaining.splice(dieIdx, 1);

        const nextHead = move.fromHead ? headMoves + 1 : headMoves;
        const subBest = computeBestOutcome(
          newBoard,
          { ...turn, remainingDice: nextRemaining, headMovesCount: nextHead },
          newOffCount,
          memo
        );

        const candCount = usedCountSoFar + 1 + subBest.diceCount;
        const candSum = usedSumSoFar + move.dieValue + subBest.diceSum;

        if (candCount === target.diceCount && candSum === target.diceSum) {
          dfs(
            newBoard,
            newOffCount,
            nextRemaining,
            nextHead,
            usedCountSoFar + 1,
            usedSumSoFar + move.dieValue,
            [...path, move]
          );
        }
      }
    }

    // Fallback in case a forced move relied on single-step check (rare)
    void singleTurn;
  }

  dfs(board, offCount, turn.remainingDice, turn.headMovesCount, 0, 0, []);

  // Fallback if only a combined move achieved target (should not happen since combined requires intermediate clear)
  if (sequences.length === 0) {
    const rawSources = getAllRawMoves(board, turn, offCount);
    for (const src of rawSources) {
      for (const move of src.moves) {
        const used = move.usedDice || [move.dieValue];
        if (used.length === target.diceCount) {
          sequences.push([move]);
        }
      }
    }
  }

  return sequences;
}

/**
 * Returns all valid moves for a single checker on `fromIndex` enforcing classic Long Backgammon
 * forced-maximum-dice rule ("обов'язково грати всі костяшки / більше число").
 */
export function getLegalMovesForChecker(
  board: BoardPoint[],
  fromIndex: number,
  turn: TurnState,
  offCount: { white: number; black: number }
): Move[] {
  const rawMoves = getRawMovesForChecker(board, fromIndex, turn, offCount);
  if (rawMoves.length === 0) return [];

  const memo = new Map<string, { diceCount: number; diceSum: number }>();
  const globalBest = computeBestOutcome(board, turn, offCount, memo);
  if (globalBest.diceCount === 0) return [];

  return rawMoves.filter(move => {
    const { newBoard, newOffCount } = applyMove(board, move, turn.player, offCount);
    const nextRemaining = [...turn.remainingDice];
    const used = move.usedDice || [move.dieValue];
    for (const d of used) {
      const idx = nextRemaining.indexOf(d);
      if (idx !== -1) nextRemaining.splice(idx, 1);
    }
    const nextHead = move.fromHead ? turn.headMovesCount + 1 : turn.headMovesCount;

    const sub = computeBestOutcome(
      newBoard,
      { ...turn, remainingDice: nextRemaining, headMovesCount: nextHead },
      newOffCount,
      memo
    );

    const totalCount = used.length + sub.diceCount;
    const totalSum = used.reduce((a, b) => a + b, 0) + sub.diceSum;
    return totalCount === globalBest.diceCount && totalSum === globalBest.diceSum;
  });
}

/**
 * Returns all possible legal moves across the whole board for the current turn,
 * strictly enforcing classic forced full-dice / highest-die usage.
 */
export function getAllLegalMoves(
  board: BoardPoint[],
  turn: TurnState,
  offCount: { white: number; black: number }
): { from: number; moves: Move[] }[] {
  const memo = new Map<string, { diceCount: number; diceSum: number }>();
  const globalBest = computeBestOutcome(board, turn, offCount, memo);
  if (globalBest.diceCount === 0) return [];

  const result: { from: number; moves: Move[] }[] = [];

  for (let i = 0; i < 24; i++) {
    const pt = board[i];
    if (pt.player === turn.player && pt.count > 0) {
      const rawMoves = getRawMovesForChecker(board, i, turn, offCount);
      const validMoves = rawMoves.filter(move => {
        const { newBoard, newOffCount } = applyMove(board, move, turn.player, offCount);
        const nextRemaining = [...turn.remainingDice];
        const used = move.usedDice || [move.dieValue];
        for (const d of used) {
          const idx = nextRemaining.indexOf(d);
          if (idx !== -1) nextRemaining.splice(idx, 1);
        }
        const nextHead = move.fromHead ? turn.headMovesCount + 1 : turn.headMovesCount;

        const sub = computeBestOutcome(
          newBoard,
          { ...turn, remainingDice: nextRemaining, headMovesCount: nextHead },
          newOffCount,
          memo
        );

        const totalCount = used.length + sub.diceCount;
        const totalSum = used.reduce((a, b) => a + b, 0) + sub.diceSum;
        return totalCount === globalBest.diceCount && totalSum === globalBest.diceSum;
      });

      if (validMoves.length > 0) {
        result.push({ from: i, moves: validMoves });
      }
    }
  }

  return result;
}

/**
 * Apply a move to a board and offCount copy, returning new states.
 */
export function applyMove(
  board: BoardPoint[],
  move: Move,
  player: PlayerColor,
  offCount: { white: number; black: number }
): { newBoard: BoardPoint[]; newOffCount: { white: number; black: number } } {
  const newBoard: BoardPoint[] = board.map(pt => ({ ...pt }));
  const newOffCount = { ...offCount };

  newBoard[move.from].count--;
  if (newBoard[move.from].count === 0) {
    newBoard[move.from].player = null;
  }

  if (move.to === BEAR_OFF_POINT) {
    newOffCount[player]++;
  } else {
    newBoard[move.to].count++;
    newBoard[move.to].player = player;
  }

  return { newBoard, newOffCount };
}

/**
 * Check if the game has ended and determine victory type (Оин, Марс, Домашній Марс).
 */
export function checkVictory(
  offCount: { white: number; black: number },
  board: BoardPoint[]
): { winner: PlayerColor; winType: WinType; points: number } | null {
  let winner: PlayerColor | null = null;
  let loser: PlayerColor | null = null;

  if (offCount.white === 15) {
    winner = 'white';
    loser = 'black';
  } else if (offCount.black === 15) {
    winner = 'black';
    loser = 'white';
  }

  if (!winner || !loser) return null;

  const loserOff = offCount[loser];

  if (loserOff > 0) {
    return { winner, winType: 'oin', points: 1 };
  }

  let loserAllInHome = true;
  for (let i = 0; i < 24; i++) {
    const pt = board[i];
    if (pt.player === loser && pt.count > 0) {
      if (!isPointInHome(loser, i)) {
        loserAllInHome = false;
        break;
      }
    }
  }

  if (!loserAllInHome) {
    return { winner, winType: 'home_mars', points: 3 };
  }

  return { winner, winType: 'mars', points: 2 };
}

/**
 * Returns a human-readable Ukrainian explanation of why a checker on `fromIndex` cannot move.
 */
export function explainIllegalCheckerClick(
  board: BoardPoint[],
  fromIndex: number,
  turn: TurnState,
  offCount: { white: number; black: number }
): string {
  const pt = board[fromIndex];
  if (!pt || pt.count === 0) return 'Порожній пункт.';
  if (pt.player !== turn.player) return 'Це шашка суперника.';

  const headIndex = turn.player === 'white' ? WHITE_HEAD_INDEX : BLACK_HEAD_INDEX;
  if (fromIndex === headIndex && turn.headMovesCount >= getMaxHeadMovesAllowed(turn)) {
    const maxAllowed = getMaxHeadMovesAllowed(turn);
    return `Не можна: правило голови (за хід знято максимум ${maxAllowed}).`;
  }

  // Check if raw move exists but is filtered by forced-max-dice rule
  const rawMoves = getRawMovesForChecker(board, fromIndex, turn, offCount);
  if (rawMoves.length > 0) {
    return 'За класичними правилами потрібно зіграти інший хід, щоб використати всі костяшки або більше число!';
  }

  const opponent: PlayerColor = turn.player === 'white' ? 'black' : 'white';
  const fromTrack = getTrackPosition(turn.player, fromIndex);
  const uniqueDice = Array.from(new Set(turn.remainingDice));
  const playerOff = offCount[turn.player];
  const opponentOff = offCount[opponent];
  const allInHome = areAllCheckersInHome(board, turn.player, playerOff);

  let blockedByOpponent = false;
  let blockedBySixRule = false;
  let cantBearOffYet = false;

  for (const die of uniqueDice) {
    const destTrack = fromTrack + die;
    if (destTrack < 24) {
      const destIdx = getPointFromTrack(turn.player, destTrack);
      const destPt = board[destIdx];
      if (destPt.player === opponent && destPt.count > 0) {
        blockedByOpponent = true;
      } else {
        const sim = board.map(p => ({ ...p }));
        sim[fromIndex].count--;
        if (sim[fromIndex].count === 0) sim[fromIndex].player = null;
        sim[destIdx].count++;
        sim[destIdx].player = turn.player;
        if (hasIllegalSixBlock(sim, turn.player, opponentOff)) {
          blockedBySixRule = true;
        }
      }
    } else if (!allInHome) {
      cantBearOffYet = true;
    }
  }

  if (blockedBySixRule) {
    return 'Заборонено: не можна будувати блок із 6 шашок без виходу суперника.';
  }
  if (blockedByOpponent) {
    return 'Хід заблоковано: потрібні пункти зайняті суперником.';
  }
  if (cantBearOffYet) {
    return 'Ще не можна скидати: спершу заведіть усі шашки в Дім.';
  }
  return 'Для цієї шашки немає доступних ходів за поточними костяшками.';
}

/**
 * Returns a human-readable Ukrainian explanation of why `fromIndex -> toIndex` is illegal.
 */
export function explainIllegalDestination(
  board: BoardPoint[],
  fromIndex: number,
  toIndex: number,
  turn: TurnState,
  offCount: { white: number; black: number }
): string {
  const fromTrack = getTrackPosition(turn.player, fromIndex);
  const opponent: PlayerColor = turn.player === 'white' ? 'black' : 'white';
  const opponentOff = offCount[opponent];
  const playerOff = offCount[turn.player];
  const allInHome = areAllCheckersInHome(board, turn.player, playerOff);

  // Check if destination was valid in raw moves but disallowed by forced full-dice rule
  const rawMoves = getRawMovesForChecker(board, fromIndex, turn, offCount);
  if (rawMoves.some(m => m.to === toIndex)) {
    return 'Цей хід заблокує використання другої костяшки (або менше число замість більшого). Зіграйте повний хід!';
  }

  if (toIndex === BEAR_OFF_POINT) {
    if (!allInHome) return 'Не можна скидати: не всі шашки ще у вашому Домі.';
    return 'Не вистачає очок костяшки або є дальніша шашка в Домі.';
  }

  const toTrack = getTrackPosition(turn.player, toIndex);
  const dist = toTrack - fromTrack;

  if (dist <= 0) {
    return 'У довгих нардах можна ходити лише вперед по колу.';
  }

  const destPt = board[toIndex];
  if (destPt.player === opponent && destPt.count > 0) {
    return `Пункт ${toIndex + 1} зайнятий шашкою суперника.`;
  }

  if (turn.remainingDice.includes(dist)) {
    const sim = board.map(p => ({ ...p }));
    sim[fromIndex].count--;
    if (sim[fromIndex].count === 0) sim[fromIndex].player = null;
    sim[toIndex].count++;
    sim[toIndex].player = turn.player;
    if (hasIllegalSixBlock(sim, turn.player, opponentOff)) {
      return 'Заборонено: блок із 6 шашок поспіль закриває шлях супернику.';
    }
  }

  return `Немає костяшки для ходу на ${dist} ${dist === 1 ? 'пункт' : dist < 5 ? 'пункти' : 'пунктів'}.`;
}
