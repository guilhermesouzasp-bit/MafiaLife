import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createTestLife, performActivity, performFinanceAction, canPerformPettyCrime, rentalCostPerRound, propertyRentIncomePerRound } from './engine';
import { splitValueText } from './timelineFormat';
import { UPDATE_LOGS } from './updateLogs';

const read = (r: string) => fs.readFileSync(path.join(process.cwd(), r), 'utf8');
const soldado = (s: ReturnType<typeof createTestLife>) => {
  s.membership = { orgId: s.organizations[0].id, rank: 'Soldado', alias: 'Teste', yearsInOrg: 1, monthsInOrg: 12, missionsCompleted: 0, notoriety: 0, totalMafiaProfit: 0, totalTributePaid: 0 };
  return s;
};

test('atualização: Extorsão e Cofre só a partir de Soldado, sem consumir rodada', () => {
  for (const crimeType of ['furto', 'assalto'] as const) {
    const assoc = createTestLife(() => 0.5);
    assoc.character.age = 30;
    assoc.membership = { orgId: assoc.organizations[0].id, rank: 'Associado', alias: 'Teste', yearsInOrg: 0, monthsInOrg: 1, missionsCompleted: 0, notoriety: 0, totalMafiaProfit: 0, totalTributePaid: 0 };
    assert.equal(canPerformPettyCrime(assoc, crimeType), false);
    const blocked = performActivity(assoc, { type: 'petty_crime', crimeType, minigameSucceeded: true }, () => 0.99);
    assert.equal(blocked.success, false);
    assert.ok(blocked.message.includes('a partir de Soldado'));
    assert.equal(blocked.nextState.police.activeCase, assoc.police.activeCase);
    const okState = soldado(createTestLife(() => 0.5));
    okState.character.age = 30;
    assert.equal(canPerformPettyCrime(okState, crimeType), true);
  }
  const atividades = read('src/components/tabs/AtividadesTab.tsx');
  assert.ok(atividades.includes('A partir de Soldado'));
  assert.ok(atividades.includes('Gerenciar proteções ativas'));
  assert.ok(read('src/components/DevManualModal.tsx').includes('Liberada só a partir de Soldado'));
});

test('atualização: cores só no valor, por atributo, preço verde', () => {
  const tones = (t: string) => splitValueText(t).filter((p) => p.tone).map((p) => [p.text.trim(), p.tone]);
  assert.deepEqual(tones('Você ganhou +5 Felicidade.'), [['+5', 'happiness']]);
  assert.deepEqual(tones('Saúde +3 e Inteligência +2 e +4 Reputação.'), [['+3', 'health'], ['+2', 'intelligence'], ['+4', 'reputation']]);
  assert.deepEqual(tones('Recebeu $1.000 e pagou $200.'), [['$1.000', 'moneyGain'], ['-$200'.slice(1), 'moneyLoss']].map(([a,b])=>[a,b]));
  assert.ok(tones('O preço é $500.').some(([, t]) => t === 'price'));
  assert.equal(splitValueText('O dono não pagou $900.').filter((p) => p.tone).length, 0);
});

test('atualização: conduta sem porcentagem nas superfícies', () => {
  for (const f of ['src/game/engine.ts', 'src/game/sandbox.ts', 'src/components/minigames/PrisonWorkshopModal.tsx', 'src/components/minigames/PrisonCafeteriaModal.tsx']) {
    const s = read(f);
    assert.ok(!s.includes('bom comportamento de'), f);
    assert.ok(!s.includes('Boa Conduta'), f);
  }
  assert.ok(read('src/components/TestModeModal.tsx').includes('Excelente'));
});

test('atualização: família Ler História, sem descrição, sem Já usada', () => {
  const org = read('src/components/tabs/OrganizacaoTab.tsx');
  assert.ok(org.includes('Ler História'));
  assert.ok(!org.includes('Pirâmide da Cúpula'));
  assert.ok(!org.includes('Descrição da Família'));
  assert.ok(!read('src/components/minigames/ExtortionMinigameModal.tsx').includes('Já usada'));
});

test('atualização: aluguel igual, casa única, roupa Comprar depois Vestir', () => {
  assert.equal(rentalCostPerRound(128000), 6400);
  const state = createTestLife(() => 0.5);
  state.character.age = 30;
  state.finances.cash = 500000;
  const buy = performFinanceAction(state, { type: 'buy_property', propertyIndex: 0 });
  assert.equal(buy.success, true, buy.message);
  assert.equal(propertyRentIncomePerRound(buy.nextState.finances.properties[0]), rentalCostPerRound(buy.nextState.finances.properties[0].value));
  const again = performFinanceAction(buy.nextState, { type: 'buy_property', propertyIndex: 0 });
  assert.equal(again.success, false);
  const loja = read('src/components/tabs/LojaTab.tsx');
  assert.ok(!loja.includes('annualRentIncome'));
  assert.ok(loja.includes('Já possui'));
  assert.ok(loja.includes('<span>Comprar</span>'));
  assert.ok(!loja.includes('Comprar e Vestir'));
  assert.ok(loja.includes('return_rented_property'));
});

test('atualização: Patrimônio alternador só do jogador, setas, cards lado a lado', () => {
  const pat = read('src/components/tabs/PatrimonioTab.tsx');
  assert.ok(pat.includes('patrimonio-subtabs'));
  assert.ok(pat.includes('ownedProperties'));
  assert.ok(pat.includes('ownedVehicles'));
  assert.ok(pat.includes('patrimonio-house-prev') || pat.includes("'patrimonio-house'"));
  assert.ok(pat.includes('mx-auto w-full max-w-md'));
  assert.ok(pat.includes('garage-vehicle-metrics'));
  assert.ok(!pat.includes('Disponível na próxima rodada'));
  const last = UPDATE_LOGS[UPDATE_LOGS.length - 1];
  assert.ok(JSON.stringify(last).includes('a partir de Soldado'));
});
