import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  AVATAR_SKIN_TONE_OPTIONS,
  AVATAR_SKIN_TONES,
  DEFAULT_AVATAR,
  normalizeAvatarSkinTone,
} from './constants';
import { buildConversation } from './conversation';
import { createNewLife, importGameJson, performRelationshipAction } from './engine';

const read = (relative: string) => fs.readFileSync(path.join(process.cwd(), relative), 'utf8');
const npcModal = read('src/components/NpcInteractionModal.tsx');
const creator = read('src/components/CharacterCreator.tsx');
const extortionModal = read('src/components/minigames/ExtortionMinigameModal.tsx');
const app = read('src/App.tsx');
const css = read('src/index.css');

test('décima quarta rodada: elogiar abre a mesma cena animada de conversa', () => {
  assert.ok(npcModal.includes("setShowConversation('compliment')"));
  assert.ok(npcModal.includes("showConversation === 'compliment' ? 'compliment'"));
  assert.ok(npcModal.includes("onInteract(mode, { conversation: outcome })"));
  assert.ok(!npcModal.includes("onInteract('compliment');"));

  const script = buildConversation(
    { name: 'Marina Silva', gender: 'F', role: 'Namorada' },
    'compliment',
    () => 0
  );
  assert.equal(script.context, 'compliment');
  assert.equal(script.firstStep.choices.length, 3);
  assert.ok(script.firstStep.choices[0].label.includes('linda'));
  assert.ok(script.firstStep.choices[0].next);
  assert.ok(script.firstStep.choices[0].next!.choices[0].reply.length > 0);
});

test('décima quarta rodada: elogio em cena aplica relação e confiança escolhidas', () => {
  const state = createNewLife(
    {
      firstName: 'Teste',
      lastName: 'Moretti',
      birthCity: 'New Nort',
      country: 'Brasil',
      avatar: DEFAULT_AVATAR,
    },
    () => 0.5
  );
  state.character.age = 25;
  const friend = state.relationships.find((person) => person.alive && person.age >= 18)!;
  const relationBefore = friend.relation;
  const trustBefore = friend.trust;
  const result = performRelationshipAction(
    state,
    {
      type: 'compliment',
      personId: friend.id,
      conversation: { relationDelta: 6, trustDelta: 4, closingLine: 'Obrigada pelo elogio.' },
    },
    () => 0.5
  );
  const updated = result.nextState.relationships.find((person) => person.id === friend.id)!;
  assert.ok(updated.relation >= relationBefore + 6);
  assert.equal(updated.trust, Math.min(100, trustBefore + 4));
  assert.equal(result.feedback?.dialogue, 'Obrigada pelo elogio.');
  assert.ok(result.feedback?.outcomeText.includes('elogiou'));
});

test('décima quarta rodada: Pedir em Casamento em uma linha só', () => {
  assert.ok(npcModal.includes('<span className="whitespace-nowrap">Pedir em Casamento</span>'));
  assert.ok(npcModal.includes('text-[clamp(0.65rem,3vw,0.75rem)]'));
});

test('décima quarta rodada: resultado da extorsão sem pagador fixo e sem cuidado', () => {
  assert.ok(!extortionModal.includes('label="Pagador fixo"'));
  assert.ok(!extortionModal.includes('label="Cuidado"'));
  assert.ok(extortionModal.includes('label="Pagamento por rodada"'));
});

test('décima quarta rodada: tom de pele sem setas, círculos clicáveis refeitos', () => {
  assert.ok(creator.includes('function SkinTonePicker'));
  assert.ok(creator.includes('data-testid={`opcao-tom-pele-${tone.number}`}'));
  assert.ok(creator.includes('aria-pressed={selected}'));
  assert.ok(creator.includes('h-12 w-12 items-center justify-center rounded-full'));
  assert.ok(creator.includes('backgroundColor: tone.color'));
  assert.ok(!creator.includes('radial-gradient(circle at 32% 26%'));
  assert.ok(!creator.includes('label="Tom de Pele"\n                        testId="opcao-tom-pele"'));
});

test('décima quarta rodada: ficam os tons 1, 2, 6 e 7 e saem 3, 4, 5 e 8', () => {
  assert.deepEqual(
    AVATAR_SKIN_TONE_OPTIONS.map((tone) => tone.number),
    [1, 2, 6, 7]
  );
  assert.deepEqual(AVATAR_SKIN_TONES, ['#F5D0B5', '#E2B493', '#EAC0A2', '#D19E78']);
  for (const removed of ['#C68D67', '#9A6444', '#69402B', '#7D4E32']) {
    assert.ok(!AVATAR_SKIN_TONES.includes(removed));
    assert.ok(AVATAR_SKIN_TONES.includes(normalizeAvatarSkinTone(removed)));
  }
  assert.equal(normalizeAvatarSkinTone('#F5D0B5'), '#F5D0B5');
  assert.equal(normalizeAvatarSkinTone('#EAC0A2'), '#EAC0A2');
});

test('décima quarta rodada: save antigo com tom removido migra para tom mantido', () => {
  const state = createNewLife(
    {
      firstName: 'Teste',
      lastName: 'Moretti',
      birthCity: 'New Nort',
      country: 'Brasil',
      avatar: { ...DEFAULT_AVATAR, skinTone: '#69402B' },
    },
    () => 0.5
  );
  state.relationships[0].avatar.skinTone = '#C68D67';
  const migrated = importGameJson(JSON.stringify(state));
  assert.ok(migrated);
  assert.ok(AVATAR_SKIN_TONES.includes(migrated.character.avatar.skinTone));
  assert.ok(AVATAR_SKIN_TONES.includes(migrated.relationships[0].avatar.skinTone));
});

test('décima quarta rodada: botão final inicia e informa envio em andamento', () => {
  assert.ok(creator.includes("{isSubmitting ? 'Conectando e iniciando...' : 'Iniciar'}"));
  assert.ok(creator.includes('disabled={isSubmitting}'));
  assert.ok(creator.includes('setError(caught instanceof Error ? caught.message'));
  assert.ok(!creator.includes('Iniciar Trajetória (Rodada 1)'));
});

test('décima quarta rodada: Ouvir Música com disco de vinil girando na vitrola', () => {
  assert.ok(app.includes("variant: act.type === 'dev_music' ? 'vinyl' : 'clock'"));
  assert.ok(app.includes('data-testid="music-vinyl-turntable"'));
  assert.ok(app.includes('Disco de vinil girando na vitrola'));
  assert.ok(app.includes('animate-vinyl-spin'));
  assert.ok(css.includes('.animate-vinyl-spin'));
  assert.ok(css.includes('animation: activityClockSpin 1.8s linear infinite'));
});
