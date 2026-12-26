import React from 'react';
import {
  AlertTriangle,
  Eye,
  Handshake,
  Search,
  ShieldAlert,
  Skull,
  UserMinus,
} from 'lucide-react';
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
}

export const SandboxOrgPanels: React.FC<MoleAndDiplomacyPanelProps> = ({
  state,
  onMoleAction,
  onDiplomacyAction,
}) => {
  const sb = state.sandbox;
  const imprisoned = state.police.imprisoned;
  const myOrg = state.membership
    ? state.organizations.find((o) => o.id === state.membership?.orgId)
    : null;
  const mole = sb?.mole;

  if (!state.membership) {
    return null;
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
                    ? `Aliança (${treaty.monthsLeft} ${treaty.monthsLeft === 1 ? 'rodada' : 'rodadas'})`
                    : treaty?.status === 'truce'
                    ? `Trégua (${treaty.monthsLeft} ${treaty.monthsLeft === 1 ? 'rodada' : 'rodadas'})`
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
