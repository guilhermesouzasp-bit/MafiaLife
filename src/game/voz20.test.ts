import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createTestLife, performFinanceAction, syncClothingReputation } from './engine';
import {
  CLOTHING_CATALOG,
  CLOTHING_REPUTATION_MAX_BONUS,
  CLOTHING_REPUTATION_MIN_PRICE,
  clothingReputationBonusForOutfit,
} from './constants';
import { UPDATE_LOGS } from './updateLogs';

const read = (r: string) => fs.readFileSync(path.join(process.cwd(), r), 'utf8');

const shopper = () => {
  const state = createTestLife(() => 0.5);
  state.character.age = 30;
  state.clothingUnlocked = true;
  state.finances.cash = 200000;
  state.character.attributes.reputacao = 20;
  state.character.attributes.lealdade = 20;
  state.membership = null;
  return state;
};

test('atualização: roupa só dá reputação na Maison Bellini, a partir de $7.800, máximo +3', () => {
  assert.equal(CLOTHING_REPUTATION_MIN_PRICE, 7800);
  assert.equal(CLOTHING_REPUTATION_MAX_BONUS, 3);
  for (const item of CLOTHING_CATALOG) {
    if (item.storeId !== 'luxo') {
      assert.equal(item.repBonus, 0, item.name);
      assert.equal(clothingReputationBonusForOutfit(item.outfitId), 0, item.name);
    } else {
      assert.ok(item.price >= 7800, item.name);
      assert.ok(item.repBonus >= 1 && item.repBonus <= 3, item.name);
    }
  }
  const byName = Object.fromEntries(CLOTHING_CATALOG.map((i) => [i.name, i]));
  assert.equal(byName['Sobretudo da Máfia Siciliana'].price, 7800);
  assert.equal(clothingReputationBonusForOutfit('sobretudo'), 1);
  assert.equal(clothingReputationBonusForOutfit('gala'), 2);
  assert.equal(byName['Terno de Seda Don Corleone'].name, 'Terno de Seda Don Corleone');
  assert.equal(clothingReputationBonusForOutfit('terno_seda'), 3);
});

test('atualização: roupa concede reputação somente na compra e vestir não concede nada', () => {
  let state = shopper();
  const rep0 = state.character.attributes.reputacao;
  for (const [id, gain] of [['roupa_sobretudo_mafia', 1], ['roupa_smoking_gala', 2], ['roupa_terno_seda_don', 3]] as const) {
    const before = state.character.attributes.reputacao;
    const buy = performFinanceAction(state, { type: 'buy_clothing', clothingId: id });
    assert.equal(buy.success, true, buy.message);
    assert.equal(buy.nextState.character.attributes.reputacao, before + gain);
    state = buy.nextState;
  }
  const afterPurchases = state.character.attributes.reputacao;
  assert.equal(afterPurchases, rep0 + 6);
  for (const outfitId of ['sobretudo', 'gala', 'terno_seda', 'terno'] as const) {
    const worn = performFinanceAction(state, { type: 'equip_clothing', outfitId });
    assert.equal(worn.nextState.character.attributes.reputacao, afterPurchases);
    state = worn.nextState;
  }
  assert.equal(syncClothingReputation(state), 0);
  assert.equal(state.clothingReputationBonus, 0);
});

test('atualização: Patrimônio casa maior, veículo em linhas, aviso sem roupas', () => {
  const pat = read('src/components/tabs/PatrimonioTab.tsx');
  assert.ok(pat.includes('patrimonio-house-image'));
  assert.ok(pat.includes('relative h-36 sm:h-44'), 'imagem da casa no tamanho original maior');
  assert.ok(!pat.includes('relative h-28 sm:h-32'));
  assert.ok(pat.includes('patrimonio-vehicle-metrics-lines'));
  assert.ok(pat.includes('Valor do veículo'));
  assert.ok(pat.includes('Manutenção por rodada'));
  assert.ok(pat.includes("'lines'"), 'aba Veículos usa uma informação por linha');
  assert.ok(pat.includes('garage-vehicle-metrics'), 'garagem dentro da casa mantém cards lado a lado');
  assert.ok(pat.includes('patrimonio-clothing-empty'));
  assert.ok(pat.includes('Você não possui roupas'));
  assert.ok(pat.includes('Seu guarda-roupa está vazio'));
  assert.ok(pat.includes('Reputação ao comprar'));
});

test('atualização: Loja mostra reputação ao comprar e manual explica a regra', () => {
  const loja = read('src/components/tabs/LojaTab.tsx');
  assert.ok(loja.includes('clothing-reputation-row'));
  assert.ok(loja.includes('Reputação ao comprar'));
  assert.ok(!loja.includes('+{item.repBonus} Reputação'));
  const manual = read('src/components/DevManualModal.tsx');
  assert.ok(manual.includes('Maison Bellini Alta Costura'));
  assert.ok(manual.includes('Sobretudo da Máfia Siciliana +1'));
  assert.ok(manual.includes('Terno de Seda Don Corleone +3'));
  assert.ok(manual.includes('concede atributo somente na'));
});

test('atualização: Negócios redesenhado, uma informação por linha, sem imagem', () => {
  const negocios = read('src/components/tabs/NegociosTab.tsx');
  assert.ok(!negocios.includes('MediaThumb'));
  assert.ok(!negocios.includes('<img'));
  assert.ok(negocios.includes('tpl.description'), 'somente a descrição escrita');
  assert.ok(negocios.includes('negocios-summary'));
  assert.ok(negocios.includes('Receita bruta por rodada'));
  assert.ok(negocios.includes('Despesas por rodada'));
  assert.ok(negocios.includes('Lucro líquido por rodada'));
  assert.ok(negocios.includes('Situação do Negócio'));
  assert.ok(negocios.includes('Financeiro por Rodada'));
  assert.ok(negocios.includes('Equipe e Operação'));
  assert.ok(negocios.includes('Contabilidade e Fisco de New Nort'));
  assert.ok(negocios.includes('Lucro estimado por rodada'));
  assert.ok(negocios.includes('Abrir Novo Negócio'));
  assert.ok(negocios.includes('aumenta em 55%'), 'lavar dinheiro com o aumento real da engine');
  assert.ok(!negocios.includes('+48%'));
  // Ações preservadas no redesenho.
  for (const action of [
    "'buy'", "'hire_staff'", "'fire_staff'", "'upgrade'", "'toggle_illicit'",
    "'hire_accountant'", "'set_accountant_benefits'", "'raise_accountant_salary'",
    "'bonus_accountant'", "'fire_accountant'", "'repair'", "'sell'",
  ]) {
    assert.ok(negocios.includes(`type: ${action}`), action);
  }
  const last = UPDATE_LOGS[UPDATE_LOGS.length - 1];
  assert.equal(last.version, 'v0.3');
  assert.ok(JSON.stringify(UPDATE_LOGS).includes('Maison Bellini'));
  assert.ok(JSON.stringify(UPDATE_LOGS).includes('Negócios redesenhado'));
});
