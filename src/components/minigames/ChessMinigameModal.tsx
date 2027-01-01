import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Brain, CheckCircle2, Crown, Flag, RotateCcw, Swords } from 'lucide-react';
import {
  CHESS_DIFFICULTIES,
  ChessCoord,
  ChessDifficulty,
  ChessGameState,
  ChessMove,
  ChessOutcome,
  PIECE_GLYPHS,
  applyChessMove,
  calculateChessIntelReward,
  createInitialChessState,
  getChessOutcomeLabel,
  getLegalMovesForSquare,
  pickChessAiMove,
} from '../../game/chess';
import { playSuccess, playUiClick } from '../../game/sound';

export interface ChessMatchResult {
  difficulty: ChessDifficulty;
  outcome: Exclude<ChessOutcome, 'playing'>;
  playerMoves: number;
  intelGain: number;
}

interface ChessMinigameModalProps {
  onComplete: (result: ChessMatchResult) => void;
  onClose: () => void;
}

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

export const ChessMinigameModal: React.FC<ChessMinigameModalProps> = ({
  onComplete,
  onClose,
}) => {
  const [difficulty, setDifficulty] = useState<ChessDifficulty | null>(null);
  const [game, setGame] = useState<ChessGameState>(() => createInitialChessState());
  const [selected, setSelected] = useState<ChessCoord | null>(null);
  const [aiThinking, setAiThinking] = useState(false);
  const aiTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (aiTimerRef.current) window.clearTimeout(aiTimerRef.current);
    };
  }, []);

  const legalMovesForSelected = useMemo<ChessMove[]>(() => {
    if (!selected || game.turn !== 'w' || game.outcome !== 'playing') return [];
    return getLegalMovesForSquare(game, selected);
  }, [game, selected]);

  const playerMoves = Math.ceil(game.history.length / 2);
  const diffMeta = CHESS_DIFFICULTIES.find((d) => d.id === difficulty) || null;
  const isFinished = game.outcome !== 'playing';
  const intelReward = difficulty
    ? calculateChessIntelReward(difficulty, game.outcome, playerMoves)
    : 0;

  // Turno da IA (pretas)
  useEffect(() => {
    if (!difficulty || game.outcome !== 'playing' || game.turn !== 'b') return;
    setAiThinking(true);
    aiTimerRef.current = window.setTimeout(() => {
      const move = pickChessAiMove(game, difficulty);
      if (move) {
        setGame((prev) => applyChessMove(prev, move));
        playUiClick();
      }
      setAiThinking(false);
    }, 360);

    return () => {
      if (aiTimerRef.current) window.clearTimeout(aiTimerRef.current);
    };
  }, [difficulty, game]);

  useEffect(() => {
    if (game.outcome === 'checkmate_win') {
      playSuccess();
    }
  }, [game.outcome]);

  const startMatch = (diff: ChessDifficulty) => {
    playUiClick();
    if (aiTimerRef.current) window.clearTimeout(aiTimerRef.current);
    setDifficulty(diff);
    setGame(createInitialChessState());
    setSelected(null);
    setAiThinking(false);
  };

  const handleSquareClick = (row: number, col: number) => {
    if (!difficulty || aiThinking || game.turn !== 'w' || isFinished) return;

    const matchMove = legalMovesForSelected.find(
      (m) => m.to.row === row && m.to.col === col
    );
    if (matchMove) {
      playUiClick();
      setGame((prev) => applyChessMove(prev, matchMove));
      setSelected(null);
      return;
    }

    const piece = game.board[row][col];
    if (piece && piece.color === 'w') {
      playUiClick();
      setSelected({ row, col });
    } else {
      setSelected(null);
    }
  };

  const handleResign = () => {
    playUiClick();
    if (aiTimerRef.current) window.clearTimeout(aiTimerRef.current);
    setAiThinking(false);
    setGame((prev) => ({ ...prev, outcome: 'resign' }));
  };

  const handleFinish = () => {
    if (!difficulty || game.outcome === 'playing') {
      onClose();
      return;
    }
    if (intelReward <= 0 && game.outcome === 'resign' && playerMoves < 4) {
      onClose();
      return;
    }
    onComplete({
      difficulty,
      outcome: game.outcome,
      playerMoves,
      intelGain: intelReward,
    });
  };

  const isSelectedSq = (r: number, c: number) =>
    selected?.row === r && selected?.col === c;
  const isLastMoveSq = (r: number, c: number) =>
    (game.lastMove?.from.row === r && game.lastMove?.from.col === c) ||
    (game.lastMove?.to.row === r && game.lastMove?.to.col === c);

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="chess-minigame-title"
      data-testid="chess-minigame-modal"
      className="fixed inset-0 z-[90] bg-black/85 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-4"
    >
      <div className="w-full max-w-md max-h-[94vh] overflow-y-auto rounded-2xl border border-[#D4AF37]/35 bg-[#101015] shadow-2xl">
        {/* Header sem botão X */}
        <div className="px-4 py-3 border-b border-white/10 bg-[#15151C] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Crown className="w-4 h-4 text-[#D4AF37] shrink-0" />
            <div className="min-w-0">
              <h2
                id="chess-minigame-title"
                className="font-display text-sm font-bold text-[#F4F1EA] leading-tight break-words"
              >
                {diffMeta ? `Xadrez · ${diffMeta.name}` : 'Clube de Xadrez de New Nort'}
              </h2>
              <p className="text-[11px] text-[#A6A199] leading-tight break-words">
                {diffMeta
                  ? `Pontuação ${diffMeta.elo} · Treino de Inteligência`
                  : 'Escolha um adversário para exercitar a mente'}
              </p>
            </div>
          </div>
          {difficulty && !isFinished && (
            <span className="font-mono-num text-[11px] text-[#D4AF37] font-semibold shrink-0">
              Lance {game.fullMoveNumber}
            </span>
          )}
        </div>

        {/* Seleção de adversário */}
        {!difficulty && (
          <div className="p-3.5 space-y-2.5" data-testid="chess-difficulty-picker">
            {CHESS_DIFFICULTIES.map((opt) => (
              <button
                key={opt.id}
                type="button"
                data-testid={`chess-diff-${opt.id}`}
                onClick={() => startMatch(opt.id)}
                className="btn-tactile w-full rounded-xl border border-white/10 bg-[#17171F] hover:border-[#D4AF37]/60 px-4 py-3.5 flex flex-col items-center justify-center text-center gap-1.5 cursor-pointer transition-colors"
              >
                <div className="flex items-center justify-center gap-2 whitespace-nowrap">
                  <span className="font-display text-sm font-bold text-[#F4F1EA]">
                    {opt.name}
                  </span>
                  <span className="text-[#6F6B64]">·</span>
                  <span className="font-mono-num text-xs font-semibold text-[#A6A199]">
                    Pontuação {opt.elo}
                  </span>
                </div>
                <div className="font-mono-num text-xs font-bold text-[#D4AF37] whitespace-nowrap">
                  +{opt.winIntel} Inteligência na vitória
                </div>
              </button>
            ))}

            <button
              type="button"
              data-testid="chess-back-btn"
              onClick={onClose}
              className="btn-tactile w-full py-2.5 rounded-xl border border-white/12 bg-[#1A1A22] hover:bg-[#23232D] text-xs font-semibold text-[#C5C0B8] cursor-pointer"
            >
              Voltar
            </button>
          </div>
        )}

        {/* Partida em andamento */}
        {difficulty && (
          <div className="p-3 sm:p-3.5 space-y-2.5" data-testid="chess-board-stage">
            {/* Status e peças capturadas pela IA */}
            <div className="flex items-center justify-between gap-2 text-[11px] px-1">
              <div className="flex items-center gap-1.5 min-w-0">
                <Swords className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                <span
                  data-testid="chess-turn-label"
                  className={`font-semibold break-words leading-snug ${
                    game.inCheck && !isFinished
                      ? 'text-red-400'
                      : game.turn === 'w'
                      ? 'text-[#F4F1EA]'
                      : 'text-[#A6A199]'
                  }`}
                >
                  {isFinished
                    ? getChessOutcomeLabel(game.outcome)
                    : game.inCheck
                    ? game.turn === 'w'
                      ? 'Seu rei está em xeque!'
                      : 'Adversário em xeque!'
                    : aiThinking
                    ? 'Oponente pensando'
                    : 'Sua vez (Brancas)'}
                </span>
              </div>
              <div className="text-[13px] leading-none text-[#E4D5B7] tracking-tight break-words max-w-[140px]">
                {game.capturedByWhite.map((p) => PIECE_GLYPHS[p.color][p.type]).join('')}
              </div>
            </div>

            {/* Tabuleiro 8x8 nogueira & marfim */}
            <div
              className="relative w-full aspect-square rounded-xl border-2 border-[#6B4F2B] p-1 shadow-inner"
              style={{
                background: 'linear-gradient(135deg, #3D2B1A 0%, #241910 100%)',
              }}
            >
              <div className="w-full h-full grid grid-cols-8 grid-rows-8 rounded-md overflow-hidden">
                {game.board.map((rowArr, r) =>
                  rowArr.map((piece, c) => {
                    const isLight = (r + c) % 2 === 0;
                    const active = isSelectedSq(r, c);
                    const last = isLastMoveSq(r, c);
                    const targetMove = legalMovesForSelected.find(
                      (m) => m.to.row === r && m.to.col === c
                    );
                    const isKingCheck =
                      game.inCheck &&
                      piece?.type === 'k' &&
                      piece.color === game.turn;

                    return (
                      <button
                        key={`${r}-${c}`}
                        type="button"
                        data-testid={`chess-sq-${FILES[c]}${8 - r}`}
                        onClick={() => handleSquareClick(r, c)}
                        className="relative flex items-center justify-center select-none cursor-pointer focus:outline-none"
                        style={{
                          backgroundColor: isKingCheck
                            ? '#991B1B'
                            : active
                            ? '#C89D28'
                            : last
                            ? isLight
                              ? '#E0CA87'
                              : '#8A6F3B'
                            : isLight
                            ? '#E8DAC0'
                            : '#6B4E34',
                        }}
                        aria-label={`${FILES[c]}${8 - r}${piece ? ` ${piece.color === 'w' ? 'branca' : 'preta'}` : ''}`}
                      >
                        {/* Coordenadas sutis nas bordas */}
                        {c === 0 && (
                          <span
                            className="pointer-events-none absolute top-0.5 left-0.5 text-[7px] font-mono-num leading-none opacity-65"
                            style={{ color: isLight ? '#5A412A' : '#E8DAC0' }}
                          >
                            {8 - r}
                          </span>
                        )}
                        {r === 7 && (
                          <span
                            className="pointer-events-none absolute bottom-0.5 right-0.5 text-[7px] font-mono-num leading-none opacity-65"
                            style={{ color: isLight ? '#5A412A' : '#E8DAC0' }}
                          >
                            {FILES[c]}
                          </span>
                        )}

                        {/* Indicador de lance válido */}
                        {targetMove && !piece && (
                          <span className="pointer-events-none w-2.5 h-2.5 rounded-full bg-[#1C160C]/35" />
                        )}
                        {targetMove && piece && (
                          <span className="pointer-events-none absolute inset-0.5 rounded-full border-2 border-[#D4AF37]" />
                        )}

                        {/* Peça sólida estilo marfim (brancas) e ébano (pretas) */}
                        {piece && (
                          <span
                            className={`text-[clamp(1.25rem,5.4vw,2rem)] leading-none transition-transform ${
                              active ? 'scale-110' : ''
                            }`}
                            style={{
                              color: piece.color === 'w' ? '#FFFDF5' : '#1A130E',
                              WebkitTextStroke:
                                piece.color === 'w' ? '1.15px #2A1C12' : '0.4px rgba(255,235,195,0.28)',
                              paintOrder: 'stroke fill',
                              textShadow:
                                piece.color === 'w'
                                  ? '0 2px 3px rgba(0,0,0,0.45)'
                                  : '0 1px 2px rgba(0,0,0,0.35)',
                            }}
                          >
                            {PIECE_GLYPHS.b[piece.type]}
                          </span>
                        )}
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            {/* Peças capturadas pelo oponente + último lance */}
            <div className="flex items-center justify-between gap-2 px-1 text-[11px] text-[#A6A199]">
              <div className="text-[13px] leading-none text-[#8F8980] tracking-tight break-words max-w-[160px]">
                {game.capturedByBlack.map((p) => PIECE_GLYPHS[p.color][p.type]).join('')}
              </div>
              <div className="font-mono-num text-[10px] text-[#A6A199]">
                {game.history.length > 0 ? `Último: ${game.history[game.history.length - 1]}` : 'Toque em uma peça branca'}
              </div>
            </div>

            {/* Resultado final ou ações */}
            {isFinished ? (
              <div className="rounded-xl border border-[#D4AF37]/30 bg-[#17161B] p-3 text-center space-y-2.5">
                <div className="flex items-center justify-center gap-2 text-xs font-bold text-[#F4F1EA]">
                  {game.outcome === 'checkmate_win' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <Brain className="w-4 h-4 text-[#D4AF37]" />
                  )}
                  <span>{getChessOutcomeLabel(game.outcome)}</span>
                </div>
                <div className="font-mono-num text-xs font-bold text-[#D4AF37]">
                  {intelReward > 0
                    ? `+${intelReward} Inteligência`
                    : 'Partida curta demais para bônus'}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => startMatch(difficulty)}
                    className="btn-tactile inline-flex items-center justify-center gap-1.5 py-2 rounded-xl border border-white/12 bg-[#1A1A22] hover:bg-[#23232D] text-xs font-semibold text-[#E4E0D8] cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Revanche</span>
                  </button>
                  <button
                    type="button"
                    data-testid="chess-finish-btn"
                    onClick={handleFinish}
                    className="btn-tactile py-2 rounded-xl bg-[#D4AF37] hover:bg-[#E2BE48] text-[#09090B] text-xs font-bold cursor-pointer"
                  >
                    Concluir
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  data-testid="chess-resign-btn"
                  onClick={handleResign}
                  className="btn-tactile inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl border border-red-500/30 bg-[#1B1416] hover:bg-[#281A1D] text-xs font-semibold text-red-300 cursor-pointer"
                >
                  <Flag className="w-3.5 h-3.5" />
                  <span>Desistir</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playUiClick();
                    setDifficulty(null);
                  }}
                  className="btn-tactile py-2.5 rounded-xl border border-white/12 bg-[#1A1A22] hover:bg-[#23232D] text-xs font-semibold text-[#C5C0B8] cursor-pointer"
                >
                  Trocar Nível
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
};
