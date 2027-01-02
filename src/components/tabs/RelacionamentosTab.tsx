import React, { useState } from 'react';
import {
  Briefcase,
  Crown,
  Heart,
  Home,
  Lock,
  MessageCircle,
  Shield,
  User,
  Users,
} from 'lucide-react';
import {
  AssaultMethodId,
  AvatarConfig,
  BodyPartId,
  GameState,
  KillMethodId,
  NpcInteractionAction,
  NpcInteractionFeedback,
  RelationshipPerson,
} from '../../game/types';
import { getRelationshipWealth } from '../../game/engine';
import { formatPersonalityForGender } from '../../game/grammar';
import { AvatarPortrait } from '../AvatarPortrait';
import { NpcInteractionModal } from '../NpcInteractionModal';

export type RelActionPayload =
  | {
      type: NpcInteractionAction;
      personId: string;
      giftId?: string;
      killMethod?: KillMethodId;
      assaultMethod?: AssaultMethodId;
      bodyPart?: BodyPartId;
      amount?: number;
      conversation?: { relationDelta: number; trustDelta: number; closingLine: string };
    }
  | {
      type: 'date_new';
      candidate?: {
        name: string;
        age: number;
        personality: string;
        profession: string;
        avatar: AvatarConfig;
      };
      conversation?: { relationDelta: number; trustDelta: number; closingLine: string };
    }
  | {
      type: 'make_friend';
      candidate?: {
        name: string;
        gender: 'M' | 'F';
        age: number;
        personality: string;
        profession: string;
        avatar: AvatarConfig;
      };
      conversation?: { relationDelta: number; trustDelta: number; closingLine: string };
    }
  | { type: 'propose_marriage'; personId: string }
  | { type: 'have_child' }
  | { type: 'break_up'; personId: string };

interface RelacionamentosTabProps {
  state: GameState;
  onSelectPerson: (person: RelationshipPerson) => void;
  onRelAction: (
    action: RelActionPayload
  ) => { success: boolean; message: string; feedback?: NpcInteractionFeedback } |
    Promise<{ success: boolean; message: string; feedback?: NpcInteractionFeedback }>;
}

const FAMILY_ROLES = new Set<RelationshipPerson['role']>([
  'Pai',
  'Mãe',
  'Irmão',
  'Avô',
  'Avó',
  'Filho(a)',
]);
const ROMANCE_ROLES = new Set<RelationshipPerson['role']>(['Namorada', 'Esposa']);
const FRIEND_ROLES = new Set<RelationshipPerson['role']>(['Amigo(a)']);

/** Bolinha colorida e rótulo do vínculo ao lado do nome da pessoa. */
export function relationshipStatusBadge(person: RelationshipPerson): {
  label: string;
  dotClassName: string;
  textClassName: string;
} {
  if (!person.alive) {
    return { label: 'Falecido', dotClassName: 'bg-zinc-500', textClassName: 'text-zinc-400' };
  }
  const female = person.gender === 'F';
  switch (person.role) {
    case 'Pai':
    case 'Mãe':
    case 'Avô':
    case 'Avó':
      return { label: person.role, dotClassName: 'bg-[#D4AF37]', textClassName: 'text-[#D4AF37]' };
    case 'Irmão':
      return { label: female ? 'Irmã' : 'Irmão', dotClassName: 'bg-amber-400', textClassName: 'text-amber-300' };
    case 'Filho(a)':
      return { label: female ? 'Filha' : 'Filho', dotClassName: 'bg-yellow-300', textClassName: 'text-yellow-200' };
    case 'Namorada':
    case 'Esposa':
      return { label: person.role, dotClassName: 'bg-rose-400', textClassName: 'text-rose-300' };
    case 'Amigo(a)':
      return { label: female ? 'Amiga' : 'Amigo', dotClassName: 'bg-sky-400', textClassName: 'text-sky-300' };
    case 'Rival':
      return { label: female ? 'Inimiga' : 'Inimigo', dotClassName: 'bg-red-500', textClassName: 'text-red-400' };
    case 'Aliado':
      return { label: female ? 'Aliada' : 'Aliado', dotClassName: 'bg-emerald-400', textClassName: 'text-emerald-300' };
    default:
      return { label: 'Contato', dotClassName: 'bg-teal-300', textClassName: 'text-teal-200' };
  }
}

const RelationshipStatusBadge: React.FC<{ person: RelationshipPerson }> = ({ person }) => {
  const badge = relationshipStatusBadge(person);
  return (
    <span
      data-testid={`npc-status-badge-${person.id}`}
      className="inline-flex items-center gap-1.5 shrink-0"
      aria-label={`Vínculo: ${badge.label}`}
    >
      <span aria-hidden="true" className={`w-1.5 h-1.5 rounded-full shrink-0 ring-1 ring-white/10 ${badge.dotClassName}`} />
      <span className={`text-[11px] font-semibold leading-tight whitespace-nowrap ${badge.textClassName}`}>
        {badge.label}
      </span>
    </span>
  );
};


export const RelacionamentosTab: React.FC<RelacionamentosTabProps> = ({
  state,
  onSelectPerson,
  onRelAction,
}) => {
  const [activePersonId, setActivePersonId] = useState<string | null>(null);
  const [lastFeedback, setLastFeedback] = useState<NpcInteractionFeedback | null>(null);

  const { relationships, character, organizations } = state;
  const interactionsLockedByAge = character.age <= 3;
  const aliveContacts = relationships.filter((r) => r.alive);
  const deceasedContacts = relationships.filter((r) => !r.alive);

  const familyContacts = aliveContacts.filter((r) => FAMILY_ROLES.has(r.role));
  const romanceContacts = aliveContacts.filter((r) => ROMANCE_ROLES.has(r.role));
  const friendContacts = aliveContacts.filter((r) => FRIEND_ROLES.has(r.role));
  const otherContacts = aliveContacts.filter(
    (r) => !FAMILY_ROLES.has(r.role) && !ROMANCE_ROLES.has(r.role) && !FRIEND_ROLES.has(r.role)
  );

  const activePerson = activePersonId
    ? relationships.find((r) => r.id === activePersonId) ?? null
    : null;

  const openInteraction = (personId: string) => {
    if (interactionsLockedByAge) return;
    setActivePersonId(personId);
    setLastFeedback(null);
  };

  const renderPersonCard = (person: RelationshipPerson) => {
    const personOrg = person.orgId
      ? organizations.find((o) => o.id === person.orgId)
      : null;

    return (
      <div
        key={person.id}
        data-testid={`npc-card-${person.id}`}
        className="rounded-xl border border-white/10 bg-[#121216] p-4 space-y-3.5"
      >
        <button
          type="button"
          onClick={() => onSelectPerson(person)}
          aria-label={`Ver ficha completa de ${person.name}`}
          title="Clique para abrir a ficha completa"
          className="w-full flex items-start justify-between gap-3 text-left rounded-lg p-1.5 -m-1.5 hover:bg-white/5 transition-colors cursor-pointer"
        >
          <div className="flex items-start gap-3 min-w-0 flex-1">
            <AvatarPortrait
              avatar={person.avatar}
              age={person.age}
              gender={person.gender}
              size={52}
              className="shrink-0 ring-1 ring-[#D4AF37]/30"
            />
            <div className="min-w-0 flex-1 space-y-0.5">
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <span className="text-xs text-[#D4AF37] font-medium leading-snug">
                  {formatPersonalityForGender(person.personality, person.gender)}
                </span>
              </div>
              <h3 className="font-display text-[clamp(0.9rem,4.4vw,1.125rem)] font-bold text-[#F4F1EA] leading-tight whitespace-nowrap flex items-center gap-2">
                <span className="min-w-0">{person.name}</span>
                <RelationshipStatusBadge person={person} />
              </h3>
              <div
                data-testid={`npc-profession-${person.id}`}
                className="flex items-start gap-1 text-[11px] text-[#C5C0B8] leading-snug"
              >
                <Briefcase className="w-3 h-3 text-[#D4AF37] shrink-0 mt-0.5" />
                <span className="break-words">{person.profession}</span>
              </div>
              {personOrg && !person.profession.includes(personOrg.name) && (
                <div className="flex items-start gap-1 text-[11px] text-[#D4AF37] font-medium leading-snug">
                  <Crown className="w-3 h-3 shrink-0 mt-0.5" />
                  <span className="break-words">{personOrg.name}</span>
                </div>
              )}
            </div>
          </div>
        </button>

        <div className="mt-5 space-y-1.5 text-[11px] px-2 py-2 mx-1 rounded-lg bg-white/[0.02]" data-testid={`npc-stats-${person.id}`}>
          <div className="space-y-0.5">
            <div className="flex justify-between leading-tight">
              <span className="text-[#9C978E]">Relação</span>
              <span className="font-mono-num text-[#F4F1EA]">{person.relation}/100</span>
            </div>
            <div className="h-1 rounded-full bg-white/8 overflow-hidden">
              <div
                className="h-full bg-[#991B1B] rounded-full"
                style={{ width: `${person.relation}%` }}
              />
            </div>
          </div>

          <div className="space-y-0.5">
            <div className="flex justify-between leading-tight">
              <span className="text-[#9C978E]">Confiança</span>
              <span className="font-mono-num text-[#F4F1EA]">{person.trust}/100</span>
            </div>
            <div className="h-1 rounded-full bg-white/8 overflow-hidden">
              <div
                className="h-full bg-[#D4AF37] rounded-full"
                style={{ width: `${person.trust}%` }}
              />
            </div>
          </div>

          <div className="space-y-0.5">
            <div className="flex justify-between leading-tight">
              <span className="text-[#9C978E]">Riqueza</span>
              <span className="font-mono-num text-[#F4F1EA]">{getRelationshipWealth(person)}/100</span>
            </div>
            <div className="h-1 rounded-full bg-white/8 overflow-hidden">
              <div
                className="h-full bg-emerald-500 rounded-full"
                style={{ width: `${getRelationshipWealth(person)}%` }}
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/8">
          <button
            type="button"
            data-testid={`interact-npc-${person.id}`}
            disabled={interactionsLockedByAge}
            onClick={() => openInteraction(person.id)}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#991B1B] hover:bg-[#B91C1C] disabled:bg-[#1B1B22] disabled:text-[#8E8A82] disabled:border disabled:border-white/10 disabled:cursor-not-allowed text-xs font-semibold text-[#F4F1EA] cursor-pointer transition-colors"
          >
            {interactionsLockedByAge ? (
              <Lock className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <MessageCircle className="w-3.5 h-3.5 shrink-0" />
            )}
            <span>Interagir</span>
          </button>

          <button
            type="button"
            data-testid={`sheet-npc-${person.id}`}
            onClick={() => onSelectPerson(person)}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#18181F] hover:bg-[#22222B] border border-white/10 text-xs font-medium text-[#F4F1EA] cursor-pointer transition-colors"
          >
            <User className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
            <span>Ficha Completa</span>
          </button>
        </div>
      </div>
    );
  };

  const renderGroupSection = (
    testId: string,
    title: string,
    icon: React.ReactNode,
    people: RelationshipPerson[],
    emptyHint?: string
  ) => {
    if (people.length === 0 && !emptyHint) return null;
    return (
      <section data-testid={testId} className="space-y-3">
        <div className="flex items-center gap-2.5 pt-1">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#D4AF37] shrink-0">
            {icon}
            <span>{title}</span>
          </span>
          <div className="h-px flex-1 bg-white/10" />
          <span className="font-mono-num text-[11px] text-[#9C978E] shrink-0">
            {people.length}
          </span>
        </div>

        {people.length === 0 && emptyHint ? (
          <div className="rounded-xl border border-dashed border-white/10 bg-[#101014] px-4 py-3 text-xs text-[#9C978E]">
            {emptyHint}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {people.map(renderPersonCard)}
          </div>
        )}
      </section>
    );
  };

  return (
    <div className="space-y-5" data-testid="relacionamentos-panel">
      {/* Divisórias Separadas: Parentes / Família, Romance, Amigos, Outros Contatos */}
      {renderGroupSection(
        'rel-group-family',
        'Parentes e Família',
        <Home className="w-3.5 h-3.5 text-[#D4AF37]" />,
        familyContacts
      )}

      {renderGroupSection(
        'rel-group-romance',
        'Romance e Cônjuge',
        <Heart className="w-3.5 h-3.5 text-rose-400" />,
        romanceContacts
      )}

      {renderGroupSection(
        'rel-group-friends',
        'Amigos',
        <Users className="w-3.5 h-3.5 text-sky-400" />,
        friendContacts,
        'Você ainda não possui amigos próximos. Acesse Atividades para fazer novas amizades.'
      )}

      {renderGroupSection(
        'rel-group-others',
        'Aliados e Contatos',
        <Shield className="w-3.5 h-3.5 text-amber-400" />,
        otherContacts
      )}

      {deceasedContacts.length > 0 && (
        <section className="rounded-xl border border-white/8 bg-[#101014] p-4 space-y-2.5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#9C978E] inline-flex items-center gap-1.5">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              className="w-3.5 h-3.5 text-[#D4AF37]/80 shrink-0"
            >
              <path d="M5 20h14" />
              <path d="M7 20v-9a5 5 0 0 1 10 0v9" />
              <path d="M12 8.5v5" />
              <path d="M9.75 10.75h4.5" />
            </svg>
            <span>Cemitério</span>
          </h3>
          <div className="flex flex-wrap gap-2 text-xs text-[#9C978E]">
            {deceasedContacts.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onSelectPerson(p)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/8 bg-[#16161C] hover:border-[#D4AF37]/40 hover:text-[#F4F1EA] transition-colors cursor-pointer"
              >
                <User className="w-3.5 h-3.5 text-[#D4AF37]/70 shrink-0" />
                <span>{p.name}</span>
                <RelationshipStatusBadge person={p} />
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Full NPC Interaction & Personality Dialogue Modal */}
      {activePerson && (
        <NpcInteractionModal
          person={activePerson}
          state={state}
          feedback={lastFeedback}
          onInteract={async (action, opts) => {
            const res = await onRelAction({
              type: action,
              personId: activePerson.id,
              giftId: opts?.giftId,
              killMethod: opts?.killMethod,
              assaultMethod: opts?.assaultMethod,
              bodyPart: opts?.bodyPart,
              amount: opts?.amount,
              conversation: opts?.conversation,
            });
            if (res.feedback) {
              setLastFeedback(res.feedback);
            }
          }}
          onProposeMarriage={() => {
            void onRelAction({ type: 'propose_marriage', personId: activePerson.id });
          }}
          onBreakUp={() => {
            void onRelAction({ type: 'break_up', personId: activePerson.id });
          }}
          onClose={() => {
            setActivePersonId(null);
            setLastFeedback(null);
          }}
        />
      )}
    </div>
  );
};
