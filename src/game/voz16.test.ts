import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_AVATAR } from './constants';
import {
  addOrAccumulateCase,
  advanceOneMonth,
  calculateProjectedMonthlyExpenses,
  createNewLife,
  getLegalChargeNames,
  getParoleStatus,
  isLawyerRehireBlocked,
  isOnParole,
  performPoliceAction,
  resolveEventChoice,
} from './engine';
import {
  advanceExtortionProtections,
  extortionDenounceChance,
  extortionTension,
} from './extortion';
import { parseTimelineValues } from './timelineFormat';
import { ExtortionProtection, GameState } from './types';

function newState(): GameState {
  const state = createNewLife(
    {
      firstName: 'Teste',
      lastName: 'Moretti',
      birthCity: 'New Nort',
      country: 'Brasil',
      avatar: DEFAULT_AVATAR,
    },
    () => 0.5
  );
  state.character.age = 30;
  state.character.attributes.saude = 90;
  state.character.attributes.reputacao = 50;
  state.finances.cash = 500000;
  state.pendingEvent = null;
  return state;
}

/** Preso elegível à condicional: 60% de 300 dias cumpridos, restam 120. */
function imprisonedEligible(): GameState {
  const state = newState();
  state.police.imprisoned = true;
  state.police.prisonCrimeSeverity = 1;
  state.police.prisonSentenceTotalDays = 300;
  state.police.prisonDaysLeft = 120;
  state.police.prisonGoodBehavior = 90;
  state.police.prisonParoleBonus = 0;
  state.police.lastParoleAttemptStep = -99;
  state.police.lawyerTier = 'adv_valentina_moretti';
  state.police.paroleRequiredPct = 30;
  return state;
}

function protection(overrides: Partial<ExtortionProtection> = {}): ExtortionProtection {
  return {
    id: 'protecao_voz16',
    businessType: 'Padaria',
    businessName: 'Forno da Praça',
    ownerName: 'Maria Ferreira',
    ownerGender: 'F',
    monthlyAmount: 2000,
    fear: 60,
    resentment: 10,
    wealth: 50,
    personality: 'pragmatico',
    broken: false,
    monthsPaid: 2,
    overdueRounds: 0,
    ...overrides,
  };
}

test('décima sexta rodada: condicional concedida mantém a pena restante e diminui por rodada', () => {
  const granted = performPoliceAction(imprisonedEligible(), { type: 'prison_parole' }, () => 0);
  assert.equal(granted.success, true);
  const state = granted.nextState;
  assert.equal(state.police.imprisoned, false);
  // A pena restante não é zerada ao conceder.
  assert.equal(state.police.prisonDaysLeft, 120);
  assert.equal(state.police.paroleActive, true);
  assert.equal(state.police.paroleDaysLeft, 120);
  assert.equal(state.police.paroleRoundsLeft, 4);
  assert.equal(state.police.paroleSentenceTotalDays, 300);
  assert.equal(isOnParole(state), true);
  assert.deepEqual(getParoleStatus(state), {
    active: true,
    daysLeft: 120,
    roundsLeft: 4,
    sentenceTotalDays: 300,
  });
  // Desfecho registrado para a cena do juiz.
  assert.equal(state.police.paroleOutcome?.granted, true);
  assert.equal(state.police.paroleOutcome?.roundsLeft, 4);

  const advanced = advanceOneMonth(state, () => 0.99);
  assert.equal(advanced.nextState.police.paroleDaysLeft, 90);
  assert.equal(advanced.nextState.police.paroleRoundsLeft, 3);
  assert.equal(advanced.nextState.police.prisonDaysLeft, 90);
  assert.ok(advanced.logs.some((log) => log.includes('Liberdade condicional em curso')));

  // Última rodada da condicional: cumpre e encerra de vez.
  const lastRound = advanced.nextState;
  lastRound.police.paroleDaysLeft = 30;
  lastRound.police.paroleRoundsLeft = 1;
  lastRound.police.prisonDaysLeft = 30;
  const finished = advanceOneMonth(lastRound, () => 0.99);
  assert.equal(finished.nextState.police.paroleActive, false);
  assert.equal(finished.nextState.police.prisonDaysLeft, 0);
  assert.equal(isOnParole(finished.nextState), false);
  assert.ok(
    finished.nextState.timeline.some((entry) => entry.title === 'Condicional Cumprida e Direitos Renovados')
  );
});

test('décima sexta rodada: condicional negada registra paroleOutcome mesmo com success falso', () => {
  const denied = performPoliceAction(imprisonedEligible(), { type: 'prison_parole' }, () => 0.99);
  assert.equal(denied.success, false);
  assert.equal(denied.nextState.police.imprisoned, true);
  assert.equal(denied.nextState.police.paroleActive, false);
  assert.equal(denied.nextState.police.paroleOutcome?.granted, false);
  assert.equal(denied.nextState.police.paroleOutcome?.daysLeft, 120);
  assert.ok(denied.nextState.timeline.some((entry) => entry.title === 'Condicional Negada'));
});

test('décima sexta rodada: processo novo revoga a condicional e o restante continua devido', () => {
  const granted = performPoliceAction(imprisonedEligible(), { type: 'prison_parole' }, () => 0);
  const state = granted.nextState;
  addOrAccumulateCase(state, {
    id: 'case_voz16',
    charge: 'Furto',
    severity: 1,
    isOrganizedCrime: false,
    evidenceStrength: 70,
    bailAmount: 9000,
    interrogated: false,
    fortnightsPending: 0,
  });
  assert.equal(state.police.imprisoned, true);
  assert.equal(state.police.paroleActive, false);
  assert.equal(state.police.prisonDaysLeft, 120);
  assert.equal(state.police.activeCase?.charge, 'Furto');
  assert.ok(state.timeline.some((entry) => entry.title === 'Condicional Revogada'));

  // Absolvido do processo novo, continua preso pelo restante revogado.
  const acquitted = performPoliceAction(state, { type: 'face_trial' }, () => 0);
  assert.equal(acquitted.success, true);
  assert.equal(acquitted.nextState.police.activeCase, null);
  assert.equal(acquitted.nextState.police.imprisoned, true);
  assert.equal(acquitted.nextState.police.prisonDaysLeft, 120);
});

test('décima sexta rodada: condenado durante a condicional soma pena nova ao restante', () => {
  const granted = performPoliceAction(imprisonedEligible(), { type: 'prison_parole' }, () => 0);
  const state = granted.nextState;
  addOrAccumulateCase(state, {
    id: 'case_voz16_condenacao',
    charge: 'Furto',
    severity: 1,
    isOrganizedCrime: false,
    evidenceStrength: 95,
    bailAmount: 9000,
    interrogated: false,
    fortnightsPending: 0,
  });
  // Sorteio alto: sem absolvição, sem fiança, pena nova de 12 rodadas.
  const convicted = performPoliceAction(state, { type: 'face_trial' }, () => 0.99);
  assert.equal(convicted.success, false);
  assert.equal(convicted.nextState.police.imprisoned, true);
  assert.equal(convicted.nextState.police.prisonDaysLeft, 120 + 360);
});

test('décima sexta rodada: save antigo sem campos de condicional e advogado não quebra', () => {
  const state = newState();
  const legacy = JSON.parse(JSON.stringify(state)) as GameState;
  delete legacy.police.paroleActive;
  delete legacy.police.paroleDaysLeft;
  delete legacy.police.paroleRoundsLeft;
  delete legacy.police.paroleSentenceTotalDays;
  delete legacy.police.paroleOutcome;
  delete legacy.police.lawyerRescindedTier;
  delete legacy.police.lawyerRescindedStep;
  assert.equal(isOnParole(legacy), false);
  assert.equal(isLawyerRehireBlocked(legacy, 'adv_beatriz_almeida'), false);
  const advanced = advanceOneMonth(legacy, () => 0.99);
  assert.equal(advanced.nextState.character.alive, true);
});

test('décima sexta rodada: tensão crítica denuncia mesmo com medo alto, chance crescente', () => {
  const tension82 = protection({
    monthlyAmount: 2000,
    wealth: 50,
    resentment: 100,
    fear: 90,
    overdueRounds: 3,
  });
  const tension100 = protection({
    monthlyAmount: 10000,
    wealth: 20,
    resentment: 100,
    fear: 90,
  });
  assert.ok(extortionTension(tension82) >= 80 && extortionTension(tension82) < 100);
  assert.equal(extortionTension(tension100), 100);
  // Medo alto bloqueava a regra clássica; a tensão crítica denuncia mesmo assim.
  assert.ok(extortionDenounceChance(tension82) > 0);
  assert.ok(extortionDenounceChance(tension100) > extortionDenounceChance(tension82));
  // Abaixo de oitenta e sem rancor/medo da regra clássica, não denuncia.
  assert.equal(extortionDenounceChance(protection({ resentment: 40, fear: 90 })), 0);
});

test('décima sexta rodada: denúncia abre processo de extorsão, tira reputação e não duplica', () => {
  const state = newState();
  state.extortionProtections = [
    protection({
      monthlyAmount: 10000,
      wealth: 20,
      resentment: 100,
      fear: 90,
      overdueRounds: 1,
    }),
  ];
  const reputationBefore = state.character.attributes.reputacao;
  const advanced = advanceOneMonth(state, () => 0);
  const next = advanced.nextState;
  assert.equal(next.extortionProtections?.[0].broken, true);
  assert.ok(next.police.activeCase);
  assert.deepEqual(getLegalChargeNames(next.police.activeCase!), [
    'Extorsão contra Forno da Praça',
  ]);
  assert.ok(next.character.attributes.reputacao < reputationBefore);
  assert.ok(next.timeline.some((entry) => entry.title.startsWith('Denúncia de Extorsão')));
  assert.ok(advanced.logs.some((log) => log.includes('Processo de extorsão aberto')));

  // Comércio já denunciado não gera outra acusação igual na rodada seguinte.
  const again = advanceOneMonth(next, () => 0.99);
  const extortionCharges = again.nextState.police.activeCase
    ? getLegalChargeNames(again.nextState.police.activeCase).filter((name) =>
        name.startsWith('Extorsão contra')
      )
    : [];
  assert.equal(extortionCharges.length, 1);
});

test('décima sexta rodada: comércio em atraso ou quebrado só notifica, sem estado de tela', () => {
  const overdue = advanceExtortionProtections(
    [protection({ monthlyAmount: 6500, wealth: 50, resentment: 50, fear: 90 })],
    (() => {
      const rolls = [0.99, 0.99, 0];
      return () => rolls.shift() ?? 0.99;
    })()
  );
  assert.equal(overdue.overdueNow.length, 1);
  assert.equal(overdue.totalPaid, 0);

  const state = newState();
  state.extortionProtections = [
    protection({ monthlyAmount: 6500, wealth: 50, resentment: 50, fear: 90, overdueRounds: 1 }),
  ];
  const advanced = advanceOneMonth(state, () => 0.99);
  // Sem pagamento e sem nenhum estado pendente de tela por causa do comércio.
  // Evento da rodada pode existir; o comércio não cria tela própria.
  assert.equal(advanced.nextState.pendingTrialCutscene ?? null, null);
  assert.equal(advanced.nextState.police.paroleOutcome ?? null, null);
});

test('décima sexta rodada: evento da Família mostra ganho líquido e bruto além do tributo', () => {
  const state = newState();
  state.membership = {
    orgId: state.organizations[0].id,
    rank: 'Soldado',
    monthsInOrg: 30,
    yearsInOrg: 2,
    missionsCompleted: 5,
    alias: 'Teste "Moretti"',
    notoriety: 10,
    totalMafiaProfit: 0,
    totalTributePaid: 0,
  };
  const cashBefore = state.finances.cash;
  state.pendingEvent = {
    id: 'evento_voz16_lucro',
    title: 'Operação da Família',
    category: 'organizacao',
    narrative: 'A Família lucrou com a operação.',
    choices: [
      {
        id: 'aceitar',
        label: 'Aceitar a parte',
        outcomeText: 'A operação rendeu bem para todos.',
        effects: { cash: 10000 },
      },
    ],
  };
  const resolved = resolveEventChoice(state, 0, () => 0.5);
  // Lucrou de fato o líquido: bruto menos trinta por cento de tributo.
  assert.equal(resolved.nextState.finances.cash, cashBefore + 7000);
  assert.ok(resolved.outcomeText.includes('+$7.000 líquidos'));
  assert.ok(resolved.outcomeText.includes('+$10.000 brutos'));
  assert.ok(resolved.outcomeText.includes('30% Tributo: -$3.000'));
  const entry = resolved.nextState.timeline[0];
  assert.ok(entry.description.includes('+$7.000 líquidos'));
  const parsed = parseTimelineValues(entry.description);
  assert.deepEqual(
    parsed.values.map((value) => value.text),
    ['+$7.000 líquidos', '+$10.000 brutos', '30% Tributo: -$3.000']
  );
});

test('décima sexta rodada: encerrar advogado bloqueia o mesmo até a próxima rodada', () => {
  const state = newState();
  const hired = performPoliceAction(
    state,
    { type: 'hire_lawyer', tier: 'adv_beatriz_almeida' },
    () => 0.5
  );
  assert.equal(hired.success, true);
  const rescinded = performPoliceAction(hired.nextState, { type: 'rescind_lawyer' }, () => 0.5);
  assert.equal(rescinded.success, true);
  assert.equal(rescinded.nextState.police.lawyerRescindedTier, 'adv_beatriz_almeida');
  assert.equal(
    rescinded.nextState.police.lawyerRescindedStep,
    rescinded.nextState.fortnightsElapsed
  );
  assert.equal(isLawyerRehireBlocked(rescinded.nextState, 'adv_beatriz_almeida'), true);
  assert.equal(isLawyerRehireBlocked(rescinded.nextState, 'adv_valentina_moretti'), false);

  const sameAgain = performPoliceAction(
    rescinded.nextState,
    { type: 'hire_lawyer', tier: 'adv_beatriz_almeida' },
    () => 0.5
  );
  assert.equal(sameAgain.success, false);
  assert.ok(sameAgain.message.includes('próxima rodada'));

  // Outro advogado pode ser contratado na mesma rodada.
  const other = performPoliceAction(
    rescinded.nextState,
    { type: 'hire_lawyer', tier: 'adv_valentina_moretti' },
    () => 0.5
  );
  assert.equal(other.success, true);

  // Na rodada seguinte, o mesmo advogado volta a poder ser contratado.
  const nextRound = advanceOneMonth(rescinded.nextState, () => 0.99).nextState;
  assert.equal(isLawyerRehireBlocked(nextRound, 'adv_beatriz_almeida'), false);
  const rehired = performPoliceAction(
    nextRound,
    { type: 'hire_lawyer', tier: 'adv_beatriz_almeida' },
    () => 0.5
  );
  assert.equal(rehired.success, true);
});

test('décima sexta rodada: fechamento soma alimentação ao custo de vida sem linha própria', () => {
  const state = newState();
  state.lifestylePlans = { foodPlanId: 'caseira', gymPlanId: 'nenhuma', healthPlanId: 'nenhum' };
  const projected = calculateProjectedMonthlyExpenses(state);
  // Custo de vida base de 190 mais 360 do plano caseiro, sem linha separada.
  assert.equal(projected.livingCost, 190 + 360);
  assert.equal(projected.lifestyleCost, 0);

  const advanced = advanceOneMonth(state, () => 0.99);
  const items = advanced.summary.items;
  assert.equal(items.some((item) => item.id === 'lifestyle_food'), false);
  assert.equal(
    items.some((item) => /alimenta|refeiç/i.test(`${item.label} ${item.detail ?? ''}`)),
    false
  );
  const living = items.find((item) => item.id === 'living_cost');
  assert.ok(living);
  assert.equal(living.amount, -(190 + 360));
  // O plano continua ativo e valendo os efeitos de estilo de vida.
  assert.equal(advanced.nextState.lifestylePlans?.foodPlanId, 'caseira');
});
