import React, { useEffect, useState } from 'react';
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
  CheckCircle2,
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
} from '../../game/engine';
import {
  amountToCurrencyDigits,
  formatCurrencyDigits,
  parseCurrencyDigits,
} from '../../game/interactions';
import { playUiClick } from '../../game/sound';
import { GameState, MonthlyFinancialLineItem } from '../../game/types';
import { GameInput, useVirtualKeyboard } from '../VirtualKeyboard';
import { StreetLoanPanel } from '../sandbox/StreetLoanPanel';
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

interface FinancasTabProps {
  state: GameState;
  initialSubTab?: FinancasSubTab;
  onSubTabChange?: (subTab: FinancasSubTab) => void;
  onGoToLoja: () => void;
  onFinanceAction: (action: Parameters<typeof performFinanceAction>[1]) => void;
  onBusinessAction: (action: Parameters<typeof performBusinessAction>[1]) => void;
  onStreetLoanBorrow?: (lenderId: string, amount: number) => void;
  onStreetLoanRepay?: (loanId: string, amount?: number) => void;
}

export const FinancasTab: React.FC<FinancasTabProps> = ({
  state,
  initialSubTab = 'resumo',
  onSubTabChange,
  onGoToLoja,
  onFinanceAction,
  onBusinessAction,
  onStreetLoanBorrow,
  onStreetLoanRepay,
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
  const [selectedInvestItem, setSelectedInvestItem] = useState<
    (typeof INVESTMENT_CATALOG)[number] | null
  >(null);
  const [investDigits, setInvestDigits] = useState('');
  const { closeKeyboard } = useVirtualKeyboard();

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
          Conta bancária, empréstimos e investimentos são liberados somente a partir dos 18 anos de idade.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {imprisoned && (
        <div className="flex items-start gap-3 rounded-xl border border-[#991B1B]/60 bg-[#231115] p-4 text-xs sm:text-sm text-red-100">
          <Lock className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
          <div>
            <strong>Contas Bloqueadas na Prisão:</strong> Enquanto estiver preso, nenhuma operação bancária, empréstimo ou investimento pode ser executada.
          </div>
        </div>
      )}

      {!imprisoned && fugitive && (
        <div className="flex items-start gap-3 rounded-xl border border-red-700/60 bg-[#231014] p-4 text-xs sm:text-sm text-red-100">
          <AlertTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
          <div>
            <strong>Direitos Bancários Suspensos (Foragido · 200%):</strong> Você não pode depositar no banco, contrair empréstimos ou realizar novos investimentos enquanto for procurado. Saques, resgates e quitação de dívidas antigas continuam liberados; entregue-se na aba <strong>Jurídico</strong> para renovar seus direitos.
          </div>
        </div>
      )}

      {/* Ledger Overview */}
      <section className="rounded-xl border border-white/10 bg-[#121216] p-5 sm:p-6">
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          <div>
            <div className="text-xs text-[#9C978E]">Dinheiro Vivo</div>
            <div className="font-mono-num text-lg sm:text-xl font-bold text-[#F4F1EA] mt-1">
              {formatCurrency(finances.cash)}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#9C978E]">Conta Bancária (3%/ano)</div>
            <div
              data-testid="financas-bank-balance"
              className={`font-mono-num text-lg sm:text-xl font-bold mt-1 ${
                finances.bankBalance < 0 ? 'text-red-400' : 'text-[#D4AF37]'
              }`}
            >
              {formatCurrency(finances.bankBalance)}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#9C978E]">Dívidas Ativas</div>
            <div className="font-mono-num text-lg sm:text-xl font-bold text-red-400 mt-1">
              {formatCurrency(totalDebt)}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#9C978E]">Patrimônio Líquido</div>
            <div
              className={`font-mono-num text-lg sm:text-xl font-bold mt-1 ${
                netWorth >= 0 ? 'text-emerald-400' : 'text-red-400'
              }`}
            >
              {formatCurrency(netWorth)}
            </div>
          </div>
          <div className="col-span-2 lg:col-span-1">
            <div className="text-xs text-[#9C978E]">Gastos Mensais</div>
            <div
              data-testid="financas-projected-monthly-expenses"
              className="font-mono-num text-base sm:text-lg font-bold text-red-400 mt-1"
            >
              -{formatCurrency(projectedMonthly.total)}/mês
            </div>
            {(() => {
              const breakdown = [
                { label: 'Advogado', amount: projectedMonthly.lawyerFee },
                { label: 'Moradia/Vida', amount: projectedMonthly.livingCost },
                { label: 'Estilo de Vida', amount: projectedMonthly.lifestyleCost },
                { label: 'Faculdade', amount: projectedMonthly.tuition },
                { label: 'Imóveis/Veículos', amount: projectedMonthly.assetsUpkeep },
                { label: 'Negócios', amount: projectedMonthly.businessExpense },
                { label: 'Empréstimos', amount: projectedMonthly.debtPayments },
              ].filter((entry) => entry.amount > 0);
              if (breakdown.length === 0) return null;
              return (
                <div
                  className="text-[10px] text-[#9C978E] mt-0.5 break-words leading-snug"
                  title={breakdown.map((i) => `${i.label}: ${formatCurrency(i.amount)}`).join(' · ')}
                >
                  {breakdown
                    .slice(0, 2)
                    .map((i) => `${i.label} ${formatCurrency(i.amount)}`)
                    .join(' · ')}
                  {breakdown.length > 2 ? ` +${breakdown.length - 2}` : ''}
                </div>
              );
            })()}
          </div>
        </div>
      </section>

      {/* Responsive Sub-navigation: Resumo, Banco, Investimentos, Patrimônio, Negócios & Estilo de Vida */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-1.5 p-1 bg-[#141418] border border-white/8 rounded-lg">
        {[
          { id: 'resumo', label: 'Resumo', icon: BarChart3 },
          { id: 'banco', label: 'Banco', icon: Landmark },
          { id: 'investimentos', label: 'Investimentos', icon: TrendingUp },
          { id: 'patrimonio', label: 'Patrimônio', icon: Home },
          { id: 'negocios', label: 'Negócios', icon: Building2 },
          { id: 'estilo_vida', label: 'Estilo de Vida', icon: Sparkles },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              data-testid={`financas-subtab-${t.id}`}
              onClick={() => handleSelectSubTab(t.id as FinancasSubTab)}
              className={`min-w-fit inline-flex items-center justify-center gap-1.5 px-2.5 py-2.5 text-xs font-medium rounded-md transition-colors cursor-pointer text-center ${
                subTab === t.id
                  ? 'bg-[#991B1B] text-[#F4F1EA]'
                  : 'text-[#A6A199] hover:text-[#F4F1EA]'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="break-words">{t.label}</span>
            </button>
          );
        })}
      </div>

      {subTab === 'resumo' && (() => {
        const lastSummary = finances.lastMonthlySummary ?? null;
        const history = Array.isArray(finances.monthlyHistory) ? finances.monthlyHistory : [];
        const totalInvestments = finances.investments.reduce((s, inv) => s + inv.currentValue, 0);
        const totalProperties = finances.properties.reduce((s, p) => s + p.value, 0);
        const totalVehicles = finances.vehicles.reduce((s, v) => s + v.value, 0);
        const totalBusinesses = state.businesses.reduce((s, b) => s + b.value, 0);
        const estPassiveMonthly = Math.round(
          finances.properties
            .filter((p) => p.forRent)
            .reduce((s, p) => s + (p.annualRentIncome || 0) / 12, 0) +
            finances.investments.reduce((s, inv) => s + (inv.currentValue * inv.annualYieldRate) / 12, 0) +
            (Math.max(0, finances.bankBalance) * 0.03) / 12
        );
        const estBusinessNetMonthly = Math.round(
          state.businesses.reduce((s, b) => s + (b.baseRevenue - b.baseExpense) / 12, 0)
        );
        const projectedBreakdown = [
          { label: 'Moradia e Custo de Vida', amount: projectedMonthly.livingCost },
          { label: 'Estilo de Vida (Alimentação/Saúde/Academia)', amount: projectedMonthly.lifestyleCost },
          { label: 'Honorários do Advogado', amount: projectedMonthly.lawyerFee },
          { label: 'Mensalidade da Faculdade', amount: projectedMonthly.tuition },
          { label: 'Manutenção de Imóveis e Veículos', amount: projectedMonthly.assetsUpkeep },
          { label: 'Despesas Operacionais de Negócios', amount: projectedMonthly.businessExpense },
          { label: 'Parcelas de Empréstimos', amount: projectedMonthly.debtPayments },
        ].filter((row) => row.amount > 0);
        const maxHistoryAbs = history.reduce(
          (max, h) => Math.max(max, Math.abs(h.totalNetResult), h.totalIncome, h.totalExpenses),
          1
        );

        return (
          <div data-testid="financas-dados-panel" className="space-y-5">
            {/* Indicadores Financeiros */}
            <section className="rounded-xl border border-white/10 bg-[#121216] p-4 sm:p-5 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-sm sm:text-base font-bold text-[#F4F1EA] flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-[#D4AF37] shrink-0" />
                  <span>Dados Financeiros &amp; Composição Patrimonial</span>
                </h3>
                <span className="text-[11px] font-mono-num text-[#9C978E]">
                  Liquidez Total: <strong className="text-[#D4AF37]">{formatCurrency(availableCapital)}</strong>
                </span>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="rounded-xl border border-white/8 bg-[#17171E] p-3">
                  <div className="text-[11px] text-[#9C978E]">Renda Passiva Estimada</div>
                  <div className="font-mono-num text-base sm:text-lg font-bold text-emerald-400 mt-1">
                    +{formatCurrency(estPassiveMonthly)}/mês
                  </div>
                  <div className="text-[10px] text-[#8E8A82] mt-0.5">Aluguéis, banco e aplicações</div>
                </div>

                <div className="rounded-xl border border-white/8 bg-[#17171E] p-3">
                  <div className="text-[11px] text-[#9C978E]">Resultado Negócios Estimado</div>
                  <div
                    className={`font-mono-num text-base sm:text-lg font-bold mt-1 ${
                      estBusinessNetMonthly >= 0 ? 'text-emerald-400' : 'text-red-400'
                    }`}
                  >
                    {estBusinessNetMonthly >= 0 ? '+' : ''}
                    {formatCurrency(estBusinessNetMonthly)}/mês
                  </div>
                  <div className="text-[10px] text-[#8E8A82] mt-0.5">
                    {state.businesses.length} negócio(s) ativo(s)
                  </div>
                </div>

                <div className="rounded-xl border border-white/8 bg-[#17171E] p-3">
                  <div className="text-[11px] text-[#9C978E]">Ativos Aplicados</div>
                  <div className="font-mono-num text-base sm:text-lg font-bold text-[#D4AF37] mt-1">
                    {formatCurrency(totalInvestments + totalProperties + totalVehicles + totalBusinesses)}
                  </div>
                  <div className="text-[10px] text-[#8E8A82] mt-0.5 break-words leading-snug">
                    Imóveis {formatCurrency(totalProperties)} · Aplicações {formatCurrency(totalInvestments)}
                  </div>
                </div>

                <div className="rounded-xl border border-white/8 bg-[#17171E] p-3">
                  <div className="text-[11px] text-[#9C978E]">Fluxo Anualizado</div>
                  <div className="font-mono-num text-xs font-bold text-emerald-400 mt-1">
                    +{formatCurrency(finances.lastYearIncome)}/ano
                  </div>
                  <div className="font-mono-num text-xs font-bold text-red-400 mt-0.5">
                    -{formatCurrency(finances.lastYearExpenses)}/ano
                  </div>
                </div>
              </div>
            </section>

            {/* Último Fechamento Mensal + Previsão de Gastos */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Último Fechamento */}
              <section
                data-testid="financas-last-monthly-summary"
                className="lg:col-span-7 rounded-xl border border-[#D4AF37]/30 bg-[#121216] p-4 sm:p-5 space-y-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-sm sm:text-base font-bold text-[#F4F1EA] flex items-center gap-2">
                    <Coins className="w-4 h-4 text-[#D4AF37] shrink-0" />
                    <span>Último Fechamento Mensal</span>
                  </h3>
                  {lastSummary && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-mono-num text-[#A6A199]">
                      <Calendar className="w-3 h-3 text-[#D4AF37] shrink-0" />
                      <span>
                        {lastSummary.age} {lastSummary.age === 1 ? 'ano' : 'anos'} · {lastSummary.dateLabel}
                      </span>
                    </span>
                  )}
                </div>

                {!lastSummary ? (
                  <div className="rounded-xl border border-white/8 bg-[#17171E] p-5 text-center text-xs text-[#9C978E]">
                    Nenhum fechamento mensal registrado ainda. Avance 1 mês para consultar o detalhamento de receitas e despesas aqui.
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="grid grid-cols-3 gap-2.5">
                      <div className="rounded-xl border border-white/8 bg-[#17171F] p-2.5">
                        <div className="text-[10px] uppercase tracking-wider text-[#9C978E]">Entradas</div>
                        <div className="font-mono-num text-sm sm:text-base font-bold text-emerald-400 mt-0.5">
                          +{formatCurrency(lastSummary.totalIncome)}
                        </div>
                      </div>
                      <div className="rounded-xl border border-white/8 bg-[#17171F] p-2.5">
                        <div className="text-[10px] uppercase tracking-wider text-[#9C978E]">Saídas</div>
                        <div className="font-mono-num text-sm sm:text-base font-bold text-red-400 mt-0.5">
                          -{formatCurrency(lastSummary.totalExpenses)}
                        </div>
                      </div>
                      <div
                        className={`rounded-xl border p-2.5 ${
                          lastSummary.totalNetResult >= 0
                            ? 'border-emerald-500/35 bg-emerald-950/25'
                            : 'border-red-500/35 bg-red-950/25'
                        }`}
                      >
                        <div className="text-[10px] uppercase tracking-wider text-[#C5C0B8]">Resultado</div>
                        <div
                          className={`font-mono-num text-sm sm:text-base font-bold mt-0.5 ${
                            lastSummary.totalNetResult >= 0 ? 'text-emerald-400' : 'text-red-400'
                          }`}
                        >
                          {lastSummary.totalNetResult >= 0 ? '+' : ''}
                          {formatCurrency(lastSummary.totalNetResult)}
                        </div>
                      </div>
                    </div>

                    {lastSummary.items.length === 0 ? (
                      <div className="rounded-xl border border-white/8 bg-[#17171F] p-3.5 text-center text-xs text-[#9C978E]">
                        Sem movimentações financeiras registradas neste mês.
                      </div>
                    ) : (
                      <div className="divide-y divide-white/8 rounded-xl border border-white/8 bg-[#17171F] max-h-72 overflow-y-auto">
                        {lastSummary.items.map((item) => {
                          const Icon = getFinancialItemIcon(item.category);
                          const positive = item.amount >= 0;
                          return (
                            <div
                              key={item.id}
                              className="px-3 py-2.5 flex items-center justify-between gap-3"
                            >
                              <div className="flex items-start gap-2.5 min-w-0">
                                <Icon
                                  className={`w-4 h-4 shrink-0 mt-0.5 ${
                                    positive ? 'text-[#D4AF37]' : 'text-red-400'
                                  }`}
                                />
                                <div className="min-w-0">
                                  <div className="text-xs font-semibold text-[#F4F1EA] leading-snug">
                                    {item.label}
                                  </div>
                                  {item.detail && (
                                    <div className="text-[11px] text-[#9C978E] leading-snug break-words">
                                      {item.detail}
                                    </div>
                                  )}
                                </div>
                              </div>
                              <span
                                className={`font-mono-num text-xs font-bold whitespace-nowrap shrink-0 inline-flex items-center gap-0.5 ${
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

              {/* Previsão de Gastos Mensais */}
              <section className="lg:col-span-5 rounded-xl border border-white/10 bg-[#121216] p-4 sm:p-5 space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-sm sm:text-base font-bold text-[#F4F1EA] flex items-center gap-2">
                    <Receipt className="w-4 h-4 text-[#D4AF37] shrink-0" />
                    <span>Gastos Mensais Previstos</span>
                  </h3>
                  <span className="font-mono-num text-xs font-bold text-red-400">
                    -{formatCurrency(projectedMonthly.total)}
                  </span>
                </div>

                {projectedBreakdown.length === 0 ? (
                  <div className="rounded-xl border border-white/8 bg-[#17171E] p-4 text-center text-xs text-[#9C978E]">
                    Nenhum custo fixo previsto para o próximo mês.
                  </div>
                ) : (
                  <div className="divide-y divide-white/8 rounded-xl border border-white/8 bg-[#17171F]">
                    {projectedBreakdown.map((row) => (
                      <div
                        key={row.label}
                        className="px-3 py-2.5 flex items-center justify-between gap-2 text-xs"
                      >
                        <span className="text-[#C5C0B8]">{row.label}</span>
                        <span className="font-mono-num font-bold text-red-400 whitespace-nowrap">
                          -{formatCurrency(row.amount)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="rounded-lg border border-white/8 bg-[#16161C] p-3 grid grid-cols-2 gap-2 text-[11px]">
                  <div>
                    <span className="text-[#8E8A82]">Patrimônio em Imóveis</span>
                    <div className="font-mono-num font-bold text-[#F4F1EA] mt-0.5">
                      {formatCurrency(totalProperties)}
                    </div>
                  </div>
                  <div>
                    <span className="text-[#8E8A82]">Patrimônio em Veículos</span>
                    <div className="font-mono-num font-bold text-[#F4F1EA] mt-0.5">
                      {formatCurrency(totalVehicles)}
                    </div>
                  </div>
                  <div>
                    <span className="text-[#8E8A82]">Valor em Negócios</span>
                    <div className="font-mono-num font-bold text-[#D4AF37] mt-0.5">
                      {formatCurrency(totalBusinesses)}
                    </div>
                  </div>
                  <div>
                    <span className="text-[#8E8A82]">Carteira de Aplicações</span>
                    <div className="font-mono-num font-bold text-emerald-400 mt-0.5">
                      {formatCurrency(totalInvestments)}
                    </div>
                  </div>
                </div>
              </section>
            </div>

            {/* Histórico dos Últimos Meses */}
            {history.length > 0 && (
              <section
                data-testid="financas-monthly-history"
                className="rounded-xl border border-white/10 bg-[#121216] p-4 sm:p-5 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-sm sm:text-base font-bold text-[#F4F1EA]">
                    Histórico dos Últimos Meses ({history.length})
                  </h3>
                  <span className="text-[11px] text-[#8E8A82]">Entradas e Saídas</span>
                </div>

                <div className="divide-y divide-white/8 rounded-xl border border-white/8 bg-[#17171F] overflow-hidden">
                  {history
                    .slice()
                    .reverse()
                    .map((entry, idx) => {
                      const pos = entry.totalNetResult >= 0;
                      const barPct = Math.min(100, Math.round((Math.abs(entry.totalNetResult) / maxHistoryAbs) * 100));
                      return (
                        <div
                          key={`${entry.dateLabel}-${idx}`}
                          className="px-3 py-2 grid grid-cols-12 items-center gap-2 text-xs"
                        >
                          <div className="col-span-4 sm:col-span-3 font-mono-num text-[11px] text-[#C5C0B8] break-words">
                            {entry.dateLabel}
                          </div>
                          <div className="hidden sm:block sm:col-span-3">
                            <div className="h-1.5 rounded-full bg-white/8 overflow-hidden">
                              <div
                                className={`h-full rounded-full ${pos ? 'bg-emerald-500' : 'bg-red-500'}`}
                                style={{ width: `${Math.max(6, barPct)}%` }}
                              />
                            </div>
                          </div>
                          <div className="col-span-4 sm:col-span-3 text-right font-mono-num text-[11px] text-emerald-400">
                            +{formatCurrency(entry.totalIncome)}
                          </div>
                          <div
                            className={`col-span-4 sm:col-span-3 text-right font-mono-num font-bold text-[11px] ${
                              pos ? 'text-emerald-300' : 'text-red-400'
                            }`}
                          >
                            {pos ? '+' : ''}
                            {formatCurrency(entry.totalNetResult)}
                          </div>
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
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className="rounded-xl border border-white/10 bg-[#121216] p-5 space-y-4">
            <h3 className="font-display text-[clamp(0.95rem,3.6vw,1.15rem)] font-bold text-[#F4F1EA] flex items-center gap-2 whitespace-nowrap">
              <Banknote className="w-5 h-5 text-[#D4AF37] shrink-0" />
              <span>Movimentação Bancária</span>
            </h3>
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
            <p className="text-xs text-[#9C978E]">
              Saldos em conta rendem 3% ao ano. Heranças recebidas:{' '}
              <span className="font-mono-num text-[#D4AF37]">{formatCurrency(finances.inheritanceReceived)}</span>.
            </p>
          </section>

          <section className="rounded-xl border border-white/10 bg-[#121216] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-[clamp(0.95rem,3.6vw,1.15rem)] font-bold text-[#F4F1EA] flex items-center gap-2 whitespace-nowrap">
                <CreditCard className="w-5 h-5 text-[#D4AF37] shrink-0" />
                <span>Empréstimos & Dívidas</span>
              </h3>
              <span className="text-xs text-[#9C978E] font-mono-num whitespace-nowrap shrink-0">
                {finances.debts.length}/4 ativos
              </span>
            </div>

            <div className="space-y-2.5">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[10000, 25000, 100000, 250000].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    disabled={bankBlocked}
                    onClick={() => setLoanAmt(String(preset))}
                    className={`inline-flex items-center justify-center gap-1 py-1.5 rounded text-xs font-mono-num border cursor-pointer transition-colors disabled:opacity-45 disabled:cursor-not-allowed ${
                      Number(loanAmt) === preset
                        ? 'border-[#D4AF37] bg-[#1F1B12] text-[#D4AF37]'
                        : 'border-white/10 bg-[#18181F] text-[#B5B0A8] hover:text-[#F4F1EA]'
                    }`}
                  >
                    <Banknote className="w-3 h-3 shrink-0" />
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
                  <span>Solicitar Empréstimo (5 anos · {Math.round(ABUSIVE_LOAN_INTEREST_RATE * 100)}% ao ano)</span>
                </button>
              </div>
              <p className="text-[11px] text-[#8E8A82] leading-relaxed">
                Valores entre{' '}
                <strong className="font-mono-num text-[#D4AF37]">$1.000</strong> e{' '}
                <strong className="font-mono-num text-[#D4AF37]">{formatCurrency(maxLoanAmount)}</strong>.
                {' '}Juros abusivos de {Math.round(ABUSIVE_LOAN_INTEREST_RATE * 100)}% ao ano. Sua renda mensal precisa ser maior que a parcela ({formatCurrency(Math.round((Math.max(1000, Number(loanAmt) || 1000) / 5 + Math.max(1000, Number(loanAmt) || 1000) * ABUSIVE_LOAN_INTEREST_RATE) / 12))}/mês).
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
                    className="flex flex-wrap items-center justify-between gap-2 text-xs bg-[#17171D] p-3 rounded-lg border border-white/8"
                  >
                    <div>
                      <div className="font-semibold text-[#F4F1EA]">{d.creditor}</div>
                      <div className="text-[#A6A199] font-mono-num">
                        Saldo: {formatCurrency(d.principal)} · {d.yearsLeft} ano(s) restantes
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
          </section>

          <div className="lg:col-span-2">
            <StreetLoanPanel
              state={state}
              onBorrow={(lenderId, amount) => onStreetLoanBorrow?.(lenderId, amount)}
              onRepay={(loanId, amount) => onStreetLoanRepay?.(loanId, amount)}
            />
          </div>
        </div>
      )}

      {subTab === 'investimentos' && (
        <div className="space-y-5">
          {finances.investments.length > 0 && (
            <section className="rounded-xl border border-white/10 bg-[#121216] p-5 space-y-3">
              <h3 className="font-display text-[clamp(0.95rem,3.6vw,1.1rem)] font-bold text-[#F4F1EA] whitespace-nowrap">
                Carteira Ativa
              </h3>
              <div className="space-y-2">
                {finances.investments.map((inv) => {
                  const diff = inv.currentValue - inv.investedAmount;
                  return (
                    <div
                      key={inv.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3.5 rounded-lg border border-white/10 bg-[#17171D]"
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

          <section className="rounded-xl border border-white/10 bg-[#121216] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <TrendingUp className="w-5 h-5 text-[#D4AF37] shrink-0" />
                <h3 className="font-display text-[clamp(0.95rem,3.6vw,1.1rem)] font-bold text-[#F4F1EA] whitespace-nowrap">
                  Aplicar Capital
                </h3>
                <span
                  data-testid="investments-era-year"
                  className="font-mono-num text-[11px] text-[#D4AF37] whitespace-nowrap"
                >
                  · Mercado Financeiro
                </span>
              </div>
              <span className="text-xs text-[#9C978E]">
                Escolha o ativo e clique em <strong className="text-[#F4F1EA]">Investir</strong> para definir o valor.
              </span>
            </div>

            <div data-testid="investments-grid" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {availableInvestments.map((item) => (
                <div
                  key={item.id}
                  data-testid={`investment-card-${item.id}`}
                  className="p-4 rounded-lg border border-white/10 bg-[#17171D] flex flex-col justify-between gap-3"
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
                      Retorno esperado: {Math.round(item.annualYieldRate * 100)}%/ano · Volatilidade: ±{Math.round(item.volatility * 100)}%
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
        <div data-testid="financas-estilo-vida-panel" className="space-y-5">
          {/* Resumo Mensal de Estilo de Vida */}
          <section className="rounded-xl border border-[#D4AF37]/25 bg-[#131319] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0 space-y-0.5">
              <div className="flex items-center gap-2 text-[#D4AF37] font-display text-sm sm:text-base font-bold">
                <Sparkles className="w-4 h-4 shrink-0" />
                <span>Plano Mensal de Estilo de Vida</span>
              </div>
              <p className="text-xs text-[#9C978E]">
                Defina sua alimentação, academia e plano de saúde. Os valores são debitados automaticamente a cada mês.
              </p>
            </div>
            <div className="text-left sm:text-right shrink-0">
              <div className="text-[11px] text-[#9C978E]">Custo Mensal Total</div>
              <div
                data-testid="lifestyle-monthly-total"
                className="font-mono-num text-base sm:text-lg font-bold text-[#D4AF37]"
              >
                {formatCurrency(totalLifestyleMonthlyCost)}/mês
              </div>
            </div>
          </section>

          {/* 1. Alimentação (do mais barato ao mais caro mensal) */}
          <section
            data-testid="lifestyle-section-alimentacao"
            className="rounded-xl border border-white/10 bg-[#121216] p-4 sm:p-5 space-y-3.5"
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

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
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
                    className={`text-left rounded-xl border p-3.5 flex flex-col justify-between gap-3 transition-colors ${
                      isActive
                        ? 'border-[#D4AF37] bg-[#1D1910] cursor-default'
                        : imprisoned
                        ? 'border-white/5 bg-[#15151B] opacity-55 cursor-not-allowed'
                        : 'border-white/10 bg-[#17171D] hover:border-[#D4AF37]/55 cursor-pointer'
                    }`}
                  >
                    <div className="space-y-1.5">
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
                      <div className="font-mono-num text-sm font-bold text-[#D4AF37]">
                        {formatCurrency(plan.monthlyCost)}/mês
                      </div>
                      <p className="text-[11px] text-[#A6A199] leading-snug">{plan.tagline}</p>
                    </div>
                    <div className="pt-2 border-t border-white/8 text-[11px] font-mono-num space-y-0.5 text-[#C5C0B8]">
                      <div>
                        Saúde:{' '}
                        <span
                          className={
                            plan.monthlyHealthDelta > 0
                              ? 'text-emerald-400 font-semibold'
                              : plan.monthlyHealthDelta < 0
                              ? 'text-red-400 font-semibold'
                              : 'text-[#A6A199]'
                          }
                        >
                          {plan.monthlyHealthDelta >= 0 ? `+${plan.monthlyHealthDelta}` : plan.monthlyHealthDelta}/mês
                        </span>
                      </div>
                      <div>
                        Felicidade:{' '}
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
                          /mês
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 2. Academia */}
          <section
            data-testid="lifestyle-section-academia"
            className="rounded-xl border border-white/10 bg-[#121216] p-4 sm:p-5 space-y-3.5"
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

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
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
                    className={`text-left rounded-xl border p-3.5 flex flex-col justify-between gap-3 transition-colors ${
                      isActive
                        ? 'border-emerald-500/80 bg-[#101E17] cursor-default'
                        : imprisoned
                        ? 'border-white/5 bg-[#15151B] opacity-55 cursor-not-allowed'
                        : 'border-white/10 bg-[#17171D] hover:border-emerald-500/50 cursor-pointer'
                    }`}
                  >
                    <div className="space-y-1.5">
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
                      <div className="font-mono-num text-sm font-bold text-[#D4AF37]">
                        {plan.monthlyCost === 0 ? 'Grátis ($0)' : `${formatCurrency(plan.monthlyCost)}/mês`}
                      </div>
                      <p className="text-[11px] text-[#A6A199] leading-snug">{plan.tagline}</p>
                    </div>
                    <div className="pt-2 border-t border-white/8 text-[11px] font-mono-num space-y-0.5 text-[#C5C0B8]">
                      <div>
                        Saúde:{' '}
                        <span className={plan.monthlyHealthDelta > 0 ? 'text-emerald-400 font-semibold' : 'text-[#A6A199]'}>
                          +{plan.monthlyHealthDelta}/mês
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

          {/* 3. Plano de Saúde */}
          <section
            data-testid="lifestyle-section-plano-saude"
            className="rounded-xl border border-white/10 bg-[#121216] p-4 sm:p-5 space-y-3.5"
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

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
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
                    className={`text-left rounded-xl border p-3.5 flex flex-col justify-between gap-3 transition-colors ${
                      isActive
                        ? 'border-sky-400/80 bg-[#101923] cursor-default'
                        : imprisoned
                        ? 'border-white/5 bg-[#15151B] opacity-55 cursor-not-allowed'
                        : 'border-white/10 bg-[#17171D] hover:border-sky-400/50 cursor-pointer'
                    }`}
                  >
                    <div className="space-y-1.5">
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
                      <div className="font-mono-num text-sm font-bold text-[#D4AF37]">
                        {plan.monthlyCost === 0 ? 'Sem mensalidade' : `${formatCurrency(plan.monthlyCost)}/mês`}
                      </div>
                      <p className="text-[11px] text-[#A6A199] leading-snug">{plan.tagline}</p>
                    </div>
                    <div className="pt-2 border-t border-white/8 text-[11px] font-mono-num space-y-0.5 text-[#C5C0B8]">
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
                <div className="text-[10px] text-[#9C978E]">Retorno Est.</div>
                <div className="font-mono-num text-xs sm:text-sm font-bold text-emerald-400 mt-0.5">
                  +{Math.round(selectedInvestItem.annualYieldRate * 100)}%/ano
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
