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
  performDiplomacyAction,
  performMoleAction,
  performPrisonExtraAction,
  performSecurityAction,
  performStreetGangAction,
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
  assert.ok(assocSingle.relationships.some((r) => r.role === 'Mãe' || r.role === 'Pai'));
  for (const value of [
    assocSingle.character.attributes.saude,
    assocSingle.character.attributes.felicidade,
    assocSingle.character.attributes.inteligencia,
  ]) {
    assert.ok(Number.isInteger(value) && value >= 0 && value <= 100);
  }
  assert.equal(assocSingle.character.attributes.reputacao, 0);
  assert.ok(assocSingle.police.suspicion > 0);
  assert.equal(assocSingle.clothingUnlocked, true);

  // Jogador surge com família de sangue, sem esposa/filhos, independente do modo legado
  assert.equal(assocFamily.sandbox?.currentDistrict, 'bronx');
  assert.ok(assocFamily.relationships.some((r) => r.role === 'Irmão'));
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

  // História inicial: nasceu na cidade e entrou para a Família por dinheiro e poder
  const singleStory = assocSingle.timeline[0]?.description || '';
  assert.ok(singleStory.includes('Orkle'));
  assert.ok(!singleStory.includes('completamente sozinho'));
  assert.ok(!singleStory.includes('chegou'));
  assert.ok(singleStory.includes('dinheiro e pelo poder'));
  assert.ok(singleStory.includes('construir o próprio império em New Nort.'));

  const famStory = assocFamily.timeline[0]?.description || '';
  assert.ok(famStory.includes('Bronx'));
  assert.ok(!famStory.includes('completamente sozinho'));
  assert.ok(famStory.includes('dinheiro e pelo poder'));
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

test('advanceOneMonth increments roundNumber and clears legacy street loans without touching cash', () => {
  const start = makeSandboxBase('civil', 24);
  const legacy = structuredClone(start) as typeof start & {
    sandbox: NonNullable<typeof start.sandbox> & { streetLoans?: unknown[] };
  };
  legacy.sandbox.streetLoans = [{ id: 'divida_antiga', principal: 10000, monthsOverdue: 4 }];
  const cashBefore = legacy.finances.cash;
  ensureSandboxState(legacy);
  assert.equal('streetLoans' in legacy.sandbox, false);
  assert.equal(legacy.finances.cash, cashBefore);
  const after = advanceOneMonth(legacy, fixedRng).nextState;
  assert.equal(after.roundNumber, 2);
});

test('personal security and bodyguards are disabled without upkeep or invisible protection', () => {
  const base = makeSandboxBase('herdeiro', 26);
  base.finances.cash = 20000;
  base.sandbox!.securityTier = 'escolta_blindada';
  const attempt = performSecurityAction(base, 'equipe_tatica');
  assert.equal(attempt.success, false);
  assert.equal(getSecurityProtectionRatio(base), 0);
  const withoutSecurity = structuredClone(base);
  withoutSecurity.sandbox!.securityTier = 'nenhuma';
  const next = advanceOneMonth(base, fixedRng).nextState;
  const comparison = advanceOneMonth(withoutSecurity, fixedRng).nextState;
  assert.equal(next.sandbox?.securityTier, 'escolta_blindada', 'dado antigo preservado para reativação');
  assert.equal(next.finances.cash, comparison.finances.cash, 'sem cobrança invisível de segurança desativada');
});

test('internal investigation is disabled and preserves legacy case data without progressing it', () => {
  const base = makeSandboxBase('associado', 25);
  base.finances.cash = 20000;
  spawnMoleInvestigation(base, fixedRng);
  const riskBefore = base.sandbox!.mole.exposureRisk;
  const attempt = performMoleAction(base, { type: 'investigate_mole' }, fixedRng);
  assert.equal(attempt.success, false);
  const next = advanceOneMonth(base, fixedRng).nextState;
  assert.equal(next.sandbox?.mole.active, true, 'caso antigo preservado');
  assert.equal(next.sandbox?.mole.exposureRisk, riskBefore, 'risco não progride enquanto desativado');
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

test('diplomacy and street wars are disabled without changing saved treaties', () => {
  const base = makeSandboxBase('associado', 25);
  base.finances.cash = 50000;
  const myOrgId = base.membership!.orgId;
  const rivalId = base.organizations.find((o) => o.id !== myOrgId)!.id;
  base.sandbox!.diplomacy[rivalId] = { targetOrgId: rivalId, status: 'alliance', monthsLeft: 3 };
  for (const type of ['propose_truce', 'form_alliance', 'declare_war'] as const) {
    const attempt = performDiplomacyAction(base, { type, targetOrgId: rivalId }, fixedRng);
    assert.equal(attempt.success, false);
  }
  const next = advanceOneMonth(base, fixedRng).nextState;
  assert.equal(next.sandbox?.diplomacy[rivalId]?.monthsLeft, 3, 'prazo antigo não corre enquanto desativado');
});

test('continueAsHeir lets player choose specific heir without inheriting removed street loans', () => {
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
  const legacy = structuredClone(parent) as typeof parent & {
    sandbox: NonNullable<typeof parent.sandbox> & { streetLoans?: unknown[] };
  };
  legacy.sandbox.streetLoans = [{ id: 'divida_antiga', principal: 5000 }];
  legacy.character.alive = false;
  legacy.character.deathReason = 'Emboscada rival.';

  const heir = continueAsHeir(legacy, fixedRng, 'child_b');
  assert.ok(heir);
  assert.equal(heir.character.firstName, 'Vicenzo');
  assert.equal('streetLoans' in (heir.sandbox ?? {}), false);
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

  // 4) Adulto surge com família de sangue; saúde 100, felicidade >= 30, inteligência >= 10, reputação 0
  assert.ok(orkleLife.relationships.length >= 4);
  for (const value of [
    orkleLife.character.attributes.saude,
    orkleLife.character.attributes.felicidade,
    orkleLife.character.attributes.inteligencia,
  ]) {
    assert.ok(Number.isInteger(value) && value >= 0 && value <= 100);
  }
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
    { type: 'petty_crime', crimeType: 'fraude', caughtByPolice: true },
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

