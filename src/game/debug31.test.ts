import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  addOrAccumulateCase,
  advanceOneMonth,
  createTestLife,
  getParoleEligibility,
  importGameJson,
  performFinanceAction,
  performPoliceAction,
} from './engine';
import { GAME_VERSION, INITIAL_TERRITORIES } from './constants';
import type { LegalCase } from './types';

const read = (relative: string) => fs.readFileSync(path.join(process.cwd(), relative), 'utf8');

function caseFixture(overrides: Partial<LegalCase>): LegalCase {
  return {
    id: 'caso_debug',
    charge: 'Fraude Documental',
    severity: 1,
    isOrganizedCrime: false,
    evidenceStrength: 40,
    bailAmount: 4000,
    interrogated: false,
    fortnightsPending: 0,
    charges: [
      { charge: 'Fraude Documental', severity: 1, isOrganizedCrime: false, bailAmount: 4000 },
    ],
    ...overrides,
  };
}

test('mega debug: versão exibida sobe para v0.3', () => {
  assert.equal(GAME_VERSION, '0.3');
});

test('mega debug: territórios são os cinco distritos de New Nort, sem nomes antigos', () => {
  assert.deepEqual(
    INITIAL_TERRITORIES.map((t) => t.name),
    ['Corino', 'Nort Dange', 'Orkle', 'Bronx', 'Atlantic']
  );
  const constants = read('src/game/constants.ts');
  for (const old of ['Cais do Norte', 'Centro Financeiro', 'Colina Real', 'Porto Velho', 'Bairro Dourado', 'Vila Antiga', 'Zona Industrial', 'Distrito Sul']) {
    assert.ok(!constants.includes(`name: '${old}'`), old);
  }
});

test('mega debug: save antigo com territórios antigos migra para os distritos preservando controle', () => {
  const state = createTestLife(() => 0.5);
  const legacy = JSON.parse(JSON.stringify(state));
  legacy.territories = [
    { id: 'cais_norte', name: 'Cais do Norte', description: '', wealth: 72, influence: 68, dominantOrgId: 'ndrangheta', disputeLevel: 35, potentialIncome: 48000, playerControl: 64, svgPath: '', labelX: 0, labelY: 0 },
    { id: 'porto_velho', name: 'Porto Velho', description: '', wealth: 58, influence: 74, dominantOrgId: 'belladonna', disputeLevel: 42, potentialIncome: 38000, playerControl: 20, svgPath: '', labelX: 0, labelY: 0 },
  ];
  legacy.character.homeTerritoryId = 'cais_norte';
  legacy.timeline = [
    { id: 'tl1', age: 30, day: 1, month: 1, year: 2000, category: 'territorio', title: 'Incursão Rival em Cais do Norte', description: 'Conflito no Cais do Norte e no Porto Velho.' },
  ];
  const migrated = importGameJson(JSON.stringify(legacy));
  assert.ok(migrated);
  assert.equal(migrated.territories.length, 5);
  assert.equal(migrated.territories.find((t) => t.id === 'orkle')?.playerControl, 64);
  assert.equal(migrated.character.homeTerritoryId, 'orkle');
  assert.ok(!JSON.stringify(migrated.timeline).includes('Cais do Norte'));
  assert.ok(!JSON.stringify(migrated.timeline).includes('Porto Velho'));
});

test('mega debug: condicional não solta detido aguardando julgamento', () => {
  const state = createTestLife(() => 0.5);
  state.police.imprisoned = true;
  state.police.prisonDaysLeft = 100;
  state.police.prisonSentenceTotalDays = 1000;
  state.police.prisonGoodBehavior = 90;
  state.police.activeCase = caseFixture({ detainedAwaitingTrial: true, trialPrepRoundsLeft: 2 });
  assert.equal(getParoleEligibility(state).eligible, false);
});

test('mega debug: acusação passiva não revoga fiança como reincidência', () => {
  const state = createTestLife(() => 0.5);
  state.police.imprisoned = false;
  state.police.activeCase = caseFixture({
    bailGrantedByJudge: true,
    bailRoundsLeft: 2,
    sentencedDays: 360,
  });
  const accumulated = addOrAccumulateCase(
    state,
    caseFixture({
      id: 'caso_fisco',
      charge: 'Denúncia do fisco de New Nort e caixa paralelo',
      charges: [
        { charge: 'Denúncia do fisco de New Nort e caixa paralelo', severity: 2, isOrganizedCrime: false, bailAmount: 9000 },
      ],
      bailAmount: 9000,
      severity: 2,
    }),
    { committedNewCrime: false }
  );
  assert.equal(state.police.imprisoned, false);
  assert.notEqual(accumulated.mandatoryTrial, true);
  assert.notEqual(accumulated.bailRevokedByRecidivism, true);
  assert.equal(accumulated.bailGrantedByJudge, false, 'julgamento do conjunto reabre');
  assert.equal(accumulated.charges?.length, 2);
});

test('mega debug: fuga bloqueada em julgamento obrigatório', () => {
  const state = createTestLife(() => 0.5);
  state.police.imprisoned = true;
  state.police.activeCase = caseFixture({
    mandatoryTrial: true,
    detainedAwaitingTrial: true,
    nonBailable: true,
  });
  const result = performPoliceAction(state, { type: 'prison_escape' }, () => 0);
  assert.equal(result.success, false);
  assert.equal(result.nextState.police.imprisoned, true);
  assert.equal(result.nextState.police.fugitive, false);
});

test('mega debug: honorários não são cobrados duas vezes na primeira rodada', () => {
  const state = createTestLife(() => 0.5);
  state.character.age = 30;
  state.police.imprisoned = false;
  state.finances.cash = 100000;
  state.finances.bankBalance = 0;
  const hired = performPoliceAction(
    state,
    { type: 'hire_lawyer', tier: 'adv_beatriz_almeida' },
    () => 0.5
  );
  assert.equal(hired.success, true, hired.message);
  const cashAfterHire = hired.nextState.finances.cash;
  const advanced = advanceOneMonth(hired.nextState, () => 0.5);
  const lawyerItems = advanced.summary.items.filter((i) => i.id === 'legal_defense');
  assert.equal(lawyerItems.length, 0, 'primeira rodada já paga na contratação');
  assert.ok(cashAfterHire < 100000);
});

test('mega debug: empréstimo amortiza até zerar sem perdão de resíduo', () => {
  const state = createTestLife(() => 0.5);
  state.character.age = 30;
  state.police.imprisoned = false;
  state.police.fugitive = false;
  state.finances.cash = 0;
  state.finances.bankBalance = 1000000;
  state.finances.debts = [
    { id: 'd1', creditor: 'Banco Metropolitano', principal: 100000, interestRate: 0.12, yearsLeft: 5, monthsLeft: 60 },
  ];
  let current = state;
  for (let i = 0; i < 61 && current.finances.debts.length > 0; i += 1) {
    current = advanceOneMonth(current, () => 0.5).nextState;
  }
  assert.equal(current.finances.debts.length, 0);
});

test('mega debug: depósito com valor inválido não gera saldo inválido', () => {
  const state = createTestLife(() => 0.5);
  state.police.imprisoned = false;
  state.finances.cash = 5000;
  state.finances.bankBalance = 1000;
  const result = performFinanceAction(state, { type: 'deposit', amount: Number.NaN });
  assert.equal(result.success, false);
  assert.ok(Number.isFinite(result.nextState.finances.cash));
  assert.ok(Number.isFinite(result.nextState.finances.bankBalance));
});

test('mega debug: itens removidos do catálogo convertem para equivalentes preservando valor e condição', () => {
  const state = createTestLife(() => 0.5);
  const legacy = JSON.parse(JSON.stringify(state));
  legacy.finances.properties = [
    {
      id: 'prop_legada',
      variantId: 'us_villa_mediterranea',
      agencyId: 'antiga',
      name: 'Villa Antiga',
      type: 'Residência',
      value: 1250000,
      condition: 77,
      garageCapacity: 4,
      forRent: false,
      image: 'antiga.jpg',
    },
    {
      id: 'prop_desconhecida',
      variantId: 'variante_que_nao_existe',
      agencyId: 'antiga',
      name: 'Casa Desconhecida',
      type: 'Residência',
      value: 240000,
      condition: 66,
      garageCapacity: 2,
      forRent: false,
      image: 'antiga.jpg',
    },
  ];
  legacy.finances.vehicles = [
    {
      id: 'veh_legado',
      variantId: 'furgao_entrega_1982',
      dealerId: 'antiga',
      name: 'Furgão de Entrega Urbano',
      category: 'Utilitário',
      value: 16800,
      condition: 55,
      garagePropertyId: 'prop_legada',
      image: 'antiga.svg',
    },
  ];
  const migrated = importGameJson(JSON.stringify(legacy));
  assert.ok(migrated);
  const [villa, unknown] = migrated.finances.properties;
  assert.equal(villa.variantId, 'palacete_neoclassico_1992');
  assert.equal(villa.value, 1250000);
  assert.equal(villa.condition, 77);
  assert.equal(villa.garageCapacity, 4);
  assert.notEqual(unknown.variantId, 'variante_que_nao_existe');
  assert.equal(unknown.value, 240000);
  assert.equal(unknown.condition, 66);
  const [van] = migrated.finances.vehicles;
  assert.equal(van.variantId, 'del_rey_guia_1985');
  assert.equal(van.condition, 55);
});
