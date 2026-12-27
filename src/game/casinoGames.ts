/**
 * Lógica pura dos novos jogos de cassino do MafiaLife: Roleta Europeia e
 * Caça-Níquel de três cilindros.
 *
 * Todas as funções de resolução aceitam um gerador de números aleatórios
 * injetável ou um resultado forçado, para permitir testes determinísticos.
 * Os pagamentos são sempre o retorno total entregue ao jogador (incluindo o
 * valor apostado): por exemplo, retorno de duas vezes significa receber o
 * dobro do valor apostado, com lucro líquido igual ao valor apostado.
 */

export const CASINO_MINIMUM_STAKE = 100;

export const CASINO_PRESET_STAKES: readonly number[] = [100, 250, 500, 1000, 2500];

export function isValidCasinoStake(stake: number): boolean {
  return Number.isFinite(stake) && Math.floor(stake) >= CASINO_MINIMUM_STAKE;
}

function normalizeStake(stake: number): number {
  if (!isValidCasinoStake(stake)) {
    throw new RangeError(
      `A aposta mínima do cassino é de ${CASINO_MINIMUM_STAKE} em dinheiro vivo.`
    );
  }
  return Math.floor(stake);
}

function clampRandomUnit(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(0.999999999, value));
}

/* ============================================================================
 * ROLETA EUROPEIA (números de zero a trinta e seis, um único zero verde)
 * ============================================================================ */

export type RouletteColor = 'vermelho' | 'preto' | 'verde';
export type RouletteParity = 'par' | 'impar';

/** Ordem oficial das casas na roda da roleta europeia, no sentido horário. */
export const ROULETTE_WHEEL_ORDER: readonly number[] = [
  0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24,
  16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26,
];

export const ROULETTE_RED_NUMBERS: readonly number[] = [
  1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36,
];

const ROULETTE_RED_SET: ReadonlySet<number> = new Set(ROULETTE_RED_NUMBERS);

/* ----------------------------------------------------------------------------
 * Geometria angular da roda: fonte única da verdade entre o sorteio e a cena
 * tridimensional.
 *
 * Convenção de ângulos (a mesma usada pela cena em Three.js): o ângulo de um
 * ponto da roda é medido em radianos ao redor do eixo vertical, de modo que
 * sua posição no plano horizontal é (raio * seno do ângulo, raio * cosseno do
 * ângulo). Girar o rotor por um ângulo soma esse ângulo ao ângulo de todas as
 * casas. A casa de índice i na ordem europeia tem centro no ângulo local
 * i * (2π / 37); portanto, com o rotor girado de R, o centro dela está no
 * ângulo mundial R + i * (2π / 37), e a bolinha parada no ângulo mundial B
 * está na casa cujo centro é o mais próximo de B - R. Número e cor exibidos
 * derivam sempre dessa relação, nunca de um cálculo paralelo.
 * -------------------------------------------------------------------------- */

export const ROULETTE_POCKET_COUNT = ROULETTE_WHEEL_ORDER.length;

export const ROULETTE_POCKET_ANGLE_RADIANS = (Math.PI * 2) / ROULETTE_POCKET_COUNT;

const FULL_TURN_RADIANS = Math.PI * 2;

/** Normaliza um ângulo em radianos para o intervalo de zero até uma volta completa. */
export function normalizeAngleRadians(angleRadians: number): number {
  const normalized = angleRadians % FULL_TURN_RADIANS;
  return normalized < 0 ? normalized + FULL_TURN_RADIANS : normalized;
}

/** Posição do número na ordem europeia da roda (zero verde no índice zero). */
export function getRoulettePocketIndex(drawnNumber: number): number {
  if (!isValidRouletteNumber(drawnNumber)) {
    throw new RangeError('O número da roleta deve ser um inteiro entre zero e trinta e seis.');
  }
  return ROULETTE_WHEEL_ORDER.indexOf(drawnNumber);
}

/**
 * Ângulo mundial do centro da casa do número informado, dado o ângulo atual
 * do rotor. É exatamente onde a bolinha deve parar para cair nessa casa.
 */
export function getRoulettePocketCenterAngleRadians(
  drawnNumber: number,
  rotorAngleRadians: number
): number {
  return rotorAngleRadians + getRoulettePocketIndex(drawnNumber) * ROULETTE_POCKET_ANGLE_RADIANS;
}

/**
 * Número da casa onde a bolinha está, derivado somente do ângulo mundial da
 * bolinha e do ângulo do rotor: a casa de centro mais próximo do ângulo
 * relativo da bolinha. Fronteiras exatas entre duas casas resolvem para a
 * casa seguinte na ordem da roda.
 */
export function getRouletteNumberAtAngle(
  ballAngleRadians: number,
  rotorAngleRadians: number
): number {
  const relativeAngle = normalizeAngleRadians(ballAngleRadians - rotorAngleRadians);
  const pocketIndex =
    Math.round(relativeAngle / ROULETTE_POCKET_ANGLE_RADIANS) % ROULETTE_POCKET_COUNT;
  return ROULETTE_WHEEL_ORDER[pocketIndex];
}

/** Cor da casa onde a bolinha está, derivada dos mesmos ângulos. */
export function getRouletteColorAtAngle(
  ballAngleRadians: number,
  rotorAngleRadians: number
): RouletteColor {
  return getRouletteColor(getRouletteNumberAtAngle(ballAngleRadians, rotorAngleRadians));
}

export interface RouletteSpinPlan {
  drawnNumber: number;
  pocketIndex: number;
  /** Ângulo do rotor no início e no fim do giro (o rotor avança no sentido positivo). */
  rotorStartAngleRadians: number;
  rotorEndAngleRadians: number;
  /** Ângulo da bolinha no início e no fim (a bolinha orbita no sentido contrário). */
  ballStartAngleRadians: number;
  ballEndAngleRadians: number;
}

/**
 * Planeja os ângulos finais de um giro de forma determinística: o rotor
 * avança pelo menos o número de voltas pedido mais um deslocamento extra, e
 * a bolinha orbita no sentido contrário pelo menos o número de voltas pedido,
 * terminando exatamente sobre o centro da casa sorteada. Como o ângulo final
 * da bolinha é construído a partir do ângulo final do rotor somado ao centro
 * da casa, `getRouletteNumberAtAngle(ballEnd, rotorEnd)` é sempre o número
 * sorteado, com a cor correspondente.
 */
export function planRouletteSpin(options: {
  drawnNumber: number;
  currentRotorAngleRadians: number;
  currentBallAngleRadians: number;
  rotorTurns?: number;
  ballTurns?: number;
  rotorExtraAngleRadians?: number;
}): RouletteSpinPlan {
  const {
    drawnNumber,
    currentRotorAngleRadians,
    currentBallAngleRadians,
    rotorTurns = 3,
    ballTurns = 5,
    rotorExtraAngleRadians = 0,
  } = options;
  const pocketIndex = getRoulettePocketIndex(drawnNumber);

  const rotorStartAngleRadians = currentRotorAngleRadians;
  const rotorEndAngleRadians =
    rotorStartAngleRadians +
    Math.max(0, rotorTurns) * FULL_TURN_RADIANS +
    normalizeAngleRadians(rotorExtraAngleRadians);

  const targetBallAngleModulo = normalizeAngleRadians(
    getRoulettePocketCenterAngleRadians(drawnNumber, rotorEndAngleRadians)
  );
  const ballStartAngleRadians = currentBallAngleRadians;
  const ballTravelLimit = ballStartAngleRadians - Math.max(0, ballTurns) * FULL_TURN_RADIANS;
  const backwardsRemainder = normalizeAngleRadians(ballTravelLimit - targetBallAngleModulo);
  const ballEndAngleRadians = ballTravelLimit - backwardsRemainder;

  return {
    drawnNumber,
    pocketIndex,
    rotorStartAngleRadians,
    rotorEndAngleRadians,
    ballStartAngleRadians,
    ballEndAngleRadians,
  };
}

export function isValidRouletteNumber(value: number): boolean {
  return Number.isInteger(value) && value >= 0 && value <= 36;
}

export function getRouletteColor(drawnNumber: number): RouletteColor {
  if (!isValidRouletteNumber(drawnNumber)) {
    throw new RangeError('O número da roleta deve ser um inteiro entre zero e trinta e seis.');
  }
  if (drawnNumber === 0) return 'verde';
  return ROULETTE_RED_SET.has(drawnNumber) ? 'vermelho' : 'preto';
}

/** O zero verde não é par nem ímpar para efeito de aposta. */
export function getRouletteParity(drawnNumber: number): RouletteParity | null {
  if (!isValidRouletteNumber(drawnNumber)) {
    throw new RangeError('O número da roleta deve ser um inteiro entre zero e trinta e seis.');
  }
  if (drawnNumber === 0) return null;
  return drawnNumber % 2 === 0 ? 'par' : 'impar';
}

export type RouletteBet =
  | { kind: 'cor'; color: 'vermelho' | 'preto' }
  | { kind: 'paridade'; parity: RouletteParity }
  | { kind: 'numero'; number: number };

export const ROULETTE_EVEN_MONEY_MULTIPLIER = 2;
export const ROULETTE_EXACT_NUMBER_MULTIPLIER = 36;

export function getRoulettePayoutMultiplier(bet: RouletteBet): number {
  return bet.kind === 'numero'
    ? ROULETTE_EXACT_NUMBER_MULTIPLIER
    : ROULETTE_EVEN_MONEY_MULTIPLIER;
}

export function describeRouletteBet(bet: RouletteBet): string {
  switch (bet.kind) {
    case 'cor':
      return bet.color === 'vermelho' ? 'Vermelho' : 'Preto';
    case 'paridade':
      return bet.parity === 'par' ? 'Par' : 'Ímpar';
    case 'numero':
      return `Número ${bet.number}`;
  }
}

export function describeRouletteDrawnNumber(drawnNumber: number): string {
  const color = getRouletteColor(drawnNumber);
  if (color === 'verde') return 'zero verde';
  const parity = getRouletteParity(drawnNumber);
  return `número ${drawnNumber} ${color} e ${parity === 'par' ? 'par' : 'ímpar'}`;
}

function validateRouletteBet(bet: RouletteBet): RouletteBet {
  if (bet.kind === 'numero' && !isValidRouletteNumber(bet.number)) {
    throw new RangeError(
      'A aposta em número exato deve escolher um inteiro entre zero e trinta e seis.'
    );
  }
  if (bet.kind === 'cor' && bet.color !== 'vermelho' && bet.color !== 'preto') {
    throw new RangeError('A aposta em cor deve escolher vermelho ou preto.');
  }
  if (bet.kind === 'paridade' && bet.parity !== 'par' && bet.parity !== 'impar') {
    throw new RangeError('A aposta em paridade deve escolher par ou ímpar.');
  }
  return bet;
}

export interface RouletteBetResult {
  bet: RouletteBet;
  betLabel: string;
  drawnNumber: number;
  drawnColor: RouletteColor;
  drawnParity: RouletteParity | null;
  won: boolean;
  stake: number;
  /** Multiplicador do retorno total em caso de vitória (duas ou trinta e seis vezes). */
  payoutMultiplier: number;
  /** Retorno total recebido em caso de vitória, incluindo o valor apostado. */
  totalReturn: number;
  /** Lucro líquido: positivo na vitória, negativo na derrota. */
  netDelta: number;
  summaryText: string;
}

/**
 * Resolve uma rodada da roleta europeia.
 * Apostas em cor e em paridade retornam duas vezes o valor apostado; aposta
 * em número exato retorna trinta e seis vezes. O zero verde faz as apostas
 * em cor e em paridade perderem.
 *
 * O terceiro parâmetro pode ser um número forçado entre zero e trinta e seis
 * ou uma função geradora de números aleatórios entre zero e um.
 */
export function resolveRouletteBet(
  stake: number,
  bet: RouletteBet,
  drawnNumberOrRng: number | (() => number) = Math.random
): RouletteBetResult {
  const cleanStake = normalizeStake(stake);
  const cleanBet = validateRouletteBet(bet);

  let drawnNumber: number;
  if (typeof drawnNumberOrRng === 'number') {
    if (!isValidRouletteNumber(drawnNumberOrRng)) {
      throw new RangeError(
        'O número sorteado forçado deve ser um inteiro entre zero e trinta e seis.'
      );
    }
    drawnNumber = drawnNumberOrRng;
  } else {
    drawnNumber = Math.floor(clampRandomUnit(drawnNumberOrRng()) * 37);
  }

  const drawnColor = getRouletteColor(drawnNumber);
  const drawnParity = getRouletteParity(drawnNumber);

  let won: boolean;
  switch (cleanBet.kind) {
    case 'cor':
      won = drawnColor === cleanBet.color;
      break;
    case 'paridade':
      won = drawnParity !== null && drawnParity === cleanBet.parity;
      break;
    case 'numero':
      won = drawnNumber === cleanBet.number;
      break;
  }

  const payoutMultiplier = getRoulettePayoutMultiplier(cleanBet);
  const totalReturn = won ? cleanStake * payoutMultiplier : 0;
  const netDelta = totalReturn - cleanStake;
  const betLabel = describeRouletteBet(cleanBet);
  const drawnDescription = describeRouletteDrawnNumber(drawnNumber);

  return {
    bet: cleanBet,
    betLabel,
    drawnNumber,
    drawnColor,
    drawnParity,
    won,
    stake: cleanStake,
    payoutMultiplier,
    totalReturn,
    netDelta,
    summaryText: won
      ? `A bolinha parou no ${drawnDescription}. Sua aposta em ${betLabel} venceu e retornou ${payoutMultiplier} vezes o valor apostado.`
      : `A bolinha parou no ${drawnDescription}. Sua aposta em ${betLabel} não venceu nesta rodada.`,
  };
}

/* ============================================================================
 * CAÇA-NÍQUEL DE TRÊS CILINDROS
 * ============================================================================ */

export type SlotSymbolId = 'sete' | 'diamante' | 'coroa' | 'sino' | 'cerejas' | 'limao';

export interface SlotSymbolDefinition {
  id: SlotSymbolId;
  label: string;
  /** Peso de sorteio de cada cilindro; pesos maiores aparecem com mais frequência. */
  weight: number;
  /** Retorno total, em vezes o valor apostado, ao formar a trinca deste símbolo. */
  tripleMultiplier: number;
}

export const SLOT_SYMBOLS: readonly SlotSymbolDefinition[] = [
  { id: 'sete', label: 'Sete da Sorte', weight: 1, tripleMultiplier: 50 },
  { id: 'diamante', label: 'Diamante', weight: 2, tripleMultiplier: 30 },
  { id: 'coroa', label: 'Coroa', weight: 3, tripleMultiplier: 20 },
  { id: 'sino', label: 'Sino Dourado', weight: 4, tripleMultiplier: 12 },
  { id: 'cerejas', label: 'Cerejas', weight: 5, tripleMultiplier: 8 },
  { id: 'limao', label: 'Limão', weight: 5, tripleMultiplier: 6 },
];

export const SLOT_TOTAL_WEIGHT = SLOT_SYMBOLS.reduce((sum, symbol) => sum + symbol.weight, 0);

/** Qualquer par de símbolos iguais devolve exatamente o valor apostado. */
export const SLOT_PAIR_MULTIPLIER = 1;

const SLOT_SYMBOL_BY_ID: ReadonlyMap<SlotSymbolId, SlotSymbolDefinition> = new Map(
  SLOT_SYMBOLS.map((symbol) => [symbol.id, symbol])
);

export function getSlotSymbolDefinition(symbolId: SlotSymbolId): SlotSymbolDefinition {
  const definition = SLOT_SYMBOL_BY_ID.get(symbolId);
  if (!definition) {
    throw new RangeError('O símbolo do caça-níquel informado não existe na tabela de prêmios.');
  }
  return definition;
}

export type SlotOutcomeKind = 'trinca' | 'par' | 'semPremio';

export interface SlotPayoutEvaluation {
  outcomeKind: SlotOutcomeKind;
  /** Símbolo da trinca ou do par; nulo quando não há prêmio nem devolução. */
  winningSymbol: SlotSymbolId | null;
  /** Multiplicador do retorno total: trinca conforme a tabela, par devolve a aposta. */
  payoutMultiplier: number;
}

export function evaluateSlotSymbols(
  symbols: readonly [SlotSymbolId, SlotSymbolId, SlotSymbolId]
): SlotPayoutEvaluation {
  const [first, second, third] = symbols;
  getSlotSymbolDefinition(first);
  getSlotSymbolDefinition(second);
  getSlotSymbolDefinition(third);

  if (first === second && second === third) {
    return {
      outcomeKind: 'trinca',
      winningSymbol: first,
      payoutMultiplier: getSlotSymbolDefinition(first).tripleMultiplier,
    };
  }
  if (first === second || first === third || second === third) {
    const pairSymbol = first === second || first === third ? first : second;
    return {
      outcomeKind: 'par',
      winningSymbol: pairSymbol,
      payoutMultiplier: SLOT_PAIR_MULTIPLIER,
    };
  }
  return { outcomeKind: 'semPremio', winningSymbol: null, payoutMultiplier: 0 };
}

/* ----------------------------------------------------------------------------
 * Geometria dos cilindros do caça-níquel: fonte única da verdade entre o
 * símbolo sorteado, a rotação final de cada cilindro e a linha de pagamento.
 *
 * Cada cilindro tem faces planas ao redor do eixo horizontal. A face de
 * índice i tem centro no ângulo i * (2π / faces) medido a partir da frente
 * da máquina; girar o cilindro de G em torno do eixo horizontal leva essa
 * face para o ângulo i * (2π / faces) - G, de modo que ela fica exatamente
 * de frente para o jogador quando G é congruente a i * (2π / faces). A faixa
 * do símbolo central tem meia-altura igual ao raio do cilindro multiplicado
 * pelo seno de meio passo angular: é nessa altura exata, acima e abaixo do
 * centro, que as linhas douradas da linha de pagamento devem ficar para
 * emoldurar o símbolo retornado sem cortá-lo nem sobrar.
 * -------------------------------------------------------------------------- */

export function getSlotReelFaceAngleRadians(faceIndex: number, facesPerReel: number): number {
  if (!Number.isInteger(facesPerReel) || facesPerReel <= 0) {
    throw new RangeError('O cilindro do caça-níquel deve ter um número inteiro positivo de faces.');
  }
  return normalizeAngleRadians(faceIndex * (FULL_TURN_RADIANS / facesPerReel));
}

/** Índice da face que está de frente para o jogador, dada a rotação do cilindro. */
export function getSlotReelFaceIndexAtRotation(
  reelRotationRadians: number,
  facesPerReel: number
): number {
  if (!Number.isInteger(facesPerReel) || facesPerReel <= 0) {
    throw new RangeError('O cilindro do caça-níquel deve ter um número inteiro positivo de faces.');
  }
  const step = FULL_TURN_RADIANS / facesPerReel;
  return Math.round(normalizeAngleRadians(reelRotationRadians) / step) % facesPerReel;
}

/**
 * Rotação final determinística de um cilindro: avança pelo menos o número de
 * voltas pedido a partir da rotação atual e para exatamente com a face alvo
 * de frente para o jogador, no centro da linha de pagamento.
 */
export function planSlotReelRotation(options: {
  faceIndex: number;
  facesPerReel: number;
  currentRotationRadians: number;
  fullTurns?: number;
}): number {
  const { faceIndex, facesPerReel, currentRotationRadians, fullTurns = 3 } = options;
  const targetAngle = getSlotReelFaceAngleRadians(faceIndex, facesPerReel);
  const travelLimit = currentRotationRadians + Math.max(0, fullTurns) * FULL_TURN_RADIANS;
  const remainder = normalizeAngleRadians(targetAngle - travelLimit);
  return travelLimit + remainder;
}

/**
 * Meia-altura exata da faixa do símbolo central: distância do centro da
 * janela até cada linha dourada da linha de pagamento, para o raio e o
 * número de faces do cilindro informados.
 */
export function getSlotPaylineHalfHeight(reelRadius: number, facesPerReel: number): number {
  if (!Number.isFinite(reelRadius) || reelRadius <= 0) {
    throw new RangeError('O raio do cilindro do caça-níquel deve ser positivo.');
  }
  if (!Number.isInteger(facesPerReel) || facesPerReel <= 0) {
    throw new RangeError('O cilindro do caça-níquel deve ter um número inteiro positivo de faces.');
  }
  return reelRadius * Math.sin(Math.PI / facesPerReel);
}

function drawSlotSymbol(rng: () => number): SlotSymbolId {
  let roll = clampRandomUnit(rng()) * SLOT_TOTAL_WEIGHT;
  for (const symbol of SLOT_SYMBOLS) {
    roll -= symbol.weight;
    if (roll < 0) return symbol.id;
  }
  return SLOT_SYMBOLS[SLOT_SYMBOLS.length - 1].id;
}

export interface SlotMachineBetResult {
  symbols: [SlotSymbolId, SlotSymbolId, SlotSymbolId];
  symbolLabels: [string, string, string];
  outcomeKind: SlotOutcomeKind;
  winningSymbol: SlotSymbolId | null;
  /** Verdadeiro somente quando o retorno total supera o valor apostado. */
  won: boolean;
  /** Verdadeiro quando um par devolve exatamente o valor apostado. */
  refunded: boolean;
  stake: number;
  payoutMultiplier: number;
  totalReturn: number;
  netDelta: number;
  summaryText: string;
}

/**
 * Resolve uma rodada do caça-níquel de três cilindros.
 * A trinca paga conforme a tabela de prêmios de cada símbolo; qualquer par
 * de símbolos iguais devolve o valor apostado; três símbolos diferentes
 * perdem a aposta.
 *
 * O segundo parâmetro pode ser a trinca de símbolos forçada ou uma função
 * geradora de números aleatórios entre zero e um, chamada uma vez por cilindro.
 */
export function resolveSlotMachineBet(
  stake: number,
  symbolsOrRng:
    | readonly [SlotSymbolId, SlotSymbolId, SlotSymbolId]
    | (() => number) = Math.random
): SlotMachineBetResult {
  const cleanStake = normalizeStake(stake);

  const symbols: [SlotSymbolId, SlotSymbolId, SlotSymbolId] =
    typeof symbolsOrRng === 'function'
      ? [drawSlotSymbol(symbolsOrRng), drawSlotSymbol(symbolsOrRng), drawSlotSymbol(symbolsOrRng)]
      : [symbolsOrRng[0], symbolsOrRng[1], symbolsOrRng[2]];

  const evaluation = evaluateSlotSymbols(symbols);
  const totalReturn = cleanStake * evaluation.payoutMultiplier;
  const netDelta = totalReturn - cleanStake;
  const symbolLabels = symbols.map(
    (symbolId) => getSlotSymbolDefinition(symbolId).label
  ) as [string, string, string];

  let summaryText: string;
  if (evaluation.outcomeKind === 'trinca' && evaluation.winningSymbol) {
    summaryText = `Trinca de ${getSlotSymbolDefinition(evaluation.winningSymbol).label}! O caça-níquel retornou ${evaluation.payoutMultiplier} vezes o valor apostado.`;
  } else if (evaluation.outcomeKind === 'par' && evaluation.winningSymbol) {
    summaryText = `Par de ${getSlotSymbolDefinition(evaluation.winningSymbol).label}. O caça-níquel devolveu exatamente o valor apostado.`;
  } else {
    summaryText = `Os cilindros pararam em ${symbolLabels.join(', ')}. Sem trinca e sem par, a aposta ficou com a casa.`;
  }

  return {
    symbols,
    symbolLabels,
    outcomeKind: evaluation.outcomeKind,
    winningSymbol: evaluation.winningSymbol,
    won: netDelta > 0,
    refunded: evaluation.outcomeKind === 'par',
    stake: cleanStake,
    payoutMultiplier: evaluation.payoutMultiplier,
    totalReturn,
    netDelta,
    summaryText,
  };
}
