import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  AVATAR_HAIR_STYLES_FEMALE,
  generateNpcAvatar,
  normalizeHairStyleForGender,
} from './constants';
import { createNewLife, performActivity } from './engine';
import { DEFAULT_AVATAR } from './constants';
import {
  extortionOpeningLine,
  extortionOwnerOpeningReply,
  extortionPlayerChoiceLine,
} from './extortion';
import {
  LISTENING_MUSIC_DURATION_MS,
  LISTENING_MUSIC_STYLES,
  POLICE_SIREN_VOLUME,
  PRISON_CELL_DOOR_VOLUME,
} from './sound';
import { ExtortionProtection } from './types';

const read = (relative: string) => fs.readFileSync(path.join(process.cwd(), relative), 'utf8');
const extortionModal = read('src/components/minigames/ExtortionMinigameModal.tsx');
const relacionamentos = read('src/components/tabs/RelacionamentosTab.tsx');
const boxing = read('src/components/minigames/BoxingMinigameModal.tsx');
const app = read('src/App.tsx');
const css = read('src/index.css');
const sound = read('src/game/sound.ts');

test('décima segunda rodada: personagem feminina só com cabelo feminino, nunca careca', () => {
  for (const masculine of ['curto', 'classico', 'pompadour', 'executivo', 'slicked', 'topete', 'mullet', 'coque_masc', 'militar', 'raspado', 'calvo', 'careca'] as const) {
    const normalized = normalizeHairStyleForGender('F', masculine);
    assert.ok(AVATAR_HAIR_STYLES_FEMALE.includes(normalized), `${masculine} virou ${normalized}`);
  }
  for (let i = 0; i < 200; i += 1) {
    assert.ok(AVATAR_HAIR_STYLES_FEMALE.includes(generateNpcAvatar('F').hairStyle));
  }
  // Masculino continua podendo ficar calvo ou careca com a idade.
  assert.equal(normalizeHairStyleForGender('M', 'careca'), 'careca');
  const portrait = read('src/components/AvatarPortrait.tsx');
  assert.ok(portrait.includes('normalizeHairStyleForGender(effectiveGender, avatar.hairStyle)'));
});

function stateWithPayer(): { state: ReturnType<typeof createNewLife>; payer: ExtortionProtection } {
  const state = createNewLife(
    { firstName: 'Teste', lastName: 'Moretti', birthCity: 'New Nort', country: 'Brasil', avatar: DEFAULT_AVATAR },
    () => 0.5
  );
  state.character.age = 25;
  const payer: ExtortionProtection = {
    id: 'protecao_teste',
    businessType: 'Padaria',
    businessName: 'Padaria do Bairro',
    ownerName: 'Maria Silva',
    ownerGender: 'F',
    monthlyAmount: 2500,
    fear: 60,
    resentment: 10,
    wealth: 50,
    personality: 'pragmatico',
    broken: false,
    monthsPaid: 2,
  };
  state.extortionProtections = [payer];
  return { state, payer };
}

test('décima segunda rodada: pagador fixo pode aumentar, diminuir e encerrar a cobrança', () => {
  const { state } = stateWithPayer();
  const increased = performActivity(state, {
    type: 'manage_extortion',
    protectionId: 'protecao_teste',
    operation: 'increase',
  });
  assert.equal(increased.success, true);
  assert.equal(increased.nextState.extortionProtections?.[0].monthlyAmount, 3000);
  assert.ok((increased.nextState.extortionProtections?.[0].resentment ?? 0) > 10);

  const decreased = performActivity(increased.nextState, {
    type: 'manage_extortion',
    protectionId: 'protecao_teste',
    operation: 'decrease',
  });
  assert.equal(decreased.success, true);
  assert.equal(decreased.nextState.extortionProtections?.[0].monthlyAmount, 2500);

  const ended = performActivity(decreased.nextState, {
    type: 'manage_extortion',
    protectionId: 'protecao_teste',
    operation: 'end',
  });
  assert.equal(ended.success, true);
  assert.equal(ended.nextState.extortionProtections?.length, 0);
});

test('décima segunda rodada: extorsão em cena de conversa com tons e agressão', () => {
  assert.ok(extortionModal.includes('data-testid="extortion-conversation-scene"'));
  assert.ok(extortionModal.includes('data-testid="extortion-typing-line"'));
  assert.ok(extortionModal.includes('EXTORTION_PRESSURE_STEPS.map'));
  assert.ok(extortionOpeningLine('Padaria do Bairro', '$2.500').includes('pode estar em perigo'));
  assert.ok(!extortionOwnerOpeningReply('teimoso', 'M').toLowerCase().includes('polícia'));
  assert.ok(extortionPlayerChoiceLine(3, 'F', '$2.500').includes('a dona'));
  assert.ok(extortionPlayerChoiceLine(0, 'F', '$2.500').includes('minha senhora'));
});

test('décima segunda rodada: pagador verde com Gerenciar de canto a canto', () => {
  assert.ok(extortionModal.includes('data-testid="extortion-payers"'));
  assert.ok(extortionModal.includes('border-emerald-500/45 bg-emerald-500/[0.09]'));
  assert.ok(extortionModal.includes('extortion-manage-btn-'));
  assert.ok(extortionModal.includes('Gerenciar'));
  assert.ok(extortionModal.includes('Aumentar cobrança'));
  assert.ok(extortionModal.includes('Diminuir cobrança'));
  assert.ok(extortionModal.includes('Encerrar cobrança'));
});

test('décima segunda rodada: resultado sem ícone nem título, cor indica o desfecho', () => {
  assert.ok(!extortionModal.includes('Proteção firmada'));
  assert.ok(!extortionModal.includes('CheckCircle2'));
  assert.ok(!extortionModal.includes('XCircle'));
  assert.ok(extortionModal.includes('border-emerald-500/50 bg-emerald-500/[0.09]'));
  assert.ok(extortionModal.includes('border-red-500/50 bg-red-500/[0.09]'));
  assert.ok(extortionModal.includes('extortion-result-initial-payment'));
  assert.ok(extortionModal.includes('extortion-result-monthly-payment'));
  assert.ok(extortionModal.includes('text-emerald-400 font-mono-num'));
});

test('décima segunda rodada: sirene e cela mais baixas', () => {
  assert.ok(POLICE_SIREN_VOLUME < 0.9);
  assert.ok(PRISON_CELL_DOOR_VOLUME < 0.95);
  assert.ok(sound.includes('playRealSound(POLICE_SIREN_REAL_DATA_URI, POLICE_SIREN_VOLUME)'));
  assert.ok(sound.includes('playRealSound(PRISON_CELL_DOOR_REAL_DATA_URI, PRISON_CELL_DOOR_VOLUME)'));
});

test('décima segunda rodada: bolinha de vínculo ao lado do nome', () => {
  assert.ok(relacionamentos.includes('relationshipStatusBadge'));
  assert.ok(relacionamentos.includes('npc-status-badge-'));
  for (const label of ['Irmã', 'Amiga', 'Inimigo', 'Aliada', 'Falecido']) {
    assert.ok(relacionamentos.includes(label), label);
  }
});

test('décima segunda rodada: sino de boxe no início e no final da luta', () => {
  const bellCalls = boxing.match(/playBoxingBell\(\)/g) ?? [];
  assert.ok(bellCalls.length >= 2, `chamadas do sino: ${bellCalls.length}`);
  assert.ok(boxing.includes('Sino real no início da luta'));
});

test('décima segunda rodada: Ouvir Música instrumental do século XX durante o relógio', () => {
  assert.ok(LISTENING_MUSIC_DURATION_MS >= 8000);
  assert.deepEqual(
    LISTENING_MUSIC_STYLES.map((style) => style.id),
    ['jazz', 'blues', 'ragtime', 'tango']
  );
  assert.ok(app.includes('LISTENING_MUSIC_DURATION_MS'));
  assert.ok(app.includes('Ouvindo Música'));
  assert.ok(sound.includes('sem voz e sem gravação protegida'));
});

test('décima segunda rodada: botão de mais com oceano e efeitos modernos no visual', () => {
  assert.ok(app.includes('advance-month-ocean-waves'));
  assert.ok(css.includes('plusOceanWaveDrift'));
  assert.ok(css.includes('ambientAuroraDrift'));
  assert.ok(css.includes('prefers-reduced-motion'));
});
