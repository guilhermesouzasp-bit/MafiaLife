import React from 'react';
import { Briefcase, Crown, Lock, MapPin, Shield, Users } from 'lucide-react';
import { MIN_ORG_JOIN_REPUTATION } from '../game/engine';
import { Organization } from '../game/types';
import { AvatarPortrait } from './AvatarPortrait';
import { OrgFlag } from './OrgFlag';

interface MafiaChoiceModalProps {
  organizations: Organization[];
  orgReputations?: Record<string, number>;
  fatherOrgId?: string;
  onChoose: (orgId: string) => void;
}

export const MafiaChoiceModal: React.FC<MafiaChoiceModalProps> = ({
  organizations,
  orgReputations,
  fatherOrgId,
  onChoose,
}) => {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-black/88 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mafia-choice-title"
      data-testid="mafia-choice-modal"
    >
      <div className="w-full max-w-2xl max-h-[94dvh] flex flex-col overflow-hidden rounded-xl border border-[#D4AF37]/50 bg-[#121216] shadow-2xl">
        {/* Compact Mobile-First Header */}
        <div className="shrink-0 px-3.5 py-3 sm:px-5 sm:py-4 border-b border-white/10 bg-[#15151B] space-y-1">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#D4AF37]">
            <Crown className="w-3.5 h-3.5 shrink-0" />
            <span>18 Anos · Escolha seu Caminho</span>
          </div>
          <h2
            id="mafia-choice-title"
            className="font-display text-base sm:text-xl font-bold text-[#F4F1EA] leading-tight"
          >
            Família da Máfia ou Vida Civil
          </h2>
          <p className="text-[11px] sm:text-xs text-[#B5B0A8] leading-snug">
            Para ingressar em uma família é necessário{' '}
            <span className="text-[#D4AF37] font-semibold">{MIN_ORG_JOIN_REPUTATION}% de reputação</span>{' '}
            com ela.
          </p>
        </div>

        {/* Full-Height Scrollable Organization Cards */}
        <div className="flex-1 min-h-0 overflow-y-auto px-3 py-3 sm:px-5 sm:py-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {organizations.map((org) => {
              const playerOrgRep = Math.min(100, Math.max(0, orgReputations?.[org.id] ?? 0));
              const hasFamilyTie = fatherOrgId === org.id;
              const lockedByFather = Boolean(fatherOrgId && !hasFamilyTie);
              const canJoin = !lockedByFather && playerOrgRep >= MIN_ORG_JOIN_REPUTATION;

              return (
                <div
                  key={org.id}
                  data-testid={`mafia-choice-card-${org.id}`}
                  className={`rounded-xl border transition-colors p-3 sm:p-3.5 flex flex-col justify-between gap-2.5 ${
                    canJoin
                      ? 'border-[#D4AF37]/60 bg-[#18171D]'
                      : 'border-white/12 bg-[#14141A]'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center gap-2.5">
                      <AvatarPortrait
                        avatar={org.leaderAvatar}
                        age={52}
                        size={44}
                        className="shrink-0 ring-1 ring-[#D4AF37]/35"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <OrgFlag orgId={org.id} countryCode={org.countryCode} size="sm" />
                          <h3 className="font-display text-sm font-bold text-[#F4F1EA] leading-tight break-words min-w-0">
                            {org.name}
                          </h3>
                        </div>
                        <div className="text-[11px] text-[#A6A199] leading-tight mt-0.5 break-words">
                          Líder: <span className="text-[#E4E0D8] font-medium">{org.leader}</span>
                        </div>
                        {hasFamilyTie && (
                          <span className="inline-block mt-1 text-[10px] font-semibold px-1.5 py-0.5 rounded border border-[#D4AF37]/40 bg-[#D4AF37]/15 text-[#D4AF37]">
                            Vínculo Familiar
                          </span>
                        )}
                      </div>
                    </div>

                    <p className="text-[11px] text-[#C5C0B8] leading-snug">{org.specialty}</p>

                    {/* Player's Reputation Bar */}
                    <div className="rounded-lg border border-white/10 bg-[#101015] px-2.5 py-2 space-y-1">
                      <div className="flex items-center justify-between text-[11px] gap-2">
                        <span className="text-[#B5B0A8]">Reputação</span>
                        <span
                          data-testid={`mafia-choice-rep-${org.id}`}
                          className={`font-mono-num font-bold ${
                            canJoin ? 'text-emerald-400' : 'text-[#D4AF37]'
                          }`}
                        >
                          {playerOrgRep}% / {MIN_ORG_JOIN_REPUTATION}%
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-black/60 overflow-hidden">
                        <div
                          className={`h-full transition-all ${
                            canJoin ? 'bg-emerald-500' : 'bg-[#D4AF37]'
                          }`}
                          style={{ width: `${Math.min(100, playerOrgRep)}%` }}
                        />
                      </div>
                    </div>

                    {/* Compact Stats Grid */}
                    <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-[10px] sm:text-[11px] text-[#B5B0A8]">
                      <div className="inline-flex items-center gap-1 min-w-0">
                        <MapPin className="w-3 h-3 text-[#D4AF37] shrink-0" />
                        <span className="break-words">{org.territory}</span>
                      </div>
                      <div className="inline-flex items-center gap-1 font-mono-num">
                        <Users className="w-3 h-3 text-[#D4AF37] shrink-0" />
                        <span>{org.membersCount} membros</span>
                      </div>
                      <div className="inline-flex items-center gap-1 font-mono-num">
                        <Shield className="w-3 h-3 text-[#D4AF37] shrink-0" />
                        <span>Poder {org.power}</span>
                      </div>
                      <div className="inline-flex items-center gap-1 font-mono-num">
                        <Crown className="w-3 h-3 text-[#D4AF37] shrink-0" />
                        <span>Reputação {org.reputation}</span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    data-testid={`join-org-18-btn-${org.id}`}
                    disabled={!canJoin}
                    onClick={() => onChoose(org.id)}
                    className={`w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-semibold transition-colors ${
                      canJoin
                        ? 'bg-[#991B1B] hover:bg-[#B91C1C] text-[#F4F1EA] cursor-pointer'
                        : 'bg-[#1D1D24] border border-white/10 text-[#8E8A82] cursor-not-allowed'
                    }`}
                  >
                    {lockedByFather ? (
                      <>
                        <Lock className="w-3.5 h-3.5 shrink-0" />
                        <span className="break-words text-center">Vínculo exclusivo à família do pai</span>
                      </>
                    ) : canJoin ? (
                      <>
                        <Crown className="w-3.5 h-3.5 shrink-0" />
                        <span className="break-words text-center">Entrar ({playerOrgRep}%)</span>
                      </>
                    ) : (
                      <>
                        <Lock className="w-3.5 h-3.5 shrink-0" />
                        <span className="break-words text-center">Faltam {MIN_ORG_JOIN_REPUTATION - playerOrgRep}% de Reputação</span>
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Compact Fixed Footer for Civilian Life Choice */}
        <div className="shrink-0 px-3.5 py-3 sm:px-5 sm:py-3.5 border-t border-white/10 bg-[#15151B] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <p className="text-[11px] text-[#A6A199] leading-snug">
            Você também pode seguir <strong className="text-[#E4E0D8]">vida civil</strong> e conquistar reputação depois.
          </p>
          <button
            type="button"
            data-testid="decline-mafia-choice-btn"
            onClick={() => onChoose('none')}
            className="w-full sm:w-auto shrink-0 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg border border-[#D4AF37]/55 bg-[#1E1A12] hover:bg-[#2A2316] hover:border-[#D4AF37] text-xs font-bold text-[#F4F1EA] transition-colors cursor-pointer"
          >
            <Briefcase className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
            <span>Ter uma Vida Civil</span>
          </button>
        </div>
      </div>
    </div>
  );
};
