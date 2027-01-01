import { randomInt } from 'node:crypto';
import {
  advanceOneMonth,
  canPerformPettyCrime,
  chooseStartingMafia,
  continueAsHeir,
  performActivity,
  performBusinessAction,
  performFinanceAction,
  performOrgAction,
  performPoliceAction,
  performRelationshipAction,
  performTerritoryAction,
  resolveBoxingEventChallenge,
  resolveEventChoice,
} from '../src/game/engine';
import { KILL_METHODS } from '../src/game/constants';
import type { RouletteBet } from '../src/game/casinoGames';
import { performPrisonExtraAction, travelToNewNortDistrict } from '../src/game/sandbox';
import { BOXING_OPPONENTS, MAX_STRENGTH_SCORE, type BoxingMatchOutcome } from '../src/game/minigames';
import {
  EXTORTION_PRESSURE_STEPS,
  clampExtortionDemand,
  createExtortionProtection,
  createExtortionSeededRng,
  generateExtortionTargets,
  resolveExtortionAttempt,
} from '../src/game/extortion';
import type { GameState, KillMethodId } from '../src/game/types';

export type GameCommand =
  | { type: 'advance_month' }
  | { type: 'choose_starting_mafia'; orgId: string }
  | { type: 'activity'; action: Parameters<typeof performActivity>[1] }
  | {
      type: 'extortion_attempt';
      targetId: string;
      amount: number;
      pressureLevels: number[];
      gaveUp: boolean;
    }
  | { type: 'organization'; action: Parameters<typeof performOrgAction>[1] }
  | { type: 'business'; action: Parameters<typeof performBusinessAction>[1] }
  | { type: 'finance'; action: Parameters<typeof performFinanceAction>[1] }
  | { type: 'relationship'; action: Parameters<typeof performRelationshipAction>[1] }
  | { type: 'territory'; action: Parameters<typeof performTerritoryAction>[1] }
  | { type: 'police'; action: Parameters<typeof performPoliceAction>[1] }
  | { type: 'prison_extra'; action: Parameters<typeof performPrisonExtraAction>[1] }
  | { type: 'event_choice'; choiceIndex: number; killMethod?: KillMethodId }
  | { type: 'boxing_event'; choiceIndex: number; opponentId: string }
  | { type: 'travel_district'; districtId: string; districtName: string }
  | { type: 'continue_heir'; chosenHeirId?: string }
  | { type: 'acknowledge_trial' };

export class UnsupportedGameCommandError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'UnsupportedGameCommandError';
  }
}

export function executeGameCommand(
  state: GameState,
  command: GameCommand,
  rng: () => number = serverRandom
) {
  switch (command.type) {
    case 'advance_month':
      return advanceOneMonth(state, rng);
    case 'choose_starting_mafia':
      return chooseStartingMafia(state, command.orgId);
    case 'activity':
      return performActivity(state, sanitizeServerActivity(state, command.action, rng), rng);
    case 'extortion_attempt':
      return executeExtortionAttempt(state, command, rng);
    case 'organization':
      return performOrgAction(state, sanitizeServerOrganizationAction(command.action), rng);
    case 'business':
      return performBusinessAction(state, command.action);
    case 'finance':
      return performFinanceAction(state, command.action);
    case 'relationship':
      return performRelationshipAction(state, sanitizeServerRelationshipAction(state, command.action), rng);
    case 'territory':
      return performTerritoryAction(state, command.action);
    case 'police':
      return performPoliceAction(state, sanitizeServerPoliceAction(command.action, rng), rng);
    case 'prison_extra':
      assertServerVerifiablePrisonAction(command.action);
      return performPrisonExtraAction(state, command.action, rng);
    case 'event_choice': {
      const event = state.pendingEvent;
      const choice = event?.choices[command.choiceIndex];
      if (
        choice?.requiresBoxingMatch ||
        (event?.title === 'Desafio no Clube de Boxe' && choice?.id === 'subir_no_ringue')
      ) {
        throw new UnsupportedGameCommandError('Este desafio precisa de validação de boxe no servidor.');
      }
      if (choice?.requiresKillMethod && !command.killMethod) {
        throw new UnsupportedGameCommandError('Escolha um método para concluir esta decisão.');
      }
      if (command.killMethod && !KILL_METHODS.some((method) => method.id === command.killMethod)) {
        throw new UnsupportedGameCommandError('O método escolhido não é válido.');
      }
      return resolveEventChoice(state, command.choiceIndex, rng, command.killMethod);
    }
    case 'boxing_event': {
      const event = state.pendingEvent;
      const choice = event?.choices[command.choiceIndex];
      if (
        !choice ||
        (!choice.requiresBoxingMatch && !(event?.title === 'Desafio no Clube de Boxe' && choice.id === 'subir_no_ringue'))
      ) {
        throw new UnsupportedGameCommandError('A luta não corresponde ao evento atual.');
      }
      const opponent = BOXING_OPPONENTS.find((fighter) => fighter.id === command.opponentId);
      if (!opponent) throw new UnsupportedGameCommandError('O adversário escolhido não é válido.');
      return resolveBoxingEventChallenge(
        state,
        command.choiceIndex,
        createServerBoxingOutcome(state, opponent, rng)
      );
    }
    case 'travel_district':
      return travelToNewNortDistrict(state, command.districtId, command.districtName);
    case 'continue_heir': {
      const nextState = continueAsHeir(state, rng, command.chosenHeirId);
      return nextState
        ? { nextState, success: true, message: 'A próxima geração assumiu o legado.' }
        : { nextState: state, success: false, message: 'Não foi possível continuar como herdeiro.' };
    }
    case 'acknowledge_trial':
      return {
        nextState: { ...state, pendingTrialCutscene: null },
        success: true,
        message: 'Julgamento concluído.',
      };
  }
}

function executeExtortionAttempt(
  state: GameState,
  command: Extract<GameCommand, { type: 'extortion_attempt' }>,
  rng: () => number
) {
  if (!canPerformPettyCrime(state, 'furto') || state.character.age < 12 || state.police.imprisoned) {
    throw new UnsupportedGameCommandError('Extorsão indisponível no momento.');
  }
  if (
    !Number.isFinite(command.amount) ||
    !Array.isArray(command.pressureLevels) ||
    command.pressureLevels.length < 1 ||
    command.pressureLevels.length > EXTORTION_PRESSURE_STEPS.length ||
    command.pressureLevels.some(
      (level) => !Number.isSafeInteger(level) || level < 0 || level >= EXTORTION_PRESSURE_STEPS.length
    ) ||
    new Set(command.pressureLevels).size !== command.pressureLevels.length
  ) {
    throw new UnsupportedGameCommandError('As escolhas da negociação de extorsão são inválidas.');
  }

  const round = state.roundNumber ?? Math.max(1, (state.fortnightsElapsed ?? 0) + 1);
  const targetSeed = `${state.lifeId ?? `${state.character.firstName}:${state.character.lastName}`}:${round}`;
  const activeProtections = (state.extortionProtections ?? []).filter((protection) => !protection.broken);
  const target = generateExtortionTargets(10, createExtortionSeededRng(targetSeed))
    .filter((entry) => !activeProtections.some((protection) => protection.businessName === entry.businessName))
    .slice(0, 6)
    .find((entry) => entry.id === command.targetId);
  if (!target) throw new UnsupportedGameCommandError('O comércio escolhido não está disponível nesta rodada.');

  const amount = clampExtortionDemand(command.amount);
  let fear = target.fear;
  let resentment = 0;
  let wealth = target.wealth;
  let finalOutcome: 'accepted' | 'refused' | 'police' = 'refused';
  let acceptedProtection;
  for (const pressureLevel of command.pressureLevels) {
    const attempt = resolveExtortionAttempt({
      target: { fear, wealth, personality: target.personality },
      amount,
      pressureLevel,
      currentResentment: resentment,
      rng,
    });
    fear = attempt.fearAfter;
    resentment = attempt.resentmentAfter;
    wealth = attempt.wealthAfter;
    finalOutcome = attempt.outcome;
    if (finalOutcome !== 'refused') break;
  }

  if (finalOutcome === 'accepted') {
    acceptedProtection = createExtortionProtection({
      target,
      amount,
      fear,
      resentment,
      wealth,
      rng,
    });
  }

  if (command.gaveUp && finalOutcome === 'refused') {
    return performActivity(state, { type: 'flee_crime', crimeType: 'furto' }, rng);
  }

  return performActivity(
    state,
    {
      type: 'petty_crime',
      crimeType: 'furto',
      minigameSucceeded: finalOutcome === 'accepted',
      caughtByPolice: finalOutcome === 'police',
      ...(acceptedProtection ? { extortionProtection: acceptedProtection } : {}),
      ...(finalOutcome === 'accepted' ? { baseRewardOverride: amount, crimeLabelOverride: `Extorsão a ${target.businessName}` } : {}),
    },
    rng
  );
}

function serverRandom(): number {
  return randomInt(0, 0x1_0000_0000) / 0x1_0000_0000;
}

function createServerBoxingOutcome(
  state: GameState,
  opponent: (typeof BOXING_OPPONENTS)[number],
  rng: () => number
): BoxingMatchOutcome {
  const strength = Math.max(0, Math.min(MAX_STRENGTH_SCORE, state.character.strengthScore || 0));
  const winChance = Math.max(
    0.18,
    Math.min(0.82, 0.38 + (strength / MAX_STRENGTH_SCORE) * 0.44 - opponent.attackPower / 220)
  );
  const won = rng() < winChance;
  const byKo = won && rng() < 0.28;
  const healthDelta = won ? Math.floor(rng() * 5) : -Math.floor(4 + rng() * 9);
  const opponentName = `${opponent.name} (${opponent.nickname})`;

  return {
    won,
    byKo,
    opponentId: opponent.id,
    opponentName,
    playerHpLeft: Math.max(0, Math.min(100, 100 + healthDelta * 2)),
    opponentHpLeft: won ? 0 : Math.floor(20 + rng() * 65),
    punchesLanded: Math.floor(3 + rng() * 12),
    dodgesCount: Math.floor(rng() * 8),
    healthDelta,
    happinessDelta: won ? 5 : -4,
    strengthGain: won ? opponent.strengthBonus : Math.max(0, Math.floor(opponent.strengthBonus / 2)),
    reputationGain: won ? opponent.repBonus : 0,
    cashReward: won ? opponent.cashPrize : 0,
    summaryText: won
      ? `Você venceu ${opponentName}${byKo ? ' por nocaute' : ' por decisão dos juízes'}.`
      : `Você perdeu a luta contra ${opponentName}, mas ganhou experiência no ringue.`,
  };
}

function sanitizeServerActivity(
  state: GameState,
  action: Parameters<typeof performActivity>[1],
  rng: () => number
): Parameters<typeof performActivity>[1] {
  if (action.type === 'gamble') {
    if (!Number.isFinite(action.stake) || action.stake <= 0 || action.stake > Number.MAX_SAFE_INTEGER) {
      throw new UnsupportedGameCommandError('O valor da aposta é inválido.');
    }
    if (action.casinoGame === 'roleta') {
      if (!isValidRouletteBet(action.rouletteBet)) {
        throw new UnsupportedGameCommandError('A aposta da roleta é inválida.');
      }
      return {
        type: 'gamble',
        stake: action.stake,
        casinoGame: 'roleta',
        rouletteBet: action.rouletteBet,
      };
    }
    if (action.casinoGame === 'caca_niquel') {
      return { type: 'gamble', stake: action.stake, casinoGame: 'caca_niquel' };
    }
    if (action.casinoGame !== undefined && action.casinoGame !== 'dados') {
      throw new UnsupportedGameCommandError('O jogo do cassino escolhido é inválido.');
    }
    if (
      action.chosenNumber !== undefined &&
      (!Number.isSafeInteger(action.chosenNumber) || action.chosenNumber < 1 || action.chosenNumber > 6)
    ) {
      throw new UnsupportedGameCommandError('Escolha um número válido entre 1 e 6.');
    }
    return {
      type: 'gamble',
      stake: action.stake,
      ...(action.chosenNumber === undefined ? {} : { chosenNumber: action.chosenNumber }),
      ...(action.casinoGame === 'dados' ? { casinoGame: 'dados' as const } : {}),
    };
  }

  if (action.type === 'train_vitality') {
    return { type: 'train_vitality' };
  }

  if (action.type === 'play_chess') {
    if (!['easy', 'medium', 'hard'].includes(action.difficulty)) {
      throw new UnsupportedGameCommandError('A dificuldade do xadrez é inválida.');
    }
    const outcomeRoll = rng();
    const outcome =
      outcomeRoll < (action.difficulty === 'easy' ? 0.62 : action.difficulty === 'medium' ? 0.48 : 0.34)
        ? 'checkmate_win'
        : outcomeRoll < 0.78
          ? 'draw_moves'
          : 'checkmate_loss';
    return {
      type: 'play_chess',
      difficulty: action.difficulty,
      outcome,
      playerMoves: Math.floor(12 + rng() * 29),
      intelGain: outcome === 'checkmate_win' ? 4 : outcome === 'checkmate_loss' ? 2 : 3,
    };
  }

  if (action.type === 'boxing_match') {
    const opponent = BOXING_OPPONENTS[Math.floor(rng() * BOXING_OPPONENTS.length)];
    return {
      type: 'boxing_match',
      ...createServerBoxingOutcome(state, opponent, rng),
      allowEventChallenge: false,
    };
  }

  if (action.type === 'petty_crime') {
    if (!['furto', 'fraude', 'roubo_carro', 'contrabando', 'assalto'].includes(action.crimeType)) {
      throw new UnsupportedGameCommandError('O tipo de operação é inválido.');
    }
    const protection = action.extortionProtection
      ? state.extortionProtections?.find((item) => item.id === action.extortionProtection?.id)
      : undefined;
    if (action.extortionProtection && !protection) {
      throw new UnsupportedGameCommandError('A proteção comercial não existe nesta vida.');
    }
    return {
      type: 'petty_crime',
      crimeType: action.crimeType,
      ...(protection ? { extortionProtection: protection } : {}),
    };
  }

  assertServerVerifiableActivity(action);
  return action;
}

function isValidRouletteBet(value: unknown): value is RouletteBet {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const bet = value as Record<string, unknown>;
  if (bet.kind === 'cor') return bet.color === 'vermelho' || bet.color === 'preto';
  if (bet.kind === 'paridade') return bet.parity === 'par' || bet.parity === 'impar';
  return bet.kind === 'numero' && Number.isSafeInteger(bet.number) && Number(bet.number) >= 0 && Number(bet.number) <= 36;
}

function assertServerVerifiableActivity(action: Parameters<typeof performActivity>[1]): void {
  const record = action as Record<string, unknown>;
  if (
    action.type === 'play_chess' ||
    [
      'outcome',
      'playerMoves',
      'intelGain',
      'minigameGain',
      'repsCompleted',
      'perfectReps',
      'won',
      'healthDelta',
      'strengthGain',
      'minigameMultiplier',
      'suspicionMultiplier',
      'caughtByPolice',
      'policeOutcome',
      'minigameSucceeded',
      'baseRewardOverride',
      'crimeLabelOverride',
      'rolledNumber',
      'rouletteDrawnNumber',
      'slotSymbols',
    ].some((field) => field in record)
  ) {
    throw new UnsupportedGameCommandError('O resultado deste minijogo ainda não é validado pelo servidor.');
  }
}

function sanitizeServerOrganizationAction(
  action: Parameters<typeof performOrgAction>[1]
): Parameters<typeof performOrgAction>[1] {
  if (action.type === 'mission') {
    return { type: 'mission', missionId: action.missionId };
  }
  return action;
}

function sanitizeServerRelationshipAction(
  state: GameState,
  action: Parameters<typeof performRelationshipAction>[1]
): Parameters<typeof performRelationshipAction>[1] {
  if (action.type === 'date_new') {
    return { type: 'date_new' };
  }
  if (action.type === 'make_friend') {
    return { type: 'make_friend' };
  }
  if ('personSnapshot' in action && action.personSnapshot) {
    const person = state.relationships.find(
      (relationship) => relationship.id === action.personId && relationship.alive
    );
    if (!person) {
      throw new UnsupportedGameCommandError('Este contato ainda não existe no estado confirmado pelo servidor.');
    }
  }
  if ('conversation' in action || 'personSnapshot' in action) {
    const { conversation: _conversation, personSnapshot: _personSnapshot, ...trustedAction } = action;
    return trustedAction;
  }
  return action;
}

function sanitizeServerPoliceAction(
  action: Parameters<typeof performPoliceAction>[1],
  rng: () => number
): Parameters<typeof performPoliceAction>[1] {
  if (action.type === 'prison_work_program') {
    const stonesBroken = Math.floor(rng() * 6);
    return {
      type: 'prison_work_program',
      stonesBroken,
      perfectStrikes: Math.floor(rng() * (stonesBroken + 1)),
    };
  }
  if (action.type === 'prison_serve_food') {
    return {
      type: 'prison_serve_food',
      servedPlates: Math.floor(rng() * 5),
      targetPlates: 4,
      spills: Math.floor(rng() * 3),
    };
  }
  if (action.type === 'prison_escape') {
    return { type: 'prison_escape', escapeBonus: rng() * 0.28 };
  }
  return action;
}

function assertServerVerifiablePrisonAction(
  action: Parameters<typeof performPrisonExtraAction>[1]
): void {
  const record = action as Record<string, unknown>;
  if (['score', 'result', 'success', 'steps', 'perfectStrikes', 'stonesBroken'].some((field) => field in record)) {
    throw new UnsupportedGameCommandError('Este minijogo precisa ser validado pelo servidor.');
  }
}
