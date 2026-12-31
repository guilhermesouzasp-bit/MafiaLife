import assert from 'node:assert/strict';
import test from 'node:test';
import { DEFAULT_AVATAR, INITIAL_ORGANIZATIONS } from './constants';
import {
  deriveConsequencesFromEvent,
  ensureConsequences,
  performConsequenceAction,
  scheduleConsequence,
  seedMonthlyConsequences,
  tickConsequences,
} from './consequences';
import { createNewLife, exportGameJson, importGameJson } from './engine';
import { GameEvent, GameState } from './types';

const fixedRng = () => 0.25;

function makeBase(): GameState {
  const state = createNewLife(
    {
      firstName: 'Sandro',
      lastName: 'Moretti',
      birthCity: 'New Nort',
      country: 'New Nort',
      avatar: DEFAULT_AVATAR,
      startingOrigin: 'associado',
      associadoFamilyMode: 'casado_filhos',
      startingDistrict: 'bronx',
      startingAge: 24,
      startingOrgId: INITIAL_ORGANIZATIONS[0].id,
    },
    fixedRng
  );
  state.finances.cash = 100000;
  return state;
}

test('pressão policial vira repercussão com prazo, sem duplicar', () => {
  const state = makeBase();
  state.police.suspicion = 72;
  const logs = seedMonthlyConsequences(state);
  assert.equal(state.consequences?.length, 1);
  assert.equal(state.consequences?.[0].kind, 'investigacao');
  assert.equal(state.consequences?.[0].monthsLeft, 3);
  assert.ok(logs.length > 0);
  seedMonthlyConsequences(state);
  assert.equal(state.consequences?.length, 1, 'não duplica a mesma ameaça ativa');
});

test('repercussão ignorada cobra no prazo e gera cadeia em outro sistema', () => {
  const state = makeBase();
  const orgId = state.membership?.orgId;
  assert.ok(orgId);
  state.orgReputations = { [orgId]: 60 };
  const suspicionBefore = state.police.suspicion;
  scheduleConsequence(state, {
    kind: 'investigacao',
    description: 'teste',
    sourceLabel: 'teste',
    severity: 3,
    monthsLeft: 1,
    orgId,
  });
  const logs = tickConsequences(state);
  assert.ok(logs.length > 0);
  assert.ok(state.police.suspicion > suspicionBefore, 'polícia aperta');
  assert.ok((state.orgReputations?.[orgId] ?? 100) < 60, 'organização sente a exposição');
  assert.ok(state.police.activeCase, 'gravidade 3 vira caso formal');
  assert.equal(state.consequences?.[0]?.kind, 'testemunha', 'cadeia: investigação gera testemunha');
  assert.equal(state.consequencesResolved, 1);
});

test('pagar resolve e esfria a polícia; sem dinheiro não resolve', () => {
  const state = makeBase();
  state.police.suspicion = 70;
  const c = scheduleConsequence(state, {
    kind: 'investigacao',
    description: 'teste',
    sourceLabel: 'teste',
    severity: 2,
    monthsLeft: 2,
    mitigationCost: 5000,
  });
  assert.ok(c);
  const paid = performConsequenceAction(state, c.id, 'pagar', fixedRng);
  assert.equal(paid.success, true);
  assert.equal(paid.nextState.consequences?.length, 0);
  assert.ok(paid.nextState.police.suspicion < 70);
  assert.equal(paid.nextState.finances.cash, 95000);

  const broke = makeBase();
  broke.finances.cash = 10;
  broke.finances.bankBalance = 0;
  const c2 = scheduleConsequence(broke, {
    kind: 'retaliacao',
    description: 'teste',
    sourceLabel: 'teste',
    mitigationCost: 5000,
  });
  assert.ok(c2);
  const failed = performConsequenceAction(broke, c2.id, 'pagar', fixedRng);
  assert.equal(failed.success, false);
  assert.equal(failed.nextState.consequences?.length, 1);
});

test('intimidar com sucesso resolve mas deixa testemunha; sumir adia com limite', () => {
  const state = makeBase();
  state.character.attributes.reputacao = 90;
  const c = scheduleConsequence(state, {
    kind: 'retaliacao',
    description: 'teste',
    sourceLabel: 'teste',
    severity: 2,
    monthsLeft: 2,
  });
  assert.ok(c);
  const res = performConsequenceAction(state, c.id, 'intimidar', () => 0.01);
  assert.equal(res.success, true);
  assert.equal(res.nextState.consequences?.[0]?.kind, 'testemunha');

  const c2 = scheduleConsequence(res.nextState, {
    kind: 'familia',
    description: 'teste',
    sourceLabel: 'teste',
    monthsLeft: 1,
    mitigationCost: 2000,
  });
  assert.ok(c2);
  const delayed = performConsequenceAction(res.nextState, c2.id, 'sumir', fixedRng);
  assert.equal(delayed.success, true);
  const after = delayed.nextState.consequences?.find((item) => item.id === c2.id);
  assert.equal(after?.monthsLeft, 3);
  assert.equal(after?.delayedCount, 1);
});

test('encarar aplica golpe reduzido sem gerar cadeia', () => {
  const state = makeBase();
  const suspicionBefore = state.police.suspicion;
  const c = scheduleConsequence(state, {
    kind: 'investigacao',
    description: 'teste',
    sourceLabel: 'teste',
    severity: 3,
    monthsLeft: 2,
  });
  assert.ok(c);
  const res = performConsequenceAction(state, c.id, 'encarar', fixedRng);
  assert.equal(res.success, true);
  assert.equal(res.nextState.consequences?.length, 0, 'sem cadeia ao encarar');
  assert.ok(res.nextState.police.suspicion > suspicionBefore);
  assert.equal(res.nextState.police.activeCase, null, 'golpe reduzido não vira caso formal');
});

test('escolha de evento criminoso gera repercussão atrasada', () => {
  const state = makeBase();
  const ev: GameEvent = {
    id: 'teste_crime',
    title: 'Golpe no porto',
    category: 'crime',
    narrative: 'teste',
    choices: [
      {
        id: 'a',
        label: 'Fazer barulho',
        outcomeText: 'ok',
        effects: { cash: 40000, suspicion: 14 },
      },
    ],
  };
  deriveConsequencesFromEvent(state, ev, ev.choices[0], ev.choices[0].effects, false);
  const kinds = (state.consequences ?? []).map((c) => c.kind);
  assert.ok(kinds.includes('investigacao'));
  assert.ok(kinds.includes('retaliacao'), 'dinheiro grande atrai rival');
});

test('save antigo sem repercussões migra sem perder progresso', () => {
  const state = makeBase();
  state.finances.cash = 12977;
  const raw = JSON.parse(exportGameJson(state)) as Record<string, unknown>;
  delete raw.consequences;
  delete raw.consequencesResolved;
  raw.version = 10;
  const loaded = importGameJson(JSON.stringify(raw));
  assert.ok(loaded);
  assert.equal(loaded.character.firstName, 'Sandro');
  assert.equal(loaded.finances.cash, 12977);
  assert.deepEqual(ensureConsequences(loaded), []);
  assert.equal(loaded.consequencesResolved, 0);
  assert.equal(loaded.version, 11);
});

test('save antigo com dívida de agiota e cobrança migra limpando os dois sem tocar no dinheiro', () => {
  const state = makeBase();
  state.finances.cash = 23456;
  const raw = JSON.parse(exportGameJson(state)) as Record<string, any>;
  raw.sandbox = {
    ...(raw.sandbox ?? {}),
    streetLoans: [{ id: 'divida_antiga', creditorName: 'Credor antigo', principal: 5000, monthsOverdue: 3 }],
  };
  raw.consequences = [
    {
      id: 'cobranca_antiga',
      kind: 'cobranca',
      title: 'Cobrança sem paciência',
      description: 'Dívida antiga.',
      sourceLabel: 'Dívida com agiota vencida',
      severity: 2,
      monthsLeft: 2,
      createdRound: 1,
      mitigationCost: 2000,
    },
  ];
  const loaded = importGameJson(JSON.stringify(raw));
  assert.ok(loaded);
  assert.equal(loaded.finances.cash, 23456);
  assert.equal('streetLoans' in (loaded.sandbox ?? {}), false);
  assert.deepEqual(loaded.consequences, []);
  loaded.police.suspicion = 0;
  seedMonthlyConsequences(loaded);
  assert.ok(!((loaded.consequences ?? []) as Array<{ title: string }>).some((consequence) => consequence.title === 'Cobrança sem paciência'));
});

test('itens removidos do catálogo convertem para equivalentes novos sem perder valor', () => {
  const state = makeBase();
  const raw = JSON.parse(exportGameJson(state)) as Record<string, any>;
  raw.finances.properties = [{
    id: 'prop_legado', variantId: 'us_villa_mediterranea', agencyId: 'prime',
    name: 'Villa Mediterrânea', type: 'Villa · Alto Padrão', yearBuilt: 1999, eraMinYear: 1999,
    condition: 88, forRent: false, garageCapacity: 5, styleDesc: 'legado',
    value: 1150000, annualUpkeep: 36500, annualRentIncome: 92000,
    image: '/src/assets/images/house_eu_mediterranean_villa_1797295258855.jpg',
  }];
  raw.finances.vehicles = [{
    id: 'veh_legado', variantId: 'fusca_1968', dealerId: 'popular', vehicleKind: 'carro',
    garagePropertyId: 'prop_legado', name: 'Fusca 1300 Clássico', category: 'Carro Popular',
    yearBuilt: 1968, eraMinYear: 1968, monthsOwned: 3, condition: 77, irreparable: false,
    value: 9800, annualUpkeep: 820,
    image: '/src/assets/images/veh_fusca_1968_1795392295995.jpg',
  }];
  const loaded = importGameJson(JSON.stringify(raw));
  assert.ok(loaded);
  const prop = loaded.finances.properties[0];
  assert.equal(prop.variantId, 'palacete_neoclassico_1992');
  assert.equal(prop.name, 'Palacete Neoclássico com Colunata');
  assert.equal(prop.value, 1150000, 'valor do save preservado');
  assert.equal(prop.condition, 88);
  assert.ok(prop.image.endsWith('.svg'));
  const veh = loaded.finances.vehicles[0];
  assert.equal(veh.variantId, 'perua_rural_1969');
  assert.equal(veh.value, 9800, 'valor do save preservado');
  assert.equal(veh.condition, 77);
  assert.ok(veh.image.endsWith('.svg'));
});

test('matar membro da Família abre suspeita de morte em Diplomacia', async () => {
  const { scheduleFamilyMurderSuspicion } = await import('./consequences');
  const state = makeBase();
  const orgId = state.membership?.orgId;
  assert.ok(orgId);
  const created = scheduleFamilyMurderSuspicion(state, {
    id: 'vitima_1',
    name: 'Ciro Savatano',
    orgId,
    rankLabel: 'Subchefe',
    severity: 3,
  });
  assert.ok(created);
  assert.equal(created.kind, 'suspeita_morte');
  assert.equal(created.title, 'Suspeito da morte de Ciro Savatano');
  assert.equal(created.monthsLeft, 3);
  // Não duplica para a mesma vítima.
  assert.equal(
    scheduleFamilyMurderSuspicion(state, {
      id: 'vitima_1',
      name: 'Ciro Savatano',
      orgId,
      severity: 3,
    }),
    null
  );
  // Ignorar cobra no prazo: confiança e saúde caem, e gera cadeia.
  state.orgReputations = { [orgId]: 70 };
  const healthBefore = state.character.attributes.saude;
  created.monthsLeft = 1;
  const logs = tickConsequences(state);
  assert.ok(logs.some((log) => log.includes('apuração interna')));
  assert.ok((state.orgReputations[orgId] ?? 0) < 70);
  assert.ok(state.character.attributes.saude < healthBefore);
  assert.ok(!state.consequences?.some((c) => c.kind === 'confianca_org'));
});

test('suspeita de morte pode ser resolvida pagando a indenização', async () => {
  const { scheduleFamilyMurderSuspicion } = await import('./consequences');
  const state = makeBase();
  const created = scheduleFamilyMurderSuspicion(state, {
    id: 'vitima_2',
    name: 'Marco Vitale',
    orgId: state.membership?.orgId,
    severity: 2,
  });
  assert.ok(created);
  const result = performConsequenceAction(state, created.id, 'pagar');
  assert.equal(result.success, true);
  assert.ok(result.message.includes('indenização'));
  assert.ok(!result.nextState.consequences?.some((c) => c.id === created.id));
});
