import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  Award,
  BookOpen,
  Clock,
  Crown,
  Eye,
  EyeOff,
  FileText,
  Flame,
  Lock,
  Pencil,
  Percent,
  Shield,
  Skull,
  Swords,
  User,
  UserPlus,
  X,
} from 'lucide-react';
import {
  ENVIRONMENT_IMAGES,
  MAFIA_RANKS,
  RANK_REQUIREMENTS,
  getOrgRankLabel,
  getOrgRankLadder,
} from '../../game/constants';
import {
  MIN_ORG_JOIN_REPUTATION,
  OrgHierarchySlotMember,
  PYRAMID_COMMAND_RANKS,
  formatCurrency,
  getEffectiveOrgLeader,
  getFatherOrgId,
  getMafiaTributeRate,
  getOrgHierarchyMembers,
  getOrgReputation,
} from '../../game/engine';
import { getOrganizationHistory } from '../../game/interactions';
import { playUiClick } from '../../game/sound';
import {
  GameState,
  KillMethodId,
  MafiaRank,
  Organization,
  RelationshipPerson,
} from '../../game/types';
import { AvatarPortrait } from '../AvatarPortrait';
import { KillMethodModal } from '../KillMethodModal';
import { MediaThumb } from '../MediaThumb';
import { OrgFlag } from '../OrgFlag';
import { SandboxOrgPanels } from '../sandbox/SandboxOrgPanels';

const PYRAMID_TIER_LAYOUT: Record<'Chefe' | 'Conselheiro' | 'Subchefe' | 'Caporegime', { widthClass: string; avatarSize: number }> = {
  Chefe: { widthClass: 'w-[58%] sm:w-[38%]', avatarSize: 38 },
  Conselheiro: { widthClass: 'w-[72%] sm:w-[54%]', avatarSize: 32 },
  Subchefe: { widthClass: 'w-[86%] sm:w-[70%]', avatarSize: 32 },
  Caporegime: { widthClass: 'w-full sm:w-[86%]', avatarSize: 30 },
};

interface OrganizacaoTabProps {
  state: GameState;
  onSelectLeader: (org: Organization, playerOrgRelation: number | null) => void;
  onSelectMember: (person: RelationshipPerson, orgName: string) => void;
  onOpenPlayerProfile: () => void;
  onOrgAction: (
    action:
      | { type: 'join'; orgId: string }
      | { type: 'mission'; missionId: string; minigameMultiplier?: number; suspicionMultiplier?: number }
      | { type: 'request_promotion' }
      | { type: 'challenge_leader' }
      | { type: 'rename_org'; newName: string }
      | {
          type: 'eliminate_member';
          slotKey: string;
          memberId: string;
          memberName: string;
          memberRank: MafiaRank;
          isLeader?: boolean;
          relationshipId?: string;
          killMethod?: KillMethodId;
        }
  ) => void;
  onMoleAction?: (
    action:
      | { type: 'investigate_mole' }
      | { type: 'interrogate_suspect'; suspectId: string }
      | { type: 'expel_suspect'; suspectId: string }
      | { type: 'eliminate_suspect'; suspectId: string }
  ) => void;
  onDiplomacyAction?: (action: {
    type: 'propose_truce' | 'form_alliance' | 'declare_war';
    targetOrgId: string;
  }) => void;
  onGangAction?: (
    action:
      | { type: 'found_gang'; name: string }
      | { type: 'recruit_member' }
      | { type: 'run_gang_op' }
      | { type: 'upgrade_gang' }
  ) => void;
}

export const OrganizacaoTab: React.FC<OrganizacaoTabProps> = ({
  state,
  onSelectLeader,
  onSelectMember,
  onOpenPlayerProfile,
  onOrgAction,
  onMoleAction,
  onDiplomacyAction,
  onGangAction,
}) => {
  const [expandedHistoryIds, setExpandedHistoryIds] = useState<Record<string, boolean>>({});
  const [expandedHierarchyIds, setExpandedHierarchyIds] = useState<Record<string, boolean>>({});
  const [selectedPyramidMember, setSelectedPyramidMember] = useState<{
    member: OrgHierarchySlotMember;
    org: Organization;
    isOwnOrg: boolean;
  } | null>(null);
  const [pendingKillTarget, setPendingKillTarget] = useState<OrgHierarchySlotMember | null>(null);
  const [showRenameModal, setShowRenameModal] = useState(false);
  const [renameDraft, setRenameDraft] = useState('');

  const toggleHistory = (orgId: string) => {
    setExpandedHistoryIds((prev) => ({ ...prev, [orgId]: !prev[orgId] }));
  };

  const toggleHierarchy = (key: string) => {
    playUiClick();
    setExpandedHierarchyIds((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const { character, membership, organizations, police } = state;
  const fatherOrgId = getFatherOrgId(state);
  const currentOrg = membership ? organizations.find((o) => o.id === membership.orgId) : null;
  const currentRankIdx = membership ? MAFIA_RANKS.indexOf(membership.rank) : -1;
  const currentRankLabel = membership ? getOrgRankLabel(membership.rank, membership.orgId) : '';
  const nextRank =
    currentRankIdx >= 0 && currentRankIdx < MAFIA_RANKS.length - 1
      ? MAFIA_RANKS[currentRankIdx + 1]
      : null;
  const nextRankLabel = nextRank && membership ? getOrgRankLabel(nextRank, membership.orgId) : null;
  const topRankLabel = membership ? getOrgRankLabel('Chefe', membership.orgId) : 'Chefe';
  const nextReq = nextRank ? RANK_REQUIREMENTS[nextRank] : null;
  const monthsInOrg = membership?.monthsInOrg ?? 0;

  const renderFamilyHierarchyPyramid = (targetOrg: Organization, compact = false) => {
    const isOwn = Boolean(membership && membership.orgId === targetOrg.id);
    const orgLadder = getOrgRankLadder(targetOrg.id);

    return (
      <div
        data-testid={`org-hierarchy-panel-${targetOrg.id}`}
        className={`rounded-xl border border-white/10 bg-gradient-to-b from-[#171513] via-[#131319] to-[#101015] ${
          compact ? 'p-3 space-y-2.5' : 'p-3.5 sm:p-4 space-y-3'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-[#E4E0D8] inline-flex items-center gap-1.5">
            <OrgFlag orgId={targetOrg.id} countryCode={targetOrg.countryCode} size="sm" />
            <span>Pirâmide da Cúpula · {targetOrg.name}</span>
          </span>
          {isOwn ? (
            <span className="font-mono-num text-[11px] text-[#D4AF37]">
              Sua Patente: {currentRankLabel} ({currentRankIdx + 1}/6)
            </span>
          ) : (
            <span className="text-[11px] text-[#9C978E]">
              Poder {targetOrg.power}/100 · {targetOrg.membersCount} membros
            </span>
          )}
        </div>

        <div
          data-testid={`org-hierarchy-pyramid-${targetOrg.id}`}
          className="flex flex-col items-center gap-1.5 sm:gap-2 pt-0.5"
        >
          {[...orgLadder]
            .reverse()
            .filter((step) => PYRAMID_COMMAND_RANKS.includes(step.rank))
            .map((step) => {
              const ladderIdx = MAFIA_RANKS.indexOf(step.rank);
              const isCurrent = isOwn && ladderIdx === currentRankIdx;
              const isPassed = isOwn && ladderIdx < currentRankIdx;
              const isApex = step.rank === 'Chefe';
              const tierLayout =
                PYRAMID_TIER_LAYOUT[
                  step.rank as 'Chefe' | 'Conselheiro' | 'Subchefe' | 'Caporegime'
                ];
              const members = getOrgHierarchyMembers(state, targetOrg, step.rank);

              return (
                <div
                  key={`${targetOrg.id}-${step.rank}`}
                  data-testid={`pyramid-tier-${targetOrg.id}-${step.rank}`}
                  className={`${compact ? 'w-full' : tierLayout.widthClass} rounded-xl border px-2.5 py-2 transition-all flex flex-col items-center gap-1.5 ${
                    isCurrent
                      ? 'border-[#D4AF37]/80 bg-gradient-to-r from-[#241D0F] via-[#2C2311] to-[#241D0F] shadow-[0_0_18px_rgba(212,175,55,0.16)]'
                      : isApex
                      ? 'border-[#991B1B]/60 bg-gradient-to-r from-[#1E1013] via-[#281317] to-[#1E1013]'
                      : isPassed
                      ? 'border-emerald-800/45 bg-[#101A15]/85'
                      : 'border-white/10 bg-[#14141B]/90'
                  }`}
                >
                  <div className="w-full flex items-center justify-between gap-2 text-[10px] sm:text-[11px] leading-tight">
                    <span
                      className={`font-mono-num font-bold shrink-0 ${
                        isCurrent
                          ? 'text-[#F7DC7F]'
                          : isApex
                          ? 'text-red-300'
                          : isPassed
                          ? 'text-emerald-400'
                          : 'text-[#8E8A82]'
                      }`}
                    >
                      {ladderIdx + 1}º
                    </span>
                    <span
                      className={`font-semibold text-center break-words ${
                        isCurrent
                          ? 'text-[#F7DC7F]'
                          : isApex
                          ? 'text-[#F4F1EA]'
                          : isPassed
                          ? 'text-emerald-200'
                          : 'text-[#C5C0B8]'
                      }`}
                    >
                      {step.label}
                    </span>
                    <span className="font-mono-num text-[9px] sm:text-[10px] text-[#8E8A82] shrink-0">
                      {isCurrent ? 'Você' : `${members.length}×`}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
                    {members.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        data-testid={
                          m.isPlayer
                            ? `pyramid-member-player-${step.rank}`
                            : `pyramid-member-btn-${step.rank}`
                        }
                        onClick={() => {
                          playUiClick();
                          if (m.isPlayer) {
                            onOpenPlayerProfile();
                          } else {
                            setSelectedPyramidMember({
                              member: m,
                              org: targetOrg,
                              isOwnOrg: isOwn,
                            });
                          }
                        }}
                        title={
                          m.isPlayer
                            ? `${m.name} (Você) — Abrir sua ficha`
                            : `${m.name} (${m.rankLabel}) — Clique para ver opções`
                        }
                        aria-label={
                          m.isPlayer
                            ? `Abrir sua ficha (${m.name})`
                            : `Opções de ${m.name} (${m.rankLabel})`
                        }
                        className="btn-tactile group flex flex-col items-center gap-0.5 rounded-lg px-1 py-0.5 hover:bg-white/8 cursor-pointer focus-visible:outline-1 focus-visible:outline-[#D4AF37]"
                      >
                        <div
                          className={`rounded-full overflow-hidden p-[1.5px] transition-transform group-hover:scale-105 ${
                            m.isPlayer
                              ? 'bg-gradient-to-b from-[#F5D673] to-[#B08A1E] shadow-[0_0_10px_rgba(212,175,55,0.45)]'
                              : m.isLeader
                              ? 'bg-gradient-to-b from-[#DC2626] to-[#7F1D1D]'
                              : 'bg-white/20 group-hover:bg-[#D4AF37]/70'
                          }`}
                        >
                          <AvatarPortrait
                            avatar={m.avatar}
                            age={m.age}
                            gender={m.person?.gender || 'M'}
                            size={compact ? Math.max(26, tierLayout.avatarSize - 4) : tierLayout.avatarSize}
                            className="rounded-full"
                          />
                        </div>
                        {m.isPlayer && (
                          <span className="text-[9px] font-bold uppercase tracking-wider text-[#F7DC7F] leading-none">
                            Você
                          </span>
                        )}
                        {!m.isPlayer && m.isLeader && (
                          <span className="text-[9px] font-medium text-[#E4E0D8] text-center leading-tight break-words">
                            {m.name}
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
        </div>

        <p className="text-[10px] text-[#8E8A82] text-center">
          {isOwn
            ? 'Toque no retrato de qualquer líder ou oficial na pirâmide para abrir sua Ficha Completa ou ordenar uma ação.'
            : 'Toque em qualquer integrante desta família para consultar sua Ficha Completa.'}
        </p>
      </div>
    );
  };

  if (character.age < 18) {
    return (
      <div className="rounded-xl border border-white/10 bg-[#121216] p-8 text-center space-y-2">
        <Shield className="w-8 h-8 text-[#D4AF37] mx-auto" />
        <h2 className="font-display text-[clamp(1rem,4vw,1.25rem)] font-bold text-[#F4F1EA] whitespace-nowrap">
          Famílias da Máfia (A partir de 18 anos)
        </h2>
        <p className="text-sm text-[#A6A199] max-w-md mx-auto">
          As famílias criminosas apenas recrutam e negociam com adultos a partir de 18 anos. Avance no tempo e fortaleça seus atributos.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {police.imprisoned && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-700/50 bg-[#1D160F] p-4 text-xs sm:text-sm text-amber-200">
          <Lock className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div>
            <strong>Cumprindo Pena:</strong> Missões externas e promoções ficam bloqueadas enquanto você estiver preso. Utilize a aba <strong>Jurídico</strong> para operar de dentro da cela.
          </div>
        </div>
      )}

      {/* Current Organization Command Panel */}
      {currentOrg && membership && (
        <section className="rounded-xl border border-[#D4AF37]/35 bg-[#121216] overflow-hidden">
          <div className="relative min-h-[152px] sm:min-h-[164px] flex items-end overflow-hidden border-b border-white/10">
            <MediaThumb
              src={ENVIRONMENT_IMAGES.titleOffice}
              alt={currentOrg.name}
              kind="business"
              className="absolute inset-0 w-full h-full opacity-55"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#121216] via-[#121216]/75 to-transparent" />
            <div className="relative z-10 w-full pt-10 sm:pt-12 pb-4 px-4 sm:px-6 flex flex-col sm:flex-row sm:items-end justify-between gap-2.5">
              <div className="min-w-0">
                <div
                  data-testid="active-affiliation-label"
                  className="text-xs text-[#D4AF37] font-medium"
                >
                  Afiliação Ativa
                </div>
                <div className="flex flex-wrap items-center gap-2 mt-0.5">
                  <h2
                    data-testid="active-org-name"
                    className="font-display text-[clamp(1rem,4vw,1.45rem)] font-bold text-[#F4F1EA] flex items-center gap-2 min-w-0"
                  >
                    <OrgFlag orgId={currentOrg.id} countryCode={currentOrg.countryCode} size="md" />
                    <span className="break-words">{currentOrg.name}</span>
                  </h2>
                  {membership.rank === 'Chefe' && !police.imprisoned && (
                    <button
                      type="button"
                      data-testid="rename-org-btn"
                      onClick={() => {
                        playUiClick();
                        setRenameDraft(currentOrg.name);
                        setShowRenameModal(true);
                      }}
                      className="btn-tactile inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#D4AF37]/50 bg-[#221C10]/90 hover:bg-[#2E2514] text-[#F7DC7F] text-[11px] font-semibold cursor-pointer shrink-0"
                    >
                      <Pencil className="w-3 h-3 shrink-0" />
                      <span>Renomear</span>
                    </button>
                  )}
                </div>
              </div>
              <div className="text-left sm:text-right shrink-0 space-y-0.5">
                <div className="text-xs text-[#A6A199]">
                  Cargo: <strong data-testid="active-org-rank-label" className="text-[#D4AF37]">{currentRankLabel}</strong> ·{' '}
                  <span className="font-mono-num text-[#E4E0D8]">{monthsInOrg} meses na família</span>
                </div>
                <div className="font-mono-num text-xs text-[#C5C0B8]">
                  {membership.missionsCompleted} missões · Reputação {character.attributes.reputacao}/100 ·{' '}
                  <span className="text-emerald-400">+{formatCurrency(RANK_REQUIREMENTS[membership.rank].stipend)}/ano</span>
                </div>
              </div>
            </div>
          </div>

          <div className="p-5 sm:p-6 space-y-5">
            <div className="text-xs text-[#A6A199] flex flex-wrap items-center justify-between gap-2">
              {(() => {
                const effLeader = getEffectiveOrgLeader(currentOrg, state);
                return (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span>Líder:</span>
                    <button
                      type="button"
                      data-testid="active-org-leader-btn"
                      onClick={() =>
                        effLeader.isPlayer ? onOpenPlayerProfile() : onSelectLeader(currentOrg, null)
                      }
                      className="inline-flex items-center gap-1 font-semibold text-[#F4F1EA] underline decoration-[#D4AF37]/50 hover:text-[#D4AF37] cursor-pointer"
                    >
                      <User className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                      <span>{effLeader.isPlayer ? `${effLeader.name} (Você)` : effLeader.name}</span>
                    </button>
                    <span>· Sede: {currentOrg.territory} · Membros: {currentOrg.membersCount}</span>
                  </div>
                );
              })()}
              {(() => {
                const tributePct = Math.round(getMafiaTributeRate(state) * 100);
                return (
                  <span
                    data-testid="mafia-tribute-badge"
                    className={`inline-flex items-center gap-1 font-mono-num text-[11px] font-semibold ${
                      tributePct > 0 ? 'text-red-400' : 'text-emerald-400'
                    }`}
                  >
                    <Percent className="w-3 h-3 shrink-0" />
                    {tributePct > 0
                      ? `Tributo da Máfia: ${tributePct}% dos lucros`
                      : `Tributo da Máfia: Isento (${topRankLabel})`}
                  </span>
                );
              })()}
            </div>


            {currentRankIdx >= 2 && (
              <div className="flex items-start gap-2.5 rounded-lg border border-[#991B1B]/50 bg-[#1E1013] p-3 text-xs text-red-200">
                <AlertTriangle className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
                <span>
                  <strong>Atenção de Cúpula:</strong> Cargos elevados ({currentRankLabel}) atraem escutas e investigações federais contínuas. Uma profissão superior como fachada ajuda a reduzir o risco.
                </span>
              </div>
            )}

            {/* Barra de Notoriedade Discreta (lucros e atividades ilegais pela máfia) */}
            {(() => {
              const notoriety = Math.max(0, Math.min(100, membership.notoriety ?? 0));
              const totalProfit = membership.totalMafiaProfit ?? 0;

              return (
                <div
                  data-testid="mafia-notoriety-bar"
                  className="rounded-lg border border-white/8 bg-[#15151B]/75 px-3.5 py-2.5 space-y-1.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs">
                    <span className="inline-flex items-center gap-1.5 text-[#E4E0D8] font-medium">
                      <Flame className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                      <span>Notoriedade</span>
                      <span className="text-[11px] text-[#8E8A82]">
                        · {nextRankLabel ? `Próximo: ${nextRankLabel}` : topRankLabel}
                      </span>
                    </span>
                    <span className="font-mono-num text-[11px] text-[#D4AF37] font-semibold">
                      {notoriety}/100
                    </span>
                  </div>

                  <div className="h-1.5 rounded-full bg-white/8 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#991B1B] via-[#C2410C] to-[#D4AF37] transition-all duration-500"
                      style={{ width: `${Math.max(2, notoriety)}%` }}
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#8E8A82]">
                    <span>Medida pelos lucros e operações ilegais em nome da família</span>
                    {totalProfit > 0 && (
                      <span className="font-mono-num text-emerald-400">
                        Lucros gerados: {formatCurrency(totalProfit)}
                      </span>
                    )}
                  </div>
                </div>
              );
            })()}

            {/* Promotion Controls (operações criminosas da família movidas para Atividades → Crimes) */}
            {!police.imprisoned && (
              <div className="space-y-4">
                <div className="space-y-3 pt-3 border-t border-white/8">
                  {nextRank && nextRankLabel && nextReq && nextRank !== 'Chefe' && (
                    <div className="space-y-2.5">
                      <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#D4AF37]">
                        <Clock className="w-3.5 h-3.5 shrink-0" />
                        <span>Requisitos para promoção a {nextRankLabel}</span>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                        {[
                          {
                            label: 'Tempo na Família',
                            cur: monthsInOrg,
                            req: nextReq.minMonthsInOrg,
                            suffix: ' meses',
                          },
                          {
                            label: 'Reputação',
                            cur: character.attributes.reputacao,
                            req: nextReq.minReputacao,
                            suffix: '',
                          },
                          {
                            label: 'Notoriedade',
                            cur: membership.notoriety ?? 0,
                            req: nextReq.minNotoriety,
                            suffix: '',
                          },
                          {
                            label: 'Missões',
                            cur: membership.missionsCompleted,
                            req: nextReq.minMissions,
                            suffix: '',
                          },
                        ].map((item) => {
                          const met = item.cur >= item.req;
                          const pct = item.req > 0 ? Math.min(100, Math.round((item.cur / item.req) * 100)) : 100;
                          return (
                            <div
                              key={item.label}
                              className={`rounded-lg border p-3 space-y-1.5 ${
                                met
                                  ? 'border-emerald-700/50 bg-[#111C16]'
                                  : 'border-white/8 bg-[#16161C]'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-1 text-[11px]">
                                <span className="text-[#9C978E]">{item.label}</span>
                                <span
                                  className={`font-mono-num font-bold ${
                                    met ? 'text-emerald-400' : 'text-[#F4F1EA]'
                                  }`}
                                >
                                  {item.cur}/{item.req}{item.suffix}
                                </span>
                              </div>
                              <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                                <div
                                  className={`h-full rounded-full transition-all ${
                                    met ? 'bg-emerald-500' : 'bg-[#D4AF37]'
                                  }`}
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {membership.rank !== 'Chefe' && (
                    <div className="space-y-2">
                      <div
                        className={`grid gap-3 ${
                          nextRank && nextRank !== 'Chefe'
                            ? 'grid-cols-1 sm:grid-cols-2'
                            : 'grid-cols-1'
                        }`}
                      >
                        {nextRank && nextRankLabel && nextRank !== 'Chefe' && (
                          <button
                            type="button"
                            data-testid="request-promotion-btn"
                            onClick={() => onOrgAction({ type: 'request_promotion' })}
                            className="btn-tactile inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#D4AF37] hover:bg-[#E2BE48] text-[#09090B] text-xs font-bold cursor-pointer text-center"
                          >
                            <Award className="w-4 h-4 shrink-0" />
                            <span>Solicitar Promoção para {nextRankLabel}</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => onOrgAction({ type: 'challenge_leader' })}
                          className="btn-tactile inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#991B1B] hover:bg-[#B91C1C] text-[#F4F1EA] text-xs font-bold cursor-pointer text-center"
                        >
                          <Swords className="w-4 h-4 shrink-0" />
                          <span>Disputar Liderança da Família</span>
                        </button>
                      </div>
                      {nextRank && nextRank !== 'Chefe' && (
                        <p className="text-[11px] text-[#9C978E]">
                          Aviso: solicitar promoção sem cumprir todos os requisitos gera recusa da cúpula e reduz Reputação e Notoriedade.
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
            {/* Hierarquia exclusiva dentro do painel da sua Família (inativa por padrão) */}
            <div className="pt-3 border-t border-white/8 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#E4E0D8] inline-flex items-center gap-1.5">
                  <Crown className="w-4 h-4 text-[#D4AF37] shrink-0" />
                  <span>Hierarquia de {currentOrg.name}</span>
                </span>
                <button
                  type="button"
                  data-testid="toggle-hierarchy-btn"
                  aria-pressed={Boolean(expandedHierarchyIds[`own-${currentOrg.id}`])}
                  onClick={() => toggleHierarchy(`own-${currentOrg.id}`)}
                  className={`btn-tactile inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition-colors shrink-0 ${
                    expandedHierarchyIds[`own-${currentOrg.id}`]
                      ? 'border-[#D4AF37]/65 bg-[#241E10] text-[#F7DC7F] hover:bg-[#2F2714]'
                      : 'border-white/15 bg-[#18181F] text-[#D6D2CA] hover:border-[#D4AF37]/45 hover:text-[#F4F1EA]'
                  }`}
                >
                  {expandedHierarchyIds[`own-${currentOrg.id}`] ? (
                    <>
                      <EyeOff className="w-3.5 h-3.5 shrink-0" />
                      <span>Ocultar Hierarquia</span>
                    </>
                  ) : (
                    <>
                      <Eye className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                      <span>Exibir Hierarquia</span>
                    </>
                  )}
                </button>
              </div>

              {expandedHierarchyIds[`own-${currentOrg.id}`] &&
                renderFamilyHierarchyPyramid(currentOrg, false)}
            </div>
          </div>
        </section>
      )}

      {/* Sandbox Expansion: Mole Investigation (X-9), Diplomacy & Wars OR Own Street Gang */}
      <SandboxOrgPanels
        state={state}
        onMoleAction={(act) => onMoleAction?.(act)}
        onDiplomacyAction={(act) => onDiplomacyAction?.(act)}
        onGangAction={(act) => onGangAction?.(act)}
      />

      {/* Directory of All Organizations (Click any leader for complete character sheet) */}
      <section className="space-y-3">
        <h3 className="font-display text-[clamp(0.95rem,3.6vw,1.15rem)] font-bold text-[#F4F1EA]">
          Famílias da Máfia
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 items-start gap-4">
          {organizations.map((org) => {
            const isMine = membership?.orgId === org.id;
            const relScore = currentOrg && !isMine ? currentOrg.relations[org.id] ?? 0 : null;
            const playerOrgRep = getOrgReputation(state, org.id);
            const canJoinOrg = playerOrgRep >= MIN_ORG_JOIN_REPUTATION;
            const hasFamilyTie = fatherOrgId === org.id;
            const effectiveLeader = getEffectiveOrgLeader(org, state);
            return (
              <div
                key={org.id}
                className={`rounded-xl border p-5 space-y-3 ${
                  isMine ? 'border-[#D4AF37]/60 bg-[#171510]' : 'border-white/10 bg-[#121216]'
                }`}
              >
                <button
                  type="button"
                  onClick={() =>
                    effectiveLeader.isPlayer
                      ? onOpenPlayerProfile()
                      : onSelectLeader(org, relScore)
                  }
                  aria-label={`Ver ficha completa de ${effectiveLeader.name}`}
                  title="Clique para abrir a ficha completa do líder"
                  className="w-full flex items-start justify-between gap-3 text-left rounded-lg p-1.5 -m-1.5 hover:bg-white/5 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <AvatarPortrait
                      avatar={effectiveLeader.avatar}
                      age={effectiveLeader.age}
                      size={52}
                      className="shrink-0 ring-1 ring-[#D4AF37]/30"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 min-w-0">
                        <OrgFlag orgId={org.id} countryCode={org.countryCode} size="sm" />
                        <h4 className="font-display text-[15px] sm:text-base font-bold text-[#F4F1EA] leading-tight break-words min-w-0">
                          {org.name}
                        </h4>
                      </div>
                      {hasFamilyTie && (
                        <span className="inline-block mt-1 text-[10px] font-semibold px-2 py-0.5 rounded border border-[#D4AF37]/40 bg-[#D4AF37]/15 text-[#D4AF37]">
                          Vínculo Familiar
                        </span>
                      )}
                      <div className="text-xs text-[#A6A199] mt-0.5 leading-snug break-words">
                        Líder:{' '}
                        <span className="text-[#E4E0D8] font-medium">
                          {effectiveLeader.isPlayer ? `${effectiveLeader.name} (Você)` : effectiveLeader.name}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right font-mono-num text-xs shrink-0">
                    <div className="text-[#D4AF37]">Poder {org.power}</div>
                    <div className="text-[#9C978E]">Reputação {org.reputation}</div>
                  </div>
                </button>

                <p className="text-xs text-[#C5C0B8] leading-relaxed">{org.specialty}</p>

                {/* Player's Reputation with this Organization (50% required to join) */}
                <div className="rounded-lg border border-white/10 bg-[#0E0E13] p-2.5 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-[#B5B0A8]">
                      Sua Reputação com a Família (Mínimo {MIN_ORG_JOIN_REPUTATION}%)
                    </span>
                    <span
                      data-testid={`org-card-rep-${org.id}`}
                      className={`font-mono-num font-bold ${
                        canJoinOrg ? 'text-emerald-400' : 'text-[#D4AF37]'
                      }`}
                    >
                      {playerOrgRep}% / {MIN_ORG_JOIN_REPUTATION}%
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-black/50 overflow-hidden">
                    <div
                      className={`h-full transition-all ${
                        canJoinOrg ? 'bg-emerald-500' : 'bg-[#D4AF37]'
                      }`}
                      style={{ width: `${Math.min(100, playerOrgRep)}%` }}
                    />
                  </div>
                </div>

                <div className="text-xs text-[#9C978E]">
                  {org.membersCount} membros
                  {relScore !== null && (
                    <>
                      {' · '}
                      Relação:{' '}
                      <span className={relScore >= 0 ? 'text-emerald-400' : 'text-red-400'}>
                        {relScore >= 15 ? 'Aliada' : relScore <= -20 ? 'Hostil' : 'Neutra'} ({relScore})
                      </span>
                    </>
                  )}
                </div>

                {expandedHistoryIds[org.id] && (() => {
                  const history = getOrganizationHistory(org, character.birthCity);
                  return (
                    <div
                      data-testid={`org-history-panel-${org.id}`}
                      className="rounded-lg border border-[#D4AF37]/30 bg-[#0D0D12] p-4 space-y-2.5 text-xs leading-relaxed"
                    >
                      <div className="font-display text-sm font-bold text-[#D4AF37]">
                        {history.headline}
                      </div>
                      <div className="space-y-1">
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-[#9C978E]">
                          Origem Italiana &amp; Chegada
                        </div>
                        <p className="text-[#D6D2CA]">{history.arrivalBrazil}</p>
                      </div>
                      <div className="space-y-1">
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-[#9C978E]">
                          Raízes em {character.birthCity}
                        </div>
                        <p className="text-[#D6D2CA]">{history.cityRoots}</p>
                      </div>
                      <p className="text-[11px] text-[#A6A199] italic border-t border-white/8 pt-2">
                        {history.currentEra}
                      </p>
                    </div>
                  );
                })()}

                {expandedHierarchyIds[org.id] && renderFamilyHierarchyPyramid(org, true)}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-white/8 text-xs">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      data-testid={`toggle-history-${org.id}`}
                      onClick={() => toggleHistory(org.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border transition-colors cursor-pointer whitespace-nowrap font-medium ${
                        expandedHistoryIds[org.id]
                          ? 'border-[#D4AF37]/50 bg-[#1F1B12] text-[#D4AF37] hover:bg-[#292316]'
                          : 'border-white/15 bg-[#18181F] text-[#D6D2CA] hover:border-[#D4AF37]/45 hover:text-[#F4F1EA]'
                      }`}
                    >
                      {expandedHistoryIds[org.id] ? (
                        <>
                          <EyeOff className="w-3.5 h-3.5 shrink-0" />
                          <span>Ocultar História</span>
                        </>
                      ) : (
                        <>
                          <BookOpen className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                          <span>Ler História</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      data-testid={`view-org-hierarchy-${org.id}`}
                      aria-pressed={Boolean(expandedHierarchyIds[org.id])}
                      onClick={() => toggleHierarchy(org.id)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border transition-colors cursor-pointer whitespace-nowrap font-medium ${
                        expandedHierarchyIds[org.id]
                          ? 'border-[#D4AF37]/60 bg-[#241E10] text-[#F7DC7F] hover:bg-[#2E2614]'
                          : 'border-white/15 bg-[#18181F] text-[#D6D2CA] hover:border-[#D4AF37]/45 hover:text-[#F4F1EA]'
                      }`}
                    >
                      {expandedHierarchyIds[org.id] ? (
                        <>
                          <EyeOff className="w-3.5 h-3.5 shrink-0" />
                          <span>Ocultar Hierarquia</span>
                        </>
                      ) : (
                        <>
                          <Crown className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                          <span>Exibir Hierarquia</span>
                        </>
                      )}
                    </button>
                  </div>

                  {!membership ? (
                    (() => {
                      const lockedByFather = Boolean(fatherOrgId && fatherOrgId !== org.id);
                      return (
                        <button
                          type="button"
                          data-testid={`join-org-btn-${org.id}`}
                          disabled={police.imprisoned || !canJoinOrg || lockedByFather}
                          onClick={() => onOrgAction({ type: 'join', orgId: org.id })}
                          className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg font-semibold whitespace-nowrap ${
                            !police.imprisoned && canJoinOrg && !lockedByFather
                              ? 'bg-[#991B1B] hover:bg-[#B91C1C] text-[#F4F1EA] cursor-pointer'
                              : 'bg-[#1D1D24] border border-white/10 text-[#8E8A82] cursor-not-allowed'
                          }`}
                        >
                          {lockedByFather ? (
                            <>
                              <Lock className="w-3.5 h-3.5 shrink-0" />
                              <span>Exclusivo à Família do Pai</span>
                            </>
                          ) : canJoinOrg ? (
                            <>
                              <UserPlus className="w-4 h-4 shrink-0" />
                              <span>Ingressar ({playerOrgRep}%)</span>
                            </>
                          ) : (
                            <>
                              <Lock className="w-3.5 h-3.5 shrink-0" />
                              <span>
                                Requer {MIN_ORG_JOIN_REPUTATION}% de Reputação ({playerOrgRep}%)
                              </span>
                            </>
                          )}
                        </button>
                      );
                    })()
                  ) : isMine ? (
                    <span className="text-[#D4AF37] font-semibold">Sua Família</span>
                  ) : (
                    <span className="text-[11px] text-[#8E8A82]">Família Rival</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {showRenameModal &&
        currentOrg &&
        membership?.rank === 'Chefe' &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="rename-org-modal-title"
            data-testid="rename-org-modal"
            onClick={() => setShowRenameModal(false)}
            className="animate-backdrop-in fixed inset-0 z-[80] bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="animate-modal-pop w-full max-w-sm rounded-2xl border border-[#D4AF37]/45 noir-surface shadow-2xl overflow-hidden"
            >
              <div className="h-px w-full noir-gold-hairline" />
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const cleaned = renameDraft.replace(/\s+/g, ' ').trim();
                  if (cleaned.length < 3) return;
                  setShowRenameModal(false);
                  onOrgAction({ type: 'rename_org', newName: cleaned });
                }}
                className="p-4 space-y-3.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-[#D4AF37]">
                      Prerrogativa de {topRankLabel}
                    </div>
                    <h3
                      id="rename-org-modal-title"
                      className="font-display text-base font-bold text-[#F4F1EA] mt-0.5"
                    >
                      Renomear Família
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowRenameModal(false)}
                    aria-label="Fechar janela de renomear família"
                    className="p-1.5 rounded-lg text-[#9C978E] hover:text-[#F4F1EA] hover:bg-white/5 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="rename-org-input" className="text-xs text-[#C5C0B8] block">
                    Novo nome da família
                  </label>
                  <input
                    id="rename-org-input"
                    data-testid="rename-org-input"
                    type="text"
                    maxLength={36}
                    value={renameDraft}
                    onChange={(e) => setRenameDraft(e.target.value)}
                    placeholder="Exemplo: Família Corleone"
                    autoFocus
                    className="w-full rounded-xl border border-white/15 bg-[#0E0E13] px-3 py-2.5 text-sm text-[#F4F1EA] placeholder:text-[#6E6A63] focus:outline-none focus:border-[#D4AF37]"
                  />
                  <div className="flex items-center justify-between text-[10px] text-[#8E8A82]">
                    <span>Entre 3 e 36 caracteres</span>
                    <span className="font-mono-num">{renameDraft.trim().length}/36</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setShowRenameModal(false)}
                    className="btn-tactile py-2.5 rounded-xl border border-white/12 bg-[#18181F] hover:bg-[#22222B] text-xs font-semibold text-[#C5C0B8] cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    data-testid="rename-org-submit-btn"
                    disabled={renameDraft.trim().length < 3 || renameDraft.trim() === currentOrg.name}
                    className="btn-tactile py-2.5 rounded-xl bg-[#D4AF37] hover:bg-[#E2BE48] disabled:opacity-45 disabled:cursor-not-allowed text-[#09090B] text-xs font-bold cursor-pointer"
                  >
                    Salvar Nome
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}

      {selectedPyramidMember &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="pyramid-member-menu-title"
            data-testid="pyramid-member-menu"
            onClick={() => setSelectedPyramidMember(null)}
            className="animate-backdrop-in fixed inset-0 z-[80] bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="animate-modal-pop w-full max-w-xs rounded-2xl border border-[#D4AF37]/45 noir-surface shadow-2xl overflow-hidden"
            >
              <div className="h-px w-full noir-gold-hairline" />
              <div className="p-4 space-y-3.5">
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="rounded-full p-[1.5px] bg-gradient-to-b from-[#D4AF37] to-[#8C6D1A] shrink-0">
                      <AvatarPortrait
                        avatar={selectedPyramidMember.member.avatar}
                        age={selectedPyramidMember.member.age}
                        gender={selectedPyramidMember.member.person?.gender || 'M'}
                        size={48}
                        className="rounded-full"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[11px] font-semibold text-[#D4AF37] break-words">
                        {selectedPyramidMember.member.rankLabel}
                      </div>
                      <h3
                        id="pyramid-member-menu-title"
                        className="font-display text-sm sm:text-base font-bold text-[#F4F1EA] leading-tight break-words"
                      >
                        {selectedPyramidMember.member.name}
                      </h3>
                      <div className="text-[11px] text-[#9C978E] break-words">
                        {selectedPyramidMember.member.age} anos · {selectedPyramidMember.org.name}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedPyramidMember(null)}
                    aria-label="Fechar opções do integrante"
                    className="p-1.5 rounded-lg text-[#9C978E] hover:text-[#F4F1EA] hover:bg-white/5 cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-2">
                  <button
                    type="button"
                    data-testid="pyramid-member-sheet-btn"
                    onClick={() => {
                      const sel = selectedPyramidMember;
                      setSelectedPyramidMember(null);
                      if (sel.member.isLeader) {
                        const relScore =
                          currentOrg && !sel.isOwnOrg
                            ? currentOrg.relations[sel.org.id] ?? 0
                            : null;
                        onSelectLeader(sel.org, relScore);
                      } else if (sel.member.person) {
                        onSelectMember(sel.member.person, sel.org.name);
                      }
                    }}
                    className="btn-tactile w-full inline-flex items-center justify-center gap-2 py-2.5 px-3.5 rounded-xl border border-[#D4AF37]/45 bg-[#1D1910] hover:bg-[#292214] text-[#F7DC7F] text-xs font-bold cursor-pointer"
                  >
                    <FileText className="w-4 h-4 shrink-0" />
                    <span>Ficha Completa</span>
                  </button>

                  {selectedPyramidMember.isOwnOrg && (
                    <button
                      type="button"
                      data-testid="pyramid-member-kill-btn"
                      disabled={police.imprisoned}
                      onClick={() => {
                        const target = selectedPyramidMember.member;
                        setSelectedPyramidMember(null);
                        setPendingKillTarget(target);
                      }}
                      className="btn-tactile w-full inline-flex items-center justify-center gap-2 py-2.5 px-3.5 rounded-xl border border-red-700/60 bg-gradient-to-r from-[#991B1B] to-[#7F1D1D] hover:from-[#B91C1C] hover:to-[#991B1B] disabled:opacity-45 disabled:cursor-not-allowed text-[#F4F1EA] text-xs font-bold cursor-pointer"
                    >
                      <Skull className="w-4 h-4 shrink-0" />
                      <span>{police.imprisoned ? 'Apagá-lo (Preso)' : 'Apagá-lo (Risco Extremo)'}</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}

      {pendingKillTarget && currentOrg && (
        <KillMethodModal
          targetName={pendingKillTarget.name}
          targetSubtitle={`${pendingKillTarget.rankLabel} · ${currentOrg.name}`}
          isFamilyMember={true}
          availableFunds={state.finances.cash + state.finances.bankBalance}
          onClose={() => setPendingKillTarget(null)}
          onConfirm={(killMethod) => {
            const target = pendingKillTarget;
            setPendingKillTarget(null);
            onOrgAction({
              type: 'eliminate_member',
              slotKey: target.slotKey,
              memberId: target.id,
              memberName: target.name,
              memberRank: target.rank,
              isLeader: target.isLeader,
              relationshipId: target.relationshipId,
              killMethod,
            });
          }}
        />
      )}
    </div>
  );
};
