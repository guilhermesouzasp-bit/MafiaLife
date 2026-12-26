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
const FACE_HEIGHT = 54;
const FACE_ANGLE = 360 / FACE_COUNT;
const CYLINDER_RADIUS = Math.round(FACE_HEIGHT / 2 / Math.tan(Math.PI / FACE_COUNT));
const REEL_DURATIONS_MS = [1700, 2300, 2900];
const REEL_FULL_TURNS = [3, 4, 5];
const SETTLE_DELAY_MS = 3080;

/** Ordem dos símbolos em cada cilindro; cada símbolo aparece duas vezes por cilindro. */
const REEL_STRIPS: ReadonlyArray<readonly SlotSymbolId[]> = [
  ['sete', 'cerejas', 'sino', 'limao', 'diamante', 'coroa', 'cerejas', 'limao', 'sino', 'diamante', 'coroa', 'sete'],
  ['diamante', 'limao', 'coroa', 'cerejas', 'sete', 'sino', 'limao', 'diamante', 'cerejas', 'coroa', 'sino', 'sete'],
  ['coroa', 'sino', 'cerejas', 'diamante', 'limao', 'sete', 'sino', 'coroa', 'limao', 'cerejas', 'sete', 'diamante'],
];

const INITIAL_SYMBOLS: [SlotSymbolId, SlotSymbolId, SlotSymbolId] = ['cerejas', 'diamante', 'sete'];

function rotationForFace(faceIndex: number): number {
  return -faceIndex * FACE_ANGLE;
}

function initialReelRotations(): [number, number, number] {
  return REEL_STRIPS.map((strip, reelIndex) =>
    rotationForFace(strip.indexOf(INITIAL_SYMBOLS[reelIndex]))
  ) as [number, number, number];
}

function initialStakeForCash(cash: number, initialStake?: number): number {
  const maxAllowed = Math.max(0, Math.floor(cash));
  if (initialStake && initialStake >= CASINO_MINIMUM_STAKE && initialStake <= maxAllowed) {
    return Math.floor(initialStake);
  }
  const affordable = CASINO_PRESET_STAKES.filter((preset) => preset <= maxAllowed);
  return affordable.length > 0 ? affordable[0] : maxAllowed;
}

const SYMBOL_LABELS: Record<SlotSymbolId, string> = {
  sete: 'Sete da Sorte',
  diamante: 'Diamante',
  coroa: 'Coroa',
  sino: 'Sino Dourado',
  cerejas: 'Cerejas',
  limao: 'Limão',
};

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

export const SlotMachineBetModal: React.FC<SlotMachineBetModalProps> = ({
  cash,
  initialStake,
  onResolveBet,
  onClose,
}) => {
  const [stake, setStake] = useState<number>(() => initialStakeForCash(cash, initialStake));
  const [spinning, setSpinning] = useState(false);
  const [spinCount, setSpinCount] = useState(0);
  const [reelRotations, setReelRotations] = useState<[number, number, number]>(
    initialReelRotations
  );
  const [finalFaceIndices, setFinalFaceIndices] = useState<[number, number, number]>(() =>
    REEL_STRIPS.map((strip, reelIndex) =>
      strip.indexOf(INITIAL_SYMBOLS[reelIndex])
    ) as [number, number, number]
  );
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

    const nextFaceIndices = REEL_STRIPS.map((strip, reelIndex) => {
      const occurrences = strip
        .map((symbolId, faceIndex) => (symbolId === outcome.symbols[reelIndex] ? faceIndex : -1))
        .filter((faceIndex) => faceIndex >= 0);
      return occurrences[spinCount % occurrences.length];
    }) as [number, number, number];

    const nextRotations = reelRotations.map((currentRotation, reelIndex) => {
      const targetAngle = ((rotationForFace(nextFaceIndices[reelIndex]) % 360) + 360) % 360;
      const currentAngle = ((currentRotation % 360) + 360) % 360;
      const backwardsDelta = ((currentAngle - targetAngle) % 360 + 360) % 360;
      return currentRotation - (360 * REEL_FULL_TURNS[reelIndex] + backwardsDelta);
    }) as [number, number, number];

    setFinalFaceIndices(nextFaceIndices);
    setReelRotations(nextRotations);
    setSpinCount((count) => count + 1);
    setSpinning(true);

    // Cliques mecânicos dos cilindros enquanto giram.
    for (let elapsed = 90; elapsed < REEL_DURATIONS_MS[2] - 120; elapsed += 115) {
      timersRef.current.push(
        window.setTimeout(() => playSafeDialTick(0.1), elapsed)
      );
    }
    // Travamento sonoro de cada cilindro ao parar, um de cada vez.
    REEL_DURATIONS_MS.forEach((duration) => {
      timersRef.current.push(window.setTimeout(playSafeTumblerClick, duration + 30));
    });
    timersRef.current.push(window.setTimeout(commitSettledOutcome, SETTLE_DELAY_MS));
  };

  const modalContent = (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="slot-machine-bet-title"
      data-testid="slot-machine-bet-modal"
      className="fixed inset-0 z-[80] bg-black/90 flex items-center justify-center p-2 sm:p-3"
    >
      <div className="animate-modal-pop w-full max-w-[min(96vw,450px)] rounded-2xl border border-[#D4AF37]/45 noir-surface p-3 sm:p-3.5 shadow-2xl space-y-2.5 overflow-hidden">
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
            <span data-testid="slot-machine-cash-display" className="font-mono-num font-bold text-[#D4AF37]">
              {formatCurrency(cash)}
            </span>
          </div>
        </div>

        {/* Palco de feltro verde com a máquina de mogno e dourado */}
        <div
          className="relative rounded-xl border border-[#D4AF37]/25 overflow-hidden px-3 pt-2.5 pb-3"
          style={{
            background:
              'radial-gradient(ellipse 92% 84% at 50% 30%, #1B6B3C 0%, #14532D 48%, #0B3D21 76%, #062A16 100%)',
            boxShadow: 'inset 0 0 42px rgba(0,0,0,0.72), inset 0 1px 0 rgba(212,175,55,0.22)',
          }}
        >
          <div className="relative mx-auto w-fit">
            {/* Gabinete de mogno */}
            <div
              className="relative rounded-2xl border border-[#D4AF37]/55 px-3 pt-2 pb-3"
              style={{
                background:
                  'linear-gradient(160deg, #6B3418 0%, #4A2110 34%, #331708 68%, #241005 100%)',
                boxShadow:
                  '0 16px 30px rgba(0,0,0,0.62), inset 0 1px 0 rgba(243,216,120,0.4), inset 0 0 24px rgba(0,0,0,0.55)',
              }}
            >
              {/* Letreiro com lâmpadas */}
              <div className="flex items-center justify-center gap-1.5 pb-1">
                {Array.from({ length: 9 }, (_, bulbIndex) => (
                  <span
                    key={bulbIndex}
                    className={`w-1.5 h-1.5 rounded-full ${spinning ? 'animate-pulse' : ''}`}
                    style={{
                      background: bulbIndex % 2 === 0 ? '#F3D878' : '#DC2626',
                      boxShadow:
                        bulbIndex % 2 === 0
                          ? '0 0 6px rgba(243,216,120,0.95)'
                          : '0 0 6px rgba(220,38,38,0.9)',
                      animationDelay: `${bulbIndex * 90}ms`,
                    }}
                  />
                ))}
              </div>
              <div className="text-center font-display text-[13px] font-black tracking-[0.22em] text-[#F3D878] leading-none pb-2" style={{ textShadow: '0 2px 6px rgba(0,0,0,0.7)' }}>
                CAÇA-NÍQUEL
              </div>

              {/* Janela dos três cilindros tridimensionais */}
              <div
                className="relative rounded-xl border border-[#D4AF37]/60 bg-[#120A05] px-2 py-1.5"
                style={{ boxShadow: 'inset 0 0 22px rgba(0,0,0,0.88), inset 0 2px 8px rgba(0,0,0,0.9)' }}
              >
                <div className="flex items-stretch gap-1.5">
                  {REEL_STRIPS.map((strip, reelIndex) => (
                    <div
                      key={reelIndex}
                      className="relative w-[78px] sm:w-[88px] overflow-hidden rounded-lg bg-[#1C1208]"
                      style={{ height: `${FACE_HEIGHT * 3}px`, perspective: '620px' }}
                    >
                      <div
                        className="absolute left-0 right-0"
                        style={{
                          top: '50%',
                          height: `${FACE_HEIGHT}px`,
                          marginTop: `-${FACE_HEIGHT / 2}px`,
                          transform: `rotateX(${reelRotations[reelIndex]}deg)`,
                          transformStyle: 'preserve-3d',
                          transition: spinning
                            ? `transform ${REEL_DURATIONS_MS[reelIndex]}ms cubic-bezier(0.14, 0.72, 0.08, 1)`
                            : 'none',
                        }}
                      >
                        {strip.map((symbolId, faceIndex) => {
                          const highlighted =
                            !spinning &&
                            lastOutcome !== null &&
                            lastOutcome.winningSymbol === symbolId &&
                            finalFaceIndices[reelIndex] === faceIndex;
                          return (
                            <div
                              key={faceIndex}
                              className="absolute inset-0 flex flex-col items-center justify-center gap-0.5"
                              style={{
                                transform: `rotateX(${faceIndex * FACE_ANGLE}deg) translateZ(${CYLINDER_RADIUS}px)`,
                                backfaceVisibility: 'hidden',
                                background: highlighted
                                  ? 'linear-gradient(180deg, #FFF3C4 0%, #F7E7A8 55%, #EAD27E 100%)'
                                  : 'linear-gradient(180deg, #F8F3E6 0%, #EFE5CB 55%, #DECFA6 100%)',
                                boxShadow: highlighted
                                  ? 'inset 0 0 0 2px #D4AF37, inset 0 0 14px rgba(212,175,55,0.75)'
                                  : 'inset 0 1px 0 rgba(255,255,255,0.8), inset 0 -1px 0 rgba(120,90,40,0.45)',
                              }}
                            >
                              <SlotSymbolIcon symbolId={symbolId} sizeClassName="w-7 h-7 text-[30px]" />
                              <span className="text-[7.5px] font-bold uppercase tracking-wider text-[#6B5320] leading-none">
                                {SYMBOL_LABELS[symbolId]}
                              </span>
                            </div>
                          );
                        })}
                      </div>

                      {/* Sombreamento de profundidade nas bordas da janela */}
                      <div className="pointer-events-none absolute inset-x-0 top-0 h-9 bg-gradient-to-b from-black/55 to-transparent" />
                      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-9 bg-gradient-to-t from-black/55 to-transparent" />
                    </div>
                  ))}
                </div>

                {/* Linha de pagamento central */}
                <div
                  className={`pointer-events-none absolute left-1 right-1 top-1/2 -translate-y-1/2 border-y-2 transition-colors duration-300 ${
                    !spinning && lastOutcome?.won
                      ? 'border-emerald-300/90 bg-emerald-300/10'
                      : 'border-[#D4AF37]/75 bg-[#D4AF37]/5'
                  }`}
                  style={{ height: `${FACE_HEIGHT}px` }}
                />
                <div
                  className="pointer-events-none absolute left-0 top-1/2 -translate-y-1/2 w-0 h-0"
                  style={{
                    borderTop: '7px solid transparent',
                    borderBottom: '7px solid transparent',
                    borderLeft: '10px solid #D4AF37',
                  }}
                />
                <div
                  className="pointer-events-none absolute right-0 top-1/2 -translate-y-1/2 w-0 h-0"
                  style={{
                    borderTop: '7px solid transparent',
                    borderBottom: '7px solid transparent',
                    borderRight: '10px solid #D4AF37',
                  }}
                />
              </div>

              <div className="pt-1.5 text-center text-[9.5px] font-semibold uppercase tracking-[0.18em] text-[#E8D9A8]/85 leading-none">
                {spinning
                  ? 'Os cilindros estão girando.'
                  : lastOutcome
                  ? lastOutcome.symbolLabels.join(' · ')
                  : 'Trinca paga · Par devolve a aposta'}
              </div>
            </div>

            {/* Alavanca lateral que desce ao girar */}
            <div className="absolute -right-7 top-16 hidden min-[400px]:block" aria-hidden="true">
              <div
                className="relative w-2 h-24 rounded-full origin-bottom transition-transform duration-500"
                style={{
                  transform: spinning ? 'rotate(34deg)' : 'rotate(0deg)',
                  background: 'linear-gradient(90deg, #8A6D1F, #F3D878 48%, #8A6D1F)',
                  boxShadow: '2px 4px 8px rgba(0,0,0,0.55)',
                }}
              >
                <div
                  className="absolute left-1/2 -top-4 w-6 h-6 rounded-full -translate-x-1/2"
                  style={{
                    background:
                      'radial-gradient(circle at 34% 28%, #FCA5A5 0%, #DC2626 46%, #7F1D1D 100%)',
                    boxShadow: '0 4px 9px rgba(0,0,0,0.6), inset 0 -3px 6px rgba(0,0,0,0.4)',
                  }}
                />
              </div>
              <div className="mx-auto -mt-1 w-5 h-5 rounded-full border border-[#D4AF37]/70 bg-[#2A1408]" />
            </div>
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
                  ? `Trinca de ${lastOutcome.symbolLabels[0]}! +${formatCurrency(lastOutcome.netDelta)} (retorno de ${formatCurrency(lastOutcome.totalReturn)})`
                  : lastOutcome.refunded
                  ? `Par formado. A máquina devolveu ${formatCurrency(lastOutcome.totalReturn)}, exatamente o valor apostado.`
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
                maxStake > 0 && effectiveStake === maxStake && !CASINO_PRESET_STAKES.includes(maxStake)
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
