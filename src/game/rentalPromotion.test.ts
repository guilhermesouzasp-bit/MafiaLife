import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_AVATAR, PROPERTY_CATALOG, SAVES_LIST_STORAGE_KEY, VEHICLE_CATALOG } from './constants';
import {
  advanceOneMonth,
  calculateNetWorth,
  createNewLife,
  gainReputation,
  getPromotionCaps,
  loadAllSavedGames,
  performFinanceAction,
  propertyRentIncomePerRound,
  rentalCostPerRound,
} from './engine';
import { splitTimelineTextByValue, stripCharacterAgeFromText } from './timelineFormat';
import { GameState } from './types';

function adultState(): GameState {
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
  state.finances.cash = 2000000;
  state.finances.bankBalance = 0;
  state.pendingEvent = null;
  state.pendingMafiaChoice = false;
  state.membership = null;
  return state;
}

test('aluguel: imóvel da loja custa 5% do valor por rodada, cobrado no avanço', () => {
  const tpl = PROPERTY_CATALOG[0];
  const expected = Math.round(tpl.value * 0.05);
  assert.equal(rentalCostPerRound(tpl.value), expected);

  const state = adultState();
  const cashBefore = state.finances.cash;
  const rented = performFinanceAction(state, { type: 'rent_property', propertyIndex: 0 });
  assert.equal(rented.success, true, rented.message);
  const prop = rented.nextState.finances.properties[0];
  assert.equal(prop.rentedFromStore, true);
  assert.equal(prop.rentalCostPerRound, expected);
  assert.equal(rented.nextState.finances.cash, cashBefore, 'sem cobrança na contratação');
  assert.equal(
    calculateNetWorth(rented.nextState),
    cashBefore,
    'imóvel alugado não entra no patrimônio'
  );

  const sell = performFinanceAction(rented.nextState, { type: 'sell_property', propertyId: prop.id });
  assert.equal(sell.success, false);
  const toggle = performFinanceAction(rented.nextState, {
    type: 'toggle_property_rent',
    propertyId: prop.id,
  });
  assert.equal(toggle.success, false);

  const advanced = advanceOneMonth(rented.nextState, () => 0.5);
  const paid = advanced.summary.items.find((item) => item.id === 'rentals_paid');
  assert.ok(paid, 'resumo traz os aluguéis pagos');
  assert.equal(paid.amount, -expected);

  const returned = performFinanceAction(advanced.nextState, {
    type: 'return_rented_property',
    propertyId: prop.id,
  });
  assert.equal(returned.success, true, returned.message);
  assert.equal(returned.nextState.finances.properties.length, 0);
});

test('aluguel: motocicleta da loja usa a garagem, não vende e pode ser devolvida', () => {
  const motoIndex = VEHICLE_CATALOG.findIndex((vehicle) => vehicle.vehicleKind === 'moto');
  assert.ok(motoIndex >= 0);
  const expected = Math.round(VEHICLE_CATALOG[motoIndex].value * 0.05);

  let state = adultState();
  const noGarage = performFinanceAction(state, { type: 'rent_vehicle', vehicleIndex: motoIndex });
  assert.equal(noGarage.success, false, 'sem imóvel não tem garagem');

  state = performFinanceAction(state, { type: 'rent_property', propertyIndex: 0 }).nextState;
  const rented = performFinanceAction(state, { type: 'rent_vehicle', vehicleIndex: motoIndex });
  assert.equal(rented.success, true, rented.message);
  const vehicle = rented.nextState.finances.vehicles[0];
  assert.equal(vehicle.rentedFromStore, true);
  assert.equal(vehicle.rentalCostPerRound, expected);
  assert.equal(vehicle.garagePropertyId, rented.nextState.finances.properties[0].id);

  const sell = performFinanceAction(rented.nextState, { type: 'sell_vehicle', vehicleId: vehicle.id });
  assert.equal(sell.success, false);

  const returnHouseFirst = performFinanceAction(rented.nextState, {
    type: 'return_rented_property',
    propertyId: rented.nextState.finances.properties[0].id,
  });
  assert.equal(returnHouseFirst.success, false, 'garagem ocupada impede devolver o imóvel');

  const advanced = advanceOneMonth(rented.nextState, () => 0.5);
  const paid = advanced.summary.items.find((item) => item.id === 'rentals_paid');
  assert.ok(paid);
  assert.equal(
    paid.amount,
    -(rentalCostPerRound(PROPERTY_CATALOG[0].value) + expected),
    'imóvel e motocicleta alugados cobrados juntos'
  );

  const returnedVehicle = performFinanceAction(advanced.nextState, {
    type: 'return_rented_vehicle',
    vehicleId: vehicle.id,
  });
  assert.equal(returnedVehicle.success, true, returnedVehicle.message);
  assert.equal(returnedVehicle.nextState.finances.vehicles.length, 0);
});

test('aluguel recebido: imóvel próprio rende 5% do valor por rodada', () => {
  let state = adultState();
  state = performFinanceAction(state, { type: 'buy_property', propertyIndex: 0 }).nextState;
  const prop = state.finances.properties[0];
  assert.equal(propertyRentIncomePerRound(prop), Math.round(prop.value * 0.05));

  const placed = performFinanceAction(state, { type: 'toggle_property_rent', propertyId: prop.id });
  assert.equal(placed.success, true, placed.message);
  assert.ok(placed.message.includes('por rodada'));

  const advanced = advanceOneMonth(placed.nextState, () => 0.5);
  const income = advanced.summary.items.find((item) => item.id === 'properties_rent');
  assert.ok(income, 'resumo traz o aluguel recebido');
  assert.equal(income.amount, Math.round(prop.value * 0.05));
});

test('imóvel colocado para aluguel: tirar ou vender só na próxima rodada', () => {
  let state = adultState();
  state = performFinanceAction(state, { type: 'buy_property', propertyIndex: 0 }).nextState;
  const propId = state.finances.properties[0].id;
  const placed = performFinanceAction(state, { type: 'toggle_property_rent', propertyId: propId });
  assert.equal(placed.success, true, placed.message);
  assert.equal(
    placed.nextState.finances.properties[0].rentPlacedStep,
    placed.nextState.fortnightsElapsed || 0
  );

  const removeSameRound = performFinanceAction(placed.nextState, {
    type: 'toggle_property_rent',
    propertyId: propId,
  });
  assert.equal(removeSameRound.success, false);
  assert.ok(removeSameRound.message.includes('próxima rodada'));

  const sellSameRound = performFinanceAction(placed.nextState, {
    type: 'sell_property',
    propertyId: propId,
  });
  assert.equal(sellSameRound.success, false);
  assert.ok(sellSameRound.message.includes('próxima rodada'));

  const advanced = advanceOneMonth(placed.nextState, () => 0.5);
  const removed = performFinanceAction(advanced.nextState, {
    type: 'toggle_property_rent',
    propertyId: propId,
  });
  assert.equal(removed.success, true, removed.message);
  assert.equal(removed.nextState.finances.properties[0].forRent, false);
});

test('reputação e missões param no requisito da próxima promoção', () => {
  const state = adultState();

  state.character.attributes.reputacao = 48;
  assert.equal(getPromotionCaps(state).reputationCap, 50, 'sem Família, teto é o ingresso');
  gainReputation(state, 10);
  assert.equal(state.character.attributes.reputacao, 50);

  state.membership = {
    orgId: state.organizations[0].id,
    rank: 'Associado',
    monthsInOrg: 0,
    yearsInOrg: 0,
    missionsCompleted: 0,
    alias: 'Teste',
    notoriety: 0,
  };
  assert.deepEqual(getPromotionCaps(state), { reputationCap: 40, missionsCap: 14 });
  state.character.attributes.reputacao = 36;
  gainReputation(state, 10);
  assert.equal(state.character.attributes.reputacao, 40, 'não acumula além do maior requisito de reputação e lealdade');
  gainReputation(state, 10);
  assert.equal(state.character.attributes.reputacao, 40);

  state.membership.rank = 'Soldado';
  assert.deepEqual(getPromotionCaps(state), { reputationCap: 68, missionsCap: 34 });
  gainReputation(state, 30);
  assert.equal(state.character.attributes.reputacao, 68, 'ao promover, o teto sobe');

  state.character.attributes.reputacao = 80;
  gainReputation(state, 5);
  assert.equal(state.character.attributes.reputacao, 80, 'valor acima do teto não é reduzido');
  gainReputation(state, -10);
  assert.equal(state.character.attributes.reputacao, 70, 'perda continua funcionando');
});

test('save antigo sem campos de aluguel migra com padrões seguros', () => {
  const state = adultState();
  const bought = performFinanceAction(state, { type: 'buy_property', propertyIndex: 0 }).nextState;
  const withVehicle = performFinanceAction(bought, { type: 'buy_vehicle', vehicleIndex: 0 }).nextState;
  const legacy = JSON.parse(JSON.stringify(withVehicle)) as GameState;
  delete legacy.finances.properties[0].rentedFromStore;
  delete legacy.finances.properties[0].rentPlacedStep;
  delete legacy.finances.vehicles[0].rentedFromStore;

  const storage = new Map<string, string>([[SAVES_LIST_STORAGE_KEY, JSON.stringify([legacy])]]);
  (globalThis as { window?: unknown }).window = {
    localStorage: {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
    },
  };
  try {
    const loaded = loadAllSavedGames();
    assert.equal(loaded.length, 1);
    assert.equal(loaded[0].finances.properties[0].rentedFromStore, false);
    assert.equal(loaded[0].finances.vehicles[0].rentedFromStore, false);
  } finally {
    delete (globalThis as { window?: unknown }).window;
  }
});

test('idade de personagem some do texto e valores ganham cor pelo sentido', () => {
  assert.equal(stripCharacterAgeFromText('Aos 40 anos, você faleceu.'), 'Você faleceu.');
  assert.equal(stripCharacterAgeFromText('Aniversário de 17 Anos'), 'Aniversário');
  assert.equal(stripCharacterAgeFromText('Maioridade (18 anos)'), 'Maioridade');
  assert.equal(
    stripCharacterAgeFromText('Pena de 5 anos de prisão.'),
    'Pena de 5 anos de prisão.',
    'duração de pena não é idade'
  );

  const parts = splitTimelineTextByValue('Vendido por $5.000 e pagou $1.000 de taxa. +3 Reputação.');
  const tones = parts.filter((part) => part.tone).map((part) => part.tone);
  assert.deepEqual(tones, ['moneyGain', 'moneyLoss', 'reputation']);
});
