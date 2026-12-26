import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  applyChessMove,
  calculateChessIntelReward,
  createInitialChessState,
  getLegalMoves,
  getLegalMovesForSquare,
  isKingInCheck,
  pickChessAiMove,
} from './chess';

describe('Chess engine', () => {
  it('initializes with 20 legal moves for White', () => {
    const state = createInitialChessState();
    const moves = getLegalMoves(state, 'w');
    assert.equal(moves.length, 20);
    assert.equal(state.inCheck, false);
    assert.equal(state.outcome, 'playing');
  });

  it('prevents leaving king in check (pinned piece cannot expose king)', () => {
    const state = createInitialChessState();
    // Clear board to test pin cleanly: White king e1, White rook e2, Black rook e8
    state.board = Array.from({ length: 8 }, () => Array(8).fill(null));
    state.board[7][4] = { type: 'k', color: 'w' };
    state.board[6][4] = { type: 'r', color: 'w' };
    state.board[0][4] = { type: 'r', color: 'b' };
    state.board[0][0] = { type: 'k', color: 'b' };
    state.castling = { wK: false, wQ: false, bK: false, bQ: false };

    const rookMoves = getLegalMovesForSquare(state, { row: 6, col: 4 });
    // Rook may only stay along e-file (rows 0..5 on col 4)
    assert.ok(rookMoves.length > 0);
    for (const m of rookMoves) {
      assert.equal(m.to.col, 4);
    }
  });

  it('detects Fool’s Mate checkmate accurately', () => {
    let state = createInitialChessState();
    // 1. f3 e5 2. g4 Qh4#
    state = applyChessMove(state, { from: { row: 6, col: 5 }, to: { row: 5, col: 5 } });
    state = applyChessMove(state, { from: { row: 1, col: 4 }, to: { row: 3, col: 4 } });
    state = applyChessMove(state, { from: { row: 6, col: 6 }, to: { row: 4, col: 6 } });
    state = applyChessMove(state, { from: { row: 0, col: 3 }, to: { row: 4, col: 7 } });

    assert.equal(isKingInCheck(state.board, 'w'), true);
    assert.equal(state.outcome, 'checkmate_loss');
  });

  it('supports pawn promotion to Queen automatically', () => {
    let state = createInitialChessState();
    state.board = Array.from({ length: 8 }, () => Array(8).fill(null));
    state.board[7][4] = { type: 'k', color: 'w' };
    state.board[1][0] = { type: 'p', color: 'w' };
    state.board[0][7] = { type: 'k', color: 'b' };
    state.castling = { wK: false, wQ: false, bK: false, bQ: false };

    const moves = getLegalMovesForSquare(state, { row: 1, col: 0 });
    assert.equal(moves.length, 1);
    assert.equal(moves[0].promotion, 'q');

    state = applyChessMove(state, moves[0]);
    assert.equal(state.board[0][0]?.type, 'q');
    assert.equal(state.board[0][0]?.color, 'w');
  });

  it('returns valid legal moves from AI across all difficulties', () => {
    const start = createInitialChessState();
    const afterWhite = applyChessMove(start, { from: { row: 6, col: 4 }, to: { row: 4, col: 4 } });
    const legal = getLegalMoves(afterWhite, 'b');

    for (const diff of ['easy', 'medium', 'hard'] as const) {
      const aiMove = pickChessAiMove(afterWhite, diff, () => 0);
      assert.ok(aiMove !== null);
      assert.ok(
        legal.some(
          (m) =>
            m.from.row === aiMove.from.row &&
            m.from.col === aiMove.from.col &&
            m.to.row === aiMove.to.row &&
            m.to.col === aiMove.to.col
        )
      );
    }
  });

  it('awards scaled Intelligence rewards for wins, draws, and committed games', () => {
    assert.equal(calculateChessIntelReward('easy', 'checkmate_win', 20), 5);
    assert.equal(calculateChessIntelReward('medium', 'checkmate_win', 30), 6);
    assert.equal(calculateChessIntelReward('hard', 'checkmate_win', 18), 10);
    assert.equal(calculateChessIntelReward('medium', 'stalemate', 20), 3);
    assert.equal(calculateChessIntelReward('hard', 'checkmate_loss', 12), 3);
    assert.equal(calculateChessIntelReward('easy', 'resign', 1), 0);
  });
});
