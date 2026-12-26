import React from 'react';
import {
  Flame,
  Lock,
  Shield,
  ShieldCheck,
} from 'lucide-react';
import { formatCurrency } from '../../game/engine';
import {
  PRISON_CONTRABAND_ITEMS,
  PRISON_FACTIONS,
  SECURITY_TIERS,
  getSecurityTierDef,
} from '../../game/sandbox';
import {
  GameState,
  PrisonContrabandId,
  PrisonFactionId,
  SecurityTierId,
} from '../../game/types';

interface SecurityHabitsPanelProps {
  state: GameState;
  onSelectSecurity: (tierId: SecurityTierId) => void;
}

export const SecurityHabitsPanel: React.FC<SecurityHabitsPanelProps> = ({
  state,
  onSelectSecurity,
}) => {
  const sb = state.sandbox;
  const activeTier = getSecurityTierDef(sb?.securityTier || 'nenhuma');
  const imprisoned = state.police.imprisoned;
  const isAdult = state.character.age >= 18;

  if (!isAdult) return null;

  return (
    <section
      data-testid="security-panel"
      className="rounded-xl border border-white/10 bg-[#121216] p-4 sm:p-5 space-y-3.5"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-0.5 min-w-0">
          <h3 className="font-display text-sm sm:text-base font-bold text-[#F4F1EA] flex items-center gap-2">
            <Shield className="w-4 h-4 text-[#D4AF37] shrink-0" />
            <span>Segurança Pessoal &amp; Guarda-Costas</span>
          </h3>
          <p className="text-xs text-[#9C978E] leading-relaxed">
            Reduz danos de emboscadas, cobranças de agiotas e vazamentos contra você.
          </p>
        </div>
        <div className="text-right font-mono-num shrink-0">
          <div className="text-xs font-bold text-[#D4AF37]">{activeTier.protectionPct}% proteção</div>
          <div className="text-[11px] text-[#9C978E]">
            {activeTier.monthlyCost > 0 ? `${formatCurrency(activeTier.monthlyCost)}/rodada` : 'Gratuito'}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
        {SECURITY_TIERS.map((tier) => {
          const active = tier.id === activeTier.id;
          return (
            <button
              key={tier.id}
              type="button"
              data-testid={`security-tier-${tier.id}`}
              disabled={imprisoned || active}
              onClick={() => onSelectSecurity(tier.id)}
              className={`min-h-[44px] text-left rounded-xl border p-3.5 space-y-1.5 transition-colors ${
                active
                  ? 'border-[#D4AF37] bg-[#1E1A10] cursor-default'
                  : imprisoned
                  ? 'border-white/6 bg-[#15151B] opacity-50 cursor-not-allowed'
                  : 'border-white/10 bg-[#17171E] hover:border-[#D4AF37]/50 cursor-pointer'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-xs sm:text-sm font-bold text-[#F4F1EA] leading-snug">
                  {tier.name}
                </span>
                {active && <ShieldCheck className="w-4 h-4 text-[#D4AF37] shrink-0" />}
              </div>
              <div className="text-xs font-mono-num text-[#D4AF37]">
                {tier.monthlyCost > 0 ? `${formatCurrency(tier.monthlyCost)}/rodada` : '$0/rodada'} ·{' '}
                <span className="text-emerald-400">{tier.protectionPct}% defesa</span>
              </div>
              <p className="text-[11px] text-[#9C978E] leading-snug">{tier.summary}</p>
            </button>
          );
        })}
      </div>
    </section>
  );
};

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
