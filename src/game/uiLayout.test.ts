import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { GAME_VERSION } from './constants';

const read = (relative: string) => fs.readFileSync(path.join(process.cwd(), relative), 'utf8');

test('versão exibida do jogo é 0.3', () => {
  assert.equal(GAME_VERSION, '0.3');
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
  // Escolha e etapa de valor usam o resumo do dono; negociação virou cena de conversa e o
  // resultado mostra só nome, categoria e blocos, com Medo antes de Riqueza.
  const summaryUses = [...extortion.matchAll(/<ExtortionOwnerSummary\s/g)];
  assert.equal(summaryUses.length, 2);
  assert.ok(extortion.includes('extortion-conversation-scene'));
  assert.ok(extortion.indexOf('label="Medo"') < extortion.indexOf('label="Riqueza"'));
  // Layout compacto, centralizado e com rolagem interna.
  assert.ok(extortion.includes('max-w-[460px]'));
  assert.ok(extortion.includes('overflow-y-auto overscroll-contain'));
  // O X só aparece antes de começar a extorsão.
  assert.ok(extortion.includes('canCloseWithoutStarting'));

  const atividades = read('src/components/tabs/AtividadesTab.tsx');
  const extortionBlock = atividades.slice(atividades.indexOf('<ExtortionMinigameModal'));
  const onCloseBlock = extortionBlock.slice(0, extortionBlock.indexOf('onComplete'));
  assert.ok(!onCloseBlock.includes('flee_crime'));
});

test('eventos: decisão centralizada, ganho e êxito lado a lado com barra reta, Decidir embaixo do card', () => {
  const eventModal = read('src/components/EventModal.tsx');
  const labelIndex = eventModal.indexOf('{choice.label}');
  const gainIndex = eventModal.indexOf("'Ganho' : 'Perda'");
  const successIndex = eventModal.indexOf('de êxito estimado');
  const decideIndex = eventModal.indexOf('<span>Decidir</span>');
  assert.ok(labelIndex >= 0 && labelIndex < gainIndex);
  assert.ok(gainIndex < successIndex);
  assert.ok(successIndex < decideIndex);
  assert.ok(eventModal.includes('text-center text-xs sm:text-sm font-medium'));
  assert.ok(eventModal.includes('h-4 w-px shrink-0 bg-white/30'));
});

test('patrimônio: quantidade mantida, sem valor somado ao lado', () => {
  const patrimonio = read('src/components/tabs/PatrimonioTab.tsx');
  assert.ok(patrimonio.includes('{finances.properties.length}'));
  assert.ok(patrimonio.includes('{finances.vehicles.length}'));
  assert.ok(patrimonio.includes('{garageStats.usedSlots}/{garageStats.totalSlots}'));
  assert.ok(!patrimonio.includes('{formatCurrency(propertiesTotal)}'));
  assert.ok(!patrimonio.includes('{formatCurrency(vehiclesTotal)}'));
});

test('preso: Social invisível e Trabalho no Presídio somente em Atividades', () => {
  const atividades = read('src/components/tabs/AtividadesTab.tsx');
  assert.ok(atividades.includes('{!police.imprisoned && ('));
  assert.ok(!atividades.includes('Inativo no presídio'));
  assert.ok(!atividades.includes("'presidio'"));
  assert.ok(!atividades.includes('label: \'Presídio\''));
  assert.ok(!atividades.includes('atividades-group-presidio-work'));
  assert.ok(atividades.includes('data-testid="atividades-prison-work"'));
  assert.ok(atividades.includes('Trabalho no Presídio'));
  assert.ok(atividades.includes('Oficina da Penitenciária'));
  assert.ok(atividades.includes('Refeitório do Presídio'));
  assert.ok(atividades.includes('<PrisonWorkshopModal'));
  assert.ok(atividades.includes('<PrisonCafeteriaModal'));

  const policia = read('src/components/tabs/PoliciaTab.tsx');
  assert.ok(policia.includes('data-testid="juridico-prison-panel"'));
  assert.ok(!policia.includes('juridico-prison-work'));
  assert.ok(!policia.includes('Trabalho no Presídio'));
  assert.ok(!policia.includes('PrisonWorkshopModal'));
  assert.ok(!policia.includes('estão disponíveis no menu'));
});

test('quarta rodada: extorsão, roubo de carros, caça-níquel 2D e Decidir em barra', () => {
  const extortion = read('src/components/minigames/ExtortionMinigameModal.tsx');
  assert.ok(!extortion.includes('Cada comércio tem um dono'));
  assert.ok(!extortion.includes('Comércio rico sustenta'));
  assert.ok(!extortion.includes('Dono medroso aceita'));
  assert.ok(extortion.includes('Escolha o comércio que vai pagar proteção'));
  // Sexta rodada: bloco do dono alinhado à esquerda, sem rótulos repetidos.
  assert.ok(!extortion.includes('Nome do dono:'));
  assert.ok(!extortion.includes('Idade do dono:'));
  assert.ok(extortion.includes('data-testid="extortion-owner-summary"'));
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

test('quinta rodada: fiança, advogados com setas, penitenciária, roleta, caça-níquel e diplomacia', () => {
  const policia = read('src/components/tabs/PoliciaTab.tsx');
  // Fiança: notificação com o valor acima e botões sem valor, lado a lado.
  assert.ok(policia.includes('O juiz concedeu liberdade mediante fiança de'));
  assert.ok(policia.includes('data-testid="bail-action-buttons"'));
  assert.ok(policia.includes('<span>Pagar Fiança</span>'));
  assert.ok(policia.includes('<span>Cumprir Pena</span>'));
  assert.ok(!policia.includes('Pagar Fiança ({formatCurrency'));
  // Acusações acumuladas e prazos lidos de forma defensiva.
  assert.ok(policia.includes('Acusações acumuladas:'));
  assert.ok(policia.includes('activeCaseExtras.charges'));
  assert.ok(policia.includes('escolha seu advogado e prepare a defesa'));
  assert.ok(policia.includes('Prazo para pagar a fiança:'));
  assert.ok(!policia.includes('pena é cumprida automaticamente'));
  // Advogados: um por vez, com setas circulares e indicador de posição.
  assert.ok(policia.includes('data-testid="lawyer-carousel"'));
  assert.ok(policia.includes('data-testid="lawyer-previous-btn"'));
  assert.ok(policia.includes('data-testid="lawyer-next-btn"'));
  assert.ok(policia.includes('data-testid="lawyer-carousel-position"'));
  assert.ok(!policia.includes('LAWYER_PROFILES.map((lawyer)'));
  assert.ok(policia.includes("'Saldo insuficiente'"));
  assert.ok(policia.includes('lawyer-rescind-btn'));
  // Penitenciária: cada informação em sua linha, com porcentagens.
  for (const label of [
    'Restam',
    'Pena cumprida',
    'Conduta',
    'Respeito',
    'Chance de condicional',
  ]) {
    assert.ok(policia.includes(`>${label}<`), label);
  }
  assert.ok(policia.includes('paroleElig.servedPct'));
  assert.ok(policia.includes('paroleElig.goodBehavior'));
  assert.ok(policia.includes('data-testid="parole-chance-value"'));

  const roulette = read('src/components/minigames/RouletteBetModal.tsx');
  assert.ok(roulette.includes('data-testid="roulette-clean-stage"'));
  assert.ok(roulette.includes('data-testid="roulette-status-below-stage"'));
  assert.ok(!roulette.includes('absolute top-2 left-2 right-2'));
  assert.ok(!roulette.includes('absolute bottom-2 left-2 right-2'));
  assert.ok(
    roulette.indexOf('roulette-clean-stage') < roulette.indexOf('roulette-status-below-stage')
  );
  assert.ok(
    roulette.indexOf('roulette-status-below-stage') < roulette.indexOf('Onde apostar')
  );

  const slot = read('src/components/minigames/SlotMachineBetModal.tsx');
  assert.ok(!slot.includes('Alavanca'));
  assert.ok(slot.includes('bg-black px-2 py-3'));
  assert.ok(slot.includes('max-w-[320px]'));
  assert.ok(!slot.includes('h-[302px]'));
  assert.ok(slot.includes('data-testid="slot-status-below-stage"'));
  assert.ok(!slot.includes('absolute top-2 left-2'));
  assert.ok(!slot.includes('absolute bottom-2 left-2 right-2'));

  const organizacao = read('src/components/tabs/OrganizacaoTab.tsx');
  assert.ok(organizacao.includes("label: 'Diplomacia'"));
  assert.ok(!organizacao.includes('RepercussionsPanel'));
  assert.ok(!organizacao.includes('declare_war'));
  const sandbox = read('src/game/sandbox.ts');
  assert.ok(sandbox.includes('export const DIPLOMACY_ENABLED = false'));
});
