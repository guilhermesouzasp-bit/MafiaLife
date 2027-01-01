import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Banknote,
  ChevronLeft,
  Flame,
  Hammer,
  HandCoins,
  LogOut,
  MessageCircle,
  Minus,
  Plus,
  ShieldAlert,
  Store,
  X,
} from 'lucide-react';
import { generateNpcAvatar } from '../../game/constants';
import { formatCurrency } from '../../game/engine';
import {
  EXTORTION_DEMAND_CLASS_LABELS,
  EXTORTION_MAX_DEMAND,
  EXTORTION_MIN_DEMAND,
  EXTORTION_DEMAND_STEP,
  EXTORTION_PRESSURE_STEPS,
  ExtortionTarget,
  classifyExtortionDemand,
  clampExtortionDemand,
  createExtortionProtection,
  createExtortionSeededRng,
  extortionAcceptanceChance,
  extortionOpeningLine,
  extortionOwnerNoun,
  extortionOwnerOpeningReply,
  extortionOwnerRefusalReply,
  extortionPersonalityDescription,
  extortionPersonalityLabel,
  extortionPlayerChoiceLine,
  extortionPressureStepForGender,
  extortionPoliceChance,
  extortionTension,
  extortionTensionLabel,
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
  baseReward: number;
  crimeLabel: string;
  protection?: ExtortionProtection;
  summaryText: string;
  targetId: string;
  pressureLevels: number[];
  gaveUp: boolean;
}

export type ExtortionManageOperation = 'increase' | 'decrease' | 'end' | 'threaten' | 'assault';

interface ExtortionMinigameModalProps {
  /** Já operou nesta rodada: gerenciar continua liberado. */
  newExtortionBlocked?: boolean;
  newExtortionBlockedReason?: string;
  targetSeed?: string;
  orgName?: string;
  tributeRate?: number;
  protections?: ExtortionProtection[];
  onManageProtection?: (protectionId: string, operation: ExtortionManageOperation) => void;
  onComplete: (outcome: ExtortionOutcome) => void;
  onClose: () => void;
}

type ExtortionStage = 'choose' | 'amount' | 'manage' | 'negotiate' | 'result';
type ExtortionResultKind = 'accepted' | 'refused' | 'police' | 'gave_up';

const AMOUNT_PRESETS = [1000, 2500, 5000, 7500, 10000];
const MAX_APPROACHES = 4;
const FEMALE_OWNER_FIRST_NAMES = new Set([
  'Maria', 'Ana', 'Francisca', 'Josefa', 'Lurdes', 'Aparecida', 'Rosa', 'Cleusa',
  'Marlene', 'Sônia', 'Vera', 'Nair', 'Odete', 'Zilda', 'Ivone',
]);

function protectionGender(protection: ExtortionProtection): 'M' | 'F' {
  if (protection.ownerGender) return protection.ownerGender;
  return FEMALE_OWNER_FIRST_NAMES.has(protection.ownerName.split(' ')[0]) ? 'F' : 'M';
}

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
  label, value, barClassName,
}) => (
  <div className="space-y-1">
    <div className="flex items-center justify-between text-[11px]">
      <span className="text-[#9C978E]">{label}</span>
      <span className="font-mono-num font-bold text-[#F4F1EA]">{Math.round(value)} de 100</span>
    </div>
    <div className="h-2 rounded-full bg-black/60 border border-white/10 overflow-hidden">
      <div className={`h-full transition-all duration-300 ${barClassName}`}
        style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  </div>
);

const InfoBlock: React.FC<{
  label: string; value: React.ReactNode; valueClassName?: string; testId?: string; inline?: boolean;
}> = ({ label, value, valueClassName = 'text-[#F4F1EA]', testId, inline = false }) => inline ? (
  <div data-testid={testId} className="rounded-lg bg-black/35 border border-white/10 px-2 py-2 flex items-center justify-between gap-1.5 whitespace-nowrap overflow-hidden min-w-0">
    <p className="text-[10px] text-[#9C978E] leading-tight whitespace-nowrap min-w-0">{label}</p>
    <p className={`text-xs font-semibold leading-tight whitespace-nowrap shrink-0 ${valueClassName}`}>{value}</p>
  </div>
) : (
  <div data-testid={testId} className="rounded-lg bg-black/35 border border-white/10 px-3 py-2 space-y-0.5">
    <p className="text-[11px] text-[#9C978E] leading-tight">{label}</p>
    <p className={`text-sm font-semibold leading-snug break-words ${valueClassName}`}>{value}</p>
  </div>
);

const TensionBar: React.FC<{ protection: ExtortionProtection }> = ({ protection }) => {
  const tension = extortionTension(protection);
  const barClassName = tension >= 80 ? 'bg-red-500' : tension >= 60 ? 'bg-orange-400' : tension >= 35 ? 'bg-amber-300' : 'bg-emerald-400';
  return (
    <div data-testid="extortion-tension-bar" className="rounded-lg bg-black/35 border border-white/10 px-2.5 py-2 space-y-1">
      <div className="flex items-center justify-between gap-2 whitespace-nowrap text-[11px]">
        <span className="text-[#9C978E]">Tensão do acordo</span>
        <span className="font-mono-num font-bold text-[#F4F1EA]">{extortionTensionLabel(tension)} · {tension} de 100</span>
      </div>
      <div className="h-2 rounded-full bg-black/60 border border-white/10 overflow-hidden">
        <div className={`h-full transition-all duration-300 ${barClassName}`} style={{ width: `${tension}%` }} />
      </div>
    </div>
  );
};

const ExtortionOwnerSummary: React.FC<{
  target: ExtortionTarget; avatar: AvatarConfig; fear: number; wealth: number;
}> = ({ target, avatar, fear, wealth }) => (
  <div className="w-full space-y-2 text-left" data-testid="extortion-owner-summary">
    <div className="flex items-center gap-2.5">
      <AvatarPortrait avatar={avatar} age={target.ownerAge} gender={target.ownerGender}
        size={48} className="shrink-0 ring-1 ring-[#D4AF37]/35" />
      <div className="min-w-0 flex-1 space-y-0.5">
        <p className="font-display text-[clamp(0.9rem,4.4vw,1.125rem)] font-bold text-[#F4F1EA] leading-tight whitespace-nowrap">
          {target.businessName}
        </p>
        <p className="text-[11px] text-[#9C978E] leading-tight break-words">
          {target.businessType} · {target.ownerName}
        </p>
        <p className="text-[11px] font-semibold text-amber-300/90 leading-tight break-words">
          {extortionPersonalityLabel(target.personality, target.ownerGender)}
        </p>
      </div>
    </div>
    <div className="grid grid-cols-2 gap-2">
      <AttributeBar label="Medo" value={fear} barClassName="bg-red-500" />
      <AttributeBar label="Riqueza" value={wealth} barClassName="bg-[#D4AF37]" />
    </div>
  </div>
);

export const ExtortionMinigameModal: React.FC<ExtortionMinigameModalProps> = ({
  newExtortionBlocked = false, newExtortionBlockedReason, targetSeed, orgName, tributeRate = 0, protections = [], onManageProtection, onComplete, onClose,
}) => {
  const activePayers = protections.filter((p) => !p.broken);
  const endedPayers = protections.filter((p) => p.broken);
  const targets = useMemo(
    () => generateExtortionTargets(10, targetSeed ? createExtortionSeededRng(targetSeed) : undefined)
      .filter((t) => !activePayers.some((p) => p.businessName === t.businessName))
      .slice(0, 6),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );
  const avatars = useMemo(() => {
    const map: Record<string, AvatarConfig> = {};
    for (const target of targets) map[target.id] = generateNpcAvatar(target.ownerGender);
    return map;
  }, [targets]);
  const payerAvatars = useMemo(() => {
    const map: Record<string, AvatarConfig> = {};
    for (const protection of protections) {
      map[protection.id] = protection.ownerAvatar ?? generateNpcAvatar(protectionGender(protection));
    }
    return map;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [protections.map((p) => p.id).join(',')]);

  const [stage, setStage] = useState<ExtortionStage>('choose');
  const [selected, setSelected] = useState<ExtortionTarget | null>(null);
  const [manageId, setManageId] = useState<string | null>(null);
  const [manageFeedback, setManageFeedback] = useState('');
  const [pendingManageOperation, setPendingManageOperation] = useState<
    'increase' | 'decrease' | null
  >(null);
  const [amount, setAmount] = useState(2500);
  const [fear, setFear] = useState(0);
  const [resentment, setResentment] = useState(0);
  const [wealth, setWealth] = useState(0);
  const [approaches, setApproaches] = useState(0);
  // Opções da negociação são de uso único: clicou, desativa na hora.
  const [usedPressureLevels, setUsedPressureLevels] = useState<number[]>([]);
  const [lastSuspicionMultiplier, setLastSuspicionMultiplier] = useState(
    EXTORTION_PRESSURE_STEPS[0].suspicionMultiplier
  );
  const [playerLine, setPlayerLine] = useState('');
  const [ownerLine, setOwnerLine] = useState('');
  const [resultKind, setResultKind] = useState<ExtortionResultKind | null>(null);
  const [resultSummary, setResultSummary] = useState('');
  const [protection, setProtection] = useState<ExtortionProtection | undefined>(undefined);
  const completedRef = useRef(false);

  const [typedCount, setTypedCount] = useState(0);
  const typingTimerRef = useRef<number | null>(null);
  const isTyping = stage === 'negotiate' && typedCount < ownerLine.length;
  useEffect(() => {
    if (stage !== 'negotiate') return;
    setTypedCount(0);
    if (typingTimerRef.current) window.clearInterval(typingTimerRef.current);
    let idx = 0;
    const total = ownerLine.length;
    typingTimerRef.current = window.setInterval(() => {
      idx += 1;
      setTypedCount(idx);
      if (idx >= total && typingTimerRef.current) {
        window.clearInterval(typingTimerRef.current);
        typingTimerRef.current = null;
      }
    }, 24);
    return () => {
      if (typingTimerRef.current) {
        window.clearInterval(typingTimerRef.current);
        typingTimerRef.current = null;
      }
    };
  }, [ownerLine, stage]);

  const completeTypingNow = () => {
    if (typingTimerRef.current) {
      window.clearInterval(typingTimerRef.current);
      typingTimerRef.current = null;
    }
    setTypedCount(ownerLine.length);
  };

  const managedProtection = manageId
    ? protections.find((entry) => entry.id === manageId) ?? null
    : null;

  const handleChooseTarget = (target: ExtortionTarget) => {
    playUiClick();
    const openingAmount = clampExtortionDemand(sustainableMonthlyAmount(target.wealth));
    setSelected(target);
    setFear(target.fear);
    setResentment(0);
    setWealth(target.wealth);
    setAmount(openingAmount);
    setApproaches(0);
    setUsedPressureLevels([]);
    setPlayerLine('');
    setOwnerLine('');
    setStage('amount');
  };

  const handleConfirmAmount = () => {
    if (!selected) return;
    playUiClick();
    setPlayerLine(extortionOpeningLine(selected.businessName, formatCurrency(amount)));
    setOwnerLine(extortionOwnerOpeningReply(selected.personality, selected.ownerGender));
    setStage('negotiate');
  };

  const finishWith = (kind: ExtortionResultKind, summary: string) => {
    setResultKind(kind);
    setResultSummary(summary);
    setStage('result');
    if (kind === 'accepted') playCashGain();
    else playError();
  };

  const handlePressure = (pressureLevel: number) => {
    if (!selected || stage !== 'negotiate' || isTyping) return;
    if (usedPressureLevels.includes(pressureLevel)) return;
    setUsedPressureLevels((levels) => [...levels, pressureLevel]);
    const step = getExtortionPressureStep(pressureLevel);
    playUiClick();
    setPlayerLine(extortionPlayerChoiceLine(step.level, selected.ownerGender, formatCurrency(amount)));
    const attempt = resolveExtortionAttempt({
      target: { fear, wealth, personality: selected.personality },
      amount,
      pressureLevel: step.level,
      currentResentment: resentment,
    });
    const nextApproaches = approaches + 1;
    setApproaches(nextApproaches);
    setFear(attempt.fearAfter);
    setResentment(attempt.resentmentAfter);
    setWealth(attempt.wealthAfter);
    setLastSuspicionMultiplier(attempt.suspicionMultiplier);

    if (attempt.outcome === 'police') {
      finishWith('police',
        `A polícia apareceu durante a etapa de ${step.label.toLowerCase()} no comércio ${selected.businessName} e interrompeu a extorsão.`);
      return;
    }
    if (attempt.outcome === 'accepted') {
      const signed = createExtortionProtection({
        target: selected, amount,
        fear: attempt.fearAfter, resentment: attempt.resentmentAfter, wealth: attempt.wealthAfter,
        ownerAvatar: avatars[selected.id],
      });
      setProtection(signed);
      finishWith('accepted', `${selected.ownerName} aceitou a proteção do comércio ${selected.businessName}.`);
      return;
    }
    if (step.level >= EXTORTION_PRESSURE_STEPS.length - 1 || nextApproaches >= MAX_APPROACHES) {
      finishWith('refused',
        `${selected.ownerName} recusou até o fim. Você saiu do comércio ${selected.businessName} sem receber nada.`);
      return;
    }
    setOwnerLine(extortionOwnerRefusalReply(selected.personality, step.level));
  };

  const handleGiveUp = () => {
    if (!selected) { onClose(); return; }
    playUiClick();
    if (approaches === 0) { onClose(); return; }
    finishWith('gave_up',
      `Você desistiu da extorsão ao comércio ${selected.businessName} e foi embora sem receber nada.`);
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
      targetId: selected.id,
      pressureLevels: usedPressureLevels,
      gaveUp: resultKind === 'gave_up',
    });
  };

  const handleManage = (operation: ExtortionManageOperation) => {
    if (!managedProtection || !onManageProtection) return;
    playUiClick();
    setPendingManageOperation(null);
    onManageProtection(managedProtection.id, operation);
    if (operation === 'threaten' || operation === 'assault') {
      setManageFeedback(operation === 'assault'
        ? `Agressão aplicada em ${managedProtection.businessName}. A tensão do acordo aumentou.`
        : `Ameaça feita em ${managedProtection.businessName}. A tensão do acordo aumentou.`);
    } else if (operation === 'end') {
      setManageFeedback(`Cobrança encerrada: ${managedProtection.businessName} não paga mais proteção.`);
    } else if (operation === 'increase') {
      setManageFeedback(`Cobrança aumentada para ${formatCurrency(
        clampExtortionDemand(managedProtection.monthlyAmount + EXTORTION_DEMAND_STEP))} por rodada.`);
    } else {
      setManageFeedback(`Cobrança diminuída para ${formatCurrency(
        clampExtortionDemand(managedProtection.monthlyAmount - EXTORTION_DEMAND_STEP))} por rodada.`);
    }
  };

  const demandClass = selected ? classifyExtortionDemand(amount, wealth) : 'sustentavel';
  const demandClassColor = demandClass === 'sustentavel'
    ? 'text-emerald-400' : demandClass === 'pesado' ? 'text-amber-300' : 'text-red-400';
  const payout = computeCrimePayout(amount, 1, tributeRate);
  const canCloseWithoutStarting = stage === 'choose' || stage === 'amount' || (stage === 'negotiate' && approaches === 0);

  return createPortal(
    <div data-testid="extortion-modal"
      className="fixed inset-0 z-[92] bg-black/85 backdrop-blur-sm flex items-center justify-center p-3">
      <div className="w-full max-w-[460px] mx-auto max-h-[92dvh] flex flex-col rounded-2xl border border-[#D4AF37]/40 bg-[#101015] shadow-2xl overflow-hidden">
        {stage !== 'negotiate' && (
          <div className="relative shrink-0 px-10 py-3 border-b border-white/10 bg-[#16161D] text-center">
            <h2 className="font-display text-base font-bold text-[#F4F1EA] leading-tight inline-flex items-center justify-center gap-2">
              <HandCoins className="w-4 h-4 text-[#D4AF37] shrink-0" />
              Extorsão
            </h2>
          {stage === 'manage' && (
              <p className="text-[11px] text-[#A6A199] leading-tight mt-0.5">Gerenciar proteção recorrente</p>
            )}
            {stage === 'amount' && (
              <p className="text-[11px] text-[#A6A199] leading-tight mt-0.5">Escolher o valor da proteção</p>
            )}
            {(stage === 'manage' || stage === 'amount') && (
              <button type="button" aria-label="Voltar" data-testid="extortion-manage-back-btn"
                onClick={() => { playUiClick(); setManageId(null); setManageFeedback(''); setPendingManageOperation(null); setStage('choose'); }}
                className="absolute left-2.5 top-2.5 w-9 h-9 inline-flex items-center justify-center rounded-lg border border-white/10 bg-[#17171E] text-[#C5C0B8] hover:border-[#D4AF37]/60 cursor-pointer">
                <ChevronLeft className="w-4 h-4" />
              </button>
            )}
            {canCloseWithoutStarting && (
              <button type="button" aria-label="Fechar" data-testid="extortion-close-btn" onClick={onClose}
                className="absolute right-2.5 top-2.5 w-9 h-9 inline-flex items-center justify-center rounded-lg border border-white/10 bg-[#17171E] text-[#C5C0B8] hover:border-[#D4AF37]/60 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        )}

        <div className="overflow-y-auto overscroll-contain">
          {stage === 'choose' && (
            <div className="p-3.5 space-y-3">
              {activePayers.length > 0 && (
                <div className="space-y-2.5" data-testid="extortion-payers">
                  <p className="text-xs font-semibold text-emerald-300 leading-snug">
                    Comércios que pagam proteção
                  </p>
                  {activePayers.map((payer) => (
                    <div key={payer.id} data-testid={`extortion-payer-${payer.id}`}
                      className={`rounded-xl border overflow-hidden ${(payer.overdueRounds ?? 0) > 0 ? 'border-red-500/55 bg-red-500/[0.10]' : 'border-emerald-500/45 bg-emerald-500/[0.09]'}`}>
                      <div className="p-3 space-y-2">
                        <div className="flex items-center gap-2.5">
                          <AvatarPortrait avatar={payerAvatars[payer.id]} age={payer.ownerAge ?? 45}
                            gender={protectionGender(payer)} size={48}
                            className="shrink-0 ring-1 ring-emerald-400/40" />
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <p className="font-display text-[clamp(0.9rem,4.4vw,1.125rem)] font-bold text-[#F4F1EA] leading-tight whitespace-nowrap">
                              {payer.businessName}
                            </p>
                            <p className="text-[11px] text-[#9C978E] leading-tight">
                              {payer.businessType} · {payer.ownerName}
                            </p>
                            {(payer.overdueRounds ?? 0) > 0 && (
                              <p className="text-[11px] font-bold text-red-300 leading-tight whitespace-nowrap">
                                Pagamento em atraso · {payer.overdueRounds} {payer.overdueRounds === 1 ? 'rodada' : 'rodadas'} em atraso
                              </p>
                            )}
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <InfoBlock inline label="Pagamento" value={formatCurrency(payer.monthlyAmount)}
                            valueClassName="text-emerald-400 font-mono-num" />
                          <InfoBlock inline label="Rodadas pagas" value={String(payer.monthsPaid ?? 0)}
                            valueClassName="font-mono-num" />
                        </div>
                        <TensionBar protection={payer} />
                      </div>
                      <button type="button" data-testid={`extortion-manage-btn-${payer.id}`}
                        onClick={() => { playUiClick(); setManageId(payer.id); setManageFeedback(''); setPendingManageOperation(null); setStage('manage'); }}
                        className="btn-tactile w-full min-h-[44px] bg-emerald-600/25 hover:bg-emerald-600/35 border-t border-emerald-500/45 text-sm font-bold text-emerald-300 cursor-pointer transition-colors px-3 py-2.5">
                        Gerenciar
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {endedPayers.length > 0 && (
                <div className="space-y-2">
                  {endedPayers.map((payer) => (
                    <div key={payer.id}
                      className="rounded-xl border border-red-500/35 bg-red-500/[0.06] px-3.5 py-2.5 space-y-0.5">
                      <p className="text-sm font-bold text-[#F4F1EA] leading-tight">{payer.businessName}</p>
                      <p className="text-[11px] text-red-300 leading-tight">
                        Proteção encerrada · {payer.businessType}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              <p className="text-xs text-[#C5C0B8] leading-snug break-words text-center">
                {newExtortionBlocked
                  ? newExtortionBlockedReason ?? 'Você já operou nesta rodada. Gerencie as proteções ativas.'
                  : `Escolha o comércio que vai pagar proteção${orgName ? ` para ${orgName}` : ''}`}
              </p>
              <div className="space-y-2.5">
                {targets.map((target) => (
                  <button key={target.id} type="button" data-testid={`extortion-target-${target.id}`}
                    disabled={newExtortionBlocked}
                    onClick={() => handleChooseTarget(target)}
                    className="btn-tactile w-full text-left rounded-xl border border-white/10 bg-[#17171E] hover:border-[#D4AF37]/65 p-3 cursor-pointer transition-colors space-y-2 disabled:opacity-40 disabled:cursor-not-allowed">
                    <ExtortionOwnerSummary target={target} avatar={avatars[target.id]}
                      fear={target.fear} wealth={target.wealth} />
                    <p className="border-t border-white/8 pt-2 text-[11px] text-[#A6A199] leading-snug">
                      Sustenta cerca de{' '}
                      <span className="font-mono-num font-bold text-emerald-400">
                        {formatCurrency(sustainableMonthlyAmount(target.wealth))}
                      </span>{' '}por rodada sem sufocar
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}

            {stage === 'amount' && selected && (
            <div className="p-3 space-y-2.5" data-testid="extortion-amount-stage">
              <div className="rounded-xl border border-white/10 bg-[#17171E] p-3">
                <ExtortionOwnerSummary target={selected} avatar={avatars[selected.id]} fear={fear} wealth={wealth} />
              </div>
              <div className="rounded-xl bg-black/35 border border-white/10 px-3 py-2.5 space-y-2">
                <div className="flex items-center justify-between gap-2 whitespace-nowrap">
                  <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F4F1EA]">
                    <Banknote className="w-3.5 h-3.5 text-[#D4AF37]" />
                    Valor por rodada
                  </p>
                  <p className="font-mono-num text-lg font-bold text-emerald-400 leading-tight">
                    {formatCurrency(amount)}
                  </p>
                </div>
                <input type="range" data-testid="extortion-amount-slider"
                  min={EXTORTION_MIN_DEMAND} max={EXTORTION_MAX_DEMAND} step={EXTORTION_DEMAND_STEP}
                  value={amount}
                  onChange={(event) => setAmount(clampExtortionDemand(Number(event.target.value)))}
                  className="w-full accent-[#D4AF37]" />
                <div className="grid grid-cols-5 gap-1.5">
                  {AMOUNT_PRESETS.map((preset) => (
                    <button key={preset} type="button"
                      onClick={() => { playUiClick(); setAmount(preset); }}
                      className={`h-9 rounded-lg border px-0.5 text-[10px] font-mono-num font-bold cursor-pointer transition-colors ${
                        amount === preset
                          ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#D4AF37]'
                          : 'border-white/10 bg-[#121216] text-[#C5C0B8] hover:border-[#D4AF37]/60'}`}>
                      {formatCurrency(preset)}
                    </button>
                  ))}
                </div>
                <p className={`text-[11px] leading-snug ${demandClassColor}`}>
                  {EXTORTION_DEMAND_CLASS_LABELS[demandClass]} · sustenta cerca de{' '}
                  {formatCurrency(sustainableMonthlyAmount(wealth))} por rodada
                </p>
              </div>
              <button type="button" data-testid="extortion-confirm-amount-btn" onClick={handleConfirmAmount}
                className="btn-tactile w-full min-h-[44px] rounded-xl border border-[#D4AF37]/60 bg-[#D4AF37]/15 hover:bg-[#D4AF37]/25 text-sm font-bold text-[#D4AF37] cursor-pointer transition-colors px-3 py-2 whitespace-nowrap">
                Conversar sobre proteção
              </button>
            </div>
          )}

          {stage === 'manage' && (
            <div className="p-3 space-y-2.5" data-testid="extortion-manage-panel">
              {managedProtection && !managedProtection.broken ? (
                <>
                  <div className={`rounded-xl border p-3 space-y-2 ${(managedProtection.overdueRounds ?? 0) > 0 ? 'border-red-500/55 bg-red-500/[0.10]' : 'border-emerald-500/45 bg-emerald-500/[0.09]'}`}>
                    <div className="flex items-center gap-3">
                      <AvatarPortrait avatar={payerAvatars[managedProtection.id]}
                        age={managedProtection.ownerAge ?? 45}
                        gender={protectionGender(managedProtection)} size={52}
                        className="shrink-0 ring-1 ring-emerald-400/40" />
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <p className="font-display text-[clamp(0.9rem,4.4vw,1.125rem)] font-bold text-[#F4F1EA] leading-tight whitespace-nowrap">
                          {managedProtection.businessName}
                        </p>
                        <p className="text-xs text-[#9C978E] leading-tight">
                          {managedProtection.businessType} · {managedProtection.ownerName}
                        </p>
                        <p className="text-xs font-semibold text-amber-300/90 leading-tight">
                          {extortionPersonalityLabel(managedProtection.personality, protectionGender(managedProtection))}
                        </p>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <InfoBlock inline label="Pagamento" value={formatCurrency(managedProtection.monthlyAmount)}
                        valueClassName="text-emerald-400 font-mono-num" testId="extortion-manage-amount" />
                      <InfoBlock inline label="Rodadas pagas" value={String(managedProtection.monthsPaid ?? 0)}
                        valueClassName="font-mono-num" />
                      <InfoBlock inline label="Medo" value={`${Math.round(managedProtection.fear)} de 100`}
                        valueClassName="font-mono-num" />
                      <InfoBlock inline label="Riqueza" value={`${Math.round(managedProtection.wealth)} de 100`}
                        valueClassName="font-mono-num" />
                    </div>
                    <TensionBar protection={managedProtection} />
                    {(managedProtection.overdueRounds ?? 0) > 0 && (
                      <p className="rounded-lg bg-red-500/15 border border-red-500/45 px-2.5 py-2 text-[11px] font-bold text-red-200 leading-snug">
                        Pagamento em atraso · {managedProtection.overdueRounds}{' '}
                        {managedProtection.overdueRounds === 1 ? 'rodada' : 'rodadas'} em atraso. Ameace,
                        agrida, diminua a cobrança ou encerre o acordo.
                      </p>
                    )}
                    <p className="text-[11px] text-[#A6A199] leading-snug">
                      Aumentar a cobrança rende mais por rodada, aumenta a tensão e gera rancor em{' '}
                      {extortionOwnerNoun(protectionGender(managedProtection))}. Diminuir alivia o
                      comércio, reduz a tensão e o rancor. Tensão alta pode fazer o acordo quebrar.
                    </p>
                  </div>
                  {manageFeedback && (
                    <p className="rounded-lg bg-black/35 border border-emerald-500/35 px-3 py-2 text-xs text-emerald-300 leading-snug">
                      {manageFeedback}
                    </p>
                  )}
                  {pendingManageOperation && (
                    <p className="rounded-lg bg-black/35 border border-[#D4AF37]/35 px-3 py-2 text-xs text-[#F4F1EA] leading-snug whitespace-nowrap overflow-hidden" data-testid="extortion-manage-confirm-adjustment">
                      {pendingManageOperation === 'increase' ? 'Aumentar a cobrança para ' : 'Diminuir a cobrança para '}
                      <strong className="font-mono-num text-emerald-400">
                        {formatCurrency(clampExtortionDemand(managedProtection.monthlyAmount + (pendingManageOperation === 'increase' ? EXTORTION_DEMAND_STEP : -EXTORTION_DEMAND_STEP)))}
                      </strong>
                    </p>
                  )}
                  {/* O divisor Cancelar/Aplicar fica dentro do mesmo botão clicado;
                      o botão ao lado mantém o nome original. */}
                  <div className="grid grid-cols-2 gap-2">
                    {pendingManageOperation === 'decrease' ? (
                      <div data-testid="extortion-manage-decrease-split" className="grid grid-cols-2 overflow-hidden rounded-xl border border-white/15 bg-[#17171E]">
                        <button type="button" data-testid="extortion-manage-cancel-adjustment-btn" onClick={() => { playUiClick(); setPendingManageOperation(null); }} className="btn-tactile min-h-[44px] border-r border-white/15 bg-red-600/30 hover:bg-red-600/45 text-[11px] font-bold text-red-100 cursor-pointer px-1 py-2 whitespace-nowrap">Cancelar</button>
                        <button type="button" data-testid="extortion-manage-apply-adjustment-btn" onClick={() => handleManage('decrease')} className="btn-tactile min-h-[44px] bg-emerald-600/35 hover:bg-emerald-600/50 text-[11px] font-bold text-emerald-100 cursor-pointer px-1 py-2 whitespace-nowrap">Aplicar</button>
                      </div>
                    ) : (
                      <button type="button" data-testid="extortion-manage-decrease-btn" disabled={managedProtection.monthlyAmount <= EXTORTION_MIN_DEMAND || pendingManageOperation === 'increase'} onClick={() => { playUiClick(); setPendingManageOperation('decrease'); }} className="btn-tactile min-h-[44px] w-full rounded-xl border border-white/12 bg-[#17171E] hover:border-emerald-400/60 text-xs font-bold text-[#F4F1EA] inline-flex items-center justify-center gap-1 cursor-pointer transition-colors px-1.5 py-2 whitespace-nowrap disabled:opacity-40 disabled:cursor-not-allowed">
                        <Minus className="w-4 h-4 shrink-0" /> Diminuir cobrança
                      </button>
                    )}
                    {pendingManageOperation === 'increase' ? (
                      <div data-testid="extortion-manage-increase-split" className="grid grid-cols-2 overflow-hidden rounded-xl border border-white/15 bg-[#17171E]">
                        <button type="button" data-testid="extortion-manage-cancel-adjustment-btn" onClick={() => { playUiClick(); setPendingManageOperation(null); }} className="btn-tactile min-h-[44px] border-r border-white/15 bg-red-600/30 hover:bg-red-600/45 text-[11px] font-bold text-red-100 cursor-pointer px-1 py-2 whitespace-nowrap">Cancelar</button>
                        <button type="button" data-testid="extortion-manage-apply-adjustment-btn" onClick={() => handleManage('increase')} className="btn-tactile min-h-[44px] bg-emerald-600/35 hover:bg-emerald-600/50 text-[11px] font-bold text-emerald-100 cursor-pointer px-1 py-2 whitespace-nowrap">Aplicar</button>
                      </div>
                    ) : (
                      <button type="button" data-testid="extortion-manage-increase-btn" disabled={managedProtection.monthlyAmount >= EXTORTION_MAX_DEMAND || pendingManageOperation === 'decrease'} onClick={() => { playUiClick(); setPendingManageOperation('increase'); }} className="btn-tactile min-h-[44px] w-full rounded-xl border border-emerald-500/50 bg-emerald-600/20 hover:bg-emerald-600/30 text-xs font-bold text-emerald-300 inline-flex items-center justify-center gap-1 cursor-pointer transition-colors px-1.5 py-2 whitespace-nowrap disabled:opacity-40 disabled:cursor-not-allowed">
                        <Plus className="w-4 h-4 shrink-0" /> Aumentar cobrança
                      </button>
                    )}
                  </div>
                  {(managedProtection.overdueRounds ?? 0) > 0 && (
                    <div className="grid grid-cols-2 gap-2">
                      <button type="button" data-testid="extortion-manage-threaten-btn"
                        onClick={() => handleManage('threaten')}
                        className="btn-tactile min-h-[44px] w-full rounded-xl border border-orange-400/55 bg-orange-500/15 hover:bg-orange-500/25 text-xs font-bold text-orange-200 inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors px-2 py-2 whitespace-nowrap">
                        <ShieldAlert className="w-4 h-4 shrink-0" />
                        Ameaçar {extortionOwnerNoun(protectionGender(managedProtection))}
                      </button>
                      <button type="button" data-testid="extortion-manage-assault-btn"
                        onClick={() => handleManage('assault')}
                        className="btn-tactile min-h-[44px] w-full rounded-xl border border-red-500/55 bg-red-500/15 hover:bg-red-500/25 text-xs font-bold text-red-200 inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors px-2 py-2 whitespace-nowrap">
                        <Hammer className="w-4 h-4 shrink-0" />
                        Agredir {extortionOwnerNoun(protectionGender(managedProtection))}
                      </button>
                    </div>
                  )}
                  <button type="button" data-testid="extortion-manage-end-btn"
                    onClick={() => handleManage('end')}
                    className="btn-tactile w-full min-h-[44px] rounded-xl border border-red-500/45 bg-red-500/10 hover:bg-red-500/20 text-sm font-bold text-red-300 inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors px-3 py-2 whitespace-nowrap">
                    <LogOut className="w-4 h-4 shrink-0" />
                    Encerrar cobrança
                  </button>
                </>
              ) : (
                <div className="space-y-3">
                  <p className="rounded-lg bg-black/35 border border-white/10 px-3 py-2.5 text-sm text-[#C5C0B8] leading-snug">
                    {manageFeedback || 'Esse comércio não está mais pagando proteção.'}
                  </p>
                  <button type="button"
                    onClick={() => { playUiClick(); setManageId(null); setManageFeedback(''); setPendingManageOperation(null); setStage('choose'); }}
                    className="btn-tactile w-full min-h-[44px] rounded-xl border border-[#D4AF37]/60 bg-[#D4AF37]/15 hover:bg-[#D4AF37]/25 text-sm font-bold text-[#D4AF37] cursor-pointer transition-colors px-3 py-2">
                    Voltar aos comércios
                  </button>
                </div>
              )}
            </div>
          )}

          {stage === 'negotiate' && selected && (
            <div data-testid="extortion-conversation-scene">
              <div className="relative shrink-0 h-[205px] w-full overflow-hidden flex flex-col items-center justify-end bg-[radial-gradient(ellipse_at_50%_22%,rgba(212,175,55,0.22),rgba(42,26,18,0.92)_54%,rgba(10,8,7,0.99)_100%)]">
                <div className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-60 h-60 bg-[radial-gradient(circle_at_50%_0%,rgba(255,222,140,0.26),transparent_70%)]" />
                {canCloseWithoutStarting && (
                  <button type="button" aria-label="Fechar" data-testid="extortion-close-btn" onClick={onClose}
                    className="absolute right-2.5 top-2.5 z-30 w-9 h-9 inline-flex items-center justify-center rounded-lg border border-white/10 bg-[#17171E]/90 text-[#C5C0B8] hover:border-[#D4AF37]/60 cursor-pointer">
                    <X className="w-4 h-4" />
                  </button>
                )}
                <div className="relative z-10 flex flex-col items-center -mb-3 drop-shadow-[0_12px_22px_rgba(0,0,0,0.72)]">
                  <AvatarPortrait avatar={avatars[selected.id]} age={selected.ownerAge}
                    gender={selected.ownerGender} size={128} transparentBg />
                </div>
                <div className="relative z-20 w-full bg-gradient-to-b from-[#3A2115] to-[#1D100A] border-t-2 border-[#D4AF37]/60 shadow-[0_-14px_26px_rgba(0,0,0,0.72)] px-3 py-1.5 flex flex-col items-center gap-0">
                  <p className="font-display text-[clamp(0.95rem,4.6vw,1.125rem)] font-bold text-[#F3D878] leading-tight whitespace-nowrap">
                    {selected.ownerName}
                  </p>
                  <p className="text-[11px] text-[#C8C3BA] leading-tight text-center break-words">
                    {selected.businessName} · {selected.businessType} ·{' '}
                    {extortionPersonalityLabel(selected.personality, selected.ownerGender)}
                  </p>
                </div>
              </div>

              <div className="relative w-full text-left bg-[#121013] border-t border-[#D4AF37]/35 p-3 space-y-2">
                <p className="text-[11px] italic text-[#C8C3BA] leading-snug break-words border-l-2 border-[#D4AF37]/50 pl-2.5">
                  Você entrou no {selected.businessName} e chamou{' '}
                  {extortionOwnerNoun(selected.ownerGender)} para uma conversa reservada.
                </p>
                {playerLine && (
                  <p className="text-[11px] italic text-[#9C978E] leading-snug break-words">
                    Você: {playerLine}
                  </p>
                )}
                <div data-testid="extortion-typing-line"
                  onClick={isTyping ? completeTypingNow : undefined}
                  className={isTyping ? 'cursor-pointer' : undefined}>
                  <p className="min-h-[40px] text-[13px] text-[#F4F1EA] leading-snug font-medium break-words"
                    aria-label={ownerLine}>
                    {ownerLine.slice(0, typedCount)}
                    <span aria-hidden="true"
                      className={`inline-block w-1.5 h-3.5 ml-0.5 align-middle bg-[#D4AF37] ${
                        isTyping ? 'animate-cursor-blink' : 'opacity-0'}`} />
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-lg bg-black/35 border border-white/10 px-3 py-2">
                    <AttributeBar label="Medo" value={fear} barClassName="bg-red-500" />
                  </div>
                  <div className="rounded-lg bg-black/35 border border-white/10 px-3 py-2">
                    <AttributeBar label="Riqueza" value={wealth} barClassName="bg-[#D4AF37]" />
                  </div>
                </div>

                <div className="space-y-1.5" data-testid="extortion-choices">
                  {EXTORTION_PRESSURE_STEPS.map((rawStep) => {
                    const step = extortionPressureStepForGender(rawStep, selected.ownerGender);
                    const acceptance = extortionAcceptanceChance({
                      fear: Math.min(100, fear + step.fearGain), wealth,
                      personality: selected.personality, amount, pressureLevel: step.level,
                    });
                    const police = extortionPoliceChance({
                      personality: selected.personality, pressureLevel: step.level,
                    });
                    const alreadyUsed = usedPressureLevels.includes(step.level);
                    return (
                      <button key={step.level} type="button"
                        data-testid={`extortion-pressure-btn-${step.level}`}
                        data-used={alreadyUsed ? 'true' : 'false'}
                        disabled={isTyping || alreadyUsed}
                        onClick={() => handlePressure(step.level)}
                        className={`btn-tactile w-full min-h-[44px] rounded-xl border border-white/12 bg-[#17171E] hover:border-[#D4AF37]/65 text-left cursor-pointer transition-colors px-2.5 py-2 disabled:cursor-not-allowed ${alreadyUsed ? 'opacity-40 saturate-50' : 'disabled:opacity-45'}`}>
                        <span className="flex items-center gap-2 text-[13px] font-bold text-[#F4F1EA]">
                          {step.level === 0 ? (
                            <MessageCircle className="w-4 h-4 shrink-0 text-[#D4AF37]" />
                          ) : step.level === 1 ? (
                            <ShieldAlert className="w-4 h-4 shrink-0 text-amber-300" />
                          ) : step.level === 2 ? (
                            <Hammer className="w-4 h-4 shrink-0 text-orange-400" />
                          ) : (
                            <Flame className="w-4 h-4 shrink-0 text-red-400" />
                          )}
                          {step.label}
                        </span>
                        <span className="block mt-0.5 text-[10px] text-[#A6A199] leading-tight break-words">
                          {extortionPlayerChoiceLine(step.level, selected.ownerGender, formatCurrency(amount))}
                        </span>
                        <span className="block mt-0.5 text-[10px] text-[#9C978E] leading-tight">
                          Aceitação {chanceLabel(acceptance)} · {policeRiskLabel(police)}
                        </span>
                      </button>
                    );
                  })}
                  <button type="button" data-testid="extortion-give-up-btn" disabled={isTyping}
                    onClick={handleGiveUp}
                    className="btn-tactile w-full min-h-[44px] rounded-xl border border-white/10 bg-[#17171E] hover:border-white/30 text-sm font-semibold text-[#C5C0B8] inline-flex items-center justify-center gap-2 cursor-pointer transition-colors px-3 py-2 disabled:opacity-45 disabled:cursor-not-allowed">
                    <LogOut className="w-4 h-4 shrink-0" />
                    Desistir e ir embora
                  </button>
                </div>
              </div>
            </div>
          )}

          {stage === 'result' && selected && resultKind && (
            <div className="p-3 space-y-2.5">
              <div data-testid="extortion-result-card"
                className={`rounded-xl border p-3 space-y-2 ${
                  resultKind === 'accepted'
                    ? 'border-emerald-500/50 bg-emerald-500/[0.09]'
                    : 'border-red-500/50 bg-red-500/[0.09]'}`}>
                <div className="space-y-0.5">
                  <p className="font-display text-[clamp(0.95rem,4.6vw,1.125rem)] font-bold text-[#F4F1EA] leading-tight whitespace-nowrap">
                    {selected.businessName}
                  </p>
                  <p className="text-xs text-[#9C978E] leading-tight">{selected.businessType}</p>
                </div>
                <div className="space-y-2">
                  <InfoBlock
                    label={resultKind === 'accepted' ? 'Acordo fechado na conversa' : 'Resultado'}
                    value={resultSummary} />
                  {resultKind === 'accepted' && (
                    <>
                      <InfoBlock inline label="Pagamento inicial"
                        value={`${formatCurrency(payout.netProfit)} líquidos`}
                        valueClassName="text-emerald-400 font-mono-num"
                        testId="extortion-result-initial-payment" />
                      {payout.tribute > 0 && (
                        <InfoBlock inline label="Tributo da Família" value={formatCurrency(payout.tribute)}
                          valueClassName="text-red-400 font-mono-num" />
                      )}
                      <InfoBlock inline label="Pagamento por rodada" value={formatCurrency(amount)}
                        valueClassName="text-emerald-400 font-mono-num"
                        testId="extortion-result-monthly-payment" />
                    </>
                  )}
                  {resultKind === 'police' && (
                    <InfoBlock label="Consequência"
                      value="Um processo criminal será aberto e você responderá perante a Justiça."
                      valueClassName="text-red-300" />
                  )}
                  {resultKind !== 'accepted' && resultKind !== 'police' && (
                    <InfoBlock label="Pagamento por rodada"
                      value="Nenhum valor foi fechado nesta conversa."
                      valueClassName="text-red-300" />
                  )}
                  <div className="grid grid-cols-2 gap-2">
                    <div className="rounded-lg bg-black/35 border border-white/10 px-3 py-2">
                      <AttributeBar label="Medo" value={fear} barClassName="bg-red-500" />
                    </div>
                    <div className="rounded-lg bg-black/35 border border-white/10 px-3 py-2">
                      <AttributeBar label="Riqueza" value={wealth} barClassName="bg-[#D4AF37]" />
                    </div>
                  </div>
                  <p className="inline-flex items-center gap-1.5 text-[11px] text-[#A6A199] leading-snug">
                    <Store className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                    {selected.ownerName} ·{' '}
                    {extortionPersonalityLabel(selected.personality, selected.ownerGender)} ·{' '}
                    {extortionPersonalityDescription(selected.personality, selected.ownerGender)}
                  </p>
                </div>
              </div>
              <button type="button" data-testid="extortion-confirm-btn" onClick={handleConfirmResult}
                className="btn-tactile w-full min-h-[44px] rounded-xl border border-[#D4AF37]/60 bg-[#D4AF37]/15 hover:bg-[#D4AF37]/25 text-sm font-bold text-[#D4AF37] cursor-pointer transition-colors px-3 py-2">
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
