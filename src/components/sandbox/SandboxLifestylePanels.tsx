import React from 'react';
import { Flame, Lock } from 'lucide-react';
import { formatCurrency } from '../../game/engine';
import { PRISON_CONTRABAND_ITEMS, PRISON_FACTIONS } from '../../game/sandbox';
import { GameState, PrisonContrabandId, PrisonFactionId } from '../../game/types';

interface PrisonExtraPanelProps {
  state: GameState;
  onJoinFaction: (factionId: PrisonFactionId) => void;
  onBuyContraband: (itemId: PrisonContrabandId) => void;
}

export const PrisonExtraPanel: React.FC<PrisonExtraPanelProps> = ({
  state,
  onJoinFaction,
  onBuyContraband,
}) => {
  const sb = state.sandbox;
  const round = sb?.roundNumber ?? 1;
  const extra = sb?.prisonExtra;
  const activeFaction = extra?.faction ?? 'nenhuma';
  const owned = extra?.contrabandOwned ?? [];
  const contrabandDone = extra?.lastContrabandRound === round;

  return (
    <section
      data-testid="prison-extra-panel"
      className="rounded-xl border border-white/10 bg-[#121216] p-4 sm:p-5 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-display text-sm sm:text-base font-bold text-[#F4F1EA] flex items-center gap-2">
          <Lock className="w-4 h-4 text-[#D4AF37] shrink-0" />
          <span>Vida Interna &amp; Contatos do Presídio</span>
        </h3>
        <span className="text-[11px] font-mono-num text-[#9C978E]">
          Rodada {round} · Itens: {owned.length}
        </span>
      </div>

      {/* Prison Factions */}
      <div className="space-y-2">
        <div className="text-xs font-semibold text-[#D4AF37]">Facção da Cela</div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
          {PRISON_FACTIONS.map((fac) => {
            const active = activeFaction === fac.id;
            return (
              <button
                key={fac.id}
                type="button"
                data-testid={`prison-faction-${fac.id}`}
                onClick={() => onJoinFaction(fac.id)}
                className={`min-h-[44px] text-left rounded-xl border p-3 transition-colors cursor-pointer ${
                  active
                    ? 'border-[#D4AF37] bg-[#211C10]'
                    : 'border-white/10 bg-[#17171E] hover:border-white/25'
                }`}
              >
                <div className="text-xs font-bold text-[#F4F1EA]">{fac.name}</div>
                <p className="text-[11px] text-[#9C978E] mt-1 leading-snug">{fac.summary}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Contraband Market */}
      <div className="space-y-2">
        <div className="text-xs font-semibold text-[#D4AF37] flex items-center gap-1.5">
          <Flame className="w-3.5 h-3.5 shrink-0" />
          <span>Mercado Paralelo da Penitenciária</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {PRISON_CONTRABAND_ITEMS.map((item) => {
            const hasItem = owned.includes(item.id);
            const discount = activeFaction === 'irmaos_patio' ? 0.85 : 1;
            const price = Math.round(item.cost * discount);
            return (
              <button
                key={item.id}
                type="button"
                data-testid={`contraband-${item.id}`}
                disabled={contrabandDone || hasItem}
                onClick={() => onBuyContraband(item.id)}
                className="min-h-[48px] text-left rounded-xl border border-white/10 bg-[#17171E] hover:border-[#D4AF37]/45 disabled:opacity-45 disabled:cursor-not-allowed p-3 cursor-pointer"
              >
                <div className="flex items-start justify-between gap-2 text-xs">
                  <span className="font-bold text-[#F4F1EA]">{item.name}</span>
                  <span className="font-mono-num text-[#D4AF37] shrink-0">
                    {hasItem ? 'Adquirido' : formatCurrency(price)}
                  </span>
                </div>
                <p className="text-[11px] text-[#9C978E] mt-1 leading-snug">
                  {item.summary} · Flagra: {Math.round(item.discoveryChance * 100)}%
                </p>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
