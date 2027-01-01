import React from 'react';
import { Briefcase, MapPin, X } from 'lucide-react';
import { ensureHealthState, getCharacterCargoLabel } from '../game/engine';
import { GameState } from '../game/types';
import { GAME_VERSION_LABEL, getOrgRankLabel } from '../game/constants';
import { formatOrgPreposition, getSchoolPeriodInfo } from '../game/grammar';
import { AvatarPortrait } from './AvatarPortrait';

interface ProfileModalProps {
  state: GameState;
  onClose: () => void;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({ state, onClose }) => {
  const { character, police, membership } = state;
  const org = membership ? state.organizations.find((o) => o.id === membership.orgId) : null;
  const activeIllness = ensureHealthState(state).activeIllness;
  const isMinor = character.age < 18;
  const schoolPeriod = getSchoolPeriodInfo(character.age);
  const fullName = `${character.firstName} ${character.lastName}`.trim();
  const roundLabel = `Rodada ${state.roundNumber ?? Math.max(1, (state.fortnightsElapsed || 0) + 1)}`;
  const playerProfession = character.job
    ? character.job.title
    : org && membership
    ? `${getOrgRankLabel(membership.rank, org.id)} ${formatOrgPreposition(org.name)}`
    : state.businesses.length > 0
    ? `Empresário (${state.businesses.length} negócio${state.businesses.length > 1 ? 's' : ''})`
    : character.enrolledCourseId
    ? 'Universitário'
    : 'Autônomo';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80"
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-modal-title"
      data-testid="profile-modal"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-xl border border-[#D4AF37]/40 bg-[#121216] p-4 sm:p-6 shadow-2xl max-h-[88vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="shrink-0 pb-3.5 border-b border-white/10 flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <AvatarPortrait
              avatar={character.avatar}
              age={character.age}
              imprisoned={police.imprisoned}
              alive={character.alive}
              happiness={character.attributes.felicidade}
              health={character.attributes.saude}
              isSick={Boolean(activeIllness)}
              size={72}
              className="shrink-0 ring-1 ring-[#D4AF37]/40"
            />
            <div className="min-w-0 flex-1 space-y-0.5">
              <div
                data-testid="profile-modal-eyebrow"
                className="text-[clamp(0.58rem,2.4vw,0.6875rem)] text-[#D4AF37] font-semibold uppercase tracking-wide whitespace-nowrap"
              >
                Ficha Completa do Personagem
              </div>
              <h2
                id="profile-modal-title"
                title={fullName}
                className="font-display text-[clamp(0.95rem,4.1vw,1.25rem)] font-bold text-[#F4F1EA] leading-tight break-words"
              >
                {fullName}
              </h2>
              <div className="text-xs text-[#C5C0B8] break-words">
                {getCharacterCargoLabel(state)} ·{' '}
                <span className="font-mono-num text-[#D4AF37]">
                  {roundLabel}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar perfil expandido"
            className="p-2 rounded-lg text-[#A6A199] hover:text-[#F4F1EA] hover:bg-white/5 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Informações essenciais sem cortes */}
        <div className="flex-1 min-h-0 overflow-y-auto pr-1 pt-3 space-y-3">
          <div className="rounded-xl border border-white/10 bg-[#17171D] divide-y divide-white/8 text-xs">
            <div className="px-3.5 py-2.5 flex items-start justify-between gap-3">
              <span className="text-[#9C978E] inline-flex items-center gap-1.5 shrink-0">
                <MapPin className="w-3.5 h-3.5 text-[#D4AF37]" />
                Origem
              </span>
              <span className="font-semibold text-[#F4F1EA] break-words text-right">
                {character.birthCity}, {character.country}
              </span>
            </div>

            {isMinor ? (
              <div className="px-3.5 py-2.5 flex items-start justify-between gap-3">
                <span className="text-[#9C978E] shrink-0">Período Escolar</span>
                <span className="font-semibold text-[#D4AF37] break-words text-right">
                  {schoolPeriod.stageLabel} · {schoolPeriod.periodLabel}
                </span>
              </div>
            ) : (
              <div className="px-3.5 py-2.5 flex items-start justify-between gap-3">
                <span className="text-[#9C978E] inline-flex items-center gap-1.5 shrink-0">
                  <Briefcase className="w-3.5 h-3.5 text-[#D4AF37]" />
                  Profissão
                </span>
                <span
                  data-testid="profile-player-profession"
                  className="font-semibold text-[#F4F1EA] break-words text-right"
                >
                  {playerProfession}
                </span>
              </div>
            )}

            <div className="px-3.5 py-2.5 flex items-start justify-between gap-3">
              <span className="text-[#9C978E] shrink-0">Versão do jogo</span>
              <span
                data-testid="game-version"
                className="font-semibold text-[#A68B3C] break-words text-right"
              >
                Mafia Life {GAME_VERSION_LABEL}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
