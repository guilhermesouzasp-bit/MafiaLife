import React, { useState } from 'react';
import { Crown, RotateCcw, Users } from 'lucide-react';
import { GameState } from '../game/types';
import { getOrgRankLabel } from '../game/constants';
import {
  calculateNetWorth,
  formatCurrency,
  getCareerTrajectory,
  getDynastyState,
} from '../game/engine';
import { getTotalStreetDebt } from '../game/sandbox';
import { AvatarPortrait } from './AvatarPortrait';
import { OrgFlag } from './OrgFlag';

interface GameOverModalProps {
  state: GameState;
  onContinueHeir: (chosenHeirId?: string) => void;
  onNewLife: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  state,
  onContinueHeir,
  onNewLife,
}) => {
  const livingChildren = state.relationships.filter((r) => r.role === 'Filho(a)' && r.alive);
  const [selectedHeirId, setSelectedHeirId] = useState<string | undefined>(
    livingChildren[0]?.id
  );
  const hasLivingChild = livingChildren.length > 0;
  const netWorth = calculateNetWorth(state);
  const inheritedEstimate = Math.round(Math.max(0, netWorth) * 0.65);
  const inheritedStreetDebt = getTotalStreetDebt(state);
  const dynasty = getDynastyState(state);
  const trajectory = getCareerTrajectory(state);
  const orgObj = state.membership
    ? state.organizations.find((o) => o.id === state.membership?.orgId) ?? null
    : null;
  const orgName = orgObj?.name ?? null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gameover-title"
    >
      <div className="w-full max-w-lg rounded-xl border border-[#991B1B]/60 bg-[#111115] p-5 sm:p-7 shadow-2xl space-y-5 my-auto">
        <div className="flex items-center gap-4">
          <AvatarPortrait
            avatar={state.character.avatar}
            age={state.character.age}
            imprisoned={state.police.imprisoned}
            alive={false}
            size={80}
          />
          <div>
            <div className="text-xs text-[#D4AF37] font-medium">Legado Encerrado</div>
            <h2 id="gameover-title" className="font-display text-2xl font-bold text-[#F4F1EA]">
              {state.character.firstName} {state.character.lastName}
            </h2>
            <p className="text-xs text-[#A6A199] mt-0.5">
              {state.character.age} {state.character.age === 1 ? 'ano' : 'anos'} · Rodada{' '}
              {state.roundNumber ?? Math.max(1, (state.fortnightsElapsed || 0) + 1)} · Geração #
              {state.careerStats.generation}
            </p>
          </div>
        </div>

        <p className="text-sm text-[#D6D2CA] bg-[#18181F] border border-white/10 rounded-lg p-3.5">
          {state.character.deathReason || 'Sua trajetória chegou ao fim.'}
        </p>

        <div className="grid grid-cols-2 gap-3 text-sm">
          <div className="bg-[#16161C] border border-white/8 rounded-lg p-3">
            <div className="text-xs text-[#9C978E]">Trajetória</div>
            <div className="font-semibold text-[#D4AF37] mt-0.5">{trajectory}</div>
          </div>
          <div className="bg-[#16161C] border border-white/8 rounded-lg p-3">
            <div className="text-xs text-[#9C978E]">Patrimônio Final</div>
            <div className="font-mono-num font-semibold text-[#F4F1EA] mt-0.5">
              {formatCurrency(netWorth)}
            </div>
          </div>
          <div className="bg-[#16161C] border border-white/8 rounded-lg p-3">
            <div className="text-xs text-[#9C978E]">Família</div>
            <div className="font-semibold text-[#F4F1EA] mt-0.5 flex flex-wrap items-center gap-1.5">
              {orgObj && state.membership ? (
                <>
                  <OrgFlag orgId={orgObj.id} countryCode={orgObj.countryCode} size="xs" />
                  <span>
                    {getOrgRankLabel(state.membership.rank, orgObj.id)} · {orgName}
                  </span>
                </>
              ) : (
                'Independente'
              )}
            </div>
          </div>
          <div className="bg-[#16161C] border border-white/8 rounded-lg p-3">
            <div className="text-xs text-[#9C978E]">Conquistas</div>
            <div className="font-mono-num font-semibold text-[#F4F1EA] mt-0.5">
              {Object.keys(state.unlockedAchievements).length} desbloqueadas
            </div>
          </div>
        </div>

        {hasLivingChild && (
          <div className="rounded-xl border border-[#D4AF37]/35 bg-[#1A1710] p-3.5 text-xs text-[#E4DFD5] space-y-2.5">
            <div className="font-semibold text-[#D4AF37]">
              Testamento &amp; Sucessão Real · Dinastia {dynasty.familyName} ({state.careerStats.generation + 1}ª Geração)
            </div>
            <p className="text-[#C5C0B8] leading-snug">
              Escolha o herdeiro que assumirá cerca de{' '}
              <strong className="font-mono-num text-[#F4F1EA]">{formatCurrency(inheritedEstimate)}</strong>{' '}
              em herança, o respeito nas ruas e os inimigos da família.
              {inheritedStreetDebt > 0 && (
                <span className="text-red-300 font-semibold">
                  {' '}Atenção: {formatCurrency(inheritedStreetDebt)} em dívidas de agiota serão transferidos.
                </span>
              )}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {livingChildren.map((child) => {
                const active = selectedHeirId === child.id;
                return (
                  <button
                    key={child.id}
                    type="button"
                    data-testid={`heir-option-${child.id}`}
                    onClick={() => setSelectedHeirId(child.id)}
                    className={`min-h-[48px] flex items-center gap-2.5 rounded-lg border p-2.5 text-left transition-colors cursor-pointer ${
                      active
                        ? 'border-[#D4AF37] bg-[#282213]'
                        : 'border-white/10 bg-[#141310] hover:border-white/25'
                    }`}
                  >
                    <AvatarPortrait avatar={child.avatar} age={child.age} size={36} className="shrink-0" />
                    <div className="min-w-0">
                      <div className="font-semibold text-[#F4F1EA] leading-snug">{child.name}</div>
                      <div className="text-[11px] text-[#A6A199]">
                        {child.age} anos · Vínculo {child.relation}%
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3 pt-1">
          {hasLivingChild && (
            <button
              type="button"
              onClick={() => onContinueHeir(selectedHeirId)}
              className="flex-1 min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#D4AF37] hover:bg-[#E2BE48] text-[#09090B] font-semibold text-sm transition-colors cursor-pointer"
            >
              <Users className="w-4 h-4" />
              Assumir como Herdeiro
            </button>
          )}
          <button
            type="button"
            data-start="true"
            onClick={onNewLife}
            className="flex-1 min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#991B1B] hover:bg-[#B91C1C] text-[#F4F1EA] font-semibold text-sm transition-colors cursor-pointer"
          >
            {hasLivingChild ? <RotateCcw className="w-4 h-4" /> : <Crown className="w-4 h-4" />}
            Iniciar Nova Trajetória
          </button>
        </div>
      </div>
    </div>
  );
};
