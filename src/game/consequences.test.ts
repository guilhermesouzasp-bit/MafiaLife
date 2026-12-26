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
    kind: 'cobranca',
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

test('agiota: empréstimo gera dívida e cobrança só nasce após vencimento', async () => {
  const { performStreetLoanAction } = await import('./sandbox');
  const state = makeBase();
  const cashBefore = state.finances.cash;
  const borrowed = performStreetLoanAction(state, { type: 'borrow_street', lenderId: 'toni_dedos', amount: 5000 }, fixedRng);
  assert.equal(borrowed.success, true);
  assert.equal(borrowed.nextState.finances.cash, cashBefore + 5000);
  assert.equal(borrowed.nextState.sandbox?.streetLoans.length, 1);
  seedMonthlyConsequences(borrowed.nextState);
  assert.ok(!(borrowed.nextState.consequences ?? []).some((c) => c.kind === 'cobranca'),
    'sem atraso, sem cobrança');
  borrowed.nextState.sandbox!.streetLoans[0].monthsOverdue = 1;
  seedMonthlyConsequences(borrowed.nextState);
  const cobranca = (borrowed.nextState.consequences ?? []).find((c) => c.kind === 'cobranca');
  assert.ok(cobranca, 'dívida vencida gera cobrança');
  assert.ok(cobranca.description.includes('Finanças'), cobranca.description);
});
