import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const read = (relative: string) => fs.readFileSync(path.join(process.cwd(), relative), 'utf8');

test('oitava rodada: Como jogar do cassino tem layout distribuído com seções e grade de prêmios', () => {
  const atividades = read('src/components/tabs/AtividadesTab.tsx');
  assert.ok(atividades.includes('data-testid="casino-how-to-play-body"'));
  assert.ok(atividades.includes('Como Funciona'));
  assert.ok(atividades.includes('casino-how-to-play-paytable'));
  assert.ok(atividades.includes('Tabela de Prêmios da Trinca'));
});

test('oitava rodada: valor da aposta fica dentro do jogo, sem seletor fora', () => {
  const atividades = read('src/components/tabs/AtividadesTab.tsx');
  assert.ok(!atividades.includes('Valor da Aposta'));
  assert.ok(!atividades.includes('betStake'));
  for (const modal of ['DiceBetModal.tsx', 'RouletteBetModal.tsx', 'SlotMachineBetModal.tsx']) {
    const source = read(`src/components/minigames/${modal}`);
    assert.ok(source.includes('stake'), modal);
  }
});

test('oitava rodada: cada botão Jogar do cassino tem uma cor própria', () => {
  const atividades = read('src/components/tabs/AtividadesTab.tsx');
  const colors = ['bg-[#D4AF37]', 'bg-[#991B1B]', 'bg-[#0F766E]'];
  for (const color of colors) assert.ok(atividades.includes(color), color);
});

test('oitava rodada: conversa social é cena igual à do juiz, sem bolhas de chat', () => {
  const conversa = read('src/components/ConversationModal.tsx');
  assert.ok(!conversa.includes('conversation-history'));
  assert.ok(!conversa.includes('mr-6'));
  assert.ok(!conversa.includes('ml-6'));
  assert.ok(conversa.includes('radial-gradient'));
  assert.ok(conversa.includes('conversation-typing-line'));
  assert.ok(conversa.includes('conversation-choices'));
  assert.ok(conversa.includes('size={190}'));
});

test('oitava rodada: título da história das famílias pode quebrar em mais de uma linha', () => {
  const css = read('src/index.css');
  const organizacao = read('src/components/tabs/OrganizacaoTab.tsx');
  assert.ok(css.includes('.org-history-headline'));
  assert.ok(organizacao.includes('org-history-headline'));
});

test('oitava rodada: sirene e porta de cela são gravações reais, sem síntese', () => {
  const sound = read('src/game/sound.ts');
  assert.ok(sound.includes('POLICE_SIREN_REAL_DATA_URI'));
  assert.ok(sound.includes('PRISON_CELL_DOOR_REAL_DATA_URI'));
  assert.ok(!sound.includes('playFallbackSiren'));
  const realSounds = read('src/game/realSounds.ts');
  assert.ok(realSounds.includes('data:audio/mpeg;base64,'));
  assert.ok(realSounds.length > 100000);
});

test('oitava rodada: livros simulam texto com glyphs tipo caverna, sem barra cinza', () => {
  const livro = read('src/components/minigames/BookReadingModal.tsx');
  assert.ok(livro.includes('CAVE_GLYPHS'));
  assert.ok(livro.includes('book-glyph-line'));
  assert.ok(!livro.includes('h-[4px] rounded-full bg-[#4A3B28]'));
});

test('oitava rodada: barra superior desceu da borda da tela', () => {
  const app = read('src/App.tsx');
  assert.ok(app.includes('data-testid="character-header"'));
  assert.ok(app.includes('safe-area-inset-top'));
  assert.ok(!app.includes('min-h-[54px] py-1'));
});
