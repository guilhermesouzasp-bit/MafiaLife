export type ChessColor = 'w' | 'b';
export type ChessPieceType = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';

export interface ChessPiece {
  type: ChessPieceType;
  color: ChessColor;
}

export interface ChessCoord {
  row: number;
  col: number;
}

export interface ChessMove {
  from: ChessCoord;
  to: ChessCoord;
  promotion?: ChessPieceType;
  isCastle?: 'kingside' | 'queenside';
  captured?: ChessPiece | null;
}

export interface ChessCastlingRights {
  wK: boolean;
  wQ: boolean;
  bK: boolean;
  bQ: boolean;
}

export type ChessDifficulty = 'easy' | 'medium' | 'hard';

export type ChessOutcome =
  | 'playing'
  | 'checkmate_win'
  | 'checkmate_loss'
  | 'stalemate'
  | 'draw_material'
  | 'draw_moves'
  | 'resign';

export interface ChessGameState {
  board: (ChessPiece | null)[][];
  turn: ChessColor;
  castling: ChessCastlingRights;
  enPassant: ChessCoord | null;
  halfMoveClock: number;
  fullMoveNumber: number;
  capturedByWhite: ChessPiece[];
  capturedByBlack: ChessPiece[];
  lastMove: ChessMove | null;
  inCheck: boolean;
  outcome: ChessOutcome;
  history: string[];
}

export const CHESS_DIFFICULTIES: {
  id: ChessDifficulty;
  name: string;
  elo: string;
  desc: string;
  winIntel: number;
}[] = [
  {
    id: 'easy',
    name: 'Amador do Bar',
    elo: '900',
    desc: 'Aberturas simples e descuidos ocasionais.',
    winIntel: 4,
  },
  {
    id: 'medium',
    name: 'Enxadrista do Clube',
    elo: '1350',
    desc: 'Protege peças, domina o centro e explora erros.',
    winIntel: 6,
  },
  {
    id: 'hard',
    name: 'Mestre de New Nort',
    elo: '1750',
    desc: 'Cálculo sólido, tática precisa e pressão contínua.',
    winIntel: 9,
  },
];

export const PIECE_GLYPHS: Record<ChessColor, Record<ChessPieceType, string>> = {
  w: { k: '♔', q: '♕', r: '♖', b: '♗', n: '♘', p: '♙' },
  b: { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' },
};

const PIECE_VALUES: Record<ChessPieceType, number> = {
  p: 100,
  n: 320,
  b: 335,
  r: 500,
  q: 900,
  k: 20000,
};

const PAWN_PST = [
  [0, 0, 0, 0, 0, 0, 0, 0],
  [50, 50, 50, 50, 50, 50, 50, 50],
  [10, 10, 20, 32, 32, 20, 10, 10],
  [5, 5, 10, 27, 27, 10, 5, 5],
  [0, 0, 4, 22, 22, 4, 0, 0],
  [5, -4, -8, 2, 2, -8, -4, 5],
  [5, 10, 10, -18, -18, 10, 10, 5],
  [0, 0, 0, 0, 0, 0, 0, 0],
];

const KNIGHT_PST = [
  [-50, -40, -30, -30, -30, -30, -40, -50],
  [-40, -20, 0, 2, 2, 0, -20, -40],
  [-30, 0, 12, 16, 16, 12, 0, -30],
  [-30, 5, 16, 22, 22, 16, 5, -30],
  [-30, 2, 16, 22, 22, 16, 2, -30],
  [-30, 5, 12, 16, 16, 12, 5, -30],
  [-40, -20, 0, 5, 5, 0, -20, -40],
  [-50, -40, -30, -30, -30, -30, -40, -50],
];

const BISHOP_PST = [
  [-20, -10, -10, -10, -10, -10, -10, -20],
  [-10, 2, 0, 0, 0, 0, 2, -10],
  [-10, 0, 8, 10, 10, 8, 0, -10],
  [-10, 6, 6, 12, 12, 6, 6, -10],
  [-10, 0, 10, 12, 12, 10, 0, -10],
  [-10, 10, 10, 10, 10, 10, 10, -10],
  [-10, 6, 0, 0, 0, 0, 6, -10],
  [-20, -10, -10, -10, -10, -10, -10, -20],
];

const ROOK_PST = [
  [0, 0, 0, 2, 2, 0, 0, 0],
  [5, 10, 10, 10, 10, 10, 10, 5],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [0, 0, 2, 6, 6, 2, 0, 0],
];

const QUEEN_PST = [
  [-20, -10, -10, -5, -5, -10, -10, -20],
  [-10, 0, 0, 0, 0, 0, 0, -10],
  [-10, 0, 5, 5, 5, 5, 0, -10],
  [-5, 0, 5, 6, 6, 5, 0, -5],
  [0, 0, 5, 6, 6, 5, 0, -5],
  [-10, 5, 5, 5, 5, 5, 0, -10],
  [-10, 0, 5, 0, 0, 0, 0, -10],
  [-20, -10, -10, -5, -5, -10, -10, -20],
];

const KING_PST = [
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-20, -30, -30, -40, -40, -30, -30, -20],
  [-10, -20, -20, -20, -20, -20, -20, -10],
  [20, 20, 0, 0, 0, 0, 20, 20],
  [20, 30, 10, 0, 0, 10, 30, 20],
];

const PST_MAP: Record<ChessPieceType, number[][]> = {
  p: PAWN_PST,
  n: KNIGHT_PST,
  b: BISHOP_PST,
  r: ROOK_PST,
  q: QUEEN_PST,
  k: KING_PST,
};

function oppositeColor(c: ChessColor): ChessColor {
  return c === 'w' ? 'b' : 'w';
}

function inBounds(r: number, c: number): boolean {
  return r >= 0 && r < 8 && c >= 0 && c < 8;
}

export function cloneBoard(board: (ChessPiece | null)[][]): (ChessPiece | null)[][] {
  return board.map((row) => row.map((p) => (p ? { ...p } : null)));
}

export function coordToAlgebraic(coord: ChessCoord): string {
  const files = 'abcdefgh';
  return `${files[coord.col]}${8 - coord.row}`;
}

export function createInitialChessState(): ChessGameState {
  const emptyRow = () => Array<ChessPiece | null>(8).fill(null);
  const backRank: ChessPieceType[] = ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'];
  const board: (ChessPiece | null)[][] = [
    backRank.map((type) => ({ type, color: 'b' })),
    Array.from({ length: 8 }, () => ({ type: 'p', color: 'b' })),
    emptyRow(),
    emptyRow(),
    emptyRow(),
    emptyRow(),
    Array.from({ length: 8 }, () => ({ type: 'p', color: 'w' })),
    backRank.map((type) => ({ type, color: 'w' })),
  ];

  return {
    board,
    turn: 'w',
    castling: { wK: true, wQ: true, bK: true, bQ: true },
    enPassant: null,
    halfMoveClock: 0,
    fullMoveNumber: 1,
    capturedByWhite: [],
    capturedByBlack: [],
    lastMove: null,
    inCheck: false,
    outcome: 'playing',
    history: [],
  };
}

export function findKing(board: (ChessPiece | null)[][], color: ChessColor): ChessCoord | null {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (p && p.color === color && p.type === 'k') return { row: r, col: c };
    }
  }
  return null;
}

export function isSquareAttacked(
  board: (ChessPiece | null)[][],
  targetRow: number,
  targetCol: number,
  byColor: ChessColor
): boolean {
  // Pawn attacks
  const pawnDir = byColor === 'w' ? 1 : -1;
  for (const dc of [-1, 1]) {
    const pr = targetRow + pawnDir;
    const pc = targetCol + dc;
    if (inBounds(pr, pc)) {
      const p = board[pr][pc];
      if (p && p.color === byColor && p.type === 'p') return true;
    }
  }

  // Knight attacks
  const knightOffsets = [
    [-2, -1], [-2, 1], [-1, -2], [-1, 2],
    [1, -2], [1, 2], [2, -1], [2, 1],
  ];
  for (const [dr, dc] of knightOffsets) {
    const nr = targetRow + dr;
    const nc = targetCol + dc;
    if (inBounds(nr, nc)) {
      const p = board[nr][nc];
      if (p && p.color === byColor && p.type === 'n') return true;
    }
  }

  // King attacks
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const kr = targetRow + dr;
      const kc = targetCol + dc;
      if (inBounds(kr, kc)) {
        const p = board[kr][kc];
        if (p && p.color === byColor && p.type === 'k') return true;
      }
    }
  }

  // Diagonal rays (bishop/queen)
  const diagDirs = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  for (const [dr, dc] of diagDirs) {
    let r = targetRow + dr;
    let c = targetCol + dc;
    while (inBounds(r, c)) {
      const p = board[r][c];
      if (p) {
        if (p.color === byColor && (p.type === 'b' || p.type === 'q')) return true;
        break;
      }
      r += dr;
      c += dc;
    }
  }

  // Orthogonal rays (rook/queen)
  const orthoDirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  for (const [dr, dc] of orthoDirs) {
    let r = targetRow + dr;
    let c = targetCol + dc;
    while (inBounds(r, c)) {
      const p = board[r][c];
      if (p) {
        if (p.color === byColor && (p.type === 'r' || p.type === 'q')) return true;
        break;
      }
      r += dr;
      c += dc;
    }
  }

  return false;
}

export function isKingInCheck(board: (ChessPiece | null)[][], color: ChessColor): boolean {
  const king = findKing(board, color);
  if (!king) return false;
  return isSquareAttacked(board, king.row, king.col, oppositeColor(color));
}

function generatePseudoLegalMoves(
  state: ChessGameState,
  color: ChessColor
): ChessMove[] {
  const moves: ChessMove[] = [];
  const { board, castling, enPassant } = state;

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (!piece || piece.color !== color) continue;
      const from: ChessCoord = { row: r, col: c };

      if (piece.type === 'p') {
        const dir = color === 'w' ? -1 : 1;
        const startRow = color === 'w' ? 6 : 1;
        const promoRow = color === 'w' ? 0 : 7;

        const r1 = r + dir;
        if (inBounds(r1, c) && !board[r1][c]) {
          moves.push({
            from,
            to: { row: r1, col: c },
            ...(r1 === promoRow ? { promotion: 'q' as ChessPieceType } : {}),
          });
          const r2 = r + dir * 2;
          if (r === startRow && inBounds(r2, c) && !board[r2][c]) {
            moves.push({ from, to: { row: r2, col: c } });
          }
        }

        for (const dc of [-1, 1]) {
          const nc = c + dc;
          if (!inBounds(r1, nc)) continue;
          const target = board[r1][nc];
          if (target && target.color !== color) {
            moves.push({
              from,
              to: { row: r1, col: nc },
              captured: target,
              ...(r1 === promoRow ? { promotion: 'q' as ChessPieceType } : {}),
            });
          } else if (enPassant && enPassant.row === r1 && enPassant.col === nc) {
            const epTarget = board[r][nc];
            if (epTarget && epTarget.color !== color && epTarget.type === 'p') {
              moves.push({
                from,
                to: { row: r1, col: nc },
                captured: epTarget,
              });
            }
          }
        }
      } else if (piece.type === 'n') {
        const offsets = [
          [-2, -1], [-2, 1], [-1, -2], [-1, 2],
          [1, -2], [1, 2], [2, -1], [2, 1],
        ];
        for (const [dr, dc] of offsets) {
          const nr = r + dr;
          const nc = c + dc;
          if (!inBounds(nr, nc)) continue;
          const target = board[nr][nc];
          if (!target || target.color !== color) {
            moves.push({ from, to: { row: nr, col: nc }, captured: target });
          }
        }
      } else if (piece.type === 'b' || piece.type === 'r' || piece.type === 'q') {
        const dirs =
          piece.type === 'b'
            ? [[-1, -1], [-1, 1], [1, -1], [1, 1]]
            : piece.type === 'r'
            ? [[-1, 0], [1, 0], [0, -1], [0, 1]]
            : [
                [-1, -1], [-1, 1], [1, -1], [1, 1],
                [-1, 0], [1, 0], [0, -1], [0, 1],
              ];
        for (const [dr, dc] of dirs) {
          let nr = r + dr;
          let nc = c + dc;
          while (inBounds(nr, nc)) {
            const target = board[nr][nc];
            if (!target) {
              moves.push({ from, to: { row: nr, col: nc } });
            } else {
              if (target.color !== color) {
                moves.push({ from, to: { row: nr, col: nc }, captured: target });
              }
              break;
            }
            nr += dr;
            nc += dc;
          }
        }
      } else if (piece.type === 'k') {
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            if (dr === 0 && dc === 0) continue;
            const nr = r + dr;
            const nc = c + dc;
            if (!inBounds(nr, nc)) continue;
            const target = board[nr][nc];
            if (!target || target.color !== color) {
              moves.push({ from, to: { row: nr, col: nc }, captured: target });
            }
          }
        }

        const backRow = color === 'w' ? 7 : 0;
        const enemy = oppositeColor(color);
        if (r === backRow && c === 4 && !isSquareAttacked(board, backRow, 4, enemy)) {
          const canK = color === 'w' ? castling.wK : castling.bK;
          const canQ = color === 'w' ? castling.wQ : castling.bQ;
          if (
            canK &&
            !board[backRow][5] &&
            !board[backRow][6] &&
            board[backRow][7]?.type === 'r' &&
            board[backRow][7]?.color === color &&
            !isSquareAttacked(board, backRow, 5, enemy) &&
            !isSquareAttacked(board, backRow, 6, enemy)
          ) {
            moves.push({ from, to: { row: backRow, col: 6 }, isCastle: 'kingside' });
          }
          if (
            canQ &&
            !board[backRow][1] &&
            !board[backRow][2] &&
            !board[backRow][3] &&
            board[backRow][0]?.type === 'r' &&
            board[backRow][0]?.color === color &&
            !isSquareAttacked(board, backRow, 3, enemy) &&
            !isSquareAttacked(board, backRow, 2, enemy)
          ) {
            moves.push({ from, to: { row: backRow, col: 2 }, isCastle: 'queenside' });
          }
        }
      }
    }
  }

  return moves;
}

function applyMoveRaw(
  board: (ChessPiece | null)[][],
  move: ChessMove,
  enPassant: ChessCoord | null
): { nextBoard: (ChessPiece | null)[][]; captured: ChessPiece | null } {
  const nextBoard = cloneBoard(board);
  const moving = nextBoard[move.from.row][move.from.col];
  if (!moving) return { nextBoard, captured: null };

  let captured = nextBoard[move.to.row][move.to.col];

  // En passant capture
  if (
    moving.type === 'p' &&
    enPassant &&
    move.to.row === enPassant.row &&
    move.to.col === enPassant.col &&
    !captured
  ) {
    captured = nextBoard[move.from.row][move.to.col];
    nextBoard[move.from.row][move.to.col] = null;
  }

  nextBoard[move.from.row][move.from.col] = null;
  nextBoard[move.to.row][move.to.col] = move.promotion
    ? { type: move.promotion, color: moving.color }
    : moving;

  // Castling rook shift
  if (move.isCastle === 'kingside') {
    const r = move.from.row;
    nextBoard[r][5] = nextBoard[r][7];
    nextBoard[r][7] = null;
  } else if (move.isCastle === 'queenside') {
    const r = move.from.row;
    nextBoard[r][3] = nextBoard[r][0];
    nextBoard[r][0] = null;
  }

  return { nextBoard, captured };
}

export function getLegalMoves(
  state: ChessGameState,
  color: ChessColor = state.turn
): ChessMove[] {
  const pseudo = generatePseudoLegalMoves(state, color);
  return pseudo.filter((move) => {
    const { nextBoard } = applyMoveRaw(state.board, move, state.enPassant);
    return !isKingInCheck(nextBoard, color);
  });
}

export function getLegalMovesForSquare(
  state: ChessGameState,
  coord: ChessCoord
): ChessMove[] {
  const piece = state.board[coord.row]?.[coord.col];
  if (!piece || piece.color !== state.turn || state.outcome !== 'playing') return [];
  return getLegalMoves(state, state.turn).filter(
    (m) => m.from.row === coord.row && m.from.col === coord.col
  );
}

function hasInsufficientMaterial(board: (ChessPiece | null)[][]): boolean {
  const pieces: ChessPiece[] = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (p && p.type !== 'k') pieces.push(p);
    }
  }
  if (pieces.length === 0) return true;
  if (pieces.length === 1 && (pieces[0].type === 'n' || pieces[0].type === 'b')) return true;
  if (
    pieces.length === 2 &&
    pieces[0].color !== pieces[1].color &&
    (pieces[0].type === 'n' || pieces[0].type === 'b') &&
    (pieces[1].type === 'n' || pieces[1].type === 'b')
  ) {
    return true;
  }
  return false;
}

export function applyChessMove(state: ChessGameState, move: ChessMove): ChessGameState {
  if (state.outcome !== 'playing') return state;
  const moving = state.board[move.from.row][move.from.col];
  if (!moving || moving.color !== state.turn) return state;

  const { nextBoard, captured } = applyMoveRaw(state.board, move, state.enPassant);
  const nextCastling: ChessCastlingRights = { ...state.castling };

  if (moving.type === 'k') {
    if (moving.color === 'w') {
      nextCastling.wK = false;
      nextCastling.wQ = false;
    } else {
      nextCastling.bK = false;
      nextCastling.bQ = false;
    }
  }
  if (move.from.row === 7 && move.from.col === 7) nextCastling.wK = false;
  if (move.from.row === 7 && move.from.col === 0) nextCastling.wQ = false;
  if (move.from.row === 0 && move.from.col === 7) nextCastling.bK = false;
  if (move.from.row === 0 && move.from.col === 0) nextCastling.bQ = false;
  if (move.to.row === 7 && move.to.col === 7) nextCastling.wK = false;
  if (move.to.row === 7 && move.to.col === 0) nextCastling.wQ = false;
  if (move.to.row === 0 && move.to.col === 7) nextCastling.bK = false;
  if (move.to.row === 0 && move.to.col === 0) nextCastling.bQ = false;

  let nextEnPassant: ChessCoord | null = null;
  if (moving.type === 'p' && Math.abs(move.to.row - move.from.row) === 2) {
    nextEnPassant = {
      row: (move.from.row + move.to.row) / 2,
      col: move.from.col,
    };
  }

  const nextTurn = oppositeColor(state.turn);
  const nextHalfMoveClock = moving.type === 'p' || captured ? 0 : state.halfMoveClock + 1;
  const nextFullMoveNumber = state.turn === 'b' ? state.fullMoveNumber + 1 : state.fullMoveNumber;
  const nextCapturedWhite =
    state.turn === 'w' && captured
      ? [...state.capturedByWhite, captured]
      : state.capturedByWhite;
  const nextCapturedBlack =
    state.turn === 'b' && captured
      ? [...state.capturedByBlack, captured]
      : state.capturedByBlack;

  const moveLabel = move.isCastle === 'kingside'
    ? 'O-O'
    : move.isCastle === 'queenside'
    ? 'O-O-O'
    : `${coordToAlgebraic(move.from)}${captured ? '×' : '-'}${coordToAlgebraic(move.to)}${move.promotion ? '=Q' : ''}`;

  const draft: ChessGameState = {
    board: nextBoard,
    turn: nextTurn,
    castling: nextCastling,
    enPassant: nextEnPassant,
    halfMoveClock: nextHalfMoveClock,
    fullMoveNumber: nextFullMoveNumber,
    capturedByWhite: nextCapturedWhite,
    capturedByBlack: nextCapturedBlack,
    lastMove: { ...move, captured },
    inCheck: isKingInCheck(nextBoard, nextTurn),
    outcome: 'playing',
    history: [...state.history, moveLabel],
  };

  const nextLegal = getLegalMoves(draft, nextTurn);
  if (nextLegal.length === 0) {
    draft.outcome = draft.inCheck
      ? nextTurn === 'b'
        ? 'checkmate_win'
        : 'checkmate_loss'
      : 'stalemate';
  } else if (hasInsufficientMaterial(nextBoard)) {
    draft.outcome = 'draw_material';
  } else if (nextHalfMoveClock >= 60) {
    draft.outcome = 'draw_moves';
  }

  return draft;
}

export function evaluateBoard(board: (ChessPiece | null)[][]): number {
  let score = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p) continue;
      const base = PIECE_VALUES[p.type];
      const pstRow = p.color === 'w' ? r : 7 - r;
      const pos = PST_MAP[p.type][pstRow][c];
      score += p.color === 'w' ? base + pos : -(base + pos);
    }
  }
  return score;
}

function orderMoves(moves: ChessMove[]): ChessMove[] {
  return [...moves].sort((a, b) => {
    const scoreA = (a.captured ? PIECE_VALUES[a.captured.type] * 10 : 0) + (a.promotion ? 800 : 0);
    const scoreB = (b.captured ? PIECE_VALUES[b.captured.type] * 10 : 0) + (b.promotion ? 800 : 0);
    return scoreB - scoreA;
  });
}

function minimax(
  state: ChessGameState,
  depth: number,
  alpha: number,
  beta: number,
  maximizingWhite: boolean
): number {
  if (state.outcome !== 'playing') {
    if (state.outcome === 'checkmate_win') return 100000 + depth;
    if (state.outcome === 'checkmate_loss') return -100000 - depth;
    return 0;
  }
  if (depth === 0) return evaluateBoard(state.board);

  const moves = orderMoves(getLegalMoves(state, state.turn));
  if (maximizingWhite) {
    let maxEval = -Infinity;
    for (const move of moves) {
      const next = applyChessMove(state, move);
      const val = minimax(next, depth - 1, alpha, beta, false);
      if (val > maxEval) maxEval = val;
      if (val > alpha) alpha = val;
      if (beta <= alpha) break;
    }
    return maxEval;
  } else {
    let minEval = Infinity;
    for (const move of moves) {
      const next = applyChessMove(state, move);
      const val = minimax(next, depth - 1, alpha, beta, true);
      if (val < minEval) minEval = val;
      if (val < beta) beta = val;
      if (beta <= alpha) break;
    }
    return minEval;
  }
}

export function pickChessAiMove(
  state: ChessGameState,
  difficulty: ChessDifficulty,
  rng: () => number = Math.random
): ChessMove | null {
  if (state.outcome !== 'playing') return null;
  const moves = orderMoves(getLegalMoves(state, state.turn));
  if (moves.length === 0) return null;

  const isWhite = state.turn === 'w';
  const depth = difficulty === 'easy' ? 1 : 2;

  const scored = moves.map((move) => {
    const next = applyChessMove(state, move);
    const val = minimax(next, depth - 1, -Infinity, Infinity, !isWhite);
    return { move, score: val };
  });

  scored.sort((a, b) => (isWhite ? b.score - a.score : a.score - b.score));

  if (difficulty === 'easy') {
    const pool = scored.slice(0, Math.min(4, scored.length));
    return pool[Math.floor(rng() * pool.length)].move;
  }
  if (difficulty === 'medium') {
    const bestScore = scored[0].score;
    const nearBest = scored.filter((item) => Math.abs(item.score - bestScore) <= 45);
    const pool = nearBest.slice(0, Math.min(3, nearBest.length));
    return pool[Math.floor(rng() * pool.length)].move;
  }

  return scored[0].move;
}

export function calculateChessIntelReward(
  difficulty: ChessDifficulty,
  outcome: ChessOutcome,
  playerMoves: number
): number {
  const baseWin = difficulty === 'hard' ? 9 : difficulty === 'medium' ? 6 : 4;
  if (outcome === 'checkmate_win') {
    const speedBonus = playerMoves <= 25 ? 1 : 0;
    return baseWin + speedBonus;
  }
  if (outcome === 'stalemate' || outcome === 'draw_material' || outcome === 'draw_moves') {
    return difficulty === 'hard' ? 4 : difficulty === 'medium' ? 3 : 2;
  }
  if ((outcome === 'checkmate_loss' || outcome === 'resign') && playerMoves >= 4) {
    return difficulty === 'hard' ? 3 : difficulty === 'medium' ? 2 : 1;
  }
  return 0;
}

export function getChessOutcomeLabel(outcome: ChessOutcome): string {
  switch (outcome) {
    case 'checkmate_win':
      return 'Xeque-mate! Você venceu!';
    case 'checkmate_loss':
      return 'Xeque-mate! Derrota.';
    case 'stalemate':
      return 'Empate por afogamento.';
    case 'draw_material':
      return 'Empate por material insuficiente.';
    case 'draw_moves':
      return 'Empate por limite de lances sem captura.';
    case 'resign':
      return 'Você desistiu da partida.';
    default:
      return '';
  }
}
