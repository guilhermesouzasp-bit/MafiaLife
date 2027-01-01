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

/** Uma informação por linha: nome à esquerda, somente o valor colorido à direita. */
const InfoRow: React.FC<{
  label: string;
  value: React.ReactNode;
  valueClassName?: string;
}> = ({ label, value, valueClassName = 'text-[#F4F1EA]' }) => (
  <div className="flex items-center justify-between gap-3 px-3 py-2.5">
    <span className="text-xs text-[#9C978E]">{label}</span>
    <span className={`font-mono-num text-xs font-bold whitespace-nowrap ${valueClassName}`}>{value}</span>
  </div>
);

const InfoBlock: React.FC<{ children: React.ReactNode; testId?: string }> = ({ children, testId }) => (
  <div data-testid={testId} className="rounded-lg border border-white/8 bg-[#17171D] divide-y divide-white/8">
    {children}
  </div>
);

const SectionTitle: React.FC<{ icon: React.ReactNode; children: React.ReactNode }> = ({ icon, children }) => (
  <h5 className="flex items-center gap-1.5 text-xs font-bold text-[#D4AF37] whitespace-nowrap">
    {icon}
    <span>{children}</span>
  </h5>
);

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
        <h2 className="font-display text-[clamp(1rem,4vw,1.25rem)] font-bold text-[#F4F1EA] leading-snug whitespace-nowrap">
          Gestão Empresarial na Maioridade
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
  const totalsNet = Math.round((totals.rev - totals.exp) / 12);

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
    <div className="space-y-4">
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
            <strong>Você está foragido:</strong> Como seus direitos civis estão suspensos, a abertura de novas empresas exige o uso de uma <strong>pessoa Laranja</strong> para receber a titularidade, com taxa de {Math.round(NOMINEE_FEE_RATE * 100)}% sobre o preço.
          </div>
        </div>
      )}

      {/* Resumo geral: uma informação por linha */}
      <section className="rounded-xl border border-white/10 bg-[#121216] p-3.5 space-y-3" data-testid="negocios-summary">
        <h2 className="font-display text-[clamp(1rem,3.8vw,1.3rem)] font-bold text-[#F4F1EA] flex items-center gap-2 whitespace-nowrap">
          <Building2 className="w-5 h-5 text-[#D4AF37] shrink-0" />
          <span>Negócios</span>
        </h2>
        <InfoBlock>
          <InfoRow label="Estabelecimentos ativos" value={state.businesses.length} />
          <InfoRow
            label="Receita bruta por rodada"
            value={`+${formatCurrency(Math.round(totals.rev / 12))}`}
            valueClassName="text-emerald-400"
          />
          <InfoRow
            label="Despesas por rodada"
            value={`-${formatCurrency(Math.round(totals.exp / 12))}`}
            valueClassName="text-red-400"
          />
          <InfoRow
            label="Lucro líquido por rodada"
            value={`${totalsNet > 0 ? '+' : ''}${formatCurrency(totalsNet)}`}
            valueClassName={totalsNet >= 0 ? 'text-emerald-400' : 'text-red-400'}
          />
        </InfoBlock>
      </section>

      {/* Título da lista e ação de abrir, no tamanho padrão dos botões */}
      <div data-testid="negocios-header-bar" className="flex flex-wrap items-center justify-between gap-2.5">
        <h3 className="font-display text-[clamp(0.95rem,3.6vw,1.15rem)] font-bold text-[#F4F1EA] whitespace-nowrap">
          Meus Negócios
        </h3>
        <button
          type="button"
          data-testid="open-new-business-btn"
          disabled={imprisoned}
          onClick={() => setShowNewBusinessModal(true)}
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#D4AF37] hover:bg-[#E2BE48] disabled:opacity-45 disabled:cursor-not-allowed text-[#09090B] text-xs font-bold whitespace-nowrap cursor-pointer transition-colors"
        >
          <Plus className="w-4 h-4 shrink-0" />
          <span>Abrir Novo Negócio</span>
        </button>
      </div>

      {state.businesses.length === 0 && (
        <section
          data-testid="negocios-empty-state"
          className="mx-auto w-full max-w-md rounded-xl border border-white/10 bg-[#121216] p-5 text-center space-y-2.5"
        >
          <Store className="w-9 h-9 text-[#D4AF37] mx-auto" />
          <h3 className="font-display text-lg font-bold text-[#F4F1EA]">
            Nenhum estabelecimento aberto ainda
          </h3>
          <p className="text-xs sm:text-sm text-[#A6A199] max-w-md mx-auto leading-relaxed">
            Escolha um ramo comercial e abra sua primeira empresa para receber receita a cada rodada.
          </p>
          <div className="pt-1">
            <button
              type="button"
              disabled={imprisoned}
              onClick={() => setShowNewBusinessModal(true)}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#991B1B] hover:bg-[#B91C1C] disabled:opacity-45 text-xs font-semibold text-[#F4F1EA] cursor-pointer"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>Explorar Opções de Negócios</span>
            </button>
          </div>
        </section>
      )}

      {/* Negócios do jogador */}
      {state.businesses.length > 0 && (
        <section className="space-y-3">
          {state.businesses.map((biz) => {
            const metrics = calculateBusinessAnnual(biz);
            const net = Math.round((metrics.revenue - metrics.expense) / 12);
            const upgradeCost = Math.round((biz.purchasePrice || biz.value) * 0.4 * biz.level);
            const bizDescription =
              BUSINESS_TEMPLATES.find((t) => t.category === biz.category)?.description || '';
            const receitaRiskPct = Math.round(calculateReceitaRisk(biz) * 100);
            const acc = biz.accountant;

            return (
              <article
                key={biz.id}
                data-testid={`negocios-business-${biz.id}`}
                className="rounded-xl border border-white/10 bg-[#121216] overflow-hidden"
              >
                {/* Cabeçalho: ramo, nome e descrição, com respiro */}
                <div className="p-3.5 pb-3 space-y-1.5 border-b border-white/8">
                  <div className="text-[11px] text-[#D4AF37] font-semibold">{biz.category}</div>
                  <h4 className="font-display text-[clamp(0.9rem,4.4vw,1.125rem)] font-bold text-[#F4F1EA] leading-tight whitespace-nowrap">
                    {biz.name}
                  </h4>
                  {bizDescription && (
                    <p className="text-xs text-[#A6A199] leading-relaxed">{bizDescription}</p>
                  )}
                </div>

                <div className="p-3.5 space-y-4">
                  {/* Situação do negócio */}
                  <div className="space-y-2">
                    <SectionTitle icon={<Store className="w-4 h-4 shrink-0" />}>Situação do Negócio</SectionTitle>
                    <InfoBlock testId="negocios-status-rows">
                      <InfoRow label="Nível" value={`${biz.level} de 5`} />
                      <InfoRow
                        label="Condição"
                        value={`${biz.condition}%`}
                        valueClassName={biz.condition >= 75 ? 'text-emerald-400' : biz.condition >= 35 ? 'text-amber-400' : 'text-red-400'}
                      />
                      <InfoRow
                        label="Operação"
                        value={biz.illicitFront ? 'Lavando dinheiro' : 'Somente fachada legal'}
                        valueClassName={biz.illicitFront ? 'text-red-300' : 'text-[#F4F1EA]'}
                      />
                      {biz.nomineeName && <InfoRow label="Titularidade via Laranja" value={biz.nomineeName} valueClassName="text-amber-300" />}
                    </InfoBlock>
                  </div>

                  {/* Financeiro */}
                  <div className="space-y-2">
                    <SectionTitle icon={<DollarSign className="w-4 h-4 shrink-0" />}>Financeiro por Rodada</SectionTitle>
                    <InfoBlock testId="negocios-finance-rows">
                      <InfoRow
                        label="Receita"
                        value={`+${formatCurrency(Math.round(metrics.revenue / 12))}`}
                        valueClassName="text-emerald-400"
                      />
                      <InfoRow
                        label="Despesas"
                        value={`-${formatCurrency(Math.round(metrics.expense / 12))}`}
                        valueClassName="text-red-400"
                      />
                      <InfoRow
                        label="Lucro líquido"
                        value={`${net > 0 ? '+' : ''}${formatCurrency(net)}`}
                        valueClassName={net >= 0 ? 'text-emerald-400' : 'text-red-400'}
                      />
                      <InfoRow label="Valor do negócio" value={formatCurrency(biz.value)} valueClassName="text-emerald-400" />
                    </InfoBlock>
                  </div>

                  {/* Equipe e operação */}
                  <div className="space-y-2.5">
                    <SectionTitle icon={<Users className="w-4 h-4 shrink-0" />}>Equipe e Operação</SectionTitle>
                    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 rounded-lg border border-white/8 bg-[#17171D] px-3 py-2.5">
                      <span className="text-xs text-[#9C978E]">Funcionários</span>
                      <span className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          disabled={imprisoned || biz.staffCount <= 1}
                          onClick={() => onBusinessAction({ type: 'fire_staff', bizId: biz.id })}
                          className="inline-flex items-center justify-center w-7 h-7 rounded-md border border-white/12 bg-[#1D1D24] hover:bg-[#282832] disabled:opacity-40 cursor-pointer"
                          aria-label={`Reduzir equipe de ${biz.name}`}
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <strong className="font-mono-num text-xs text-[#F4F1EA] whitespace-nowrap">
                          {biz.staffCount} de {biz.maxStaff}
                        </strong>
                        <button
                          type="button"
                          disabled={imprisoned || biz.staffCount >= biz.maxStaff}
                          onClick={() => onBusinessAction({ type: 'hire_staff', bizId: biz.id })}
                          className="inline-flex items-center justify-center w-7 h-7 rounded-md border border-white/12 bg-[#1D1D24] hover:bg-[#282832] disabled:opacity-40 cursor-pointer"
                          aria-label={`Contratar funcionário em ${biz.name}`}
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </span>
                    </div>
                    <p className="text-[11px] text-[#8E8A82] leading-relaxed">{biz.illicitOperationName}</p>
                    <button
                      type="button"
                      disabled={imprisoned}
                      onClick={() => onBusinessAction({ type: 'toggle_illicit', bizId: biz.id })}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors disabled:opacity-45 ${
                        biz.illicitFront
                          ? 'border-[#991B1B] bg-[#261114] text-red-200 hover:bg-[#32161B]'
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
                          ? 'Parar de Lavar Dinheiro'
                          : acc
                          ? 'Lavar Dinheiro'
                          : 'Lavar Dinheiro (Requer Contador)'}
                      </span>
                    </button>
                    {biz.illicitFront && (
                      <p className="text-[11px] text-[#A6A199] leading-relaxed">
                        Lavando dinheiro, a receita do negócio aumenta em 55%.
                      </p>
                    )}
                  </div>

                  {/* Contabilidade e fisco */}
                  <div className="space-y-2.5 rounded-lg border border-white/10 bg-[#16161C] p-3">
                    <SectionTitle icon={<Calculator className="w-4 h-4 shrink-0" />}>Contabilidade e Fisco de New Nort</SectionTitle>

                    {biz.illicitFront && (
                      <div data-testid="receita-risk-badge">
                        <InfoBlock>
                          <InfoRow
                            label="Risco no fisco por rodada"
                            value={`${receitaRiskPct}%`}
                            valueClassName={receitaRiskPct >= 25 ? 'text-red-400' : receitaRiskPct >= 10 ? 'text-amber-400' : 'text-emerald-400'}
                          />
                        </InfoBlock>
                      </div>
                    )}

                    {!acc ? (
                      <div className="space-y-2.5">
                        <p className="text-[11px] text-[#A6A199] leading-relaxed">
                          Para <strong>Lavar Dinheiro</strong> e justificar a renda maior, contrate um contador. Um contador mal remunerado ou desleal eleva drasticamente a chance de denúncia ao fisco de New Nort e fechamento definitivo do negócio.
                        </p>
                        <div className="space-y-2">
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
                                className="w-full text-left rounded-lg border border-white/10 bg-[#1B1B23] hover:border-[#D4AF37]/60 disabled:opacity-45 cursor-pointer transition-colors overflow-hidden"
                              >
                                <span className="flex items-center gap-1.5 px-3 pt-2.5 text-xs font-bold text-[#F4F1EA]">
                                  <UserPlus className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                                  <span>Contratar {def.label}</span>
                                </span>
                                <span className="block px-3 pt-1 text-[11px] text-[#A6A199] leading-relaxed">{def.description}</span>
                                <span className="block divide-y divide-white/8 mt-2 border-t border-white/8">
                                  <span className="flex items-center justify-between gap-3 px-3 py-2">
                                    <span className="text-[11px] text-[#9C978E]">Taxa de contratação</span>
                                    <span className="font-mono-num text-[11px] font-bold text-emerald-400 whitespace-nowrap">{formatCurrency(def.hiringFee)}</span>
                                  </span>
                                  <span className="flex items-center justify-between gap-3 px-3 py-2">
                                    <span className="text-[11px] text-[#9C978E]">Salário por rodada</span>
                                    <span className="font-mono-num text-[11px] font-bold text-emerald-400 whitespace-nowrap">{formatCurrency(def.monthlySalary)}</span>
                                  </span>
                                  <span className="flex items-center justify-between gap-3 px-3 py-2">
                                    <span className="text-[11px] text-[#9C978E]">Competência</span>
                                    <span className="font-mono-num text-[11px] font-bold text-[#F4F1EA] whitespace-nowrap">{def.competence}%</span>
                                  </span>
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <AvatarPortrait
                            avatar={acc.avatar}
                            age={38}
                            size={40}
                            className="shrink-0 ring-1 ring-[#D4AF37]/40"
                          />
                          <div className="min-w-0 space-y-0.5">
                            <div className="text-xs font-bold text-[#F4F1EA] break-words">{acc.name}</div>
                            <div className="text-[11px] text-[#D4AF37]">{ACCOUNTANT_TIERS[acc.tier].label}</div>
                          </div>
                        </div>

                        <InfoBlock>
                          <InfoRow
                            label="Custo total por rodada"
                            value={formatCurrency(getAccountantMonthlyTotalCost(acc))}
                            valueClassName="text-emerald-400"
                          />
                          <InfoRow label="Competência" value={`${acc.competence}%`} />
                          <InfoRow
                            label="Confiança"
                            value={`${acc.loyalty} de 100`}
                            valueClassName={acc.loyalty >= 70 ? 'text-emerald-400' : acc.loyalty >= 45 ? 'text-amber-400' : 'text-red-400'}
                          />
                        </InfoBlock>

                        <div className="h-2 rounded-full bg-white/10 overflow-hidden" aria-hidden="true">
                          <div
                            className={`h-full rounded-full transition-all ${
                              acc.loyalty >= 70 ? 'bg-emerald-500' : acc.loyalty >= 45 ? 'bg-amber-500' : 'bg-red-500'
                            }`}
                            style={{ width: `${acc.loyalty}%` }}
                          />
                        </div>

                        <div className="space-y-1.5">
                          <div className="text-[11px] font-semibold text-[#9C978E]">Pacote de Benefícios</div>
                          <div className="grid grid-cols-2 gap-1.5">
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
                                  className={`px-2.5 py-2 rounded-lg text-left border text-[11px] leading-tight transition-colors ${
                                    active
                                      ? 'border-[#D4AF37] bg-[#241F12] text-[#D4AF37] font-semibold cursor-default'
                                      : 'border-white/10 bg-[#1B1B23] text-[#C5C0B8] hover:border-white/30 cursor-pointer disabled:opacity-45'
                                  }`}
                                >
                                  <span className="flex items-center gap-1">
                                    <Award className="w-3 h-3 shrink-0" />
                                    <span>{ben.label}</span>
                                  </span>
                                  <span className="block font-mono-num text-[#9C978E] mt-1">
                                    Custo adicional de{' '}
                                    <span className="text-emerald-400 font-bold">{formatCurrency(ben.extraMonthlyCost)}</span>{' '}
                                    por rodada
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            disabled={imprisoned}
                            onClick={() =>
                              onBusinessAction({ type: 'raise_accountant_salary', bizId: biz.id })
                            }
                            className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-lg border border-[#D4AF37]/40 bg-[#1F1B12] hover:bg-[#2A2417] disabled:opacity-45 text-[11px] font-semibold text-[#D4AF37] whitespace-nowrap cursor-pointer"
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
                            className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-lg border border-emerald-700/50 bg-emerald-950/30 hover:bg-emerald-900/40 disabled:opacity-45 text-[11px] font-semibold text-emerald-200 whitespace-nowrap cursor-pointer"
                          >
                            <Gift className="w-3.5 h-3.5 shrink-0" />
                            <span>
                              Bônus de <span className="font-mono-num text-emerald-400">{formatCurrency(Math.round(acc.monthlySalary * 1.5))}</span>
                            </span>
                          </button>
                          <button
                            type="button"
                            disabled={imprisoned}
                            onClick={() =>
                              onBusinessAction({ type: 'fire_accountant', bizId: biz.id })
                            }
                            className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-lg border border-red-900/50 bg-red-950/30 hover:bg-red-900/45 disabled:opacity-45 text-[11px] font-semibold text-red-200 whitespace-nowrap cursor-pointer"
                          >
                            <UserMinus className="w-3.5 h-3.5 shrink-0" />
                            <span>Demitir Contador</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Ações do negócio, no tamanho padrão */}
                  <div className="flex flex-wrap gap-1.5 border-t border-white/8 pt-3.5">
                    <button
                      type="button"
                      disabled={imprisoned || biz.level >= 5}
                      onClick={() => onBusinessAction({ type: 'upgrade', bizId: biz.id })}
                      className="inline-flex items-center justify-center gap-1 px-3.5 py-2 rounded-lg bg-[#1D1A12] border border-[#D4AF37]/40 hover:bg-[#2A2416] disabled:opacity-40 text-xs font-semibold text-[#D4AF37] whitespace-nowrap cursor-pointer"
                    >
                      <TrendingUp className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {biz.level >= 5 ? (
                          'Nível Máximo'
                        ) : (
                          <>
                            Melhorar por <span className="font-mono-num text-emerald-400">{formatCurrency(upgradeCost)}</span>
                          </>
                        )}
                      </span>
                    </button>

                    <button
                      type="button"
                      disabled={imprisoned || biz.condition >= 100}
                      onClick={() => onBusinessAction({ type: 'repair', bizId: biz.id })}
                      className="inline-flex items-center justify-center gap-1 px-3.5 py-2 rounded-lg bg-[#18181F] border border-white/12 hover:border-white/30 disabled:opacity-40 text-xs font-semibold text-[#E4E0D8] whitespace-nowrap cursor-pointer"
                    >
                      <Wrench className="w-3.5 h-3.5 shrink-0" />
                      <span>{biz.condition >= 100 ? 'Conservado (100%)' : 'Reformar'}</span>
                    </button>

                    <button
                      type="button"
                      disabled={imprisoned}
                      onClick={() => onBusinessAction({ type: 'sell', bizId: biz.id })}
                      className="inline-flex items-center justify-center gap-1 px-3.5 py-2 rounded-lg border border-red-800/70 bg-red-950/40 hover:bg-red-900/60 disabled:opacity-45 text-xs font-semibold text-red-100 whitespace-nowrap cursor-pointer"
                    >
                      <DollarSign className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        Vender por <span className="font-mono-num text-emerald-400">{formatCurrency(biz.value)}</span>
                      </span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {/* Opções de novos negócios: somente descrição escrita, sem imagem */}
      {showNewBusinessModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="new-business-modal-title"
          data-testid="new-business-modal"
          className="fixed inset-0 z-50 bg-black/82 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
        >
          <div className="w-full max-w-3xl max-h-[88vh] rounded-xl border border-[#D4AF37]/35 bg-[#101014] shadow-2xl overflow-hidden flex flex-col">
            <div className="px-4 py-3 border-b border-white/10 bg-[#15151B] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <Store className="w-5 h-5 text-[#D4AF37] shrink-0" />
                <div className="min-w-0 space-y-0.5">
                  <h3
                    id="new-business-modal-title"
                    className="font-display text-base sm:text-lg font-bold text-[#F4F1EA] whitespace-nowrap"
                  >
                    Abrir Novo Negócio
                  </h3>
                  <p className="text-[11px] text-[#9C978E] leading-relaxed">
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
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {BUSINESS_TEMPLATES.map((tpl) => {
                  const custom = customNames[tpl.category] || '';
                  const alreadyOwned = state.businesses.some((b) => b.category === tpl.category);
                  const displayPrice = fugitive
                    ? Math.round(tpl.purchasePrice * (1 + NOMINEE_FEE_RATE))
                    : tpl.purchasePrice;
                  const estimatedNet = Math.round((tpl.baseRevenue - tpl.baseExpense) / 12);

                  return (
                    <div
                      key={tpl.category}
                      data-testid={`negocios-template-${tpl.category}`}
                      className={`rounded-xl border overflow-hidden flex flex-col ${
                        alreadyOwned
                          ? 'border-[#D4AF37]/30 bg-[#151412] opacity-80'
                          : 'border-white/10 bg-[#14141A]'
                      }`}
                    >
                      <div className="p-3.5 space-y-2.5">
                        <h4 className="font-display text-[clamp(0.9rem,4.4vw,1.05rem)] font-bold text-[#F4F1EA] leading-tight whitespace-nowrap">
                          {tpl.category}
                        </h4>
                        <p className="text-xs text-[#A6A199] leading-relaxed">{tpl.description}</p>
                        <InfoBlock>
                          <InfoRow
                            label={fugitive ? 'Preço com Laranja' : 'Preço'}
                            value={formatCurrency(displayPrice)}
                            valueClassName="text-emerald-400"
                          />
                          <InfoRow
                            label="Receita por rodada"
                            value={`+${formatCurrency(Math.round(tpl.baseRevenue / 12))}`}
                            valueClassName="text-emerald-400"
                          />
                          <InfoRow
                            label="Despesas por rodada"
                            value={`-${formatCurrency(Math.round(tpl.baseExpense / 12))}`}
                            valueClassName="text-red-400"
                          />
                          <InfoRow
                            label="Lucro estimado por rodada"
                            value={`${estimatedNet > 0 ? '+' : ''}${formatCurrency(estimatedNet)}`}
                            valueClassName={estimatedNet >= 0 ? 'text-emerald-400' : 'text-red-400'}
                          />
                          <InfoRow label="Funcionários no máximo" value={tpl.maxStaff} />
                        </InfoBlock>
                      </div>

                      <div className="px-3.5 pb-3.5 pt-3 border-t border-white/8 space-y-2.5 mt-auto">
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
                          className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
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

      {/* Escolher pessoa Laranja (para foragidos) */}
      {laranjaModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="laranja-biz-dialog-title"
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md rounded-xl border border-[#D4AF37]/40 bg-[#141418] p-4 shadow-2xl space-y-3.5">
            <div className="space-y-1.5">
              <h3
                id="laranja-biz-dialog-title"
                className="font-display text-base sm:text-lg font-bold text-[#F4F1EA] whitespace-nowrap"
              >
                Escolher Pessoa Laranja
              </h3>
              <p className="text-xs text-[#C5C0B8] leading-relaxed">
                Como foragido, selecione quem assumirá a titularidade do negócio.
              </p>
            </div>

            <InfoBlock>
              <InfoRow label="Negócio" value={laranjaModal.category} />
              <InfoRow label="Taxa de Laranja" value={`+${Math.round(NOMINEE_FEE_RATE * 100)}%`} valueClassName="text-amber-300" />
              <InfoRow
                label="Total a pagar"
                value={formatCurrency(Math.round(laranjaModal.basePrice * (1 + NOMINEE_FEE_RATE)))}
                valueClassName="text-emerald-400"
              />
            </InfoBlock>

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
                    <span className="min-w-0 space-y-0.5">
                      <span className="block text-xs font-bold text-[#F4F1EA]">{opt.name}</span>
                      <span className="block text-[11px] text-[#A6A199]">{opt.tag}</span>
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap justify-end gap-2 pt-3 border-t border-white/10">
              <button
                type="button"
                onClick={() => setLaranjaModal(null)}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg border border-white/15 bg-[#1B1B22] hover:bg-[#24242D] text-xs font-semibold text-[#F4F1EA] whitespace-nowrap cursor-pointer"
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
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#991B1B] hover:bg-[#B91C1C] disabled:opacity-45 text-xs font-semibold text-[#F4F1EA] whitespace-nowrap cursor-pointer"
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
