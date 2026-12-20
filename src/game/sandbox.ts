import { FEMALE_NAMES, LAST_NAMES, MALE_NAMES } from './constants';
import {
  FamilyDiplomacyTreaty,
  GameState,
  HabitId,
  HabitLevel,
  MoleInvestigationState,
  MoleSuspect,
  PrisonContrabandId,
  PrisonFactionId,
  SandboxState,
  SecurityTierId,
  StartingOriginId,
  StreetGangState,
  StreetLoan,
  TimelineCategory,
} from './types';

function clamp(val: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, Math.round(val)));
}

function fmtMoney(amount: number): string {
  const abs = Math.abs(Math.round(amount));
  const formatted = abs.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return amount < 0 ? `-$${formatted}` : `$${formatted}`;
}

function pushTimeline(
  state: GameState,
  category: TimelineCategory,
  title: string,
  description: string,
  impact?: string
): void {
  const year = (state.character.birthYear || 1952) + (state.character.age || 0);
  state.timeline.unshift({
    id: `sb_${Date.now()}_${Math.floor(Math.random() * 100000)}`,
    age: state.character.age,
    day: state.character.currentDay || 1,
    month: state.character.currentMonth || 1,
    year,
    category,
    title,
    description,
    impact,
  });
  if (state.timeline.length > 260) {
    state.timeline = state.timeline.slice(0, 260);
  }
}

function spendAnyFunds(state: GameState, amount: number): boolean {
  const cost = Math.max(0, Math.round(amount));
  if (cost === 0) return true;
  if (state.finances.cash >= cost) {
    state.finances.cash -= cost;
    return true;
  }
  const availableTotal = state.finances.cash + Math.max(0, state.finances.bankBalance);
  if (availableTotal < cost) return false;
  const fromBank = cost - Math.max(0, state.finances.cash);
  state.finances.cash = Math.max(0, state.finances.cash - (cost - fromBank));
  state.finances.bankBalance -= fromBank;
  return true;
}

export interface StartingOriginDef {
  id: Exclude<StartingOriginId, 'classic'>;
  title: string;
  subtitle: string;
  description: string;
  startingCash: number;
  startingBank: number;
  startingSuspicion: number;
  startingRep: number;
  startingRespect: number;
  highlights: string[];
}

export const STARTING_ORIGINS: StartingOriginDef[] = [
  {
    id: 'civil',
    title: 'Civil (Do Zero)',
    subtitle: 'Ficha limpa e liberdade total',
    description:
      'Comece como um cidadão comum sem ficha criminal. Siga um caminho honesto, abra negócios legítimos, funde sua própria gangue de bairro ou conquiste respeito até entrar em uma Família.',
    startingCash: 4500,
    startingBank: 2000,
    startingSuspicion: 0,
    startingRep: 18,
    startingRespect: 8,
    highlights: [
      'Ficha limpa e zero suspeita policial',
      'Pode fundar sua própria gangue de rua',
      'Liberdade total entre lei e crime',
    ],
  },
  {
    id: 'associado',
    title: 'Associado de Rua',
    subtitle: 'Pé na rua dentro de uma Família',
    description:
      'Você já presta serviços para uma Família local. Começa com acesso imediato a missões, contatos criminosos e dinheiro em mãos, mas já carrega vigilância da polícia.',
    startingCash: 9500,
    startingBank: 3500,
    startingSuspicion: 14,
    startingRep: 38,
    startingRespect: 22,
    highlights: [
      'Inicia como Associado em Família escolhida',
      'Missões e operações liberadas desde a Rodada 1',
      'Suspeita policial inicial de 14/100',
    ],
  },
  {
    id: 'herdeiro',
    title: 'Herdeiro de Família Mafiosa',
    subtitle: 'Sangue nobre, capital alto e inimigos',
    description:
      'Você assume a vida adulta sob o sobrenome de uma Família respeitada. Começa como Soldado com dinheiro, patrimônio inicial e influência policial, mas atrai rivalidades e cobiça interna desde cedo.',
    startingCash: 38000,
    startingBank: 25000,
    startingSuspicion: 22,
    startingRep: 56,
    startingRespect: 44,
    highlights: [
      'Capital alto e patente de Soldado',
      'Respeito familiar e contato com Delegado',
      'Rivalidades ativas e risco de infiltrado',
    ],
  },
];

export const STREET_LENDERS: Array<{
  id: string;
  name: string;
  label: string;
  monthlyRate: number;
  maxAmount: number;
  description: string;
}> = [
  {
    id: 'toni_dedos',
    name: 'Toni "Dedos Curtos"',
    label: 'Agiota do Beco',
    monthlyRate: 0.16,
    maxAmount: 25000,
    description: 'Libera rápido e sem perguntas. Se atrasar, manda cobradores direto à sua porta.',
  },
  {
    id: 'porto_mesa',
    name: 'Salão do Porto',
    label: 'Banca de Apostas',
    monthlyRate: 0.21,
    maxAmount: 75000,
    description: 'Quantias maiores para quem precisa salvar negócios ou bancar guerras. Juros implacáveis.',
  },
  {
    id: 'cofre_rua',
    name: 'Cofre dos Veteranos',
    label: 'Empréstimo de Honra',
    monthlyRate: 0.25,
    maxAmount: 150000,
    description: 'Crédito pesado cobrado à força. Ignorar a dívida pode custar sua vida.',
  },
];

export const SECURITY_TIERS: Array<{
  id: SecurityTierId;
  name: string;
  monthlyCost: number;
  protectionPct: number;
  summary: string;
}> = [
  {
    id: 'nenhuma',
    name: 'Sem Segurança',
    monthlyCost: 0,
    protectionPct: 0,
    summary: 'Você anda desprotegido pelas ruas e não tem defesa contra emboscadas ou cobradores.',
  },
  {
    id: 'alarme',
    name: 'Alarme e Trancas Reforçadas',
    monthlyCost: 1200,
    protectionPct: 22,
    summary: 'Câmeras analógicas e vigia noturno na porta. Reduz perdas em invasões e cobranças.',
  },
  {
    id: 'vigia_armado',
    name: 'Guarda-Costas Armado',
    monthlyCost: 4500,
    protectionPct: 45,
    summary: 'Um homem de confiança acompanha seus deslocamentos e intimida rivais de rua.',
  },
  {
    id: 'escolta_blindada',
    name: 'Escolta e Carro Blindado',
    monthlyCost: 12000,
    protectionPct: 68,
    summary: 'Dupla armada com veículo reforçado. Corta drasticamente risco de atentado fatal.',
  },
  {
    id: 'equipe_tatica',
    name: 'Equipe Tática Particular',
    monthlyCost: 28000,
    protectionPct: 84,
    summary: 'Proteção digna de grande chefe. Neutraliza quase todas as emboscadas e retaliações.',
  },
];

export const PRISON_FACTIONS: Array<{
  id: PrisonFactionId;
  name: string;
  summary: string;
  respectBonus: number;
  parolePenalty: number;
}> = [
  {
    id: 'nenhuma',
    name: 'Sem Facção',
    summary: 'Cumpre a pena sozinho. Mantém boa conduta intacta, mas fica mais exposto.',
    respectBonus: 0,
    parolePenalty: 0,
  },
  {
    id: 'irmaos_patio',
    name: 'Irmãos do Pátio',
    summary: 'Mais respeito interno e descontos no mercado paralelo, porém vigiado pelos guardas.',
    respectBonus: 6,
    parolePenalty: 4,
  },
  {
    id: 'velha_guarda',
    name: 'Velha Guarda',
    summary: 'Veteranos discretos que protegem seu nome e ajudam em contatos externos.',
    respectBonus: 4,
    parolePenalty: 2,
  },
  {
    id: 'independentes',
    name: 'União dos Neutros',
    summary: 'Acordo mútuo de respeito sem comprar brigas desnecessárias com a diretoria.',
    respectBonus: 2,
    parolePenalty: 0,
  },
];

export const PRISON_CONTRABAND_ITEMS: Array<{
  id: PrisonContrabandId;
  name: string;
  cost: number;
  respectGain: number;
  happinessGain: number;
  discoveryChance: number;
  summary: string;
}> = [
  {
    id: 'cigarros',
    name: 'Maços de Cigarro (Moeda da Cela)',
    cost: 600,
    respectGain: 6,
    happinessGain: 6,
    discoveryChance: 0.08,
    summary: 'Serve para negociar favores simples dentro do pavilhão.',
  },
  {
    id: 'celular',
    name: 'Telefone Descartável',
    cost: 3500,
    respectGain: 10,
    happinessGain: 12,
    discoveryChance: 0.2,
    summary: 'Facilita coordenar recados para fora e mantém seu moral elevado.',
  },
  {
    id: 'suborno_guarda',
    name: 'Agrado para o Agente de Plantão',
    cost: 5500,
    respectGain: 12,
    happinessGain: 10,
    discoveryChance: 0.14,
    summary: 'Diminui chance de revista rigorosa e melhora condições na cela.',
  },
  {
    id: 'estilete',
    name: 'Lâmina Artesanal',
    cost: 2200,
    respectGain: 18,
    happinessGain: 4,
    discoveryChance: 0.28,
    summary: 'Impõe medo imediato nos rivais do pátio, mas pesa muito se for flagrado.',
  },
];

export const HABIT_CATALOG: Array<{
  id: HabitId;
  name: string;
  cost: number;
  happinessGain: number;
  addictionGain: number;
  healthRisk: number;
  monthlyDrainAtHigh: number;
  rehabCost: number;
  summary: string;
}> = [
  {
    id: 'alcool',
    name: 'Noitada de Álcool',
    cost: 450,
    happinessGain: 14,
    addictionGain: 16,
    healthRisk: 3,
    monthlyDrainAtHigh: 900,
    rehabCost: 4800,
    summary: 'Alivia a cabeça rápido após um mês pesado, mas cobra caro da saúde se virar rotina.',
  },
  {
    id: 'jogatina',
    name: 'Jogatina Clandestina',
    cost: 1200,
    happinessGain: 18,
    addictionGain: 20,
    healthRisk: 1,
    monthlyDrainAtHigh: 2600,
    rehabCost: 6500,
    summary: 'Adrenalina pura nas mesas de carta. O vício gera perdas escondidas todo mês.',
  },
  {
    id: 'festas',
    name: 'Festas de Luxo',
    cost: 2400,
    happinessGain: 23,
    addictionGain: 14,
    healthRisk: 2,
    monthlyDrainAtHigh: 2100,
    rehabCost: 5600,
    summary: 'Eleva moral e status instantaneamente, mas pode se tornar um gasto compulsivo.',
  },
];

export function createDefaultHabits(): Record<HabitId, HabitLevel> {
  return {
    alcool: { id: 'alcool', level: 0, timesUsed: 0, lastUsedRound: 0 },
    jogatina: { id: 'jogatina', level: 0, timesUsed: 0, lastUsedRound: 0 },
    festas: { id: 'festas', level: 0, timesUsed: 0, lastUsedRound: 0 },
  };
}

export function createEmptyMoleState(): MoleInvestigationState {
  return {
    active: false,
    exposureRisk: 0,
    cluesFound: 0,
    suspects: [],
    resolvedCount: 0,
    lastSpawnRound: 0,
  };
}

export function createDefaultSandboxState(startingOrigin: StartingOriginId = 'classic'): SandboxState {
  return {
    startingOrigin,
    roundNumber: 1,
    streetLoans: [],
    securityTier: 'nenhuma',
    mole: createEmptyMoleState(),
    prisonExtra: {
      faction: 'nenhuma',
      contrabandOwned: [],
      lastVisitRound: 0,
      lastOrderRound: 0,
      lastContrabandRound: 0,
    },
    habits: createDefaultHabits(),
    streetGang: null,
    diplomacy: {},
    lastHabitLogRound: 0,
  };
}

export function ensureSandboxState(state: GameState): SandboxState {
  if (!state.sandbox) {
    state.sandbox = createDefaultSandboxState(state.startingOrigin || 'classic');
  }
  if (!Array.isArray(state.sandbox.streetLoans)) state.sandbox.streetLoans = [];
  if (!state.sandbox.securityTier) state.sandbox.securityTier = 'nenhuma';
  if (!state.sandbox.mole) state.sandbox.mole = createEmptyMoleState();
  if (!state.sandbox.prisonExtra) {
    state.sandbox.prisonExtra = {
      faction: 'nenhuma',
      contrabandOwned: [],
      lastVisitRound: 0,
      lastOrderRound: 0,
      lastContrabandRound: 0,
    };
  }
  if (!state.sandbox.habits) state.sandbox.habits = createDefaultHabits();
  if (!state.sandbox.diplomacy) state.sandbox.diplomacy = {};
  if (!state.sandbox.roundNumber || state.sandbox.roundNumber < 1) {
    state.sandbox.roundNumber = state.roundNumber || Math.max(1, (state.fortnightsElapsed || 0) + 1);
  }
  state.roundNumber = state.sandbox.roundNumber;
  state.startingOrigin = state.startingOrigin || state.sandbox.startingOrigin;
  return state.sandbox;
}

export function getSecurityTierDef(tierId: SecurityTierId) {
  return SECURITY_TIERS.find((t) => t.id === tierId) ?? SECURITY_TIERS[0];
}

export function getSecurityProtectionRatio(state: GameState): number {
  const sb = state.sandbox;
  if (!sb) return 0;
  return getSecurityTierDef(sb.securityTier).protectionPct / 100;
}

export function getTotalStreetDebt(state: GameState): number {
  if (!state.sandbox?.streetLoans) return 0;
  return state.sandbox.streetLoans.reduce((sum, l) => sum + Math.round(l.principal), 0);
}

export function getHighestHabitLevel(state: GameState): number {
  if (!state.sandbox?.habits) return 0;
  return Math.max(
    state.sandbox.habits.alcool.level,
    state.sandbox.habits.jogatina.level,
    state.sandbox.habits.festas.level
  );
}

export function getStreetGangTierLabel(tier: 1 | 2 | 3): string {
  if (tier === 3) return 'Sindicato Independente';
  if (tier === 2) return 'Quadrilha do Bairro';
  return 'Bando de Esquina';
}

export function getStreetGangMonthlyIncome(gang: StreetGangState): number {
  const memberBonus = gang.members.length * 420;
  const tierBase = gang.tier === 3 ? 4200 : gang.tier === 2 ? 1900 : 650;
  return Math.round(tierBase + memberBonus + gang.clout * 38);
}

export function spawnMoleInvestigation(
  state: GameState,
  rng: () => number = Math.random
): MoleInvestigationState {
  const sb = ensureSandboxState(state);
  const roles = ['Tesoureiro', 'Cobrador', 'Motorista de Confiança', 'Segurança da Sede', 'Contador de Rua'];
  const alibis = [
    'Estava no porto conferindo caixas sem testemunhas.',
    'Foi visto perto de uma viatura no bairro vizinho.',
    'Trocou de telefone duas vezes no último mês.',
    'Faltou na reunião alegando problema de família.',
    'Reclamou em bar sobre o valor do tributo cobrado.',
  ];
  const shuffle = <T,>(arr: T[]): T[] => {
    const copy = [...arr];
    for (let j = copy.length - 1; j > 0; j -= 1) {
      const k = Math.floor(rng() * (j + 1));
      [copy[j], copy[k]] = [copy[k], copy[j]];
    }
    return copy;
  };
  const uniqueRoles = shuffle(roles);
  const uniqueAlibis = shuffle(alibis);
  const usedNames = new Set<string>();
  const moleIdx = Math.floor(rng() * 3);
  const suspects: MoleSuspect[] = [0, 1, 2].map((i) => {
    const isFemale = rng() < 0.25;
    let name = '';
    for (let tries = 0; tries < 8; tries += 1) {
      const first = isFemale
        ? FEMALE_NAMES[Math.floor(rng() * FEMALE_NAMES.length)]
        : MALE_NAMES[Math.floor(rng() * MALE_NAMES.length)];
      const last = LAST_NAMES[Math.floor(rng() * LAST_NAMES.length)];
      const candidate = `${first} ${last}`;
      if (!usedNames.has(candidate)) {
        name = candidate;
        break;
      }
    }
    if (!name) {
      const pool = isFemale ? FEMALE_NAMES : MALE_NAMES;
      name = `${pool[i % pool.length]} ${LAST_NAMES[i % LAST_NAMES.length]}`;
    }
    usedNames.add(name);
    const isActual = i === moleIdx;
    return {
      id: `suspect_${sb.roundNumber}_${i}_${Math.floor(rng() * 9999)}`,
      name,
      roleLabel: uniqueRoles[i % uniqueRoles.length],
      alibi: uniqueAlibis[i % uniqueAlibis.length],
      suspicionScore: isActual ? Math.round(28 + rng() * 20) : Math.round(14 + rng() * 24),
      isActualMole: isActual,
      interrogated: false,
      gender: isFemale ? 'F' : 'M',
      age: Math.round(24 + rng() * 28),
    };
  });

  sb.mole = {
    active: true,
    exposureRisk: 18,
    cluesFound: 1,
    suspects,
    resolvedCount: sb.mole.resolvedCount || 0,
    lastSpawnRound: sb.roundNumber,
  };
  return sb.mole;
}

export function performStreetLoanAction(
  prevState: GameState,
  action:
    | { type: 'borrow_street'; lenderId: string; amount: number }
    | { type: 'repay_street'; loanId: string; amount?: number },
  rng: () => number = Math.random
): { nextState: GameState; success: boolean; message: string } {
  const state = JSON.parse(JSON.stringify(prevState)) as GameState;
  const sb = ensureSandboxState(state);

  if (state.character.age < 18) {
    return { nextState: prevState, success: false, message: 'Apenas adultos podem negociar com agiotas.' };
  }
  if (state.police.imprisoned) {
    return { nextState: prevState, success: false, message: 'Não é possível fechar empréstimo de rua preso.' };
  }

  if (action.type === 'borrow_street') {
    if (sb.streetLoans.length >= 3) {
      return { nextState: prevState, success: false, message: 'Limite atingido: máximo de 3 dívidas de rua ativas.' };
    }
    const lender = STREET_LENDERS.find((l) => l.id === action.lenderId);
    if (!lender) {
      return { nextState: prevState, success: false, message: 'Credor não encontrado.' };
    }
    const amount = Math.round(Number(action.amount) || 0);
    if (amount < 1000 || amount > lender.maxAmount) {
      return {
        nextState: prevState,
        success: false,
        message: `${lender.name} empresta entre ${fmtMoney(1000)} e ${fmtMoney(lender.maxAmount)}.`,
      };
    }

    const loan: StreetLoan = {
      id: `sl_${Date.now()}_${Math.floor(rng() * 9999)}`,
      creditorName: lender.name,
      creditorLabel: lender.label,
      principal: amount,
      monthlyInterestRate: lender.monthlyRate,
      monthsOverdue: 0,
      createdRound: sb.roundNumber,
      lastPaidRound: sb.roundNumber,
      retaliationLevel: 0,
    };
    sb.streetLoans.push(loan);
    state.finances.cash += amount;
    state.character.attributes.felicidade = clamp(state.character.attributes.felicidade - 3);
    pushTimeline(
      state,
      'financas',
      'Dívida com Agiota',
      `Você pegou ${fmtMoney(amount)} com ${lender.name} (${Math.round(lender.monthlyRate * 100)}% ao mês). Atrasos trazem cobrança violenta.`,
      `+${fmtMoney(amount)}`
    );
    return {
      nextState: state,
      success: true,
      message: `${lender.name} entregou ${fmtMoney(amount)} em dinheiro vivo. Juros de ${Math.round(lender.monthlyRate * 100)}% ao mês.`,
    };
  }

  const loanIdx = sb.streetLoans.findIndex((l) => l.id === action.loanId);
  if (loanIdx < 0) {
    return { nextState: prevState, success: false, message: 'Dívida de rua não encontrada.' };
  }
  const loan = sb.streetLoans[loanIdx];
  const payAmount = action.amount
    ? Math.min(loan.principal, Math.max(100, Math.round(action.amount)))
    : Math.round(loan.principal);

  if (!spendAnyFunds(state, payAmount)) {
    return {
      nextState: prevState,
      success: false,
      message: `Saldo insuficiente para pagar ${fmtMoney(payAmount)}.`,
    };
  }

  loan.principal = Math.max(0, Math.round(loan.principal - payAmount));
  loan.lastPaidRound = sb.roundNumber;
  if (loan.principal <= 0) {
    sb.streetLoans.splice(loanIdx, 1);
    state.character.attributes.felicidade = clamp(state.character.attributes.felicidade + 5);
    pushTimeline(
      state,
      'financas',
      'Dívida de Rua Quitada',
      `Você acertou tudo com ${loan.creditorName} e tirou os cobradores do seu pé.`,
      `-${fmtMoney(payAmount)}`
    );
    return {
      nextState: state,
      success: true,
      message: `Dívida com ${loan.creditorName} quitada completamente!`,
    };
  }

  loan.monthsOverdue = 0;
  loan.retaliationLevel = Math.max(0, loan.retaliationLevel - 1) as 0 | 1 | 2 | 3;
  pushTimeline(
    state,
    'financas',
    'Amortização ao Agiota',
    `Você pagou ${fmtMoney(payAmount)} para ${loan.creditorName}. Saldo restante: ${fmtMoney(loan.principal)}.`,
    `-${fmtMoney(payAmount)}`
  );
  return {
    nextState: state,
    success: true,
    message: `Pago ${fmtMoney(payAmount)} a ${loan.creditorName}. Restam ${fmtMoney(loan.principal)}.`,
  };
}

export function performSecurityAction(
  prevState: GameState,
  tierId: SecurityTierId
): { nextState: GameState; success: boolean; message: string } {
  const state = JSON.parse(JSON.stringify(prevState)) as GameState;
  const sb = ensureSandboxState(state);
  const tier = getSecurityTierDef(tierId);

  if (state.police.imprisoned) {
    return { nextState: prevState, success: false, message: 'Você não pode alterar segurança particular estando preso.' };
  }
  if (sb.securityTier === tierId) {
    return { nextState: prevState, success: false, message: `Você já mantém o plano ${tier.name}.` };
  }
  if (tier.monthlyCost > 0) {
    if (!spendAnyFunds(state, tier.monthlyCost)) {
      return {
        nextState: prevState,
        success: false,
        message: `Você precisa de ${fmtMoney(tier.monthlyCost)} para contratar ${tier.name}.`,
      };
    }
  }

  sb.securityTier = tierId;
  pushTimeline(
    state,
    'vida',
    tierId === 'nenhuma' ? 'Segurança Dispensada' : 'Segurança Atualizada',
    tierId === 'nenhuma'
      ? 'Você dispensou sua segurança pessoal e voltou a circular desprotegido.'
      : `Contratado: ${tier.name} (${tier.protectionPct}% de proteção contra emboscadas e cobranças).`,
    tier.monthlyCost > 0 ? `-${fmtMoney(tier.monthlyCost)}/mês` : undefined
  );
  return {
    nextState: state,
    success: true,
    message:
      tierId === 'nenhuma'
        ? 'Segurança pessoal dispensada.'
        : `${tier.name} ativo (${tier.protectionPct}% de proteção).`,
  };
}

export function performMoleAction(
  prevState: GameState,
  action:
    | { type: 'investigate_mole' }
    | { type: 'interrogate_suspect'; suspectId: string }
    | { type: 'expel_suspect'; suspectId: string }
    | { type: 'eliminate_suspect'; suspectId: string },
  rng: () => number = Math.random
): { nextState: GameState; success: boolean; message: string } {
  const state = JSON.parse(JSON.stringify(prevState)) as GameState;
  const sb = ensureSandboxState(state);

  if (!state.membership) {
    return { nextState: prevState, success: false, message: 'A investigação interna exige fazer parte de uma Família.' };
  }
  if (state.police.imprisoned) {
    return { nextState: prevState, success: false, message: 'Você não consegue conduzir interrogatórios de dentro da cela.' };
  }

  if (!sb.mole.active && action.type === 'investigate_mole') {
    if (!spendAnyFunds(state, 3500)) {
      return { nextState: prevState, success: false, message: 'Você precisa de $3.500 para checar vazamentos.' };
    }
    spawnMoleInvestigation(state, rng);
    pushTimeline(
      state,
      'organizacao',
      'Investigação Interna Aberta',
      'Você pagou informantes discretos e levantou 3 suspeitos de vazamento dentro da Família.',
      '-$3.500'
    );
    return {
      nextState: state,
      success: true,
      message: 'Varredura iniciada! 3 suspeitos levantados para interrogatório.',
    };
  }

  if (!sb.mole.active) {
    return { nextState: prevState, success: false, message: 'Nenhum caso de infiltrado ativo no momento.' };
  }

  if (action.type === 'investigate_mole') {
    if (!spendAnyFunds(state, 4000)) {
      return { nextState: prevState, success: false, message: 'Você precisa de $4.000 para aprofundar as pistas.' };
    }
    sb.mole.cluesFound += 1;
    sb.mole.exposureRisk = clamp(sb.mole.exposureRisk - 8);
    sb.mole.suspects.forEach((s) => {
      if (s.isActualMole) {
        s.suspicionScore = clamp(s.suspicionScore + Math.round(18 + rng() * 12));
      } else {
        s.suspicionScore = clamp(s.suspicionScore - Math.round(4 + rng() * 8));
      }
    });
    return {
      nextState: state,
      success: true,
      message: 'Novas pistas reunidas! Os índices de suspeita ficaram mais claros.',
    };
  }

  const suspect = sb.mole.suspects.find((s) => s.id === action.suspectId);
  if (!suspect) {
    return { nextState: prevState, success: false, message: 'Suspeito não encontrado.' };
  }

  if (action.type === 'interrogate_suspect') {
    suspect.interrogated = true;
    if (suspect.isActualMole) {
      suspect.suspicionScore = clamp(suspect.suspicionScore + 28);
      sb.mole.exposureRisk = clamp(sb.mole.exposureRisk + 6);
      return {
        nextState: state,
        success: true,
        message: `${suspect.name} se contradisse várias vezes! Ele suou frio ao falar sobre o depósito.`,
      };
    }
    suspect.suspicionScore = clamp(suspect.suspicionScore - 22);
    state.character.attributes.reputacao = clamp(state.character.attributes.reputacao - 1);
    return {
      nextState: state,
      success: true,
      message: `${suspect.name} apresentou álibi firme e ficou ofendido com a desconfiança.`,
    };
  }

  const isActual = suspect.isActualMole;
  sb.mole.active = false;
  sb.mole.suspects = [];
  sb.mole.exposureRisk = 0;

  if (action.type === 'expel_suspect') {
    if (isActual) {
      sb.mole.resolvedCount += 1;
      state.character.attributes.reputacao = clamp(state.character.attributes.reputacao + 6);
      state.character.attributes.lealdade = clamp(state.character.attributes.lealdade + 5);
      state.police.suspicion = clamp(state.police.suspicion - 10);
      pushTimeline(
        state,
        'organizacao',
        'Infiltrado Expulso',
        `Você identificou ${suspect.name} como o informante e o expulsou antes que entregasse a cúpula.`
      );
      return {
        nextState: state,
        success: true,
        message: `Acertou! ${suspect.name} era o infiltrado e foi expulso da Família (+6 Reputação, -10 Suspeita).`,
      };
    }
    state.character.attributes.reputacao = clamp(state.character.attributes.reputacao - 7);
    state.character.attributes.felicidade = clamp(state.character.attributes.felicidade - 6);
    pushTimeline(
      state,
      'organizacao',
      'Expulsão Injusta',
      `Você expulsou ${suspect.name}, mas ele era inocente. O verdadeiro informante fugiu com parte dos segredos.`
    );
    state.police.suspicion = clamp(state.police.suspicion + 10);
    return {
      nextState: state,
      success: false,
      message: `Erro grave! ${suspect.name} era inocente. Você perdeu respeito (-7 Reputação, +10 Suspeita).`,
    };
  }

  // eliminate_suspect
  state.careerStats.crimesCommitted += 1;
  if (isActual) {
    sb.mole.resolvedCount += 1;
    state.character.attributes.reputacao = clamp(state.character.attributes.reputacao + 10);
    state.police.suspicion = clamp(state.police.suspicion - 8 + (rng() < 0.3 ? 12 : 0));
    pushTimeline(
      state,
      'crime',
      'X-9 Eliminado',
      `Você eliminou o informante ${suspect.name}. Os vazamentos para a polícia cessaram imediatamente.`
    );
    return {
      nextState: state,
      success: true,
      message: `Execução limpa: ${suspect.name} era o infiltrado! A cúpula reforçou seu respeito (+10 Reputação).`,
    };
  }

  state.character.attributes.reputacao = clamp(state.character.attributes.reputacao - 12);
  state.police.suspicion = clamp(state.police.suspicion + 18);
  pushTimeline(
    state,
    'crime',
    'Execução de Inocente',
    `Você mandou eliminar ${suspect.name}, mas depois descobriu que ele não era o informante.`
  );
  return {
    nextState: state,
    success: false,
    message: `Tragédia interna: ${suspect.name} era inocente! (-12 Reputação, +18 Suspeita).`,
  };
}

export function performHabitAction(
  prevState: GameState,
  action:
    | { type: 'indulge_habit'; habitId: HabitId }
    | { type: 'rehab_habit'; habitId: HabitId },
  rng: () => number = Math.random
): { nextState: GameState; success: boolean; message: string } {
  const state = JSON.parse(JSON.stringify(prevState)) as GameState;
  const sb = ensureSandboxState(state);
  const def = HABIT_CATALOG.find((h) => h.id === action.habitId);
  if (!def) {
    return { nextState: prevState, success: false, message: 'Hábito inválido.' };
  }
  if (state.police.imprisoned) {
    return { nextState: prevState, success: false, message: 'Indisponível enquanto cumpre pena.' };
  }
  const slot = sb.habits[action.habitId];

  if (action.type === 'indulge_habit') {
    if (!spendAnyFunds(state, def.cost)) {
      return {
        nextState: prevState,
        success: false,
        message: `Saldo insuficiente. Você precisa de ${fmtMoney(def.cost)}.`,
      };
    }
    let extraWin = 0;
    if (action.habitId === 'jogatina') {
      const win = rng() < 0.36;
      if (win) {
        extraWin = Math.round(def.cost * (1.2 + rng() * 1.4));
        state.finances.cash += extraWin;
      }
    }
    state.character.attributes.felicidade = clamp(
      state.character.attributes.felicidade + def.happinessGain
    );
    state.character.attributes.saude = clamp(state.character.attributes.saude - def.healthRisk);
    slot.level = clamp(slot.level + def.addictionGain);
    slot.timesUsed += 1;
    slot.lastUsedRound = sb.roundNumber;
    pushTimeline(
      state,
      'vida',
      def.name,
      extraWin > 0
        ? `Você aproveitou ${def.name.toLowerCase()} e ainda embolsou ${fmtMoney(extraWin)} nas cartas.`
        : `Você buscou alívio rápido em ${def.name.toLowerCase()}. Dependência atual: ${slot.level}%.`,
      extraWin > 0 ? `+${fmtMoney(extraWin - def.cost)}` : `-${fmtMoney(def.cost)}`
    );
    return {
      nextState: state,
      success: true,
      message:
        extraWin > 0
          ? `Felicidade +${def.happinessGain} e você ganhou ${fmtMoney(extraWin)} na mesa! Dependência: ${slot.level}%.`
          : `Felicidade +${def.happinessGain}, Saúde -${def.healthRisk}. Dependência em ${def.name}: ${slot.level}%.`,
    };
  }

  // rehab_habit
  if (slot.level <= 0) {
    return { nextState: prevState, success: false, message: 'Você não possui dependência nesse hábito.' };
  }
  if (!spendAnyFunds(state, def.rehabCost)) {
    return {
      nextState: prevState,
      success: false,
      message: `O tratamento custa ${fmtMoney(def.rehabCost)}.`,
    };
  }
  slot.level = clamp(slot.level - 55);
  state.character.attributes.saude = clamp(state.character.attributes.saude + 8);
  state.character.attributes.felicidade = clamp(state.character.attributes.felicidade + 4);
  pushTimeline(
    state,
    'saude',
    `Tratamento: ${def.name}`,
    `Você concluiu uma etapa de reabilitação. Dependência reduzida para ${slot.level}%.`,
    `-${fmtMoney(def.rehabCost)}`
  );
  return {
    nextState: state,
    success: true,
    message: `Tratamento concluído! Dependência caiu para ${slot.level}% (+8 Saúde).`,
  };
}

export function performPrisonExtraAction(
  prevState: GameState,
  action:
    | { type: 'join_prison_faction'; factionId: PrisonFactionId }
    | { type: 'buy_contraband'; itemId: PrisonContrabandId }
    | { type: 'prison_family_visit' }
    | { type: 'prison_order_hit' },
  rng: () => number = Math.random
): { nextState: GameState; success: boolean; message: string } {
  const state = JSON.parse(JSON.stringify(prevState)) as GameState;
  const sb = ensureSandboxState(state);

  if (!state.police.imprisoned) {
    return { nextState: prevState, success: false, message: 'Disponível apenas durante o cumprimento de pena.' };
  }

  if (action.type === 'join_prison_faction') {
    const def = PRISON_FACTIONS.find((f) => f.id === action.factionId);
    if (!def) return { nextState: prevState, success: false, message: 'Facção inválida.' };
    sb.prisonExtra.faction = action.factionId;
    if (def.respectBonus > 0) {
      state.police.prisonRespect = clamp(state.police.prisonRespect + def.respectBonus);
    }
    if (def.parolePenalty > 0) {
      state.police.prisonGoodBehavior = clamp(state.police.prisonGoodBehavior - def.parolePenalty);
    }
    pushTimeline(
      state,
      'policia',
      `Facção da Cela: ${def.name}`,
      def.id === 'nenhuma'
        ? 'Você optou por se afastar das facções do pátio.'
        : `Você passou a caminhar com ${def.name} dentro da penitenciária.`
    );
    return {
      nextState: state,
      success: true,
      message: `Situação atualizada: ${def.name}.`,
    };
  }

  if (action.type === 'buy_contraband') {
    if (sb.prisonExtra.lastContrabandRound === sb.roundNumber) {
      return { nextState: prevState, success: false, message: 'Você já negociou contrabando nesta rodada.' };
    }
    const item = PRISON_CONTRABAND_ITEMS.find((i) => i.id === action.itemId);
    if (!item) return { nextState: prevState, success: false, message: 'Item inválido.' };
    const discount = sb.prisonExtra.faction === 'irmaos_patio' ? 0.85 : 1;
    const cost = Math.round(item.cost * discount);
    if (!spendAnyFunds(state, cost)) {
      return { nextState: prevState, success: false, message: `Saldo insuficiente (${fmtMoney(cost)}).` };
    }
    sb.prisonExtra.lastContrabandRound = sb.roundNumber;
    const hasGuardFavor = sb.prisonExtra.contrabandOwned.includes('suborno_guarda');
    const caught = rng() < (hasGuardFavor ? item.discoveryChance * 0.45 : item.discoveryChance);
    if (caught) {
      state.police.prisonGoodBehavior = clamp(state.police.prisonGoodBehavior - 16);
      state.police.prisonDaysLeft += 90;
      pushTimeline(
        state,
        'policia',
        'Flagrante na Cela',
        `Os agentes interceptaram ${item.name}. Você perdeu conduta e ganhou +3 meses de pena.`,
        `-${fmtMoney(cost)}`
      );
      return {
        nextState: state,
        success: false,
        message: `Revista surpresa! ${item.name} confiscado (+3 meses de pena, -16 Boa Conduta).`,
      };
    }
    if (!sb.prisonExtra.contrabandOwned.includes(item.id)) {
      sb.prisonExtra.contrabandOwned.push(item.id);
    }
    state.police.prisonRespect = clamp(state.police.prisonRespect + item.respectGain);
    state.character.attributes.felicidade = clamp(
      state.character.attributes.felicidade + item.happinessGain
    );
    pushTimeline(
      state,
      'policia',
      'Mercado Paralelo na Prisão',
      `Você conseguiu entrar com ${item.name} dentro do pavilhão (+${item.respectGain} Respeito).`,
      `-${fmtMoney(cost)}`
    );
    return {
      nextState: state,
      success: true,
      message: `${item.name} garantido! (+${item.respectGain} Respeito, +${item.happinessGain} Felicidade).`,
    };
  }

  if (action.type === 'prison_family_visit') {
    if (sb.prisonExtra.lastVisitRound === sb.roundNumber) {
      return { nextState: prevState, success: false, message: 'Você já recebeu visita nesta rodada.' };
    }
    const aliveLovedOnes = state.relationships.filter((r) => r.alive);
    if (aliveLovedOnes.length === 0) {
      return { nextState: prevState, success: false, message: 'Nenhum familiar ou contato vivo para visitar você.' };
    }
    sb.prisonExtra.lastVisitRound = sb.roundNumber;
    const partner = aliveLovedOnes.find((r) => r.role === 'Esposa' || r.role === 'Namorada');
    const visitors = partner ? [partner] : aliveLovedOnes.slice(0, 2);
    visitors.forEach((v) => {
      v.relation = clamp(v.relation + 8);
      v.trust = clamp(v.trust + 6);
    });
    const happyGain = partner ? 18 : 13;
    state.character.attributes.felicidade = clamp(state.character.attributes.felicidade + happyGain);
    pushTimeline(
      state,
      'relacionamentos',
      partner ? 'Visita Íntima no Presídio' : 'Visita Familiar no Presídio',
      partner
        ? `${partner.name} foi visitar você. O reencontro renovou sua força para aguentar a prisão.`
        : `${visitors.map((v) => v.name).join(' e ')} trouxeram notícias de casa durante o horário de visitas.`
    );
    return {
      nextState: state,
      success: true,
      message: `Visita realizada com ${visitors.map((v) => v.name).join(' e ')} (+${happyGain} Felicidade).`,
    };
  }

  // prison_order_hit
  if (sb.prisonExtra.lastOrderRound === sb.roundNumber) {
    return { nextState: prevState, success: false, message: 'Você já encomendou uma ação externa nesta rodada.' };
  }
  const highRank =
    state.membership && ['Caporegime', 'Subchefe', 'Conselheiro', 'Chefe'].includes(state.membership.rank);
  const hasPhone = sb.prisonExtra.contrabandOwned.includes('celular');
  if (!highRank && state.police.prisonRespect < 50 && !hasPhone) {
    return {
      nextState: prevState,
      success: false,
      message: 'Você precisa de patente de Caporegime+, 50 de Respeito interno ou um Telefone Descartável.',
    };
  }
  sb.prisonExtra.lastOrderRound = sb.roundNumber;
  const payout = Math.round(4500 + rng() * 9500 + (highRank ? 6000 : 0));
  const caught = rng() < (hasPhone ? 0.14 : 0.28);
  state.finances.cash += payout;
  state.police.prisonRespect = clamp(state.police.prisonRespect + 10);
  state.careerStats.crimesCommitted += 1;
  if (caught) {
    state.police.prisonDaysLeft += 180;
    state.police.prisonGoodBehavior = clamp(state.police.prisonGoodBehavior - 20);
    pushTimeline(
      state,
      'crime',
      'Ordem da Cela Interceptada',
      `Sua operação de dentro rendeu ${fmtMoney(payout)}, mas o grampo descobriu sua voz (+6 meses de pena).`,
      `+${fmtMoney(payout)}`
    );
    return {
      nextState: state,
      success: true,
      message: `Lucrou ${fmtMoney(payout)}, mas a ligação foi descoberta (+6 meses de pena).`,
    };
  }
  pushTimeline(
    state,
    'crime',
    'Operação Comandada da Prisão',
    `Mesmo atrás das grades, seus contatos executaram o serviço e enviaram ${fmtMoney(payout)}.`,
    `+${fmtMoney(payout)}`
  );
  return {
    nextState: state,
    success: true,
    message: `Operação concluída de dentro da cela! Você lucrou ${fmtMoney(payout)}.`,
  };
}

export function performStreetGangAction(
  prevState: GameState,
  action:
    | { type: 'found_gang'; name: string }
    | { type: 'recruit_member' }
    | { type: 'run_gang_op' }
    | { type: 'upgrade_gang' },
  rng: () => number = Math.random
): { nextState: GameState; success: boolean; message: string } {
  const state = JSON.parse(JSON.stringify(prevState)) as GameState;
  const sb = ensureSandboxState(state);

  if (state.character.age < 18) {
    return { nextState: prevState, success: false, message: 'Apenas adultos podem comandar uma gangue.' };
  }
  if (state.police.imprisoned) {
    return { nextState: prevState, success: false, message: 'Não é possível gerenciar a gangue preso.' };
  }
  if (state.membership) {
    return {
      nextState: prevState,
      success: false,
      message: 'Você já pertence a uma Família estabelecida. Gangue própria é para independentes.',
    };
  }

  if (action.type === 'found_gang') {
    if (sb.streetGang) {
      return { nextState: prevState, success: false, message: 'Você já lidera sua própria gangue.' };
    }
    const cleanName = action.name.trim().slice(0, 32) || `Bando de ${state.character.lastName}`;
    if (!spendAnyFunds(state, 3500)) {
      return { nextState: prevState, success: false, message: 'Você precisa de $3.500 para fundar sua gangue.' };
    }
    sb.streetGang = {
      name: cleanName,
      neighborhood: state.character.birthCity,
      tier: 1,
      clout: 14,
      treasury: 0,
      members: [
        {
          id: `gm_${Date.now()}_0`,
          name: `${MALE_NAMES[Math.floor(rng() * MALE_NAMES.length)]} ${LAST_NAMES[Math.floor(rng() * LAST_NAMES.length)]}`,
          role: 'Braço Direito',
          loyalty: 76,
          strength: 58,
        },
      ],
      lastOpRound: 0,
      foundedRound: sb.roundNumber,
    };
    state.character.attributes.reputacao = clamp(state.character.attributes.reputacao + 6);
    pushTimeline(
      state,
      'crime',
      'Gangue de Bairro Fundada',
      `Você reuniu aliados e fundou "${cleanName}" em ${state.character.birthCity}. Agora é hora de crescer nas ruas.`,
      '-$3.500'
    );
    return { nextState: state, success: true, message: `Gangue "${cleanName}" fundada com sucesso!` };
  }

  const gang = sb.streetGang;
  if (!gang) {
    return { nextState: prevState, success: false, message: 'Funde uma gangue primeiro.' };
  }

  if (action.type === 'recruit_member') {
    const maxMembers = gang.tier === 3 ? 12 : gang.tier === 2 ? 7 : 4;
    if (gang.members.length >= maxMembers) {
      return {
        nextState: prevState,
        success: false,
        message: `Limite de ${maxMembers} membros atingido. Evolua a gangue para recrutar mais.`,
      };
    }
    const cost = 1800 + gang.members.length * 600;
    if (!spendAnyFunds(state, cost)) {
      return { nextState: prevState, success: false, message: `Recrutamento custa ${fmtMoney(cost)}.` };
    }
    const aliveFriend = state.relationships.find(
      (r) =>
        r.alive &&
        r.role === 'Amigo(a)' &&
        !gang.members.some((m) => m.name === r.name)
    );
    const recruitName = aliveFriend
      ? aliveFriend.name
      : `${MALE_NAMES[Math.floor(rng() * MALE_NAMES.length)]} ${LAST_NAMES[Math.floor(rng() * LAST_NAMES.length)]}`;
    const roles = ['Olheiro', 'Cobrador', 'Motorista', 'Segurança', 'Operador'];
    gang.members.push({
      id: `gm_${Date.now()}_${gang.members.length}`,
      name: recruitName,
      role: roles[Math.floor(rng() * roles.length)],
      loyalty: Math.round(62 + rng() * 26),
      strength: Math.round(45 + rng() * 40),
    });
    gang.clout = clamp(gang.clout + 4);
    return {
      nextState: state,
      success: true,
      message: `${recruitName} entrou para "${gang.name}"! (+4 Influência de Rua).`,
    };
  }

  if (action.type === 'run_gang_op') {
    if (gang.lastOpRound === sb.roundNumber) {
      return { nextState: prevState, success: false, message: 'Sua gangue já fez uma operação nesta rodada.' };
    }
    gang.lastOpRound = sb.roundNumber;
    const gain = Math.round(getStreetGangMonthlyIncome(gang) * (0.9 + rng() * 0.7));
    state.finances.cash += gain;
    gang.clout = clamp(gang.clout + 6);
    state.character.attributes.reputacao = clamp(state.character.attributes.reputacao + 3);
    state.police.suspicion = clamp(state.police.suspicion + 6);
    state.careerStats.crimesCommitted += 1;
    pushTimeline(
      state,
      'crime',
      `Operação da ${gang.name}`,
      `Sua turma dominou pontos novos em ${gang.neighborhood} e levantou ${fmtMoney(gain)}.`,
      `+${fmtMoney(gain)}`
    );
    return {
      nextState: state,
      success: true,
      message: `Operação da gangue rendeu ${fmtMoney(gain)} (+6 Influência, +6 Suspeita).`,
    };
  }

  // upgrade_gang
  if (gang.tier >= 3) {
    return { nextState: prevState, success: false, message: 'Sua gangue já atingiu o topo (Sindicato Independente).' };
  }
  const reqClout = gang.tier === 1 ? 35 : 65;
  const upgradeCost = gang.tier === 1 ? 18000 : 55000;
  if (gang.clout < reqClout) {
    return {
      nextState: prevState,
      success: false,
      message: `Você precisa de ${reqClout}/100 de influência de rua para evoluir (atual: ${gang.clout}).`,
    };
  }
  if (!spendAnyFunds(state, upgradeCost)) {
    return { nextState: prevState, success: false, message: `Evolução custa ${fmtMoney(upgradeCost)}.` };
  }
  gang.tier = (gang.tier + 1) as 2 | 3;
  state.character.attributes.reputacao = clamp(state.character.attributes.reputacao + 8);
  const label = getStreetGangTierLabel(gang.tier);
  pushTimeline(
    state,
    'crime',
    `Gangue Evoluiu: ${label}`,
    `"${gang.name}" agora atua como ${label}, respeitada em toda ${gang.neighborhood}.`,
    `-${fmtMoney(upgradeCost)}`
  );
  return {
    nextState: state,
    success: true,
    message: `Parabéns! "${gang.name}" evoluiu para ${label}!`,
  };
}

export function performDiplomacyAction(
  prevState: GameState,
  action: {
    type: 'propose_truce' | 'form_alliance' | 'declare_war';
    targetOrgId: string;
  },
  rng: () => number = Math.random
): { nextState: GameState; success: boolean; message: string } {
  const state = JSON.parse(JSON.stringify(prevState)) as GameState;
  const sb = ensureSandboxState(state);

  if (!state.membership) {
    return { nextState: prevState, success: false, message: 'Diplomacia entre Famílias exige afiliação ativa.' };
  }
  if (state.police.imprisoned) {
    return { nextState: prevState, success: false, message: 'Indisponível enquanto cumpre pena.' };
  }
  const myOrg = state.organizations.find((o) => o.id === state.membership?.orgId);
  const targetOrg = state.organizations.find((o) => o.id === action.targetOrgId);
  if (!myOrg || !targetOrg || myOrg.id === targetOrg.id) {
    return { nextState: prevState, success: false, message: 'Família alvo inválida.' };
  }

  if (action.type === 'propose_truce') {
    const cost = 8000;
    if (!spendAnyFunds(state, cost)) {
      return { nextState: prevState, success: false, message: `Selar trégua custa ${fmtMoney(cost)} em garantias.` };
    }
    const treaty: FamilyDiplomacyTreaty = {
      targetOrgId: targetOrg.id,
      status: 'truce',
      monthsLeft: 4,
    };
    sb.diplomacy[targetOrg.id] = treaty;
    myOrg.relations[targetOrg.id] = clamp((myOrg.relations[targetOrg.id] ?? 0) + 18, -100, 100);
    targetOrg.relations[myOrg.id] = myOrg.relations[targetOrg.id];
    pushTimeline(
      state,
      'organizacao',
      `Trégua com ${targetOrg.name}`,
      `As armas silenciaram por 4 rodadas. ${targetOrg.name} concordou em respeitar seus territórios.`,
      `-${fmtMoney(cost)}`
    );
    return { nextState: state, success: true, message: `Trégua firmada com ${targetOrg.name} por 4 rodadas!` };
  }

  if (action.type === 'form_alliance') {
    const rel = myOrg.relations[targetOrg.id] ?? 0;
    if (rel < -10) {
      return {
        nextState: prevState,
        success: false,
        message: `A relação com ${targetOrg.name} está muito hostil (${rel}). Firme uma trégua primeiro.`,
      };
    }
    const cost = 15000;
    if (!spendAnyFunds(state, cost)) {
      return { nextState: prevState, success: false, message: `Uma aliança exige ${fmtMoney(cost)} de fundo conjunto.` };
    }
    sb.diplomacy[targetOrg.id] = {
      targetOrgId: targetOrg.id,
      status: 'alliance',
      monthsLeft: 6,
    };
    myOrg.relations[targetOrg.id] = clamp(rel + 25, -100, 100);
    targetOrg.relations[myOrg.id] = myOrg.relations[targetOrg.id];
    state.character.attributes.reputacao = clamp(state.character.attributes.reputacao + 5);
    pushTimeline(
      state,
      'organizacao',
      `Aliança Secreta: ${targetOrg.name}`,
      `Acordo fechado por 6 rodadas. Rotas conjuntas rendem bônus mensal direto no caixa.`,
      `-${fmtMoney(cost)}`
    );
    return {
      nextState: state,
      success: true,
      message: `Aliança secreta selada com ${targetOrg.name} (+$2.200/mês por 6 rodadas)!`,
    };
  }

  // declare_war
  sb.diplomacy[targetOrg.id] = {
    targetOrgId: targetOrg.id,
    status: 'war',
    monthsLeft: 0,
  };
  myOrg.relations[targetOrg.id] = -75;
  targetOrg.relations[myOrg.id] = -75;
  const hitDamage = Math.round(6 + rng() * 8);
  targetOrg.power = Math.max(10, targetOrg.power - hitDamage);
  myOrg.power = Math.min(100, myOrg.power + Math.round(hitDamage * 0.5));
  state.character.attributes.reputacao = clamp(state.character.attributes.reputacao + 7);
  state.police.suspicion = clamp(state.police.suspicion + 10);
  pushTimeline(
    state,
    'organizacao',
    `Guerra de Rua: ${targetOrg.name}`,
    `Você declarou guerra aberta contra ${targetOrg.name}! O confronto abalou o poder rival (-${hitDamage}).`
  );
  return {
    nextState: state,
    success: true,
    message: `Guerra declarada contra ${targetOrg.name}! Poder rival -${hitDamage}, Reputação +7.`,
  };
}

/**
 * Processes all monthly sandbox mechanics inside advanceOneMonth:
 * - Round counter tick
 * - Security upkeep (auto-downgrades if player can't afford)
 * - Street loan compound interest + violent collection mitigated by Security
 * - Internal mole exposure & leak escalation
 * - Habit addiction monthly drain & health penalty
 * - Diplomacy treaty countdowns & alliance bonus payouts
 * - Street gang passive monthly trickle
 */
export function processSandboxMonth(
  state: GameState,
  rng: () => number = Math.random
): { logs: string[]; netCashDelta: number } {
  const sb = ensureSandboxState(state);
  const logs: string[] = [];
  let netCashDelta = 0;

  sb.roundNumber = (sb.roundNumber || 1) + 1;
  state.roundNumber = sb.roundNumber;

  if (!state.character.alive) return { logs, netCashDelta };

  // 1. Personal security monthly upkeep
  const secTier = getSecurityTierDef(sb.securityTier);
  if (secTier.monthlyCost > 0 && !state.police.imprisoned) {
    if (spendAnyFunds(state, secTier.monthlyCost)) {
      netCashDelta -= secTier.monthlyCost;
    } else {
      sb.securityTier = 'nenhuma';
      logs.push(`Sem saldo para pagar ${secTier.name}. Sua segurança pessoal foi dispensada.`);
      pushTimeline(
        state,
        'financas',
        'Segurança Dispensada',
        `Por falta de saldo (${fmtMoney(secTier.monthlyCost)}/mês), ${secTier.name} deixou seu posto.`
      );
    }
  }
  const protection = getSecurityProtectionRatio(state);

  // 2. Street loans (Agiota) interest & violent collection
  if (sb.streetLoans.length > 0 && state.character.age >= 18) {
    for (const loan of sb.streetLoans) {
      const interest = Math.round(loan.principal * loan.monthlyInterestRate);
      loan.principal += interest;
      if (sb.roundNumber > loan.lastPaidRound) {
        loan.monthsOverdue += 1;
      }
      if (loan.monthsOverdue >= 2) {
        state.character.attributes.felicidade = clamp(state.character.attributes.felicidade - 4);
      }
      if (loan.monthsOverdue >= 3 && !state.police.imprisoned) {
        const dmgBase = 8 + Math.min(18, loan.monthsOverdue * 3);
        const dmg = Math.max(2, Math.round(dmgBase * (1 - protection)));
        const seizure = Math.min(state.finances.cash, Math.round(loan.principal * 0.15 * (1 - protection * 0.5)));
        state.finances.cash = Math.max(0, state.finances.cash - seizure);
        netCashDelta -= seizure;
        state.character.attributes.saude = clamp(state.character.attributes.saude - dmg);
        state.character.attributes.reputacao = clamp(state.character.attributes.reputacao - 4);
        loan.retaliationLevel = Math.min(3, loan.monthsOverdue - 2) as 0 | 1 | 2 | 3;

        const blockText = protection >= 0.4 ? ' Sua escolta reduziu o estrago.' : '';
        pushTimeline(
          state,
          'crime',
          `Cobrança Violenta: ${loan.creditorName}`,
          `Atraso de ${loan.monthsOverdue} rodadas! Cobradores levaram ${fmtMoney(seizure)} e causaram -${dmg} Saúde.${blockText}`,
          seizure > 0 ? `-${fmtMoney(seizure)}` : undefined
        );
        logs.push(`Cobradores de ${loan.creditorName} atacaram você (-${dmg} Saúde, -${fmtMoney(seizure)}).`);

        if (loan.monthsOverdue >= 6 && state.character.attributes.saude <= 12 && rng() < (1 - protection) * 0.45) {
          state.character.alive = false;
          state.character.deathReason = `Executado por cobradores de ${loan.creditorName} após dívida impagável.`;
          return { logs, netCashDelta };
        }
      }
    }
  }

  // 3. Internal Mole (X-9) progression for Family members
  if (state.membership && !state.police.imprisoned) {
    if (!sb.mole.active && sb.roundNumber - (sb.mole.lastSpawnRound || 0) >= 6 && rng() < 0.22) {
      spawnMoleInvestigation(state, rng);
      logs.push('Boato interno na Família: existe um possível X-9 vazando informações! Verifique o menu Família.');
      pushTimeline(
        state,
        'organizacao',
        'Suspeita de X-9 na Família',
        'Rumores apontam um infiltrado passando horários de cargas para a polícia. Abra a aba Família para investigar.'
      );
    } else if (sb.mole.active) {
      sb.mole.exposureRisk = clamp(sb.mole.exposureRisk + 14);
      sb.mole.cluesFound += 1;
      const mole = sb.mole.suspects.find((s) => s.isActualMole);
      if (mole) mole.suspicionScore = clamp(mole.suspicionScore + 7);
      if (sb.mole.exposureRisk >= 100) {
        sb.mole.active = false;
        sb.mole.suspects = [];
        sb.mole.exposureRisk = 0;
        const pen = Math.max(12, Math.round(32 * (1 - protection * 0.35)));
        state.police.suspicion = clamp(state.police.suspicion + pen);
        state.police.underInvestigation = true;
        pushTimeline(
          state,
          'policia',
          'Vazamento do X-9',
          `O infiltrado entregou relatórios à polícia antes de você agir (+${pen} Suspeita).`
        );
        logs.push(`O X-9 vazou dossiês para a polícia (+${pen} Suspeita)!`);
      }
    }
  }

  // 4. Habits & Addiction monthly drain
  if (state.character.age >= 18 && !state.police.imprisoned) {
    let totalDrain = 0;
    let totalHealthHit = 0;
    for (const def of HABIT_CATALOG) {
      const slot = sb.habits[def.id];
      if (!slot) continue;
      if (slot.level >= 35) {
        const factor = slot.level >= 70 ? 1 : 0.45;
        totalDrain += Math.round(def.monthlyDrainAtHigh * factor);
        totalHealthHit += def.healthRisk * (slot.level >= 70 ? 1 : 0.5);
      } else if (slot.level > 0 && sb.roundNumber - slot.lastUsedRound >= 2) {
        slot.level = clamp(slot.level - 5);
      }
    }
    if (totalDrain > 0) {
      const paid = Math.min(Math.max(0, state.finances.cash), totalDrain);
      state.finances.cash = Math.max(0, state.finances.cash - paid);
      netCashDelta -= paid;
      const healthLoss = Math.max(1, Math.round(totalHealthHit));
      state.character.attributes.saude = clamp(state.character.attributes.saude - healthLoss);
      state.character.attributes.felicidade = clamp(state.character.attributes.felicidade - 2);
      if (sb.roundNumber - (sb.lastHabitLogRound || 0) >= 2) {
        sb.lastHabitLogRound = sb.roundNumber;
        logs.push(`Vícios ativos drenaram ${fmtMoney(paid)} e causaram -${healthLoss} Saúde. Procure reabilitação em Bem-estar.`);
      }
    }
  }

  // 5. Family Diplomacy countdowns & alliance payouts
  if (state.membership && !state.police.imprisoned) {
    for (const [orgId, treaty] of Object.entries(sb.diplomacy)) {
      if (treaty.status === 'alliance') {
        const bonus = 2200;
        state.finances.cash += bonus;
        netCashDelta += bonus;
      }
      if (treaty.monthsLeft > 0) {
        treaty.monthsLeft -= 1;
        if (treaty.monthsLeft === 0) {
          const target = state.organizations.find((o) => o.id === orgId);
          delete sb.diplomacy[orgId];
          logs.push(`O acordo diplomático com ${target?.name || 'a Família rival'} chegou ao fim.`);
        }
      }
    }
  }

  // 6. Street Gang passive monthly income for independent players
  if (sb.streetGang && !state.membership && !state.police.imprisoned) {
    const passive = Math.round(getStreetGangMonthlyIncome(sb.streetGang) * 0.45);
    state.finances.cash += passive;
    netCashDelta += passive;
    sb.streetGang.treasury += passive;
  }

  return { logs, netCashDelta };
}
