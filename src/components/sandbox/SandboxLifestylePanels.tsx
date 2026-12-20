import React from 'react';
import {
  AlertTriangle,
  HeartPulse,
  Lock,
  PartyPopper,
  Shield,
  ShieldCheck,
  Sparkles,
  Users,
  Phone,
  Flame,
} from 'lucide-react';
import { formatCurrency } from '../../game/engine';
import {
  HABIT_CATALOG,
  PRISON_CONTRABAND_ITEMS,
  PRISON_FACTIONS,
  SECURITY_TIERS,
  getSecurityTierDef,
} from '../../game/sandbox';
import {
  GameState,
  HabitId,
  PrisonContrabandId,
  PrisonFactionId,
  SecurityTierId,
} from '../../game/types';

interface SecurityHabitsPanelProps {
  state: GameState;
  onSelectSecurity: (tierId: SecurityTierId) => void;
  onIndulgeHabit: (habitId: HabitId) => void;
  onRehabHabit: (habitId: HabitId) => void;
}

export const SecurityHabitsPanel: React.FC<SecurityHabitsPanelProps> = ({
  state,
  onSelectSecurity,
  onIndulgeHabit,
  onRehabHabit,
}) => {
  const sb = state.sandbox;
  const activeTier = getSecurityTierDef(sb?.securityTier || 'nenhuma');
  const imprisoned = state.police.imprisoned;
  const isAdult = state.character.age >= 18;

  if (!isAdult) return null;

  return (
    <div className="space-y-4">
      {/* Personal Security & Bodyguards */}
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
              {activeTier.monthlyCost > 0 ? `${formatCurrency(activeTier.monthlyCost)}/mês` : 'Gratuito'}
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
                  {tier.monthlyCost > 0 ? `${formatCurrency(tier.monthlyCost)}/mês` : '$0/mês'} ·{' '}
                  <span className="text-emerald-400">{tier.protectionPct}% defesa</span>
                </div>
                <p className="text-[11px] text-[#9C978E] leading-snug">{tier.summary}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Habits & Addictions */}
      <section
        data-testid="habits-panel"
        className="rounded-xl border border-white/10 bg-[#121216] p-4 sm:p-5 space-y-3.5"
      >
        <div className="space-y-0.5">
          <h3 className="font-display text-sm sm:text-base font-bold text-[#F4F1EA] flex items-center gap-2">
            <PartyPopper className="w-4 h-4 text-[#D4AF37] shrink-0" />
            <span>Hábitos, Prazeres &amp; Vícios</span>
          </h3>
          <p className="text-xs text-[#9C978E] leading-relaxed">
            Aliviam a mente rápido e sobem Felicidade, mas acima de 35% de dependência passam a drenar saúde e dinheiro todo mês.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {HABIT_CATALOG.map((def) => {
            const slot = sb?.habits?.[def.id] ?? { id: def.id, level: 0, timesUsed: 0, lastUsedRound: 0 };
            const highRisk = slot.level >= 35;
            return (
              <div
                key={def.id}
                data-testid={`habit-card-${def.id}`}
                className={`rounded-xl border p-3.5 flex flex-col justify-between gap-3 ${
                  slot.level >= 70
                    ? 'border-red-500/60 bg-[#211214]'
                    : highRisk
                    ? 'border-amber-600/50 bg-[#1C1711]'
                    : 'border-white/10 bg-[#17171E]'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-sm font-bold text-[#F4F1EA] leading-snug">{def.name}</span>
                    <span className="font-mono-num text-xs text-[#D4AF37] shrink-0">
                      {formatCurrency(def.cost)}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#A6A199] leading-snug">{def.summary}</p>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-[#9C978E] inline-flex items-center gap-1">
                        {highRisk && <AlertTriangle className="w-3 h-3 text-amber-400" />}
                        Dependência
                      </span>
                      <span
                        className={`font-mono-num font-bold ${
                          slot.level >= 70
                            ? 'text-red-400'
                            : highRisk
                            ? 'text-amber-300'
                            : 'text-[#C5C0B8]'
                        }`}
                      >
                        {slot.level}/100
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          slot.level >= 70
                            ? 'bg-red-500'
                            : highRisk
                            ? 'bg-amber-500'
                            : 'bg-[#D4AF37]'
                        }`}
                        style={{ width: `${Math.max(2, slot.level)}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <button
                    type="button"
                    data-testid={`habit-indulge-${def.id}`}
                    disabled={imprisoned}
                    onClick={() => onIndulgeHabit(def.id)}
                    className="w-full min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#991B1B] hover:bg-[#B91C1C] disabled:opacity-45 text-xs font-semibold text-[#F4F1EA] cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 shrink-0" />
                    <span>Aproveitar (+{def.happinessGain} Felicidade)</span>
                  </button>

                  {slot.level > 0 && (
                    <button
                      type="button"
                      data-testid={`habit-rehab-${def.id}`}
                      disabled={imprisoned}
                      onClick={() => onRehabHabit(def.id)}
                      className="w-full min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-lg border border-emerald-700/50 bg-[#101D17] hover:bg-[#172B22] disabled:opacity-45 text-xs font-semibold text-emerald-300 cursor-pointer"
                    >
                      <HeartPulse className="w-3.5 h-3.5 shrink-0" />
                      <span>Reabilitação ({formatCurrency(def.rehabCost)})</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};

interface PrisonExtraPanelProps {
  state: GameState;
  onJoinFaction: (factionId: PrisonFactionId) => void;
  onBuyContraband: (itemId: PrisonContrabandId) => void;
  onFamilyVisit: () => void;
  onOrderHit: () => void;
}

export const PrisonExtraPanel: React.FC<PrisonExtraPanelProps> = ({
  state,
  onJoinFaction,
  onBuyContraband,
  onFamilyVisit,
  onOrderHit,
}) => {
  const sb = state.sandbox;
  const round = sb?.roundNumber ?? 1;
  const extra = sb?.prisonExtra;
  const activeFaction = extra?.faction ?? 'nenhuma';
  const owned = extra?.contrabandOwned ?? [];
  const visitDone = extra?.lastVisitRound === round;
  const orderDone = extra?.lastOrderRound === round;
  const contrabandDone = extra?.lastContrabandRound === round;
  const hasPowerToOrder =
    (state.membership && ['Caporegime', 'Subchefe', 'Conselheiro', 'Chefe'].includes(state.membership.rank)) ||
    state.police.prisonRespect >= 50 ||
    owned.includes('celular');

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

      {/* Visits + Order from inside */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button
          type="button"
          data-testid="prison-family-visit-btn"
          disabled={visitDone}
          onClick={onFamilyVisit}
          className="min-h-[52px] text-left rounded-xl border border-sky-700/45 bg-[#101820] hover:bg-[#16222E] disabled:opacity-45 disabled:cursor-not-allowed p-3.5 cursor-pointer"
        >
          <div className="flex items-center gap-2 text-xs font-bold text-sky-300">
            <Users className="w-4 h-4 shrink-0" />
            <span>{visitDone ? 'Visita já realizada nesta rodada' : 'Receber Visita Familiar ou Íntima'}</span>
          </div>
          <p className="text-[11px] text-[#A6B2BE] mt-1">
            Fortalece laços fora das grades e eleva bastante sua Felicidade.
          </p>
        </button>

        <button
          type="button"
          data-testid="prison-order-hit-btn"
          disabled={orderDone || !hasPowerToOrder}
          onClick={onOrderHit}
          className="min-h-[52px] text-left rounded-xl border border-red-700/50 bg-[#201114] hover:bg-[#2C171B] disabled:opacity-45 disabled:cursor-not-allowed p-3.5 cursor-pointer"
        >
          <div className="flex items-center gap-2 text-xs font-bold text-red-300">
            <Phone className="w-4 h-4 shrink-0" />
            <span>
              {orderDone
                ? 'Ordem já enviada nesta rodada'
                : 'Comandar Operação da Cela'}
            </span>
          </div>
          <p className="text-[11px] text-[#C0A6AA] mt-1">
            {hasPowerToOrder
              ? 'Encomende um serviço lá fora com chance de lucro alto e risco de grampo.'
              : 'Requer Caporegime+, 50 de Respeito interno ou Telefone Descartável.'}
          </p>
        </button>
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
