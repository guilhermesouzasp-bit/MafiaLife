import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Bell,
  Cherry,
  Citrus,
  Coins,
  Crown,
  Gem,
  ShieldAlert,
  Trophy,
  Wallet,
} from 'lucide-react';
import { formatCurrency } from '../../game/engine';
import {
  CASINO_MINIMUM_STAKE,
  CASINO_PRESET_STAKES,
  SLOT_SYMBOLS,
  SlotMachineBetResult,
  SlotSymbolId,
  resolveSlotMachineBet,
} from '../../game/casinoGames';
import {
  playCashGain,
  playDiceRollShake,
  playError,
  playSafeDialTick,
  playSafeTumblerClick,
  playSuccess,
  playUiClick,
} from '../../game/sound';

interface SlotMachineBetModalProps {
  cash: number;
  initialStake?: number;
  onResolveBet: (stake: number, result: SlotMachineBetResult) => void;
  onClose: () => void;
}

const FACE_COUNT = 12;
const REEL_DURATIONS_MS = [1700, 2300, 2900];
const REEL_FULL_TURNS = [3, 4, 5];
const SETTLE_FALLBACK_MS = 3900;

/** Ordem dos símbolos em cada cilindro; cada símbolo aparece duas vezes por cilindro. */
const REEL_STRIPS: ReadonlyArray<readonly SlotSymbolId[]> = [
  ['sete', 'cerejas', 'sino', 'limao', 'diamante', 'coroa', 'cerejas', 'limao', 'sino', 'diamante', 'coroa', 'sete'],
  ['diamante', 'limao', 'coroa', 'cerejas', 'sete', 'sino', 'limao', 'diamante', 'cerejas', 'coroa', 'sino', 'sete'],
  ['coroa', 'sino', 'cerejas', 'diamante', 'limao', 'sete', 'sino', 'coroa', 'limao', 'cerejas', 'sete', 'diamante'],
];

const INITIAL_SYMBOLS: [SlotSymbolId, SlotSymbolId, SlotSymbolId] = ['cerejas', 'diamante', 'sete'];

const SYMBOL_LABELS: Record<SlotSymbolId, string> = {
  sete: 'Sete da Sorte',
  diamante: 'Diamante',
  coroa: 'Coroa',
  sino: 'Sino Dourado',
  cerejas: 'Cerejas',
  limao: 'Limão',
};

function initialStakeForCash(cash: number, initialStake?: number): number {
  const maxAllowed = Math.max(0, Math.floor(cash));
  if (initialStake && initialStake >= CASINO_MINIMUM_STAKE && initialStake <= maxAllowed) {
    return Math.floor(initialStake);
  }
  const affordable = CASINO_PRESET_STAKES.filter((preset) => preset <= maxAllowed);
  return affordable.length > 0 ? affordable[0] : maxAllowed;
}

function SlotSymbolIcon({
  symbolId,
  sizeClassName,
}: {
  symbolId: SlotSymbolId;
  sizeClassName: string;
}) {
  switch (symbolId) {
    case 'sete':
      return (
        <span
          className={`font-display font-black leading-none text-[#B91C1C] ${sizeClassName}`}
          style={{ textShadow: '0 1px 0 rgba(212,175,55,0.65)' }}
        >
          7
        </span>
      );
    case 'diamante':
      return <Gem className={`${sizeClassName} text-[#0284C7]`} strokeWidth={1.9} />;
    case 'coroa':
      return <Crown className={`${sizeClassName} text-[#B45309]`} strokeWidth={1.9} />;
    case 'sino':
      return <Bell className={`${sizeClassName} text-[#D97706]`} strokeWidth={1.9} />;
    case 'cerejas':
      return <Cherry className={`${sizeClassName} text-[#DC2626]`} strokeWidth={1.9} />;
    case 'limao':
      return <Citrus className={`${sizeClassName} text-[#CA8A04]`} strokeWidth={1.9} />;
  }
}

/* ============================================================================
 * Palco bidimensional do caça-níquel
 *
 * Guilherme rejeitou o modelo tridimensional: a máquina volta ao modo 2D,
 * com três rolos planos girando na vertical dentro da janela do gabinete.
 * Cada rolo é uma tira com os doze símbolos repetidos; o giro desloca a
 * tira até a ocorrência do símbolo sorteado, parando exatamente com ele na
 * faixa central. As duas linhas douradas emolduram essa faixa central na
 * altura exata da célula do símbolo retornado, sem cortar e sem sobrar.
 * ========================================================================== */

const CELL_HEIGHT = 72;
const STRIP_REPEATS = 10;
const BASE_OFFSET_CELLS = FACE_COUNT * 3;

interface SlotStageProps {
  targetSymbols: [SlotSymbolId, SlotSymbolId, SlotSymbolId] | null;
  spinTrigger: number;
  highlightSymbol: SlotSymbolId | null;
  paylineWon: boolean;
  onSpinSettled: () => void;
}

function initialOffsets(): [number, number, number] {
  return REEL_STRIPS.map(
    (strip, reelIndex) => BASE_OFFSET_CELLS + strip.indexOf(INITIAL_SYMBOLS[reelIndex])
  ) as [number, number, number];
}

const SlotStage: React.FC<SlotStageProps> = ({
  targetSymbols,
  spinTrigger,
  highlightSymbol,
  paylineWon,
  onSpinSettled,
}) => {
  const [offsets, setOffsets] = useState<[number, number, number]>(initialOffsets);
  const [durations, setDurations] = useState<[number, number, number]>([0, 0, 0]);
  const [stoppedReels, setStoppedReels] = useState<[boolean, boolean, boolean]>([
    true,
    true,
    true,
  ]);
  const offsetsRef = useRef(offsets);
  offsetsRef.current = offsets;
  const settledTriggerRef = useRef(0);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    const timers = timersRef.current;
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, []);

  useEffect(() => {
    if (spinTrigger <= 0 || targetSymbols === null) return;
    const nextOffsets = REEL_STRIPS.map((strip, reelIndex) => {
      const current = offsetsRef.current[reelIndex];
      const currentFace = ((current % FACE_COUNT) + FACE_COUNT) % FACE_COUNT;
      const occurrences = strip
        .map((symbolId, faceIndex) => (symbolId === targetSymbols[reelIndex] ? faceIndex : -1))
        .filter((faceIndex) => faceIndex >= 0);
      const targetFace = occurrences[spinTrigger % occurrences.length];
      const forward = (targetFace - currentFace + FACE_COUNT) % FACE_COUNT;
      return current + REEL_FULL_TURNS[reelIndex] * FACE_COUNT + forward;
    }) as [number, number, number];

    setStoppedReels([false, false, false]);
    setDurations([...REEL_DURATIONS_MS] as [number, number, number]);
    // Aplica a duração antes do deslocamento para a transição animar.
    const frame = window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => setOffsets(nextOffsets));
    });
    REEL_DURATIONS_MS.forEach((duration, reelIndex) => {
      timersRef.current.push(
        window.setTimeout(() => {
          setStoppedReels((prev) => {
            const next = [...prev] as [boolean, boolean, boolean];
            next[reelIndex] = true;
            return next;
          });
        }, duration)
      );
    });
    timersRef.current.push(
      window.setTimeout(() => {
        if (settledTriggerRef.current !== spinTrigger) {
          settledTriggerRef.current = spinTrigger;
          // Normaliza os deslocamentos para a tira nunca acabar: mesmo
          // símbolo central, sem transição, salto invisível.
          setDurations([0, 0, 0]);
          setOffsets(
            (prev) =>
              prev.map(
                (offset) => BASE_OFFSET_CELLS + (((offset % FACE_COUNT) + FACE_COUNT) % FACE_COUNT)
              ) as [number, number, number]
          );
          onSpinSettled();
        }
      }, REEL_DURATIONS_MS[2] + 90)
    );
    return () => window.cancelAnimationFrame(frame);
    // onSpinSettled é estável o bastante via commitSettledOutcome do pai.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spinTrigger, targetSymbols]);

  const spinning = stoppedReels.some((stopped) => !stopped);

  return (
    <div
      data-testid="slot-machine-visual"
      className="relative h-[302px] sm:h-[322px] rounded-xl border border-[#D4AF37]/25 overflow-hidden bg-[#0A0A0B] flex items-center justify-center"
      style={{ boxShadow: 'inset 0 0 42px rgba(0,0,0,0.55)' }}
    >
      {/* Gabinete bidimensional */}
      <div className="relative w-[300px] max-w-[92%] rounded-2xl border-2 border-[#8C6D1F] bg-gradient-to-b from-[#3A1418] via-[#241016] to-[#160A0E] px-3 pt-2.5 pb-3 shadow-[0_18px_36px_rgba(0,0,0,0.65)]">
        {/* Letreiro com lâmpadas */}
        <div className="flex items-center justify-between px-1" aria-hidden="true">
          {Array.from({ length: 9 }).map((_, index) => (
            <span
              key={index}
              className={`w-1.5 h-1.5 rounded-full ${
                spinning && index % 2 === 0 ? 'bg-[#F3D878]' : 'bg-[#D4AF37]/70'
              }`}
              style={{ boxShadow: '0 0 6px rgba(212,175,55,0.8)' }}
            />
          ))}
        </div>
        <div className="font-display text-center text-base font-black tracking-[0.24em] text-[#F3D878] leading-tight py-1">
          CAÇA-NÍQUEL
        </div>

        {/* Janela dos rolos */}
        <div className="relative rounded-xl border-2 border-[#D4AF37]/70 bg-[#0D0D10] p-1.5">
          <div
            className="relative flex gap-1.5 overflow-hidden rounded-lg"
            style={{ height: CELL_HEIGHT * 3 }}
          >
            {REEL_STRIPS.map((strip, reelIndex) => (
              <div
                key={reelIndex}
                data-testid={`slot-reel-${reelIndex}`}
                className="relative flex-1 overflow-hidden rounded-md bg-[#EFE5CB]"
              >
                <div
                  className="absolute left-0 right-0 top-0 will-change-transform"
                  style={{
                    transform: `translateY(${-(offsets[reelIndex] - 1) * CELL_HEIGHT}px)`,
                    transition:
                      durations[reelIndex] > 0
                        ? `transform ${durations[reelIndex]}ms cubic-bezier(0.12, 0.72, 0.08, 1)`
                        : 'none',
                    filter: stoppedReels[reelIndex] ? 'none' : 'blur(1.2px)',
                  }}
                >
                  {Array.from({ length: STRIP_REPEATS }).flatMap((_, repeatIndex) =>
                    strip.map((symbolId, faceIndex) => {
                      const cellIndex = repeatIndex * FACE_COUNT + faceIndex;
                      const isCenterCell = cellIndex === offsets[reelIndex];
                      const isHighlighted =
                        isCenterCell &&
                        stoppedReels[reelIndex] &&
                        paylineWon &&
                        highlightSymbol === symbolId;
                      return (
                        <div
                          key={`${repeatIndex}-${faceIndex}`}
                          className={`flex flex-col items-center justify-center gap-0.5 border-b border-[#D8C9A3]/70 ${
                            isHighlighted ? 'bg-[#F7E08A]' : ''
                          }`}
                          style={{ height: CELL_HEIGHT }}
                        >
                          <SlotSymbolIcon
                            symbolId={symbolId}
                            sizeClassName="w-9 h-9 text-[36px]"
                          />
                          <span className="text-[8px] font-bold uppercase tracking-wider text-[#6B5320] leading-none">
                            {SYMBOL_LABELS[symbolId]}
                          </span>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            ))}

            {/* Linhas douradas emoldurando exatamente a faixa central */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-0 right-0 border-y-[3px] border-[#D4AF37]"
              style={{
                top: CELL_HEIGHT - 3,
                height: CELL_HEIGHT + 6,
                boxShadow: paylineWon
                  ? '0 0 18px rgba(212,175,55,0.75), inset 0 0 18px rgba(212,175,55,0.35)'
                  : '0 0 8px rgba(212,175,55,0.35)',
              }}
            />
            {/* Sombra de profundidade da janela, sem cobrir a faixa central */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 bg-gradient-to-b from-black/45 to-transparent"
              style={{ height: CELL_HEIGHT }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/45 to-transparent"
              style={{ height: CELL_HEIGHT }}
            />
          </div>
        </div>

        {/* Bandeja de moedas */}
        <div className="mt-2.5 flex items-center justify-center gap-1" aria-hidden="true">
          {Array.from({ length: 7 }).map((_, index) => (
            <span
              key={index}
              className="w-4 h-4 rounded-full border border-[#8C6D1F] bg-gradient-to-b from-[#F3D878] to-[#B8860B] text-[8px] font-black text-[#5C430A] flex items-center justify-center"
            >
              $
            </span>
          ))}
        </div>
      </div>

      {/* Alavanca lateral */}
      <div aria-hidden="true" className="absolute right-2 top-1/2 -translate-y-1/2 hidden min-[380px]:flex flex-col items-center">
        <div
          className="flex flex-col items-center origin-bottom transition-transform duration-300"
          style={{ transform: spinning ? 'rotate(38deg)' : 'rotate(0deg)' }}
        >
          <span className="w-5 h-5 rounded-full bg-gradient-to-b from-[#EF4444] to-[#991B1B] border border-red-300/50 shadow-md" />
          <span className="w-1.5 h-16 bg-gradient-to-b from-[#D6D2CA] to-[#6B7280]" />
        </div>
        <span className="w-4 h-4 rounded-full bg-[#2A2B36] border border-[#8C7B48]" />
      </div>
    </div>
  );
};

export const SlotMachineBetModal: React.FC<SlotMachineBetModalProps> = ({
  cash,
  initialStake,
  onResolveBet,
  onClose,
}) => {
  const [stake, setStake] = useState<number>(() => initialStakeForCash(cash, initialStake));
  const [spinning, setSpinning] = useState(false);
  const [spinTrigger, setSpinTrigger] = useState(0);
  const [targetSymbols, setTargetSymbols] = useState<
    [SlotSymbolId, SlotSymbolId, SlotSymbolId] | null
  >(null);
  const [lastOutcome, setLastOutcome] = useState<SlotMachineBetResult | null>(null);

  const pendingOutcomeRef = useRef<SlotMachineBetResult | null>(null);
  const timersRef = useRef<number[]>([]);

  const maxStake = Math.max(0, Math.floor(cash));
  const effectiveStake = Math.min(stake, maxStake);
  const canSpin = !spinning && effectiveStake >= CASINO_MINIMUM_STAKE && effectiveStake <= maxStake;

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((timer) => window.clearTimeout(timer));
    timersRef.current = [];
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  const commitSettledOutcome = useCallback(() => {
    const result = pendingOutcomeRef.current;
    if (!result) return;
    pendingOutcomeRef.current = null;
    clearTimers();
    setSpinning(false);
    setLastOutcome(result);
    if (result.won) {
      playCashGain();
    } else if (result.refunded) {
      playSuccess();
    } else {
      playError();
    }
    onResolveBet(result.stake, result);
  }, [clearTimers, onResolveBet]);

  const handleSpin = () => {
    if (!canSpin) return;
    playSafeTumblerClick();
    playDiceRollShake();
    setLastOutcome(null);

    const outcome = resolveSlotMachineBet(effectiveStake);
    pendingOutcomeRef.current = outcome;
    setTargetSymbols(outcome.symbols);
    setSpinTrigger((count) => count + 1);
    setSpinning(true);

    // Cliques mecânicos dos cilindros enquanto giram.
    for (let elapsed = 90; elapsed < REEL_DURATIONS_MS[2] - 120; elapsed += 115) {
      timersRef.current.push(window.setTimeout(() => playSafeDialTick(0.1), elapsed));
    }
    // Travamento sonoro de cada cilindro ao parar, um de cada vez.
    REEL_DURATIONS_MS.forEach((duration) => {
      timersRef.current.push(window.setTimeout(playSafeTumblerClick, duration + 30));
    });
    // Rede de segurança: se o palco não confirmar o assentamento, o
    // resultado é entregue mesmo assim, um pouco depois do fim da animação.
    timersRef.current.push(window.setTimeout(commitSettledOutcome, SETTLE_FALLBACK_MS));
  };

  const modalContent = (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="slot-machine-bet-title"
      data-testid="slot-machine-bet-modal"
      className="fixed inset-0 z-[80] bg-black/90 flex items-center justify-center p-2 sm:p-3 overflow-y-auto"
    >
      <div className="animate-modal-pop w-full max-w-[min(96vw,450px)] rounded-2xl border border-[#D4AF37]/45 noir-surface p-3 sm:p-3.5 shadow-2xl space-y-2.5 overflow-hidden my-auto">
        {/* Cabeçalho compacto com saldo em dinheiro vivo */}
        <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-[#D4AF37] uppercase tracking-wider leading-none">
              <Coins className="w-3.5 h-3.5 shrink-0" />
              <span>Cassino</span>
            </div>
            <h3
              id="slot-machine-bet-title"
              className="font-display text-sm font-bold text-[#F4F1EA] leading-tight mt-0.5"
            >
              Caça-Níquel da Família
            </h3>
          </div>

          <div className="rounded-lg border border-[#D4AF37]/30 bg-[#14141B] px-2.5 py-1 flex items-center gap-1.5 text-[11px] shrink-0">
            <Wallet className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
            <span
              data-testid="slot-machine-cash-display"
              className="font-mono-num font-bold text-[#D4AF37]"
            >
              {formatCurrency(cash)}
            </span>
          </div>
        </div>

        {/* Palco bidimensional da máquina com barra de estado sobreposta */}
        <div className="relative">
          <SlotStage
            targetSymbols={targetSymbols}
            spinTrigger={spinTrigger}
            highlightSymbol={!spinning && lastOutcome ? lastOutcome.winningSymbol : null}
            paylineWon={!spinning && Boolean(lastOutcome?.won)}
            onSpinSettled={commitSettledOutcome}
          />

          <div className="pointer-events-none absolute top-2 left-2 flex items-center gap-2 text-[10px]">
            <span className="px-2 py-0.5 rounded-md bg-black/65 border border-white/10 text-[#D4D0C8]">
              {spinning
                ? 'Os cilindros estão girando.'
                : lastOutcome
                ? lastOutcome.symbolLabels.join(' · ')
                : 'Trinca paga · Par devolve a aposta'}
            </span>
          </div>

          {lastOutcome && !spinning && (
            <div
              data-testid="slot-machine-outcome-banner"
              className={`absolute bottom-2 left-2 right-2 rounded-lg border px-2.5 py-1.5 text-[11px] flex items-center gap-1.5 shadow-lg ${
                lastOutcome.won
                  ? 'border-emerald-400/60 bg-emerald-950/90 text-emerald-100'
                  : lastOutcome.refunded
                  ? 'border-[#D4AF37]/60 bg-[#292212]/95 text-[#F3D878]'
                  : 'border-red-500/60 bg-red-950/90 text-red-100'
              }`}
            >
              {lastOutcome.won || lastOutcome.refunded ? (
                <Trophy className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
              ) : (
                <ShieldAlert className="w-3.5 h-3.5 text-red-300 shrink-0" />
              )}
              <span className="leading-tight font-medium">
                {lastOutcome.won
                  ? `Trinca de ${lastOutcome.symbolLabels[0]}! +${formatCurrency(
                      lastOutcome.netDelta
                    )} (retorno de ${formatCurrency(lastOutcome.totalReturn)})`
                  : lastOutcome.refunded
                  ? `Par formado. A máquina devolveu ${formatCurrency(
                      lastOutcome.totalReturn
                    )}, exatamente o valor apostado.`
                  : `Sem trinca e sem par. Perdeu ${formatCurrency(lastOutcome.stake)}.`}
              </span>
            </div>
          )}
        </div>

        {/* Tabela de prêmios da trinca */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-semibold text-[#E4E0D8]">Tabela de Prêmios da Trinca</span>
            <span className="text-[#D4AF37] font-semibold">Par devolve a aposta</span>
          </div>
          <div className="grid grid-cols-3 gap-1.5" data-testid="slot-machine-paytable">
            {SLOT_SYMBOLS.map((symbol) => (
              <div
                key={symbol.id}
                className="rounded-lg border border-white/10 bg-[#15151C] px-2 py-1.5 flex items-center gap-1.5"
              >
                <span className="flex w-6 h-6 shrink-0 items-center justify-center rounded-md bg-[#EFE5CB]">
                  <SlotSymbolIcon symbolId={symbol.id} sizeClassName="w-4.5 h-4.5 text-[17px]" />
                </span>
                <span className="min-w-0 leading-tight">
                  <span className="block break-words text-[10px] font-semibold text-[#E4E0D8]">
                    {symbol.label}
                  </span>
                  <span className="block font-mono-num text-[10px] font-bold text-[#D4AF37]">
                    {symbol.tripleMultiplier} vezes
                  </span>
                </span>
              </div>
            ))}
          </div>
          <p className="text-[10px] leading-snug text-[#B5B0A8]">
            Três símbolos iguais na linha central retornam o valor da tabela. Qualquer par
            devolve exatamente o valor apostado. Três símbolos diferentes perdem a aposta.
          </p>
        </div>

        {/* Valor da aposta, igual ao jogo de dados */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-semibold text-[#E4E0D8]">Aposta</span>
            <span className="font-mono-num text-[#B5B0A8] font-semibold">
              {formatCurrency(effectiveStake)}
            </span>
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-1">
            {CASINO_PRESET_STAKES.map((preset) => {
              const disabled = preset > maxStake || spinning;
              const active = effectiveStake === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  data-testid={`slot-machine-stake-${preset}`}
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
              data-testid="slot-machine-stake-tudo"
              disabled={spinning || maxStake <= 0}
              onClick={() => {
                playUiClick();
                setStake(maxStake);
              }}
              className={`btn-tactile py-1.5 px-1 rounded-lg border font-mono-num text-[11px] font-bold cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
                maxStake > 0 &&
                effectiveStake === maxStake &&
                !CASINO_PRESET_STAKES.includes(maxStake)
                  ? 'border-red-500 bg-red-950/60 text-red-200'
                  : 'border-red-700/50 bg-[#1F1215] text-red-300 hover:border-red-500'
              }`}
            >
              Tudo
            </button>
          </div>
        </div>

        {/* Botões de ação */}
        <div className="flex items-center gap-2 pt-0.5">
          <button
            type="button"
            data-testid="slot-machine-spin-btn"
            disabled={!canSpin}
            onClick={handleSpin}
            className="btn-tactile flex-1 py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#991B1B] to-[#7D1515] hover:from-[#B91C1C] hover:to-[#991B1B] disabled:opacity-45 disabled:cursor-not-allowed text-[#F4F1EA] text-xs font-bold cursor-pointer inline-flex items-center justify-center gap-1.5 shadow-lg shadow-[#991B1B]/30"
          >
            <Coins className={`w-4 h-4 shrink-0 ${spinning ? 'animate-spin' : ''}`} />
            <span className="leading-tight">
              {spinning
                ? 'Girando os Cilindros'
                : maxStake < CASINO_MINIMUM_STAKE
                ? `Sem Saldo Mínimo (${formatCurrency(CASINO_MINIMUM_STAKE)})`
                : `Girar (${formatCurrency(effectiveStake)})`}
            </span>
          </button>

          <button
            type="button"
            onClick={onClose}
            disabled={spinning}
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
