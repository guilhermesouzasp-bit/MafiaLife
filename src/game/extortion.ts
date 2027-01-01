import { AvatarConfig, ExtortionOwnerPersonality, ExtortionProtection } from './types';

/**
 * Lógica pura do mini-game de Extorsão de comércios.
 *
 * O jogador escolhe um comércio do bairro, define quanto exige por rodada
 * (entre $1.000 e $10.000) e sobe uma escada de pressão até o dono aceitar
 * pagar proteção recorrente, recusar até o fim ou chamar a polícia.
 * Depois de firmada, a proteção paga todo mês no avanço de rodada, mas
 * exigir além do que o comércio aguenta gera rancor, quebra o negócio e
 * pode terminar em denúncia.
 */

export const EXTORTION_MIN_DEMAND = 1000;
export const EXTORTION_MAX_DEMAND = 10000;
export const EXTORTION_DEMAND_STEP = 500;

export interface ExtortionBusinessTemplate {
  id: string;
  /** Tipo do comércio, por exemplo "Padaria". */
  businessType: string;
  /** Nomes possíveis do estabelecimento. */
  names: string[];
  /** Faixa de riqueza do comércio (0 a 100). */
  wealthRange: [number, number];
  /** Faixa de medo inicial do dono (0 a 100). */
  fearRange: [number, number];
}

export const EXTORTION_BUSINESS_TEMPLATES: ExtortionBusinessTemplate[] = [
  {
    id: 'padaria',
    businessType: 'Padaria',
    names: ['Forno da Praça', 'Trigo de Ouro', 'Pão Nosso'],
    wealthRange: [18, 46],
    fearRange: [35, 70],
  },
  {
    id: 'acougue',
    businessType: 'Açougue',
    names: ['Boi Bravo', 'Casa do Rubens', 'Corte Fino'],
    wealthRange: [22, 52],
    fearRange: [25, 60],
  },
  {
    id: 'bar',
    businessType: 'Bar',
    names: ['Zé da Esquina', 'Esquina Viva', 'Copo Cheio'],
    wealthRange: [20, 55],
    fearRange: [20, 55],
  },
  {
    id: 'oficina',
    businessType: 'Oficina Mecânica',
    names: ['Tonho Autopeças', 'Motor Forte', 'Central dos Motores'],
    wealthRange: [28, 62],
    fearRange: [18, 50],
  },
  {
    id: 'loja_roupas',
    businessType: 'Loja de Roupas',
    names: ['Vitrine Chique', 'Praça Central', 'Nova Estação'],
    wealthRange: [35, 72],
    fearRange: [30, 65],
  },
  {
    id: 'restaurante',
    businessType: 'Restaurante',
    names: ['Sabor da Casa', 'Cantina do Porto', 'Mesa Farta'],
    wealthRange: [45, 85],
    fearRange: [28, 62],
  },
  {
    id: 'farmacia',
    businessType: 'Farmácia',
    names: ['Saúde Total', 'Remédio Certo', 'Vida Nova'],
    wealthRange: [42, 80],
    fearRange: [32, 68],
  },
  {
    id: 'mercado',
    businessType: 'Mercado',
    names: ['Bom Preço', 'Esquina do Povo', 'Família Unida'],
    wealthRange: [40, 78],
    fearRange: [30, 64],
  },
  {
    id: 'papelaria',
    businessType: 'Papelaria',
    names: ['Caderno Azul', 'Praça Escolar', 'Tinta e Papel'],
    wealthRange: [14, 40],
    fearRange: [38, 72],
  },
  {
    id: 'barbearia',
    businessType: 'Barbearia',
    names: ['Navalha de Ouro', 'Centro Elegante', 'Corte Clássico'],
    wealthRange: [16, 44],
    fearRange: [22, 58],
  },
];

export interface ExtortionPersonalityInfo {
  label: string;
  description: string;
  /** Ajuste direto na chance de aceitar (positivo facilita). */
  acceptModifier: number;
  /** Ajuste direto na chance de a polícia aparecer (positivo piora). */
  policeModifier: number;
  /** Ajuste no medo inicial do dono. */
  fearModifier: number;
  /** Ajuste no rancor acumulado quando aceita sob pressão. */
  resentmentModifier: number;
}

export const EXTORTION_PERSONALITIES: Record<ExtortionOwnerPersonality, ExtortionPersonalityInfo> = {
  medroso: {
    label: 'Medroso',
    description: 'Tremer só de ouvir o nome da Família. Aceita rápido para não arrumar problema.',
    acceptModifier: 0.16,
    policeModifier: -0.02,
    fearModifier: 18,
    resentmentModifier: -6,
  },
  pragmatico: {
    label: 'Pragmático',
    description: 'Enxerga a proteção como custo do negócio. Paga se o valor fizer sentido.',
    acceptModifier: 0.06,
    policeModifier: -0.01,
    fearModifier: 0,
    resentmentModifier: -4,
  },
  teimoso: {
    label: 'Teimoso',
    description: 'Não gosta de levar desaforo e segura a recusa até o limite.',
    acceptModifier: -0.14,
    policeModifier: 0.02,
    fearModifier: -12,
    resentmentModifier: 10,
  },
  orgulhoso: {
    label: 'Orgulhoso',
    description: 'Construiu tudo com as próprias mãos e odeia se curvar para quem quer que seja.',
    acceptModifier: -0.1,
    policeModifier: 0.03,
    fearModifier: -8,
    resentmentModifier: 14,
  },
  protegido_por_outra_familia: {
    label: 'Já paga proteção a outra Família',
    description: 'Já tem quem cobre proteção dele. Aceitar você significa trair os outros.',
    acceptModifier: -0.18,
    policeModifier: 0.05,
    fearModifier: -6,
    resentmentModifier: 8,
  },
  parente_de_policial: {
    label: 'Parente de policial',
    description: 'Tem gente da família na polícia e não hesita em pedir ajuda.',
    acceptModifier: -0.12,
    policeModifier: 0.12,
    fearModifier: -10,
    resentmentModifier: 12,
  },
};

const FEMININE_PERSONALITY_LABELS: Partial<Record<ExtortionOwnerPersonality, string>> = {
  medroso: 'Medrosa',
  pragmatico: 'Pragmática',
  teimoso: 'Teimosa',
  orgulhoso: 'Orgulhosa',
};

/** Rótulo da personalidade concordando com o gênero de quem é dono do comércio. */
export function extortionPersonalityLabel(
  personality: ExtortionOwnerPersonality,
  ownerGender: 'M' | 'F'
): string {
  if (ownerGender === 'F' && FEMININE_PERSONALITY_LABELS[personality]) {
    return FEMININE_PERSONALITY_LABELS[personality] as string;
  }
  return EXTORTION_PERSONALITIES[personality].label;
}

/** Descrição da personalidade concordando com o gênero de quem é dono do comércio. */
export function extortionPersonalityDescription(
  personality: ExtortionOwnerPersonality,
  ownerGender: 'M' | 'F'
): string {
  const description = EXTORTION_PERSONALITIES[personality].description;
  return ownerGender === 'F' ? description.replace(/proteção dele/g, 'proteção dela') : description;
}

/** Artigo e substantivo de quem é dono do comércio, concordando com o gênero. */
export function extortionOwnerNoun(ownerGender: 'M' | 'F'): string {
  return ownerGender === 'F' ? 'a dona' : 'o dono';
}

const PERSONALITY_WEIGHTS: Array<{ personality: ExtortionOwnerPersonality; weight: number }> = [
  { personality: 'medroso', weight: 24 },
  { personality: 'pragmatico', weight: 24 },
  { personality: 'teimoso', weight: 18 },
  { personality: 'orgulhoso', weight: 14 },
  { personality: 'protegido_por_outra_familia', weight: 11 },
  { personality: 'parente_de_policial', weight: 9 },
];

const OWNER_FIRST_NAMES_MALE = [
  'Antônio', 'Carlos', 'José', 'Manoel', 'Rubens', 'Tonho', 'Valdir', 'Osvaldo',
  'Geraldo', 'Sebastião', 'Raimundo', 'Elias', 'Nivaldo', 'Agenor', 'Cícero',
];
const OWNER_FIRST_NAMES_FEMALE = [
  'Maria', 'Ana', 'Francisca', 'Josefa', 'Lurdes', 'Aparecida', 'Rosa', 'Cleusa',
  'Marlene', 'Sônia', 'Vera', 'Nair', 'Odete', 'Zilda', 'Ivone',
];
const OWNER_LAST_NAMES = [
  'Ferreira', 'Cardoso', 'Teixeira', 'Moreira', 'Correia', 'Barbosa', 'Freitas',
  'Pinto', 'Cavalcante', 'Monteiro', 'Sales', 'Peixoto', 'Queiroz', 'Farias',
];

export interface ExtortionTarget {
  id: string;
  businessType: string;
  businessName: string;
  ownerName: string;
  ownerGender: 'M' | 'F';
  ownerAge: number;
  /** Medo do dono (0 a 100). */
  fear: number;
  /** Riqueza do comércio (0 a 100). */
  wealth: number;
  personality: ExtortionOwnerPersonality;
}

export function createExtortionSeededRng(seed: string): () => number {
  let state = 0x811c9dc5;
  for (let index = 0; index < seed.length; index += 1) {
    state = Math.imul(state ^ seed.charCodeAt(index), 0x01000193) >>> 0;
  }
  if (state === 0) state = 0x6d2b79f5;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 0x1_0000_0000;
  };
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function pick<T>(items: T[], rng: () => number): T {
  return items[Math.floor(rng() * items.length) % items.length];
}

function rollRange(range: [number, number], rng: () => number): number {
  const [min, max] = range;
  return Math.round(min + rng() * (max - min));
}

export function rollExtortionPersonality(rng: () => number = Math.random): ExtortionOwnerPersonality {
  const total = PERSONALITY_WEIGHTS.reduce((sum, entry) => sum + entry.weight, 0);
  let roll = rng() * total;
  for (const entry of PERSONALITY_WEIGHTS) {
    roll -= entry.weight;
    if (roll < 0) return entry.personality;
  }
  return 'pragmatico';
}

/** Remove a categoria repetida do nome salvo, mantendo só o nome próprio. */
export function stripExtortionBusinessCategory(businessName: string, businessType?: string): string {
  const prefixes = [
    businessType,
    'Loja de Roupas', 'Oficina Mecânica', 'Padaria', 'Açougue', 'Bar', 'Oficina',
    'Restaurante', 'Farmácia', 'Mercado', 'Papelaria', 'Barbearia',
  ].filter(Boolean) as string[];
  let name = businessName.trim();
  for (const prefix of prefixes) {
    const pattern = new RegExp(`^${prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s+(?:do|da|de)?\\s*`, 'i');
    const stripped = name.replace(pattern, '').trim();
    if (stripped && stripped !== name) {
      name = stripped.charAt(0).toUpperCase() + stripped.slice(1);
      break;
    }
  }
  return name || businessName;
}

/** Gera comércios alvo distintos para o jogador escolher. */
export function generateExtortionTargets(
  count: number = 6,
  rng: () => number = Math.random
): ExtortionTarget[] {
  const templates = [...EXTORTION_BUSINESS_TEMPLATES];
  // Embaralha os tipos para cada rodada mostrar comércios diferentes.
  for (let i = templates.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [templates[i], templates[j]] = [templates[j], templates[i]];
  }
  return templates.slice(0, Math.max(1, Math.min(count, templates.length))).map((template, index) => {
    const personality = rollExtortionPersonality(rng);
    const info = EXTORTION_PERSONALITIES[personality];
    const ownerGender: 'M' | 'F' = rng() < 0.5 ? 'M' : 'F';
    const firstName = pick(ownerGender === 'M' ? OWNER_FIRST_NAMES_MALE : OWNER_FIRST_NAMES_FEMALE, rng);
    const ownerName = `${firstName} ${pick(OWNER_LAST_NAMES, rng)}`;
    return {
      id: `comercio_${template.id}_${index}_${Math.floor(rng() * 1e9).toString(36)}`,
      businessType: template.businessType,
      businessName: pick(template.names, rng),
      ownerName,
      ownerGender,
      ownerAge: 32 + Math.floor(rng() * 34),
      fear: clamp(rollRange(template.fearRange, rng) + info.fearModifier, 2, 98),
      wealth: clamp(rollRange(template.wealthRange, rng), 2, 98),
      personality,
    };
  });
}

export function clampExtortionDemand(amount: number): number {
  const stepped = Math.round(amount / EXTORTION_DEMAND_STEP) * EXTORTION_DEMAND_STEP;
  return clamp(stepped, EXTORTION_MIN_DEMAND, EXTORTION_MAX_DEMAND);
}

/**
 * Quanto o comércio aguenta pagar por rodada sem sufocar, a partir da
 * riqueza (0 a 100). Comércio pobre sustenta pouco mais de $1.000;
 * comércio rico sustenta perto do teto de $10.000.
 */
export function sustainableMonthlyAmount(wealth: number): number {
  const safeWealth = clamp(Math.round(wealth), 0, 100);
  return Math.round((500 + safeWealth * 90) / 100) * 100;
}

/** Razão entre o valor exigido e o que o comércio sustenta. */
export function demandRatio(amount: number, wealth: number): number {
  return amount / sustainableMonthlyAmount(wealth);
}

export type ExtortionDemandClass = 'sustentavel' | 'pesado' | 'abusivo' | 'insustentavel';

export function classifyExtortionDemand(amount: number, wealth: number): ExtortionDemandClass {
  const ratio = demandRatio(amount, wealth);
  if (ratio <= 0.8) return 'sustentavel';
  if (ratio <= 1.1) return 'pesado';
  if (ratio <= 1.5) return 'abusivo';
  return 'insustentavel';
}

export const EXTORTION_DEMAND_CLASS_LABELS: Record<ExtortionDemandClass, string> = {
  sustentavel: 'Valor sustentável para o comércio',
  pesado: 'Valor pesado, mas o comércio aguenta',
  abusivo: 'Valor abusivo: o comércio vai sufocar',
  insustentavel: 'Valor insustentável: o comércio tende a quebrar',
};

export interface ExtortionPressureStep {
  level: number;
  label: string;
  description: string;
  /** Quanto o medo do dono sobe ao aplicar este degrau. */
  fearGain: number;
  /** Quanto o rancor do dono sobe ao aplicar este degrau. */
  resentmentGain: number;
  /** Multiplicador de calor policial se a extorsão for firmada neste degrau. */
  suspicionMultiplier: number;
  /** Chance base de a polícia aparecer neste degrau. */
  policeChance: number;
  /** Dano à riqueza do comércio (vitrine quebrada, por exemplo). */
  wealthDamage: number;
}

export const EXTORTION_PRESSURE_STEPS: ExtortionPressureStep[] = [
  {
    level: 0,
    label: 'Conversa educada',
    description: 'Você entra, cumprimenta o dono e explica como a proteção da Família funciona.',
    fearGain: 5,
    resentmentGain: 2,
    suspicionMultiplier: 0.7,
    policeChance: 0.02,
    wealthDamage: 0,
  },
  {
    level: 1,
    label: 'Ameaça velada',
    description: 'Você comenta, sem pressa, como o bairro anda perigoso para quem está sem proteção.',
    fearGain: 13,
    resentmentGain: 8,
    suspicionMultiplier: 0.95,
    policeChance: 0.06,
    wealthDamage: 0,
  },
  {
    level: 2,
    label: 'Quebrar a vitrine',
    description: 'Você quebra a vitrine na frente dos clientes para mostrar o que acontece sem proteção.',
    fearGain: 21,
    resentmentGain: 18,
    suspicionMultiplier: 1.2,
    policeChance: 0.14,
    wealthDamage: 6,
  },
  {
    level: 3,
    label: 'Agressão ao dono',
    description: 'Você parte para a agressão física contra o dono dentro do próprio comércio.',
    fearGain: 29,
    resentmentGain: 30,
    suspicionMultiplier: 1.4,
    policeChance: 0.24,
    wealthDamage: 3,
  },
];

export function getExtortionPressureStep(level: number): ExtortionPressureStep {
  const index = clamp(Math.round(level), 0, EXTORTION_PRESSURE_STEPS.length - 1);
  return EXTORTION_PRESSURE_STEPS[index];
}

/**
 * Degrau de pressão com rótulo e descrição concordando com o gênero de quem
 * é dono do comércio ("cumprimenta a dona", "Agressão à dona").
 */
export function extortionPressureStepForGender(
  step: ExtortionPressureStep,
  ownerGender: 'M' | 'F'
): ExtortionPressureStep {
  if (ownerGender !== 'F') return step;
  return {
    ...step,
    label: step.label.replace(/ao dono/g, 'à dona'),
    description: step.description.replace(/\bo dono\b/g, 'a dona'),
  };
}

/**
 * Chance de o dono aceitar pagar, a partir do medo atual, da riqueza do
 * comércio, da personalidade, do valor exigido e do degrau de pressão.
 */
export function extortionAcceptanceChance(params: {
  fear: number;
  wealth: number;
  personality: ExtortionOwnerPersonality;
  amount: number;
  pressureLevel: number;
}): number {
  const info = EXTORTION_PERSONALITIES[params.personality];
  const ratio = demandRatio(params.amount, params.wealth);
  const fear = clamp(params.fear, 0, 100);
  const pressure = clamp(Math.round(params.pressureLevel), 0, EXTORTION_PRESSURE_STEPS.length - 1);
  let chance =
    0.16 +
    (fear / 100) * 0.46 +
    pressure * 0.12 +
    info.acceptModifier -
    Math.max(0, ratio - 0.6) * 0.5;
  // Valor muito acima do sustentável quase ninguém aceita, por mais medo que tenha.
  if (ratio > 1.6) chance = Math.min(chance, 0.12);
  return clamp(Number(chance.toFixed(4)), 0.03, 0.95);
}

/** Chance de a polícia aparecer neste degrau de pressão. */
export function extortionPoliceChance(params: {
  personality: ExtortionOwnerPersonality;
  pressureLevel: number;
}): number {
  const step = getExtortionPressureStep(params.pressureLevel);
  const info = EXTORTION_PERSONALITIES[params.personality];
  return clamp(Number((step.policeChance + info.policeModifier).toFixed(4)), 0, 0.6);
}

export type ExtortionAttemptOutcome = 'accepted' | 'refused' | 'police';

export interface ExtortionAttemptResult {
  outcome: ExtortionAttemptOutcome;
  pressureLevel: number;
  fearAfter: number;
  resentmentAfter: number;
  wealthAfter: number;
  acceptanceChance: number;
  policeChance: number;
  suspicionMultiplier: number;
}

/**
 * Resolve um degrau da escada de pressão: o medo e o rancor sobem, a
 * polícia pode aparecer e, se não aparecer, o dono decide se aceita.
 */
export function resolveExtortionAttempt(params: {
  target: Pick<ExtortionTarget, 'fear' | 'wealth' | 'personality'>;
  amount: number;
  pressureLevel: number;
  currentResentment?: number;
  rng?: () => number;
}): ExtortionAttemptResult {
  const rng = params.rng ?? Math.random;
  const step = getExtortionPressureStep(params.pressureLevel);
  const info = EXTORTION_PERSONALITIES[params.target.personality];
  const fearAfter = clamp(params.target.fear + step.fearGain, 0, 100);
  const resentmentAfter = clamp(
    (params.currentResentment ?? 0) + step.resentmentGain + Math.max(0, info.resentmentModifier),
    0,
    100
  );
  const wealthAfter = clamp(params.target.wealth - step.wealthDamage, 0, 100);
  const policeChance = extortionPoliceChance({
    personality: params.target.personality,
    pressureLevel: step.level,
  });
  const acceptanceChance = extortionAcceptanceChance({
    fear: fearAfter,
    wealth: wealthAfter,
    personality: params.target.personality,
    amount: params.amount,
    pressureLevel: step.level,
  });

  let outcome: ExtortionAttemptOutcome = 'refused';
  if (rng() < policeChance) {
    outcome = 'police';
  } else if (rng() < acceptanceChance) {
    outcome = 'accepted';
  }

  return {
    outcome,
    pressureLevel: step.level,
    fearAfter,
    resentmentAfter,
    wealthAfter,
    acceptanceChance,
    policeChance,
    suspicionMultiplier: step.suspicionMultiplier,
  };
}

/** Monta o registro de proteção recorrente a partir do alvo que aceitou. */
export function createExtortionProtection(params: {
  target: ExtortionTarget;
  amount: number;
  fear: number;
  resentment: number;
  wealth: number;
  ownerAvatar?: AvatarConfig;
  rng?: () => number;
}): ExtortionProtection {
  const rng = params.rng ?? Math.random;
  return {
    id: `protecao_${Math.floor(rng() * 1e9).toString(36)}`,
    businessType: params.target.businessType,
    businessName: params.target.businessName,
    ownerName: params.target.ownerName,
    ownerGender: params.target.ownerGender,
    ownerAge: params.target.ownerAge,
    ownerAvatar: params.ownerAvatar,
    monthlyAmount: clampExtortionDemand(params.amount),
    fear: clamp(Math.round(params.fear), 0, 100),
    resentment: clamp(Math.round(params.resentment), 0, 100),
    wealth: clamp(Math.round(params.wealth), 0, 100),
    personality: params.target.personality,
    broken: false,
    monthsPaid: 0,
    overdueRounds: 0,
  };
}

/** Tensão do acordo (0 a 100): sobe com cobrança pesada e rancor. */
export function extortionTension(protection: ExtortionProtection): number {
  const ratio = demandRatio(protection.monthlyAmount, protection.wealth);
  const ratioPressure = Math.max(0, ratio - 0.65) * 52;
  const overduePressure = Math.min(24, (protection.overdueRounds ?? 0) * 8);
  return clamp(Math.round(protection.resentment * 0.58 + ratioPressure + overduePressure), 0, 100);
}

export function extortionTensionLabel(tension: number): string {
  if (tension >= 80) return 'Tensão crítica';
  if (tension >= 60) return 'Tensão alta';
  if (tension >= 35) return 'Tensão moderada';
  return 'Tensão baixa';
}

/** Chance de quem é dono quebrar o acordo e entrar em atraso nesta rodada. */
export function extortionOverdueChance(protection: ExtortionProtection): number {
  if (protection.broken || (protection.overdueRounds ?? 0) > 0) return 0;
  const tension = extortionTension(protection);
  if (tension < 55) return 0;
  return clamp(Number((0.04 + (tension - 55) * 0.011).toFixed(4)), 0, 0.55);
}

/** Chance de o comércio quebrar nesta rodada por não aguentar o valor cobrado. */
export function extortionBreakChance(protection: ExtortionProtection): number {
  if (protection.broken) return 0;
  const ratio = demandRatio(protection.monthlyAmount, protection.wealth);
  let chance = 0;
  if (ratio > 1.5) chance += 0.16 + (ratio - 1.5) * 0.3;
  else if (ratio > 1.25) chance += 0.05;
  if (protection.resentment >= 85) chance += 0.18;
  if (protection.wealth <= 8) chance += 0.55;
  return clamp(Number(chance.toFixed(4)), 0, 0.95);
}

/** Via clássica da denúncia: rancor alto e medo baixo. */
function extortionResentmentDenounceChance(protection: ExtortionProtection): number {
  if (protection.broken || protection.resentment < 85 || protection.fear >= 40) return 0;
  const info = EXTORTION_PERSONALITIES[protection.personality];
  const base = 0.1 + (protection.resentment - 85) * 0.01;
  return base + Math.max(0, info.policeModifier);
}

/** Via da tensão crítica: a partir de oitenta, crescente até cem. */
function extortionTensionDenounceChance(protection: ExtortionProtection): number {
  if (protection.broken) return 0;
  const tension = extortionTension(protection);
  if (tension < 80) return 0;
  const info = EXTORTION_PERSONALITIES[protection.personality];
  return 0.08 + (tension - 80) * 0.012 + Math.max(0, info.policeModifier) * 0.5;
}

/**
 * Chance de o dono denunciar o jogador nesta rodada. Além da regra clássica
 * (rancor alto e medo baixo), tensão crítica do acordo (oitenta ou mais)
 * também empurra o dono para a polícia, com chance crescente conforme a
 * tensão sobe até cem — mesmo que ele ainda tenha medo do jogador.
 */
export function extortionDenounceChance(protection: ExtortionProtection): number {
  if (protection.broken) return 0;
  const resentmentChance = extortionResentmentDenounceChance(protection);
  const tensionChance = extortionTensionDenounceChance(protection);
  // As duas vias se somam como riscos independentes, sem passar do teto.
  const combined = 1 - (1 - resentmentChance) * (1 - tensionChance);
  return clamp(Number(combined.toFixed(4)), 0, 0.5);
}

export interface ExtortionMonthlyResult {
  protections: ExtortionProtection[];
  payments: Array<{ protection: ExtortionProtection; amount: number }>;
  totalPaid: number;
  brokenNow: ExtortionProtection[];
  denouncedNow: ExtortionProtection[];
  overdueNow: ExtortionProtection[];
}

/**
 * Avança um mês das proteções recorrentes: quem está ativo paga, o medo
 * arrefece aos poucos, o rancor sobe quando o valor é abusivo para a
 * riqueza do comércio, e comércio sufocado pode quebrar ou denunciar.
 */
export function advanceExtortionProtections(
  protections: ExtortionProtection[] | undefined,
  rng: () => number = Math.random
): ExtortionMonthlyResult {
  const payments: ExtortionMonthlyResult['payments'] = [];
  const brokenNow: ExtortionProtection[] = [];
  const denouncedNow: ExtortionProtection[] = [];
  const overdueNow: ExtortionProtection[] = [];

  const nextProtections = (protections ?? []).map((original) => {
    if (original.broken) return { ...original };
    const protection: ExtortionProtection = { ...original };
    const ratio = demandRatio(protection.monthlyAmount, protection.wealth);

    // O medo arrefece com o tempo; o rancor depende do peso do valor cobrado.
    protection.fear = clamp(protection.fear - 3, 0, 100);
    if (ratio > 1.1) {
      protection.resentment = clamp(protection.resentment + Math.round((ratio - 1) * 18), 0, 100);
    } else if (ratio <= 0.8) {
      protection.resentment = clamp(protection.resentment - 4, 0, 100);
    } else {
      protection.resentment = clamp(protection.resentment + 2, 0, 100);
    }
    if (ratio > 1.3) {
      protection.wealth = clamp(protection.wealth - 4, 0, 100);
    } else if (ratio < 0.7) {
      protection.wealth = clamp(protection.wealth + 1, 0, 100);
    }

    if ((protection.overdueRounds ?? 0) > 0) {
      protection.overdueRounds = (protection.overdueRounds ?? 0) + 1;
      protection.resentment = clamp(protection.resentment + 3, 0, 100);
      if (rng() < extortionDenounceChance(protection)) {
        protection.broken = true;
        denouncedNow.push(protection);
      }
      return protection;
    }

    // Ordem da rodada: denúncia clássica, quebra do comércio, atraso do
    // pagamento e só então a denúncia pela tensão crítica — quem quebra ou
    // atrasa primeiro não denuncia na mesma rodada.
    if (rng() < extortionResentmentDenounceChance(protection)) {
      protection.broken = true;
      denouncedNow.push(protection);
      return protection;
    }
    if (rng() < extortionBreakChance(protection)) {
      protection.broken = true;
      brokenNow.push(protection);
      return protection;
    }

    if (rng() < extortionOverdueChance(protection)) {
      protection.overdueRounds = 1;
      overdueNow.push(protection);
      return protection;
    }

    if (rng() < extortionTensionDenounceChance(protection)) {
      protection.broken = true;
      denouncedNow.push(protection);
      return protection;
    }

    protection.monthsPaid = (protection.monthsPaid ?? 0) + 1;
    payments.push({ protection, amount: protection.monthlyAmount });
    return protection;
  });

  return {
    protections: nextProtections,
    payments,
    totalPaid: payments.reduce((sum, payment) => sum + payment.amount, 0),
    brokenNow,
    denouncedNow,
    overdueNow,
  };
}

/** Fala de abertura do jogador na cena de conversa da extorsão. */
export function extortionOpeningLine(businessName: string, amountLabel: string): string {
  return `Seu comércio pode estar em perigo no bairro. Com a proteção da Família, ninguém mexe com o ${businessName}. São ${amountLabel} por rodada e você dorme tranquilo.`;
}

/** Primeira resposta de quem é dono, conforme a personalidade. */
export function extortionOwnerOpeningReply(
  personality: ExtortionOwnerPersonality,
  ownerGender: 'M' | 'F'
): string {
  const dono = ownerGender === 'F' ? 'a dona' : 'o dono';
  const lines: Record<ExtortionOwnerPersonality, string> = {
    medroso: 'Proteção? Eu... eu não quero problema com ninguém. Quanto você disse mesmo?',
    pragmatico: 'Proteção tem custo, eu sei. Me mostra se esse valor fecha para o comércio.',
    teimoso: 'Eu construí esse comércio sem dever nada para ninguém. Não vou pagar para viver em paz.',
    orgulhoso: 'Ninguém entra aqui me dizendo como cuidar do que é meu. Nem você, nem a Família.',
    protegido_por_outra_familia:
      'Você chegou tarde. Já tem gente cuidando daqui, e trocar de lado custa caro.',
    parente_de_policial:
      'Cuidado com o que você está propondo. Minha família tem gente na polícia.',
  };
  void dono;
  return lines[personality];
}

/** Resposta de quem é dono quando recusa um degrau de pressão. */
export function extortionOwnerRefusalReply(
  personality: ExtortionOwnerPersonality,
  pressureLevel: number
): string {
  if (pressureLevel >= 3) {
    return 'Pode bater. Eu não vou pagar. Sai do meu comércio.';
  }
  if (pressureLevel === 2) {
    return 'Você quebrou minha vitrine! Isso não vai ficar assim... mas eu ainda não aceito.';
  }
  const lines: Record<ExtortionOwnerPersonality, string> = {
    medroso: 'Eu não tenho como pagar esse valor. Por favor, entende o meu lado.',
    pragmatico: 'Fiz as contas de cabeça: esse valor não fecha para o comércio.',
    teimoso: 'Não vou pagar nada para ninguém. Pode ir embora.',
    orgulhoso: 'Não me curvo para ameaça nenhuma.',
    protegido_por_outra_familia: 'Já pago proteção para outra Família. Não posso trocar de lado.',
    parente_de_policial: 'Tenho parente na polícia e não tenho medo de chamar ajuda.',
  };
  return lines[personality];
}

/** Fala do jogador em cada tom de conversa que ele pode escolher. */
export function extortionPlayerChoiceLine(
  pressureLevel: number,
  ownerGender: 'M' | 'F',
  amountLabel: string
): string {
  const vocativo = ownerGender === 'F' ? 'minha senhora' : 'meu amigo';
  const lines = [
    `Vamos conversar com calma, ${vocativo}. ${amountLabel} por rodada e ninguém incomoda o comércio.`,
    `O bairro anda perigoso para quem está sem proteção. Eu não queria ver nada acontecer aqui.`,
    'Quebrar a vitrine para mostrar o que acontece com quem fica sem proteção.',
    `Agredir ${ownerGender === 'F' ? 'a dona' : 'o dono'} dentro do próprio comércio.`,
  ];
  return lines[clamp(Math.round(pressureLevel), 0, lines.length - 1)];
}
