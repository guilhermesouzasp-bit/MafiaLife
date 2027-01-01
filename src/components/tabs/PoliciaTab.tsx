import React, { useState } from 'react';
import {
  AlertTriangle,
  Banknote,
  ChevronLeft,
  ChevronRight,
  DoorOpen,
  FileText,
  Flag,
  Gavel,
  Landmark,
  Lock,
  Scale,
  ShieldAlert,
} from 'lucide-react';
import { DEFAULT_AVATAR, LAWYER_OPTIONS, LAWYER_PROFILES, getLawyerProfile, migrateLawyerTier } from '../../game/constants';
import {
  calculateParoleChance,
  getEffectiveLawyerTier,
  getFamilyLawyerTier,
  getParoleChanceBreakdown,
  formatCurrency,
  getLawyerParoleBonus,
  formatPrisonRemaining,
  getLawyerRetainer,
  getParoleEligibility,
  getParoleStatus,
  getPoliticalContacts,
  getPoliticalMonthlySuspicionRelief,
  getPoliticalTrialBonus,
  isLawyerRehireBlocked,
  prisonConductLabel,
} from '../../game/engine';
import { playUiClick } from '../../game/sound';
import { GameState, LawyerTier, PoliticalContact, PoliticalContactRole } from '../../game/types';
import { AvatarPortrait } from '../AvatarPortrait';
import { PoliceEscapeModal } from '../minigames/PoliceEscapeModal';

interface PoliciaTabProps {
  state: GameState;
  onSelectPoliticalContact?: (contact: PoliticalContact) => void;
  onPoliceAction: (
    action:
      | { type: 'hire_lawyer'; tier: LawyerTier }
      | { type: 'rescind_lawyer' }
      | { type: 'pay_bail' }
      | { type: 'accept_prison_sentence' }
      | { type: 'face_trial'; plea?: 'innocent' | 'guilty' }
      | { type: 'surrender_to_police' }
      | { type: 'prison_work_program'; stonesBroken?: number; perfectStrikes?: number }
      | { type: 'prison_serve_food'; servedPlates?: number; targetPlates?: number; spills?: number }
      | { type: 'prison_parole' }
      | { type: 'prison_escape'; escapeBonus?: number }
      | { type: 'cultivate_contact'; role: PoliticalContactRole }
      | { type: 'call_political_favor'; role: PoliticalContactRole }
  ) => void;
}

type LegalSubTab = 'defesa' | 'politica' | 'historico';

/**
 * Campos do processo ativo acrescentados pelo motor jurídico.
 * A leitura é defensiva para a interface funcionar com ou sem esses campos
 * presentes no tipo compartilhado.
 */
interface ActiveCaseExtras {
  charges?: Array<string | { charge: string }>;
  trialPrepRoundsLeft?: number;
  trialRoundsLeft?: number;
  bailRoundsLeft?: number;
  detainedAwaitingTrial?: boolean;
  mandatoryTrial?: boolean;
  bailRevokedByRecidivism?: boolean;
}

export const PoliciaTab: React.FC<PoliciaTabProps> = ({
  state,
  onSelectPoliticalContact,
  onPoliceAction,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<LegalSubTab>('defesa');
  const [showPrisonEscape, setShowPrisonEscape] = useState(false);
  const [lawyerIndex, setLawyerIndex] = useState(0);
  const [trialConversationStep, setTrialConversationStep] = useState<'counsel' | 'plea' | null>(null);

  const { police } = state;
  const isAdult = state.character.age >= 18;
  const paroleElig = getParoleEligibility(state);
  const paroleStatus = getParoleStatus(state);
  const paroleBreakdown = getParoleChanceBreakdown(state);
  const parolePct = paroleBreakdown.totalPct;
  const lawyerParoleBonusPct = paroleBreakdown.lawyerBonusPct;
  const familyLawyerTier = getFamilyLawyerTier(state);
  const effectiveLawyerTier = getEffectiveLawyerTier(state);
  const effectiveLawyer = getLawyerProfile(effectiveLawyerTier);
  const isFugitive = Boolean(police.fugitive);
  const currentLawyerTier = migrateLawyerTier(police.lawyerTier);
  const currentLawyer = getLawyerProfile(currentLawyerTier);
  const politicalContacts = getPoliticalContacts(state);
  const monthlyPoliticalRelief = getPoliticalMonthlySuspicionRelief(state);
  const judgeTrialBonus = getPoliticalTrialBonus(state);
  const shieldMonths = police.politicalBusinessShieldMonths ?? 0;
  const currentRetainer = getLawyerRetainer(police.lawyerTier, police.imprisoned);
  const activeCaseExtras = (police.activeCase ?? {}) as ActiveCaseExtras;
  const activeCaseCharges =
    activeCaseExtras.charges && activeCaseExtras.charges.length > 0
      ? activeCaseExtras.charges.map((item) =>
          typeof item === 'string' ? item : item.charge
        )
      : police.activeCase
      ? [police.activeCase.charge]
      : [];
  const visibleLawyerIndex =
    LAWYER_PROFILES.length > 0
      ? ((lawyerIndex % LAWYER_PROFILES.length) + LAWYER_PROFILES.length) %
        LAWYER_PROFILES.length
      : 0;
  const visibleLawyer = LAWYER_PROFILES[visibleLawyerIndex];
  const sentenceEstimate = (police.activeCase?.charges ?? [{
    severity: police.activeCase?.severity ?? 1,
    isHeinous: police.activeCase?.isHeinous,
    isHomicide: police.activeCase?.isHomicide,
  }]).reduce(
    (range, charge) => {
      if (charge.isHomicide) return { min: range.min + 20 * 12, max: range.max + 35 * 12 };
      if (charge.isHeinous) return { min: range.min + 8 * 12, max: range.max + 18 * 12 };
      if (charge.severity === 1) return { min: range.min + 6, max: range.max + 12 };
      if (charge.severity === 2) return { min: range.min + 14, max: range.max + 26 };
      return { min: range.min + 28, max: range.max + 48 };
    },
    { min: 0, max: 0 }
  );
  const mayReceiveLifeSentence = Boolean(
    police.activeCase?.charges?.some((charge) => charge.isHomicide && charge.isAggravated) ||
      police.activeCase?.isHomicide && police.activeCase?.isAggravated
  );
  const sentenceEstimateLabel = mayReceiveLifeSentence
      ? 'possibilidade de prisão perpétua; se afastada, a faixa pode variar de 20 a 35 anos'
      : `${formatPrisonRemaining(sentenceEstimate.min * 30)} a ${formatPrisonRemaining(sentenceEstimate.max * 30)}`;

  return (
    <div className="space-y-3.5" data-testid="juridico-compact-root">
      {/* Compact Top Legal Status & Exclusive Suspeita Policial Panel */}
      <section
        data-testid="juridico-status-section"
        className="noir-surface rounded-xl border border-white/10 p-3.5 sm:p-4 space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <ShieldAlert className="w-4 h-4 text-[#B91C1C] shrink-0" />
            <h2 className="font-display text-sm sm:text-base font-bold text-[#F4F1EA]">
              Jurídico
            </h2>
            <span className="text-white/25">·</span>
            <span className={`text-xs font-semibold break-words ${isFugitive ? 'text-red-400' : 'text-[#C5C0B8]'}`}>
              {activeCaseExtras.mandatoryTrial
                ? 'Detido'
                : police.imprisoned && police.activeCase?.detainedAwaitingTrial && police.prisonDaysLeft <= 0
                ? 'Detido'
                : police.imprisoned
                ? `Preso (${formatPrisonRemaining(police.prisonDaysLeft)})`
                : isFugitive
                ? 'Foragido (200%)'
                : police.activeCase
                ? 'Processo Ativo'
                : paroleStatus.active
                ? `Condicional (${paroleStatus.roundsLeft} ${paroleStatus.roundsLeft === 1 ? 'rodada' : 'rodadas'})`
                : police.underInvestigation
                ? 'Sob Investigação'
                : 'Em Liberdade'}
            </span>
          </div>

        </div>

        {/* Suspeita Policial (exclusivo do menu Jurídico) */}
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="text-[#C5C0B8] font-medium">Suspeita Policial</span>
            <span
              data-testid="police-suspicion-label"
              className={`font-mono-num font-bold ${isFugitive ? 'text-red-400' : 'text-[#F4F1EA]'}`}
            >
              {isFugitive ? '200% · FORAGIDO' : `${police.suspicion}/100`}
            </span>
          </div>
          <div className="h-2 rounded-full bg-white/8 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${
                isFugitive
                  ? 'bg-red-600'
                  : police.suspicion >= 70
                  ? 'bg-[#B91C1C]'
                  : police.suspicion >= 40
                  ? 'bg-amber-500'
                  : 'bg-emerald-600'
              }`}
              style={{ width: `${Math.min(100, isFugitive ? 100 : police.suspicion)}%` }}
            />
          </div>
        </div>

        {/* 4-stat individual stacked rows */}
        <div data-testid="juridico-attributes-list" className="flex flex-col gap-1.5 text-[11px]">
          <div className="rounded-lg border border-white/8 bg-[#17171E] px-3 py-2 flex items-center justify-between gap-2">
            <span className="text-[#8E8A82]">Defesa</span>
            <span className="font-semibold text-[#F4F1EA] text-right">
              {LAWYER_OPTIONS[currentLawyerTier].name}
            </span>
          </div>
          <div className="rounded-lg border border-white/8 bg-[#17171E] px-3 py-2 flex items-center justify-between gap-2">
            <span className="text-[#8E8A82]">Honorários</span>
            <span className="font-mono-num font-bold text-emerald-400 whitespace-nowrap">
              {currentRetainer === 0 ? 'Sem custo por rodada' : `${formatCurrency(currentRetainer)} por rodada`}
            </span>
          </div>
          <div className="rounded-lg border border-white/8 bg-[#17171E] px-3 py-2 flex items-center justify-between gap-2">
            <span className="text-[#8E8A82]">Inquéritos</span>
            <span className="font-mono-num font-bold text-[#F4F1EA]">
              {police.interrogationsCount || 0}
            </span>
          </div>
          <div className="rounded-lg border border-white/8 bg-[#17171E] px-3 py-2 flex items-center justify-between gap-2">
            <span className="text-[#8E8A82]">Registros</span>
            <span className="font-mono-num font-bold text-[#F4F1EA]">
              {police.criminalRecord.length}
            </span>
          </div>
        </div>

        {state.character.job && state.character.jobAsCover && !isFugitive && (
          <div className="flex items-center gap-2 rounded-lg border border-emerald-700/40 bg-[#101C16] px-3 py-2 text-[11px] text-emerald-200">
            <Scale className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span className="break-words">
              Fachada ativa ({state.character.job.title}): -{state.character.job.coverPower} suspeita por rodada
            </span>
          </div>
        )}
      </section>

      {/* Compact Urgent Banners: Fugitive or Active Case */}
      {isFugitive && !police.imprisoned && (
        <section
          data-testid="fugitive-status-card"
          className="rounded-xl border border-red-600/70 bg-[#221014] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="space-y-0.5 min-w-0">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-red-400">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              Foragido · Pena pendente: {formatPrisonRemaining(Math.max(180, police.fugitiveDaysOwed || 365))}
            </div>
            <p className="text-[11px] text-red-100/85 leading-snug">
              Direitos civis suspensos até cumprir a pena.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onPoliceAction({ type: 'surrender_to_police' })}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#D4AF37] hover:bg-[#E2BE48] text-[#09090B] text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
          >
            <Flag className="w-3.5 h-3.5 shrink-0" />
            Entregar-se
          </button>
        </section>
      )}

      {police.activeCase && (
        <section
          data-testid="active-case-card"
          className="rounded-xl border border-[#991B1B]/60 bg-[#1A1113] p-3.5 space-y-2.5"
        >
          <p className="font-bold text-red-300 inline-flex items-center gap-1.5 text-xs">
            <Gavel className="w-3.5 h-3.5 shrink-0" />
            Processo ativo
          </p>
          <div className="space-y-1 text-xs" data-testid="active-case-charges">
            <p className="font-semibold text-[#F4F1EA]">
              {activeCaseCharges.length === 1 ? 'Acusação:' : 'Acusações acumuladas:'}
            </p>
            <ul className="space-y-1 text-[#E4E0D8]">
              {activeCaseCharges.map((charge, index) => (
                <li key={`${charge}-${index}`} className="leading-snug break-words">
                  • {charge}
                </li>
              ))}
            </ul>
          </div>
          <p className="text-[11px] text-[#C5C0B8] leading-snug">
            {police.activeCase.bailGrantedByJudge
              ? `Sentença: ${formatPrisonRemaining(police.activeCase.sentencedDays || 0, Boolean(police.activeCase.sentencedLife))}`
              : `Força das provas: ${police.activeCase.evidenceStrength}%`}
          </p>
          {activeCaseExtras.detainedAwaitingTrial && (
            <p className="text-[11px] font-semibold text-amber-200 leading-snug">
              Você está detido aguardando julgamento.
            </p>
          )}
          {typeof activeCaseExtras.trialPrepRoundsLeft === 'number' && (
            <p
              data-testid="trial-prep-rounds"
              className="rounded-lg border border-[#D4AF37]/40 bg-[#1B170F] px-2.5 py-1.5 text-[11px] text-[#F5D77A] leading-snug"
            >
              {activeCaseExtras.trialPrepRoundsLeft <= 0
                ? 'Julgamento nesta rodada — escolha seu advogado e prepare a defesa.'
                : `Julgamento em ${activeCaseExtras.trialPrepRoundsLeft} ${
                    activeCaseExtras.trialPrepRoundsLeft === 1 ? 'rodada' : 'rodadas'
                  } — escolha seu advogado e prepare a defesa.`}
            </p>
          )}
          {!activeCaseExtras.detainedAwaitingTrial &&
            !police.activeCase.bailGrantedByJudge &&
            typeof activeCaseExtras.trialRoundsLeft === 'number' && (
              <p
                data-testid="open-case-trial-rounds"
                className="rounded-lg border border-[#D4AF37]/40 bg-[#1B170F] px-2.5 py-1.5 text-[11px] text-[#F5D77A] leading-snug"
              >
                {activeCaseExtras.trialRoundsLeft <= 0
                  ? 'Última rodada para ir a julgamento.'
                  : `Você tem ${activeCaseExtras.trialRoundsLeft} ${
                      activeCaseExtras.trialRoundsLeft === 1 ? 'rodada' : 'rodadas'
                    } para ir a julgamento.`}
              </p>
            )}
          {typeof activeCaseExtras.bailRoundsLeft === 'number' && (
            <p
              data-testid="bail-rounds-left"
              className="rounded-lg border border-amber-600/50 bg-[#21170C] px-2.5 py-1.5 text-[11px] text-amber-100 leading-snug"
            >
              Prazo para pagar a fiança: {activeCaseExtras.bailRoundsLeft === 1 ? 'uma rodada' : 'duas rodadas'}
            </p>
          )}
          {activeCaseExtras.mandatoryTrial && (
            <div data-testid="mandatory-trial-no-bail" className="rounded-lg border border-red-700/50 bg-red-950/35 px-2.5 py-1.5 text-[11px] font-semibold text-red-200">
              Sem direito à fiança
            </div>
          )}
          {police.activeCase.isHeinous && !police.activeCase.bailGrantedByJudge && !activeCaseExtras.mandatoryTrial && (
            <div className="rounded-lg border border-red-700/50 bg-red-950/35 px-2.5 py-1.5 text-[11px] font-semibold text-red-200">
              Crime Hediondo · Sem direito à fiança
            </div>
          )}
          {!police.activeCase.bailGrantedByJudge ? (
            <button
              type="button"
              data-testid="go-to-trial-btn"
              onClick={() => setTrialConversationStep('counsel')}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg bg-[#991B1B] hover:bg-[#B91C1C] text-xs font-semibold text-[#F4F1EA] cursor-pointer"
            >
              <Gavel className="w-3.5 h-3.5 shrink-0" />
              <span>Ir a Julgamento</span>
            </button>
          ) : (
            <div className="space-y-2">
              <div className="rounded-lg border border-[#D4AF37]/40 bg-[#1B170F] px-2.5 py-1.5 text-[11px] text-[#F5D77A]">
                O juiz concedeu liberdade mediante fiança de{' '}
                <strong className="font-mono-num text-emerald-400">{formatCurrency(police.activeCase.bailAmount)}</strong>.
              </div>
              <div className="grid grid-cols-2 gap-2" data-testid="bail-action-buttons">
                <button
                  type="button"
                  data-testid="pay-granted-bail-btn"
                  onClick={() => onPoliceAction({ type: 'pay_bail' })}
                  className="w-full min-h-10 inline-flex items-center justify-center gap-1.5 px-2 py-2 rounded-lg bg-[#D4AF37] hover:bg-[#E2BE48] text-[#09090B] text-xs font-semibold cursor-pointer whitespace-nowrap"
                >
                  <Banknote className="w-3.5 h-3.5 shrink-0" />
                  <span>Pagar Fiança</span>
                </button>
                <button
                  type="button"
                  data-testid="accept-prison-sentence-btn"
                  onClick={() => onPoliceAction({ type: 'accept_prison_sentence' })}
                  className="w-full min-h-10 inline-flex items-center justify-center gap-1.5 px-2 py-2 rounded-lg bg-[#991B1B] hover:bg-[#B91C1C] text-xs font-semibold text-[#F4F1EA] cursor-pointer whitespace-nowrap"
                >
                  <Lock className="w-3.5 h-3.5 shrink-0" />
                  <span>Cumprir Pena</span>
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      {/* Compact Single-Line Sub-tab Switcher */}
      <div
        data-testid="juridico-subtabs"
        className="flex items-center gap-1 p-1 rounded-xl border border-white/10 bg-[#111116] overflow-x-auto"
      >
        <button
          type="button"
          data-testid="juridico-subtab-defesa"
          onClick={() => {
            playUiClick();
            setActiveSubTab('defesa');
          }}
          className={`flex-1 min-w-fit inline-flex items-center justify-center gap-1 sm:gap-1.5 py-2 px-1.5 sm:px-3 rounded-lg text-[10px] sm:text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
            activeSubTab === 'defesa'
              ? 'bg-[#D4AF37] text-[#09090B]'
              : 'bg-[#17171E] text-[#B5B0A8] hover:text-[#F4F1EA]'
          }`}
        >
          <Scale className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
          <span className="whitespace-nowrap">
            {police.imprisoned ? 'Presídio e Defesa' : 'Defesa'}
          </span>
        </button>

        {isAdult && (
          <button
            type="button"
            data-testid="juridico-subtab-politica"
            onClick={() => {
              playUiClick();
              setActiveSubTab('politica');
            }}
            className={`flex-1 min-w-fit inline-flex items-center justify-center gap-1 sm:gap-1.5 py-2 px-1.5 sm:px-3 rounded-lg text-[10px] sm:text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
              activeSubTab === 'politica'
                ? 'bg-[#D4AF37] text-[#09090B]'
                : 'bg-[#17171E] text-[#B5B0A8] hover:text-[#F4F1EA]'
            }`}
          >
            <Landmark className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
            <span className="whitespace-nowrap">Influência Política</span>
          </button>
        )}

        <button
          type="button"
          data-testid="juridico-subtab-historico"
          onClick={() => {
            playUiClick();
            setActiveSubTab('historico');
          }}
          className={`flex-1 min-w-fit inline-flex items-center justify-center gap-1 sm:gap-1.5 py-2 px-1.5 sm:px-3 rounded-lg text-[10px] sm:text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
            activeSubTab === 'historico'
              ? 'bg-[#D4AF37] text-[#09090B]'
              : 'bg-[#17171E] text-[#B5B0A8] hover:text-[#F4F1EA]'
          }`}
        >
          <FileText className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
          <span className="whitespace-nowrap">Antecedentes ({police.criminalRecord.length})</span>
        </button>
      </div>

      {/* ==================== SUB-TAB: DEFESA & PRESÍDIO ==================== */}
      {activeSubTab === 'defesa' && (
        <div className="space-y-3.5">
          {/* Penitenciária: informações da pena em Jurídico; trabalho fica em Atividades */}
          {police.imprisoned && (
            <section
              data-testid="juridico-prison-panel"
              className="rounded-xl border border-amber-700/40 bg-[#171410] p-3.5 sm:p-4 space-y-3"
            >
              <h3 className="font-display text-sm font-bold text-amber-300 inline-flex items-center gap-1.5">
                <Lock className="w-4 h-4 shrink-0" />
                Penitenciária
              </h3>

              <div data-testid="parole-eligibility-panel" className="space-y-1.5 text-xs">
                <div className="flex items-center justify-between gap-3 rounded-lg border border-white/10 bg-[#141418] px-3 py-2">
                  <span className="text-[#9C978E]">Restam</span>
                  <strong className="font-mono-num text-right text-[#F4F1EA]">
                    {police.isLifeSentence
                      ? 'Prisão Perpétua'
                      : formatPrisonRemaining(police.prisonDaysLeft, police.isLifeSentence)}
                  </strong>
                </div>
                <div className="flex items-center justify-between gap-3 rounded-lg border border-white/10 bg-[#141418] px-3 py-2">
                  <span className="text-[#9C978E]">Pena cumprida</span>
                  <strong className="font-mono-num text-right text-[#F4F1EA]">
                    {police.isLifeSentence ? 'Prisão Perpétua' : `${paroleElig.servedPct}%`}
                  </strong>
                </div>
                <div className="flex items-center justify-between gap-3 rounded-lg border border-white/10 bg-[#141418] px-3 py-2">
                  <span className="text-[#9C978E]">Conduta</span>
                  <strong
                    data-testid="prison-conduct-label"
                    className={`text-right ${paroleElig.goodBehavior >= 85 ? 'text-emerald-400' : paroleElig.goodBehavior >= 60 ? 'text-[#D4AF37]' : 'text-red-400'}`}
                  >
                    {prisonConductLabel(paroleElig.goodBehavior)}
                  </strong>
                </div>
                <div className="flex items-center justify-between gap-3 rounded-lg border border-white/10 bg-[#141418] px-3 py-2">
                  <span className="text-[#9C978E]">Respeito</span>
                  <strong className="font-mono-num text-right text-[#D4AF37]">
                    {police.prisonRespect} de 100
                  </strong>
                </div>
                {effectiveLawyerTier !== 'publico' && (
                  <>
                    <div className="flex items-center justify-between gap-3 rounded-lg border border-white/10 bg-[#141418] px-3 py-2">
                      <span className="text-[#9C978E]">Mínimo para condicional</span>
                      <strong className="font-mono-num text-right text-[#D4AF37]">{paroleElig.requiredPct}% da pena</strong>
                    </div>
                  </>
                )}
                {effectiveLawyerTier === 'publico' && (
                  <div className="flex items-center justify-between gap-3 rounded-lg border border-white/10 bg-[#141418] px-3 py-2">
                    <span className="text-[#9C978E]">Mínimo para condicional</span>
                    <strong className="font-mono-num text-right text-[#D4AF37]">{paroleElig.requiredPct}% da pena</strong>
                  </div>
                )}
                <div className="flex items-center justify-between gap-3 rounded-lg border border-white/10 bg-[#141418] px-3 py-2">
                  <span className="text-[#9C978E]">Chance de condicional</span>
                  <strong
                    data-testid="parole-chance-value"
                    className="font-mono-num text-right text-[#D4AF37] whitespace-nowrap"
                  >
                    {paroleElig.eligible ? paroleBreakdown.basePct : 0}%
                    {lawyerParoleBonusPct > 0 && (
                      <span
                        data-testid="parole-lawyer-bonus-value"
                        className="ml-1.5 text-emerald-400"
                      >
                        +{lawyerParoleBonusPct}% Advogado
                      </span>
                    )}
                  </strong>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  data-testid="parole-request-btn"
                  aria-disabled={!paroleElig.eligible}
                  onClick={() => onPoliceAction({ type: 'prison_parole' })}
                  className={`min-h-10 inline-flex items-center justify-center gap-1.5 px-2 py-2 rounded-lg border text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                    paroleElig.eligible
                      ? 'border-[#D4AF37]/50 bg-[#211C10] hover:bg-[#2B2414] text-[#F4F1EA]'
                      : 'border-white/10 bg-[#17171D] text-[#7D7972] opacity-60'
                  }`}
                >
                  <Scale className={`w-3.5 h-3.5 shrink-0 ${paroleElig.eligible ? 'text-[#D4AF37]' : 'text-[#7D7972]'}`} />
                  <span>Pedir Condicional</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowPrisonEscape(true)}
                  className="min-h-10 inline-flex items-center justify-center gap-1.5 px-2 py-2 rounded-lg border border-red-900/50 bg-[#221215] hover:bg-[#2D161A] text-xs font-semibold text-red-200 cursor-pointer whitespace-nowrap"
                >
                  <DoorOpen className="w-3.5 h-3.5 shrink-0 text-red-400" />
                  <span>Tentar Fuga</span>
                </button>
              </div>

            </section>
          )}

          {/* Advogados: um contratado por vez */}
          <section className="rounded-xl border border-white/10 bg-[#121216] p-3.5 sm:p-4 space-y-2.5" data-testid="advogados-honorarios">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-display font-bold text-[#F4F1EA] inline-flex items-center gap-1.5">
                <Scale className="w-4 h-4 text-[#D4AF37]" />
                Advogados
              </span>
            </div>

            {currentLawyer ? (
              <article
                data-testid={`lawyer-contracted-${currentLawyer.id}`}
                className="rounded-xl border border-[#D4AF37]/60 bg-[#1D1A12] p-3 space-y-3"
              >
                <div className="flex items-start gap-3">
                  <AvatarPortrait
                    avatar={currentLawyer.avatar}
                    age={currentLawyer.age}
                    gender={currentLawyer.gender}
                    size={64}
                    transparentBg
                    className="shrink-0 rounded-xl bg-[#100E0A] ring-1 ring-[#D4AF37]/45"
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#D4AF37]">Advogado contratado</p>
                    <h3 className="font-display text-base font-bold text-[#F4F1EA] break-words">{currentLawyer.name}</h3>
                    <p className="text-[11px] leading-relaxed text-[#A6A199] break-words">{currentLawyer.description}</p>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
                  <div className="rounded-lg border border-white/10 bg-black/25 px-2.5 py-2">
                    <span className="block text-[#9C978E] whitespace-nowrap">Grau de formação</span>
                    <strong className="text-[#F4F1EA] break-words">{currentLawyer.knowledgeLabel}</strong>
                  </div>
                  <div className="rounded-lg border border-white/10 bg-black/25 px-2.5 py-2">
                    <span className="block text-[#9C978E]">Honorários</span>
                    <strong className="font-mono-num"><span className="text-emerald-400">{formatCurrency(currentRetainer)}</span> por rodada</strong>
                  </div>
                  <div className="rounded-lg border border-white/10 bg-black/25 px-2.5 py-2">
                    <span className="block text-[#9C978E]">Bônus de defesa</span>
                    <strong className="font-mono-num text-emerald-400"> +{currentLawyer.defenseBonus}</strong>
                  </div>
                </div>
                <div className="h-2 rounded-full bg-white/10 overflow-hidden" aria-label="Barra de conhecimento">
                  <div className="h-full rounded-full bg-gradient-to-r from-[#991B1B] to-[#D4AF37]" style={{ width: `${currentLawyer.knowledgeLevel}%` }} />
                </div>
                <button
                  type="button"
                  data-testid="lawyer-rescind-btn"
                  onClick={() => onPoliceAction({ type: 'rescind_lawyer' })}
                  className="btn-tactile w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg border border-red-700/60 bg-red-950/35 hover:bg-red-950/55 text-xs font-bold text-red-100 cursor-pointer"
                >
                  Encerrar contrato com {currentLawyer.name}
                </button>
              </article>
            ) : visibleLawyer ? (
              <div className="space-y-2" data-testid="lawyer-carousel">
                <div>

                  {(() => {
                    const lawyer = visibleLawyer;
                    const effectiveCost = getLawyerRetainer(lawyer.id, police.imprisoned);
                    const affordable =
                      state.finances.cash + state.finances.bankBalance >= effectiveCost;
                    const rehireBlocked = isLawyerRehireBlocked(
                      state,
                      lawyer.id
                    );
                    return (
                      <article
                        key={lawyer.id}
                        data-testid={`lawyer-profile-${lawyer.id}`}
                        className="w-full rounded-xl border border-white/10 bg-[#17171D] p-3 space-y-2.5"
                      >
                        <div className="flex items-start gap-3">
                          <AvatarPortrait
                            avatar={lawyer.avatar}
                            age={lawyer.age}
                            gender={lawyer.gender}
                            size={58}
                            transparentBg
                            className="shrink-0 rounded-xl bg-[#100E0A] ring-1 ring-white/15"
                          />
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <h3 className="text-sm font-bold text-[#F4F1EA] break-words">
                              {lawyer.name}
                            </h3>
                            <p className="text-[11px] font-semibold text-[#D4AF37] whitespace-nowrap">
                              Grau de formação: {lawyer.knowledgeLabel}
                            </p>
                          </div>
                        </div>
                        <div
                          className="h-1.5 rounded-full bg-white/10 overflow-hidden"
                          aria-label="Barra de conhecimento"
                        >
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#991B1B] to-[#D4AF37]"
                            style={{ width: `${lawyer.knowledgeLevel}%` }}
                          />
                        </div>
                        <p className="text-[11px] leading-relaxed text-[#A6A199] break-words">
                          {lawyer.description}
                        </p>
                        <div className="space-y-1 text-[11px]">
                          <p className="font-mono-num font-bold">
                            Honorários: <span className="text-emerald-400">{formatCurrency(effectiveCost)}</span> por rodada
                          </p>
                          <p className="font-mono-num font-bold text-emerald-400">
                            Bônus de defesa: +{lawyer.defenseBonus}
                          </p>
                        </div>
                        <button
                          type="button"
                          data-testid={`lawyer-tier-${lawyer.id}`}
                          disabled={!affordable || rehireBlocked}
                          aria-disabled={!affordable || rehireBlocked}
                          onClick={() => onPoliceAction({ type: 'hire_lawyer', tier: lawyer.id })}
                          className="btn-tactile w-full px-3 py-2 rounded-lg bg-[#D4AF37] hover:bg-[#E2BE48] disabled:opacity-45 disabled:cursor-not-allowed text-[#09090B] text-xs font-bold cursor-pointer whitespace-nowrap"
                        >
                          {rehireBlocked
                            ? 'Aguarde para recontratar'
                            : affordable
                            ? `Contratar ${lawyer.name}`
                            : 'Saldo insuficiente'}
                        </button>
                      </article>
                    );
                  })()}

                </div>
                <div className="flex items-center justify-center gap-4 pt-1">
                <button
                  type="button"
                  data-testid="lawyer-previous-btn"
                  aria-label="Advogado anterior"
                  onClick={() => {
                    playUiClick();
                    setLawyerIndex(
                      (index) =>
                        (index - 1 + LAWYER_PROFILES.length) % LAWYER_PROFILES.length
                    );
                  }}
                  className="btn-tactile w-11 min-h-11 inline-flex items-center justify-center rounded-full border border-white/12 bg-[#17171D] text-[#D4AF37] hover:border-[#D4AF37]/60 cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                  <p
                    data-testid="lawyer-carousel-position"
                    className="text-center text-[11px] font-semibold text-[#9C978E] min-w-12"
                  >
                    {visibleLawyerIndex + 1} de {LAWYER_PROFILES.length}
                  </p>
                <button
                  type="button"
                  data-testid="lawyer-next-btn"
                  aria-label="Próximo advogado"
                  onClick={() => {
                    playUiClick();
                    setLawyerIndex((index) => (index + 1) % LAWYER_PROFILES.length);
                  }}
                  className="btn-tactile w-11 min-h-11 inline-flex items-center justify-center rounded-full border border-white/12 bg-[#17171D] text-[#D4AF37] hover:border-[#D4AF37]/60 cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
                </div>
              </div>
            ) : null}
          </section>
        </div>
      )}

      {/* ==================== SUB-TAB: INFLUÊNCIA POLÍTICA (18+) ==================== */}
      {activeSubTab === 'politica' && isAdult && (
        <section
          data-testid="political-influence-section"
          className="rounded-xl border border-white/10 bg-[#121216] p-3.5 sm:p-4 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-display font-bold text-[#F4F1EA] inline-flex items-center gap-1.5">
              <Landmark className="w-4 h-4 text-[#D4AF37]" />
              Contatos Políticos
            </span>
            <div className="text-[11px] font-mono-num text-[#B5B0A8]">
              {monthlyPoliticalRelief > 0 && (
                <span className="text-emerald-400">-{monthlyPoliticalRelief} Suspeita por rodada</span>
              )}
              {judgeTrialBonus > 0 && (
                <span className="text-[#D4AF37]">
                  {monthlyPoliticalRelief > 0 ? ' · ' : ''}+{judgeTrialBonus}% Defesa
                </span>
              )}
              {shieldMonths > 0 && (
                <span className="text-emerald-300">
                  {monthlyPoliticalRelief > 0 || judgeTrialBonus > 0 ? ' · ' : ''}Blindagem ({shieldMonths}{' '}
                  {shieldMonths === 1 ? 'rodada' : 'rodadas'})
                </span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {politicalContacts.map((contact) => {
              const cultivatedThisMonth = contact.lastActionTick === state.fortnightsElapsed;
              const favorReady = contact.influence >= 30;
              return (
                <div
                  key={contact.id}
                  data-testid={`political-contact-${contact.id}`}
                  className="rounded-lg border border-white/10 bg-[#17171D] p-3 flex flex-col justify-between gap-2.5"
                >
                  <div className="space-y-3">
                    <button
                      type="button"
                      data-testid={`political-profile-btn-${contact.id}`}
                      onClick={() => {
                        playUiClick();
                        onSelectPoliticalContact?.(contact);
                      }}
                      aria-label={`Abrir perfil de ${contact.name}`}
                      className="w-full flex items-center gap-2.5 text-left rounded-lg p-1.5 hover:bg-white/5 transition-colors cursor-pointer"
                    >
                      <AvatarPortrait
                        avatar={contact.avatar || DEFAULT_AVATAR}
                        age={contact.age || 50}
                        gender={contact.gender || 'M'}
                        size={46}
                        className="shrink-0 ring-1 ring-[#D4AF37]/45"
                      />
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex items-start justify-between gap-2 text-[11px]">
                          <span className="font-semibold text-[#D4AF37] break-words leading-snug">{contact.roleTitle}</span>
                          <span
                            data-testid={`political-influence-${contact.id}`}
                            className="font-mono-num font-bold text-[#F4F1EA] shrink-0"
                          >
                            {contact.influence}%
                          </span>
                        </div>
                        <div className="text-xs font-bold text-[#F4F1EA] break-words leading-snug">{contact.name}</div>
                        <div className="text-[10px] text-[#9C978E] break-words">
                          Ver perfil →
                        </div>
                      </div>
                    </button>

                    <div className="space-y-1.5 px-1">
                      <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                        <div
                          className="h-full bg-[#D4AF37] rounded-full transition-all"
                          style={{ width: `${Math.max(0, Math.min(100, contact.influence))}%` }}
                        />
                      </div>
                      <p className="text-[10px] text-[#9C978E] leading-snug">{contact.passiveSummary}</p>
                    </div>
                  </div>

                  <div className="space-y-1.5 pt-1.5 border-t border-white/8">
                    <button
                      type="button"
                      data-testid={`cultivate-contact-${contact.id}`}
                      disabled={cultivatedThisMonth || contact.influence >= 100}
                      onClick={() => onPoliceAction({ type: 'cultivate_contact', role: contact.id })}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-[#D4AF37]/45 bg-[#1E1A11] hover:bg-[#292316] disabled:opacity-45 text-[11px] font-semibold text-[#D4AF37] cursor-pointer"
                    >
                      {contact.influence >= 100
                        ? 'Máximo'
                        : cultivatedThisMonth
                        ? 'Cultivado'
                        : <>Cultivar (<span className="text-emerald-400">{formatCurrency(contact.bribeCost)}</span>)</>}
                    </button>

                    <button
                      type="button"
                      data-testid={`favor-contact-${contact.id}`}
                      disabled={!favorReady}
                      onClick={() => onPoliceAction({ type: 'call_political_favor', role: contact.id })}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[#991B1B] hover:bg-[#B91C1C] disabled:opacity-40 text-[11px] font-semibold text-[#F4F1EA] cursor-pointer"
                    >
                      {favorReady
                        ? <>{contact.favorLabel} (<span className="text-emerald-400">{formatCurrency(contact.favorCost)}</span>)</>
                        : 'Exige 30% de influência'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* ==================== SUB-TAB: ANTECEDENTES ==================== */}
      {activeSubTab === 'historico' && (
        <section className="rounded-xl border border-white/10 bg-[#121216] p-4 space-y-2">
          <h3 className="font-display text-sm font-bold text-[#F4F1EA]">
            Histórico Criminal
          </h3>
          {police.criminalRecord.length === 0 ? (
            <p className="text-xs text-[#8E8A82]">Nenhuma condenação registrada na sua ficha.</p>
          ) : (
            <ul className="space-y-1 text-xs text-[#C5C0B8]">
              {police.criminalRecord.map((rec, i) => (
                <li key={i}>• {rec.replace(/\((\d+)\s*anos?\)/gi, '(Rodada $1)')}</li>
              ))}
            </ul>
          )}
        </section>
      )}

      {showPrisonEscape && (
        <PoliceEscapeModal
          title="Plano de Fuga do Presídio"
          subtitle="Acerte as rotas de fuga para ampliar suas chances de romper o perímetro."
          onClose={() => setShowPrisonEscape(false)}
          onComplete={({ evadedSteps, totalSteps }) => {
            setShowPrisonEscape(false);
            const bonus = Number(((evadedSteps / Math.max(1, totalSteps)) * 0.28).toFixed(2));
            onPoliceAction({ type: 'prison_escape', escapeBonus: bonus });
          }}
        />
      )}
      {trialConversationStep && police.activeCase && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={trialConversationStep === 'counsel' ? 'Orientação da defesa antes do julgamento' : 'Declaração formal do réu'}
          data-testid="trial-conversation-panel"
          className="fixed inset-0 z-[110] flex items-center justify-center bg-black/85 p-3 backdrop-blur-sm"
        >
          <div className="w-full max-w-md overflow-hidden rounded-2xl border border-[#D4AF37]/45 bg-[#0D0A09] shadow-2xl">
            <div className="relative flex h-[250px] flex-col items-center justify-end overflow-hidden bg-[radial-gradient(ellipse_at_50%_22%,rgba(212,175,55,0.22),rgba(42,26,18,0.92)_54%,rgba(10,8,7,0.99)_100%)]">
              <AvatarPortrait
                avatar={trialConversationStep === 'counsel' ? effectiveLawyer?.avatar ?? DEFAULT_AVATAR : DEFAULT_AVATAR}
                age={trialConversationStep === 'counsel' ? effectiveLawyer?.age ?? 45 : 65}
                gender={trialConversationStep === 'counsel' ? effectiveLawyer?.gender ?? 'F' : 'M'}
                size={176}
                transparentBg
              />
              <div className="w-full border-t-2 border-[#D4AF37]/60 bg-gradient-to-b from-[#3A2115] to-[#1D100A] px-4 py-2 text-center">
                <p className="font-display text-base font-bold text-[#F3D878]">
                  {trialConversationStep === 'counsel'
                    ? effectiveLawyer?.name ?? 'Defensora Pública'
                    : 'Juiz do Tribunal'}
                </p>
                <p className="text-[11px] text-[#C8C3BA]">
                  {trialConversationStep === 'counsel' ? 'Orientação da defesa' : 'Declaração formal'}
                </p>
              </div>
            </div>
            <div className="space-y-3 border-t border-[#D4AF37]/35 bg-[#121013] p-4">
              {trialConversationStep === 'counsel' ? (
                <>
                  <p className="text-sm leading-relaxed text-[#F4F1EA]" data-testid="trial-sentence-estimate">
                    “Considerando as acusações e as provas disponíveis, a estimativa preliminar é de {sentenceEstimateLabel}. É apenas uma estimativa; a decisão cabe ao juiz.”
                  </p>
                  <button
                    type="button"
                    data-testid="trial-estimate-continue-btn"
                    onClick={() => setTrialConversationStep('plea')}
                    className="w-full rounded-lg bg-[#D4AF37] px-3 py-2.5 text-sm font-bold text-[#09090B] hover:bg-[#E2BE48]"
                  >
                    Ir à audiência
                  </button>
                </>
              ) : (
                <>
                  <p className="text-sm leading-relaxed text-[#F4F1EA]">
                    “Réu, antes de prosseguirmos, como se declara formalmente diante deste tribunal?”
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      data-testid="trial-plea-innocent-btn"
                      onClick={() => {
                        setTrialConversationStep(null);
                        onPoliceAction({ type: 'face_trial', plea: 'innocent' });
                      }}
                      className="rounded-lg border border-emerald-500/45 bg-emerald-950/45 px-3 py-2.5 text-sm font-bold text-emerald-100 hover:bg-emerald-900/60"
                    >
                      Inocente
                    </button>
                    <button
                      type="button"
                      data-testid="trial-plea-guilty-btn"
                      onClick={() => {
                        setTrialConversationStep(null);
                        onPoliceAction({ type: 'face_trial', plea: 'guilty' });
                      }}
                      className="rounded-lg border border-red-500/45 bg-red-950/45 px-3 py-2.5 text-sm font-bold text-red-100 hover:bg-red-900/60"
                    >
                      Culpado
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
