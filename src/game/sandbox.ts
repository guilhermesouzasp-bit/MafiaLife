import { FEMALE_NAMES, LAST_NAMES, MAFIA_RANKS, MALE_NAMES, RANK_REQUIREMENTS } from './constants';
import { sanitizeTimelineImpact, stripAttributeLossesFromTimeline } from './timelineFormat';
import {
  FamilyDiplomacyTreaty,
  GameState,
  MoleInvestigationState,
  MoleSuspect,
  PrisonContrabandId,
  PrisonFactionId,
  SandboxState,
  SecurityTierId,
  StartingOriginId,
  StreetGangState,
  TimelineCategory,
} from './types';

function clamp(val: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, Math.round(val)));
}

/** Mesmo teto do engine: reputação não acumula além do requisito da próxima promoção. */
function gainReputationCapped(state: GameState, delta: number): void {
  const attr = state.character.attributes;
  let cap = 50;
  if (state.membership) {
    const nextRank = MAFIA_RANKS[MAFIA_RANKS.indexOf(state.membership.rank) + 1];
    cap = nextRank ? RANK_REQUIREMENTS[nextRank].minReputacao : 100;
  }
  attr.reputacao = clamp(Math.min(attr.reputacao + delta, Math.max(attr.reputacao, cap)));
  attr.lealdade = attr.reputacao;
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
    round: state.sandbox?.roundNumber ?? state.roundNumber ?? Math.max(1, (state.fortnightsElapsed || 0) + 1),
    category,
    title,
    description: stripAttributeLossesFromTimeline(description),
    impact: sanitizeTimelineImpact(impact),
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

/**
 * Sistemas temporariamente desativados a pedido do jogador. Os dados antigos
 * permanecem no save para uma reativação futura, mas nenhuma ação, cobrança ou
 * efeito mensal acontece enquanto estas chaves estiverem desligadas.
 */
export const DIPLOMACY_ENABLED = false;
export const STREET_WARS_ENABLED = false;
export const INTERNAL_INVESTIGATION_ENABLED = false;
export const PERSONAL_SECURITY_ENABLED = false;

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
    id: 'associado',
    title: 'Associado',
    subtitle: 'Pé na rua dentro de uma Família',
    description:
      'Você já presta serviços para uma Família local. Começa com acesso imediato a missões, contatos criminosos e dinheiro em mãos, mas já carrega vigilância da polícia.',
    startingCash: 500,
    startingBank: 0,
    startingSuspicion: 14,
    startingRep: 0,
    startingRespect: 22,
    highlights: [
      'Inicia como Associado no distrito escolhido',
      'Começa com sua família de sangue',
      'Operações criminosas liberadas desde a Rodada 1',
    ],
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
    summary: 'Câmeras analógicas e vigia noturno na porta. Reduz perdas em invasões e emboscadas.',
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

export function createDefaultSandboxState(startingOrigin: StartingOriginId = 'associado'): SandboxState {
  return {
    startingOrigin,
    roundNumber: 1,
    currentDistrict: 'corino',
    securityTier: 'nenhuma',
    mole: createEmptyMoleState(),
    prisonExtra: {
      faction: 'nenhuma',
      contrabandOwned: [],
      lastVisitRound: 0,
      lastOrderRound: 0,
      lastContrabandRound: 0,
    },
    habits: {
      alcool: { id: 'alcool', level: 0, timesUsed: 0, lastUsedRound: 0 },
      jogatina: { id: 'jogatina', level: 0, timesUsed: 0, lastUsedRound: 0 },
      festas: { id: 'festas', level: 0, timesUsed: 0, lastUsedRound: 0 },
    },
    streetGang: null,
    diplomacy: {},
    lastHabitLogRound: 0,
  };
}

export function ensureSandboxState(state: GameState): SandboxState {
  if (!state.sandbox) {
    state.sandbox = createDefaultSandboxState(state.startingOrigin || 'associado');
  }
  if (!state.sandbox.currentDistrict) state.sandbox.currentDistrict = 'corino';
  // Sistema de empréstimo com agiota removido: limpa dívidas de saves antigos sem tocar no dinheiro.
  delete (state.sandbox as unknown as Record<string, unknown>).streetLoans;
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
  if (!PERSONAL_SECURITY_ENABLED) return 0;
  const sb = state.sandbox;
  if (!sb) return 0;
  return getSecurityTierDef(sb.securityTier).protectionPct / 100;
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
    'Trocou de telefone duas vezes na última rodada.',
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

export function performSecurityAction(
  prevState: GameState,
  tierId: SecurityTierId
): { nextState: GameState; success: boolean; message: string } {
  if (!PERSONAL_SECURITY_ENABLED) {
    return {
      nextState: prevState,
      success: false,
      message: 'Segurança pessoal e guarda-costas estão desativados por enquanto.',
    };
  }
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
      : `Contratado: ${tier.name} (${tier.protectionPct}% de proteção contra emboscadas).`,
    tier.monthlyCost > 0 ? `-${fmtMoney(tier.monthlyCost)}/rodada` : undefined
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
  if (!INTERNAL_INVESTIGATION_ENABLED) {
    return {
      nextState: prevState,
      success: false,
      message: 'A investigação interna está desativada por enquanto.',
    };
  }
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
      gainReputationCapped(state, 6);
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
    gainReputationCapped(state, 10);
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
        `Os agentes interceptaram ${item.name}. Você perdeu conduta e ganhou +3 rodadas de pena.`,
        `-${fmtMoney(cost)}`
      );
      return {
        nextState: state,
        success: false,
        message: `Revista surpresa! ${item.name} confiscado (+3 rodadas de pena, -16 Boa Conduta).`,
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
      `Sua operação de dentro rendeu ${fmtMoney(payout)}, mas o grampo descobriu sua voz (+6 rodadas de pena).`,
      `+${fmtMoney(payout)}`
    );
    return {
      nextState: state,
      success: true,
      message: `Lucrou ${fmtMoney(payout)}, mas a ligação foi descoberta (+6 rodadas de pena).`,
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
    gainReputationCapped(state, 6);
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
    gainReputationCapped(state, 3);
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
  gainReputationCapped(state, 8);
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
  if (!DIPLOMACY_ENABLED || (action.type === 'declare_war' && !STREET_WARS_ENABLED)) {
    return {
      nextState: prevState,
      success: false,
      message:
        action.type === 'declare_war'
          ? 'Guerras de rua estão desativadas por enquanto.'
          : 'A diplomacia entre famílias está desativada por enquanto.',
    };
  }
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
    gainReputationCapped(state, 5);
    pushTimeline(
      state,
      'organizacao',
      `Aliança Secreta: ${targetOrg.name}`,
      `Acordo fechado por 6 rodadas. Rotas conjuntas rendem bônus por rodada direto no caixa.`,
      `-${fmtMoney(cost)}`
    );
    return {
      nextState: state,
      success: true,
      message: `Aliança secreta selada com ${targetOrg.name} (+$2.200/rodada por 6 rodadas)!`,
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
  gainReputationCapped(state, 7);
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
 * - Street gang passive monthly trickle
 * (segurança pessoal, investigação interna, diplomacia e guerras de rua
 * estão desativados por enquanto e não produzem efeitos mensais)
 */
export function processSandboxMonth(
  state: GameState,
  _rng: () => number = Math.random
): { logs: string[]; netCashDelta: number } {
  const sb = ensureSandboxState(state);
  const logs: string[] = [];
  let netCashDelta = 0;

  sb.roundNumber = (sb.roundNumber || 1) + 1;
  state.roundNumber = sb.roundNumber;

  if (!state.character.alive) return { logs, netCashDelta };

  // Segurança pessoal, investigação interna, diplomacia e guerras de rua
  // estão desativados por enquanto: sem cobrança, sem proteção invisível, sem
  // novos casos e sem pagamentos ou prazos correndo. Os dados antigos ficam
  // guardados no save para uma eventual reativação.

  // 6. Street Gang passive monthly income for independent players
  if (sb.streetGang && !state.membership && !state.police.imprisoned) {
    const passive = Math.round(getStreetGangMonthlyIncome(sb.streetGang) * 0.45);
    state.finances.cash += passive;
    netCashDelta += passive;
    sb.streetGang.treasury += passive;
  }

  return { logs, netCashDelta };
}

const SOLDADO_PLUS_RANKS = new Set([
  'Soldado',
  'Caporegime',
  'Subchefe',
  'Conselheiro',
  'Chefe',
]);

export function canTravelNewNortDistricts(state: GameState): boolean {
  if (!state.membership) return false;
  return SOLDADO_PLUS_RANKS.has(state.membership.rank);
}

export function travelToNewNortDistrict(
  state: GameState,
  districtId: string,
  districtName: string
): { nextState: GameState; success: boolean; message: string } {
  const next = JSON.parse(JSON.stringify(state)) as GameState;
  const sb = ensureSandboxState(next);
  const homeDistrict = sb.startingDistrict || sb.currentDistrict || 'corino';
  if (!sb.startingDistrict) sb.startingDistrict = homeDistrict;

  if (sb.currentDistrict === districtId) {
    return {
      nextState: next,
      success: true,
      message: `Você já está em ${districtName}, New Nort.`,
    };
  }
  if (!canTravelNewNortDistricts(next) && districtId !== homeDistrict) {
    return {
      nextState: next,
      success: false,
      message: `Acesso bloqueado: você precisa se tornar Soldado para acessar ${districtName} e outros distritos de New Nort.`,
    };
  }
  sb.currentDistrict = districtId;
  pushTimeline(
    next,
    'territorio',
    `Deslocamento para ${districtName}`,
    `Você se deslocou pelo mapa de New Nort até o distrito de ${districtName}.`
  );
  return {
    nextState: next,
    success: true,
    message: `Você se deslocou para ${districtName}, New Nort.`,
  };
}

