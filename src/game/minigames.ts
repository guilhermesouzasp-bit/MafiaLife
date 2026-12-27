import { assetPath } from './assetPath';
import { AvatarConfig, NavTab } from './types';

export interface BookCatalogItem {
  id: string;
  coverKey: 'principe' | 'arte_guerra' | 'capital_sombra' | 'codigo_honra';
  title: string;
  author: string;
  pages: number;
  readingClicks: number;
  category: string;
  intelGain: number;
  accentColor: string;
  spineColor: string;
}

/**
 * 1 clique = 1 página lida (readingClicks === pages) para leitura fluida no livro aberto 2D.
 */
export const BOOKS_CATALOG: BookCatalogItem[] = [
  {
    id: 'o_principe_das_sombras',
    coverKey: 'principe',
    title: 'O Príncipe das Sombras',
    author: 'Niccolò Ferraro',
    pages: 12,
    readingClicks: 12,
    category: 'Estratégia Política',
    intelGain: 2,
    accentColor: '#991B1B',
    spineColor: '#5C1111',
  },
  {
    id: 'arte_do_cerco',
    coverKey: 'arte_guerra',
    title: 'A Arte do Cerco Urbano',
    author: 'Mestre Sun-Tzu',
    pages: 16,
    readingClicks: 16,
    category: 'Tática & Poder',
    intelGain: 3,
    accentColor: '#B45309',
    spineColor: '#27272A',
  },
  {
    id: 'capital_oculto',
    coverKey: 'capital_sombra',
    title: 'O Capital Oculto',
    author: 'Doutor Henrique Vasconcelos',
    pages: 20,
    readingClicks: 20,
    category: 'Finanças & Império',
    intelGain: 3,
    accentColor: '#047857',
    spineColor: '#064E3B',
  },
  {
    id: 'codigo_do_silencio',
    coverKey: 'codigo_honra',
    title: 'O Código do Silêncio',
    author: 'Don Salvatore Conti',
    pages: 24,
    readingClicks: 24,
    category: 'Código da Máfia',
    intelGain: 4,
    accentColor: '#1E3A8A',
    spineColor: '#172554',
  },
];

export const CHILD_BOOKS_CATALOG: BookCatalogItem[] = [
  {
    id: 'o_pequeno_aventureiro',
    coverKey: 'principe',
    title: 'O Pequeno Aventureiro',
    author: 'Monteiro Lobato Júnior',
    pages: 8,
    readingClicks: 8,
    category: 'Livro Infantil',
    intelGain: 2,
    accentColor: '#2563EB',
    spineColor: '#1E3A8A',
  },
  {
    id: 'fabulas_da_floresta',
    coverKey: 'arte_guerra',
    title: 'Fábulas da Floresta Encantada',
    author: 'Tia Helena',
    pages: 10,
    readingClicks: 10,
    category: 'Livro Infantil',
    intelGain: 2,
    accentColor: '#059669',
    spineColor: '#064E3B',
  },
  {
    id: 'misterio_da_casa_da_arvore',
    coverKey: 'capital_sombra',
    title: 'O Mistério da Casa na Árvore',
    author: 'Carlos Drummond Neto',
    pages: 12,
    readingClicks: 12,
    category: 'Livro Infantil',
    intelGain: 3,
    accentColor: '#D97706',
    spineColor: '#78350F',
  },
  {
    id: 'contos_do_menino_esperto',
    coverKey: 'codigo_honra',
    title: 'Contos do Menino Esperto',
    author: 'Clarice Prado',
    pages: 14,
    readingClicks: 14,
    category: 'Livro Infantil',
    intelGain: 3,
    accentColor: '#7C3AED',
    spineColor: '#4C1D95',
  },
];

export const MIN_READING_AGE = 4;

export function isReadingUnlockedForAge(age: number): boolean {
  return age >= MIN_READING_AGE;
}

export function getBooksForAge(age: number): BookCatalogItem[] {
  if (!isReadingUnlockedForAge(age)) return [];
  return age < 12 ? CHILD_BOOKS_CATALOG : BOOKS_CATALOG;
}

export const GYM_TARGET_REPS = 10;

export const ADULT_ONLY_TABS: ReadonlySet<NavTab> = new Set<NavTab>([
  'organizacao',
  'negocios',
  'patrimonio',
  'territorios',
]);

/**
 * Returns whether a navigation menu item should be visible for the character's current age.
 * Options requiring Mafia membership or age 18+ are hidden for minors (< 18).
 * Loja becomes visible at age 17 when the clothing store and wardrobe customization unlock.
 * Polícia is hidden until age 14 when teen crimes become possible.
 */
export function isNavTabVisibleForAge(tab: NavTab, age: number): boolean {
  if (tab === 'atividades') {
    return true;
  }
  if (tab === 'loja') {
    return age >= 17;
  }
  if (ADULT_ONLY_TABS.has(tab)) {
    return age >= 18;
  }
  if (tab === 'policia') {
    return age >= 14;
  }
  return true;
}

/**
 * Properties and vehicles only appear for sale once launched in their specific year.
 */
export function isAssetLaunchedInYear(yearBuilt: number, currentYear: number): boolean {
  return yearBuilt <= currentYear;
}

export function getBookById(bookId: string): BookCatalogItem | undefined {
  return (
    BOOKS_CATALOG.find((b) => b.id === bookId) ||
    CHILD_BOOKS_CATALOG.find((b) => b.id === bookId)
  );
}

/**
 * Maps clicks read (0..book.pages) to the currently displayed page (1..book.pages),
 * advancing strictly 1 page per click.
 */
export function getBookDisplayedPage(book: BookCatalogItem, pagesRead: number): number {
  const clamped = Math.max(0, Math.min(book.pages, Math.round(pagesRead)));
  if (clamped >= book.pages) return book.pages;
  return clamped + 1;
}

export function calculateBookIntelGain(book: BookCatalogItem): number {
  return Math.max(1, Math.min(4, Math.round(book.intelGain)));
}

export interface BenchPressHitResult {
  quality: 'perfect' | 'good' | 'weak';
  score: number;
  label: string;
}

/**
 * Evaluates where the oscillating power bar (0..100) landed when the player pushed the barbell.
 */
/**
 * Lado de onde o ritmo do supino parte em cada repetição: alterna a cada
 * acionamento/acertar (repetição par parte da esquerda, ímpar da direita).
 */
export function benchPressStartsFromRight(completedReps: number): boolean {
  return Math.abs(Math.trunc(completedReps)) % 2 === 1;
}

/**
 * Posição (2..98) do indicador do ritmo do supino no instante dado,
 * espelhada quando a repetição parte do lado direito.
 */
export function getBenchPressBarPosition(
  elapsedMs: number,
  cycleMs: number,
  startsFromRight: boolean
): number {
  const safeCycle = Math.max(1, cycleMs);
  const phase = (((elapsedMs % safeCycle) + safeCycle) % safeCycle) / safeCycle;
  const fromLeft = phase <= 0.5 ? 2 + phase * 2 * 96 : 2 + (2 - phase * 2) * 96;
  return startsFromRight ? 100 - fromLeft : fromLeft;
}

export function evaluateBenchPressHit(barPosition: number): BenchPressHitResult {
  const pos = Math.max(0, Math.min(100, barPosition));
  if (pos >= 36 && pos <= 64) {
    return { quality: 'perfect', score: 100, label: 'Execução Perfeita!' };
  }
  if (pos >= 20 && pos <= 80) {
    return { quality: 'good', score: 65, label: 'Boa Repetição!' };
  }
  return { quality: 'weak', score: 30, label: 'Pegada Irregular' };
}

/**
 * Converts completed bench press reps and total score into a Saúde gain (0..4).
 */
export function calculateGymHealthGain(
  totalScore: number,
  completedReps: number,
  targetReps: number = GYM_TARGET_REPS
): number {
  if (completedReps < targetReps || targetReps <= 0) {
    return 0;
  }
  const avgScore = totalScore / completedReps;
  if (avgScore >= 82) return 4;
  if (avgScore >= 62) return 3;
  if (avgScore >= 40) return 2;
  return 1;
}

export function getGymRatingLabel(gain: number): string {
  if (gain >= 4) return 'Treino Lendário';
  if (gain === 3) return 'Treino Intenso';
  if (gain === 2) return 'Bom Treino';
  if (gain === 1) return 'Treino Leve';
  return 'Treino Incompleto';
}

export interface GymStrengthInfo {
  score: number;
  level: number;
  /** Quantidade de barras/anilhas de peso em cada lado da barra (inicia com 1 em cada lado no Nível 1) */
  platesPerSide: number;
  weightKg: number;
  nextLevelScore: number | null;
  title: string;
}

/**
 * Calcula o nível de força e a quantidade de barras/anilhas de peso em cada lado do supino.
 * Inicia no Nível 1 com 1 barra de peso em cada lado (platesPerSide = 1),
 * acrescentando +1 barra de peso por lado a cada novo nível conquistado.
 */
export const MAX_STRENGTH_SCORE = 320;

export function getGymStrengthInfo(rawScore: number = 0): GymStrengthInfo {
  const score = Math.max(0, Math.min(MAX_STRENGTH_SCORE, Math.round(rawScore || 0)));
  if (score >= MAX_STRENGTH_SCORE) {
    return {
      score,
      level: 5,
      platesPerSide: 5,
      weightKg: 140,
      nextLevelScore: null,
      title: 'Força Bruta (Nível Máximo)',
    };
  }
  if (score >= 200) {
    return {
      score,
      level: 4,
      platesPerSide: 4,
      weightKg: 115,
      nextLevelScore: 320,
      title: 'Peso-Pesado',
    };
  }
  if (score >= 110) {
    return {
      score,
      level: 3,
      platesPerSide: 3,
      weightKg: 90,
      nextLevelScore: 200,
      title: 'Atleta Avançado',
    };
  }
  if (score >= 45) {
    return {
      score,
      level: 2,
      platesPerSide: 2,
      weightKg: 65,
      nextLevelScore: 110,
      title: 'Intermediário',
    };
  }
  return {
    score,
    level: 1,
    platesPerSide: 1,
    weightKg: 40,
    nextLevelScore: 45,
    title: 'Iniciante',
  };
}

/**
 * Calcula quantos pontos de força o jogador ganha ao concluir uma sessão de supino.
 */
export function calculateGymStrengthGain(healthGain: number, perfectReps: number = 0): number {
  const clampedGain = Math.max(1, Math.min(4, Math.round(healthGain)));
  const bonus = Math.max(0, Math.min(3, Math.floor((perfectReps || 0) / 3)));
  return clampedGain + bonus;
}

/**
 * Fator normalizado de muscularidade dos braços (0 = iniciante bem fino, 1 = força máxima musculosa).
 */
export function getArmMuscleFactor(rawScore: number = 0): number {
  const clamped = Math.max(0, Math.min(MAX_STRENGTH_SCORE, Number.isFinite(rawScore) ? rawScore : 0));
  return clamped / MAX_STRENGTH_SCORE;
}

/**
 * Versão baseada no nível de força (1..5) para telas que só recebem o nível do jogador.
 */
export function getArmMuscleFactorForLevel(level: number = 1): number {
  const clamped = Math.max(1, Math.min(5, Math.round(Number.isFinite(level) ? level : 1)));
  return (clamped - 1) / 4;
}

export interface DiceBetResult {
  chosenNumber: number;
  rolledNumber: number;
  won: boolean;
  stake: number;
  /** Retorno total recebido em caso de vitória (2x o valor apostado) */
  totalReturn: number;
  /** Lucro líquido (+stake na vitória, -stake na derrota) */
  netDelta: number;
}

/**
 * Resolve uma rodada do minigame de dados (1 a 6).
 * Se o jogador acertar o número que o dado cair, ganha o dobro do que apostou (2x o valor apostado).
 */
export function resolveDiceBet(
  stake: number,
  chosenNumber: number,
  rolledNumberOrRng: number | (() => number) = Math.random
): DiceBetResult {
  const cleanStake = Math.max(100, Math.round(stake));
  const cleanChoice = Math.max(1, Math.min(6, Math.round(chosenNumber)));
  const rolledNumber =
    typeof rolledNumberOrRng === 'number'
      ? Math.max(1, Math.min(6, Math.round(rolledNumberOrRng)))
      : 1 + Math.floor(rolledNumberOrRng() * 6);
  const won = rolledNumber === cleanChoice;
  return {
    chosenNumber: cleanChoice,
    rolledNumber,
    won,
    stake: cleanStake,
    totalReturn: won ? cleanStake * 2 : 0,
    netDelta: won ? cleanStake : -cleanStake,
  };
}

// ---------------------------------------------------------------------------
// 1. Minigame "Arrombar Cofre" (3 pinos de precisão)
// ---------------------------------------------------------------------------

export interface SafePinHitResult {
  hit: boolean;
  perfect: boolean;
  distance: number;
}

export const SAFE_CRACK_DURATION_SEC = 6;
export const SAFE_CRACK_PIN_BONUS_SEC = 5;

export interface SafeCrackSummary {
  pinsUnlocked: number;
  perfectPins: number;
  totalPins: number;
  payoutMultiplier: number;
  suspicionMultiplier: number;
  grade: 'mestre' | 'limpo' | 'arriscado' | 'alarme';
  summaryText: string;
  caughtByPolice?: boolean;
}

export function evaluateSafeCrackPin(
  dialPosition: number,
  targetCenter: number,
  targetHalfWidth: number
): SafePinHitResult {
  const pos = Math.max(0, Math.min(100, dialPosition));
  const center = Math.max(5, Math.min(95, targetCenter));
  const half = Math.max(4, Math.min(25, targetHalfWidth));
  const distance = Math.abs(pos - center);
  const perfect = distance <= Math.max(2.5, half * 0.35);
  const hit = distance <= half;
  return { hit, perfect, distance: Number(distance.toFixed(1)) };
}

export function summarizeSafeCrack(
  pinsUnlocked: number,
  perfectPins: number,
  totalPins: number = 3,
  caughtByPolice: boolean = false
): SafeCrackSummary {
  const unlocked = Math.max(0, Math.min(totalPins, Math.round(pinsUnlocked)));
  const perfect = Math.max(0, Math.min(unlocked, Math.round(perfectPins)));

  if (caughtByPolice) {
    return {
      pinsUnlocked: unlocked,
      perfectPins: perfect,
      totalPins,
      payoutMultiplier: 0,
      suspicionMultiplier: 1.5,
      grade: 'alarme',
      summaryText: 'O tempo de 6 segundos esgotou! A patrulha cercou o cofre e prendeu você em flagrante.',
      caughtByPolice: true,
    };
  }

  if (unlocked >= totalPins && perfect >= 2) {
    return {
      pinsUnlocked: unlocked,
      perfectPins: perfect,
      totalPins,
      payoutMultiplier: 1.55,
      suspicionMultiplier: 0.55,
      grade: 'mestre',
      summaryText: 'Abertura silenciosa de mestre! Lucro ampliado e quase nenhum rastro deixado.',
      caughtByPolice: false,
    };
  }
  if (unlocked >= totalPins) {
    return {
      pinsUnlocked: unlocked,
      perfectPins: perfect,
      totalPins,
      payoutMultiplier: 1.35,
      suspicionMultiplier: 0.72,
      grade: 'limpo',
      summaryText: 'Cofre destravado com precisão. Retorno maior e risco policial reduzido.',
      caughtByPolice: false,
    };
  }
  if (unlocked >= Math.max(1, totalPins - 1)) {
    return {
      pinsUnlocked: unlocked,
      perfectPins: perfect,
      totalPins,
      payoutMultiplier: 1.05,
      suspicionMultiplier: 1.0,
      grade: 'arriscado',
      summaryText: 'Você forçou o último pino na pressa, levando o valor padrão sob atenção moderada.',
      caughtByPolice: false,
    };
  }
  return {
    pinsUnlocked: unlocked,
    perfectPins: perfect,
    totalPins,
    payoutMultiplier: 0.75,
    suspicionMultiplier: 1.3,
    grade: 'alarme',
    summaryText: 'A tranca travou e fez ruído. Você saiu rápido com menos lucro e mais exposição.',
    caughtByPolice: false,
  };
}

// ---------------------------------------------------------------------------
// 2. Minigame "Negociar Carregamento" (4 rodadas difíceis no cais)
// ---------------------------------------------------------------------------

export type NegotiationTactic = 'pressure' | 'balanced' | 'diplomacy';

export interface NegotiationRoundResult {
  newMultiplier: number;
  newPatience: number;
  dealBroken: boolean;
  feedback: string;
}

export function evaluateNegotiationRound(
  currentMultiplier: number,
  currentPatience: number,
  tactic: NegotiationTactic,
  rng: () => number = Math.random,
  lastTactic: NegotiationTactic | null = null
): NegotiationRoundResult {
  const roll = rng();
  const repeated = lastTactic !== null && lastTactic === tactic;
  let mult = currentMultiplier;
  let patience = currentPatience;
  let feedback = '';

  if (tactic === 'pressure') {
    const successCutoff = repeated ? 0.30 : 0.46;
    const partialCutoff = repeated ? 0.56 : 0.72;
    if (patience >= 55 && roll < successCutoff) {
      mult = Math.min(1.65, Number((mult + (repeated ? 0.12 : 0.2)).toFixed(2)));
      patience = Math.max(0, patience - (repeated ? 44 : 34));
      feedback = repeated
        ? 'Você insistiu na intimidação. O corretor cedeu pouco e ficou à beira de encerrar o trato.'
        : 'O corretor cedeu sob forte pressão, mas a tensão no cais disparou.';
    } else if (roll < partialCutoff) {
      mult = Math.min(1.65, Number((mult + (repeated ? 0.03 : 0.07)).toFixed(2)));
      patience = Math.max(0, patience - (repeated ? 50 : 42));
      feedback = 'A cobrança agressiva arrancou margem mínima e drenou quase toda a paciência.';
    } else {
      mult = Math.max(0.7, Number((mult - 0.08).toFixed(2)));
      patience = Math.max(0, patience - 54);
      feedback = 'O intermediário retrucou a ameaça, cortou parte da comissão e ameaçou cancelar o lote.';
    }
  } else if (tactic === 'balanced') {
    const successCutoff = repeated ? 0.52 : 0.75;
    if (roll < successCutoff) {
      mult = Math.min(1.65, Number((mult + (repeated ? 0.06 : 0.10)).toFixed(2)));
      patience = Math.max(0, Math.min(100, patience - (repeated ? 26 : 18)));
      feedback = repeated
        ? 'O corretor percebeu seu padrão e exigiu concessões: ganho menor e desgaste maior.'
        : 'Proposta firme e calculada: você avançou na margem, mas o corretor endureceu o tom.';
    } else {
      mult = Math.min(1.65, Number((mult + 0.02).toFixed(2)));
      patience = Math.max(0, Math.min(100, patience - (repeated ? 32 : 25)));
      feedback = 'O corretor contestou seus números e quase não cedeu margem nesta rodada.';
    }
  } else {
    if (repeated) {
      patience = Math.min(100, patience + 4);
      feedback = 'Excesso de diplomacia soou como fraqueza: quase nenhuma paciência recuperada e zero avanço na margem.';
    } else {
      mult = Math.min(1.65, Number((mult + 0.03).toFixed(2)));
      patience = Math.min(100, patience + 11);
      feedback = 'Você cedeu garantias de entrega, recuperando parte da calma do comprador.';
    }
  }

  const dealBroken = patience <= 10;
  if (dealBroken) {
    mult = Math.max(0.65, Number((mult - 0.35).toFixed(2)));
    feedback = 'A paciência do corretor rompeu! Você teve que liquidar a carga com prejuízo às pressas.';
  }

  return {
    newMultiplier: Number(mult.toFixed(2)),
    newPatience: Math.round(patience),
    dealBroken,
    feedback,
  };
}

// ---------------------------------------------------------------------------
// 3. Minigame "Escapar da Batida" (4 etapas de fuga nas ruas)
// ---------------------------------------------------------------------------

export type EscapeRouteKind = 'alley' | 'avenue' | 'warehouse';

export interface EscapeStepResult {
  evaded: boolean;
  blockedRoute: EscapeRouteKind;
  routeLabel: string;
  feedback: string;
}

export const ESCAPE_ROUTE_LABELS: Record<EscapeRouteKind, string> = {
  alley: 'Beco Estreito',
  avenue: 'Avenida Movimentada',
  warehouse: 'Galpão do Porto',
};

export function evaluateEscapeRoute(
  chosen: EscapeRouteKind,
  patrolHintRoute: EscapeRouteKind,
  rng: () => number = Math.random
): EscapeStepResult {
  const routes: EscapeRouteKind[] = ['alley', 'avenue', 'warehouse'];
  // O informe de rádio acerta 75% das vezes qual rota tem o cerco policial.
  const otherRoutes = routes.filter((r) => r !== patrolHintRoute);
  const blockedRoute: EscapeRouteKind =
    rng() < 0.75
      ? patrolHintRoute
      : otherRoutes[Math.floor(rng() * otherRoutes.length)] || patrolHintRoute;

  const evaded = chosen !== blockedRoute;
  return {
    evaded,
    blockedRoute,
    routeLabel: ESCAPE_ROUTE_LABELS[chosen],
    feedback: evaded
      ? `Você cortou por ${ESCAPE_ROUTE_LABELS[chosen]} enquanto as viaturas cercavam ${ESCAPE_ROUTE_LABELS[blockedRoute]}.`
      : `Cerco armado em ${ESCAPE_ROUTE_LABELS[chosen]}! Você precisou forçar passagem sob olhar da patrulha.`,
  };
}

// ---------------------------------------------------------------------------
// 4. Minigame "Oficina Prisional" (Picareta 2D quebrando pedras)
// ---------------------------------------------------------------------------

export const PRISON_WORKSHOP_TARGET_ROCKS = 3;
export const PRISON_WORKSHOP_ROCK_HP = 4;

export interface PrisonRockStrikeResult {
  newHp: number;
  damage: number;
  broken: boolean;
  isCritical: boolean;
  feedback: string;
}

export function evaluatePrisonRockStrike(
  currentHp: number,
  isSweetSpot: boolean
): PrisonRockStrikeResult {
  const hp = Math.max(0, Math.round(currentHp));
  const damage = isSweetSpot ? 2 : 1;
  const newHp = Math.max(0, hp - damage);
  const broken = newHp === 0;
  return {
    newHp,
    damage,
    broken,
    isCritical: isSweetSpot,
    feedback: broken
      ? isSweetSpot
        ? 'Golpe certeiro! A rocha rachou ao meio!'
        : 'Pedra quebrada com sucesso!'
      : isSweetSpot
      ? 'Impacto perfeito na fissura! (-2)'
      : 'Boa picaretada na pedra! (-1)',
  };
}

export interface PrisonWorkshopSummary {
  stonesBroken: number;
  perfectStrikes: number;
  monthsReduced: number;
  cashEarned: number;
  goodBehaviorGain: number;
  paroleBonusGain: number;
  ratingLabel: string;
}

export function summarizePrisonWorkshop(
  stonesBroken: number,
  perfectStrikes: number,
  targetRocks: number = PRISON_WORKSHOP_TARGET_ROCKS
): PrisonWorkshopSummary {
  const stones = Math.max(0, Math.min(targetRocks, Math.round(stonesBroken)));
  const perfects = Math.max(0, Math.round(perfectStrikes));
  if (stones >= targetRocks && perfects >= 3) {
    return {
      stonesBroken: stones,
      perfectStrikes: perfects,
      monthsReduced: 2,
      cashEarned: 450,
      goodBehaviorGain: 12,
      paroleBonusGain: 5,
      ratingLabel: 'Turno Exemplar na Pedreira',
    };
  }
  if (stones >= targetRocks) {
    return {
      stonesBroken: stones,
      perfectStrikes: perfects,
      monthsReduced: 1,
      cashEarned: 300,
      goodBehaviorGain: 9,
      paroleBonusGain: 4,
      ratingLabel: 'Cota Completa na Oficina',
    };
  }
  return {
    stonesBroken: stones,
    perfectStrikes: perfects,
    monthsReduced: 1,
    cashEarned: 150,
    goodBehaviorGain: 5,
    paroleBonusGain: 2,
    ratingLabel: 'Turno Parcial',
  };
}

// ---------------------------------------------------------------------------
// 5. Minigame "Dar Comida aos Presos" (Concha + Bandeja com Prato 2D)
// ---------------------------------------------------------------------------

export const PRISON_CAFETERIA_TARGET_PLATES = 4;

export interface PrisonCafeteriaSummary {
  servedPlates: number;
  targetPlates: number;
  spills: number;
  monthsReduced: number;
  goodBehaviorGain: number;
  respectGain: number;
  paroleBonusGain: number;
  ratingLabel: string;
}

export function summarizePrisonCafeteria(
  servedPlates: number,
  targetPlates: number = PRISON_CAFETERIA_TARGET_PLATES,
  spills: number = 0
): PrisonCafeteriaSummary {
  const served = Math.max(0, Math.min(targetPlates, Math.round(servedPlates)));
  const cleanSpills = Math.max(0, Math.round(spills));
  if (served >= targetPlates && cleanSpills === 0) {
    return {
      servedPlates: served,
      targetPlates,
      spills: cleanSpills,
      monthsReduced: 2,
      goodBehaviorGain: 11,
      respectGain: 6,
      paroleBonusGain: 4,
      ratingLabel: 'Serviço Impecável no Refeitório',
    };
  }
  if (served >= targetPlates) {
    return {
      servedPlates: served,
      targetPlates,
      spills: cleanSpills,
      monthsReduced: 1,
      goodBehaviorGain: 8,
      respectGain: 4,
      paroleBonusGain: 3,
      ratingLabel: 'Fila Atendida com Ordem',
    };
  }
  return {
    servedPlates: served,
    targetPlates,
    spills: cleanSpills,
    monthsReduced: 1,
    goodBehaviorGain: 5,
    respectGain: 2,
    paroleBonusGain: 2,
    ratingLabel: 'Turno Encerrado no Refeitório',
  };
}

// ---------------------------------------------------------------------------
// 6. Minigames de Operação por Patente (Associado, Soldado, Caporegime, Conselheiro, Chefe)
// ---------------------------------------------------------------------------

export interface OperationMinigameOutcome {
  payoutMultiplier: number;
  suspicionMultiplier: number;
  gradeLabel: string;
  summaryText: string;
}

// 6A) Associado / Escolta — Desvio de Patrulha 2D (3 setores de rua)
export type StreetLaneId = 'beco' | 'avenida' | 'cais';

export const STREET_LANE_LABELS: Record<StreetLaneId, string> = {
  beco: 'Beco dos Fundos',
  avenida: 'Avenida Central',
  cais: 'Viela do Cais',
};

export interface StreetPatrolStepResult {
  evaded: boolean;
  patrolLane: StreetLaneId;
  feedback: string;
}

export function evaluateStreetPatrolStep(
  chosenLane: StreetLaneId,
  radarHintLane: StreetLaneId,
  rng: () => number = Math.random
): StreetPatrolStepResult {
  const lanes: StreetLaneId[] = ['beco', 'avenida', 'cais'];
  const others = lanes.filter((l) => l !== radarHintLane);
  const patrolLane: StreetLaneId =
    rng() < 0.8 ? radarHintLane : others[Math.floor(rng() * others.length)] || radarHintLane;
  const evaded = chosenLane !== patrolLane;
  return {
    evaded,
    patrolLane,
    feedback: evaded
      ? `Passagem limpa por ${STREET_LANE_LABELS[chosenLane]} enquanto a patrulha rondava ${STREET_LANE_LABELS[patrolLane]}.`
      : `Farol de viatura em ${STREET_LANE_LABELS[chosenLane]}! Você escapou às pressas deixando rastros.`,
  };
}

export function summarizeStreetPatrol(
  cleanSteps: number,
  totalSteps: number = 3
): OperationMinigameOutcome {
  const clean = Math.max(0, Math.min(totalSteps, Math.round(cleanSteps)));
  if (clean >= totalSteps) {
    return {
      payoutMultiplier: 1.5,
      suspicionMultiplier: 0.6,
      gradeLabel: 'Sombra das Ruas',
      summaryText: 'Todas as rotas cumpridas sem despertar atenção policial. Lucro máximo e rastro mínimo.',
    };
  }
  if (clean >= totalSteps - 1) {
    return {
      payoutMultiplier: 1.22,
      suspicionMultiplier: 0.82,
      gradeLabel: 'Serviço Discreto',
      summaryText: 'Quase todo o percurso foi limpo — a família reconheceu sua agilidade.',
    };
  }
  if (clean >= 1) {
    return {
      payoutMultiplier: 0.98,
      suspicionMultiplier: 1.05,
      gradeLabel: 'Percurso Tenso',
      summaryText: 'As rondas atrapalharam o ritmo, garantindo apenas o retorno padrão.',
    };
  }
  return {
    payoutMultiplier: 0.75,
    suspicionMultiplier: 1.32,
    gradeLabel: 'Rota Queimada',
    summaryText: 'Várias viaturas cruzaram seu caminho — retorno reduzido e maior exposição.',
  };
}

// 6B) Soldado — Mira & Impacto 2D (3 alvos de precisão)
export interface TacticalStrikeHit {
  zone: 'bullseye' | 'hit' | 'miss';
  distance: number;
  feedback: string;
}

export function evaluateTacticalStrike(
  reticlePos: number,
  targetCenter: number,
  targetHalfWidth: number
): TacticalStrikeHit {
  const pos = Math.max(0, Math.min(100, reticlePos));
  const center = Math.max(10, Math.min(90, targetCenter));
  const half = Math.max(6, Math.min(22, targetHalfWidth));
  const distance = Math.abs(pos - center);
  if (distance <= Math.max(3, half * 0.38)) {
    return {
      zone: 'bullseye',
      distance: Number(distance.toFixed(1)),
      feedback: 'Acerto cirúrgico no centro! Controle absoluto do terreno.',
    };
  }
  if (distance <= half) {
    return {
      zone: 'hit',
      distance: Number(distance.toFixed(1)),
      feedback: 'Execução firme dentro da janela tática.',
    };
  }
  return {
    zone: 'miss',
    distance: Number(distance.toFixed(1)),
    feedback: 'Desvio no tempo da ação — barulho desnecessário no local.',
  };
}

export function summarizeTacticalStrike(
  hits: number,
  bullseyes: number,
  totalShots: number = 3
): OperationMinigameOutcome {
  const cleanHits = Math.max(0, Math.min(totalShots, Math.round(hits)));
  const cleanBull = Math.max(0, Math.min(cleanHits, Math.round(bullseyes)));
  if (cleanHits >= totalShots && cleanBull >= 2) {
    return {
      payoutMultiplier: 1.55,
      suspicionMultiplier: 0.58,
      gradeLabel: 'Execução Impecável',
      summaryText: 'Precisão letal em todas as etapas — bônus máximo da operação e rastro quase nulo.',
    };
  }
  if (cleanHits >= totalShots) {
    return {
      payoutMultiplier: 1.32,
      suspicionMultiplier: 0.76,
      gradeLabel: 'Ação Limpa',
      summaryText: 'Todos os objetivos cumpridos com eficiência tática.',
    };
  }
  if (cleanHits >= 2) {
    return {
      payoutMultiplier: 1.05,
      suspicionMultiplier: 1.0,
      gradeLabel: 'Cumprido sob Pressão',
      summaryText: 'Um desvio custou tempo, mas o objetivo principal foi fechado.',
    };
  }
  return {
    payoutMultiplier: 0.76,
    suspicionMultiplier: 1.3,
    gradeLabel: 'Operação Ruidosa',
    summaryText: 'Falhas na mira atraíram atenção e reduziram o rendimento da ação.',
  };
}

// 6C) Caporegime — Comando de Equipe 2D (3 especialistas x 3 frentes)
export type CrewSpecialty = 'forca' | 'furtividade' | 'logistica';

export interface CrewSpecialistDef {
  id: CrewSpecialty;
  codename: string;
  roleLabel: string;
}

export const CREW_SPECIALISTS: CrewSpecialistDef[] = [
  { id: 'forca', codename: 'Bruto', roleLabel: 'Força & Choque' },
  { id: 'furtividade', codename: 'Sombra', roleLabel: 'Furtividade' },
  { id: 'logistica', codename: 'Operador', roleLabel: 'Logística & Carga' },
];

export interface CrewSectorTask {
  id: string;
  label: string;
  required: CrewSpecialty;
  hint: string;
}

export const CREW_SECTOR_TASKS: CrewSectorTask[] = [
  { id: 'vanguarda', label: 'Vanguarda', required: 'forca', hint: 'Romper bloqueio armado' },
  { id: 'infiltracao', label: 'Acesso Silencioso', required: 'furtividade', hint: 'Desativar vigias e alarmes' },
  { id: 'escoamento', label: 'Escoamento', required: 'logistica', hint: 'Retirar malotes e cargas' },
];

export function evaluateCrewDispatch(
  assignments: Record<string, CrewSpecialty | null>,
  sectors: CrewSectorTask[] = CREW_SECTOR_TASKS
): { matchedCount: number; totalSectors: number; summary: OperationMinigameOutcome } {
  let matched = 0;
  for (const sector of sectors) {
    if (assignments[sector.id] === sector.required) {
      matched += 1;
    }
  }
  return {
    matchedCount: matched,
    totalSectors: sectors.length,
    summary: summarizeCrewDispatch(matched, sectors.length),
  };
}

export function summarizeCrewDispatch(
  matchedCount: number,
  totalSectors: number = 3
): OperationMinigameOutcome {
  const matched = Math.max(0, Math.min(totalSectors, Math.round(matchedCount)));
  if (matched >= totalSectors) {
    return {
      payoutMultiplier: 1.6,
      suspicionMultiplier: 0.55,
      gradeLabel: 'Sintonia Perfeita da Equipe',
      summaryText: 'Cada soldado atuou em sua especialidade — execução limpa e lucro elevado.',
    };
  }
  if (matched >= 1) {
    return {
      payoutMultiplier: 1.12,
      suspicionMultiplier: 0.92,
      gradeLabel: 'Coordenação Parcial',
      summaryText: 'Parte da equipe operou fora de posição, mantendo retorno estável.',
    };
  }
  return {
    payoutMultiplier: 0.8,
    suspicionMultiplier: 1.25,
    gradeLabel: 'Equipe Desalinhada',
    summaryText: 'A distribuição equivocada atrasou a operação e aumentou a exposição.',
  };
}

// 6D) Conselheiro / Subchefe Cúpula — Engenharia Financeira & Dossiê 2D (3 rodadas)
export type LedgerStrategy = 'offshore' | 'pulverizado' | 'blindagem';

export interface LedgerRoundResult {
  newMultiplier: number;
  newAuditRisk: number;
  frozen: boolean;
  feedback: string;
}

export function evaluateLedgerMove(
  currentMultiplier: number,
  currentAuditRisk: number,
  strategy: LedgerStrategy
): LedgerRoundResult {
  let mult = currentMultiplier;
  let risk = currentAuditRisk;
  let feedback = '';

  if (strategy === 'offshore') {
    mult = Math.min(1.65, Number((mult + 0.24).toFixed(2)));
    risk = Math.min(100, risk + 32);
    feedback = 'Remessa offshore ampliou fortemente o ganho, elevando o alerta da Receita.';
  } else if (strategy === 'pulverizado') {
    mult = Math.min(1.65, Number((mult + 0.14).toFixed(2)));
    risk = Math.min(100, risk + 15);
    feedback = 'Distribuição pulverizada manteve bom rendimento com risco sob controle.';
  } else {
    mult = Math.min(1.65, Number((mult + 0.06).toFixed(2)));
    risk = Math.max(0, risk - 22);
    feedback = 'Blindagem jurídica e empresas de fachada apagaram rastros do dossiê.';
  }

  const frozen = risk >= 100;
  if (frozen) {
    mult = Math.max(0.72, Number((mult - 0.36).toFixed(2)));
    feedback = 'A auditoria detectou movimentação atípica! Foi preciso redirecionar às pressas.';
  }

  return {
    newMultiplier: Number(mult.toFixed(2)),
    newAuditRisk: Math.round(risk),
    frozen,
    feedback,
  };
}

export function summarizeConsigliereLedger(
  multiplier: number,
  auditRisk: number,
  frozen: boolean
): OperationMinigameOutcome {
  if (frozen) {
    return {
      payoutMultiplier: Math.max(0.72, Number(multiplier.toFixed(2))),
      suspicionMultiplier: 1.3,
      gradeLabel: 'Auditoria Acionada',
      summaryText: 'O alerta fiscal reduziu a margem e deixou rastros nos tribunais.',
    };
  }
  const cleanMult = Math.max(0.85, Math.min(1.65, Number(multiplier.toFixed(2))));
  const susp = auditRisk <= 35 ? 0.58 : auditRisk <= 65 ? 0.8 : 1.02;
  return {
    payoutMultiplier: cleanMult,
    suspicionMultiplier: susp,
    gradeLabel: cleanMult >= 1.4 ? 'Engenharia de Mestre' : 'Dossiê Equilibrado',
    summaryText:
      auditRisk <= 45
        ? 'Contas fechadas com blindagem exemplar e excelente margem líquida.'
        : 'Boa margem conquistada mantendo os auditores afastados da cúpula.',
  };
}

// 6E) Chefe — Sala de Guerra & Ordens Soberanas 2D (3 distritos)
export type BossDecreeKind = 'ofensiva' | 'pacto' | 'omerta';

export interface BossDistrictOrder {
  id: string;
  districtName: string;
  crisisLabel: string;
  idealDecree: BossDecreeKind;
}

export const BOSS_DISTRICT_SCENARIOS: BossDistrictOrder[] = [
  {
    id: 'porto',
    districtName: 'Zona Portuária',
    crisisLabel: 'Sindicato rival bloqueando docas',
    idealDecree: 'ofensiva',
  },
  {
    id: 'centro',
    districtName: 'Centro Financeiro',
    crisisLabel: 'Cúpulas exigindo partilha de rotas',
    idealDecree: 'pacto',
  },
  {
    id: 'reduto',
    districtName: 'Reduto Interno',
    crisisLabel: 'Rumores de delação entre capos',
    idealDecree: 'omerta',
  },
];

export function evaluateBossDirective(
  chosenDecree: BossDecreeKind,
  scenario: BossDistrictOrder
): { optimal: boolean; feedback: string } {
  const optimal = chosenDecree === scenario.idealDecree;
  if (optimal) {
    return {
      optimal: true,
      feedback: `Decreto certeiro em ${scenario.districtName}: sua autoridade foi imposta sem brechas.`,
    };
  }
  return {
    optimal: false,
    feedback: `Ordem executada em ${scenario.districtName}, mas gerou atrito extra na região.`,
  };
}

export function summarizeBossCommand(
  optimalOrders: number,
  totalOrders: number = 3
): OperationMinigameOutcome {
  const hits = Math.max(0, Math.min(totalOrders, Math.round(optimalOrders)));
  if (hits >= totalOrders) {
    return {
      payoutMultiplier: 1.65,
      suspicionMultiplier: 0.55,
      gradeLabel: 'Soberania Absoluta',
      summaryText: 'Todos os decretos dobraram rivais e blindaram o império com lucro máximo.',
    };
  }
  if (hits >= 2) {
    return {
      payoutMultiplier: 1.32,
      suspicionMultiplier: 0.78,
      gradeLabel: 'Mão Firme na Cúpula',
      summaryText: 'A família consolidou o controle da maioria dos setores com ganho elevado.',
    };
  }
  if (hits >= 1) {
    return {
      payoutMultiplier: 1.04,
      suspicionMultiplier: 1.0,
      gradeLabel: 'Domínio Contestado',
      summaryText: 'A ordem foi mantida, mas sem margem extra nas negociações.',
    };
  }
  return {
    payoutMultiplier: 0.78,
    suspicionMultiplier: 1.28,
    gradeLabel: 'Tensão na Mesa',
    summaryText: 'Decretos desalinhados desgastaram a operação e aumentaram a vigilância.',
  };
}

/**
 * Avaliador puro unificado para os minigames 2D Arcade em tempo real no Canvas.
 * Converte pontuação obtida, meta máxima e erros/colisões em multiplicador de lucro e suspeita.
 */
export function summarizeArcadeOperation(
  score: number,
  targetScore: number,
  mistakes: number,
  mode: 'street_patrol' = 'street_patrol'
): OperationMinigameOutcome {
  const safeTarget = Math.max(1, targetScore);
  const ratio = Math.max(0, Math.min(1.5, score / safeTarget));
  const cleanMistakes = Math.max(0, Math.round(mistakes));
  const effective = Math.max(0, ratio - cleanMistakes * 0.12);

  const labels: Record<typeof mode, [string, string, string, string]> = {
    street_patrol: ['Piloto Fantasma', 'Fuga Limpa', 'Direção Arriscada', 'Cerco nas Ruas'],
  };
  const [sGrade, aGrade, bGrade, cGrade] = labels[mode];

  if (effective >= 0.92 && cleanMistakes <= 1) {
    return {
      payoutMultiplier: 1.62,
      suspicionMultiplier: 0.56,
      gradeLabel: sGrade,
      summaryText: 'Execução impecável no tempo real! Lucro máximo garantido e rastro policial mínimo.',
    };
  }
  if (effective >= 0.65) {
    return {
      payoutMultiplier: 1.32,
      suspicionMultiplier: 0.78,
      gradeLabel: aGrade,
      summaryText: 'Ótimo desempenho na operação — bônus expressivo e baixa exposição.',
    };
  }
  if (effective >= 0.35) {
    return {
      payoutMultiplier: 1.04,
      suspicionMultiplier: 1.02,
      gradeLabel: bGrade,
      summaryText: 'Objetivo cumprido sob pressão, garantindo o retorno padrão da família.',
    };
  }
  return {
    payoutMultiplier: 0.76,
    suspicionMultiplier: 1.28,
    gradeLabel: cGrade,
    summaryText: 'Muitos contratempos durante a ação reduziram a margem e atraíram atenção.',
  };
}

/* ============================================================================
 * MINIGAME: COFRE DE SENHA GIRATÓRIA (DIAL 0-99 COM SINAL ACÚSTICO)
 * ============================================================================ */

export interface SafeDialCombination {
  targets: [number, number, number];
  /** Direção esperada de giro para cada etapa ('R' = horário, 'L' = anti-horário) */
  directions: ['R', 'L', 'R'];
}

export function generateSafeCombination(rng: () => number = Math.random): SafeDialCombination {
  // Espaçamento alcançável dentro de 6 segundos com giro fluido no mostrador 0..99
  const step1 = 8 + Math.floor(rng() * 14); // 8..21 no sentido horário a partir do 0
  const n1 = step1 % 100;
  const step2 = 8 + Math.floor(rng() * 14); // 8..21 no sentido anti-horário
  const n2 = (n1 - step2 + 100) % 100;
  const step3 = 8 + Math.floor(rng() * 14); // 8..21 no sentido horário
  const n3 = (n2 + step3) % 100;
  return {
    targets: [n1, n2, n3],
    directions: ['R', 'L', 'R'],
  };
}

/** Menor distância circular (0..50) entre dois números em um mostrador 0..99 */
export function getSafeDialDistance(current: number, target: number): number {
  const a = ((Math.round(current) % 100) + 100) % 100;
  const b = ((Math.round(target) % 100) + 100) % 100;
  const diff = Math.abs(a - b);
  return Math.min(diff, 100 - diff);
}

/**
 * Retorna a proximidade acústica (0..1) do número atual em relação ao pino secreto.
 * Somente distância 0 retorna 1.0 (pico dourado exato).
 * Distâncias 1..3 retornam faixa verde (0.64..0.86) indicando proximidade, SEM destravar.
 */
export function getSafeDialProximity(current: number, target: number): number {
  const dist = getSafeDialDistance(current, target);
  if (dist === 0) return 1;
  if (dist === 1) return 0.84;
  if (dist === 2) return 0.72;
  if (dist === 3) return 0.64;
  if (dist <= 6) return Number((0.5 - (dist - 4) * 0.1).toFixed(2));
  if (dist <= 11) return 0.18;
  return 0;
}

/**
 * Exige alinhamento exato (distância 0) por padrão — enquanto a barra está apenas verde,
 * o pino NÃO encaixa.
 */
export function isSafeDialHit(current: number, target: number, tolerance = 0): boolean {
  return getSafeDialDistance(current, target) <= tolerance;
}

/* ============================================================================
 * MINI-GAME LEGADO DE FURTO EM PRIMEIRA PESSOA (somente modo de teste;
 * o crime jogável da chave 'furto' hoje é a Extorsão, ver extortion.ts)
 * ============================================================================ */

export const PICKPOCKET_DURATION_SEC = 10;

export type PickpocketNpcPhase = 'calm' | 'telegraph' | 'looking';

export interface PickpocketOutcome {
  success: boolean;
  caughtByPolice: boolean;
  progressPct: number;
  awarenessPct: number;
  payoutMultiplier: number;
  suspicionMultiplier: number;
  summaryText: string;
}

export function evaluatePickpocketStep(params: {
  progress: number;
  awareness: number;
  pullVelocity: number; // 0..1 (0 = mão parada, 0.35..0.75 = puxada suave, >0.82 = brusco)
  npcPhase: PickpocketNpcPhase;
  dtSec: number;
}): { nextProgress: number; nextAwareness: number; spiked: boolean } {
  const { progress, awareness, pullVelocity, npcPhase, dtSec } = params;
  const dt = Math.max(0.005, Math.min(0.1, dtSec));
  const v = Math.max(0, Math.min(1.5, pullVelocity));
  const isPulling = v > 0.04;

  let nextProgress = progress;
  let nextAwareness = awareness;
  let spiked = false;

  if (isPulling) {
    // Puxar extrai a carteira proporcionalmente à velocidade
    nextProgress = Math.min(100, progress + v * 36 * dt);
    if (npcPhase === 'looking') {
      // Puxar enquanto o NPC olha para trás dispara alerta imediato
      nextAwareness = Math.min(100, awareness + (58 + v * 48) * dt);
      spiked = true;
    } else if (npcPhase === 'telegraph') {
      // NPC começando a virar o rosto — alerta moderado se não frear
      nextAwareness = Math.min(100, awareness + (20 + v * 18) * dt);
      spiked = v > 0.65;
    } else if (v > 0.85) {
      // Puxada brusca demais balança o tecido da calça
      nextAwareness = Math.min(100, awareness + (24 + (v - 0.85) * 40) * dt);
      spiked = true;
    } else {
      // Puxada suave e firme quase não gera ruído
      nextAwareness = Math.min(100, awareness + 3.5 * dt);
    }
  } else {
    // Mão parada: carteira escorrega muito pouco e a suspeita do NPC arrefece
    nextProgress = Math.max(0, progress - 2.5 * dt);
    const coolRate = npcPhase === 'looking' ? 7 : 18;
    nextAwareness = Math.max(0, awareness - coolRate * dt);
  }

  return {
    nextProgress: Number(nextProgress.toFixed(2)),
    nextAwareness: Number(nextAwareness.toFixed(2)),
    spiked,
  };
}

export function summarizePickpocketAttempt(params: {
  progressPct: number;
  awarenessPct: number;
  timedOut: boolean;
  spotted: boolean;
}): PickpocketOutcome {
  const progress = Math.max(0, Math.min(100, Math.round(params.progressPct)));
  const awareness = Math.max(0, Math.min(100, Math.round(params.awarenessPct)));

  if (params.spotted) {
    return {
      success: false,
      caughtByPolice: true,
      progressPct: progress,
      awarenessPct: 100,
      payoutMultiplier: 0,
      suspicionMultiplier: 1.45,
      summaryText: 'O alvo virou no momento exato, segurou seu braço e chamou a polícia!',
    };
  }

  if (progress >= 100) {
    const cleanSteal = awareness < 45;
    return {
      success: true,
      caughtByPolice: false,
      progressPct: 100,
      awarenessPct: awareness,
      payoutMultiplier: cleanSteal ? 1.45 : 1.15,
      suspicionMultiplier: cleanSteal ? 0.6 : 0.9,
      summaryText: cleanSteal
        ? 'Mão leve de mestre! Você sacou a carteira do bolso sem o alvo notar nada.'
        : 'Carteira retirada por um triz antes que o alvo percebesse o movimento.',
    };
  }

  return {
    success: false,
    caughtByPolice: params.timedOut && awareness >= 55,
    progressPct: progress,
    awarenessPct: awareness,
    payoutMultiplier: 0,
    suspicionMultiplier: 1.15,
    summaryText:
      params.timedOut && awareness >= 55
        ? 'O tempo acabou enquanto você ainda mexia no bolso — a vítima percebeu e chamou a patrulha!'
        : 'O alvo atravessou a esquina antes de você concluir o saque.',
  };
}

/* ============================================================================
 * MINIGAME: LUTA DE BOXE (BEM-ESTAR & RINGUE)
 * ============================================================================ */

export interface BoxingOpponent {
  id: string;
  name: string;
  nickname: string;
  tierLabel: string;
  maxHp: number;
  attackPower: number;
  speedMs: number;
  telegraphMs: number;
  dodgeChance: number;
  blockChance: number;
  cashPrize: number;
  repBonus: number;
  strengthBonus: number;
  shortsColor: string;
  glovesColor: string;
  avatar: AvatarConfig;
}

export const BOXING_OPPONENTS: BoxingOpponent[] = [
  {
    id: 'boxer_amador',
    name: 'Lucca "Ligeiro" Moretti',
    nickname: 'Sparring de Clube',
    tierLabel: 'Amador',
    maxHp: 85,
    attackPower: 11,
    speedMs: 1720,
    telegraphMs: 900,
    dodgeChance: 0.08,
    blockChance: 0.1,
    cashPrize: 450,
    repBonus: 2,
    strengthBonus: 2,
    shortsColor: '#1E3A8A',
    glovesColor: '#2563EB',
    avatar: {
      gender: 'M',
      faceShape: 'oval',
      earShape: 'natural',
      skinTone: '#E0AC69',
      eyeColor: '#4A3728',
      eyeShape: 'amendoado',
      eyebrowStyle: 'natural',
      noseShape: 'classico',
      mouthShape: 'firme',
      hairStyle: 'curto',
      hairColor: '#2B1B12',
      facialHair: 'por_fazer',
      facialMark: 'nenhuma',
      outfit: 'casual',
      accessory: 'nenhum',
      bgTone: '#18181F',
    },
  },
  {
    id: 'boxer_regional',
    name: 'Dante "Martelo" Caruso',
    nickname: 'Campeão Regional',
    tierLabel: 'Semiprofissional',
    maxHp: 120,
    attackPower: 16,
    speedMs: 1280,
    telegraphMs: 720,
    dodgeChance: 0.24,
    blockChance: 0.18,
    cashPrize: 1200,
    repBonus: 4,
    strengthBonus: 4,
    shortsColor: '#0F766E',
    glovesColor: '#0D9488',
    avatar: {
      gender: 'M',
      faceShape: 'quadrado',
      earShape: 'pequena',
      skinTone: '#C68642',
      eyeColor: '#2E5B4F',
      eyeShape: 'focado',
      eyebrowStyle: 'espessa',
      noseShape: 'largo',
      mouthShape: 'determinado',
      hairStyle: 'raspado',
      hairColor: '#1A1715',
      facialHair: 'cavanhaque',
      facialMark: 'cicatriz_sobrancelha',
      outfit: 'casual',
      accessory: 'cicatriz',
      bgTone: '#18181F',
    },
  },
  {
    id: 'boxer_campeao',
    name: 'Matteo "Trovão" Bellini',
    nickname: 'Invicto da Arena',
    tierLabel: 'Profissional',
    maxHp: 145,
    attackPower: 18,
    speedMs: 1120,
    telegraphMs: 680,
    dodgeChance: 0.5,
    blockChance: 0.16,
    cashPrize: 2800,
    repBonus: 7,
    strengthBonus: 6,
    shortsColor: '#7C2D12',
    glovesColor: '#B45309',
    avatar: {
      gender: 'M',
      faceShape: 'angular',
      earShape: 'grande',
      skinTone: '#8D5524',
      eyeColor: '#1C1917',
      eyeShape: 'profundo',
      eyebrowStyle: 'intensa',
      noseShape: 'aquilino',
      mouthShape: 'firme',
      hairStyle: 'topete',
      hairColor: '#111111',
      facialHair: 'barba',
      facialMark: 'cicatriz_bochecha',
      outfit: 'casual',
      accessory: 'cicatriz',
      bgTone: '#18181F',
    },
  },
];

export interface BoxingMatchOutcome {
  won: boolean;
  byKo: boolean;
  opponentId: string;
  opponentName: string;
  playerHpLeft: number;
  opponentHpLeft: number;
  punchesLanded: number;
  dodgesCount: number;
  healthDelta: number;
  happinessDelta: number;
  strengthGain: number;
  reputationGain: number;
  cashReward: number;
  summaryText: string;
}

export type BoxingPunchKind = 'jab' | 'cross' | 'hook';

export const BOXING_STAMINA_COST: Record<BoxingPunchKind, number> = {
  jab: 16,
  cross: 28,
  hook: 32,
};

export const BOXING_PUNCH_COOLDOWN_MS: Record<BoxingPunchKind, number> = {
  jab: 320,
  cross: 500,
  hook: 600,
};

export const BOXING_GUARD_DURATION_MS = 500;
export const BOXING_GUARD_COOLDOWN_MS = 720;
export const BOXING_GUARD_STAMINA_COST = 14;
export const BOXING_GUARD_DRAIN_PER_SEC = 18;
export const BOXING_STAMINA_REGEN_PER_SEC = 21;
export const BOXING_GUARD_CHIP_RATIO = 0.24;
export const BOXING_GUARD_SPECIAL_GAIN = 14;
export const BOXING_GUARD_BREAK_STAMINA_COST = 16;
export const BOXING_GUARD_BREAK_STUN_MS = 480;

export function canThrowBoxingPunch(params: {
  kind: BoxingPunchKind;
  now: number;
  stamina: number;
  specialCharge: number;
  playerCooldownUntil: number;
  guardUntil: number;
  guardBreakUntil: number;
  playerAnim: string;
}): { allowed: boolean; reason?: 'cooldown' | 'guarding' | 'stunned' | 'special' | 'stamina'; cost: number } {
  const {
    kind,
    now,
    stamina,
    specialCharge,
    playerCooldownUntil,
    guardUntil,
    guardBreakUntil,
    playerAnim,
  } = params;
  const cost = BOXING_STAMINA_COST[kind];
  if (now < guardBreakUntil || playerAnim === 'hit') {
    return { allowed: false, reason: 'stunned', cost };
  }
  if (now < guardUntil || playerAnim === 'guard') {
    return { allowed: false, reason: 'guarding', cost };
  }
  if (
    now < playerCooldownUntil ||
    playerAnim === 'jab' ||
    playerAnim === 'cross' ||
    playerAnim === 'hook'
  ) {
    return { allowed: false, reason: 'cooldown', cost };
  }
  if (kind === 'hook' && specialCharge < 100) {
    return { allowed: false, reason: 'special', cost };
  }
  if (stamina < cost) {
    return { allowed: false, reason: 'stamina', cost };
  }
  return { allowed: true, cost };
}

/**
 * Equilibra a chance de acertar, bloquear ou esquivar quando o adversário está
 * preparando o golpe (telegraph), escalando conforme a dificuldade do oponente.
 */
export function resolveBoxingTelegraphDefense(params: {
  tierLabel: string;
  baseDodge: number;
  baseBlock: number;
  punchKind: BoxingPunchKind;
  telegraphProgress: number;
}): {
  dodgeChance: number;
  blockChance: number;
  canCancelStrike: boolean;
} {
  const { tierLabel, baseDodge, baseBlock, punchKind, telegraphProgress } = params;
  const clampedProg = Math.max(0, Math.min(1, telegraphProgress));
  const isPro = tierLabel === 'Profissional';
  const isSemi = tierLabel === 'Semiprofissional';
  const kindMod = punchKind === 'hook' ? 0.78 : punchKind === 'cross' ? 0.94 : 1.05;

  const targetDodge = isPro ? 0.58 : isSemi ? 0.42 : Math.max(0.28, baseDodge);
  const targetBlock = isPro ? 0.18 : isSemi ? 0.18 : Math.max(0.14, baseBlock);

  const dodgeChance = Math.min(0.68, Math.max(0.18, Number((targetDodge * kindMod).toFixed(3))));
  const blockChance = Math.min(0.24, Math.max(0.1, Number((targetBlock * (punchKind === 'hook' ? 0.65 : 1)).toFixed(3))));

  // On harder tiers, late wind-up jabs can still deal damage without trivially canceling the opponent's swing.
  const canCancelStrike = isPro
    ? punchKind === 'hook' || clampedProg < 0.62
    : isSemi
    ? punchKind !== 'jab' || clampedProg < 0.72
    : true;

  return { dodgeChance, blockChance, canCancelStrike };
}

export function canActivateBoxingGuard(params: {
  now: number;
  stamina: number;
  playerCooldownUntil: number;
  guardUntil: number;
  guardCooldownUntil: number;
  guardBreakUntil: number;
  playerAnim: string;
}): { allowed: boolean; reason?: 'active' | 'cooldown' | 'busy' | 'stunned' | 'stamina'; cost: number } {
  const {
    now,
    stamina,
    playerCooldownUntil,
    guardUntil,
    guardCooldownUntil,
    guardBreakUntil,
    playerAnim,
  } = params;
  const cost = BOXING_GUARD_STAMINA_COST;
  if (now < guardBreakUntil || playerAnim === 'hit') {
    return { allowed: false, reason: 'stunned', cost };
  }
  if (now < guardUntil || playerAnim === 'guard') {
    return { allowed: false, reason: 'active', cost };
  }
  if (
    now < playerCooldownUntil ||
    playerAnim === 'jab' ||
    playerAnim === 'cross' ||
    playerAnim === 'hook'
  ) {
    return { allowed: false, reason: 'busy', cost };
  }
  if (now < guardCooldownUntil) {
    return { allowed: false, reason: 'cooldown', cost };
  }
  if (stamina < cost) {
    return { allowed: false, reason: 'stamina', cost };
  }
  return { allowed: true, cost };
}

export function resolveBoxingGuardHit(params: {
  attackPower: number;
  stamina: number;
}): { broken: boolean; damage: number; nextStamina: number; specialGain: number } {
  const { attackPower, stamina } = params;
  const nextStamina = Math.max(0, stamina - BOXING_GUARD_BREAK_STAMINA_COST);
  if (nextStamina <= 0) {
    return {
      broken: true,
      damage: Math.max(1, Math.round(attackPower * 0.78)),
      nextStamina: 0,
      specialGain: 0,
    };
  }
  return {
    broken: false,
    damage: Math.max(1, Math.round(attackPower * BOXING_GUARD_CHIP_RATIO)),
    nextStamina,
    specialGain: BOXING_GUARD_SPECIAL_GAIN,
  };
}

export function summarizeBoxingMatch(params: {
  opponent: BoxingOpponent;
  playerHpLeft: number;
  opponentHpLeft: number;
  punchesLanded: number;
  dodgesCount: number;
  isAdult: boolean;
}): BoxingMatchOutcome {
  const { opponent, playerHpLeft, opponentHpLeft, punchesLanded, dodgesCount, isAdult } = params;
  const byKo = opponentHpLeft <= 0 && playerHpLeft > 0;
  const won = byKo || (playerHpLeft > 0 && playerHpLeft >= opponentHpLeft);

  if (won) {
    return {
      won: true,
      byKo,
      opponentId: opponent.id,
      opponentName: opponent.name,
      playerHpLeft,
      opponentHpLeft,
      punchesLanded,
      dodgesCount,
      healthDelta: byKo ? 4 : 3,
      happinessDelta: byKo ? 7 : 5,
      strengthGain: opponent.strengthBonus + (byKo ? 1 : 0),
      reputationGain: opponent.repBonus + (byKo ? 1 : 0),
      cashReward: isAdult ? opponent.cashPrize : Math.round(opponent.cashPrize * 0.25),
      summaryText: byKo
        ? `Nocaute limpo sobre ${opponent.name}! Seu condicionamento e respeito dispararam.`
        : `Vitória por pontos contra ${opponent.name} com ${punchesLanded} golpes conectados.`,
    };
  }

  return {
    won: false,
    byKo: false,
    opponentId: opponent.id,
    opponentName: opponent.name,
    playerHpLeft,
    opponentHpLeft,
    punchesLanded,
    dodgesCount,
    healthDelta: -5,
    happinessDelta: -2,
    strengthGain: Math.max(1, Math.floor(opponent.strengthBonus / 2)),
    reputationGain: 0,
    cashReward: 0,
    summaryText: `${opponent.name} levou a melhor no ringue, mas o treino endureceu seu físico.`,
  };
}


/* ============================================================================
 * MINI-GAME: FRAUDE DOCUMENTAL (MESA DE FALSIFICAÇÃO — PROTOCOLO + CARIMBO)
 * ============================================================================ */

export const DOCUMENT_FRAUD_DURATION_SEC = 10;
export const DOCUMENT_FRAUD_MAX_MISTAKES = 3;

export interface DocumentFraudCase {
  id: string;
  title: string;
  agency: string;
  sealLabel: string;
  beneficiary: string;
  declaredValue: string;
  targetProtocol: string;
  protocolOptions: string[];
  stampTargetPct: number;
  stampTolerancePct: number;
}

export interface DocumentFraudOutcome {
  success: boolean;
  caughtByPolice: boolean;
  docsCompleted: number;
  totalDocs: number;
  mistakes: number;
  perfectStamps: number;
  accuracyPct: number;
  payoutMultiplier: number;
  suspicionMultiplier: number;
  summaryText: string;
}

const DOC_TEMPLATES = [
  {
    id: 'escritura_imobiliaria',
    title: 'Escritura Imobiliária',
    agency: '4º Tabelionato de Notas',
    sealLabel: 'CARTÓRIO OFICIAL',
    beneficiary: 'Holding Atlântico Limitada',
    declaredValue: '$42.000',
    prefix: 'CT',
  },
  {
    id: 'guia_alfandega',
    title: 'Guia Alfandegária do Porto',
    agency: 'Inspetoria Portuária',
    sealLabel: 'DESEMBARAÇO',
    beneficiary: 'Exportadora Bruma Sociedade Anônima',
    declaredValue: '$68.500',
    prefix: 'AF',
  },
  {
    id: 'procuracao_bancaria',
    title: 'Procuração Bancária',
    agency: 'Banco Mercantil Central',
    sealLabel: 'FIRMA RECONHECIDA',
    beneficiary: 'Fundo Valdoria Trust',
    declaredValue: '$95.000',
    prefix: 'PB',
  },
];

function buildLookalikeProtocols(prefix: string, num: number, suffix: string, rng: () => number): {
  target: string;
  options: string[];
} {
  const digits = String(num).padStart(4, '0');
  const target = `${prefix}-${digits}-${suffix}`;
  const swap1 = `${prefix}-${digits[0]}${digits[2]}${digits[1]}${digits[3]}-${suffix}`;
  const altDigit = String((Number(digits[3]) + 3) % 10);
  const swap2 = `${prefix}-${digits.slice(0, 3)}${altDigit}-${suffix}`;
  const altSuffix = suffix === 'A' ? 'B' : suffix === 'B' ? 'D' : 'A';
  const swap3 = `${prefix}-${digits}-${altSuffix}`;

  const unique = Array.from(new Set([target, swap1, swap2, swap3]));
  while (unique.length < 4) {
    const extra = `${prefix}-${String((num + unique.length * 17) % 9000 + 1000)}-${suffix}`;
    if (!unique.includes(extra)) unique.push(extra);
  }
  const shuffled = [...unique];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return { target, options: shuffled };
}

export function generateDocumentFraudSession(rng: () => number = Math.random): DocumentFraudCase[] {
  const suffixes = ['A', 'B', 'C', 'D'];
  return DOC_TEMPLATES.map((tpl, idx) => {
    const num = 1400 + Math.floor(rng() * 7800);
    const suffix = suffixes[Math.floor(rng() * suffixes.length)];
    const { target, options } = buildLookalikeProtocols(tpl.prefix, num, suffix, rng);
    const stampTargetPct = 28 + Math.floor(rng() * 44);
    return {
      id: `${tpl.id}_${idx}`,
      title: tpl.title,
      agency: tpl.agency,
      sealLabel: tpl.sealLabel,
      beneficiary: tpl.beneficiary,
      declaredValue: tpl.declaredValue,
      targetProtocol: target,
      protocolOptions: options,
      stampTargetPct,
      stampTolerancePct: 11,
    };
  });
}

export function evaluateDocumentFraudStamp(
  cursorPct: number,
  targetPct: number,
  tolerancePct: number
): 'perfect' | 'good' | 'smudge' {
  const dist = Math.abs(cursorPct - targetPct);
  if (dist <= Math.max(3, tolerancePct * 0.42)) return 'perfect';
  if (dist <= tolerancePct) return 'good';
  return 'smudge';
}

export function summarizeDocumentFraud(params: {
  docsCompleted: number;
  totalDocs: number;
  mistakes: number;
  perfectStamps: number;
  timedOut: boolean;
}): DocumentFraudOutcome {
  const { docsCompleted, totalDocs, mistakes, perfectStamps, timedOut } = params;
  const completedAll = docsCompleted >= totalDocs && !timedOut && mistakes < DOCUMENT_FRAUD_MAX_MISTAKES;
  const totalActions = Math.max(1, docsCompleted * 2 + mistakes);
  const accuracyPct = Math.max(0, Math.min(100, Math.round(((docsCompleted * 2) / totalActions) * 100)));

  if (completedAll) {
    const flawless = mistakes === 0 && perfectStamps >= 2;
    return {
      success: true,
      caughtByPolice: false,
      docsCompleted,
      totalDocs,
      mistakes,
      perfectStamps,
      accuracyPct,
      payoutMultiplier: flawless ? 1.5 : mistakes === 0 ? 1.3 : 1.1,
      suspicionMultiplier: flawless ? 0.65 : mistakes === 0 ? 0.85 : 1.05,
      summaryText: flawless
        ? `Falsificação impecável! Todos os ${totalDocs} dossiês passaram pela perícia sem levantar suspeitas.`
        : `Dossiê autenticado (${docsCompleted}/${totalDocs}) com ${accuracyPct}% de precisão documental.`,
    };
  }

  const caughtByPolice = mistakes >= DOCUMENT_FRAUD_MAX_MISTAKES || timedOut;
  return {
    success: false,
    caughtByPolice,
    docsCompleted,
    totalDocs,
    mistakes,
    perfectStamps,
    accuracyPct,
    payoutMultiplier: 0,
    suspicionMultiplier: 1.5,
    summaryText: timedOut
      ? 'O prazo do fiscal expirou antes de concluir a falsificação. A auditoria acionou a polícia!'
      : 'Rasuras e divergências denunciaram a falsificação durante a conferência do cartório!',
  };
}

/** Teto de ganho do Roubo de Carros, distribuído pela dificuldade dos alvos. */
export const CAR_THEFT_MAX_REWARD = 10000;

export interface CarTheftTarget {
  id: string;
  name: string;
  year: number;
  district: string;
  image: string;
  baseReward: number;
  riskLabel: string;
  timeLimitSec: number;
  wireCount: number;
}

export const CAR_THEFT_TARGETS: CarTheftTarget[] = [
  {
    id: 'uno_1994',
    name: 'Uno Mille',
    year: 1994,
    district: 'Corino',
    image: assetPath('/assets/isometric/veh_uno_1994.png'),
    baseReward: 2600,
    riskLabel: 'Alarme Simples',
    timeLimitSec: 10,
    wireCount: 4,
  },
  {
    id: 'chevette_1977',
    name: 'Chevette Tubarão SL',
    year: 1977,
    district: 'Nort Dange',
    image: assetPath('/assets/isometric/veh_chevette_1977.png'),
    baseReward: 4000,
    riskLabel: 'Trava Mecânica',
    timeLimitSec: 9,
    wireCount: 4,
  },
  {
    id: 'gol_gt_1986',
    name: 'Gol GT',
    year: 1986,
    district: 'Bronx',
    image: assetPath('/assets/isometric/veh_gol_gt_1986.png'),
    baseReward: 5500,
    riskLabel: 'Alarme de Rua',
    timeLimitSec: 8,
    wireCount: 4,
  },
  {
    id: 'opala_1979',
    name: 'Opala Diplomata',
    year: 1979,
    district: 'Atlantic',
    image: assetPath('/assets/isometric/veh_opala_1979.png'),
    baseReward: 7000,
    riskLabel: 'Segurança Média',
    timeLimitSec: 7,
    wireCount: 5,
  },
  {
    id: 'civic_2001',
    name: 'Civic Sedan',
    year: 2001,
    district: 'Orkle',
    image: assetPath('/assets/isometric/veh_civic_2001.png'),
    baseReward: 8500,
    riskLabel: 'Imobilizador',
    timeLimitSec: 6,
    wireCount: 5,
  },
  {
    id: 'omega_1996',
    name: 'Omega CD',
    year: 1996,
    district: 'Atlantic',
    image: assetPath('/assets/isometric/veh_omega_1996.png'),
    baseReward: 10000,
    riskLabel: 'Alarme Premium',
    timeLimitSec: 5,
    wireCount: 5,
  },
];

export type PettyCrimeId = 'furto' | 'fraude' | 'roubo_carro' | 'contrabando' | 'assalto';

export interface CrimePayoutBreakdown {
  baseReward: number;
  multiplier: number;
  grossReward: number;
  tributeRate: number;
  tribute: number;
  netProfit: number;
}

export function computeCrimePayout(
  baseReward: number,
  multiplier: number = 1,
  tributeRate: number = 0
): CrimePayoutBreakdown {
  const clampedMult = Math.max(0.65, Math.min(1.75, multiplier));
  const safeBase = Math.max(0, Math.round(baseReward));
  const grossReward = Math.round(safeBase * clampedMult);
  const safeRate = Math.max(0, Math.min(1, tributeRate));
  const tribute = safeRate > 0 ? Math.round(grossReward * safeRate) : 0;
  const netProfit = Math.max(0, grossReward - tribute);
  return {
    baseReward: safeBase,
    multiplier: clampedMult,
    grossReward,
    tributeRate: safeRate,
    tribute,
    netProfit,
  };
}

/** Reputação ganha por mini-game de crime, na ordem definida por Guilherme:
 * Fraude Documental +1 · Roubo de Carros +2 · Desvio de Carga +3 ·
 * Extorsão +4 · Invasão a Cofre Privado +5. Os ganhos em dinheiro seguem
 * a mesma ordem crescente. */
export const CRIME_REPUTATION_MAX = 5;

export const PETTY_CRIME_CONFIGS: Record<
  PettyCrimeId,
  {
    label: string;
    reward: number;
    heat: number;
    risk: number;
    riskLabel: string;
    orgRepGain: number;
    personalRepGain: number;
    failRepLoss: number;
    minMult: number;
    maxMult: number;
  }
> = {
  // A chave interna continua 'furto' para preservar saves e histórico antigos;
  // o crime exibido ao jogador é a Extorsão de comércios (ver extortion.ts).
  // O pagamento inicial e o valor mensal vêm do valor exigido no mini-game
  // (entre $1.000 e $10.000), via baseRewardOverride; reward é o valor de
  // referência quando a ação é resolvida sem o mini-game.
  furto: {
    label: 'Extorsão',
    reward: 11000,
    heat: 14,
    risk: 0.35,
    riskLabel: 'Risco Moderado',
    orgRepGain: 4,
    personalRepGain: 4,
    failRepLoss: 4,
    minMult: 0.65,
    maxMult: 1.75,
  },
  fraude: {
    label: 'Fraude Documental',
    reward: 2100,
    heat: 15,
    risk: 0.34,
    riskLabel: 'Risco Moderado',
    orgRepGain: 1,
    personalRepGain: 1,
    failRepLoss: 4,
    minMult: 1.1,
    maxMult: 1.5,
  },
  roubo_carro: {
    label: 'Roubo de Carros',
    reward: 5500,
    heat: 17,
    risk: 0.36,
    riskLabel: 'Risco Moderado-Alto',
    orgRepGain: 2,
    personalRepGain: 2,
    failRepLoss: 5,
    minMult: 0.85,
    maxMult: 1.25,
  },
  contrabando: {
    label: 'Desvio de Carga',
    reward: 9000,
    heat: 19,
    risk: 0.39,
    riskLabel: 'Risco Alto',
    orgRepGain: 3,
    personalRepGain: 3,
    failRepLoss: 6,
    minMult: 0.65,
    maxMult: 1.65,
  },
  assalto: {
    label: 'Invasão a Cofre Privado',
    reward: 16000,
    heat: 28,
    risk: 0.48,
    riskLabel: 'Risco Extremo',
    orgRepGain: 5,
    personalRepGain: 5,
    failRepLoss: 8,
    minMult: 0.75,
    maxMult: 1.55,
  },
};

export const FAMILY_CRIME_TRIBUTE_RATE = 0.3;


