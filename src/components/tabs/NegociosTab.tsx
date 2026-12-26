import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowUpCircle,
  Award,
  Building2,
  Calculator,
  Check,
  CheckCircle2,
  DollarSign,
  EyeOff,
  Gift,
  Lock,
  Minus,
  Plus,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Store,
  TrendingUp,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import {
  ACCOUNTANT_BENEFITS,
  ACCOUNTANT_TIERS,
  BUSINESS_TEMPLATES,
  LARANJA_EXTERNAL_NAMES,
  NOMINEE_FEE_RATE,
} from '../../game/constants';
import {
  calculateBusinessAnnual,
  calculateReceitaRisk,
  formatCurrency,
  getAccountantMonthlyTotalCost,
} from '../../game/engine';
import {
  AccountantBenefitsLevel,
  AccountantTier,
  BusinessCategory,
  GameState,
} from '../../game/types';
import { AvatarPortrait } from '../AvatarPortrait';
import { MediaThumb } from '../MediaThumb';
import { GameInput } from '../VirtualKeyboard';

interface NegociosTabProps {
  state: GameState;
  onBusinessAction: (
    action:
      | { type: 'buy'; category: BusinessCategory; customName?: string; nomineeName?: string }
      | { type: 'hire_staff'; bizId: string }
      | { type: 'fire_staff'; bizId: string }
      | { type: 'upgrade'; bizId: string }
      | { type: 'toggle_illicit'; bizId: string }
      | { type: 'hire_accountant'; bizId: string; tier: AccountantTier }
      | { type: 'set_accountant_benefits'; bizId: string; benefitsLevel: AccountantBenefitsLevel }
      | { type: 'raise_accountant_salary'; bizId: string }
      | { type: 'bonus_accountant'; bizId: string }
      | { type: 'fire_accountant'; bizId: string }
      | { type: 'repair'; bizId: string }
      | { type: 'sell'; bizId: string }
  ) => void;
}

export const NegociosTab: React.FC<NegociosTabProps> = ({ state, onBusinessAction }) => {
  const [customNames, setCustomNames] = useState<Record<string, string>>({});
  const [showNewBusinessModal, setShowNewBusinessModal] = useState(false);
  const [laranjaModal, setLaranjaModal] = useState<{
    category: BusinessCategory;
    customName?: string;
    basePrice: number;
  } | null>(null);
  const [selectedNominee, setSelectedNominee] = useState<string>('');

  const imprisoned = state.police.imprisoned;
  const fugitive = Boolean(state.police.fugitive);

  const trustedNpcs = state.relationships.filter((r) => r.alive && r.relation >= 50);
  const nomineeOptions: Array<{ name: string; tag: string }> = [
    ...trustedNpcs.map((p) => ({ name: p.name, tag: `${p.role} · Relação ${p.relation}` })),
    ...LARANJA_EXTERNAL_NAMES.map((n) => ({ name: n, tag: 'Laranja Externo (+12%)' })),
  ];

  if (state.character.age < 18) {
    return (
      <div className="rounded-xl border border-white/10 bg-[#121216] p-5 text-center space-y-2">
        <Building2 className="w-8 h-8 text-[#D4AF37] mx-auto" />
        <h2 className="font-display text-[clamp(1rem,4vw,1.25rem)] font-bold text-[#F4F1EA] leading-snug break-words">
          Gestão Empresarial (A partir de 18 anos)
        </h2>
        <p className="text-sm text-[#A6A199]">
          Você poderá registrar estabelecimentos e administrar empresas assim que atingir a maioridade.
        </p>
      </div>
    );
  }

  const totals = state.businesses.reduce(
    (acc, b) => {
      const m = calculateBusinessAnnual(b);
      acc.rev += m.revenue;
      acc.exp += m.expense;
      return acc;
    },
    { rev: 0, exp: 0 }
  );

  const handleOpenBuy = (category: BusinessCategory, basePrice: number, customName?: string) => {
    if (fugitive) {
      setSelectedNominee(nomineeOptions[0]?.name || LARANJA_EXTERNAL_NAMES[0]);
      setLaranjaModal({ category, customName, basePrice });
      setShowNewBusinessModal(false);
      return;
    }
    onBusinessAction({ type: 'buy', category, customName });
    setShowNewBusinessModal(false);
  };

  return (
    <div className="space-y-3.5">
      {imprisoned && (
        <div className="flex items-start gap-2.5 rounded-xl border border-[#991B1B]/60 bg-[#231115] p-3.5 text-xs leading-relaxed text-red-100">
          <Lock className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
          <div>
            <strong>Acesso Bloqueado na Prisão:</strong> Você não pode comprar, vender, contratar ou reformar empresas enquanto cumpre pena.
          </div>
        </div>
      )}

      {!imprisoned && fugitive && (
        <div className="flex items-start gap-2.5 rounded-xl border border-red-700/60 bg-[#231014] p-3.5 text-xs leading-relaxed text-red-100">
          <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
          <div>
            <strong>Foragido (200%):</strong> Como seus direitos civis estão suspensos, a abertura de novas empresas exige o uso de uma <strong>pessoa Laranja</strong> para receber a titularidade (+{Math.round(NOMINEE_FEE_RATE * 100)}% de taxa).
          </div>
        </div>
      )}

      {/* Portfolio Summary */}
      <section className="rounded-xl border border-white/10 bg-[#121216] p-3.5">
        <div className="grid grid-cols-3 gap-2.5">
          <div className="min-w-0">
            <div className="text-[11px] text-[#9C978E] leading-tight">Estabelecimentos Ativos</div>
            <div className="font-mono-num text-lg sm:text-xl font-bold text-[#F4F1EA] mt-0.5 leading-tight">
              {state.businesses.length}
            </div>
          </div>
          <div className="min-w-0">
            <div className="text-[11px] text-[#9C978E] leading-tight">Receita Bruta por Rodada</div>
            <div className="font-mono-num text-base sm:text-xl font-bold text-emerald-400 mt-0.5 leading-tight whitespace-nowrap">
              {formatCurrency(Math.round(totals.rev / 12))}
            </div>
          </div>
          <div className="min-w-0">
            <div className="text-[11px] text-[#9C978E] leading-tight">Lucro Líquido por Rodada</div>
            <div
              className={`font-mono-num text-base sm:text-xl font-bold mt-0.5 leading-tight whitespace-nowrap ${
                totals.rev - totals.exp >= 0 ? 'text-emerald-400' : 'text-red-400'
              }`}
            >
              {totals.rev - totals.exp > 0 ? '+' : ''}
              {formatCurrency(Math.round((totals.rev - totals.exp) / 12))}
            </div>
          </div>
        </div>
      </section>

      {/* Clean Header Bar (estilo alternador Banco/Investimentos sem alternar) + botão "+" compacto */}
      <div className="flex items-center gap-2">
        <div
          data-testid="negocios-header-bar"
          className="flex-1 flex items-center justify-between gap-3 p-1 bg-[#141418] border border-white/8 rounded-lg"
        >
          <div className="flex-1 inline-flex items-center justify-center sm:justify-start gap-2 px-3 py-2 rounded-md bg-[#991B1B] text-[#F4F1EA] text-xs sm:text-sm font-medium">
            <Building2 className="w-4 h-4 shrink-0" />
            <span>Meus Negócios</span>
            <span className="font-mono-num text-[11px] opacity-90 ml-1">
              ({state.businesses.length})
            </span>
          </div>
        </div>

        <button
          type="button"
          data-testid="open-new-business-btn"
          aria-label="Abrir novo negócio"
          title="Abrir novo negócio"
          disabled={imprisoned}
          onClick={() => setShowNewBusinessModal(true)}
          className="w-10 h-10 rounded-lg bg-[#D4AF37] hover:bg-[#E2BE48] disabled:opacity-45 disabled:cursor-not-allowed text-[#09090B] font-bold inline-flex items-center justify-center cursor-pointer transition-colors shrink-0 shadow-sm"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
        </button>
      </div>

      {/* Empty state when player has no businesses yet */}
      {state.businesses.length === 0 && (
        <section
          data-testid="negocios-empty-state"
          className="rounded-xl border border-white/10 bg-[#121216] p-5 text-center space-y-2.5"
        >
          <Store className="w-8 h-8 text-[#D4AF37] mx-auto" />
          <div className="space-y-1">
            <h3 className="font-display text-base font-bold text-[#F4F1EA]">
              Nenhum estabelecimento aberto ainda
            </h3>
            <p className="text-xs text-[#A6A199] max-w-md mx-auto">
              Clique no botão <strong>+</strong> acima para escolher um ramo comercial e abrir sua primeira empresa.
            </p>
          </div>
          <button
            type="button"
            disabled={imprisoned}
            onClick={() => setShowNewBusinessModal(true)}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#991B1B] hover:bg-[#B91C1C] disabled:opacity-45 text-xs font-semibold text-[#F4F1EA] cursor-pointer"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>Explorar Opções de Negócios</span>
          </button>
        </section>
      )}

      {/* Owned Businesses */}
      {state.businesses.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center gap-2 min-w-0 sr-only">
            <Building2 className="w-5 h-5 text-[#D4AF37] shrink-0" />
            <h3 className="font-display text-[clamp(0.95rem,3.6vw,1.15rem)] font-bold text-[#F4F1EA] whitespace-nowrap">
              Seus Negócios
            </h3>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {state.businesses.map((biz) => {
              const metrics = calculateBusinessAnnual(biz);
              const net = metrics.revenue - metrics.expense;
              const upgradeCost = Math.round((biz.purchasePrice || biz.value) * 0.4 * biz.level);
              const imgSrc =
                biz.image || BUSINESS_TEMPLATES.find((t) => t.category === biz.category)?.image;
              const receitaRiskPct = Math.round(calculateReceitaRisk(biz) * 100);
              const acc = biz.accountant;

              return (
                <div
                  key={biz.id}
                  className="rounded-xl border border-white/10 bg-[#121216] overflow-hidden flex flex-col"
                >
                  <div className="relative h-24 w-full overflow-hidden border-b border-white/8">
                    <MediaThumb
                      src={imgSrc}
                      alt={biz.name}
                      kind="business"
                      className="w-full h-full"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#121216] via-[#121216]/50 to-transparent" />
                    <div className="absolute inset-x-0 bottom-0 p-3 space-y-1">
                      <div className="min-w-0">
                        <div className="text-[11px] text-[#D4AF37] font-medium leading-tight">
                          {biz.category} · Nível {biz.level} de 5
                        </div>
                        <h4 className="font-display text-base font-bold text-[#F4F1EA] leading-tight break-words">
                          {biz.name}
                        </h4>
                      </div>
                      <div className="font-mono-num flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
                        <span className={`text-[13px] font-bold whitespace-nowrap ${net >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                          Lucro: {net >= 0 ? '+' : ''}{formatCurrency(Math.round(net / 12))} por rodada
                        </span>
                        <span className="text-[11px] text-emerald-400 whitespace-nowrap">Receita +{formatCurrency(Math.round(metrics.revenue / 12))}</span>
                        <span className="text-[11px] text-red-400 whitespace-nowrap">Despesas -{formatCurrency(Math.round(metrics.expense / 12))}</span>
                      </div>
                    </div>
                  </div>

                  <div className="p-3.5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#A6A199]">
                      <div>
                        Valor:{' '}
                        <span className="font-mono-num text-[#F4F1EA] font-semibold">
                          {formatCurrency(biz.value)}
                        </span>{' '}
                        · Condição: <span className="font-mono-num">{biz.condition}%</span>
                      </div>
                      {biz.nomineeName && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-950/50 border border-amber-600/40 text-[11px] text-amber-300 font-medium">
                          <UserCheck className="w-3 h-3 shrink-0" />
                          Laranja: {biz.nomineeName}
                        </span>
                      )}
                    </div>

                    {/* Staff & Fachada Ativa Toggle */}
                    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 py-2 border-y border-white/8 text-xs">
                      <div className="flex items-center gap-2">
                        <Users className="w-4 h-4 text-[#D4AF37] shrink-0" />
                        <span>
                          Equipe: <strong className="font-mono-num">{biz.staffCount}/{biz.maxStaff}</strong>
                        </span>
                        <button
                          type="button"
                          disabled={imprisoned || biz.staffCount <= 1}
                          onClick={() => onBusinessAction({ type: 'fire_staff', bizId: biz.id })}
                          className="inline-flex items-center justify-center p-1 rounded bg-[#1D1D24] hover:bg-[#282832] disabled:opacity-40 cursor-pointer"
                          aria-label={`Reduzir equipe de ${biz.name}`}
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={imprisoned || biz.staffCount >= biz.maxStaff}
                          onClick={() => onBusinessAction({ type: 'hire_staff', bizId: biz.id })}
                          className="inline-flex items-center justify-center p-1 rounded bg-[#1D1D24] hover:bg-[#282832] disabled:opacity-40 cursor-pointer"
                          aria-label={`Contratar funcionário em ${biz.name}`}
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <button
                        type="button"
                        disabled={imprisoned}
                        onClick={() => onBusinessAction({ type: 'toggle_illicit', bizId: biz.id })}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border text-[11px] leading-tight text-left font-medium cursor-pointer transition-colors disabled:opacity-45 ${
                          biz.illicitFront
                            ? 'border-[#991B1B] bg-[#261114] text-red-200'
                            : !acc
                            ? 'border-amber-700/40 bg-[#1B1710] text-amber-200/90 hover:border-amber-500/60'
                            : 'border-[#D4AF37]/40 bg-[#18181F] text-[#F4F1EA] hover:border-[#D4AF37]'
                        }`}
                      >
                        {!acc && !biz.illicitFront ? (
                          <Lock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                        ) : biz.illicitFront ? (
                          <EyeOff className="w-3.5 h-3.5 text-red-300 shrink-0" />
                        ) : (
                          <ShieldCheck className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                        )}
                        <span>
                          {biz.illicitFront
                            ? 'Lavando Dinheiro (+48% Receita)'
                            : acc
                            ? 'Lavar Dinheiro'
                            : 'Lavar Dinheiro (Requer Contador)'}
                        </span>
                      </button>
                    </div>

                    <p className="text-[11px] text-[#8E8A82]">{biz.illicitOperationName}</p>

                    {/* Contabilidade & Receita Federal Sub-Panel */}
                    <div className="rounded-lg border border-white/10 bg-[#16161C] p-3 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#D4AF37]">
                          <Calculator className="w-4 h-4 shrink-0" />
                          <span>Contabilidade e Receita Federal</span>
                        </div>
                        {biz.illicitFront && (
                          <span
                            data-testid="receita-risk-badge"
                            className={`inline-flex items-center gap-1 font-mono-num text-[11px] font-bold ${
                              receitaRiskPct >= 25
                                ? 'text-red-400'
                                : receitaRiskPct >= 10
                                ? 'text-amber-400'
                                : 'text-emerald-400'
                            }`}
                          >
                            <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                            Risco na Receita Federal: {receitaRiskPct}% por rodada
                          </span>
                        )}
                      </div>

                      {!acc ? (
                        <div className="space-y-2.5">
                          <p className="text-[11px] text-[#A6A199] leading-relaxed">
                            Para <strong>Lavar Dinheiro</strong> e justificar a renda maior, contrate um contador. Um contador mal remunerado ou desleal eleva drasticamente a chance de denúncia à Receita Federal e fechamento definitivo do negócio.
                          </p>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            {(['junior', 'senior', 'especialista'] as AccountantTier[]).map((tier) => {
                              const def = ACCOUNTANT_TIERS[tier];
                              return (
                                <button
                                  key={tier}
                                  type="button"
                                  disabled={imprisoned}
                                  onClick={() =>
                                    onBusinessAction({ type: 'hire_accountant', bizId: biz.id, tier })
                                  }
                                  className="text-left px-3 py-2 rounded-lg border border-white/10 bg-[#1B1B23] hover:border-[#D4AF37]/60 disabled:opacity-45 cursor-pointer transition-colors"
                                >
                                  <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
                                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#F4F1EA]">
                                      <UserPlus className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                                      <span>{def.label}</span>
                                    </span>
                                    <span className="font-mono-num text-[11px] text-[#D4AF37] whitespace-nowrap">
                                      Taxa de contratação {formatCurrency(def.hiringFee)}
                                    </span>
                                  </div>
                                  <div className="font-mono-num text-[11px] text-[#A6A199] mt-0.5">
                                    Salário de {formatCurrency(def.monthlySalary)} por rodada · Competência {def.competence}%
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          <div className="flex items-center justify-between gap-2.5">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <AvatarPortrait
                                avatar={acc.avatar}
                                age={38}
                                size={36}
                                className="shrink-0 ring-1 ring-[#D4AF37]/40"
                              />
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-[#F4F1EA] break-words">
                                  {acc.name}{' '}
                                  <span className="text-[#D4AF37] font-medium">
                                    ({ACCOUNTANT_TIERS[acc.tier].label})
                                  </span>
                                </div>
                                <div className="font-mono-num text-[11px] text-[#A6A199]">
                                  Custo total de {formatCurrency(getAccountantMonthlyTotalCost(acc))} por rodada · Competência {acc.competence}%
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Accountant Loyalty Meter */}
                          <div className="space-y-1">
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="text-[#C5C0B8]">Lealdade</span>
                              <span
                                className={`font-mono-num font-bold ${
                                  acc.loyalty >= 70
                                    ? 'text-emerald-400'
                                    : acc.loyalty >= 45
                                    ? 'text-amber-400'
                                    : 'text-red-400'
                                }`}
                              >
                                {acc.loyalty}/100
                              </span>
                            </div>
                            <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all ${
                                  acc.loyalty >= 70
                                    ? 'bg-emerald-500'
                                    : acc.loyalty >= 45
                                    ? 'bg-amber-500'
                                    : 'bg-red-500'
                                }`}
                                style={{ width: `${acc.loyalty}%` }}
                              />
                            </div>
                          </div>

                          {/* Benefits Package Selector */}
                          <div className="space-y-1.5">
                            <div className="text-[11px] text-[#9C978E]">Pacote de Benefícios:</div>
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                              {([0, 1, 2, 3] as AccountantBenefitsLevel[]).map((lvl) => {
                                const ben = ACCOUNTANT_BENEFITS[lvl];
                                const active = acc.benefitsLevel === lvl;
                                return (
                                  <button
                                    key={lvl}
                                    type="button"
                                    disabled={imprisoned || active}
                                    onClick={() =>
                                      onBusinessAction({
                                        type: 'set_accountant_benefits',
                                        bizId: biz.id,
                                        benefitsLevel: lvl,
                                      })
                                    }
                                    className={`px-2 py-1.5 rounded text-left border text-[10px] leading-tight transition-colors ${
                                      active
                                        ? 'border-[#D4AF37] bg-[#241F12] text-[#D4AF37] font-semibold cursor-default'
                                        : 'border-white/10 bg-[#1B1B23] text-[#C5C0B8] hover:border-white/30 cursor-pointer disabled:opacity-45'
                                    }`}
                                  >
                                    <div className="flex items-center gap-1">
                                      <Award className="w-3 h-3 shrink-0" />
                                      <span>{ben.label}</span>
                                    </div>
                                    <div className="font-mono-num text-[#9C978E] mt-0.5">
                                      +{formatCurrency(ben.extraMonthlyCost)} por rodada
                                    </div>
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          {/* Symmetric 3-column Accountant Actions */}
                          <div className="grid grid-cols-3 gap-1.5 pt-0.5">
                            <button
                              type="button"
                              disabled={imprisoned}
                              onClick={() =>
                                onBusinessAction({ type: 'raise_accountant_salary', bizId: biz.id })
                              }
                              className="inline-flex items-center justify-center gap-1 px-1.5 py-2 rounded-md border border-[#D4AF37]/40 text-center leading-tight bg-[#1F1B12] hover:bg-[#2A2417] disabled:opacity-45 text-[11px] font-medium text-[#D4AF37] cursor-pointer"
                            >
                              <ArrowUpCircle className="w-3.5 h-3.5 shrink-0" />
                              <span>Aumento de 15% no Salário</span>
                            </button>
                            <button
                              type="button"
                              disabled={imprisoned}
                              onClick={() =>
                                onBusinessAction({ type: 'bonus_accountant', bizId: biz.id })
                              }
                              className="inline-flex items-center justify-center gap-1 px-1.5 py-2 rounded-md border border-emerald-700/50 text-center leading-tight bg-emerald-950/30 hover:bg-emerald-900/40 disabled:opacity-45 text-[11px] font-medium text-emerald-300 cursor-pointer"
                            >
                              <Gift className="w-3.5 h-3.5 shrink-0" />
                              <span>Bônus ({formatCurrency(Math.round(acc.monthlySalary * 1.5))})</span>
                            </button>
                            <button
                              type="button"
                              disabled={imprisoned}
                              onClick={() =>
                                onBusinessAction({ type: 'fire_accountant', bizId: biz.id })
                              }
                              className="inline-flex items-center justify-center gap-1 px-1.5 py-2 rounded-md border border-red-900/50 text-center leading-tight bg-red-950/30 hover:bg-red-900/45 disabled:opacity-45 text-[11px] text-red-200 cursor-pointer"
                            >
                              <UserMinus className="w-3.5 h-3.5 shrink-0" />
                              <span>Demitir Contador</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Symmetric Business Action Footer */}
                    <div className="grid grid-cols-3 gap-1.5">
                      <button
                        type="button"
                        disabled={imprisoned || biz.level >= 5}
                        onClick={() => onBusinessAction({ type: 'upgrade', bizId: biz.id })}
                        className="inline-flex items-center justify-center gap-1 px-1.5 py-2 rounded-lg bg-[#1D1A12] border border-[#D4AF37]/40 hover:bg-[#2A2416] disabled:opacity-40 text-[11px] leading-tight text-center font-medium text-[#D4AF37] cursor-pointer"
                      >
                        <TrendingUp className="w-3.5 h-3.5 shrink-0" />
                        <span>{biz.level >= 5 ? 'Nível Máximo' : `Melhorar (${formatCurrency(upgradeCost)})`}</span>
                      </button>

                      <button
                        type="button"
                        disabled={imprisoned || biz.condition >= 100}
                        onClick={() => onBusinessAction({ type: 'repair', bizId: biz.id })}
                        className="inline-flex items-center justify-center gap-1 px-1.5 py-2 rounded-lg bg-[#18181F] border border-white/12 hover:border-white/30 disabled:opacity-40 text-[11px] leading-tight text-center text-[#E4E0D8] cursor-pointer"
                      >
                        <Wrench className="w-3.5 h-3.5 shrink-0" />
                        <span>{biz.condition >= 100 ? 'Conservado (100%)' : 'Reformar'}</span>
                      </button>

                      <button
                        type="button"
                        disabled={imprisoned}
                        onClick={() => onBusinessAction({ type: 'sell', bizId: biz.id })}
                        className="inline-flex items-center justify-center gap-1 px-1.5 py-2 rounded-lg border border-red-800/70 bg-red-950/40 hover:bg-red-900/60 disabled:opacity-45 text-[11px] leading-tight text-center font-semibold text-red-100 cursor-pointer"
                      >
                        <DollarSign className="w-3.5 h-3.5 shrink-0" />
                        <span>Vender ({formatCurrency(biz.value)})</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Modal: Opções de Novos Negócios (aberto pelo botão "+") */}
      {showNewBusinessModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="new-business-modal-title"
          data-testid="new-business-modal"
          className="fixed inset-0 z-50 bg-black/82 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
        >
          <div className="w-full max-w-5xl max-h-[88vh] rounded-xl border border-[#D4AF37]/35 bg-[#101014] shadow-2xl overflow-hidden flex flex-col">
            <div className="px-4 py-3 border-b border-white/10 bg-[#15151B] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <Store className="w-5 h-5 text-[#D4AF37] shrink-0" />
                <div className="min-w-0">
                  <h3
                    id="new-business-modal-title"
                    className="font-display text-base sm:text-lg font-bold text-[#F4F1EA]"
                  >
                    Abrir Novo Negócio
                  </h3>
                  <p className="text-[11px] text-[#9C978E]">
                    Escolha o ramo comercial e personalize o nome do seu estabelecimento.
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Fechar opções de negócios"
                onClick={() => setShowNewBusinessModal(false)}
                className="p-2 rounded-lg border border-white/10 bg-[#1B1B23] hover:bg-[#252530] text-[#D6D2CA] cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 overflow-y-auto">
              <div className="grid grid-cols-1 min-[480px]:grid-cols-2 lg:grid-cols-4 gap-3">
                {BUSINESS_TEMPLATES.map((tpl) => {
                  const custom = customNames[tpl.category] || '';
                  const alreadyOwned = state.businesses.some((b) => b.category === tpl.category);
                  const displayPrice = fugitive
                    ? Math.round(tpl.purchasePrice * (1 + NOMINEE_FEE_RATE))
                    : tpl.purchasePrice;

                  return (
                    <div
                      key={tpl.category}
                      className={`rounded-xl border overflow-hidden flex flex-col justify-between ${
                        alreadyOwned
                          ? 'border-[#D4AF37]/30 bg-[#151412] opacity-80'
                          : 'border-white/10 bg-[#14141A]'
                      }`}
                    >
                      <div>
                        <div className="relative h-24 w-full overflow-hidden border-b border-white/8">
                          <MediaThumb
                            src={tpl.image}
                            alt={tpl.category}
                            kind="business"
                            className="w-full h-full"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-[#121216]/90 via-transparent to-transparent" />
                        </div>
                        <div className="p-3 space-y-1">
                          <div className="text-sm font-bold text-[#F4F1EA]">{tpl.category}</div>
                          <div className="font-mono-num text-sm text-[#D4AF37] font-semibold">
                            {formatCurrency(displayPrice)}
                            {fugitive && <span className="text-[10px] text-amber-300 ml-1">(com Laranja)</span>}
                          </div>
                          <div className="text-xs font-mono-num space-y-0.5">
                            <div className="text-emerald-400">
                              Receita: +{formatCurrency(Math.round(tpl.baseRevenue / 12))} por rodada
                            </div>
                            <div className="text-red-400">
                              Despesas: -{formatCurrency(Math.round(tpl.baseExpense / 12))} por rodada
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="px-3 pb-3 space-y-2 pt-2 border-t border-white/8">
                        <GameInput
                          id={`biz_name_${tpl.category}`}
                          label={`Nome de ${tpl.category}`}
                          mode="text"
                          disabled={alreadyOwned || imprisoned}
                          value={custom}
                          onValueChange={(val) =>
                            setCustomNames((prev) => ({ ...prev, [tpl.category]: val }))
                          }
                          placeholder={tpl.defaultNames[0]}
                          maxLength={28}
                          className="w-full rounded-lg bg-[#18181F] border border-white/10 px-2.5 py-1.5 text-xs text-[#F4F1EA] disabled:opacity-50"
                          ariaLabel={`Nome personalizado para ${tpl.category}`}
                        />
                        <button
                          type="button"
                          disabled={alreadyOwned || imprisoned}
                          onClick={() => handleOpenBuy(tpl.category, tpl.purchasePrice, custom || undefined)}
                          className={`w-full inline-flex items-center justify-center gap-1.5 px-2 py-2 rounded-lg text-xs leading-tight text-center font-semibold transition-colors ${
                            alreadyOwned || imprisoned
                              ? 'bg-[#22222A] text-[#9C978E] cursor-not-allowed'
                              : 'bg-[#991B1B] hover:bg-[#B91C1C] text-[#F4F1EA] cursor-pointer'
                          }`}
                        >
                          {alreadyOwned ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                              <span>Já Adquirido</span>
                            </>
                          ) : imprisoned ? (
                            <>
                              <Lock className="w-3.5 h-3.5 shrink-0" />
                              <span>Bloqueado na Prisão</span>
                            </>
                          ) : (
                            <>
                              <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
                              <span>{fugitive ? 'Comprar com Laranja' : `Comprar ${tpl.category}`}</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Escolher Pessoa Laranja (para foragidos) */}
      {laranjaModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="laranja-biz-dialog-title"
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md rounded-xl border border-[#D4AF37]/40 bg-[#141418] p-4 shadow-2xl space-y-3">
            <div className="space-y-1">
              <h3
                id="laranja-biz-dialog-title"
                className="font-display text-base sm:text-lg font-bold text-[#F4F1EA]"
              >
                Escolher Pessoa Laranja
              </h3>
              <p className="text-xs text-[#C5C0B8] leading-relaxed">
                Como foragido, selecione quem assumirá a titularidade de <strong>{laranjaModal.category}</strong>. Taxa de laranja: +12% (Total:{' '}
                <strong className="font-mono-num text-[#D4AF37]">
                  {formatCurrency(Math.round(laranjaModal.basePrice * (1 + NOMINEE_FEE_RATE)))}
                </strong>
                ).
              </p>
            </div>

            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {nomineeOptions.map((opt) => {
                const active = selectedNominee === opt.name;
                return (
                  <button
                    key={opt.name}
                    type="button"
                    onClick={() => setSelectedNominee(opt.name)}
                    className={`w-full text-left px-3 py-2.5 rounded-lg border transition-colors cursor-pointer flex items-center gap-2.5 ${
                      active
                        ? 'border-[#D4AF37] bg-[#211C10]'
                        : 'border-white/10 bg-[#1A1A22] hover:border-white/25'
                    }`}
                  >
                    <UserCheck className={`w-4 h-4 shrink-0 ${active ? 'text-[#D4AF37]' : 'text-[#8E8A82]'}`} />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#F4F1EA]">{opt.name}</div>
                      <div className="text-[11px] text-[#A6A199]">{opt.tag}</div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => setLaranjaModal(null)}
                className="inline-flex items-center justify-center gap-1.5 py-2 rounded-lg border border-white/15 bg-[#1B1B22] hover:bg-[#24242D] text-xs font-semibold text-[#F4F1EA] cursor-pointer"
              >
                <X className="w-3.5 h-3.5 shrink-0" />
                <span>Cancelar</span>
              </button>
              <button
                type="button"
                disabled={!selectedNominee}
                onClick={() => {
                  const payload = laranjaModal;
                  setLaranjaModal(null);
                  onBusinessAction({
                    type: 'buy',
                    category: payload.category,
                    customName: payload.customName,
                    nomineeName: selectedNominee,
                  });
                }}
                className="inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-[#991B1B] hover:bg-[#B91C1C] disabled:opacity-45 text-xs font-semibold text-[#F4F1EA] cursor-pointer"
              >
                <Check className="w-3.5 h-3.5 shrink-0" />
                <span>Confirmar Compra</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
