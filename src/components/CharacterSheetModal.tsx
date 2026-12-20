import React from 'react';
import { createPortal } from 'react-dom';
import { Brain, Briefcase, Building2, Crown, Landmark, MapPin, Shield, Sparkles, Stethoscope, User, Users, X } from 'lucide-react';
import { DoctorProfileDef, Organization, PoliticalContact, PsychologistProfileDef, RelationshipPerson } from '../game/types';
import { DEFAULT_AVATAR, getOrgRankLabel } from '../game/constants';
import {
  formatLifeStatus,
  formatOrgAffiliation,
  formatOrgPreposition,
  formatPersonalityForGender,
  formatRoleForGender,
} from '../game/grammar';
import { AvatarPortrait } from './AvatarPortrait';
import { OrgFlag } from './OrgFlag';

export type SelectedCharacterTarget =
  | { kind: 'npc'; person: RelationshipPerson; orgName?: string }
  | { kind: 'leader'; org: Organization; playerOrgRelation?: number | null }
  | { kind: 'political'; contact: PoliticalContact }
  | { kind: 'specialist'; role: 'medico'; profile: DoctorProfileDef }
  | { kind: 'specialist'; role: 'psicologo'; profile: PsychologistProfileDef };

interface CharacterSheetModalProps {
  target: SelectedCharacterTarget;
  onClose: () => void;
}

export const CharacterSheetModal: React.FC<CharacterSheetModalProps> = ({ target, onClose }) => {
  if (target.kind === 'specialist') {
    const isDoctor = target.role === 'medico';
    const profile = target.profile;
    const specialtyOrApproach = isDoctor ? target.profile.specialtyLabel : target.profile.approach;
    const baseFee = isDoctor ? target.profile.baseCost : target.profile.cost;
    const specialistModal = (
      <div
        className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-black/80"
        role="dialog"
        aria-modal="true"
        aria-labelledby="character-sheet-title"
        data-testid="character-sheet-modal"
        onClick={onClose}
      >
        <div
          className="w-full max-w-lg rounded-xl border border-[#D4AF37]/40 bg-[#121216] p-4 sm:p-6 shadow-2xl max-h-[88vh] flex flex-col overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="shrink-0 pb-3.5 border-b border-white/10 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3.5 min-w-0">
              <AvatarPortrait
                avatar={profile.avatar}
                age={profile.age}
                gender={profile.gender}
                alive
                size={76}
                className="shrink-0 ring-1 ring-[#D4AF37]/40"
              />
              <div className="min-w-0 space-y-0.5">
                <div className="text-[11px] text-[#D4AF37] font-semibold uppercase tracking-wide inline-flex items-center gap-1.5">
                  {isDoctor ? <Stethoscope className="w-3.5 h-3.5" /> : <Brain className="w-3.5 h-3.5" />}
                  <span>Especialista · {isDoctor ? 'Médico' : 'Psicólogo'}</span>
                </div>
                <h2
                  id="character-sheet-title"
                  className="font-display text-lg sm:text-xl font-bold text-[#F4F1EA] leading-tight break-words"
                >
                  {profile.name}
                </h2>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#C5C0B8]">
                  <span className="font-mono-num text-[#D4AF37]">{profile.age} anos</span>
                  <span aria-hidden="true">·</span>
                  <span className="break-words">{specialtyOrApproach}</span>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar ficha do especialista"
              className="p-2 rounded-lg text-[#A6A199] hover:text-[#F4F1EA] hover:bg-white/5 cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto pr-1 pt-3.5 space-y-3">
            <div className="rounded-xl border border-white/10 bg-[#17171D] divide-y divide-white/8 text-xs">
              <div className="px-3.5 py-2.5 flex items-start justify-between gap-3">
                <span className="text-[#9C978E] inline-flex items-center gap-1.5 shrink-0">
                  <Briefcase className="w-3.5 h-3.5 text-[#D4AF37]" />
                  {isDoctor ? 'Especialidade' : 'Abordagem'}
                </span>
                <span className="font-semibold text-[#F4F1EA] text-right break-words">{specialtyOrApproach}</span>
              </div>
              <div className="px-3.5 py-2.5 flex items-start justify-between gap-3">
                <span className="text-[#9C978E] inline-flex items-center gap-1.5 shrink-0">
                  <Building2 className="w-3.5 h-3.5 text-[#D4AF37]" />
                  Consultório / Clínica
                </span>
                <span className="font-semibold text-[#F4F1EA] text-right break-words">{profile.clinic}</span>
              </div>
              <div className="px-3.5 py-2.5 flex items-start justify-between gap-3">
                <span className="text-[#9C978E] inline-flex items-center gap-1.5 shrink-0">
                  <Sparkles className="w-3.5 h-3.5 text-[#D4AF37]" />
                  Personalidade
                </span>
                <span className="font-semibold text-[#F4F1EA] text-right break-words">
                  {formatPersonalityForGender(profile.personality, profile.gender)}
                </span>
              </div>
              <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                <span className="text-[#9C978E] inline-flex items-center gap-1.5 shrink-0">
                  <Shield className="w-3.5 h-3.5 text-[#D4AF37]" />
                  Eficácia Clínica
                </span>
                <span className="font-mono-num font-bold text-emerald-400">{profile.efficacy}%</span>
              </div>
              <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                <span className="text-[#9C978E] shrink-0">Honorários Base</span>
                <span className="font-mono-num font-bold text-[#D4AF37]">
                  ${baseFee.toLocaleString('pt-BR')}
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#17171D] p-3.5">
              <div className="text-[10px] uppercase tracking-wider font-semibold text-[#D4AF37] mb-1">
                Perfil Profissional
              </div>
              <p className="text-xs text-[#C5C0B8] leading-relaxed">{profile.bio}</p>
            </div>
          </div>
        </div>
      </div>
    );
    return typeof document !== 'undefined' ? createPortal(specialistModal, document.body) : specialistModal;
  }

  if (target.kind === 'npc') {
    const { person, orgName } = target;
    const isPartner = person.role === 'Esposa' || person.role === 'Namorada';
    const isFamily =
      person.role === 'Pai' ||
      person.role === 'Mãe' ||
      person.role === 'Irmão' ||
      person.role === 'Avô' ||
      person.role === 'Avó' ||
      person.role === 'Filho(a)';

    const roleLabel = formatRoleForGender(person.role, person.gender);
    const personalityLabel = formatPersonalityForGender(person.personality, person.gender);
    const lifeStatusLabel = formatLifeStatus(person.alive, person.gender);

    const npcModal = (
      <div
        className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-black/80"
        role="dialog"
        aria-modal="true"
        aria-labelledby="character-sheet-title"
        data-testid="character-sheet-modal"
        onClick={onClose}
      >
        <div
          className="w-full max-w-lg rounded-xl border border-[#D4AF37]/40 bg-[#121216] p-4 sm:p-6 shadow-2xl max-h-[88vh] flex flex-col overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="shrink-0 pb-3.5 border-b border-white/10 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3.5 min-w-0">
              <AvatarPortrait
                avatar={person.avatar}
                age={person.age}
                gender={person.gender}
                alive={person.alive}
                size={76}
                className="shrink-0 ring-1 ring-[#D4AF37]/40"
              />
              <div className="min-w-0 space-y-0.5">
                <div className="text-[11px] text-[#D4AF37] font-semibold uppercase tracking-wide leading-snug">
                  Ficha Completa · {roleLabel}
                </div>
                <h2
                  id="character-sheet-title"
                  className="font-display text-lg sm:text-xl font-bold text-[#F4F1EA] leading-tight break-words"
                >
                  {person.name}
                </h2>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#C5C0B8]">
                  <span className="font-mono-num text-[#D4AF37]">
                    {person.age} {person.age === 1 ? 'ano' : 'anos'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{person.gender === 'F' ? 'Feminino' : 'Masculino'}</span>
                  <span aria-hidden="true">·</span>
                  <span className={person.alive ? 'text-emerald-400 font-medium' : 'text-red-400 font-medium'}>
                    {lifeStatusLabel}
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar ficha do personagem"
              className="p-2 rounded-lg text-[#A6A199] hover:text-[#F4F1EA] hover:bg-white/5 cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto pr-1 pt-3.5">
            <div className="rounded-xl border border-white/10 bg-[#17171D] divide-y divide-white/8 text-xs">
              <div className="px-3.5 py-2.5 flex items-start justify-between gap-3">
                <span className="text-[#9C978E] inline-flex items-center gap-1.5 shrink-0">
                  <Briefcase className="w-3.5 h-3.5 text-[#D4AF37]" />
                  Profissão
                </span>
                <span
                  data-testid="sheet-npc-profession"
                  className="font-semibold text-[#F4F1EA] text-right break-words"
                >
                  {person.profession || 'Sem profissão informada'}
                </span>
              </div>

              <div className="px-3.5 py-2.5 flex items-start justify-between gap-3">
                <span className="text-[#9C978E] inline-flex items-center gap-1.5 shrink-0">
                  <Sparkles className="w-3.5 h-3.5 text-[#D4AF37]" />
                  Personalidade
                </span>
                <span className="font-semibold text-[#F4F1EA] text-right break-words">
                  {personalityLabel}
                </span>
              </div>

              <div className="px-3.5 py-2.5 flex items-start justify-between gap-3">
                <span className="text-[#9C978E] inline-flex items-center gap-1.5 shrink-0">
                  <User className="w-3.5 h-3.5 text-[#D4AF37]" />
                  Vínculo
                </span>
                <span className="font-semibold text-[#F4F1EA] text-right break-words">
                  {isPartner ? 'Relacionamento Afetivo' : isFamily ? 'Núcleo Familiar' : roleLabel}
                </span>
              </div>

              {orgName && (
                <div className="px-3.5 py-2.5 flex items-start justify-between gap-3">
                  <span className="text-[#9C978E] inline-flex items-center gap-1.5 shrink-0">
                    <Crown className="w-3.5 h-3.5 text-[#D4AF37]" />
                    Afiliação
                  </span>
                  <span className="font-semibold text-[#D4AF37] text-right break-words">
                    {formatOrgAffiliation(
                      orgName,
                      person.mafiaRank ? getOrgRankLabel(person.mafiaRank, person.orgId) : undefined
                    )}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
    return typeof document !== 'undefined' ? createPortal(npcModal, document.body) : npcModal;
  }

  if (target.kind === 'political') {
    const { contact } = target;
    const gender = contact.gender || 'M';
    const age = contact.age || 50;
    const personality = formatPersonalityForGender(contact.personality || 'Pragmático', gender);

    const politicalModal = (
      <div
        className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-black/80"
        role="dialog"
        aria-modal="true"
        aria-labelledby="character-sheet-title"
        data-testid="character-sheet-modal"
        onClick={onClose}
      >
        <div
          className="w-full max-w-lg rounded-xl border border-[#D4AF37]/40 bg-[#121216] p-4 sm:p-6 shadow-2xl max-h-[88vh] flex flex-col overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="shrink-0 pb-3.5 border-b border-white/10 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3.5 min-w-0">
              <AvatarPortrait
                avatar={contact.avatar || DEFAULT_AVATAR}
                age={age}
                gender={gender}
                size={76}
                className="shrink-0 ring-1 ring-[#D4AF37]/40"
              />
              <div className="min-w-0 space-y-0.5">
                <div className="text-[11px] text-[#D4AF37] font-semibold inline-flex items-center gap-1.5 uppercase tracking-wide">
                  <Landmark className="w-3.5 h-3.5 shrink-0" />
                  <span>Ficha Completa · Autoridade</span>
                </div>
                <h2
                  id="character-sheet-title"
                  className="font-display text-lg sm:text-xl font-bold text-[#F4F1EA] leading-tight break-words"
                >
                  {contact.name}
                </h2>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#C5C0B8]">
                  <span className="font-mono-num text-[#D4AF37]">{age} anos</span>
                  <span aria-hidden="true">·</span>
                  <span>{gender === 'F' ? 'Feminino' : 'Masculino'}</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-emerald-400 font-medium">Em Exercício</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar ficha da autoridade"
              className="p-2 rounded-lg text-[#A6A199] hover:text-[#F4F1EA] hover:bg-white/5 cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto pr-1 pt-3.5 space-y-3">
            <div className="rounded-xl border border-white/10 bg-[#17171D] divide-y divide-white/8 text-xs">
              <div className="px-3.5 py-2.5 flex items-start justify-between gap-3">
                <span className="text-[#9C978E] inline-flex items-center gap-1.5 shrink-0">
                  <Briefcase className="w-3.5 h-3.5 text-[#D4AF37]" />
                  Cargo Público
                </span>
                <span className="font-semibold text-[#F4F1EA] text-right break-words">
                  {contact.roleTitle}
                </span>
              </div>

              {contact.department && (
                <div className="px-3.5 py-2.5 flex items-start justify-between gap-3">
                  <span className="text-[#9C978E] inline-flex items-center gap-1.5 shrink-0">
                    <Building2 className="w-3.5 h-3.5 text-[#D4AF37]" />
                    Órgão / Lotação
                  </span>
                  <span className="font-semibold text-[#F4F1EA] text-right break-words">
                    {contact.department}
                  </span>
                </div>
              )}

              <div className="px-3.5 py-2.5 flex items-start justify-between gap-3">
                <span className="text-[#9C978E] inline-flex items-center gap-1.5 shrink-0">
                  <Sparkles className="w-3.5 h-3.5 text-[#D4AF37]" />
                  Personalidade
                </span>
                <span className="font-semibold text-[#F4F1EA] text-right break-words">
                  {personality}
                </span>
              </div>

              <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                <span className="text-[#9C978E] inline-flex items-center gap-1.5 shrink-0">
                  <Shield className="w-3.5 h-3.5 text-[#D4AF37]" />
                  Sua Influência
                </span>
                <span className="font-mono-num font-bold text-[#D4AF37] text-right">
                  {contact.influence}%
                </span>
              </div>
            </div>

            {contact.bio && (
              <div className="rounded-xl border border-white/10 bg-[#17171D] p-3.5 space-y-1">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-[#D4AF37]">
                  Perfil Institucional
                </div>
                <p className="text-xs text-[#C5C0B8] leading-relaxed">{contact.bio}</p>
                <p className="text-[11px] text-[#9C978E] pt-1 border-t border-white/8">
                  {contact.passiveSummary}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    );
    return typeof document !== 'undefined' ? createPortal(politicalModal, document.body) : politicalModal;
  }

  // Organization Leader Sheet (single-line layout, without attribute bars)
  const { org, playerOrgRelation } = target;
  const leaderModal = (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-black/80"
      role="dialog"
      aria-modal="true"
      aria-labelledby="character-sheet-title"
      data-testid="character-sheet-modal"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-xl border border-[#D4AF37]/40 bg-[#121216] p-4 sm:p-6 shadow-2xl max-h-[88vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="shrink-0 pb-3.5 border-b border-white/10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <AvatarPortrait
              avatar={org.leaderAvatar}
              age={52}
              size={76}
              className="shrink-0 ring-1 ring-[#D4AF37]/40"
            />
            <div className="min-w-0 space-y-0.5">
              <div className="text-[11px] text-[#D4AF37] font-semibold inline-flex items-center gap-1.5 uppercase tracking-wide">
                <Crown className="w-3.5 h-3.5 shrink-0" />
                <span>Ficha Completa · {getOrgRankLabel('Chefe', org.id)}</span>
              </div>
              <h2
                id="character-sheet-title"
                className="font-display text-lg sm:text-xl font-bold text-[#F4F1EA] leading-tight break-words"
              >
                {org.leader}
              </h2>
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#C5C0B8]">
                <OrgFlag orgId={org.id} countryCode={org.countryCode} size="sm" />
                <span className="font-semibold text-[#F4F1EA] break-words">{org.name}</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar ficha do líder"
            className="p-2 rounded-lg text-[#A6A199] hover:text-[#F4F1EA] hover:bg-white/5 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto pr-1 pt-3.5">
          <div className="rounded-xl border border-white/10 bg-[#17171D] divide-y divide-white/8 text-xs">
            <div className="px-3.5 py-2.5 flex items-start justify-between gap-3">
              <span className="text-[#9C978E] inline-flex items-center gap-1.5 shrink-0">
                <Briefcase className="w-3.5 h-3.5 text-[#D4AF37]" />
                Cargo
              </span>
              <span
                data-testid="sheet-leader-profession"
                className="font-semibold text-[#F4F1EA] text-right break-words"
              >
                {getOrgRankLabel('Chefe', org.id)} {formatOrgPreposition(org.name)}
              </span>
            </div>

            <div className="px-3.5 py-2.5 flex items-start justify-between gap-3">
              <span className="text-[#9C978E] inline-flex items-center gap-1.5 shrink-0">
                <MapPin className="w-3.5 h-3.5 text-[#D4AF37]" />
                Território Sede
              </span>
              <span className="font-semibold text-[#F4F1EA] text-right break-words">
                {org.territory}
              </span>
            </div>

            <div className="px-3.5 py-2.5 flex items-start justify-between gap-3">
              <span className="text-[#9C978E] inline-flex items-center gap-1.5 shrink-0">
                <Users className="w-3.5 h-3.5 text-[#D4AF37]" />
                Efetivo Ativo
              </span>
              <span className="font-mono-num font-semibold text-[#F4F1EA] text-right">
                {org.membersCount} integrantes
              </span>
            </div>

            <div className="px-3.5 py-2.5 flex items-start justify-between gap-3">
              <span className="text-[#9C978E] shrink-0">Especialidade</span>
              <span className="font-medium text-[#D6D2CA] text-right break-words">
                {org.specialty}
              </span>
            </div>

            {playerOrgRelation !== undefined && playerOrgRelation !== null && (
              <div className="px-3.5 py-2.5 flex items-start justify-between gap-3">
                <span className="text-[#9C978E] shrink-0">Diplomacia</span>
                <span
                  className={`font-semibold text-right ${
                    playerOrgRelation >= 15
                      ? 'text-emerald-400'
                      : playerOrgRelation <= -20
                      ? 'text-red-400'
                      : 'text-[#E4E0D8]'
                  }`}
                >
                  {playerOrgRelation >= 15 ? 'Aliada' : playerOrgRelation <= -20 ? 'Hostil' : 'Neutra'} ({playerOrgRelation})
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
  return typeof document !== 'undefined' ? createPortal(leaderModal, document.body) : leaderModal;
};
