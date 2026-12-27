import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { GAME_VERSION } from './constants';

const read = (relative: string) => fs.readFileSync(path.join(process.cwd(), relative), 'utf8');

test('versão exibida do jogo é 0.2', () => {
  assert.equal(GAME_VERSION, '0.2');
});

test('tela de morte: trajetória com cada informação em uma linha', () => {
  const gameOver = read('src/components/GameOverModal.tsx');
  assert.ok(!gameOver.includes('grid grid-cols-2 gap-3 text-sm'));
  const order = ['Trajetória', 'Patrimônio Final', 'Família', 'Conquistas'].map((label) =>
    gameOver.indexOf(`>${label}<`)
  );
  assert.ok(order.every((index) => index >= 0));
  assert.deepEqual(order, [...order].sort((a, b) => a - b));
});

test('extorsão: Medo em cima, Riqueza embaixo, sem fuga ao fechar no X', () => {
  const extortion = read('src/components/minigames/ExtortionMinigameModal.tsx');
  assert.ok(!extortion.includes('Medo do dono'));
  assert.ok(!extortion.includes('Riqueza do comércio'));
  assert.ok(!extortion.includes('abandonar a operação'));
  // Nas três telas (escolha, negociação e resultado) Medo vem antes de Riqueza.
  const medo = [...extortion.matchAll(/label="Medo"/g)].map((match) => match.index ?? -1);
  const riqueza = [...extortion.matchAll(/label="Riqueza"/g)].map((match) => match.index ?? -1);
  assert.equal(medo.length, 3);
  assert.equal(riqueza.length, 3);
  medo.forEach((index, i) => assert.ok(index < riqueza[i]));
  // Layout compacto, centralizado e com rolagem interna.
  assert.ok(extortion.includes('max-w-sm'));
  assert.ok(extortion.includes('overflow-y-auto overscroll-contain'));
  // O X só aparece antes de começar a extorsão.
  assert.ok(extortion.includes('canCloseWithoutStarting'));

  const atividades = read('src/components/tabs/AtividadesTab.tsx');
  const extortionBlock = atividades.slice(atividades.indexOf('<ExtortionMinigameModal'));
  const onCloseBlock = extortionBlock.slice(0, extortionBlock.indexOf('onComplete'));
  assert.ok(!onCloseBlock.includes('flee_crime'));
});

test('eventos: decisão em cima, ganho e êxito embaixo, Decidir embaixo do card', () => {
  const eventModal = read('src/components/EventModal.tsx');
  const labelIndex = eventModal.indexOf('{choice.label}');
  const gainIndex = eventModal.indexOf('Ganho de');
  const successIndex = eventModal.indexOf('de êxito estimado');
  const decideIndex = eventModal.indexOf('<span>Decidir</span>');
  assert.ok(labelIndex >= 0 && labelIndex < gainIndex);
  assert.ok(gainIndex < successIndex);
  assert.ok(successIndex < decideIndex);
  // Botão proporcional, sem esticar pela largura do card.
  assert.ok(!eventModal.includes('justify-between gap-3'));
});

test('patrimônio: quantidade mantida, sem valor somado ao lado', () => {
  const patrimonio = read('src/components/tabs/PatrimonioTab.tsx');
  assert.ok(patrimonio.includes('{finances.properties.length}'));
  assert.ok(patrimonio.includes('{finances.vehicles.length}'));
  assert.ok(patrimonio.includes('{garageStats.usedSlots}/{garageStats.totalSlots}'));
  assert.ok(!patrimonio.includes('{formatCurrency(propertiesTotal)}'));
  assert.ok(!patrimonio.includes('{formatCurrency(vehiclesTotal)}'));
});

test('preso: Social invisível e Trabalho no Presídio no topo das Atividades', () => {
  const atividades = read('src/components/tabs/AtividadesTab.tsx');
  assert.ok(atividades.includes('{!police.imprisoned && ('));
  assert.ok(!atividades.includes('Inativo no presídio'));
  const workIndex = atividades.indexOf('data-testid="atividades-group-presidio-work"');
  const socialIndex = atividades.indexOf('data-testid="atividades-group-social"');
  const lazerIndex = atividades.indexOf('data-testid="atividades-group-lazer"');
  assert.ok(workIndex >= 0 && workIndex < socialIndex);
  assert.ok(workIndex < lazerIndex);
});

test('quarta rodada: extorsão, roubo de carros, caça-níquel 2D e Decidir em barra', () => {
  const extortion = read('src/components/minigames/ExtortionMinigameModal.tsx');
  assert.ok(!extortion.includes('Cada comércio tem um dono'));
  assert.ok(!extortion.includes('Comércio rico sustenta'));
  assert.ok(!extortion.includes('Dono medroso aceita'));
  assert.ok(extortion.includes('Escolha o comércio que vai pagar proteção'));
  // Foto do dono à esquerda, informações à direita centralizadas.
  assert.ok(extortion.includes('flex items-center gap-3 text-left'));
  assert.ok(extortion.includes('flex-1 min-w-0 space-y-1 text-center'));
  assert.ok(!extortion.includes('mx-auto ring-1 ring-[#D4AF37]/35'));

  const carTheft = read('src/components/minigames/CarTheftModal.tsx');
  assert.ok(carTheft.includes('data-testid="car-theft-close-btn"'));
  assert.ok(carTheft.includes('onCloseWithoutStarting'));
  const atividades = read('src/components/tabs/AtividadesTab.tsx');
  const carBlock = atividades.slice(atividades.indexOf('<CarTheftModal'));
  const closeBlock = carBlock.slice(0, carBlock.indexOf('onCancel'));
  assert.ok(closeBlock.includes('onCloseWithoutStarting'));
  assert.ok(!closeBlock.includes('flee_crime'));

  const slot = read('src/components/minigames/SlotMachineBetModal.tsx');
  assert.ok(!slot.includes("from 'three'"));
  assert.ok(!slot.includes('THREE.'));
  assert.ok(slot.includes('Palco bidimensional'));
  assert.ok(slot.includes('data-testid={`slot-reel-${reelIndex}`}'));

  const eventModal = read('src/components/EventModal.tsx');
  assert.ok(eventModal.includes('data-testid="event-decide-bar"'));
  assert.ok(eventModal.includes('flex w-full items-center justify-center'));
});
