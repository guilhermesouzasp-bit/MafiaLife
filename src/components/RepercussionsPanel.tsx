import React from 'react';
import { ShieldAlert } from 'lucide-react';
import { formatCurrency } from '../game/engine';
import { playUiClick } from '../game/sound';
import { ConsequenceActionId, GameState } from '../game/types';

interface RepercussionsPanelProps {
  state: GameState;
  onConsequenceAction?: (consequenceId: string, action: ConsequenceActionId) => void;
}

/**
 * Repercussões ativas da Família: ameaças com prazo visível que o jogador pode
 * pagar, intimidar, adiar sumindo ou encarar antes do golpe.
 */
export const RepercussionsPanel: React.FC<RepercussionsPanelProps> = ({
  state,
  onConsequenceAction,
}) => {
  const consequences = (state.consequences ?? []).filter(
    (consequence) => (consequence.kind as string) !== 'cobranca' && consequence.kind !== 'confianca_org'
  );

  return (
    <section
      data-testid="familia-consequences-panel"
      className="noir-surface rounded-2xl border border-red-500/35 overflow-hidden"
    >
      <div className="h-px w-full bg-gradient-to-r from-transparent via-red-500/70 to-transparent" />
      <div className="px-3.5 py-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-xs sm:text-sm font-bold text-red-200 uppercase tracking-wider inline-flex items-center gap-1.5">
            <ShieldAlert className="w-4 h-4 text-red-400 shrink-0" />
            Diplomacia
          </h2>
          <span className="text-[11px] text-[#A6A199]">
            {consequences.length === 0
              ? 'Nenhuma ameaça ativa'
              : `${consequences.length} ${consequences.length === 1 ? 'ameaça ativa' : 'ameaças ativas'} · reaja antes do prazo`}
          </span>
        </div>

        {consequences.length === 0 && (
          <p className="rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-xs leading-relaxed text-[#C8C3BA]">
            Nenhuma repercussão está se formando contra você neste momento. Quando uma
            investigação, testemunha, retaliação ou tensão com a Família ganhar prazo,
            ela aparece aqui para você reagir.
          </p>
        )}

        {consequences.map((consequence) => (
          <article
            key={consequence.id}
            data-testid="consequence-card"
            className="rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 space-y-2"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#F4F1EA] break-words">{consequence.title}</p>
                <p className="text-[11px] leading-snug text-[#C8C3BA] break-words">
                  {consequence.description}
                </p>
                <p className="text-[11px] text-[#8E8A82] mt-0.5 break-words">
                  Origem: {consequence.sourceLabel}
                </p>
              </div>
              <div className="shrink-0 text-right">
                <p
                  className={`text-[11px] font-bold ${
                    consequence.monthsLeft <= 1 ? 'text-red-300' : 'text-amber-300'
                  }`}
                >
                  {consequence.monthsLeft <= 1
                    ? 'Cobra na próxima rodada'
                    : `${consequence.monthsLeft} rodadas restantes`}
                </p>
                <p
                  className="text-[11px] text-red-400"
                  aria-label={`Gravidade ${consequence.severity} de 3`}
                >
                  {'●'.repeat(consequence.severity)}
                  <span className="text-white/20">{'●'.repeat(3 - consequence.severity)}</span>
                </p>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              <button
                type="button"
                onClick={() => {
                  playUiClick();
                  onConsequenceAction?.(consequence.id, 'pagar');
                }}
                className="btn-tactile rounded-lg border border-[#D4AF37]/50 bg-[#231C0D] px-1.5 py-1.5 text-[11px] font-bold text-[#F5DF98] cursor-pointer"
              >
                Pagar
                <span className="block font-mono-num font-medium">
                  {formatCurrency(consequence.mitigationCost)}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  playUiClick();
                  onConsequenceAction?.(consequence.id, 'intimidar');
                }}
                className="btn-tactile rounded-lg border border-red-500/45 bg-red-950/30 px-1.5 py-1.5 text-[11px] font-bold text-red-100 cursor-pointer"
              >
                Intimidar
                <span className="block font-medium opacity-75">arriscado</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  playUiClick();
                  onConsequenceAction?.(consequence.id, 'sumir');
                }}
                className="btn-tactile rounded-lg border border-white/15 bg-white/5 px-1.5 py-1.5 text-[11px] font-bold text-[#E4E0D8] cursor-pointer"
              >
                Sumir
                <span className="block font-mono-num font-medium opacity-75">
                  {formatCurrency(Math.round(consequence.mitigationCost / 2))} · mais duas rodadas
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  playUiClick();
                  onConsequenceAction?.(consequence.id, 'encarar');
                }}
                className="btn-tactile rounded-lg border border-white/15 bg-white/5 px-1.5 py-1.5 text-[11px] font-bold text-[#E4E0D8] cursor-pointer"
              >
                Encarar
                <span className="block font-medium opacity-75">golpe menor agora</span>
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
};
