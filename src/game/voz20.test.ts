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

test('atualização: comprar não dá reputação; vestir dá, trocar ajusta a diferença sem acumular', () => {
  let state = shopper();
  const rep0 = state.character.attributes.reputacao;

  // Roupa fora da Maison Bellini: compra e veste sem reputação.
  const terno = CLOTHING_CATALOG.find((i) => i.id === 'roupa_terno_italiano')!;
  let res = performFinanceAction(state, { type: 'buy_clothing', clothingId: terno.id });
  assert.equal(res.success, true, res.message);
  assert.equal(res.nextState.character.attributes.reputacao, rep0);
  res = performFinanceAction(res.nextState, { type: 'equip_clothing', outfitId: 'terno' });
  assert.equal(res.nextState.character.attributes.reputacao, rep0);

  // Maison Bellini: comprar não muda; vestir sobretudo +1, gala +2, terno de seda +3.
  state = res.nextState;
  for (const id of ['roupa_sobretudo_mafia', 'roupa_smoking_gala', 'roupa_terno_seda_don']) {
    const buy = performFinanceAction(state, { type: 'buy_clothing', clothingId: id });
    assert.equal(buy.success, true, buy.message);
    assert.equal(buy.nextState.character.attributes.reputacao, rep0, 'comprar não concede reputação');
    state = buy.nextState;
  }
  const wear = (outfitId: 'sobretudo' | 'gala' | 'terno_seda' | 'terno') => {
    const r = performFinanceAction(state, { type: 'equip_clothing', outfitId });
    assert.equal(r.success, true, r.message);
    state = r.nextState;
    return state.character.attributes.reputacao;
  };
  assert.equal(wear('sobretudo'), rep0 + 1);
  assert.equal(wear('sobretudo'), rep0 + 1, 'vestir de novo não repete o ganho');
  assert.equal(wear('gala'), rep0 + 2);
  assert.equal(wear('terno_seda'), rep0 + 3);
  assert.equal(wear('sobretudo'), rep0 + 1, 'trocar para menor devolve a diferença');
  assert.equal(wear('terno'), rep0, 'roupa sem bônus zera o bônus de roupa');
  assert.equal(wear('terno_seda'), rep0 + 3);
  assert.equal(state.clothingReputationBonus, 3);
});

test('atualização: bônus de roupa respeita o teto de promoção e save antigo sem o campo', () => {
  const state = shopper();
  state.membership = {
    orgId: state.organizations[0].id,
    rank: 'Associado',
    alias: 'Teste',
    yearsInOrg: 1,
    monthsInOrg: 12,
    missionsCompleted: 0,
    notoriety: 0,
    totalMafiaProfit: 0,
    totalTributePaid: 0,
  };
  // Teto do Associado é o requisito de Soldado; reputação já no teto não sobe.
  state.character.attributes.reputacao = 100;
  state.ownedOutfits = [...(state.ownedOutfits ?? []), 'terno_seda'];
  state.character.avatar.outfit = 'terno_seda';
  delete state.clothingReputationBonus;
  assert.equal(syncClothingReputation(state, 'terno'), 0);
  assert.equal(state.character.attributes.reputacao, 100);

  // Save antigo vestindo sobretudo e sem o campo: trocar para o terno de seda
  // ajusta somente +2, sem conceder o bônus inteiro de novo.
  const legacy = shopper();
  legacy.ownedOutfits = [...(legacy.ownedOutfits ?? []), 'sobretudo', 'terno_seda'];
  legacy.character.avatar.outfit = 'sobretudo';
  delete legacy.clothingReputationBonus;
  const rep = legacy.character.attributes.reputacao;
  const res = performFinanceAction(legacy, { type: 'equip_clothing', outfitId: 'terno_seda' });
  assert.equal(res.nextState.character.attributes.reputacao, rep + 2);
  assert.equal(res.nextState.clothingReputationBonus, 3);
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
  assert.ok(pat.includes('Reputação enquanto vestir'));
});

test('atualização: Loja mostra reputação só ao vestir e manual explica a regra', () => {
  const loja = read('src/components/tabs/LojaTab.tsx');
  assert.ok(loja.includes('clothing-reputation-row'));
  assert.ok(loja.includes('Reputação enquanto vestir'));
  assert.ok(!loja.includes('+{item.repBonus} Reputação'));
  const manual = read('src/components/DevManualModal.tsx');
  assert.ok(manual.includes('Maison Bellini Alta Costura'));
  assert.ok(manual.includes('Sobretudo da Máfia Siciliana +1'));
  assert.ok(manual.includes('Terno de Seda Don Corleone +3'));
  assert.ok(manual.includes('Comprar a roupa não concede'));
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
  assert.ok(JSON.stringify(last).includes('Maison Bellini'));
  assert.ok(JSON.stringify(last).includes('Negócios redesenhado'));
});
