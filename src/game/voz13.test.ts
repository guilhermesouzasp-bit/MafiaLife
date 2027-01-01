import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DEFAULT_AVATAR } from './constants';
import { createNewLife, performActivity } from './engine';
import {
  advanceExtortionProtections,
  extortionOverdueChance,
  extortionTension,
  generateExtortionTargets,
  stripExtortionBusinessCategory,
} from './extortion';
import {
  CARGO_POLICE_INTERCEPTION_CHANCE,
  rollCargoPoliceInterception,
  summarizeSafeCrack,
  summarizeSafeCrackLateFlee,
} from './minigames';
import { ExtortionProtection } from './types';

const read = (relative: string) => fs.readFileSync(path.join(process.cwd(), relative), 'utf8');
const extortionModal = read('src/components/minigames/ExtortionMinigameModal.tsx');
const relacionamentos = read('src/components/tabs/RelacionamentosTab.tsx');
const cargoModal = read('src/components/minigames/CargoNegotiationModal.tsx');
const safeModal = read('src/components/minigames/SafeCrackModal.tsx');
const realSounds = read('src/game/realSounds.ts');

function payer(overrides: Partial<ExtortionProtection> = {}): ExtortionProtection {
  return {
    id: 'protecao_voz13',
    businessType: 'Loja de Roupas',
    businessName: 'Nova Estação',
    ownerName: 'Maria Silva',
    ownerGender: 'F',
    monthlyAmount: 2500,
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

function stateWithPayer(protection = payer()) {
  const state = createNewLife(
    { firstName: 'Teste', lastName: 'Moretti', birthCity: 'New Nort', country: 'Brasil', avatar: DEFAULT_AVATAR },
    () => 0.5
  );
  state.character.age = 25;
  state.extortionProtections = [protection];
  return state;
}

test('décima terceira rodada: extorsão escolhe valor antes da conversa compacta', () => {
  assert.ok(extortionModal.includes("type ExtortionStage = 'choose' | 'amount' | 'manage' | 'negotiate' | 'result'"));
  assert.ok(extortionModal.includes('data-testid="extortion-amount-stage"'));
  assert.ok(extortionModal.includes('data-testid="extortion-confirm-amount-btn"'));
  assert.equal((extortionModal.match(/extortion-amount-slider/g) ?? []).length, 1);
  assert.ok(extortionModal.indexOf('extortion-amount-stage') < extortionModal.indexOf('extortion-conversation-scene'));
  assert.ok(extortionModal.includes('h-[205px]'));
  assert.ok(extortionModal.includes('size={128} transparentBg'));
  assert.ok(extortionModal.includes('data-testid="extortion-choices"'));
});

test('décima terceira rodada: nome do comércio sem categoria e migração de nome antigo', () => {
  assert.equal(stripExtortionBusinessCategory('Loja de Roupas Nova Estação', 'Loja de Roupas'), 'Nova Estação');
  assert.equal(stripExtortionBusinessCategory('Oficina Mecânica Motor Forte', 'Oficina Mecânica'), 'Motor Forte');
  for (const target of generateExtortionTargets(30, () => 0.37)) {
    assert.ok(!target.businessName.startsWith(target.businessType), target.businessName);
  }
});

test('décima terceira rodada: informações e botões de cobrança em uma linha', () => {
  assert.ok(extortionModal.includes('<InfoBlock inline label="Pagamento por rodada"'));
  assert.ok(extortionModal.includes('<InfoBlock inline label="Rodadas pagas"'));
  assert.ok(extortionModal.includes('whitespace-nowrap'));
  assert.ok(extortionModal.includes('Diminuir cobrança'));
  assert.ok(extortionModal.includes('Aumentar cobrança'));
});

test('décima terceira rodada: bolinha de vínculo pequena', () => {
  assert.ok(relacionamentos.includes('w-1.5 h-1.5 rounded-full shrink-0 ring-1'));
  assert.ok(!relacionamentos.includes('w-2.5 h-2.5 rounded-full shrink-0 ring-2'));
});

test('décima terceira rodada: tensão sobe ao aumentar e cai ao diminuir', () => {
  const state = stateWithPayer();
  const before = extortionTension(state.extortionProtections![0]);
  const increased = performActivity(state, {
    type: 'manage_extortion', protectionId: 'protecao_voz13', operation: 'increase',
  });
  assert.ok(extortionTension(increased.nextState.extortionProtections![0]) > before);
  const decreased = performActivity(increased.nextState, {
    type: 'manage_extortion', protectionId: 'protecao_voz13', operation: 'decrease',
  });
  assert.ok(extortionTension(decreased.nextState.extortionProtections![0]) < extortionTension(increased.nextState.extortionProtections![0]));
  assert.ok(extortionModal.includes('data-testid="extortion-tension-bar"'));
  assert.ok(extortionModal.includes('Tensão do acordo'));
});

test('décima terceira rodada: tensão alta quebra acordo e atraso acumula sem pagar', () => {
  const tense = payer({ monthlyAmount: 9000, wealth: 30, fear: 90, resentment: 95 });
  assert.ok(extortionTension(tense) >= 80);
  assert.ok(extortionOverdueChance(tense) > 0);
  const brokenAgreement = advanceExtortionProtections([tense], () => 0.99);
  // Com sorteio alto não quebra; com sorteio baixo, quebra sem denunciar nem fechar.
  const overdue = advanceExtortionProtections([tense], (() => {
    const rolls = [0.99, 0.99, 0.01];
    return () => rolls.shift() ?? 0.99;
  })());
  assert.equal(brokenAgreement.overdueNow.length, 0);
  assert.equal(overdue.totalPaid, 0);
  assert.equal(overdue.overdueNow.length, 1);
  assert.equal(overdue.protections[0].overdueRounds, 1);
  const next = advanceExtortionProtections(overdue.protections, () => 0.99);
  assert.equal(next.totalPaid, 0);
  assert.equal(next.protections[0].overdueRounds, 2);
  assert.ok(extortionModal.includes('Pagamento em atraso'));
  assert.ok(extortionModal.includes("'rodadas'} em atraso"));
});

test('décima terceira rodada: ameaçar, agredir ou diminuir pode retomar acordo em atraso', () => {
  const overdueState = stateWithPayer(payer({ overdueRounds: 2, fear: 95, resentment: 20, monthlyAmount: 2500 }));
  const threatened = performActivity(overdueState, {
    type: 'manage_extortion', protectionId: 'protecao_voz13', operation: 'threaten',
  }, () => 0.01);
  assert.equal(threatened.nextState.extortionProtections![0].overdueRounds, 0);

  const assaulted = performActivity(stateWithPayer(payer({ overdueRounds: 1, fear: 95, resentment: 20 })), {
    type: 'manage_extortion', protectionId: 'protecao_voz13', operation: 'assault',
  }, () => 0.01);
  assert.equal(assaulted.nextState.extortionProtections![0].overdueRounds, 0);
  assert.ok((assaulted.nextState.extortionProtections![0].fear ?? 0) > 95 - 1);

  const decreased = performActivity(stateWithPayer(payer({ overdueRounds: 3, resentment: 30, monthlyAmount: 3000 })), {
    type: 'manage_extortion', protectionId: 'protecao_voz13', operation: 'decrease',
  });
  assert.equal(decreased.nextState.extortionProtections![0].overdueRounds, 0);
  assert.ok(extortionModal.includes('extortion-manage-threaten-btn'));
  assert.ok(extortionModal.includes('extortion-manage-assault-btn'));
});

test('décima terceira rodada: martelo real novo com batidas seguidas', () => {
  assert.ok(realSounds.includes('Judge Hammer Courtroom'));
  assert.ok(realSounds.includes('Moulaythami'));
  assert.ok(realSounds.includes('três batidas seguidas'));
});

test('décima terceira rodada: desvio de carga tem cinco por cento de interceptação', () => {
  assert.equal(CARGO_POLICE_INTERCEPTION_CHANCE, 0.05);
  assert.equal(rollCargoPoliceInterception(() => 0.049), true);
  assert.equal(rollCargoPoliceInterception(() => 0.05), false);
  assert.ok(cargoModal.includes('rollCargoPoliceInterception()'));
  assert.ok(cargoModal.includes("policeOutcome: policeIntercepted ? 'flagrante' : undefined"));
  assert.ok(cargoModal.includes('prendeu você em flagrante'));
});

test('décima terceira rodada: cofre flagrante sem fuga e processo na fuga tardia', () => {
  const caught = summarizeSafeCrack(1, 0, 3, true);
  assert.equal(caught.caughtByPolice, true);
  assert.equal(caught.policeOutcome, 'flagrante');
  const late = summarizeSafeCrackLateFlee(1, 0, 3);
  assert.equal(late.caughtByPolice, true);
  assert.equal(late.policeOutcome, 'processo');
  assert.equal(late.fledLate, true);
  assert.ok(safeModal.includes('remaining <= 2200'));
  assert.ok(safeModal.includes('Fuga no Limite — Processo Aberto'));
  assert.ok(!safeModal.includes('tempo de seis segundos esgotou'));
});
