import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { UPDATE_LOGS } from './updateLogs';
import {
  BOXING_BELL_VOLUME,
  LISTENING_MUSIC_VOLUME,
  POLICE_SIREN_VOLUME,
  PRISON_CELL_DOOR_VOLUME,
} from './sound';

const read = (relative: string) => fs.readFileSync(path.join(process.cwd(), relative), 'utf8');

test('atualização: Cancelar vermelho e Aplicar verde no mesmo botão da Extorsão', () => {
  const extortion = read('src/components/minigames/ExtortionMinigameModal.tsx');
  assert.ok(extortion.includes('bg-red-600/30'));
  assert.ok(extortion.includes('bg-emerald-600/35'));
  assert.ok(extortion.includes('usedPressureLevels'));
  assert.ok(!extortion.includes('Já usada'));
});

test('atualização: cofre com +5s e Recolher dinheiro do cofre', () => {
  const safe = read('src/components/minigames/SafeCrackModal.tsx');
  assert.ok(safe.includes('+5s'));
  assert.ok(safe.includes('Recolher dinheiro do cofre'));
  assert.ok(!safe.includes('Recolher conteúdo do cofre'));
});

test('atualização: volumes saudáveis de sirene, sino, cela e música', () => {
  assert.equal(POLICE_SIREN_VOLUME, 0.13);
  assert.equal(BOXING_BELL_VOLUME, 0.27);
  assert.equal(PRISON_CELL_DOOR_VOLUME, 0.3);
  assert.equal(LISTENING_MUSIC_VOLUME, 0.34);
});

test('atualização: lojas com setas na imagem e botão Comprar/Alugar', () => {
  const loja = read('src/components/tabs/LojaTab.tsx');
  assert.ok(loja.includes('renderImageArrows'));
  assert.ok(loja.includes("type: 'rent_property'"));
  assert.ok(loja.includes("type: 'rent_vehicle'"));
});

test('atualização: Patrimônio só Garagem e Vaga livre, aviso de próxima rodada', () => {
  const patrimonio = read('src/components/tabs/PatrimonioTab.tsx');
  assert.ok(patrimonio.includes('Vaga livre'));
  assert.ok(!patrimonio.includes('Disponível na próxima rodada'));
});

test('atualização: linha do tempo com até três visíveis e rolagem interna', () => {
  const vida = read('src/components/tabs/VidaTab.tsx');
  assert.ok(vida.includes('overflow-y-auto'));
  assert.ok(vida.includes('vida-unpaid-protection-'));
});

test('atualização: Logs histórico completo das antigas para as recentes', () => {
  assert.ok(UPDATE_LOGS.length >= 15);
  assert.equal(UPDATE_LOGS[0].version, 'v0.1');
  const last = UPDATE_LOGS[UPDATE_LOGS.length - 1];
  assert.ok(JSON.stringify(last).includes('5%'));
  assert.ok(JSON.stringify(UPDATE_LOGS).includes('Nenhuma informação de idade'));
});
