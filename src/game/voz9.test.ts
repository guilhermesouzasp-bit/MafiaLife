import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { buildConversation } from './conversation';
import { summarizeSafeCrack } from './minigames';
import { createTestLife, importGameJson } from './engine';

const read = (relative: string) => fs.readFileSync(path.join(process.cwd(), relative), 'utf8');

test('nona rodada: sistema de repercussões removido por inteiro, outras famílias ficam em Diplomacia', () => {
  // Arquivos mortos esvaziados: trava a ausência de import/uso, sem exigir os arquivos.
  const walk = (dir: string): string[] =>
    fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
      const full = path.join(dir, entry.name);
      return entry.isDirectory() ? walk(full) : [full];
    });
  const sources = walk(path.join(process.cwd(), 'src')).filter(
    (file) =>
      /\.(ts|tsx)$/.test(file) &&
      !file.endsWith('.test.ts') &&
      !file.endsWith(path.join('game', 'consequences.ts')) &&
      !file.endsWith('RepercussionsPanel.tsx')
  );
  for (const file of sources) {
    const content = fs.readFileSync(file, 'utf8');
    assert.ok(!/from\s+['"][^'"]*consequences['"]/.test(content), file);
    assert.ok(!/from\s+['"][^'"]*RepercussionsPanel['"]/.test(content), file);
    assert.ok(!content.includes('PendingConsequence'), file);
    assert.ok(!content.includes('onConsequenceAction'), file);
  }
  const engine = read('src/game/engine.ts');
  assert.ok(!engine.includes('tickConsequences'));
  assert.ok(!engine.includes('seedMonthlyConsequences'));
  assert.ok(!engine.includes('deriveConsequencesFromEvent'));
  assert.ok(!engine.includes('scheduleFamilyMurderSuspicion'));
  const types = read('src/game/types.ts');
  assert.ok(!types.includes('PendingConsequence'));
  assert.ok(!types.includes('ConsequenceKind'));
  const organizacao = read('src/components/tabs/OrganizacaoTab.tsx');
  assert.ok(organizacao.includes("label: 'Diplomacia'"));
  assert.ok(organizacao.includes('Outras Famílias de New Nort'));
  assert.ok(!organizacao.includes('RepercussionsPanel'));
  const app = read('src/App.tsx');
  assert.ok(!app.includes('performConsequenceAction'));
});

test('nona rodada: save antigo com repercussões carrega limpo, sem o campo', () => {
  const state = createTestLife(() => 0.5) as unknown as Record<string, unknown>;
  state.consequences = [
    { id: 'x', kind: 'suspeita_morte', title: 'Suspeito', monthsLeft: 2 },
  ];
  state.consequencesResolved = 3;
  const migrated = importGameJson(JSON.stringify(state)) as unknown as Record<string, unknown>;
  assert.equal(migrated.consequences, undefined);
  assert.equal(migrated.consequencesResolved, undefined);
});

test('nona rodada: descrições do cassino na cor do botão de cada jogo', () => {
  const atividades = read('src/components/tabs/AtividadesTab.tsx');
  assert.ok(atividades.includes('text-[#D4AF37] whitespace-nowrap" data-testid="casino-dice-prize-label"'));
  assert.ok(atividades.includes('text-[#EF4444] whitespace-nowrap" data-testid="casino-roulette-prize-label"'));
  assert.ok(atividades.includes('text-[#14B8A6] whitespace-nowrap" data-testid="casino-slot-prize-label"'));
});

test('nona rodada: cronômetro do boxe curto, em segundos com s', () => {
  const boxing = read('src/components/minigames/BoxingMinigameModal.tsx');
  assert.ok(boxing.includes('{timeLeft}s'));
  assert.ok(!boxing.includes('{timeLeft} segundos'));
});

test('nona rodada: amizade e romance são conversa casual ambientada, dois tipos de cena', () => {
  const person = { name: 'Marina Costa', gender: 'F' as const, role: 'Aliado' as const };
  const initiators = new Set<string>();
  const themes = new Set<string>();
  for (let i = 0; i < 200; i += 1) {
    const script = buildConversation(person, i % 2 === 0 ? 'romance' : 'friendship');
    assert.ok(script.sceneIntro && script.sceneIntro.includes('conheceu Marina'));
    assert.ok(script.initiator === 'person' || script.initiator === 'player');
    if (script.initiator === 'player') assert.ok(script.playerOpeningLine);
    initiators.add(script.initiator!);
    themes.add(script.theme!);
    const allText = [script.sceneIntro, script.firstStep.line, script.playerOpeningLine ?? ''].join(' ');
    assert.ok(!/rodada|painel|menu/i.test(allText));
  }
  assert.equal(initiators.size, 2);
  assert.ok(themes.size >= 4);
  const modal = read('src/components/ConversationModal.tsx');
  assert.ok(modal.includes('conversation-scene-intro'));
});

test('nona rodada: falha do cofre sem a frase do tempo esgotado', () => {
  const summary = summarizeSafeCrack(1, 0, 3, true);
  assert.ok(!summary.summaryText.includes('segundos'));
  assert.ok(summary.summaryText.includes('flagrante'));
});

test('nona rodada: sirene real toca pelo AudioContext decodificado, sem elemento de áudio', () => {
  const sound = read('src/game/sound.ts');
  assert.ok(sound.includes('decodeAudioData'));
  assert.ok(sound.includes('playRealSound(POLICE_SIREN_REAL_DATA_URI, POLICE_SIREN_VOLUME)'));
  assert.ok(!sound.includes('new Audio(src)'));
  const app = read('src/App.tsx');
  assert.ok(app.includes('!prevImp.detained'));
});

test('nona rodada: martelo real só ao decretar a pena e sino de boxe real', () => {
  const sound = read('src/game/sound.ts');
  assert.ok(sound.includes('JUDGE_GAVEL_REAL_DATA_URI'));
  assert.ok(sound.includes('BOXING_BELL_REAL_DATA_URI'));
  const court = read('src/components/CourtroomCutsceneModal.tsx');
  assert.ok(court.includes('if (isVerdictLine)'));
  assert.ok(!court.includes('playGavelStrike();\n    onFinish();'));
  const realSounds = read('src/game/realSounds.ts');
  assert.ok(realSounds.includes('JUDGE_GAVEL_REAL_DATA_URI'));
  assert.ok(realSounds.includes('BOXING_BELL_REAL_DATA_URI'));
});

test('nona rodada: livro com letra de mão e numeração com respiro', () => {
  const livro = read('src/components/minigames/BookReadingModal.tsx');
  assert.ok(livro.includes('book-handwriting-line'));
  assert.ok(livro.includes('handwritingPath'));
  assert.ok(!livro.includes('CAVE_GLYPHS'));
  assert.ok(livro.includes('book-page-footer-left'));
  assert.ok(livro.includes('book-page-footer-right'));
  assert.ok(livro.includes('h-[228px]'));
});

test('atualização: informações da Família uma em cada linha, cada uma no seu card', () => {
  const organizacao = read('src/components/tabs/OrganizacaoTab.tsx');
  assert.ok(organizacao.includes('grid grid-cols-1 gap-2'));
  assert.ok(organizacao.includes('data-testid="familia-info-grid"'));
  const items = organizacao.split('data-testid="familia-info-item"').length - 1;
  assert.equal(items, 6);
});
