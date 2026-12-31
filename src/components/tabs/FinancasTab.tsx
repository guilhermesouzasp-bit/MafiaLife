import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowDownToLine,
  ArrowUpFromLine,
  ArrowUpRight,
  Banknote,
  BarChart3,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  Coins,
  CreditCard,
  Crown,
  Dumbbell,
  Home,
  Landmark,
  Lock,
  Receipt,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Utensils,
  Wallet,
  X,
} from 'lucide-react';
import {
  ABUSIVE_LOAN_INTEREST_RATE,
  FOOD_PLANS,
  GYM_PLANS,
  HEALTH_PLANS,
  INVESTMENT_CATALOG,
  getFoodPlan,
  getGymPlan,
  getHealthPlan,
} from '../../game/constants';
import {
  calculateNetWorth,
  calculateProjectedMonthlyExpenses,
  ensureLifestylePlans,
  formatCurrency,
  performBusinessAction,
  performFinanceAction,
  propertyRentIncomePerRound,
} from '../../game/engine';
import {
  amountToCurrencyDigits,
  formatCurrencyDigits,
  parseCurrencyDigits,
} from '../../game/interactions';
import { playUiClick } from '../../game/sound';
import { GameState, MonthlyFinancialLineItem } from '../../game/types';
import { GameInput, useVirtualKeyboard } from '../VirtualKeyboard';
import { NegociosTab } from './NegociosTab';
import { PatrimonioTab } from './PatrimonioTab';

export type FinancasSubTab =
  | 'resumo'
  | 'banco'
  | 'investimentos'
  | 'estilo_vida'
  | 'patrimonio'
  | 'negocios';

function getFinancialItemIcon(category: MonthlyFinancialLineItem['category']) {
  switch (category) {
    case 'ativo':
      return Building2;
    case 'trabalho':
      return Wallet;
    case 'banco':
      return Landmark;
    case 'mafia':
      return Crown;
    default:
      return Receipt;
  }
}

const LEGACY_MONTH_NAME_REGEX =
  /\b(Janeiro|Fevereiro|Março|Abril|Maio|Junho|Julho|Agosto|Setembro|Outubro|Novembro|Dezembro)\b/i;

function formatFinanceRoundLabel(label: string | undefined, fallbackRoundNumber?: number): string {
  if (label && !LEGACY_MONTH_NAME_REGEX.test(label)) return label;
  if (typeof fallbackRoundNumber === 'number' && fallbackRoundNumber >= 1) {
    return `Rodada ${fallbackRoundNumber}`;
  }
  return 'Rodada anterior';
}

interface FinancasTabProps {
  state: GameState;
  initialSubTab?: FinancasSubTab;
  onSubTabChange?: (subTab: FinancasSubTab) => void;
  onGoToLoja: () => void;
  onFinanceAction: (action: Parameters<typeof performFinanceAction>[1]) => void;
  onBusinessAction: (action: Parameters<typeof performBusinessAction>[1]) => void;
}

export const FinancasTab: React.FC<FinancasTabProps> = ({
  state,
  initialSubTab = 'resumo',
  onSubTabChange,
  onGoToLoja,
  onFinanceAction,
  onBusinessAction,
}) => {
  const [subTab, setSubTab] = useState<FinancasSubTab>(initialSubTab);

  useEffect(() => {
    setSubTab(initialSubTab);
  }, [initialSubTab]);

  const handleSelectSubTab = (next: FinancasSubTab) => {
    playUiClick();
    setSubTab(next);
    onSubTabChange?.(next);
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
  };

  const [transferAmt, setTransferAmt] = useState('5000');
  const [loanAmt, setLoanAmt] = useState('25000');
  const [financasMenuOpen, setFinancasMenuOpen] = useState(false);
  const financasMenuRef = useRef<HTMLDivElement | null>(null);
  const [lifestyleMenuOpen, setLifestyleMenuOpen] = useState(false);
  const [selectedLifestyleCat, setSelectedLifestyleCat] = useState<'alimentacao' | 'academia' | 'saude'>('alimentacao');
  const lifestyleMenuRef = useRef<HTMLDivElement | null>(null);
  const [selectedInvestItem, setSelectedInvestItem] = useState<
    (typeof INVESTMENT_CATALOG)[number] | null
  >(null);
  const [investDigits, setInvestDigits] = useState('');
  const { closeKeyboard } = useVirtualKeyboard();

  useEffect(() => {
    if (!financasMenuOpen) return;
    const handleOutside = (ev: MouseEvent) => {
      if (financasMenuRef.current && !financasMenuRef.current.contains(ev.target as Node)) {
        setFinancasMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [financasMenuOpen]);

  useEffect(() => {
    if (!lifestyleMenuOpen) return;
    const handleOutside = (ev: MouseEvent) => {
      if (lifestyleMenuRef.current && !lifestyleMenuRef.current.contains(ev.target as Node)) {
        setLifestyleMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [lifestyleMenuOpen]);

  const { character, finances, police } = state;
  const imprisoned = police.imprisoned;
  const fugitive = Boolean(police.fugitive);
  const bankBlocked = imprisoned || fugitive;
  const totalDebt = finances.debts.reduce((s, d) => s + d.principal, 0);
  const netWorth = calculateNetWorth(state);
  const lifestylePlans = ensureLifestylePlans(state);
  const activeFoodPlan = getFoodPlan(lifestylePlans.foodPlanId);
  const activeGymPlan = getGymPlan(lifestylePlans.gymPlanId);
  const activeHealthPlan = getHealthPlan(lifestylePlans.healthPlanId);
  const totalLifestyleMonthlyCost =
    activeFoodPlan.monthlyCost + activeGymPlan.monthlyCost + activeHealthPlan.monthlyCost;
  const projectedMonthly = calculateProjectedMonthlyExpenses(state);
  const maxLoanAmount = 500000;
  const availableInvestments = INVESTMENT_CATALOG;
  const availableCapital = Math.max(0, Math.floor(finances.cash + Math.max(0, finances.bankBalance)));
  const parsedInvestAmount = parseCurrencyDigits(investDigits);

  const openInvestModal = (item: (typeof INVESTMENT_CATALOG)[number]) => {
    setSelectedInvestItem(item);
    setInvestDigits('');
  };

  const closeInvestModal = () => {
    closeKeyboard();
    setSelectedInvestItem(null);
    setInvestDigits('');
  };

  const applyInvestPreset = (amount: number) => {
    closeKeyboard();
    setInvestDigits(amountToCurrencyDigits(Math.max(0, amount)));
  };

  if (character.age < 18) {
    return (
      <div
        data-testid="financas-minor-locked"
        className="rounded-xl border border-white/10 bg-[#121216] p-8 text-center space-y-3"
      >
        <div className="w-12 h-12 rounded-full border border-[#D4AF37]/30 bg-[#1A1812] flex items-center justify-center mx-auto">
          <Lock className="w-6 h-6 text-[#D4AF37]" />
        </div>
        <h2 className="font-display text-[clamp(1rem,4vw,1.25rem)] font-bold text-[#F4F1EA]">
          Menu Financeiro Bloqueado
        </h2>
        <p className="text-sm text-[#A6A199] max-w-md mx-auto leading-relaxed">
          Conta bancária, empréstimos e investimentos são liberados somente na maioridade.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Dropdown de Categoria acima de tudo */}
      {(() => {
        const financeCats: Array<{
          id: FinancasSubTab;
          label: string;
          icon: React.ComponentType<{ className?: string }>;
        }> = [
          { id: 'resumo', label: 'Resumo', icon: BarChart3 },
          { id: 'banco', label: 'Banco', icon: Landmark },
          { id: 'investimentos', label: 'Investimentos', icon: TrendingUp },
          { id: 'patrimonio', label: 'Patrimônio', icon: Home },
          { id: 'negocios', label: 'Negócios', icon: Building2 },
          { id: 'estilo_vida', label: 'Estilo de Vida', icon: Sparkles },
        ];
        const currentCat = financeCats.find((c) => c.id === subTab) || financeCats[0];
        const CurrentIcon = currentCat.icon;
        return (
          <div
            ref={financasMenuRef}
            className="relative"
            data-testid="financas-category-tabs"
          >
            <button
              type="button"
              data-testid="financas-category-dropdown"
              aria-expanded={financasMenuOpen}
              aria-haspopup="listbox"
              onClick={() => {
                playUiClick();
                setFinancasMenuOpen((open) => !open);
              }}
              className="btn-tactile w-full flex items-center justify-between gap-2.5 rounded-xl border border-[#D4AF37]/40 bg-[#14141B] hover:border-[#D4AF37]/75 px-3.5 py-2.5 text-left cursor-pointer shadow-sm"
            >
              <span className="inline-flex items-center gap-2 min-w-0">
                <CurrentIcon className="w-4 h-4 shrink-0 text-[#D4AF37]" />
                <span className="font-display text-sm font-bold text-[#F4F1EA] break-words leading-snug">
                  {currentCat.label}
                </span>
              </span>
              <ChevronDown
                className={`w-4 h-4 text-[#D4AF37] shrink-0 transition-transform duration-150 ${
                  financasMenuOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {financasMenuOpen && (
              <div
                role="listbox"
                aria-label="Categorias de finanças"
                className="animate-modal-pop absolute left-0 right-0 top-full mt-1.5 z-40 rounded-xl border border-[#D4AF37]/35 bg-[#121218] shadow-2xl overflow-hidden py-1"
              >
                {financeCats.map((cat) => {
                  const Icon = cat.icon;
                  const isActive = subTab === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      role="option"
                      aria-selected={isActive}
                      data-testid={`financas-subtab-${cat.id}`}
                      onClick={() => {
                        setFinancasMenuOpen(false);
                        handleSelectSubTab(cat.id);
                      }}
                      className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-[#241E11] text-[#F5D77A]'
                          : 'text-[#D6D2CA] hover:bg-white/5 hover:text-[#F4F1EA]'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2.5 min-w-0">
                        <Icon
                          className={`w-4 h-4 shrink-0 ${
                            isActive ? 'text-[#D4AF37]' : 'text-[#A6A199]'
                          }`}
                        />
                        <span className="break-words leading-snug">{cat.label}</span>
                      </span>
                      {isActive && <Check className="w-4 h-4 text-[#D4AF37] shrink-0" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        );
      })()}

      {imprisoned && (
        <div className="flex items-start gap-3 rounded-xl border border-[#991B1B]/60 bg-[#231115] p-3.5 text-xs text-red-100">
          <Lock className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
          <div>
            <strong>Contas Bloqueadas na Prisão:</strong> Enquanto estiver preso, nenhuma operação bancária, empréstimo ou investimento pode ser executada.
          </div>
        </div>
      )}

      {!imprisoned && fugitive && (
        <div className="flex items-start gap-3 rounded-xl border border-red-700/60 bg-[#231014] p-3.5 text-xs text-red-100">
          <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
          <div>
            <strong>Direitos Bancários Suspensos (Foragido · 200%):</strong> Você não pode depositar no banco, contrair empréstimos ou realizar novos investimentos enquanto for procurado. Saques, resgates e quitação de dívidas antigas continuam liberados; entregue-se na aba <strong>Jurídico</strong> para renovar seus direitos.
          </div>
        </div>
      )}

      {/* Visão Geral Padronizada */}
      <section className="rounded-xl border border-white/10 bg-[#121216] overflow-hidden">
        <div className="px-3.5 py-2.5 border-b border-white/8 bg-[#15151C] flex items-center justify-between gap-2">
          <h3 className="font-display text-sm font-bold text-[#F4F1EA] flex items-center gap-2 min-w-0 leading-snug">
            <Wallet className="w-4 h-4 text-[#D4AF37] shrink-0" />
            <span>Visão Geral</span>
          </h3>
          <span className="text-[11px] text-[#9C978E] whitespace-nowrap shrink-0">
            Saldo atual
          </span>
        </div>

        <div className="divide-y divide-white/6">
          <div className="px-3.5 py-2 flex items-center justify-between gap-3 text-xs bg-[#18150E]/60">
            <span className="inline-flex items-center gap-2 text-[#F4F1EA] font-semibold min-w-0 break-words leading-snug">
              <Wallet className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
              <span>Patrimônio Líquido</span>
            </span>
            <span
              className={`font-mono-num text-sm font-bold whitespace-nowrap shrink-0 ${
                netWorth >= 0 ? 'text-emerald-400' : 'text-red-400'
              }`}
            >
              {formatCurrency(netWorth)}
            </span>
          </div>

          <div className="px-3.5 py-2 flex items-center justify-between gap-3 text-xs">
            <span className="inline-flex items-center gap-2 text-[#C5C0B8] min-w-0 break-words leading-snug">
              <Banknote className="w-3.5 h-3.5 text-[#A6A199] shrink-0" />
              <span>Dinheiro Vivo</span>
            </span>
            <span className="font-mono-num font-bold text-[#F4F1EA] whitespace-nowrap shrink-0">
              {formatCurrency(finances.cash)}
            </span>
          </div>

          <div className="px-3.5 py-2 flex items-center justify-between gap-3 text-xs">
            <span className="inline-flex items-center gap-2 text-[#C5C0B8] min-w-0 break-words leading-snug">
              <Landmark className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
              <span>Conta Bancária</span>
            </span>
            <span
              data-testid="financas-bank-balance"
              className={`font-mono-num font-bold whitespace-nowrap shrink-0 ${
                finances.bankBalance < 0 ? 'text-red-400' : 'text-[#D4AF37]'
              }`}
            >
              {formatCurrency(finances.bankBalance)}
            </span>
          </div>

          <div className="px-3.5 py-2 flex items-center justify-between gap-3 text-xs">
            <span className="inline-flex items-center gap-2 text-[#C5C0B8] min-w-0 break-words leading-snug">
              <CreditCard className="w-3.5 h-3.5 text-red-400/80 shrink-0" />
              <span>Dívidas Ativas</span>
            </span>
            <span className="font-mono-num font-bold text-red-400 whitespace-nowrap shrink-0">
              {formatCurrency(totalDebt)}
            </span>
          </div>

          <div className="px-3.5 py-2 flex items-center justify-between gap-3 text-xs">
            <span className="inline-flex items-center gap-2 text-[#C5C0B8] min-w-0 break-words leading-snug">
              <Receipt className="w-3.5 h-3.5 text-red-400/80 shrink-0" />
              <span>Gastos por Rodada</span>
            </span>
            <span
              data-testid="financas-projected-monthly-expenses"
              className="font-mono-num font-bold text-red-400 whitespace-nowrap shrink-0"
            >
              -{formatCurrency(projectedMonthly.total)}
            </span>
          </div>
        </div>
      </section>

      {subTab === 'resumo' && (() => {
        const lastSummary = finances.lastMonthlySummary ?? null;
        const history = Array.isArray(finances.monthlyHistory) ? finances.monthlyHistory : [];
        const totalInvestments = finances.investments.reduce((s, inv) => s + inv.currentValue, 0);
        const totalProperties = finances.properties.reduce((s, p) => s + (p.rentedFromStore ? 0 : p.value), 0);
        const totalVehicles = finances.vehicles.reduce((s, v) => s + (v.rentedFromStore ? 0 : v.value), 0);
        const totalBusinesses = state.businesses.reduce((s, b) => s + b.value, 0);
        const totalAssetsValue = totalInvestments + totalProperties + totalVehicles + totalBusinesses;
        const estPassiveMonthly = Math.round(
          finances.properties
            .filter((p) => p.forRent && !p.rentedFromStore)
            .reduce((s, p) => s + propertyRentIncomePerRound(p), 0) +
            finances.investments.reduce((s, inv) => s + (inv.currentValue * inv.annualYieldRate) / 12, 0) +
            (Math.max(0, finances.bankBalance) * 0.03) / 12
        );
        const estBusinessNetMonthly = Math.round(
          state.businesses.reduce((s, b) => s + (b.baseRevenue - b.baseExpense) / 12, 0)
        );
        const lastRoundIncome = Math.round(finances.lastYearIncome / 12);
        const lastRoundExpenses = Math.round(finances.lastYearExpenses / 12);
        const projectedBreakdown = [
          { label: 'Moradia e Vida', amount: projectedMonthly.livingCost },
          { label: 'Estilo de Vida', amount: projectedMonthly.lifestyleCost },
          { label: 'Advogado', amount: projectedMonthly.lawyerFee },
          { label: 'Faculdade', amount: projectedMonthly.tuition },
          { label: 'Imóveis e Veículos', amount: projectedMonthly.assetsUpkeep },
          { label: 'Negócios', amount: projectedMonthly.businessExpense },
          { label: 'Empréstimos', amount: projectedMonthly.debtPayments },
        ].filter((row) => row.amount > 0);
        const assetShares = [
          { label: 'Imóveis', value: totalProperties, color: 'bg-[#D4AF37]', textClass: 'text-[#F4F1EA]' },
          { label: 'Negócios', value: totalBusinesses, color: 'bg-amber-600', textClass: 'text-[#D4AF37]' },
          { label: 'Aplicações', value: totalInvestments, color: 'bg-emerald-500', textClass: 'text-emerald-400' },
          { label: 'Veículos', value: totalVehicles, color: 'bg-sky-500', textClass: 'text-sky-300' },
        ];
        // Último fechamento sem linha de alimentação ou refeições: o
        // valor entra somado no custo de vida exibido.
        const isFoodSummaryItem = (item: { id: string; label: string }) =>
          item.id === 'lifestyle_food' || /alimenta|refeiç/i.test(item.label);
        const isLivingCostSummaryItem = (item: { id: string; label: string }) =>
          item.id === 'living_cost' || item.label === 'Custo de Vida';
        const lastSummaryDisplayItems = (() => {
          if (!lastSummary) return [];
          const foodTotal = lastSummary.items
            .filter(isFoodSummaryItem)
            .reduce((sum, item) => sum + item.amount, 0);
          if (foodTotal === 0) return lastSummary.items;
          const hasLivingCost = lastSummary.items.some(isLivingCostSummaryItem);
          let foodMerged = false;
          return lastSummary.items.flatMap((item) => {
            if (isFoodSummaryItem(item)) {
              if (hasLivingCost || foodMerged) return [];
              foodMerged = true;
              return [
                {
                  ...item,
                  id: 'living_cost',
                  label: 'Custo de Vida',
                  amount: foodTotal,
                },
              ];
            }
            if (isLivingCostSummaryItem(item)) {
              return [{ ...item, amount: item.amount + foodTotal }];
            }
            return [item];
          });
        })();

        return (
          <div data-testid="financas-dados-panel" className="space-y-4">
            {/* 1. Indicadores Financeiros */}
            <section className="rounded-xl border border-white/10 bg-[#121216] overflow-hidden">
              <div className="px-3.5 py-2.5 border-b border-white/8 bg-[#15151C] flex items-center justify-between gap-2">
                <h3 className="font-display text-sm font-bold text-[#F4F1EA] flex items-center gap-2 min-w-0 leading-snug">
                  <BarChart3 className="w-4 h-4 text-[#D4AF37] shrink-0" />
                  <span>Indicadores Financeiros</span>
                </h3>
                <span className="text-[11px] text-[#9C978E] whitespace-nowrap shrink-0">
                  Por rodada
                </span>
              </div>

              <div className="divide-y divide-white/6">
                <div className="px-3.5 py-2 flex items-center justify-between gap-3 text-xs">
                  <span className="text-[#C5C0B8] min-w-0 break-words leading-snug">Renda Passiva</span>
                  <span className="font-mono-num font-bold text-emerald-400 whitespace-nowrap shrink-0">
                    +{formatCurrency(estPassiveMonthly)}
                  </span>
                </div>
                <div className="px-3.5 py-2 flex items-center justify-between gap-3 text-xs">
                  <span className="text-[#C5C0B8] min-w-0 break-words leading-snug">
                    Negócios ({state.businesses.length})
                  </span>
                  <span
                    className={`font-mono-num font-bold whitespace-nowrap shrink-0 ${
                      estBusinessNetMonthly >= 0 ? 'text-emerald-400' : 'text-red-400'
                    }`}
                  >
                    {estBusinessNetMonthly >= 0 ? '+' : ''}
                    {formatCurrency(estBusinessNetMonthly)}
                  </span>
                </div>
                <div className="px-3.5 py-2 flex items-center justify-between gap-3 text-xs">
                  <span className="text-[#C5C0B8] min-w-0 break-words leading-snug">Total em Ativos</span>
                  <span className="font-mono-num font-bold text-[#D4AF37] whitespace-nowrap shrink-0">
                    {formatCurrency(totalAssetsValue)}
                  </span>
                </div>
                <div className="px-3.5 py-2 flex items-center justify-between gap-3 text-xs">
                  <span className="text-[#C5C0B8] min-w-0 break-words leading-snug">Entradas Anteriores</span>
                  <span className="font-mono-num font-bold text-emerald-400 whitespace-nowrap shrink-0">
                    +{formatCurrency(lastRoundIncome)}
                  </span>
                </div>
                <div className="px-3.5 py-2 flex items-center justify-between gap-3 text-xs">
                  <span className="text-[#C5C0B8] min-w-0 break-words leading-snug">Saídas Anteriores</span>
                  <span className="font-mono-num font-bold text-red-400 whitespace-nowrap shrink-0">
                    -{formatCurrency(lastRoundExpenses)}
                  </span>
                </div>
              </div>
            </section>

            {/* 2. Composição Patrimonial */}
            <section className="rounded-xl border border-white/10 bg-[#121216] overflow-hidden">
              <div className="px-3.5 py-2.5 border-b border-white/8 bg-[#15151C] flex items-center justify-between gap-2">
                <h3 className="font-display text-sm font-bold text-[#F4F1EA] flex items-center gap-2 min-w-0 leading-snug">
                  <Coins className="w-4 h-4 text-[#D4AF37] shrink-0" />
                  <span>Composição Patrimonial</span>
                </h3>
                <span className="font-mono-num text-xs font-bold text-[#D4AF37] whitespace-nowrap shrink-0">
                  {formatCurrency(totalAssetsValue)}
                </span>
              </div>

              <div className="h-1.5 w-full bg-white/6 flex">
                {totalAssetsValue > 0 &&
                  assetShares.map((item) => {
                    const pct = (item.value / totalAssetsValue) * 100;
                    if (pct <= 0) return null;
                    return (
                      <div
                        key={item.label}
                        className={`h-full ${item.color} transition-all`}
                        style={{ width: `${pct}%` }}
                      />
                    );
                  })}
              </div>

              <div className="divide-y divide-white/6">
                {assetShares.map((item) => {
                  const pct = totalAssetsValue > 0 ? Math.round((item.value / totalAssetsValue) * 100) : 0;
                  return (
                    <div
                      key={item.label}
                      className="px-3.5 py-2 flex items-center justify-between gap-3 text-xs"
                    >
                      <span className="inline-flex items-center gap-2 text-[#C5C0B8] min-w-0 break-words leading-snug">
                        <span className={`w-2 h-2 rounded-full shrink-0 ${item.color}`} />
                        <span>{item.label}</span>
                      </span>
                      <span className={`font-mono-num font-bold whitespace-nowrap shrink-0 ${item.textClass}`}>
                        {formatCurrency(item.value)} ({pct}%)
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* 3. Último Fechamento */}
            <section
              data-testid="financas-last-monthly-summary"
              className="rounded-xl border border-white/10 bg-[#121216] overflow-hidden"
            >
              <div className="px-3.5 py-2.5 border-b border-white/8 bg-[#15151C] flex items-center justify-between gap-2">
                <h3 className="font-display text-sm font-bold text-[#F4F1EA] flex items-center gap-2 min-w-0 leading-snug">
                  <Calendar className="w-4 h-4 text-[#D4AF37] shrink-0" />
                  <span>Último Fechamento</span>
                </h3>
                <span className="font-mono-num text-[11px] text-[#9C978E] whitespace-nowrap shrink-0">
                  {lastSummary
                    ? formatFinanceRoundLabel(lastSummary.dateLabel, history.length > 0 ? history.length : undefined)
                    : 'Sem registros'}
                </span>
              </div>

              {!lastSummary ? (
                <div className="px-3.5 py-2.5 text-xs text-[#9C978E] break-words leading-snug">
                  Avance 1 rodada para ver o fechamento.
                </div>
              ) : (
                <div className="divide-y divide-white/6">
                  <div className="px-3.5 py-2 flex items-center justify-between gap-3 text-xs">
                    <span className="text-[#C5C0B8] whitespace-nowrap">Entradas</span>
                    <span className="font-mono-num font-bold text-emerald-400 whitespace-nowrap shrink-0">
                      +{formatCurrency(lastSummary.totalIncome)}
                    </span>
                  </div>
                  <div className="px-3.5 py-2 flex items-center justify-between gap-3 text-xs">
                    <span className="text-[#C5C0B8] whitespace-nowrap">Saídas</span>
                    <span className="font-mono-num font-bold text-red-400 whitespace-nowrap shrink-0">
                      -{formatCurrency(lastSummary.totalExpenses)}
                    </span>
                  </div>
                  <div className="px-3.5 py-2 flex items-center justify-between gap-3 text-xs bg-white/[0.02]">
                    <span className="font-semibold text-[#F4F1EA] whitespace-nowrap">Resultado</span>
                    <span
                      className={`font-mono-num font-bold whitespace-nowrap shrink-0 ${
                        lastSummary.totalNetResult >= 0 ? 'text-emerald-400' : 'text-red-400'
                      }`}
                    >
                      {lastSummary.totalNetResult >= 0 ? '+' : ''}
                      {formatCurrency(lastSummary.totalNetResult)}
                    </span>
                  </div>

                  {lastSummaryDisplayItems.length > 0 && (
                    <div className="max-h-72 overflow-y-auto divide-y divide-white/6">
                      {lastSummaryDisplayItems.map((item) => {
                        const Icon = getFinancialItemIcon(item.category);
                        const positive = item.amount >= 0;
                        return (
                          <div
                            key={item.id}
                            className="px-3.5 py-2 flex items-center justify-between gap-3 text-xs"
                          >
                            <span className="inline-flex items-center gap-2 text-[#D5D0C8] min-w-0 break-words leading-snug">
                              <Icon
                                className={`w-3.5 h-3.5 shrink-0 ${
                                  positive ? 'text-[#D4AF37]' : 'text-red-400'
                                }`}
                              />
                              <span className="break-words leading-snug">{item.label}</span>
                            </span>
                            <span
                              className={`font-mono-num font-bold whitespace-nowrap shrink-0 inline-flex items-center gap-0.5 ${
                                positive ? 'text-emerald-400' : 'text-red-400'
                              }`}
                            >
                              {positive ? (
                                <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                              ) : (
                                <ArrowDownRight className="w-3.5 h-3.5 shrink-0" />
                              )}
                              <span>
                                {positive ? '+' : ''}
                                {formatCurrency(item.amount)}
                              </span>
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </section>

            {/* 4. Gastos Previstos */}
            <section className="rounded-xl border border-white/10 bg-[#121216] overflow-hidden">
              <div className="px-3.5 py-2.5 border-b border-white/8 bg-[#15151C] flex items-center justify-between gap-2">
                <h3 className="font-display text-sm font-bold text-[#F4F1EA] flex items-center gap-2 min-w-0 leading-snug">
                  <Receipt className="w-4 h-4 text-[#D4AF37] shrink-0" />
                  <span>Gastos Previstos</span>
                </h3>
                <span className="font-mono-num text-xs font-bold text-red-400 whitespace-nowrap shrink-0">
                  -{formatCurrency(projectedMonthly.total)}
                </span>
              </div>

              {projectedBreakdown.length === 0 ? (
                <div className="px-3.5 py-2.5 text-xs text-[#9C978E] break-words leading-snug">
                  Nenhum custo fixo previsto.
                </div>
              ) : (
                <div className="divide-y divide-white/6">
                  {projectedBreakdown.map((row) => (
                    <div
                      key={row.label}
                      className="px-3.5 py-2 flex items-center justify-between gap-3 text-xs"
                    >
                      <span className="text-[#C5C0B8] min-w-0 break-words leading-snug">
                        {row.label}
                      </span>
                      <span className="font-mono-num font-bold text-red-400 whitespace-nowrap shrink-0">
                        -{formatCurrency(row.amount)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* 5. Histórico */}
            {history.length > 0 && (
              <section
                data-testid="financas-monthly-history"
                className="rounded-xl border border-white/10 bg-[#121216] overflow-hidden"
              >
                <div className="px-3.5 py-2.5 border-b border-white/8 bg-[#15151C] flex items-center justify-between gap-2">
                  <h3 className="font-display text-sm font-bold text-[#F4F1EA] flex items-center gap-2 min-w-0 leading-snug">
                    <BarChart3 className="w-4 h-4 text-[#D4AF37] shrink-0" />
                    <span>Histórico</span>
                  </h3>
                  <span className="font-mono-num text-[11px] text-[#9C978E] whitespace-nowrap shrink-0">
                    {history.length} {history.length === 1 ? 'rodada' : 'rodadas'}
                  </span>
                </div>

                <div className="divide-y divide-white/6">
                  {history
                    .slice()
                    .reverse()
                    .map((entry, idx) => {
                      const pos = entry.totalNetResult >= 0;
                      return (
                        <div
                          key={`${entry.dateLabel}-${idx}`}
                          className="px-3.5 py-2 flex items-center justify-between gap-3 text-xs"
                        >
                          <span className="font-mono-num text-[#C5C0B8] min-w-0 break-words leading-snug">
                            {formatFinanceRoundLabel(entry.dateLabel, history.length - idx)}
                          </span>
                          <span
                            className={`font-mono-num font-bold whitespace-nowrap shrink-0 ${
                              pos ? 'text-emerald-400' : 'text-red-400'
                            }`}
                          >
                            {pos ? '+' : ''}
                            {formatCurrency(entry.totalNetResult)}
                          </span>
                        </div>
                      );
                    })}
                </div>
              </section>
            )}
          </div>
        );
      })()}

      {subTab === 'patrimonio' && (
        <PatrimonioTab
          state={state}
          onGoToLoja={onGoToLoja}
          onFinanceAction={onFinanceAction}
        />
      )}

      {subTab === 'negocios' && (
        <NegociosTab
          state={state}
          onBusinessAction={onBusinessAction}
        />
      )}

      {subTab === 'banco' && (
        <div className="space-y-4">
          <section className="rounded-xl border border-white/10 bg-[#121216] overflow-hidden">
            <div className="px-3.5 py-2.5 border-b border-white/8 bg-[#15151C] flex items-center justify-between gap-2">
              <h3 className="font-display text-sm font-bold text-[#F4F1EA] flex items-center gap-2 min-w-0 leading-snug">
                <Banknote className="w-4 h-4 text-[#D4AF37] shrink-0" />
                <span>Movimentação Bancária</span>
              </h3>
              <span className="text-[11px] text-[#9C978E] whitespace-nowrap shrink-0">
                0,25% por rodada
              </span>
            </div>
            <div className="p-4 space-y-3">
            <div className="space-y-2.5">
              <GameInput
                id="transferAmtInput"
                label="Valor Bancário ($)"
                mode="number"
                disabled={imprisoned}
                value={transferAmt}
                onValueChange={setTransferAmt}
                maxLength={10}
                className="w-full rounded-lg bg-[#18181F] border border-white/12 px-3 py-2 text-sm text-[#F4F1EA] font-mono-num disabled:opacity-50"
                ariaLabel="Valor para depósito ou saque"
              />
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={bankBlocked}
                  onClick={() => onFinanceAction({ type: 'deposit', amount: Number(transferAmt) || 0 })}
                  className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-lg bg-[#D4AF37] hover:bg-[#E2BE48] disabled:opacity-45 disabled:cursor-not-allowed text-[#09090B] text-xs font-semibold cursor-pointer whitespace-nowrap"
                >
                  <ArrowDownToLine className="w-3.5 h-3.5 shrink-0" />
                  <span>Depositar</span>
                </button>
                <button
                  type="button"
                  disabled={imprisoned}
                  onClick={() => onFinanceAction({ type: 'withdraw', amount: Number(transferAmt) || 0 })}
                  className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-lg border border-white/15 bg-[#18181F] hover:bg-[#22222B] disabled:opacity-45 text-[#F4F1EA] text-xs font-semibold cursor-pointer whitespace-nowrap"
                >
                  <ArrowUpFromLine className="w-3.5 h-3.5 shrink-0" />
                  <span>Sacar</span>
                </button>
              </div>
            </div>
            <p className="text-xs text-[#9C978E] break-words leading-snug">
              Heranças recebidas:{' '}
              <span className="font-mono-num text-[#D4AF37]">{formatCurrency(finances.inheritanceReceived)}</span>
            </p>
            </div>
          </section>

          <section className="rounded-xl border border-white/10 bg-[#121216] overflow-hidden">
            <div className="px-3.5 py-2.5 border-b border-white/8 bg-[#15151C] flex items-center justify-between gap-2">
              <h3 className="font-display text-sm font-bold text-[#F4F1EA] flex items-center gap-2 min-w-0 leading-snug">
                <CreditCard className="w-4 h-4 text-[#D4AF37] shrink-0" />
                <span>Empréstimos e Dívidas</span>
              </h3>
              <span className="text-[11px] text-[#9C978E] font-mono-num whitespace-nowrap shrink-0">
                {finances.debts.length}/4 ativos
              </span>
            </div>
            <div className="p-4 space-y-3">

            <div className="space-y-2.5">
              <div className="grid grid-cols-4 gap-1.5">
                {[10000, 25000, 100000, 250000].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    disabled={bankBlocked}
                    onClick={() => setLoanAmt(String(preset))}
                    className={`inline-flex items-center justify-center gap-1 px-1 py-1.5 rounded text-[11px] font-mono-num whitespace-nowrap border cursor-pointer transition-colors disabled:opacity-45 disabled:cursor-not-allowed ${
                      Number(loanAmt) === preset
                        ? 'border-[#D4AF37] bg-[#1F1B12] text-[#D4AF37]'
                        : 'border-white/10 bg-[#18181F] text-[#B5B0A8] hover:text-[#F4F1EA]'
                    }`}
                  >
                    <Banknote className="hidden min-[420px]:block w-3 h-3 shrink-0" />
                    <span>{formatCurrency(preset)}</span>
                  </button>
                ))}
              </div>

              <div className="space-y-2.5">
                <GameInput
                  id="loanAmtInput"
                  label="Valor do Empréstimo ($)"
                  mode="number"
                  disabled={bankBlocked}
                  value={loanAmt}
                  onValueChange={setLoanAmt}
                  maxLength={8}
                  className="w-full rounded-lg bg-[#18181F] border border-white/12 px-3 py-2 text-sm text-[#F4F1EA] font-mono-num disabled:opacity-50"
                  ariaLabel="Valor do empréstimo"
                />
                <button
                  type="button"
                  disabled={bankBlocked}
                  onClick={() =>
                    onFinanceAction({
                      type: 'take_loan',
                      amount: Number(loanAmt),
                      years: 5,
                    })
                  }
                  className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#991B1B] hover:bg-[#B91C1C] disabled:opacity-45 disabled:cursor-not-allowed text-xs font-semibold text-[#F4F1EA] cursor-pointer whitespace-nowrap"
                >
                  <CreditCard className="w-3.5 h-3.5 shrink-0" />
                  <span>Solicitar Empréstimo</span>
                </button>
              </div>
              <p className="text-[11px] text-[#8E8A82] leading-relaxed">
                Valores entre{' '}
                <strong className="font-mono-num text-[#D4AF37]">$1.000</strong> e{' '}
                <strong className="font-mono-num text-[#D4AF37]">{formatCurrency(maxLoanAmount)}</strong>.
                {' '}Juros abusivos de {((ABUSIVE_LOAN_INTEREST_RATE / 12) * 100).toFixed(1).replace('.', ',')}% por rodada. Sua renda por rodada precisa ser maior que a parcela ({formatCurrency(Math.round((Math.max(1000, Number(loanAmt) || 1000) / 5 + Math.max(1000, Number(loanAmt) || 1000) * ABUSIVE_LOAN_INTEREST_RATE) / 12))} por rodada).
              </p>
            </div>

            <div className="space-y-2 pt-2 border-t border-white/8">
              {finances.debts.length === 0 ? (
                <p className="text-xs text-[#8E8A82]">Você não possui dívidas pendentes.</p>
              ) : (
                finances.debts.map((d) => (
                  <div
                    key={d.id}
                    data-testid="active-debt-row"
                    className="flex flex-wrap items-center justify-between gap-2 text-xs bg-[#17171D] p-2.5 rounded-lg border border-white/8"
                  >
                    <div>
                      <div className="font-semibold text-[#F4F1EA]">{d.creditor}</div>
                      <div className="text-[#A6A199] font-mono-num">
                        Saldo: {formatCurrency(d.principal)} · {d.monthsLeft ?? d.yearsLeft * 12} rodadas restantes
                      </div>
                    </div>
                    <button
                      type="button"
                      data-testid="pay-debt-btn"
                      disabled={imprisoned}
                      onClick={() =>
                        onFinanceAction({ type: 'pay_debt', debtId: d.id, allowCash: true })
                      }
                      className="inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded bg-[#D4AF37] hover:bg-[#E2BE48] disabled:opacity-45 text-[#09090B] font-semibold cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      <span>Quitar</span>
                    </button>
                  </div>
                ))
              )}
            </div>
            </div>
          </section>

        </div>
      )}

      {subTab === 'investimentos' && (
        <div className="space-y-4">
          {finances.investments.length > 0 && (
            <section className="rounded-xl border border-white/10 bg-[#121216] overflow-hidden">
              <div className="px-3.5 py-2.5 border-b border-white/8 bg-[#15151C] flex items-center justify-between gap-2">
                <h3 className="font-display text-sm font-bold text-[#F4F1EA] whitespace-nowrap">
                  Carteira Ativa
                </h3>
                <span className="font-mono-num text-[11px] text-[#9C978E] whitespace-nowrap shrink-0">
                  {finances.investments.length} {finances.investments.length === 1 ? 'ativo' : 'ativos'}
                </span>
              </div>
              <div className="p-4 space-y-2">
                {finances.investments.map((inv) => {
                  const diff = inv.currentValue - inv.investedAmount;
                  return (
                    <div
                      key={inv.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-lg border border-white/10 bg-[#17171D]"
                    >
                      <div>
                        <div className="text-sm font-semibold text-[#F4F1EA]">{inv.name}</div>
                        <div className="text-xs text-[#A6A199] font-mono-num">
                          Aplicado: {formatCurrency(inv.investedAmount)} · Atual: {formatCurrency(inv.currentValue)}{' '}
                          <span className={diff >= 0 ? 'text-emerald-400' : 'text-red-400'}>
                            ({diff >= 0 ? '+' : ''}{formatCurrency(diff)})
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={imprisoned}
                        onClick={() => onFinanceAction({ type: 'liquidate_investment', holdingId: inv.id })}
                        className="inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#D4AF37] disabled:opacity-45 text-[#09090B] text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        <ArrowUpFromLine className="w-3.5 h-3.5 shrink-0" />
                        <span>Resgatar para Dinheiro Vivo</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          <section className="rounded-xl border border-white/10 bg-[#121216] overflow-hidden">
            <div className="px-3.5 py-2.5 border-b border-white/8 bg-[#15151C] flex items-center justify-between gap-2">
              <h3 className="font-display text-sm font-bold text-[#F4F1EA] flex items-center gap-2 min-w-0 leading-snug">
                <TrendingUp className="w-4 h-4 text-[#D4AF37] shrink-0" />
                <span>Aplicar Capital</span>
              </h3>
              <span
                data-testid="investments-era-year"
                className="font-mono-num text-[11px] text-[#D4AF37] whitespace-nowrap shrink-0"
              >
                Mercado Financeiro
              </span>
            </div>

            <div data-testid="investments-grid" className="p-3.5 grid grid-cols-1 min-[480px]:grid-cols-2 gap-2.5">
              {availableInvestments.map((item) => (
                <div
                  key={item.id}
                  data-testid={`investment-card-${item.id}`}
                  className="p-3.5 rounded-lg border border-white/10 bg-[#17171D] flex flex-col justify-between gap-2.5"
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="text-[#D4AF37] font-medium">{item.category}</span>
                      <span className="font-mono-num text-[#9C978E] whitespace-nowrap">
                        Risco {item.volatility <= 0.05 ? 'Baixo' : item.volatility <= 0.14 ? 'Médio' : 'Alto'}
                      </span>
                    </div>
                    <div className="text-sm font-bold text-[#F4F1EA]">{item.name}</div>
                    <p className="text-[11px] text-[#9C978E] leading-snug">{item.description}</p>
                    <div className="text-xs text-[#A6A199] pt-0.5 font-mono-num">
                      Retorno esperado: {((item.annualYieldRate / 12) * 100).toFixed(2).replace('.', ',')}% por rodada · Volatilidade: ±{Math.round(item.volatility * 100)}%
                    </div>
                  </div>
                  <button
                    type="button"
                    data-testid={`open-invest-modal-${item.id}`}
                    disabled={bankBlocked}
                    onClick={() => openInvestModal(item)}
                    className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-lg bg-[#991B1B] hover:bg-[#B91C1C] disabled:opacity-45 disabled:cursor-not-allowed text-xs font-semibold text-[#F4F1EA] cursor-pointer transition-colors"
                  >
                    <TrendingUp className="w-3.5 h-3.5 shrink-0" />
                    <span>Investir</span>
                  </button>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {subTab === 'estilo_vida' && (
        <div data-testid="financas-estilo-vida-panel" className="space-y-3">
          {/* Resumo Mensal de Estilo de Vida */}
          <section className="rounded-xl border border-[#D4AF37]/25 bg-[#131319] p-3.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
            <div className="min-w-0 space-y-0.5">
              <div className="flex items-center gap-2 text-[#D4AF37] font-display text-sm sm:text-base font-bold">
                <Sparkles className="w-4 h-4 shrink-0" />
                <span>Plano de Estilo de Vida</span>
              </div>
              <p className="text-[11px] text-[#9C978E] leading-snug">
                Defina sua alimentação, academia e plano de saúde. Os valores são debitados automaticamente a cada rodada.
              </p>
            </div>
            <div className="text-left sm:text-right shrink-0">
              <div className="text-[11px] text-[#9C978E]">Custo Total por Rodada</div>
              <div
                data-testid="lifestyle-monthly-total"
                className="font-mono-num text-base font-bold text-emerald-400 whitespace-nowrap"
              >
                {formatCurrency(totalLifestyleMonthlyCost)}
              </div>
            </div>
          </section>

          {/* Dropdown de Categoria no mesmo modelo do menu Atividades */}
          {(() => {
            const lifestyleCats = [
              { id: 'alimentacao' as const, label: 'Alimentação', icon: Utensils, activeName: activeFoodPlan.name },
              { id: 'academia' as const, label: 'Academia', icon: Dumbbell, activeName: activeGymPlan.name },
              { id: 'saude' as const, label: 'Plano de Saúde', icon: ShieldCheck, activeName: activeHealthPlan.name },
            ];
            const currentCat = lifestyleCats.find((c) => c.id === selectedLifestyleCat) || lifestyleCats[0];
            const CurrentIcon = currentCat.icon;
            return (
              <div ref={lifestyleMenuRef} className="relative" data-testid="lifestyle-category-selector">
                <button
                  type="button"
                  data-testid="lifestyle-category-dropdown"
                  aria-expanded={lifestyleMenuOpen}
                  aria-haspopup="listbox"
                  onClick={() => {
                    playUiClick();
                    setLifestyleMenuOpen((open) => !open);
                  }}
                  className="btn-tactile w-full flex items-center justify-between gap-2.5 rounded-xl border border-[#D4AF37]/40 bg-[#14141B] hover:border-[#D4AF37]/75 px-3.5 py-2.5 text-left cursor-pointer shadow-sm"
                >
                  <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0">
                    <CurrentIcon className="w-4 h-4 shrink-0 text-[#D4AF37]" />
                    <span className="font-display text-sm font-bold text-[#F4F1EA] break-words leading-snug">
                      {currentCat.label}
                    </span>
                    <span className="text-[11px] text-[#9C978E] break-words leading-snug">
                      · {currentCat.activeName}
                    </span>
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-[#D4AF37] shrink-0 transition-transform duration-150 ${
                      lifestyleMenuOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {lifestyleMenuOpen && (
                  <div
                    role="listbox"
                    aria-label="Categorias de estilo de vida"
                    className="animate-modal-pop absolute left-0 right-0 top-full mt-1.5 z-40 rounded-xl border border-[#D4AF37]/35 bg-[#121218] shadow-2xl overflow-hidden py-1"
                  >
                    {lifestyleCats.map((cat) => {
                      const Icon = cat.icon;
                      const isActive = selectedLifestyleCat === cat.id;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          role="option"
                          aria-selected={isActive}
                          data-testid={`lifestyle-cat-${cat.id}`}
                          onClick={() => {
                            playUiClick();
                            setSelectedLifestyleCat(cat.id);
                            setLifestyleMenuOpen(false);
                          }}
                          className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                            isActive
                              ? 'bg-[#241E11] text-[#F5D77A]'
                              : 'text-[#D6D2CA] hover:bg-white/5 hover:text-[#F4F1EA]'
                          }`}
                        >
                          <span className="inline-flex flex-wrap items-center gap-x-2.5 gap-y-0.5 min-w-0">
                            <Icon
                              className={`w-4 h-4 shrink-0 ${
                                isActive ? 'text-[#D4AF37]' : 'text-[#A6A199]'
                              }`}
                            />
                            <span className="break-words leading-snug">{cat.label}</span>
                            <span className="text-[11px] font-normal text-[#9C978E] break-words leading-snug">
                              ({cat.activeName})
                            </span>
                          </span>
                          {isActive && <Check className="w-4 h-4 text-[#D4AF37] shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })()}

          {/* 1. Alimentação (do mais barato ao mais caro mensal) */}
          {selectedLifestyleCat === 'alimentacao' && (
          <section
            data-testid="lifestyle-section-alimentacao"
            className="rounded-xl border border-white/10 bg-[#121216] p-3 sm:p-4 space-y-2.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Utensils className="w-4 h-4 text-[#D4AF37] shrink-0" />
                <h3 className="font-display text-sm sm:text-base font-bold text-[#F4F1EA]">
                  Alimentação
                </h3>
              </div>
              <span className="text-[11px] text-[#9C978E]">
                Atual: <strong className="text-[#F4F1EA]">{activeFoodPlan.name}</strong>
              </span>
            </div>

            <div className="grid grid-cols-1 min-[480px]:grid-cols-2 gap-2">
              {FOOD_PLANS.map((plan) => {
                const isActive = lifestylePlans.foodPlanId === plan.id;
                return (
                  <button
                    key={plan.id}
                    type="button"
                    data-testid={`lifestyle-food-${plan.id}`}
                    disabled={imprisoned || isActive}
                    onClick={() =>
                      onFinanceAction({
                        type: 'set_lifestyle_plan',
                        category: 'food',
                        planId: plan.id,
                      })
                    }
                    className={`text-left rounded-xl border p-3 flex flex-col justify-between gap-2 transition-colors ${
                      isActive
                        ? 'border-[#D4AF37] bg-[#1D1910] cursor-default'
                        : imprisoned
                        ? 'border-white/5 bg-[#15151B] opacity-55 cursor-not-allowed'
                        : 'border-white/10 bg-[#17171D] hover:border-[#D4AF37]/55 cursor-pointer'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs sm:text-sm font-bold text-[#F4F1EA] leading-snug">
                          {plan.name}
                        </span>
                        {isActive && (
                          <span className="text-[10px] font-bold uppercase text-[#D4AF37] shrink-0">
                            Ativo
                          </span>
                        )}
                      </div>
                      <div className="font-mono-num text-[13px] font-bold"><span className="text-emerald-400">{formatCurrency(plan.monthlyCost)}</span> por rodada
                      </div>
                      <p className="text-[11px] text-[#A6A199] leading-snug">{plan.tagline}</p>
                    </div>
                    <div className="pt-1.5 border-t border-white/8 text-[11px] font-mono-num space-y-0.5 text-[#C5C0B8]">
                      <div>
                        Saúde por rodada:{' '}
                        <span
                          className={
                            plan.monthlyHealthDelta > 0
                              ? 'text-red-400 font-semibold'
                              : plan.monthlyHealthDelta < 0
                              ? 'text-red-400 font-semibold'
                              : 'text-[#A6A199]'
                          }
                        >
                          {plan.monthlyHealthDelta >= 0 ? `+${plan.monthlyHealthDelta}` : plan.monthlyHealthDelta}
                        </span>
                      </div>
                      <div>
                        Felicidade por rodada:{' '}
                        <span
                          className={
                            plan.monthlyHappinessDelta > 0
                              ? 'text-sky-400 font-semibold'
                              : plan.monthlyHappinessDelta < 0
                              ? 'text-red-400 font-semibold'
                              : 'text-[#A6A199]'
                          }
                        >
                          {plan.monthlyHappinessDelta >= 0
                            ? `+${plan.monthlyHappinessDelta}`
                            : plan.monthlyHappinessDelta}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
          )}

          {/* 2. Academia */}
          {selectedLifestyleCat === 'academia' && (
          <section
            data-testid="lifestyle-section-academia"
            className="rounded-xl border border-white/10 bg-[#121216] p-3 sm:p-4 space-y-2.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Dumbbell className="w-4 h-4 text-emerald-400 shrink-0" />
                <h3 className="font-display text-sm sm:text-base font-bold text-[#F4F1EA]">
                  Academia
                </h3>
              </div>
              <span className="text-[11px] text-[#9C978E]">
                Atual: <strong className="text-[#F4F1EA]">{activeGymPlan.name}</strong>
              </span>
            </div>

            <div className="grid grid-cols-1 min-[480px]:grid-cols-2 gap-2">
              {GYM_PLANS.map((plan) => {
                const isActive = lifestylePlans.gymPlanId === plan.id;
                return (
                  <button
                    key={plan.id}
                    type="button"
                    data-testid={`lifestyle-gym-${plan.id}`}
                    disabled={imprisoned || isActive}
                    onClick={() =>
                      onFinanceAction({
                        type: 'set_lifestyle_plan',
                        category: 'gym',
                        planId: plan.id,
                      })
                    }
                    className={`text-left rounded-xl border p-3 flex flex-col justify-between gap-2 transition-colors ${
                      isActive
                        ? 'border-emerald-500/80 bg-[#101E17] cursor-default'
                        : imprisoned
                        ? 'border-white/5 bg-[#15151B] opacity-55 cursor-not-allowed'
                        : 'border-white/10 bg-[#17171D] hover:border-emerald-500/50 cursor-pointer'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs sm:text-sm font-bold text-[#F4F1EA] leading-snug">
                          {plan.name}
                        </span>
                        {isActive && (
                          <span className="text-[10px] font-bold uppercase text-emerald-400 shrink-0">
                            Ativo
                          </span>
                        )}
                      </div>
                      <div className="font-mono-num text-sm font-bold">
                        {plan.monthlyCost === 0 ? 'Grátis ($0)' : <><span className="text-emerald-400">{formatCurrency(plan.monthlyCost)}</span> por rodada</>}
                      </div>
                      <p className="text-[11px] text-[#A6A199] leading-snug">{plan.tagline}</p>
                    </div>
                    <div className="pt-1.5 border-t border-white/8 text-[11px] font-mono-num space-y-0.5 text-[#C5C0B8]">
                      <div>
                        Saúde por rodada:{' '}
                        <span className={plan.monthlyHealthDelta > 0 ? 'text-red-400 font-semibold' : 'text-[#A6A199]'}>
                          +{plan.monthlyHealthDelta}
                        </span>
                      </div>
                      <div>
                        Bônus de Treino:{' '}
                        <span className={plan.strengthBonusPerSession > 0 ? 'text-[#D4AF37] font-semibold' : 'text-[#A6A199]'}>
                          +{plan.strengthBonusPerSession} Força
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
          )}

          {/* 3. Plano de Saúde */}
          {selectedLifestyleCat === 'saude' && (
          <section
            data-testid="lifestyle-section-plano-saude"
            className="rounded-xl border border-white/10 bg-[#121216] p-3 sm:p-4 space-y-2.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-sky-400 shrink-0" />
                <h3 className="font-display text-sm sm:text-base font-bold text-[#F4F1EA]">
                  Plano de Saúde
                </h3>
              </div>
              <span className="text-[11px] text-[#9C978E]">
                Atual: <strong className="text-[#F4F1EA]">{activeHealthPlan.name}</strong>
              </span>
            </div>

            <div className="grid grid-cols-1 min-[480px]:grid-cols-2 gap-2">
              {HEALTH_PLANS.map((plan) => {
                const isActive = lifestylePlans.healthPlanId === plan.id;
                return (
                  <button
                    key={plan.id}
                    type="button"
                    data-testid={`lifestyle-health-${plan.id}`}
                    disabled={imprisoned || isActive}
                    onClick={() =>
                      onFinanceAction({
                        type: 'set_lifestyle_plan',
                        category: 'health',
                        planId: plan.id,
                      })
                    }
                    className={`text-left rounded-xl border p-3 flex flex-col justify-between gap-2 transition-colors ${
                      isActive
                        ? 'border-sky-400/80 bg-[#101923] cursor-default'
                        : imprisoned
                        ? 'border-white/5 bg-[#15151B] opacity-55 cursor-not-allowed'
                        : 'border-white/10 bg-[#17171D] hover:border-sky-400/50 cursor-pointer'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs sm:text-sm font-bold text-[#F4F1EA] leading-snug">
                          {plan.name}
                        </span>
                        {isActive && (
                          <span className="text-[10px] font-bold uppercase text-sky-400 shrink-0">
                            Ativo
                          </span>
                        )}
                      </div>
                      <div className="font-mono-num text-sm font-bold">
                        {plan.monthlyCost === 0 ? 'Sem custo por rodada' : <><span className="text-emerald-400">{formatCurrency(plan.monthlyCost)}</span> por rodada</>}
                      </div>
                      <p className="text-[11px] text-[#A6A199] leading-snug">{plan.tagline}</p>
                    </div>
                    <div className="pt-1.5 border-t border-white/8 text-[11px] font-mono-num space-y-0.5 text-[#C5C0B8]">
                      <div>
                        Especialistas:{' '}
                        <span className={plan.unlocksSpecialists ? 'text-emerald-400 font-semibold' : 'text-amber-300'}>
                          {plan.unlocksSpecialists ? 'Liberados' : 'Bloqueados'}
                        </span>
                      </div>
                      <div>
                        Consultas:{' '}
                        <span className="text-[#D4AF37] font-semibold">
                          {plan.consultationDiscount >= 1
                            ? '100% cobertas'
                            : plan.consultationDiscount > 0
                            ? `-${Math.round(plan.consultationDiscount * 100)}%`
                            : 'Valor integral'}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
          )}
        </div>
      )}

      {/* Modal Dedicado de Investimento com Teclado Formatado em Moeda (ex: 1.000,00) */}
      {selectedInvestItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="invest-modal-title"
          data-testid="invest-modal"
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-start justify-center overflow-y-auto px-4 pt-4 sm:pt-6 pb-80"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeInvestModal();
          }}
        >
          <div
            className="w-full max-w-md rounded-xl border border-[#D4AF37]/45 bg-[#131318] p-4 sm:p-5 shadow-2xl space-y-3"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-2.5">
              <div className="min-w-0 space-y-0.5">
                <div className="flex items-center gap-2 text-[11px] text-[#D4AF37] font-semibold">
                  <TrendingUp className="w-3.5 h-3.5 shrink-0" />
                  <span>{selectedInvestItem.category}</span>
                  <span className="text-[#8E8A82]">·</span>
                  <span className="font-mono-num text-[#A6A199]">
                    Risco {selectedInvestItem.volatility <= 0.05 ? 'Baixo' : selectedInvestItem.volatility <= 0.14 ? 'Médio' : 'Alto'}
                  </span>
                </div>
                <h3
                  id="invest-modal-title"
                  className="font-display text-base sm:text-lg font-bold text-[#F4F1EA] leading-tight break-words"
                >
                  {selectedInvestItem.name}
                </h3>
                <p className="text-[11px] text-[#A6A199] leading-snug">
                  {selectedInvestItem.description}
                </p>
              </div>
              <button
                type="button"
                onClick={closeInvestModal}
                aria-label="Fechar janela de investimento"
                className="p-1.5 rounded-lg text-[#9C978E] hover:text-[#F4F1EA] hover:bg-white/5 cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2 text-xs">
              <div className="rounded-lg border border-white/8 bg-[#18181F] px-2.5 py-2">
                <div className="text-[10px] text-[#9C978E]">Retorno Estimado</div>
                <div className="font-mono-num text-xs sm:text-sm font-bold text-emerald-400 mt-0.5">
                  +{((selectedInvestItem.annualYieldRate / 12) * 100).toFixed(2).replace('.', ',')}% por rodada
                </div>
              </div>
              <div className="rounded-lg border border-white/8 bg-[#18181F] px-2.5 py-2">
                <div className="text-[10px] text-[#9C978E]">Volatilidade</div>
                <div className="font-mono-num text-xs sm:text-sm font-bold text-[#D4AF37] mt-0.5">
                  ±{Math.round(selectedInvestItem.volatility * 100)}%
                </div>
              </div>
              <div className="rounded-lg border border-white/8 bg-[#18181F] px-2.5 py-2">
                <div className="text-[10px] text-[#9C978E] inline-flex items-center gap-1">
                  <Wallet className="w-3 h-3 text-[#D4AF37] shrink-0" />
                  <span>Disponível</span>
                </div>
                <div className="font-mono-num text-xs sm:text-sm font-bold text-[#F4F1EA] mt-0.5">
                  {formatCurrency(availableCapital)}
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="investModalAmountInput"
                  className="text-xs font-medium text-[#C5C0B8]"
                >
                  Valor do Aporte
                </label>
                <span
                  data-testid="invest-formatted-preview"
                  className="font-mono-num text-xs font-bold text-[#D4AF37]"
                >
                  $ {formatCurrencyDigits(investDigits)}
                </span>
              </div>

              <GameInput
                id="investModalAmountInput"
                label={`Valor para ${selectedInvestItem.name}`}
                mode="currency"
                disabled={bankBlocked}
                value={investDigits}
                onValueChange={setInvestDigits}
                placeholder="0,00"
                maxLength={12}
                ariaLabel="Valor do investimento em formato monetário"
                className="w-full h-11 rounded-lg bg-[#1A1A22] border border-[#D4AF37]/45 px-4 text-base font-bold text-[#F4F1EA] font-mono-num focus:outline-none focus:border-[#D4AF37]"
              />

              <div className="grid grid-cols-5 gap-1.5">
                {[
                  { label: '$500', value: 500 },
                  { label: '$1.000', value: 1000 },
                  { label: '25%', value: Math.floor(availableCapital * 0.25) },
                  { label: '50%', value: Math.floor(availableCapital * 0.5) },
                  { label: 'Máximo', value: availableCapital },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    disabled={preset.value <= 0}
                    onClick={() => applyInvestPreset(preset.value)}
                    className="py-1.5 rounded-md border border-white/10 bg-[#18181F] hover:border-[#D4AF37]/50 disabled:opacity-35 text-[11px] font-mono-num font-semibold text-[#E4E0D8] cursor-pointer transition-colors"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={closeInvestModal}
                className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-lg border border-white/15 bg-[#1B1B22] hover:bg-[#24242D] text-xs font-semibold text-[#F4F1EA] cursor-pointer"
              >
                <X className="w-3.5 h-3.5 shrink-0" />
                <span>Cancelar</span>
              </button>
              <button
                type="button"
                data-testid="confirm-invest-btn"
                disabled={bankBlocked || parsedInvestAmount <= 0}
                onClick={() => {
                  const amountToInvest = Math.round(parsedInvestAmount);
                  const catalogId = selectedInvestItem.id;
                  closeInvestModal();
                  onFinanceAction({
                    type: 'invest',
                    catalogId,
                    amount: amountToInvest,
                  });
                }}
                className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-lg bg-[#991B1B] hover:bg-[#B91C1C] disabled:opacity-45 disabled:cursor-not-allowed text-xs font-semibold text-[#F4F1EA] cursor-pointer"
              >
                <TrendingUp className="w-3.5 h-3.5 shrink-0" />
                <span>Confirmar</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
