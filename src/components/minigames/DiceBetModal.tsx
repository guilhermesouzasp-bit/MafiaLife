import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Dices, ShieldAlert, Trophy, Wallet, X } from 'lucide-react';
import { formatCurrency } from '../../game/engine';
import { DiceBetResult, resolveDiceBet } from '../../game/minigames';
import {
  playCashGain,
  playDiceBounce,
  playDiceRollShake,
  playDiceSettle,
  playError,
  playUiClick,
} from '../../game/sound';
import { CasinoDice3DStage, DieFaceNumber } from './CasinoDice3DStage';

interface DiceBetModalProps {
  cash: number;
  initialStake?: number;
  onResolveBet: (stake: number, chosenNumber: number, rolledNumber: number) => void;
  onClose: () => void;
}

const DICE_PAYOUT_MULTIPLIER = 2;
const PRESET_STAKES = [100, 250, 500, 1000, 2500];

export const DiceBetModal: React.FC<DiceBetModalProps> = ({
  cash,
  initialStake,
  onResolveBet,
  onClose,
}) => {
  const [selectedNumber, setSelectedNumber] = useState<DieFaceNumber>(6);
  const [stake, setStake] = useState<number>(() => {
    const maxAllowed = Math.max(0, Math.floor(cash));
    if (initialStake && initialStake >= 100 && initialStake <= maxAllowed) {
      return Math.floor(initialStake);
    }
    const affordable = PRESET_STAKES.filter((s) => s <= maxAllowed);
    return affordable.length > 0 ? affordable[0] : maxAllowed;
  });
  const [rolling, setRolling] = useState(false);
  const [rollTrigger, setRollTrigger] = useState(0);
  const [targetFace, setTargetFace] = useState<DieFaceNumber>(6);
  const [lastOutcome, setLastOutcome] = useState<DiceBetResult | null>(null);

  const pendingOutcomeRef = useRef<DiceBetResult | null>(null);
  const fallbackTimerRef = useRef<number | null>(null);

  const maxStake = Math.max(0, Math.floor(cash));
  const effectiveStake = Math.min(stake, maxStake);
  const canRoll = !rolling && effectiveStake >= 100 && effectiveStake <= maxStake;

  useEffect(() => {
    return () => {
      if (fallbackTimerRef.current) {
        window.clearTimeout(fallbackTimerRef.current);
      }
    };
  }, []);

  const commitSettledOutcome = useCallback(() => {
    const res = pendingOutcomeRef.current;
    if (!res) return;
    pendingOutcomeRef.current = null;
    if (fallbackTimerRef.current) {
      window.clearTimeout(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }
    setRolling(false);
    setLastOutcome(res);
    playDiceSettle();
    if (res.won) {
      playCashGain();
    } else {
      playError();
    }
    onResolveBet(res.stake, res.chosenNumber, res.rolledNumber);
  }, [onResolveBet]);

  const handleDieBounce = useCallback((intensity: number) => {
    if (intensity > 0.12) {
      playDiceBounce(intensity);
    }
  }, []);

  const handleRoll = () => {
    if (!canRoll) return;
    playDiceRollShake();
    setLastOutcome(null);
    setRolling(true);

    const outcome = resolveDiceBet(effectiveStake, selectedNumber);
    pendingOutcomeRef.current = outcome;
    setTargetFace(outcome.rolledNumber as DieFaceNumber);
    setRollTrigger((n) => n + 1);

    // Garantia de fechamento caso o ambiente reduza FPS no WebGL
    if (fallbackTimerRef.current) {
      window.clearTimeout(fallbackTimerRef.current);
    }
    fallbackTimerRef.current = window.setTimeout(() => {
      commitSettledOutcome();
    }, 3200);
  };

  const modalContent = (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="dice-bet-title"
      data-testid="dice-bet-modal"
      className="fixed inset-0 z-[80] bg-black/90 flex items-center justify-center p-2 sm:p-3"
    >
      <div className="animate-modal-pop w-full max-w-[min(96vw,450px)] rounded-2xl border border-[#D4AF37]/45 noir-surface p-3 sm:p-3.5 shadow-2xl space-y-2.5 overflow-hidden">
        {/* Cabeçalho compacto + Saldo em Dinheiro Vivo */}
        <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-[#D4AF37] uppercase tracking-wider leading-none">
              <Dices className="w-3.5 h-3.5 shrink-0" />
              <span>Cassino</span>
            </div>
            <h3
              id="dice-bet-title"
              className="font-display text-sm font-bold text-[#F4F1EA] leading-tight mt-0.5"
            >
              Aposta no Dado
            </h3>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="rounded-lg border border-[#D4AF37]/30 bg-[#14141B] px-2.5 py-1 flex items-center gap-1.5 text-[11px]">
              <Wallet className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
              <span
                data-testid="dice-cash-display"
                className="font-mono-num font-bold text-[#D4AF37]"
              >
                {formatCurrency(cash)}
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              disabled={rolling}
              aria-label="Fechar jogo de dados"
              className="btn-tactile p-1.5 rounded-lg text-[#9C978E] hover:text-[#F4F1EA] hover:bg-white/5 disabled:opacity-40 cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Palco 3D compacto com resultado sobreposto na base (evita scroll) */}
        <div className="relative">
          <CasinoDice3DStage
            targetFace={targetFace}
            rollTrigger={rollTrigger}
            onRollSettled={commitSettledOutcome}
            onDieBounce={handleDieBounce}
            heightClassName="h-[152px] sm:h-[170px]"
          />

          {/* Barra discreta de status no topo do palco */}
          <div className="pointer-events-none absolute top-2 left-2 right-2 flex items-center justify-between gap-2 text-[10px]">
            <span className="px-2 py-0.5 rounded-md bg-black/65 backdrop-blur-xs border border-white/10 text-[#D4D0C8]">
              {rolling
                ? 'Rolando no feltro...'
                : lastOutcome
                ? `Sorteado: número ${lastOutcome.rolledNumber}`
                : 'Escolha o número e lance'}
            </span>
            <span className="px-2 py-0.5 rounded-md bg-black/65 backdrop-blur-xs border border-[#D4AF37]/35 font-mono-num text-[#D4AF37] font-bold">
              Face {selectedNumber}
            </span>
          </div>

          {/* Resultado da última jogada sobreposto sem aumentar altura do modal */}
          {lastOutcome && (
            <div
              data-testid="dice-outcome-banner"
              className={`absolute bottom-2 left-2 right-2 rounded-lg border px-2.5 py-1.5 text-[11px] flex items-center gap-1.5 shadow-lg backdrop-blur-sm ${
                lastOutcome.won
                  ? 'border-emerald-400/60 bg-emerald-950/90 text-emerald-100'
                  : 'border-red-500/60 bg-red-950/90 text-red-100'
              }`}
            >
              {lastOutcome.won ? (
                <Trophy className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
              ) : (
                <ShieldAlert className="w-3.5 h-3.5 text-red-300 shrink-0" />
              )}
              <span className="leading-tight font-medium">
                {lastOutcome.won
                  ? `Cravou número ${lastOutcome.rolledNumber}! +${formatCurrency(lastOutcome.netDelta)} (retorno ${formatCurrency(lastOutcome.totalReturn)})`
                  : `Caiu número ${lastOutcome.rolledNumber}. Perdeu ${formatCurrency(lastOutcome.stake)}.`}
              </span>
            </div>
          )}
        </div>

        {/* Escolha do número (1 a 6) */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-semibold text-[#E4E0D8]">Número do Dado (1 a 6)</span>
            <span className="font-mono-num text-[#D4AF37] font-semibold">
              Prêmio: {formatCurrency(effectiveStake * DICE_PAYOUT_MULTIPLIER)}
            </span>
          </div>
          <div className="grid grid-cols-6 gap-1.5" data-testid="dice-number-picker">
            {([1, 2, 3, 4, 5, 6] as const).map((num) => {
              const active = selectedNumber === num;
              return (
                <button
                  key={num}
                  type="button"
                  data-testid={`dice-pick-${num}`}
                  disabled={rolling}
                  onClick={() => {
                    playUiClick();
                    setSelectedNumber(num);
                    if (!rolling && rollTrigger === 0) {
                      setTargetFace(num);
                    }
                  }}
                  className={`btn-tactile py-1.5 rounded-lg border font-mono-num text-sm font-black transition-all cursor-pointer disabled:opacity-50 ${
                    active
                      ? 'border-[#D4AF37] bg-[#D4AF37] text-[#09090B] shadow-md shadow-[#D4AF37]/25'
                      : 'border-white/12 bg-[#16161E] text-[#E4E0D8] hover:border-[#D4AF37]/45'
                  }`}
                >
                  {num}
                </button>
              );
            })}
          </div>
        </div>

        {/* Valor da Aposta em linha compacta */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-semibold text-[#E4E0D8]">Aposta</span>
            <span className="font-mono-num text-[#B5B0A8] font-semibold">
              {formatCurrency(effectiveStake)}
            </span>
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-1">
            {PRESET_STAKES.map((preset) => {
              const disabled = preset > maxStake || rolling;
              const active = effectiveStake === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  data-testid={`dice-stake-${preset}`}
                  disabled={disabled}
                  onClick={() => {
                    playUiClick();
                    setStake(preset);
                  }}
                  className={`btn-tactile py-1.5 px-1 rounded-lg border font-mono-num text-[11px] font-bold transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
                    active
                      ? 'border-[#D4AF37] bg-[#292212] text-[#F3D878]'
                      : 'border-white/12 bg-[#15151C] text-[#D0CBC2] hover:border-[#D4AF37]/45'
                  }`}
                >
                  {formatCurrency(preset)}
                </button>
              );
            })}
            <button
              type="button"
              data-testid="dice-stake-allin"
              disabled={rolling || maxStake <= 0}
              onClick={() => {
                playUiClick();
                setStake(maxStake);
              }}
              className={`btn-tactile py-1.5 px-1 rounded-lg border font-mono-num text-[11px] font-bold cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
                maxStake > 0 && effectiveStake === maxStake && !PRESET_STAKES.includes(maxStake)
                  ? 'border-red-500 bg-red-950/60 text-red-200'
                  : 'border-red-700/50 bg-[#1F1215] text-red-300 hover:border-red-500'
              }`}
            >
              Tudo
            </button>
          </div>
        </div>

        {/* Botões de Ação lado a lado */}
        <div className="flex items-center gap-2 pt-0.5">
          <button
            type="button"
            data-testid="dice-roll-btn"
            disabled={!canRoll}
            onClick={handleRoll}
            className="btn-tactile flex-1 py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#991B1B] to-[#7D1515] hover:from-[#B91C1C] hover:to-[#991B1B] disabled:opacity-45 disabled:cursor-not-allowed text-[#F4F1EA] text-xs font-bold cursor-pointer inline-flex items-center justify-center gap-1.5 shadow-lg shadow-[#991B1B]/30"
          >
            <Dices className={`w-4 h-4 shrink-0 ${rolling ? 'animate-spin' : ''}`} />
            <span className="leading-tight">
              {rolling
                ? 'Lançando Dado...'
                : maxStake < 100
                ? 'Sem Saldo Mínimo ($100)'
                : `Lançar (${formatCurrency(effectiveStake)} · número ${selectedNumber})`}
            </span>
          </button>

          <button
            type="button"
            onClick={onClose}
            disabled={rolling}
            className="btn-tactile py-2.5 px-3.5 rounded-xl border border-white/12 bg-[#15151C] hover:bg-[#1F1F28] disabled:opacity-40 text-xs font-semibold text-[#C5C0B8] cursor-pointer whitespace-nowrap shrink-0"
          >
            Sair
          </button>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
};
