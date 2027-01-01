import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DEFAULT_AVATAR } from './constants';
import { createNewLife, ensureBloodFamily, exportGameJson, importGameJson } from './engine';

const read = (relative: string) => fs.readFileSync(path.join(process.cwd(), relative), 'utf8');
const BLOOD = ['Pai', 'Mãe', 'Avô', 'Avó', 'Irmão'];

function seeded(seed: number) {
  let value = seed;
  return () => {
    value = (value * 1103515245 + 12345) % 2147483648;
    return value / 2147483648;
  };
}

test('décima rodada: jogador surge com família de sangue semelhante a ele', () => {
  for (let seed = 1; seed <= 40; seed += 1) {
    const life = createNewLife(
      {
        firstName: 'Sandro',
        lastName: 'Moretti',
        birthCity: 'New Nort',
        country: 'New Nort',
        avatar: DEFAULT_AVATAR,
        startingOrigin: 'associado',
        startingDistrict: 'corino',
        startingAge: 24,
      },
      seeded(seed * 7919)
    );
    const blood = life.relationships.filter((person) => BLOOD.includes(person.role));
    // Pelo menos um dos pais, irmãos e avós.
    assert.ok(blood.some((person) => person.role === 'Pai' || person.role === 'Mãe'), `seed ${seed}`);
    assert.ok(blood.some((person) => person.role === 'Irmão'), `seed ${seed}`);
    assert.ok(blood.some((person) => person.role === 'Avô'), `seed ${seed}`);
    assert.ok(blood.some((person) => person.role === 'Avó'), `seed ${seed}`);
    for (const person of blood) {
      assert.ok(person.name.endsWith(' Moretti'), person.name);
      assert.equal(person.alive, true);
    }
    const mother = blood.find((person) => person.role === 'Mãe');
    if (mother) assert.ok(mother.age > life.character.age + 18, 'mãe mais velha que o jogador');
    const grandmother = blood.find((person) => person.role === 'Avó');
    if (mother && grandmother) assert.ok(grandmother.age > mother.age + 15, 'avó mais velha que a mãe');
    // Semelhança: pelo menos um familiar compartilha o tom de pele do jogador.
    assert.ok(
      blood.some((person) => person.avatar.skinTone === life.character.avatar.skinTone),
      `seed ${seed}`
    );
  }
});

test('décima rodada: saúde 100, felicidade mínima 30 e inteligência mínima 10 ao surgir', () => {
  for (let seed = 1; seed <= 60; seed += 1) {
    const life = createNewLife(
      {
        firstName: 'Sandro',
        lastName: 'Moretti',
        birthCity: 'New Nort',
        country: 'New Nort',
        avatar: DEFAULT_AVATAR,
        startingOrigin: 'associado',
        startingDistrict: 'corino',
        startingAge: 24,
      },
      seeded(seed * 104729)
    );
    assert.equal(life.character.attributes.saude, 100);
    assert.ok(life.character.attributes.felicidade >= 30);
    assert.ok(life.character.attributes.felicidade <= 100);
    assert.ok(life.character.attributes.inteligencia >= 10);
    assert.ok(life.character.attributes.inteligencia <= 100);
  }
});

test('décima rodada: save antigo sem família ganha família de sangue sem duplicar', () => {
  const life = createNewLife(
    {
      firstName: 'Sandro',
      lastName: 'Moretti',
      birthCity: 'New Nort',
      country: 'New Nort',
      avatar: DEFAULT_AVATAR,
      startingOrigin: 'associado',
      startingDistrict: 'corino',
      startingAge: 24,
    },
    seeded(42)
  );
  const legacy = structuredClone(life);
  legacy.relationships = [];
  const imported = importGameJson(exportGameJson(legacy));
  assert.ok(imported);
  const blood = imported.relationships.filter((person) => BLOOD.includes(person.role));
  assert.ok(blood.length >= 4);
  assert.ok(blood.some((person) => person.role === 'Pai' || person.role === 'Mãe'));
  assert.ok(blood.every((person) => person.name.endsWith(' Moretti')));
  // Recarregar de novo não duplica nem troca a família.
  const again = importGameJson(exportGameJson(imported));
  assert.ok(again);
  assert.deepEqual(
    again.relationships.map((person) => person.name),
    imported.relationships.map((person) => person.name)
  );
  assert.equal(ensureBloodFamily(again), false);
});

test('décima rodada: cena de conversa sem título dentro do layout em qualquer interação', () => {
  const modal = read('src/components/ConversationModal.tsx');
  assert.ok(!/\btitle\b/.test(modal.replace(/subtitle/g, '')));
  assert.ok(modal.includes('aria-label={`Conversa com ${person.name}`}'));
  assert.ok(!read('src/components/tabs/AtividadesTab.tsx').includes("title={pendingConversation"));
  assert.ok(!read('src/components/NpcInteractionModal.tsx').includes('title="Conversar"'));
  assert.ok(!read('src/components/CourtroomCutsceneModal.tsx').includes('Tribunal de New Nort\n'));
});

test('décima rodada: frase da afronta é Nossa família não tolera afronta', () => {
  const engine = read('src/game/engine.ts');
  const interactions = read('src/game/interactions.ts');
  assert.ok(engine.includes('Nossa família não tolera afronta'));
  assert.ok(!engine.includes('Nossa gente não tolera'));
  assert.ok(!interactions.includes('Nossa gente não tolera'));
  assert.ok(interactions.includes('Nossa família não tolera intimidação'));
  assert.ok(interactions.includes('Nossa família não tolera agressão'));
});

test('décima rodada: acabamento esculpido de rosto, cabelo, corpo e roupa nos retratos', () => {
  const portrait = read('src/components/AvatarPortrait.tsx');
  assert.ok(portrait.includes('data-testid="avatar-sculpted-finish"'));
  assert.ok(portrait.includes('data-testid="avatar-body-finish"'));
  assert.ok(portrait.includes('torsoClip'));
  assert.ok(portrait.includes('vignette'));
});
