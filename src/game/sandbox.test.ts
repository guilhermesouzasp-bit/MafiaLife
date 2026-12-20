import assert from 'node:assert/strict';
import test from 'node:test';
import { DEFAULT_AVATAR, INITIAL_ORGANIZATIONS } from './constants';
import { advanceOneMonth, continueAsHeir, createNewLife } from './engine';
import {
  ensureSandboxState,
  getSecurityProtectionRatio,
  getStreetGangMonthlyIncome,
  getTotalStreetDebt,
  performDiplomacyAction,
  performHabitAction,
  performMoleAction,
  performPrisonExtraAction,
  performSecurityAction,
  performStreetGangAction,
  performStreetLoanAction,
  spawnMoleInvestigation,
} from './sandbox';

const fixedRng = () => 0.25;

function makeSandboxBase(origin: 'civil' | 'associado' | 'herdeiro' = 'civil', age = 24) {
  return createNewLife(
    {
      firstName: 'Marco',
      lastName: 'Bellini',
      birthCity: 'Valdoro',
      country: 'República de Valdoria',
      avatar: DEFAULT_AVATAR,
      startingOrigin: origin,
      startingAge: age,
      startingOrgId: INITIAL_ORGANIZATIONS[0].id,
    },
    fixedRng
  );
}

test('3 adult starting origins initialize distinct cash, rank, suspicion, and round counter', () => {
  const civil = makeSandboxBase('civil', 22);
  const assoc = makeSandboxBase('associado', 25);
  const heir = makeSandboxBase('herdeiro', 27);

  assert.equal(civil.character.age, 22);
  assert.equal(civil.roundNumber, 1);
  assert.equal(civil.membership, null);
  assert.equal(civil.police.suspicion, 0);
  assert.equal(civil.clothingUnlocked, true);

  assert.equal(assoc.character.age, 25);
  assert.equal(assoc.membership?.rank, 'Associado');
  assert.ok(assoc.police.suspicion > 0);
  assert.ok(assoc.finances.cash > civil.finances.cash);

  assert.equal(heir.character.age, 27);
  assert.equal(heir.membership?.rank, 'Soldado');
  assert.ok(heir.finances.cash + heir.finances.bankBalance > assoc.finances.cash + assoc.finances.bankBalance);
  assert.ok((heir.dynasty?.streetRespect || 0) > (civil.dynasty?.streetRespect || 0));
});

test('classic baby start stays backward compatible when startingOrigin is omitted', () => {
  const classic = createNewLife(
    {
      firstName: 'Lucas',
      lastName: 'Rocha',
      birthCity: 'Valdoro',
      country: 'República de Valdoria',
      avatar: DEFAULT_AVATAR,
    },
    fixedRng
  );
  assert.equal(classic.character.age, 1);
  assert.equal(classic.startingOrigin, 'classic');
  assert.equal(classic.roundNumber, 1);
});

test('advanceOneMonth increments roundNumber and compounds overdue street loans', () => {
  const start = makeSandboxBase('civil', 24);
  const borrowed = performStreetLoanAction(start, {
    type: 'borrow_street',
    lenderId: 'toni_dedos',
    amount: 10000,
  });
  assert.equal(borrowed.success, true);
  assert.equal(getTotalStreetDebt(borrowed.nextState), 10000);

  const after1 = advanceOneMonth(borrowed.nextState, fixedRng).nextState;
  assert.equal(after1.roundNumber, 2);
  assert.ok(getTotalStreetDebt(after1) > 10000);

  // Repay partial then full
  const repaid = performStreetLoanAction(after1, {
    type: 'repay_street',
    loanId: after1.sandbox!.streetLoans[0].id,
    amount: 5000,
  });
  assert.equal(repaid.success, true);
  assert.ok(getTotalStreetDebt(repaid.nextState) < getTotalStreetDebt(after1));
});

test('personal security reduces violent debt collection damage and enforces upkeep', () => {
  const base = makeSandboxBase('herdeiro', 26);
  const sec = performSecurityAction(base, 'escolta_blindada');
  assert.equal(sec.success, true);
  assert.equal(getSecurityProtectionRatio(sec.nextState), 0.68);

  const noCash = {
    ...sec.nextState,
    finances: { ...sec.nextState.finances, cash: 0, bankBalance: 0 },
  };
  const next = advanceOneMonth(noCash, fixedRng).nextState;
  assert.equal(next.sandbox?.securityTier, 'nenhuma');
});

test('internal mole investigation identifies and resolves X-9 inside Family', () => {
  const base = makeSandboxBase('associado', 25);
  base.finances.cash = 20000;
  spawnMoleInvestigation(base, fixedRng);
  const sb = ensureSandboxState(base);
  assert.equal(sb.mole.active, true);
  assert.equal(sb.mole.suspects.length, 3);

  const actualMole = sb.mole.suspects.find((s) => s.isActualMole)!;
  const interrogated = performMoleAction(
    base,
    { type: 'interrogate_suspect', suspectId: actualMole.id },
    fixedRng
  );
  assert.equal(interrogated.success, true);

  const expelled = performMoleAction(
    interrogated.nextState,
    { type: 'expel_suspect', suspectId: actualMole.id },
    fixedRng
  );
  assert.equal(expelled.success, true);
  assert.equal(expelled.nextState.sandbox?.mole.active, false);
  assert.equal(expelled.nextState.sandbox?.mole.resolvedCount, 1);
});

test('habits boost happiness immediately, build dependency, and rehab lowers it', () => {
  const base = makeSandboxBase('civil', 24);
  base.character.attributes.felicidade = 50;
  base.finances.cash = 20000;

  const party = performHabitAction(base, { type: 'indulge_habit', habitId: 'festas' }, fixedRng);
  assert.equal(party.success, true);
  assert.ok(party.nextState.character.attributes.felicidade > 50);
  assert.ok(party.nextState.sandbox!.habits.festas.level > 0);

  const rehab = performHabitAction(
    party.nextState,
    { type: 'rehab_habit', habitId: 'festas' },
    fixedRng
  );
  assert.equal(rehab.success, true);
  assert.equal(rehab.nextState.sandbox!.habits.festas.level, 0);
});

test('expanded prison actions support faction, contraband, family visits, and ordering hits', () => {
  const base = makeSandboxBase('herdeiro', 28);
  base.police.imprisoned = true;
  base.police.prisonDaysLeft = 720;
  base.police.prisonRespect = 55;
  base.finances.cash = 20000;

  const fac = performPrisonExtraAction(
    base,
    { type: 'join_prison_faction', factionId: 'irmaos_patio' },
    fixedRng
  );
  assert.equal(fac.success, true);
  assert.equal(fac.nextState.sandbox?.prisonExtra.faction, 'irmaos_patio');

  const buy = performPrisonExtraAction(
    fac.nextState,
    { type: 'buy_contraband', itemId: 'celular' },
    () => 0.99
  );
  assert.equal(buy.success, true);
  assert.ok(buy.nextState.sandbox!.prisonExtra.contrabandOwned.includes('celular'));

  const visit = performPrisonExtraAction(buy.nextState, { type: 'prison_family_visit' }, fixedRng);
  assert.equal(visit.success, true);

  const order = performPrisonExtraAction(visit.nextState, { type: 'prison_order_hit' }, () => 0.99);
  assert.equal(order.success, true);
  assert.ok(order.nextState.finances.cash > visit.nextState.finances.cash);
});

test('independent civil can found, recruit, run operations, and upgrade own street gang', () => {
  const base = makeSandboxBase('civil', 24);
  base.finances.cash = 80000;

  const founded = performStreetGangAction(base, { type: 'found_gang', name: 'Lobos do Porto' }, fixedRng);
  assert.equal(founded.success, true);
  assert.equal(founded.nextState.sandbox?.streetGang?.name, 'Lobos do Porto');
  assert.ok(getStreetGangMonthlyIncome(founded.nextState.sandbox!.streetGang!) > 0);

  const recruited = performStreetGangAction(founded.nextState, { type: 'recruit_member' }, fixedRng);
  assert.equal(recruited.success, true);
  assert.equal(recruited.nextState.sandbox?.streetGang?.members.length, 2);

  const op = performStreetGangAction(recruited.nextState, { type: 'run_gang_op' }, fixedRng);
  assert.equal(op.success, true);

  op.nextState.sandbox!.streetGang!.clout = 40;
  const upg = performStreetGangAction(op.nextState, { type: 'upgrade_gang' }, fixedRng);
  assert.equal(upg.success, true);
  assert.equal(upg.nextState.sandbox?.streetGang?.tier, 2);
});

test('family diplomacy handles truce, alliance, and war properly', () => {
  const base = makeSandboxBase('associado', 25);
  base.finances.cash = 50000;
  const myOrgId = base.membership!.orgId;
  const rivalId = base.organizations.find((o) => o.id !== myOrgId)!.id;

  const truce = performDiplomacyAction(base, { type: 'propose_truce', targetOrgId: rivalId }, fixedRng);
  assert.equal(truce.success, true);
  assert.equal(truce.nextState.sandbox?.diplomacy[rivalId]?.status, 'truce');

  const alliance = performDiplomacyAction(
    truce.nextState,
    { type: 'form_alliance', targetOrgId: rivalId },
    fixedRng
  );
  assert.equal(alliance.success, true);
  assert.equal(alliance.nextState.sandbox?.diplomacy[rivalId]?.status, 'alliance');

  const war = performDiplomacyAction(
    alliance.nextState,
    { type: 'declare_war', targetOrgId: rivalId },
    fixedRng
  );
  assert.equal(war.success, true);
  assert.equal(war.nextState.sandbox?.diplomacy[rivalId]?.status, 'war');
});

test('continueAsHeir lets player choose specific heir and inherits unpaid street loans', () => {
  const parent = makeSandboxBase('herdeiro', 48);
  parent.relationships.push(
    {
      id: 'child_a',
      name: 'Antonio Bellini',
      role: 'Filho(a)',
      gender: 'M',
      age: 22,
      personality: 'Ambicioso',
      profession: 'Autônomo',
      relation: 80,
      trust: 80,
      alive: true,
      avatar: DEFAULT_AVATAR,
    },
    {
      id: 'child_b',
      name: 'Vicenzo Bellini',
      role: 'Filho(a)',
      gender: 'M',
      age: 19,
      personality: 'Leal',
      profession: 'Estudante',
      relation: 92,
      trust: 90,
      alive: true,
      avatar: DEFAULT_AVATAR,
    }
  );
  const withDebt = performStreetLoanAction(parent, {
    type: 'borrow_street',
    lenderId: 'toni_dedos',
    amount: 5000,
  }).nextState;
  withDebt.character.alive = false;
  withDebt.character.deathReason = 'Emboscada rival.';

  const heir = continueAsHeir(withDebt, fixedRng, 'child_b');
  assert.ok(heir);
  assert.equal(heir.character.firstName, 'Vicenzo');
  assert.equal(heir.sandbox?.streetLoans.length, 1);
  assert.equal(heir.dynasty?.ancestors.length, 1);
});
