import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const read = (relative: string) => fs.readFileSync(path.join(process.cwd(), relative), 'utf8');
const portrait = read('src/components/AvatarPortrait.tsx');
const creator = read('src/components/CharacterCreator.tsx');

test('décima primeira rodada: sem linhas fixas sobre o cabelo nem círculo sobre o cacheado', () => {
  // Os arcos fixos do acabamento antigo não voltam.
  assert.ok(!portrait.includes('M 44 34 Q 80 12, 116 34'));
  assert.ok(!portrait.includes('M 48 40 Q 80 20, 112 40'));
  // A máscara de pele que desenhava o círculo sobre o cacheado saiu.
  assert.ok(!portrait.includes('Clean Forehead Skin Mask'));
});

test('décima primeira rodada: bebê com cabelo curto ralinho e nariz de botão', () => {
  assert.ok(portrait.includes('data-testid="avatar-baby-hair"'));
  assert.ok(!portrait.includes('avatar-baby-hair-curl'));
  assert.ok(portrait.includes('data-testid="avatar-child-nose"'));
  // Nariz do bebê estreito: metade da largura bem menor que a do adulto.
  assert.ok(portrait.includes('const halfW = isBaby ? 6.2 : 7.4;'));
});

test('décima primeira rodada: raspado é degradê sem pontinhos', () => {
  assert.ok(portrait.includes('data-testid="avatar-fade-hair"'));
  assert.ok(portrait.includes('-fadeHair'));
  assert.ok(!portrait.includes('strokeDasharray="1.6 2.2"'));
});

test('décima primeira rodada: personalização com setas e nenhuma palavra abreviada', () => {
  assert.ok(creator.includes('function OptionStepper'));
  assert.ok(creator.includes('function ColorStepper'));
  assert.ok(creator.includes('Olhos e Sobrancelhas'));
  assert.ok(!creator.includes('Sobr.'));
  assert.ok(!creator.includes('& Orelhas'));
  assert.ok(!creator.includes('& Barba'));
  // Todas as opções continuam existindo; desde a décima quarta rodada,
  // o tom de pele é a exceção sem setas, com círculos clicáveis avulsos.
  assert.ok(creator.includes('function SkinTonePicker'));
  for (const label of [
    'Formato do Rosto',
    'Formato das Orelhas',
    'Cicatrizes e Marcas Faciais',
    'Formato dos Olhos',
    'Cor dos Olhos',
    'Sobrancelhas',
    'Formato do Nariz',
    'Formato da Boca',
    'Cabelo e Penteado',
    'Cor do Cabelo e da Barba',
    'Barba e Bigode',
  ]) {
    assert.ok(creator.includes(`label="${label}"`), label);
  }
});
