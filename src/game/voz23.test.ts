import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createTestLife, performActivity } from './engine';
import { getAllDecisionEventsCatalog } from './events';
import { BOOKS_CATALOG, CHILD_BOOKS_CATALOG } from './minigames';
import { STORY_ARCS } from './storyArcs';
import { createInitialPoliticalContacts, getPoliticalContacts } from './systems';
import { parseTimelineValues, stripGrossGainFromText } from './timelineFormat';
import { UPDATE_LOGS } from './updateLogs';

const read = (r: string) => fs.readFileSync(path.join(process.cwd(), r), 'utf8');

test('voz23: sem valor bruto na notificação e na linha do tempo, inclusive registro antigo', () => {
  const old = 'Ganho: +$7.000 líquidos (ganho bruto: +$10.000 brutos). 30% Tributo: -$3.000.';
  const cleaned = stripGrossGainFromText(old);
  assert.ok(!cleaned.includes('bruto'));
  assert.ok(cleaned.includes('+$7.000 líquidos'));
  const parsed = parseTimelineValues(old);
  assert.deepEqual(
    parsed.values.map((v) => v.text),
    ['+$7.000 líquidos', '30% Tributo: -$3.000']
  );
  const engine = read('src/game/engine.ts');
  assert.ok(!engine.includes('brutos'));
});

test('voz23: manual sem descrição, sem Vida Civil e com todos os eventos e arcos', () => {
  const manual = read('src/components/DevManualModal.tsx');
  assert.ok(!manual.includes('Versão atual de New Nort · regras'));
  assert.ok(manual.includes('arcos narrativos com todas as etapas'));
  const state = createTestLife(() => 0.5);
  const catalog = getAllDecisionEventsCatalog(state);
  const arcs = catalog.filter((e) => e.source === 'arc');
  assert.ok(arcs.length >= STORY_ARCS.length * 3);
  for (const arc of STORY_ARCS) {
    assert.ok(
      arcs.some((e) => e.stageLabel.includes(arc.title)),
      `arco ausente no manual: ${arc.title}`
    );
  }
  // Filtro do manual: nada de Vida Civil nem eventos sem organização
  const visible = catalog.filter(
    (e) => !/vida civil|adulto civil/i.test(e.stageLabel) && !e.event.requiresNoOrg
  );
  assert.ok(visible.every((e) => !/vida civil/i.test(e.stageLabel)));
  assert.ok(manual.includes('entry.event.requiresNoOrg'));
});

test('voz23: livros com título inteiro e menor livro com 50 páginas', () => {
  const all = [...BOOKS_CATALOG, ...CHILD_BOOKS_CATALOG];
  assert.equal(Math.min(...all.map((b) => b.pages)), 50);
  const modal = read('src/components/minigames/BookReadingModal.tsx');
  assert.ok(modal.includes('book.title.length > 24'));
  assert.ok(modal.includes('break-words'));
});

test('voz23: última frase de romance e amizade fora da notificação', () => {
  const app = read('src/App.tsx');
  assert.ok(app.includes('buildConversationNoticeText(\n                        undefined,'));
});

test('voz23: Círculos Sociais removidos', () => {
  for (const file of [
    'src/components/tabs/AtividadesTab.tsx',
    'src/game/engine.ts',
    'src/game/sound.ts',
    'src/components/DevManualModal.tsx',
  ]) {
    assert.ok(!read(file).includes('Círculos Sociais'), file);
    assert.ok(!read(file).includes('practice_prestige'), file);
  }
});

test('voz23: método gratuito de execução sempre disponível', () => {
  const modal = read('src/components/KillMethodModal.tsx');
  assert.ok(modal.includes('method.cost <= 0 || availableFunds >= method.cost'));
  assert.ok(modal.includes('selectedMethod.cost <= 0 || availableFunds >= selectedMethod.cost'));
});

test('voz23: ficha completa em uma linha e autoridade só com nome e cargo público', () => {
  const sheet = read('src/components/CharacterSheetModal.tsx');
  assert.ok((sheet.match(/whitespace-nowrap/g) || []).length >= 4);
  const contacts = createInitialPoliticalContacts();
  const eurico = contacts.find((c) => c.id === 'juiz');
  assert.equal(eurico?.name, 'Eurico Nogueira');
  assert.equal(eurico?.roleTitle, 'Desembargador');
  for (const c of contacts) {
    assert.ok(!/^(Desembargador|Deputado|Doutor|Delegado)\s/.test(c.name), c.name);
  }
  // Save antigo com título no nome é corrigido na leitura
  const state = createTestLife(() => 0.5);
  state.police.politicalContacts = contacts.map((c) =>
    c.id === 'juiz' ? { ...c, name: 'Desembargador Eurico Nogueira', roleTitle: 'Juiz da Vara Criminal' } : c
  );
  const loaded = getPoliticalContacts(state).find((c) => c.id === 'juiz');
  assert.equal(loaded?.name, 'Eurico Nogueira');
  assert.equal(loaded?.roleTitle, 'Desembargador');
});

test('voz23: palestra do preso e ler livro preso aumentam a conduta', () => {
  const state = createTestLife(() => 0.5);
  state.police.imprisoned = true;
  state.police.prisonDaysLeft = 900;
  state.police.prisonGoodBehavior = 40;
  const lecture = performActivity(state, { type: 'prison_lecture' }, () => 0.5);
  assert.equal(lecture.success, true);
  assert.ok(lecture.nextState.police.prisonGoodBehavior > 40);
  const again = performActivity(lecture.nextState, { type: 'prison_lecture' }, () => 0.5);
  assert.equal(again.success, false);

  const reader = createTestLife(() => 0.5);
  reader.police.imprisoned = true;
  reader.police.prisonDaysLeft = 900;
  reader.police.prisonGoodBehavior = 40;
  const readBook = performActivity(
    reader,
    { type: 'study_intel', bookId: BOOKS_CATALOG[0].id },
    () => 0.5
  );
  assert.equal(readBook.success, true);
  assert.ok(readBook.nextState.police.prisonGoodBehavior > 40);
  const atividades = read('src/components/tabs/AtividadesTab.tsx');
  assert.ok(atividades.includes('Ir à Palestra'));
  assert.ok(atividades.includes('Lazer e Mente'));
});

test('voz23: logs registrados por categorias mantendo v0.4', () => {
  const last = UPDATE_LOGS[UPDATE_LOGS.length - 1];
  assert.equal(last.version, 'v0.4');
  assert.ok(last.categories.length >= 4);
  assert.ok(JSON.stringify(UPDATE_LOGS).includes('Ir à Palestra'));
});
