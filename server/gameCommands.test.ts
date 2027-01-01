import assert from 'node:assert/strict';
import test from 'node:test';
import { DEFAULT_AVATAR } from '../src/game/constants';
import { createNewLife } from '../src/game/engine';
import type { BoxingMatchOutcome } from '../src/game/minigames';
import type { GameEvent } from '../src/game/types';
import { createExtortionSeededRng, generateExtortionTargets } from '../src/game/extortion';
import { executeGameCommand, UnsupportedGameCommandError } from './gameCommands';

function makeGame() {
  return createNewLife({
    firstName: 'Teste',
    lastName: 'Servidor',
    birthCity: 'New Nort',
    country: 'Brasil',
    avatar: DEFAULT_AVATAR,
  });
}

test('comandos aceitos são executados pelo motor do servidor', () => {
  const state = makeGame();
  const result = executeGameCommand(state, { type: 'advance_month' });

  assert.notEqual(result.nextState, state);
  assert.equal(result.nextState.fortnightsElapsed, (state.fortnightsElapsed ?? 0) + 1);
});

test('resultado da luta é recalculado no servidor, ignorando o desfecho do navegador', () => {
  const state = makeGame();
  state.character.age = 30;
  const clientOutcome: BoxingMatchOutcome = {
    won: false,
    byKo: false,
    opponentId: 'opponent',
    opponentName: 'Adversário',
    playerHpLeft: 100,
    opponentHpLeft: 0,
    punchesLanded: 1,
    dodgesCount: 0,
    healthDelta: 0,
    happinessDelta: 0,
    strengthGain: 0,
    reputationGain: 0,
    cashReward: 0,
    summaryText: 'Resultado adulterado pelo cliente',
  };

  const result = executeGameCommand(
    state,
    { type: 'activity', action: { type: 'boxing_match', ...clientOutcome } },
    () => 0
  );

  assert.ok('success' in result && result.success);
  assert.match(result.message, /Você venceu/);
  assert.doesNotMatch(result.message, /Resultado adulterado pelo cliente/);
});

test('desafio de boxe usa o adversário escolhido e calcula o combate no servidor', () => {
  const state = makeGame();
  state.character.age = 30;
  state.pendingEvent = {
    id: 'boxing-challenge-test',
    title: 'Desafio de Boxe',
    category: 'vida',
    narrative: 'Convite para lutar.',
    choices: [
      {
        id: 'accept-boxing',
        label: 'Aceitar',
        requiresBoxingMatch: true,
        outcomeText: 'A luta terminou.',
        effects: {},
      },
    ],
  };

  const result = executeGameCommand(
    state,
    { type: 'boxing_event', choiceIndex: 0, opponentId: 'boxer_amador' },
    () => 0
  );

  assert.ok('outcomeText' in result);
  assert.match(result.outcomeText, /Você venceu/);
  assert.equal(result.nextState.pendingEvent, null);
});

test('resultado de xadrez e ganho de inteligência não vêm do navegador', () => {
  const state = makeGame();
  state.character.age = 30;

  const result = executeGameCommand(
    state,
    {
      type: 'activity',
      action: {
        type: 'play_chess',
        difficulty: 'hard',
        outcome: 'checkmate_loss',
        playerMoves: 1,
        intelGain: 12,
      },
    },
    () => 0
  );

  assert.ok('success' in result && result.success);
  assert.match(result.message, /Venceu por xeque-mate/);
  assert.doesNotMatch(result.message, /Foi derrotado/);
  assert.equal(result.nextState.character.attributes.inteligencia, state.character.attributes.inteligencia + 4);
});

test('resultado do dado é sorteado no servidor, ignorando o número enviado pelo cliente', () => {
  const state = makeGame();
  state.character.age = 30;
  state.finances.cash = 1000;

  const result = executeGameCommand(
    state,
    {
      type: 'activity',
      action: { type: 'gamble', stake: 100, chosenNumber: 6, rolledNumber: 6 },
    },
    () => 0
  );

  assert.ok('success' in result);
  assert.equal(result.success, false);
  assert.match(result.message, /dado caiu em 1/);
  assert.equal(result.nextState.finances.cash, 900);
});

test('roleta sorteia no servidor e não usa o número enviado pelo cliente', () => {
  const state = makeGame();
  state.character.age = 30;
  state.finances.cash = 1000;

  const result = executeGameCommand(
    state,
    {
      type: 'activity',
      action: {
        type: 'gamble',
        stake: 100,
        casinoGame: 'roleta',
        rouletteBet: { kind: 'numero', number: 36 },
        rouletteDrawnNumber: 0,
      },
    },
    () => 36 / 37
  );

  assert.ok('success' in result);
  assert.equal(result.success, true);
  assert.equal(result.nextState.finances.cash, 4500);
});

test('caça-níquel sorteia os símbolos no servidor', () => {
  const state = makeGame();
  state.character.age = 30;
  state.finances.cash = 1000;

  const result = executeGameCommand(
    state,
    {
      type: 'activity',
      action: {
        type: 'gamble',
        stake: 100,
        casinoGame: 'caca_niquel',
        slotSymbols: ['limao', 'limao', 'limao'],
      },
    },
    () => 0
  );

  assert.ok('success' in result);
  assert.equal(result.success, true);
  assert.equal(result.nextState.finances.cash, 5900);
});

test('resultado do treino não aceita ganhos e repetições enviados pelo navegador', () => {
  const state = makeGame();
  state.character.age = 30;
  state.character.attributes.saude = 50;

  const result = executeGameCommand(
    state,
    {
      type: 'activity',
      action: {
        type: 'train_vitality',
        minigameGain: 4,
        repsCompleted: 10,
        perfectReps: 10,
        ratingLabel: 'Pontuação máxima adulterada',
      },
    },
    () => 0
  );

  assert.ok('success' in result && result.success);
  assert.equal(result.nextState.character.attributes.saude, 51);
  assert.doesNotMatch(result.message, /Pontuação máxima adulterada/);
});

test('resultado de crime e multiplicadores são determinados pelo motor do servidor', () => {
  const state = makeGame();
  state.character.age = 30;
  state.finances.cash = 1000;

  const result = executeGameCommand(
    state,
    {
      type: 'activity',
      action: {
        type: 'petty_crime',
        crimeType: 'fraude',
        minigameMultiplier: 1.75,
        suspicionMultiplier: 0.5,
        caughtByPolice: true,
        policeOutcome: 'flagrante',
        minigameSucceeded: false,
        baseRewardOverride: 100_000_000,
        crimeLabelOverride: 'Rótulo adulterado',
      },
    },
    () => 0.99
  );

  assert.ok('success' in result && result.success);
  assert.ok(result.nextState.finances.cash > state.finances.cash);
  assert.ok(result.nextState.finances.cash < state.finances.cash + 100_000);
  assert.equal(result.nextState.police.activeCase, null);
  assert.doesNotMatch(result.message, /Rótulo adulterado/);
});

test('extorsão valida o alvo e cria a proteção com resultado calculado no servidor', () => {
  const state = makeGame();
  state.character.age = 30;
  state.membership = {
    orgId: state.organizations[0].id,
    rank: 'Soldado',
    monthsInOrg: 0,
    yearsInOrg: 0,
    missionsCompleted: 0,
    alias: 'Teste',
  };
  const round = state.roundNumber ?? Math.max(1, (state.fortnightsElapsed ?? 0) + 1);
  const seed = `${state.lifeId ?? `${state.character.firstName}:${state.character.lastName}`}:${round}`;
  const [target] = generateExtortionTargets(10, createExtortionSeededRng(seed));
  let draw = 0;

  const result = executeGameCommand(
    state,
    {
      type: 'extortion_attempt',
      targetId: target.id,
      amount: 1000,
      pressureLevels: [0],
      gaveUp: false,
    },
    () => (draw++ % 2 === 0 ? 0.99 : 0)
  );

  assert.ok('success' in result && result.success);
  assert.equal(result.nextState.extortionProtections?.length, 1);
  assert.equal(result.nextState.extortionProtections?.[0].businessName, target.businessName);
  assert.equal(result.nextState.extortionProtections?.[0].monthlyAmount, 1000);
});

test('extorsão rejeita alvo não gerado para a rodada', () => {
  const state = makeGame();
  state.character.age = 30;
  state.membership = {
    orgId: state.organizations[0].id,
    rank: 'Soldado',
    monthsInOrg: 0,
    yearsInOrg: 0,
    missionsCompleted: 0,
    alias: 'Teste',
  };

  assert.throws(
    () =>
      executeGameCommand(state, {
        type: 'extortion_attempt',
        targetId: 'alvo-inventado',
        amount: 1000,
        pressureLevels: [0],
        gaveUp: false,
      }),
    UnsupportedGameCommandError
  );
});

test('resultado da oficina prisional é calculado sem confiar na pontuação do navegador', () => {
  const state = makeGame();
  state.police.imprisoned = true;
  state.police.prisonDaysLeft = 180;
  const cashBefore = state.finances.cash;

  const result = executeGameCommand(
    state,
    {
      type: 'police',
      action: { type: 'prison_work_program', stonesBroken: 5, perfectStrikes: 5 },
    },
    () => 0
  );

  assert.ok('success' in result && result.success);
  assert.equal(result.nextState.finances.cash, cashBefore + 150);
  assert.match(result.message, /Turno Parcial/);
});

test('resultado do refeitório prisional é determinado pelo servidor', () => {
  const state = makeGame();
  state.police.imprisoned = true;
  state.police.prisonDaysLeft = 180;
  const respectBefore = state.police.prisonRespect;

  const result = executeGameCommand(
    state,
    {
      type: 'police',
      action: { type: 'prison_serve_food', servedPlates: 4, targetPlates: 4, spills: 0 },
    },
    () => 0
  );

  assert.ok('success' in result && result.success);
  assert.equal(result.nextState.police.prisonRespect, respectBefore + 2);
  assert.match(result.message, /Turno Encerrado/);
});

test('bônus de fuga enviado pelo cliente não altera a chance no servidor', () => {
  const state = makeGame();
  state.police.imprisoned = true;
  state.police.prisonDaysLeft = 180;
  state.character.attributes.saude = 50;
  state.character.attributes.inteligencia = 0;
  const rolls = [0, 0.2, 0.9];

  const result = executeGameCommand(
    state,
    { type: 'police', action: { type: 'prison_escape', escapeBonus: 0.28 } },
    () => rolls.shift() ?? 0.9
  );

  assert.ok('success' in result);
  assert.equal(result.success, false);
  assert.match(result.message, /Fuga frustrada/);
});

test('missões chegam ao motor sem usar multiplicadores do navegador', () => {
  const state = makeGame();
  state.character.age = 30;
  const result = executeGameCommand(
    state,
    {
      type: 'organization',
      action: {
        type: 'mission',
        missionId: 'street-patrol',
        minigameMultiplier: 1.75,
        suspicionMultiplier: 0.5,
      },
    },
    () => 0.99
  );

  assert.ok('success' in result);
  assert.equal(result.success, false);
  assert.match(result.message, /Família primeiro/);
});

test('conversas usam a relação e o resultado do servidor, não deltas ou falas do cliente', () => {
  const state = makeGame();
  state.character.age = 30;
  const person = state.relationships.find((relationship) => relationship.alive);
  assert.ok(person);

  const result = executeGameCommand(
    state,
    {
      type: 'relationship',
      action: {
        type: 'talk',
        personId: person.id,
        conversation: {
          relationDelta: 10,
          trustDelta: 10,
          closingLine: 'Resultado adulterado pelo cliente',
        },
      },
    },
    () => 0
  );

  assert.ok('success' in result);
  assert.doesNotMatch(result.message, /Resultado adulterado pelo cliente/);
});

test('novos contatos são gerados no servidor, sem aceitar perfis do navegador', () => {
  const state = makeGame();
  state.character.age = 30;

  const result = executeGameCommand(
    state,
    {
      type: 'relationship',
      action: {
        type: 'make_friend',
        candidate: {
          name: 'Perfil adulterado',
          gender: 'M',
          age: 99,
          personality: 'adulterada',
          profession: 'adulterada',
          avatar: DEFAULT_AVATAR,
        },
        conversation: {
          relationDelta: 10,
          trustDelta: 10,
          closingLine: 'Fala adulterada',
        },
      },
    },
    () => 0
  );

  assert.ok('success' in result && result.success);
  assert.doesNotMatch(result.message, /Perfil adulterado|Fala adulterada/);
  assert.equal(result.nextState.relationships.at(-1)?.age, 27);
});

test('método de assassinato é uma escolha; o desfecho continua no motor do servidor', () => {
  const state = makeGame();
  const event: GameEvent = {
    id: 'server-kill-choice-test',
    title: 'Teste',
    category: 'crime',
    narrative: 'Teste de resolução server-side.',
    choices: [
      {
        id: 'execute',
        label: 'Executar',
        requiresKillMethod: true,
        outcomeText: 'Ação concluída.',
        effects: {},
        failChance: 0,
      },
    ],
  };
  state.pendingEvent = event;
  const result = executeGameCommand(state, {
    type: 'event_choice',
    choiceIndex: 0,
    killMethod: 'tiros',
  });

  assert.ok('outcomeText' in result);
  assert.match(result.outcomeText, /Ação concluída\./);
  assert.equal(result.nextState.pendingEvent, null);
});

test('permite escolher método na ação de eliminar membro', () => {
  const state = makeGame();
  state.character.age = 30;
  const result = executeGameCommand(state, {
    type: 'organization',
    action: {
      type: 'eliminate_member',
      slotKey: 'soldado-1',
      memberId: 'soldado-1',
      memberName: 'Alvo',
      memberRank: 'Soldado',
      killMethod: 'tiros',
    },
  });

  assert.ok('success' in result);
  assert.equal(result.success, false);
  assert.match(result.message, /Família/);
});
