import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { RANK_REQUIREMENTS } from './constants';
import { BOOKS_CATALOG } from './minigames';
import { rollNextEventCooldownMonths } from './engine';
import { UPDATE_LOGS } from './updateLogs';
const read=(r:string)=>fs.readFileSync(path.join(process.cwd(),r),'utf8');
test('voz21: Soldado 20 rodadas, reputação 35 e lealdade 40',()=>{
  assert.equal(RANK_REQUIREMENTS.Soldado.minMonthsInOrg,20);
  assert.equal(RANK_REQUIREMENTS.Soldado.minReputacao,35);
  assert.equal(RANK_REQUIREMENTS.Soldado.minLoyalty,40);
  const org=read('src/components/tabs/OrganizacaoTab.tsx');
  assert.ok(org.includes("label: 'Lealdade'"));
});
test('voz21: cinco livros novos e evento a cada rodada',()=>{
  assert.equal(BOOKS_CATALOG.length,9);
  assert.equal(new Set(BOOKS_CATALOG.map(b=>b.id)).size,9);
  assert.equal(rollNextEventCooldownMonths(()=>0.99),0);
});
test('voz21: linha do tempo sem valor duplicado e notificação arrastável',()=>{
  const vida=read('src/components/tabs/VidaTab.tsx');
  assert.ok(!vida.includes('cleanImpact'));
  const app=read('src/App.tsx');
  assert.ok(app.includes('data-swipe-dismiss="true"'));
  assert.ok(app.includes('onPointerMove'));
  assert.ok(app.includes('>= 80'));
});
test('voz21: julgamento sem aviso automático e logs registrados',()=>{
  for(const f of ['src/components/tabs/PoliciaTab.tsx','src/game/engine.ts']){
    assert.ok(!read(f).includes('Na próxima rodada, o julgamento acontece automaticamente'),f);
  }
  assert.ok(read('src/components/tabs/PoliciaTab.tsx').includes('Última rodada para ir a julgamento.'));
  const last=UPDATE_LOGS[UPDATE_LOGS.length-1];
  assert.equal(last.version,'v0.3');
  assert.ok(last.categories.length>=3);
});
