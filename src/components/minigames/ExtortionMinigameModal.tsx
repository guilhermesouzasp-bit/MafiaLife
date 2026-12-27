import React, { useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  Banknote,
  CheckCircle2,
  Flame,
  Hammer,
  HandCoins,
  LogOut,
  MessageCircle,
  ShieldAlert,
  Siren,
  Store,
  X,
  XCircle,
} from 'lucide-react';
import { generateNpcAvatar } from '../../game/constants';
import { formatCurrency } from '../../game/engine';
import {
  EXTORTION_DEMAND_CLASS_LABELS,
  EXTORTION_MAX_DEMAND,
  EXTORTION_MIN_DEMAND,
  EXTORTION_DEMAND_STEP,
  EXTORTION_PERSONALITIES,
  EXTORTION_PRESSURE_STEPS,
  ExtortionTarget,
  classifyExtortionDemand,
  clampExtortionDemand,
  createExtortionProtection,
  extortionAcceptanceChance,
  extortionPoliceChance,
  generateExtortionTargets,
  getExtortionPressureStep,
  resolveExtortionAttempt,
  sustainableMonthlyAmount,
} from '../../game/extortion';
import { computeCrimePayout } from '../../game/minigames';
import { playCashGain, playError, playUiClick } from '../../game/sound';
import { AvatarConfig, ExtortionProtection } from '../../game/types';
import { AvatarPortrait } from '../AvatarPortrait';

export interface ExtortionOutcome {
  success: boolean;
  caughtByPolice: boolean;
  payoutMultiplier: number;
  suspicionMultiplier: number;
  /** Pagamento inicial extorquido (valor exigido), usado como baseRewardOverride. */
  baseReward: number;
  /** Rótulo do crime para o histórico, usado como crimeLabelOverride. */
  crimeLabel: string;
  /** Proteção recorrente firmada, presente somente quando o dono aceita. */
  protection?: ExtortionProtection;
  summaryText: string;
}

interface ExtortionMinigameModalProps {
  orgName?: string;
  tributeRate?: number;
  onComplete: (outcome: ExtortionOutcome) => void;
  onClose: () => void;
}

type ExtortionStage = 'choose' | 'negotiate' | 'result';
type ExtortionResultKind = 'accepted' | 'refused' | 'police' | 'gave_up';

const AMOUNT_PRESETS = [1000, 2500, 5000, 7500, 10000];

const REFUSAL_LINES: Record<string, string> = {
  medroso: 'O dono treme, mas balança a cabeça: diz que não tem como pagar esse valor.',
  pragmatico: 'O dono faz as contas de cabeça e responde que esse valor não fecha para o comércio.',
  teimoso: 'O dono cruza os braços e diz que não vai pagar nada para ninguém.',
  orgulhoso: 'O dono levanta o queixo e diz que não se curva para ameaça nenhuma.',
  protegido_por_outra_familia:
    'O dono avisa que já paga proteção para outra Família e que não pode trocar de lado.',
  parente_de_policial:
    'O dono avisa que tem parente na polícia e que não tem medo de chamar ajuda.',
};

function chanceLabel(chance: number): string {
  if (chance >= 0.7) return 'muito provável';
  if (chance >= 0.45) return 'provável';
  if (chance >= 0.25) return 'possível';
  return 'improvável';
}

function policeRiskLabel(chance: number): string {
  if (chance >= 0.2) return 'Risco alto de a polícia aparecer';
  if (chance >= 0.1) return 'Risco moderado de a polícia aparecer';
  if (chance >= 0.04) return 'Risco baixo de a polícia aparecer';
  return 'Risco muito baixo de a polícia aparecer';
}

const AttributeBar: React.FC<{ label: string; value: number; barClassName: string }> = ({
  label,
  value,
  barClassName,
}) => (
  <div className="space-y-1">
    <div className="flex items-center justify-between text-[11px]">
      <span className="text-[#9C978E]">{label}</span>
      <span className="font-mono-num font-bold text-[#F4F1EA]">{Math.round(value)} de 100</span>
    </div>
    <div className="h-2 rounded-full bg-black/60 border border-white/10 overflow-hidden">
      <div
        className={`h-full transition-all duration-300 ${barClassName}`}
        style={{ width: `${Math.max(0, Math.min(100, value))}%` }}
      />
    </div>
  </div>
);

export const ExtortionMinigameModal: React.FC<ExtortionMinigameModalProps> = ({
  orgName,
  tributeRate = 0,
  onComplete,
  onClose,
}) => {
  const targets = useMemo(() => generateExtortionTargets(6), []);
  const avatars = useMemo(() => {
    const map: Record<string, AvatarConfig> = {};
    for (const target of targets) {
      map[target.id] = generateNpcAvatar(target.ownerGender);
    }
    return map;
  }, [targets]);

  const [stage, setStage] = useState<ExtortionStage>('choose');
  const [selected, setSelected] = useState<ExtortionTarget | null>(null);
  const [amount, setAmount] = useState(2500);
  const [fear, setFear] = useState(0);
  const [resentment, setResentment] = useState(0);
  const [wealth, setWealth] = useState(0);
  const [nextPressureLevel, setNextPressureLevel] = useState(0);
  const [lastSuspicionMultiplier, setLastSuspicionMultiplier] = useState(
    EXTORTION_PRESSURE_STEPS[0].suspicionMultiplier
  );
  const [logLines, setLogLines] = useState<string[]>([]);
  const [resultKind, setResultKind] = useState<ExtortionResultKind | null>(null);
  const [resultSummary, setResultSummary] = useState('');
  const [protection, setProtection] = useState<ExtortionProtection | undefined>(undefined);
  const completedRef = useRef(false);

  const handleChooseTarget = (target: ExtortionTarget) => {
    playUiClick();
    setSelected(target);
    setFear(target.fear);
    setResentment(0);
    setWealth(target.wealth);
    setAmount(clampExtortionDemand(sustainableMonthlyAmount(target.wealth)));
    setNextPressureLevel(0);
    setLogLines([]);
    setStage('negotiate');
  };

  const finishWith = (kind: ExtortionResultKind, summary: string) => {
    setResultKind(kind);
    setResultSummary(summary);
    setStage('result');
    if (kind === 'accepted') {
      playCashGain();
    } else {
      playError();
    }
  };

  const handlePressure = () => {
    if (!selected || stage !== 'negotiate') return;
    const step = getExtortionPressureStep(nextPressureLevel);
    playUiClick();
    const attempt = resolveExtortionAttempt({
      target: { fear, wealth, personality: selected.personality },
      amount,
      pressureLevel: step.level,
      currentResentment: resentment,
    });
    setFear(attempt.fearAfter);
    setResentment(attempt.resentmentAfter);
    setWealth(attempt.wealthAfter);
    setLastSuspicionMultiplier(attempt.suspicionMultiplier);

    if (attempt.outcome === 'police') {
      finishWith(
        'police',
        `A polícia apareceu durante a etapa de ${step.label.toLowerCase()} no comércio ${selected.businessName} e deteve você em flagrante.`
      );
      return;
    }
    if (attempt.outcome === 'accepted') {
      const signed = createExtortionProtection({
        target: selected,
        amount,
        fear: attempt.fearAfter,
        resentment: attempt.resentmentAfter,
        wealth: attempt.wealthAfter,
      });
      setProtection(signed);
      finishWith(
        'accepted',
        `${selected.ownerName} aceitou a proteção: pagou ${formatCurrency(amount)} agora e vai pagar ${formatCurrency(amount)} por rodada pelo comércio ${selected.businessName}.`
      );
      return;
    }
    if (step.level >= EXTORTION_PRESSURE_STEPS.length - 1) {
      finishWith(
        'refused',
        `${selected.ownerName} recusou até o fim, mesmo depois da agressão. Você saiu do comércio ${selected.businessName} sem receber nada.`
      );
      return;
    }
    setLogLines((lines) => [
      ...lines,
      `${step.label}: ${REFUSAL_LINES[selected.personality]}`,
    ]);
    setNextPressureLevel(step.level + 1);
  };

  const handleGiveUp = () => {
    if (!selected) {
      onClose();
      return;
    }
    playUiClick();
    if (nextPressureLevel === 0 && logLines.length === 0) {
      // Desistiu antes de abordar o dono: apenas abandona a operação.
      onClose();
      return;
    }
    finishWith(
      'gave_up',
      `Você desistiu da extorsão ao comércio ${selected.businessName} e foi embora sem receber nada.`
    );
  };

  const handleConfirmResult = () => {
    if (!selected || !resultKind || completedRef.current) return;
    completedRef.current = true;
    playUiClick();
    onComplete({
      success: resultKind === 'accepted',
      caughtByPolice: resultKind === 'police',
      payoutMultiplier: resultKind === 'accepted' ? 1 : 0,
      suspicionMultiplier: lastSuspicionMultiplier,
      baseReward: amount,
      crimeLabel: `Extorsão a ${selected.businessName}`,
      protection: resultKind === 'accepted' ? protection : undefined,
      summaryText: resultSummary,
    });
  };

  const demandClass = selected ? classifyExtortionDemand(amount, wealth) : 'sustentavel';
  const demandClassColor =
    demandClass === 'sustentavel'
      ? 'text-emerald-400'
      : demandClass === 'pesado'
      ? 'text-amber-300'
      : 'text-red-400';
  const nextStep = getExtortionPressureStep(nextPressureLevel);
  const previewAcceptance = selected
    ? extortionAcceptanceChance({
        fear: Math.min(100, fear + nextStep.fearGain),
        wealth,
        personality: selected.personality,
        amount,
        pressureLevel: nextStep.level,
      })
    : 0;
  const previewPolice = selected
    ? extortionPoliceChance({ personality: selected.personality, pressureLevel: nextStep.level })
    : 0;
  const payout = computeCrimePayout(amount, 1, tributeRate);

  // O X só existe antes de começar: clicar nele é só não iniciar a extorsão,
  // sem texto de fuga e sem nenhuma consequência.
  const canCloseWithoutStarting =
    stage === 'choose' || (stage === 'negotiate' && nextPressureLevel === 0 && logLines.length === 0);

  return createPortal(
    <div
      data-testid="extortion-modal"
      className="fixed inset-0 z-[92] bg-black/85 backdrop-blur-sm flex items-center justify-center p-3"
    >
      <div className="w-full max-w-sm mx-auto max-h-[88dvh] flex flex-col rounded-2xl border border-[#D4AF37]/40 bg-[#101015] shadow-2xl overflow-hidden">
        {/* Cabeçalho compacto e centralizado */}
        <div className="relative shrink-0 px-10 py-3 border-b border-white/10 bg-[#16161D] text-center">
          <h2 className="font-display text-base font-bold text-[#F4F1EA] leading-tight inline-flex items-center justify-center gap-2">
            <HandCoins className="w-4 h-4 text-[#D4AF37] shrink-0" />
            Extorsão
          </h2>
          {stage !== 'choose' && (
            <p className="text-[11px] text-[#A6A199] leading-tight mt-0.5 break-words">
              {stage === 'negotiate'
                ? 'Negociação com o dono do comércio'
                : 'Resultado da extorsão'}
            </p>
          )}
          {canCloseWithoutStarting && (
            <button
              type="button"
              aria-label="Fechar"
              data-testid="extortion-close-btn"
              onClick={onClose}
              className="absolute right-2.5 top-2.5 w-9 h-9 inline-flex items-center justify-center rounded-lg border border-white/10 bg-[#17171E] text-[#C5C0B8] hover:border-[#D4AF37]/60 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Corpo com rolagem interna */}
        <div className="overflow-y-auto overscroll-contain">
          {/* Etapa de escolha do comércio */}
          {stage === 'choose' && (
            <div className="p-3.5 space-y-3 text-center">
              <p className="text-xs text-[#C5C0B8] leading-snug break-words">
                Escolha o comércio que vai pagar proteção{orgName ? ` para ${orgName}` : ''}
              </p>
              <div className="space-y-2.5">
                {targets.map((target) => {
                  const personality = EXTORTION_PERSONALITIES[target.personality];
                  return (
                    <button
                      key={target.id}
                      type="button"
                      data-testid={`extortion-target-${target.id}`}
                      onClick={() => handleChooseTarget(target)}
                      className="btn-tactile w-full text-center rounded-xl border border-white/10 bg-[#17171E] hover:border-[#D4AF37]/65 p-3.5 cursor-pointer transition-colors space-y-2.5"
                    >
                      <p className="text-base font-bold text-[#F4F1EA] leading-tight break-words">
                        {target.businessName}
                      </p>
                      <p className="text-[11px] text-[#9C978E] leading-tight break-words">
                        {target.businessType}
                      </p>
                      <div className="flex items-center gap-3 text-left">
                        <AvatarPortrait
                          avatar={avatars[target.id]}
                          age={target.ownerAge}
                          gender={target.ownerGender}
                          size={56}
                          className="shrink-0 ring-1 ring-[#D4AF37]/35"
                        />
                        <div className="flex-1 min-w-0 space-y-1 text-center">
                          <p className="text-[11px] text-[#9C978E] leading-tight break-words">
                            Dono: {target.ownerName}, {target.ownerAge} anos
                          </p>
                          <p className="text-[11px] text-amber-300/90 leading-tight break-words">
                            Personalidade: {personality.label}
                          </p>
                        </div>
                      </div>
                      <div className="space-y-2.5 border-t border-white/8 pt-2.5 text-left">
                        <AttributeBar label="Medo" value={target.fear} barClassName="bg-red-500" />
                        <AttributeBar label="Riqueza" value={target.wealth} barClassName="bg-[#D4AF37]" />
                      </div>
                      <div className="space-y-0.5 border-t border-white/8 pt-2.5 text-[11px] text-[#A6A199] leading-snug">
                        <p>
                          Sustenta cerca de{' '}
                          <span className="font-mono-num font-bold text-emerald-400">
                            {formatCurrency(sustainableMonthlyAmount(target.wealth))}
                          </span>
                        </p>
                        <p>por rodada sem sufocar</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Etapa de negociação e pressão */}
          {stage === 'negotiate' && selected && (
            <div className="p-3.5 space-y-3 text-center">
              <div className="rounded-xl border border-white/10 bg-gradient-to-b from-[#1B1B24] to-[#0E0E13] p-3.5 space-y-2.5">
                <p className="text-lg font-bold text-[#F4F1EA] leading-tight break-words">
                  {selected.businessName}
                </p>
                <p className="text-[11px] text-[#9C978E] leading-tight break-words">
                  {selected.businessType}
                </p>
                <div className="flex items-center gap-3 text-left">
                  <AvatarPortrait
                    avatar={avatars[selected.id]}
                    age={selected.ownerAge}
                    gender={selected.ownerGender}
                    size={64}
                    className="shrink-0 ring-1 ring-[#D4AF37]/35"
                  />
                  <div className="flex-1 min-w-0 space-y-1 text-center">
                    <p className="text-[11px] text-[#9C978E] leading-tight break-words">
                      Dono: {selected.ownerName}, {selected.ownerAge} anos
                    </p>
                    <p className="text-[11px] font-semibold text-amber-300/90 leading-tight break-words">
                      {EXTORTION_PERSONALITIES[selected.personality].label}
                    </p>
                    <p className="text-[11px] text-[#A6A199] leading-snug break-words">
                      {EXTORTION_PERSONALITIES[selected.personality].description}
                    </p>
                  </div>
                </div>
                <div className="space-y-2.5 border-t border-white/8 pt-2.5 text-left">
                  <AttributeBar label="Medo" value={fear} barClassName="bg-red-500" />
                  <AttributeBar label="Riqueza" value={wealth} barClassName="bg-[#D4AF37]" />
                </div>
              </div>

              {/* Valor exigido */}
              <div className="rounded-xl border border-white/10 bg-[#17171E] p-3.5 space-y-2.5">
                <p className="inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-[#F4F1EA]">
                  <Banknote className="w-3.5 h-3.5 text-[#D4AF37]" />
                  Valor exigido por rodada
                </p>
                <p className="font-mono-num text-xl font-bold text-[#D4AF37] leading-tight">
                  {formatCurrency(amount)}
                </p>
                <input
                  type="range"
                  data-testid="extortion-amount-slider"
                  min={EXTORTION_MIN_DEMAND}
                  max={EXTORTION_MAX_DEMAND}
                  step={EXTORTION_DEMAND_STEP}
                  value={amount}
                  disabled={nextPressureLevel > 0}
                  onChange={(event) => setAmount(clampExtortionDemand(Number(event.target.value)))}
                  className="w-full accent-[#D4AF37] disabled:opacity-40"
                />
                <div className="grid grid-cols-5 gap-1.5">
                  {AMOUNT_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      disabled={nextPressureLevel > 0}
                      onClick={() => {
                        playUiClick();
                        setAmount(preset);
                      }}
                      className={`h-10 rounded-lg border px-0.5 text-[10px] font-mono-num font-bold cursor-pointer transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                        amount === preset
                          ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#D4AF37]'
                          : 'border-white/10 bg-[#121216] text-[#C5C0B8] hover:border-[#D4AF37]/60'
                      }`}
                    >
                      {formatCurrency(preset)}
                    </button>
                  ))}
                </div>
                <div className="space-y-1 border-t border-white/8 pt-2.5 text-[11px] leading-snug">
                  <p className={demandClassColor}>{EXTORTION_DEMAND_CLASS_LABELS[demandClass]}</p>
                  <p className="text-[#A6A199]">
                    O comércio sustenta cerca de {formatCurrency(sustainableMonthlyAmount(wealth))} por
                    rodada
                  </p>
                  <p className="text-[#A6A199]">Se aceitar, o dono paga {formatCurrency(amount)} agora</p>
                  {tributeRate > 0 && (
                    <p className="text-[#A6A199]">
                      {formatCurrency(payout.netProfit)} líquidos depois do tributo da Família
                    </p>
                  )}
                  <p className="text-[#A6A199]">
                    E continua pagando {formatCurrency(amount)} a cada rodada
                  </p>
                </div>
              </div>

              {/* Registro da conversa */}
              {logLines.length > 0 && (
                <div className="rounded-xl border border-red-500/25 bg-red-500/[0.06] p-3 space-y-1.5">
                  {logLines.map((line, index) => (
                    <p key={index} className="text-[11px] text-[#E8D9D9] leading-snug break-words">
                      {line}
                    </p>
                  ))}
                </div>
              )}

              {/* Escada de pressão */}
              <div className="space-y-2.5">
                <div className="flex items-stretch gap-1.5">
                  {EXTORTION_PRESSURE_STEPS.map((step) => (
                    <div
                      key={step.level}
                      className={`flex-1 rounded-lg border px-1 py-1.5 text-center text-[10px] leading-tight break-words ${
                        step.level < nextPressureLevel
                          ? 'border-red-500/40 bg-red-500/10 text-red-300'
                          : step.level === nextPressureLevel
                          ? 'border-[#D4AF37] bg-[#D4AF37]/12 text-[#D4AF37] font-bold'
                          : 'border-white/10 bg-[#121216] text-[#9C978E]'
                      }`}
                    >
                      {step.label}
                    </div>
                  ))}
                </div>
                <div className="space-y-1 text-[11px] text-[#A6A199] leading-snug">
                  <p>
                    Próxima etapa:{' '}
                    <span className="text-[#F4F1EA] font-semibold">{nextStep.label}</span>
                  </p>
                  <p className="break-words">{nextStep.description}</p>
                  <p>Aceitação {chanceLabel(previewAcceptance)}</p>
                  <p>{policeRiskLabel(previewPolice)}</p>
                </div>
                <button
                  type="button"
                  data-testid="extortion-pressure-btn"
                  onClick={handlePressure}
                  className="btn-tactile w-full min-h-[44px] rounded-xl border border-[#D4AF37]/60 bg-[#D4AF37]/15 hover:bg-[#D4AF37]/25 text-sm font-bold text-[#D4AF37] inline-flex items-center justify-center gap-2 cursor-pointer transition-colors px-3 py-2"
                >
                  {nextStep.level === 0 ? (
                    <MessageCircle className="w-4 h-4 shrink-0" />
                  ) : nextStep.level === 1 ? (
                    <ShieldAlert className="w-4 h-4 shrink-0" />
                  ) : nextStep.level === 2 ? (
                    <Hammer className="w-4 h-4 shrink-0" />
                  ) : (
                    <Flame className="w-4 h-4 shrink-0" />
                  )}
                  <span className="break-words">
                    {nextStep.level === 0
                      ? `Fazer a proposta de ${formatCurrency(amount)} por rodada`
                      : nextStep.label}
                  </span>
                </button>
                <button
                  type="button"
                  data-testid="extortion-give-up-btn"
                  onClick={handleGiveUp}
                  className="btn-tactile w-full min-h-[44px] rounded-xl border border-white/10 bg-[#17171E] hover:border-white/30 text-sm font-semibold text-[#C5C0B8] inline-flex items-center justify-center gap-2 cursor-pointer transition-colors px-3 py-2"
                >
                  <LogOut className="w-4 h-4 shrink-0" />
                  Desistir e ir embora
                </button>
              </div>
            </div>
          )}

          {/* Resultado: proteção firmada ou falha */}
          {stage === 'result' && selected && resultKind && (
            <div className="p-3.5 space-y-3 text-center">
              <div
                className={`rounded-xl border p-3.5 space-y-2.5 ${
                  resultKind === 'accepted'
                    ? 'border-emerald-500/35 bg-emerald-500/[0.07]'
                    : resultKind === 'police'
                    ? 'border-red-500/40 bg-red-500/[0.08]'
                    : 'border-white/12 bg-[#17171E]'
                }`}
              >
                <div className="flex justify-center">
                  {resultKind === 'accepted' ? (
                    <CheckCircle2 className="w-7 h-7 text-emerald-400 shrink-0" />
                  ) : resultKind === 'police' ? (
                    <Siren className="w-7 h-7 text-red-400 shrink-0" />
                  ) : (
                    <XCircle className="w-7 h-7 text-[#9C978E] shrink-0" />
                  )}
                </div>
                <p className="font-display text-base font-bold text-[#F4F1EA] break-words">
                  {resultKind === 'accepted'
                    ? 'Proteção firmada'
                    : resultKind === 'police'
                    ? 'Preso em flagrante'
                    : resultKind === 'refused'
                    ? 'Recusa até o fim'
                    : 'Extorsão abandonada'}
                </p>
                <div className="space-y-1">
                  <p className="text-base font-bold text-[#F4F1EA] leading-tight break-words">
                    {selected.businessName}
                  </p>
                  <p className="text-[11px] text-[#9C978E] leading-tight break-words">
                    {selected.businessType}
                  </p>
                  <p className="text-[11px] text-[#9C978E] leading-tight break-words">
                    Dono: {selected.ownerName}, {selected.ownerAge} anos
                  </p>
                </div>
                <p className="text-xs text-[#C5C0B8] leading-snug break-words border-t border-white/8 pt-2.5">
                  {resultSummary}
                </p>
                <div className="space-y-2.5 border-t border-white/8 pt-2.5 text-left">
                  <AttributeBar label="Medo" value={fear} barClassName="bg-red-500" />
                  <AttributeBar label="Riqueza" value={wealth} barClassName="bg-[#D4AF37]" />
                </div>
                {resultKind === 'accepted' && (
                  <div className="space-y-1 border-t border-white/8 pt-2.5 text-[11px] text-[#A6A199] leading-snug">
                    <p className="inline-flex items-center justify-center gap-1.5">
                      <Store className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                      Pagamento inicial: {formatCurrency(payout.netProfit)} líquidos
                    </p>
                    {payout.tribute > 0 && (
                      <p>Tributo da Família de {formatCurrency(payout.tribute)}</p>
                    )}
                    <p>
                      A cada rodada, {selected.businessName} paga {formatCurrency(amount)} de proteção
                    </p>
                    <p>Valor abusivo gera rancor no dono</p>
                    <p>Pode quebrar o comércio ou terminar em denúncia</p>
                  </div>
                )}
                {resultKind === 'police' && (
                  <div className="space-y-1 border-t border-white/8 pt-2.5 text-[11px] text-red-300 leading-snug">
                    <p className="inline-flex items-center justify-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      Um processo criminal será aberto
                    </p>
                    <p>Você aguardará julgamento</p>
                  </div>
                )}
              </div>
              <button
                type="button"
                data-testid="extortion-confirm-btn"
                onClick={handleConfirmResult}
                className="btn-tactile w-full min-h-[44px] rounded-xl border border-[#D4AF37]/60 bg-[#D4AF37]/15 hover:bg-[#D4AF37]/25 text-sm font-bold text-[#D4AF37] cursor-pointer transition-colors px-3 py-2"
              >
                Confirmar
              </button>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};
