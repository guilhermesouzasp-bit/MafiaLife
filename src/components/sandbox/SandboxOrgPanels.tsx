import React, { useState } from 'react';
import {
  AlertTriangle,
  Eye,
  Handshake,
  Search,
  ShieldAlert,
  Skull,
  Swords,
  UserMinus,
  UserPlus,
  Users,
} from 'lucide-react';
import { formatCurrency } from '../../game/engine';
import { getStreetGangMonthlyIncome, getStreetGangTierLabel } from '../../game/sandbox';
import { GameState } from '../../game/types';

interface MoleAndDiplomacyPanelProps {
  state: GameState;
  onMoleAction: (
    action:
      | { type: 'investigate_mole' }
      | { type: 'interrogate_suspect'; suspectId: string }
      | { type: 'expel_suspect'; suspectId: string }
      | { type: 'eliminate_suspect'; suspectId: string }
  ) => void;
  onDiplomacyAction: (action: {
    type: 'propose_truce' | 'form_alliance' | 'declare_war';
    targetOrgId: string;
  }) => void;
  onGangAction: (
    action:
      | { type: 'found_gang'; name: string }
      | { type: 'recruit_member' }
      | { type: 'run_gang_op' }
      | { type: 'upgrade_gang' }
  ) => void;
}

export const SandboxOrgPanels: React.FC<MoleAndDiplomacyPanelProps> = ({
  state,
  onMoleAction,
  onDiplomacyAction,
  onGangAction,
}) => {
  const [gangName, setGangName] = useState(`Bando ${state.character.lastName}`);
  const sb = state.sandbox;
  const imprisoned = state.police.imprisoned;
  const myOrg = state.membership
    ? state.organizations.find((o) => o.id === state.membership?.orgId)
    : null;
  const mole = sb?.mole;
  const gang = sb?.streetGang;
  const round = sb?.roundNumber ?? 1;

  if (!state.membership) {
    return (
      <section
        data-testid="street-gang-panel"
        className="rounded-xl border border-[#D4AF37]/35 bg-[#141310] p-4 sm:p-5 space-y-4"
      >
        <div className="space-y-0.5">
          <h3 className="font-display text-sm sm:text-base font-bold text-[#F4F1EA] flex items-center gap-2">
            <Users className="w-4 h-4 text-[#D4AF37] shrink-0" />
            <span>Sua Gangue Própria (Independente)</span>
          </h3>
          <p className="text-xs text-[#B5AEA2] leading-relaxed">
            Sem vínculo com nenhuma grande Família? Forme seu próprio bando de bairro, recrute aliados e cresça até desafiar os grandes.
          </p>
        </div>

        {!gang ? (
          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={gangName}
              maxLength={32}
              disabled={imprisoned}
              onChange={(e) => setGangName(e.target.value)}
              placeholder="Nome da sua gangue"
              aria-label="Nome da gangue própria"
              className="flex-1 min-h-[44px] rounded-lg border border-white/15 bg-[#19181F] px-3.5 text-sm text-[#F4F1EA] focus:outline-none focus:border-[#D4AF37]"
            />
            <button
              type="button"
              data-testid="found-gang-btn"
              disabled={imprisoned}
              onClick={() => onGangAction({ type: 'found_gang', name: gangName })}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 rounded-lg bg-[#991B1B] hover:bg-[#B91C1C] disabled:opacity-45 text-xs font-bold text-[#F4F1EA] cursor-pointer whitespace-nowrap"
            >
              <UserPlus className="w-4 h-4 shrink-0" />
              <span>Fundar Gangue ($3.500)</span>
            </button>
          </div>
        ) : (
          <div className="space-y-3.5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
              <div className="rounded-lg border border-white/10 bg-[#18171C] p-3">
                <div className="text-[11px] text-[#9C978E]">Gangue</div>
                <div className="font-bold text-[#F4F1EA] mt-0.5 break-words">{gang.name}</div>
              </div>
              <div className="rounded-lg border border-white/10 bg-[#18171C] p-3">
                <div className="text-[11px] text-[#9C978E]">Nível</div>
                <div className="font-bold text-[#D4AF37] mt-0.5 break-words">
                  {getStreetGangTierLabel(gang.tier)}
                </div>
              </div>
              <div className="rounded-lg border border-white/10 bg-[#18171C] p-3">
                <div className="text-[11px] text-[#9C978E]">Influência</div>
                <div className="font-mono-num font-bold text-[#F4F1EA] mt-0.5">{gang.clout}/100</div>
              </div>
              <div className="rounded-lg border border-white/10 bg-[#18171C] p-3">
                <div className="text-[11px] text-[#9C978E]">Renda Est.</div>
                <div className="font-mono-num font-bold text-emerald-400 mt-0.5">
                  +{formatCurrency(getStreetGangMonthlyIncome(gang))}/mês
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                data-testid="gang-op-btn"
                disabled={imprisoned || gang.lastOpRound === round}
                onClick={() => onGangAction({ type: 'run_gang_op' })}
                className="min-h-[42px] inline-flex items-center gap-1.5 px-4 rounded-lg bg-[#991B1B] hover:bg-[#B91C1C] disabled:opacity-45 text-xs font-semibold text-[#F4F1EA] cursor-pointer"
              >
                <Swords className="w-4 h-4 shrink-0" />
                <span>{gang.lastOpRound === round ? 'Operação feita nesta rodada' : 'Operação de Rua'}</span>
              </button>

              <button
                type="button"
                data-testid="gang-recruit-btn"
                disabled={imprisoned}
                onClick={() => onGangAction({ type: 'recruit_member' })}
                className="min-h-[42px] inline-flex items-center gap-1.5 px-4 rounded-lg border border-[#D4AF37]/50 bg-[#201B11] hover:bg-[#2B2416] disabled:opacity-45 text-xs font-semibold text-[#D4AF37] cursor-pointer"
              >
                <UserPlus className="w-4 h-4 shrink-0" />
                <span>Recrutar Aliado ({formatCurrency(1800 + gang.members.length * 600)})</span>
              </button>

              {gang.tier < 3 && (
                <button
                  type="button"
                  data-testid="gang-upgrade-btn"
                  disabled={imprisoned}
                  onClick={() => onGangAction({ type: 'upgrade_gang' })}
                  className="min-h-[42px] inline-flex items-center gap-1.5 px-4 rounded-lg bg-[#D4AF37] hover:bg-[#E2BE48] disabled:opacity-45 text-xs font-bold text-[#09090B] cursor-pointer"
                >
                  <span>
                    Evoluir ({gang.tier === 1 ? '$18.000 · 35 influ.' : '$55.000 · 65 influ.'})
                  </span>
                </button>
              )}
            </div>

            <div className="divide-y divide-white/8 rounded-xl border border-white/8 bg-[#17161B]">
              {gang.members.map((m) => (
                <div key={m.id} className="px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
                  <div>
                    <span className="font-semibold text-[#F4F1EA]">{m.name}</span>
                    <span className="text-[#8E8A82]"> · {m.role}</span>
                  </div>
                  <div className="font-mono-num text-[#B5B0A8]">
                    Lealdade {m.loyalty}% · Força {m.strength}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    );
  }

  return (
    <div className="space-y-4">
      {/* Internal Mole (X-9) Investigation Panel */}
      <section
        data-testid="mole-investigation-panel"
        className={`rounded-xl border p-4 sm:p-5 space-y-3.5 ${
          mole?.active ? 'border-red-600/60 bg-[#1B1113]' : 'border-white/10 bg-[#121216]'
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="space-y-0.5 min-w-0">
            <h3 className="font-display text-sm sm:text-base font-bold text-[#F4F1EA] flex items-center gap-2">
              {mole?.active ? (
                <ShieldAlert className="w-4 h-4 text-red-400 shrink-0" />
              ) : (
                <Eye className="w-4 h-4 text-[#D4AF37] shrink-0" />
              )}
              <span>Investigação Interna &amp; X-9</span>
            </h3>
            <p className="text-xs text-[#A6A199] leading-relaxed">
              {mole?.active
                ? 'Há suspeita real de infiltrado vazando informações da Família para a polícia.'
                : 'Faça varreduras preventivas para detectar informantes antes que entreguem suas operações.'}
            </p>
          </div>
          <button
            type="button"
            data-testid="investigate-mole-btn"
            disabled={imprisoned}
            onClick={() => onMoleAction({ type: 'investigate_mole' })}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 rounded-lg border border-[#D4AF37]/50 bg-[#201B11] hover:bg-[#2B2416] disabled:opacity-45 text-xs font-semibold text-[#D4AF37] cursor-pointer shrink-0"
          >
            <Search className="w-3.5 h-3.5 shrink-0" />
            <span>{mole?.active ? 'Aprofundar Pistas ($4.000)' : 'Abrir Varredura ($3.500)'}</span>
          </button>
        </div>

        {mole?.active && (
          <div className="space-y-3">
            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-red-200 inline-flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 text-red-400" />
                  Risco de Vazamento à Polícia
                </span>
                <span className="font-mono-num font-bold text-red-400">{mole.exposureRisk}/100</span>
              </div>
              <div className="h-2 rounded-full bg-black/40 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-500 to-red-600 transition-all"
                  style={{ width: `${Math.max(4, mole.exposureRisk)}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
              {mole.suspects.map((s) => (
                <div
                  key={s.id}
                  data-testid={`mole-suspect-${s.id}`}
                  className="rounded-xl border border-white/10 bg-[#141012] p-3 flex flex-col justify-between gap-2.5"
                >
                  <div className="space-y-1">
                    <div className="text-xs font-bold text-[#F4F1EA]">{s.name}</div>
                    <div className="text-[11px] text-[#D4AF37]">{s.roleLabel} · {s.age} anos</div>
                    <p className="text-[11px] text-[#A6A199] leading-snug">{s.alibi}</p>
                    <div className="text-[11px] font-mono-num text-[#E4E0D8] pt-1">
                      Suspeita: <strong className="text-amber-300">{s.suspicionScore}%</strong>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-1.5">
                    <button
                      type="button"
                      disabled={imprisoned || s.interrogated}
                      onClick={() => onMoleAction({ type: 'interrogate_suspect', suspectId: s.id })}
                      className="min-h-[38px] rounded-lg border border-white/15 bg-[#1D191B] hover:bg-[#272224] disabled:opacity-45 text-[11px] font-semibold text-[#F4F1EA] cursor-pointer"
                    >
                      {s.interrogated ? 'Já Interrogado' : 'Interrogar'}
                    </button>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        disabled={imprisoned}
                        onClick={() => onMoleAction({ type: 'expel_suspect', suspectId: s.id })}
                        className="min-h-[38px] inline-flex items-center justify-center gap-1 rounded-lg border border-amber-700/50 bg-[#231B11] hover:bg-[#302415] disabled:opacity-45 text-[11px] font-semibold text-amber-300 cursor-pointer"
                      >
                        <UserMinus className="w-3 h-3 shrink-0" />
                        <span>Expulsar</span>
                      </button>
                      <button
                        type="button"
                        disabled={imprisoned}
                        onClick={() => onMoleAction({ type: 'eliminate_suspect', suspectId: s.id })}
                        className="min-h-[38px] inline-flex items-center justify-center gap-1 rounded-lg bg-[#991B1B] hover:bg-[#B91C1C] disabled:opacity-45 text-[11px] font-semibold text-[#F4F1EA] cursor-pointer"
                      >
                        <Skull className="w-3 h-3 shrink-0" />
                        <span>Eliminar</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Family Diplomacy: Truces, Alliances & Street Wars */}
      {myOrg && (
        <section
          data-testid="family-diplomacy-panel"
          className="rounded-xl border border-white/10 bg-[#121216] p-4 sm:p-5 space-y-3"
        >
          <div className="space-y-0.5">
            <h3 className="font-display text-sm sm:text-base font-bold text-[#F4F1EA] flex items-center gap-2">
              <Handshake className="w-4 h-4 text-[#D4AF37] shrink-0" />
              <span>Diplomacia &amp; Guerras de Rua</span>
            </h3>
            <p className="text-xs text-[#9C978E]">
              Negocie tréguas, feche alianças secretas lucrativas ou declare guerra aberta contra rivais.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {state.organizations
              .filter((o) => o.id !== myOrg.id)
              .map((rival) => {
                const rel = myOrg.relations[rival.id] ?? 0;
                const treaty = sb?.diplomacy?.[rival.id];
                const statusLabel =
                  treaty?.status === 'alliance'
                    ? `Aliança (${treaty.monthsLeft} rod.)`
                    : treaty?.status === 'truce'
                    ? `Trégua (${treaty.monthsLeft} rod.)`
                    : treaty?.status === 'war'
                    ? 'Em Guerra'
                    : rel <= -20
                    ? 'Hostil'
                    : rel >= 15
                    ? 'Aliada'
                    : 'Neutra';

                return (
                  <div
                    key={rival.id}
                    className="rounded-xl border border-white/10 bg-[#17171E] p-3.5 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <div className="font-bold text-[#F4F1EA] leading-snug">{rival.name}</div>
                        <div className="text-[11px] text-[#9C978E] mt-0.5">
                          Poder {rival.power} · Relação {rel}
                        </div>
                      </div>
                      <span
                        className={`text-[11px] font-semibold shrink-0 ${
                          treaty?.status === 'war'
                            ? 'text-red-400'
                            : treaty?.status === 'alliance'
                            ? 'text-emerald-400'
                            : treaty?.status === 'truce'
                            ? 'text-sky-300'
                            : 'text-[#C5C0B8]'
                        }`}
                      >
                        {statusLabel}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-1.5">
                      <button
                        type="button"
                        disabled={imprisoned}
                        onClick={() => onDiplomacyAction({ type: 'propose_truce', targetOrgId: rival.id })}
                        className="min-h-[38px] px-2 rounded-lg border border-sky-700/45 bg-[#101820] hover:bg-[#16222E] disabled:opacity-45 text-[11px] font-semibold text-sky-300 cursor-pointer"
                      >
                        Trégua ($8 mil)
                      </button>
                      <button
                        type="button"
                        disabled={imprisoned}
                        onClick={() => onDiplomacyAction({ type: 'form_alliance', targetOrgId: rival.id })}
                        className="min-h-[38px] px-2 rounded-lg border border-emerald-700/45 bg-[#101D17] hover:bg-[#172A21] disabled:opacity-45 text-[11px] font-semibold text-emerald-300 cursor-pointer"
                      >
                        Aliança ($15 mil)
                      </button>
                      <button
                        type="button"
                        disabled={imprisoned}
                        onClick={() => onDiplomacyAction({ type: 'declare_war', targetOrgId: rival.id })}
                        className="min-h-[38px] px-2 rounded-lg bg-[#991B1B] hover:bg-[#B91C1C] disabled:opacity-45 text-[11px] font-semibold text-[#F4F1EA] cursor-pointer"
                      >
                        Guerra
                      </button>
                    </div>
                  </div>
                );
              })}
          </div>
        </section>
      )}
    </div>
  );
};
