import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CircleDot, RotateCw, ShieldAlert, Trophy, Wallet } from 'lucide-react';
import { formatCurrency } from '../../game/engine';
import {
  CASINO_MINIMUM_STAKE,
  CASINO_PRESET_STAKES,
  ROULETTE_WHEEL_ORDER,
  RouletteBet,
  RouletteBetResult,
  describeRouletteBet,
  describeRouletteDrawnNumber,
  getRouletteColor,
  getRoulettePayoutMultiplier,
  resolveRouletteBet,
} from '../../game/casinoGames';
import {
  playCashGain,
  playDiceBounce,
  playDiceRollShake,
  playError,
  playSafeDialTick,
  playUiClick,
} from '../../game/sound';

interface RouletteBetModalProps {
  cash: number;
  initialStake?: number;
  onResolveBet: (stake: number, result: RouletteBetResult) => void;
  onClose: () => void;
}

const SPIN_DURATION_MS = 4200;
const BALL_DROP_DELAY_MS = 2550;
const POCKET_COUNT = ROULETTE_WHEEL_ORDER.length;
const POCKET_ANGLE = 360 / POCKET_COUNT;
const BALL_TRACK_RADIUS = 121;
const BALL_POCKET_RADIUS = 100;

function initialStakeForCash(cash: number, initialStake?: number): number {
  const maxAllowed = Math.max(0, Math.floor(cash));
  if (initialStake && initialStake >= CASINO_MINIMUM_STAKE && initialStake <= maxAllowed) {
    return Math.floor(initialStake);
  }
  const affordable = CASINO_PRESET_STAKES.filter((preset) => preset <= maxAllowed);
  return affordable.length > 0 ? affordable[0] : maxAllowed;
}

function pocketBackground(drawnNumber: number, highlighted: boolean): string {
  const color = getRouletteColor(drawnNumber);
  if (color === 'verde') {
    return highlighted
      ? 'linear-gradient(180deg, #22C55E 0%, #15803D 100%)'
      : 'linear-gradient(180deg, #16A34A 0%, #14532D 100%)';
  }
  if (color === 'vermelho') {
    return highlighted
      ? 'linear-gradient(180deg, #DC2626 0%, #991B1B 100%)'
      : 'linear-gradient(180deg, #B91C1C 0%, #7F1D1D 100%)';
  }
  return highlighted
    ? 'linear-gradient(180deg, #3F3F46 0%, #18181B 100%)'
    : 'linear-gradient(180deg, #27272A 0%, #101014 100%)';
}

export const RouletteBetModal: React.FC<RouletteBetModalProps> = ({
  cash,
  initialStake,
  onResolveBet,
  onClose,
}) => {
  const [bet, setBet] = useState<RouletteBet>({ kind: 'cor', color: 'vermelho' });
  const [stake, setStake] = useState<number>(() => initialStakeForCash(cash, initialStake));
  const [spinning, setSpinning] = useState(false);
  const [spinCount, setSpinCount] = useState(0);
  const [wheelRotation, setWheelRotation] = useState(0);
  const [ballRotation, setBallRotation] = useState(0);
  const [ballDropped, setBallDropped] = useState(false);
  const [lastOutcome, setLastOutcome] = useState<RouletteBetResult | null>(null);

  const pendingOutcomeRef = useRef<RouletteBetResult | null>(null);
  const timersRef = useRef<number[]>([]);

  const maxStake = Math.max(0, Math.floor(cash));
  const effectiveStake = Math.min(stake, maxStake);
  const canSpin = !spinning && effectiveStake >= CASINO_MINIMUM_STAKE && effectiveStake <= maxStake;
  const payoutMultiplier = getRoulettePayoutMultiplier(bet);
  const potentialReturn = effectiveStake * payoutMultiplier;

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
    playDiceBounce(0.35);
    if (result.won) {
      playCashGain();
    } else {
      playError();
    }
    onResolveBet(result.stake, result);
  }, [clearTimers, onResolveBet]);

  const handleSpin = () => {
    if (!canSpin) return;
    playDiceRollShake();
    setLastOutcome(null);
    setBallDropped(false);
    setSpinCount((count) => count + 1);

    const outcome = resolveRouletteBet(effectiveStake, bet);
    pendingOutcomeRef.current = outcome;

    const pocketIndex = ROULETTE_WHEEL_ORDER.indexOf(outcome.drawnNumber);
    const pocketAngle = pocketIndex * POCKET_ANGLE;

    // A roda gira no sentido horário várias voltas completas com desaceleração.
    const nextWheelRotation = wheelRotation + 360 * 4 + Math.floor(Math.random() * 360);
    // A bolinha orbita no sentido contrário e termina exatamente sobre a casa sorteada.
    const targetBallAngle = ((pocketAngle + nextWheelRotation) % 360 + 360) % 360;
    const currentBallAngle = ((ballRotation % 360) + 360) % 360;
    const backwardsDelta = ((currentBallAngle - targetBallAngle) % 360 + 360) % 360;
    const nextBallRotation = ballRotation - (360 * 3 + backwardsDelta);

    setWheelRotation(nextWheelRotation);
    setBallRotation(nextBallRotation);
    setSpinning(true);

    // Cliques da bolinha sobre as casas, cada vez mais espaçados ao desacelerar.
    let elapsed = 0;
    let interval = 65;
    while (elapsed < SPIN_DURATION_MS - 250) {
      const scheduledAt = elapsed;
      timersRef.current.push(
        window.setTimeout(() => playSafeDialTick(0.12), scheduledAt)
      );
      elapsed += interval;
      interval = Math.min(340, interval * 1.14);
    }

    timersRef.current.push(
      window.setTimeout(() => setBallDropped(true), BALL_DROP_DELAY_MS)
    );
    timersRef.current.push(
      window.setTimeout(commitSettledOutcome, SPIN_DURATION_MS + 180)
    );
  };

  const chooseBet = (nextBet: RouletteBet) => {
    if (spinning) return;
    playUiClick();
    setBet(nextBet);
  };

  const evenMoneyOptions: Array<{ bet: RouletteBet; label: string; testId: string; className: string }> = [
    {
      bet: { kind: 'cor', color: 'vermelho' },
      label: 'Vermelho',
      testId: 'roulette-pick-vermelho',
      className: 'bg-gradient-to-b from-[#B91C1C] to-[#7F1D1D] text-[#F4F1EA]',
    },
    {
      bet: { kind: 'cor', color: 'preto' },
      label: 'Preto',
      testId: 'roulette-pick-preto',
      className: 'bg-gradient-to-b from-[#27272A] to-[#101014] text-[#F4F1EA]',
    },
    {
      bet: { kind: 'paridade', parity: 'par' },
      label: 'Par',
      testId: 'roulette-pick-par',
      className: 'bg-[#14532D] text-[#F4F1EA]',
    },
    {
      bet: { kind: 'paridade', parity: 'impar' },
      label: 'Ímpar',
      testId: 'roulette-pick-impar',
      className: 'bg-[#14532D] text-[#F4F1EA]',
    },
  ];

  const isEvenMoneyActive = (optionBet: RouletteBet): boolean =>
    JSON.stringify(optionBet) === JSON.stringify(bet);

  const modalContent = (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="roulette-bet-title"
      data-testid="roulette-bet-modal"
      className="fixed inset-0 z-[80] bg-black/90 flex items-center justify-center p-2 sm:p-3"
    >
      <div className="animate-modal-pop w-full max-w-[min(96vw,450px)] rounded-2xl border border-[#D4AF37]/45 noir-surface p-3 sm:p-3.5 shadow-2xl space-y-2.5 overflow-hidden">
        {/* Cabeçalho compacto com saldo em dinheiro vivo */}
        <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-[#D4AF37] uppercase tracking-wider leading-none">
              <CircleDot className="w-3.5 h-3.5 shrink-0" />
              <span>Cassino</span>
            </div>
            <h3
              id="roulette-bet-title"
              className="font-display text-sm font-bold text-[#F4F1EA] leading-tight mt-0.5"
            >
              Roleta Europeia
            </h3>
          </div>

          <div className="rounded-lg border border-[#D4AF37]/30 bg-[#14141B] px-2.5 py-1 flex items-center gap-1.5 text-[11px] shrink-0">
            <Wallet className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
            <span data-testid="roulette-cash-display" className="font-mono-num font-bold text-[#D4AF37]">
              {formatCurrency(cash)}
            </span>
          </div>
        </div>

        {/* Palco tridimensional: roda inclinada de mogno sobre feltro verde */}
        <div
          className="relative h-[188px] sm:h-[208px] rounded-xl border border-[#D4AF37]/25 overflow-hidden"
          style={{
            background:
              'radial-gradient(ellipse 90% 80% at 50% 38%, #1B6B3C 0%, #14532D 46%, #0B3D21 74%, #062A16 100%)',
            boxShadow: 'inset 0 0 42px rgba(0,0,0,0.72), inset 0 1px 0 rgba(212,175,55,0.22)',
          }}
        >
          <div className="absolute left-1/2 bottom-2 -translate-x-1/2 w-60 h-9 rounded-full bg-black/55 blur-xl" />

          <div
            className="absolute inset-0 flex items-center justify-center"
            style={{ perspective: '950px' }}
          >
            <div
              className="relative w-[272px] h-[272px] shrink-0"
              style={{
                transform: 'rotateX(56deg)',
                transformStyle: 'preserve-3d',
              }}
            >
              {/* Aro externo de mogno polido com filete dourado */}
              <div
                className="absolute inset-0 rounded-full"
                style={{
                  background:
                    'conic-gradient(from 210deg, #5B2C14 0deg, #8A4B21 42deg, #4A2110 96deg, #7C3F1B 150deg, #3E1C0C 205deg, #8A4B21 262deg, #4A2110 318deg, #5B2C14 360deg)',
                  boxShadow:
                    '0 18px 34px rgba(0,0,0,0.66), inset 0 0 0 3px rgba(212,175,55,0.55), inset 0 0 22px rgba(0,0,0,0.72)',
                }}
              />

              {/* Rotor giratório com as trinta e sete casas numeradas */}
              <div
                className="absolute rounded-full"
                style={{
                  inset: '13px',
                  transform: `rotateZ(${wheelRotation}deg)`,
                  transformStyle: 'preserve-3d',
                  transition: spinning
                    ? `transform ${SPIN_DURATION_MS}ms cubic-bezier(0.12, 0.74, 0.07, 1)`
                    : 'none',
                  background:
                    'radial-gradient(circle, #2A160B 0%, #1C0F07 58%, #120A05 100%)',
                  boxShadow: 'inset 0 0 0 2px rgba(212,175,55,0.42), inset 0 0 26px rgba(0,0,0,0.8)',
                }}
              >
                {ROULETTE_WHEEL_ORDER.map((pocketNumber, index) => {
                  const highlighted =
                    !spinning && lastOutcome !== null && lastOutcome.drawnNumber === pocketNumber;
                  return (
                    <div
                      key={pocketNumber}
                      className="absolute left-1/2 top-1/2 w-[19px] h-[38px] flex items-start justify-center"
                      style={{
                        marginLeft: '-9.5px',
                        marginTop: '-19px',
                        transform: `rotateZ(${index * POCKET_ANGLE}deg) translateY(-${BALL_POCKET_RADIUS}px)${highlighted ? ' scale(1.14)' : ''}`,
                        clipPath: 'polygon(0 0, 100% 0, 76% 100%, 24% 100%)',
                        background: pocketBackground(pocketNumber, highlighted),
                        boxShadow: 'inset 0 0 0 1px rgba(212,175,55,0.35)',
                        filter: highlighted ? 'drop-shadow(0 0 5px rgba(212,175,55,0.95))' : undefined,
                      }}
                    >
                      <span
                        className={`pt-[3px] font-mono-num text-[9px] font-black leading-none ${
                          highlighted ? 'text-[#F3D878]' : 'text-[#F4F1EA]'
                        }`}
                      >
                        {pocketNumber}
                      </span>
                    </div>
                  );
                })}

                {/* Disco interno de mogno com cruzeta dourada central */}
                <div
                  className="absolute left-1/2 top-1/2 w-[152px] h-[152px] rounded-full"
                  style={{
                    marginLeft: '-76px',
                    marginTop: '-76px',
                    transform: 'translateZ(6px)',
                    background:
                      'radial-gradient(circle at 38% 32%, #7C3F1B 0%, #4A2110 52%, #2A1408 100%)',
                    boxShadow:
                      'inset 0 0 0 2px rgba(212,175,55,0.5), inset 0 0 24px rgba(0,0,0,0.66), 0 6px 14px rgba(0,0,0,0.5)',
                  }}
                >
                  {[0, 45, 90, 135].map((armAngle) => (
                    <div
                      key={armAngle}
                      className="absolute left-1/2 top-1/2 w-[118px] h-[7px] rounded-full"
                      style={{
                        marginLeft: '-59px',
                        marginTop: '-3.5px',
                        transform: `rotateZ(${armAngle}deg)`,
                        background:
                          'linear-gradient(180deg, #F3D878 0%, #D4AF37 46%, #8A6D1F 100%)',
                        boxShadow: '0 2px 5px rgba(0,0,0,0.55)',
                      }}
                    />
                  ))}
                  <div
                    className="absolute left-1/2 top-1/2 w-[42px] h-[42px] rounded-full flex items-center justify-center"
                    style={{
                      marginLeft: '-21px',
                      marginTop: '-21px',
                      transform: 'translateZ(12px)',
                      background:
                        'radial-gradient(circle at 34% 28%, #F7E7A8 0%, #D4AF37 48%, #8A6D1F 100%)',
                      boxShadow: '0 5px 12px rgba(0,0,0,0.6), inset 0 -3px 7px rgba(0,0,0,0.42)',
                    }}
                  >
                    <span className="font-display text-[13px] font-black text-[#3E2A05] leading-none">
                      {!spinning && lastOutcome ? lastOutcome.drawnNumber : '◆'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Bolinha de marfim orbitando em sentido contrário até cair na casa */}
              <div
                className="absolute inset-0"
                style={{
                  transform: `rotateZ(${ballRotation}deg)`,
                  transformStyle: 'preserve-3d',
                  transition: spinning
                    ? `transform ${SPIN_DURATION_MS}ms cubic-bezier(0.1, 0.68, 0.05, 1)`
                    : 'none',
                }}
              >
                <div
                  key={spinCount}
                  className="absolute left-1/2 top-1/2 w-[15px] h-[15px] rounded-full"
                  style={{
                    marginLeft: '-7.5px',
                    marginTop: '-7.5px',
                    transform: `translateY(-${ballDropped ? BALL_POCKET_RADIUS : BALL_TRACK_RADIUS}px) translateZ(16px)`,
                    transition: spinning
                      ? `transform ${SPIN_DURATION_MS - BALL_DROP_DELAY_MS}ms cubic-bezier(0.3, 0.9, 0.35, 1.25)`
                      : 'none',
                    background:
                      'radial-gradient(circle at 32% 28%, #FFFFFF 0%, #EDE9E0 42%, #B9B2A4 78%, #7E7768 100%)',
                    boxShadow: '0 4px 8px rgba(0,0,0,0.62), inset 0 -2px 4px rgba(0,0,0,0.34)',
                  }}
                />
              </div>
            </div>
          </div>

          {/* Barra de estado sobre o palco */}
          <div className="pointer-events-none absolute top-2 left-2 right-2 flex items-center justify-between gap-2 text-[10px]">
            <span className="px-2 py-0.5 rounded-md bg-black/65 border border-white/10 text-[#D4D0C8]">
              {spinning
                ? 'A bolinha está girando.'
                : lastOutcome
                ? `Parou no ${describeRouletteDrawnNumber(lastOutcome.drawnNumber)}`
                : 'Escolha onde apostar e gire a roleta'}
            </span>
            <span className="px-2 py-0.5 rounded-md bg-black/65 border border-[#D4AF37]/35 text-[#D4AF37] font-bold whitespace-nowrap">
              {describeRouletteBet(bet)} · {payoutMultiplier} vezes
            </span>
          </div>

          {lastOutcome && !spinning && (
            <div
              data-testid="roulette-outcome-banner"
              className={`absolute bottom-2 left-2 right-2 rounded-lg border px-2.5 py-1.5 text-[11px] flex items-center gap-1.5 shadow-lg ${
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
                  ? `Parou no ${describeRouletteDrawnNumber(lastOutcome.drawnNumber)}! +${formatCurrency(lastOutcome.netDelta)} (retorno de ${formatCurrency(lastOutcome.totalReturn)})`
                  : `Parou no ${describeRouletteDrawnNumber(lastOutcome.drawnNumber)}. Perdeu ${formatCurrency(lastOutcome.stake)}.`}
              </span>
            </div>
          )}
        </div>

        {/* Escolha da aposta: cor, paridade ou número exato */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-semibold text-[#E4E0D8]">Onde apostar</span>
            <span className="font-mono-num text-[#D4AF37] font-semibold">
              Retorno possível: {formatCurrency(potentialReturn)}
            </span>
          </div>

          <div className="grid grid-cols-4 gap-1.5">
            {evenMoneyOptions.map((option) => {
              const active = isEvenMoneyActive(option.bet);
              return (
                <button
                  key={option.testId}
                  type="button"
                  data-testid={option.testId}
                  disabled={spinning}
                  aria-pressed={active}
                  onClick={() => chooseBet(option.bet)}
                  className={`btn-tactile py-1.5 rounded-lg border text-[11px] font-bold transition-all cursor-pointer disabled:opacity-50 ${option.className} ${
                    active
                      ? 'border-[#D4AF37] shadow-md shadow-[#D4AF37]/30 ring-1 ring-[#D4AF37]'
                      : 'border-white/15 hover:border-[#D4AF37]/50'
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          <div
            className="grid gap-1"
            style={{ gridTemplateColumns: 'repeat(13, minmax(0, 1fr))' }}
            data-testid="roulette-number-picker"
          >
            {Array.from({ length: 37 }, (_, pocketNumber) => {
              const active = bet.kind === 'numero' && bet.number === pocketNumber;
              const color = getRouletteColor(pocketNumber);
              return (
                <button
                  key={pocketNumber}
                  type="button"
                  data-testid={`roulette-number-${pocketNumber}`}
                  disabled={spinning}
                  aria-pressed={active}
                  aria-label={`Apostar no número exato ${pocketNumber}`}
                  onClick={() => chooseBet({ kind: 'numero', number: pocketNumber })}
                  className={`btn-tactile h-7 rounded-md border font-mono-num text-[10px] font-black transition-all cursor-pointer disabled:opacity-50 ${
                    active
                      ? 'border-[#D4AF37] bg-[#D4AF37] text-[#09090B] shadow-md shadow-[#D4AF37]/30'
                      : color === 'verde'
                      ? 'border-emerald-500/50 bg-[#14532D] text-emerald-100 hover:border-[#D4AF37]/60'
                      : color === 'vermelho'
                      ? 'border-red-800/70 bg-[#7F1D1D] text-red-50 hover:border-[#D4AF37]/60'
                      : 'border-white/12 bg-[#17171E] text-[#E4E0D8] hover:border-[#D4AF37]/60'
                  }`}
                >
                  {pocketNumber}
                </button>
              );
            })}
          </div>

          <p className="text-[10px] leading-snug text-[#B5B0A8]">
            Vermelho, Preto, Par e Ímpar retornam duas vezes a aposta. Número exato retorna
            trinta e seis vezes. O zero verde faz cor e paridade perderem.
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
                  data-testid={`roulette-stake-${preset}`}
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
              data-testid="roulette-stake-tudo"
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
            data-testid="roulette-spin-btn"
            disabled={!canSpin}
            onClick={handleSpin}
            className="btn-tactile flex-1 py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#991B1B] to-[#7D1515] hover:from-[#B91C1C] hover:to-[#991B1B] disabled:opacity-45 disabled:cursor-not-allowed text-[#F4F1EA] text-xs font-bold cursor-pointer inline-flex items-center justify-center gap-1.5 shadow-lg shadow-[#991B1B]/30"
          >
            <RotateCw className={`w-4 h-4 shrink-0 ${spinning ? 'animate-spin' : ''}`} />
            <span className="leading-tight">
              {spinning
                ? 'Girando a Roleta'
                : maxStake < CASINO_MINIMUM_STAKE
                ? `Sem Saldo Mínimo (${formatCurrency(CASINO_MINIMUM_STAKE)})`
                : `Girar (${formatCurrency(effectiveStake)} em ${describeRouletteBet(bet)})`}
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
