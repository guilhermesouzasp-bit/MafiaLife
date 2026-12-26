import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_AVATAR } from './constants';
import { createNewLife, createTestLife } from './engine';
import { GameState } from './types';
import { computeLifeStageMeta, computeStateDeltas } from './uiDeltas';

test('computeStateDeltas detects cash, attribute, birthday, and rank changes and caps floating chips at 4', () => {
  const base = createTestLife();
  base.character.age = 24;
  const baseMembership = base.membership ?? {
    orgId: 'belladonna',
    rank: 'Soldado' as const,
    monthsInOrg: 6,
    yearsInOrg: 0,
    missionsCompleted: 2,
    alias: 'O Sombra',
  };

  const prev: GameState = {
    ...base,
    membership: { ...baseMembership, rank: 'Soldado' },
  };
  const next: GameState = {
    ...prev,
    character: {
      ...prev.character,
      age: prev.character.age + 1,
      attributes: {
        ...prev.character.attributes,
        saude: prev.character.attributes.saude + 6,
        reputacao: prev.character.attributes.reputacao + 10,
        felicidade: prev.character.attributes.felicidade - 4,
      },
    },
    finances: {
      ...prev.finances,
      cash: prev.finances.cash + 2500,
    },
    membership: { ...baseMembership, rank: 'Caporegime' },
  };

  const diff = computeStateDeltas(prev, next);
  assert.equal(diff.agedUp, true);
  assert.equal(diff.promoted, true);
  assert.equal(diff.cashDelta, 2500);
  assert.equal(diff.attrDeltas.saude, 6);
  assert.equal(diff.attrDeltas.reputacao, 10);
  assert.equal(diff.attrDeltas.felicidade, -4);
  assert.ok(diff.floatingItems.length <= 4, 'floating chips should be capped at 4');
  assert.equal(diff.floatingItems[0].tone, 'gold');
});

test('computeLifeStageMeta computes life stage, annual progress, and urgent legal/territory alerts', () => {
  const child = createNewLife({
    firstName: 'Marco',
    lastName: 'Rossi',
    birthCity: 'Valdoro',
    country: 'República de Valdoria',
    avatar: DEFAULT_AVATAR,
  });
  const youngMeta = computeLifeStageMeta(child);
  assert.equal(youngMeta.stageLabel, 'Jovem Adulto');
  assert.equal(youngMeta.monthIndex, 1);
  assert.equal(youngMeta.urgentAlert, null);

  const adult = createTestLife();
  adult.character.age = 24;
  const imprisonedState: GameState = {
    ...adult,
    police: {
      ...adult.police,
      imprisoned: true,
      prisonDaysLeft: 90,
    },
  };
  const prisonMeta = computeLifeStageMeta(imprisonedState);
  assert.equal(prisonMeta.urgentAlert?.targetTab, 'policia');
  assert.equal(prisonMeta.urgentAlert?.severity, 'danger');
  assert.match(prisonMeta.urgentAlert?.detail || '', /3 rodadas restantes/);
});
