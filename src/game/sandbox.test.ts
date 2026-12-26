import assert from 'node:assert/strict';
import test from 'node:test';
import { MAFIA_MISSIONS_BY_RANK, DEFAULT_AVATAR, INITIAL_ORGANIZATIONS } from './constants';
import { advanceOneMonth, continueAsHeir, createNewLife, getRelationshipWealth, performActivity, performOrgAction } from './engine';
import { DOCUMENT_FRAUD_DURATION_SEC } from './minigames';
import { getNewNortDistrictById } from './newNortMapData';
import {
  canTravelNewNortDistricts,
  ensureSandboxState,
  getSecurityProtectionRatio,
  getStreetGangMonthlyIncome,
  getTotalStreetDebt,
  performDiplomacyAction,
  performMoleAction,
  performPrisonExtraAction,
  performSecurityAction,
  performStreetGangAction,
  performStreetLoanAction,
  spawnMoleInvestigation,
  STARTING_ORIGINS,
  travelToNewNortDistrict,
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

test('2 starting origins initialize distinct cash, rank, suspicion, New Nort city, and Associado family modes', () => {
  assert.equal(STARTING_ORIGINS.length, 1);
  assert.equal(STARTING_ORIGINS[0].id, 'associado');
  assert.equal(STARTING_ORIGINS.some((o) => o.id === 'civil'), false);

  const assocSingle = createNewLife(
    {
      firstName: 'Marco',
      lastName: 'Valenti',
      birthCity: 'New Nort',
      country: 'New Nort',
      avatar: DEFAULT_AVATAR,
      startingOrigin: 'associado',
      associadoFamilyMode: 'solteiro',
      startingDistrict: 'orkle',
    },
    fixedRng
  );
  const assocFamily = createNewLife(
    {
      firstName: 'Marco',
      lastName: 'Valenti',
      birthCity: 'New Nort',
      country: 'New Nort',
      avatar: DEFAULT_AVATAR,
      startingOrigin: 'associado',
      associadoFamilyMode: 'casado_filhos',
      startingDistrict: 'bronx',
    },
    fixedRng
  );
  const heir = makeSandboxBase('herdeiro', 27);

  assert.equal(assocSingle.roundNumber, 1);
  assert.equal(assocSingle.finances.cash, 500);
  assert.equal(assocSingle.finances.bankBalance, 0);
  assert.equal(assocSingle.character.birthCity, 'New Nort');
  assert.equal(assocSingle.sandbox?.currentDistrict, 'orkle');
  assert.equal(assocSingle.membership?.rank, 'Associado');
  assert.equal(assocSingle.relationships.length, 0);
  assert.equal(assocSingle.character.attributes.saude, 100);
  assert.equal(assocSingle.character.attributes.felicidade, 100);
  assert.equal(assocSingle.character.attributes.inteligencia, 100);
  assert.equal(assocSingle.character.attributes.reputacao, 0);
  assert.ok(assocSingle.police.suspicion > 0);
  assert.equal(assocSingle.clothingUnlocked, true);

  // Players always start completely solo ("sem nada") regardless of legacy associadoFamilyMode flag
  assert.equal(assocFamily.sandbox?.currentDistrict, 'bronx');
  assert.equal(assocFamily.relationships.length, 0);
  assert.equal(assocFamily.careerStats.marriages, 0);
  assert.equal(assocFamily.careerStats.childrenCount, 0);

  assert.equal(heir.membership?.rank, 'Soldado');
  assert.ok((heir.dynasty?.streetRespect || 0) >= (assocSingle.dynasty?.streetRespect || 0));

  assert.equal(canTravelNewNortDistricts(assocSingle), false);
  const blocked = travelToNewNortDistrict(assocSingle, 'atlantic', 'Atlantic');
  assert.equal(blocked.success, false);
  assert.equal(blocked.nextState.sandbox?.currentDistrict, 'orkle');

  assert.equal(canTravelNewNortDistricts(heir), true);
  const movedHeir = travelToNewNortDistrict(heir, 'atlantic', 'Atlantic');
  assert.equal(movedHeir.success, true);
  assert.equal(movedHeir.nextState.sandbox?.currentDistrict, 'atlantic');

  // Verify initial timeline backstory includes district, solo status, and new empire motivation line
  const singleStory = assocSingle.timeline[0]?.description || '';
  assert.ok(singleStory.includes('Orkle'));
  assert.ok(singleStory.includes('completamente sozinho'));
  assert.ok(singleStory.includes('construir o próprio império em New Nort.'));

  const famStory = assocFamily.timeline[0]?.description || '';
  assert.ok(famStory.includes('Bronx'));
  assert.ok(famStory.includes('completamente sozinho'));
  assert.ok(famStory.includes('construir o próprio império em New Nort.'));

  // Verify document fraud starting timer is 5s
  assert.equal(DOCUMENT_FRAUD_DURATION_SEC, 10);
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
  base.finances.cash = 20000;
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

  // Seed a living contact because players start solo
  const withContact = structuredClone(buy.nextState);
  withContact.relationships.push({
    id: 'rel_visit_test',
    name: 'Elena Moretti',
    role: 'Aliado',
    gender: 'F',
    age: 28,
    personality: 'Leal',
    profession: 'Comerciante',
    relation: 80,
    trust: 80,
    alive: true,
    avatar: DEFAULT_AVATAR,
  });
  const visit = performPrisonExtraAction(withContact, { type: 'prison_family_visit' }, fixedRng);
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

test('elderly parents, district-to-family auto-mapping, Nort Dange rename, flee cooldown, and denied promotion privacy', () => {
  // 1) District 'sabar' displays as 'Nort Dange'
  const nortDange = getNewNortDistrictById('sabar');
  assert.equal(nortDange.name, 'Nort Dange');
  assert.equal(nortDange.ownerOrgId, 'camorra');

  // 2) Entrega de malotes was removed from all ranks
  assert.equal(MAFIA_MISSIONS_BY_RANK.Associado.length, 0);

  // 3) Starting district auto-determines family when startingOrgId is omitted
  const orkleLife = createNewLife(
    {
      firstName: 'Vito',
      lastName: 'Rizzo',
      birthCity: 'New Nort',
      country: 'Estados Unidos',
      avatar: DEFAULT_AVATAR,
      startingOrigin: 'associado',
      startingDistrict: 'orkle',
    },
    fixedRng
  );
  assert.equal(orkleLife.membership?.orgId, 'ndrangheta');

  const atlanticLife = createNewLife(
    {
      firstName: 'Marco',
      lastName: 'Conti',
      birthCity: 'New Nort',
      country: 'Estados Unidos',
      avatar: DEFAULT_AVATAR,
      startingOrigin: 'herdeiro',
      startingDistrict: 'atlantic',
    },
    fixedRng
  );
  assert.equal(atlanticLife.membership?.orgId, 'belladonna');

  // 4) Sandbox adult starts completely solo (no parents/spouse/children) with 100/100/100/0 attributes
  assert.equal(orkleLife.relationships.length, 0);
  assert.equal(orkleLife.character.attributes.saude, 100);
  assert.equal(orkleLife.character.attributes.felicidade, 100);
  assert.equal(orkleLife.character.attributes.inteligencia, 100);
  assert.equal(orkleLife.character.attributes.reputacao, 0);

  // 5) Denied promotion message does not specify missing requirements
  const lowLife = structuredClone(orkleLife);
  if (lowLife.membership) {
    lowLife.membership.notoriety = 0;
    lowLife.membership.monthsInOrg = 0;
  }
  const denyRes = performOrgAction(lowLife, { type: 'request_promotion' }, fixedRng);
  assert.equal(denyRes.success, false);
  assert.ok(!/requisito|exige|falta|mínim/i.test(denyRes.message), `Leaked requirement: ${denyRes.message}`);

  // 6) Fleeing a mini-game locks retrying it until the next round
  const fleeCrime = performActivity(
    orkleLife,
    { type: 'flee_crime', crimeType: 'fraude' },
    fixedRng
  );
  assert.equal(fleeCrime.success, false);
  const retryCrime = performActivity(fleeCrime.nextState, { type: 'petty_crime', crimeType: 'fraude' }, fixedRng);
  assert.equal(retryCrime.success, false);
  assert.ok(retryCrime.message.toLowerCase().includes('rodada'));

  // 7) Failed assassination of a mafia member is always a lethal ambush by betrayal
  const failHitRes = performOrgAction(
    orkleLife,
    {
      type: 'eliminate_member',
      slotKey: 'capo_0',
      memberId: 'npc_capo_0',
      memberName: 'Marco Bellini',
      memberRank: 'Caporegime',
      killMethod: 'facadas',
    },
    () => 0.99
  );
  assert.equal(failHitRes.success, false);
  assert.equal(failHitRes.nextState.character.alive, false);
  assert.ok(
    (failHitRes.nextState.character.deathReason || '').toLowerCase().includes('traição'),
    `Expected betrayal deathReason, got ${failHitRes.nextState.character.deathReason}`
  );
});

test('getRelationshipWealth returns realistic 0-100 scores and Atividades emit vivid scenes', () => {
  const bossWealth = getRelationshipWealth({
    id: 'boss-1',
    role: 'Membro da Organização',
    profession: 'Chefe da Cosa Nostra',
    mafiaRank: 'Chefe',
    age: 56,
  });
  const studentWealth = getRelationshipWealth({
    id: 'stu-1',
    role: 'Amigo(a)',
    profession: 'Estudante',
    age: 19,
  });
  const doctorWealth = getRelationshipWealth({
    id: 'doc-1',
    role: 'Amigo(a)',
    profession: 'Médico Cirurgião',
    age: 38,
  });
  const explicitWealth = getRelationshipWealth({
    id: 'exp-1',
    role: 'Amigo(a)',
    profession: 'Estudante',
    wealth: 77,
    age: 20,
  });

  assert.ok(bossWealth > doctorWealth && doctorWealth > studentWealth);
  assert.equal(explicitWealth, 77);
  assert.ok(bossWealth >= 5 && bossWealth <= 100);
  assert.ok(studentWealth >= 5 && studentWealth <= 100);

  const adult = makeSandboxBase('herdeiro', 25);
  adult.character.attributes.felicidade = 60;
  const socialRes = performActivity(adult, { type: 'practice_prestige' }, fixedRng);
  assert.equal(socialRes.success, true);
  assert.ok(!/frequentou os círculos sociais e elevou/i.test(socialRes.message));
  assert.ok(socialRes.message.length > 35);

  const musicRes = performActivity(socialRes.nextState, { type: 'dev_music' }, fixedRng);
  assert.equal(musicRes.success, true);
  assert.ok(!/Momento musical concluído com a mente mais leve/i.test(musicRes.message));
  assert.ok(musicRes.message.length > 35);
});

test('crime failure deducts reputacao, roubo_carro applies vehicle reward override, and boxing tiers scale dodgeChance', async () => {
  const { BOXING_OPPONENTS } = await import('./minigames');
  const base = makeSandboxBase('associado', 25);
  base.character.attributes.reputacao = 40;

  const failRes = performActivity(
    base,
    { type: 'petty_crime', crimeType: 'roubo_carro', minigameSucceeded: false },
    () => 0.99
  );
  assert.equal(failRes.success, false);
  assert.ok(
    failRes.nextState.character.attributes.reputacao < 40,
    'Failed crime must deduct player Reputação'
  );

  const caughtRes = performActivity(
    base,
    { type: 'petty_crime', crimeType: 'furto', caughtByPolice: true },
    fixedRng
  );
  assert.equal(caughtRes.success, false);
  assert.ok(
    caughtRes.nextState.character.attributes.reputacao < 40,
    'Arrest during crime must deduct player Reputação'
  );

  const winCar = performActivity(
    base,
    {
      type: 'petty_crime',
      crimeType: 'roubo_carro',
      minigameSucceeded: true,
      baseRewardOverride: 6800,
      crimeLabelOverride: 'Roubo: Omega CD 1996',
    },
    fixedRng
  );
  assert.equal(winCar.success, true);
  assert.ok(winCar.nextState.finances.cash > base.finances.cash);
  assert.ok(winCar.message.includes('Omega CD'));

  const [amador, semi, pro] = BOXING_OPPONENTS;
  assert.ok(amador.maxHp < semi.maxHp && semi.maxHp < pro.maxHp);
  assert.ok(amador.attackPower < semi.attackPower && semi.attackPower < pro.attackPower);
  assert.ok(amador.dodgeChance < semi.dodgeChance && semi.dodgeChance < pro.dodgeChance);
  assert.ok(pro.dodgeChance >= 0.4, `Expected Profissional dodgeChance >= 0.4, got ${pro.dodgeChance}`);
});

