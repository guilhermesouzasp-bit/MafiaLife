import React from 'react';
import { Award, BarChart3, Crown, Download, Save, ShieldAlert } from 'lucide-react';
import { ACHIEVEMENTS, getOrgRankLabel } from '../../game/constants';
import {
  calculateNetWorth,
  formatCurrency,
  getCareerTrajectory,
  getDynastyReputationTitle,
  getDynastyState,
} from '../../game/engine';
import { GameState } from '../../game/types';
import { AvatarPortrait } from '../AvatarPortrait';

interface EstatisticasTabProps {
  state: GameState;
  onManualSave: () => void;
  onExportJson: () => void;
}

export const EstatisticasTab: React.FC<EstatisticasTabProps> = ({
  state,
  onManualSave,
  onExportJson,
}) => {
  const { careerStats, unlockedAchievements } = state;
  const netWorth = calculateNetWorth(state);
  const trajectory = getCareerTrajectory(state);
  const unlockedCount = Object.keys(unlockedAchievements).length;
  const dynasty = getDynastyState(state);
  const dynastyTitle = getDynastyReputationTitle(dynasty.streetRespect, careerStats.generation);
  const currentOrgName = state.membership
    ? state.organizations.find((o) => o.id === state.membership?.orgId)?.name
    : undefined;

  return (
    <div className="space-y-6">
      {/* Career Metrics */}
      <section className="rounded-xl border border-white/10 bg-[#121216] p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <BarChart3 className="w-5 h-5 text-[#D4AF37] shrink-0" />
            <h2 className="font-display text-[clamp(0.95rem,3.6vw,1.2rem)] font-bold text-[#F4F1EA] whitespace-nowrap">
              Estatísticas de Carreira
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onManualSave}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#18181F] hover:bg-[#22222B] border border-white/12 text-xs font-medium text-[#F4F1EA] cursor-pointer"
            >
              <Save className="w-3.5 h-3.5 text-[#D4AF37]" />
              Salvar Agora
            </button>
            <button
              type="button"
              onClick={onExportJson}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#D4AF37] hover:bg-[#E2BE48] text-xs font-semibold text-[#09090B] cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Exportar JSON
            </button>
          </div>
        </div>

        {state.character.age < 18 ? (
          <div
            data-testid="stats-minor-summary"
            className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm"
          >
            <div className="bg-[#17171D] border border-white/8 rounded-lg p-3.5">
              <div className="text-[11px] text-[#9C978E]">Fase de Vida</div>
              <div className="font-mono-num text-sm font-bold mt-1 text-[#D4AF37]">
                {state.character.age <= 3
                  ? 'Bebê (1–3 anos)'
                  : state.character.age <= 8
                  ? 'Criança (4–8 anos)'
                  : state.character.age <= 13
                  ? 'Pré-Adolescente (9–13 anos)'
                  : 'Adolescente (14–17 anos)'}
              </div>
            </div>
            <div className="bg-[#17171D] border border-white/8 rounded-lg p-3.5">
              <div className="text-[11px] text-[#9C978E]">Geração da Linhagem</div>
              <div className="font-mono-num text-sm font-bold mt-1 text-[#F4F1EA]">
                {careerStats.generation}ª
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 text-sm">
            {[
              { label: 'Trajetória Atual', value: trajectory, tone: 'text-[#F4F1EA]' },
              { label: 'Geração da Linhagem', value: `${careerStats.generation}ª`, tone: 'text-[#F4F1EA]' },
              {
                label: 'Patrimônio Atual',
                value: formatCurrency(netWorth),
                tone: netWorth >= 0 ? 'text-emerald-400' : 'text-red-400',
              },
              { label: 'Pico Patrimonial', value: formatCurrency(careerStats.peakNetWorth), tone: 'text-emerald-400' },
              { label: 'Missões na Máfia', value: String(careerStats.mafiaMissions), tone: 'text-[#F4F1EA]' },
              { label: 'Delitos Avulsos', value: String(careerStats.crimesCommitted), tone: 'text-[#F4F1EA]' },
              { label: 'Negócios Comprados', value: String(careerStats.businessesBought), tone: 'text-[#F4F1EA]' },
              { label: 'Territórios Tomados', value: String(careerStats.territoriesCaptured), tone: 'text-[#F4F1EA]' },
              { label: 'Prisões / Processos Vencidos', value: `${careerStats.arrests} / ${careerStats.lawsuitsWon}`, tone: 'text-[#F4F1EA]' },
              { label: 'Casamentos / Filhos', value: `${careerStats.marriages} / ${careerStats.childrenCount}`, tone: 'text-[#F4F1EA]' },
            ].map((stat) => (
              <div key={stat.label} className="bg-[#17171D] border border-white/8 rounded-lg p-3.5">
                <div className="text-[11px] text-[#9C978E]">{stat.label}</div>
                <div className={`font-mono-num text-sm font-bold mt-1 ${stat.tone}`}>{stat.value}</div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Dynasty & Family Tree */}
      <section
        data-testid="dynasty-tree-section"
        className="rounded-xl border border-[#D4AF37]/30 bg-[#121216] p-5 sm:p-6 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Crown className="w-5 h-5 text-[#D4AF37] shrink-0" />
            <h3 className="font-display text-[clamp(0.95rem,3.6vw,1.15rem)] font-bold text-[#F4F1EA]">
              Dinastia {dynasty.familyName} · Árvore Genealógica
            </h3>
          </div>
          <span className="text-xs font-semibold text-[#D4AF37]">{dynastyTitle}</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
          <div className="rounded-lg border border-white/8 bg-[#17171D] p-3">
            <div className="text-[#9C978E]">Respeito do Sobrenome</div>
            <div className="font-mono-num text-sm font-bold text-[#D4AF37] mt-1">
              {dynasty.streetRespect}/100
            </div>
          </div>
          <div className="rounded-lg border border-white/8 bg-[#17171D] p-3">
            <div className="text-[#9C978E]">Fortuna Acumulada</div>
            <div className="font-mono-num text-sm font-bold text-emerald-400 mt-1">
              {formatCurrency(dynasty.totalAccumulatedWealth + Math.max(0, netWorth))}
            </div>
          </div>
          <div className="col-span-2 sm:col-span-1 rounded-lg border border-white/8 bg-[#17171D] p-3">
            <div className="text-[#9C978E]">Gerações Registradas</div>
            <div className="font-mono-num text-sm font-bold text-[#F4F1EA] mt-1">
              {dynasty.ancestors.length + 1} {dynasty.ancestors.length + 1 === 1 ? 'geração' : 'gerações'}
            </div>
          </div>
        </div>

        {dynasty.inheritedEnemies.length > 0 && (
          <div className="rounded-lg border border-red-900/45 bg-[#1D1215] p-3 text-xs text-red-200 flex items-start gap-2">
            <ShieldAlert className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <div>
              <strong className="text-red-300">Inimigos Herdados da Família:</strong>{' '}
              {dynasty.inheritedEnemies.join(' · ')}
            </div>
          </div>
        )}

        {/* Lineage Tree */}
        <div className="space-y-2.5 pt-1">
          {dynasty.ancestors.map((anc) => (
            <div
              key={anc.id}
              className="flex items-center gap-3 rounded-lg border border-white/8 bg-[#16161C] p-3"
            >
              <AvatarPortrait avatar={anc.avatar} age={anc.ageAtDeath} alive={false} size={46} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-1 text-xs">
                  <span className="font-bold text-[#F4F1EA] break-words">{anc.fullName}</span>
                  <span className="font-mono-num text-[11px] text-[#9C978E]">
                    {anc.generation}ª Geração · {anc.ageAtDeath} anos
                  </span>
                </div>
                <div className="text-[11px] text-[#D4AF37] mt-0.5">
                  {anc.highestRank}
                  {anc.orgName ? ` · ${anc.orgName}` : ''} · Pico {formatCurrency(anc.peakNetWorth)}
                </div>
                <div className="text-[11px] text-[#8E8A82] break-words mt-0.5">{anc.deathReason}</div>
              </div>
            </div>
          ))}

          {/* Current Living Generation Node */}
          <div className="flex items-center gap-3 rounded-lg border border-[#D4AF37]/50 bg-[#1B1811] p-3">
            <AvatarPortrait
              avatar={state.character.avatar}
              age={state.character.age}
              imprisoned={state.police.imprisoned}
              alive={state.character.alive}
              size={48}
            />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-1 text-xs">
                <span className="font-bold text-[#F4F1EA] break-words">
                  {state.character.firstName} {state.character.lastName}
                </span>
                <span className="font-mono-num text-[11px] text-[#D4AF37] font-semibold">
                  {careerStats.generation}ª Geração · Atual ({state.character.age} anos)
                </span>
              </div>
              <div className="text-[11px] text-[#C9C4BC] mt-0.5">
                {state.membership
                  ? `${getOrgRankLabel(state.membership.rank, state.membership.orgId)}${currentOrgName ? ` · ${currentOrgName}` : ''}`
                  : state.character.job?.title || 'Cidadão Independente'}{' '}
                · Patrimônio {formatCurrency(netWorth)}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Achievements */}
      <section className="rounded-xl border border-white/10 bg-[#121216] p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 min-w-0">
            <Award className="w-5 h-5 text-[#D4AF37] shrink-0" />
            <h3 className="font-display text-[clamp(0.95rem,3.6vw,1.15rem)] font-bold text-[#F4F1EA] whitespace-nowrap">
              Conquistas
            </h3>
          </div>
          <span className="font-mono-num text-xs text-[#D4AF37]">
            {unlockedCount}/{ACHIEVEMENTS.length} desbloqueadas
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {ACHIEVEMENTS.map((ach) => {
            const unlockAge = unlockedAchievements[ach.id];
            const unlocked = unlockAge !== undefined;
            return (
              <div
                key={ach.id}
                className={`p-4 rounded-lg border transition-colors ${
                  unlocked
                    ? 'border-[#D4AF37]/50 bg-[#1B1811]'
                    : 'border-white/8 bg-[#15151A] opacity-60'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] text-[#9C978E]">{ach.category}</span>
                  <span className="font-mono-num text-[11px] text-[#D4AF37]">
                    {unlocked ? `Aos ${unlockAge} anos` : 'Bloqueada'}
                  </span>
                </div>
                <div className="text-sm font-semibold text-[#F4F1EA] mt-1">{ach.title}</div>
                <p className="text-xs text-[#A6A199] mt-0.5">{ach.description}</p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
