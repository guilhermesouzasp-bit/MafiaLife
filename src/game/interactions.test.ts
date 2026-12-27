import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { DEFAULT_AVATAR, LAWYER_PROFILES } from './constants';
import { resolveNpcInteraction } from './interactions';
import { MafiaRank, RelationshipPerson } from './types';

function makePerson(partial: Partial<RelationshipPerson>): RelationshipPerson {
  return {
    id: 'pessoa_teste',
    name: 'Marco Vitale',
    role: 'Membro da Organização',
    gender: 'M',
    age: 45,
    personality: 'Pragmático',
    profession: 'Integrante da Família',
    relation: 50,
    trust: 50,
    alive: true,
    avatar: DEFAULT_AVATAR,
    orgId: 'belladonna',
    ...partial,
  };
}

function interact(
  person: RelationshipPerson,
  action: 'intimidate' | 'fight',
  playerMafiaRank?: MafiaRank
) {
  return resolveNpcInteraction({
    person,
    action,
    playerAge: 30,
    playerReputation: 50,
    playerHealth: 90,
    playerIntelligence: 50,
    playerBirthCity: 'New Nort',
    playerOrgId: 'belladonna',
    playerMafiaRank,
    assaultMethod: 'socar',
    bodyPart: 'rosto',
    rng: () => 0.5,
  });
}

test('agredir membro da cúpula da própria Família é sentença de morte', () => {
  const capo = makePerson({ mafiaRank: 'Caporegime' });
  const result = interact(capo, 'fight', 'Soldado');
  assert.equal(result.retaliationDeathChance, 1);
  assert.equal(result.tone, 'danger');
  assert.ok(!result.dialogue.includes('cuidar dos ferimentos'));
  assert.ok(result.outcomeText.includes('cúpula'));
});

test('intimidar o Don também é sentença de morte', () => {
  const don = makePerson({ mafiaRank: 'Chefe' });
  const result = interact(don, 'intimidate', 'Caporegime');
  assert.equal(result.retaliationDeathChance, 1);
  assert.ok(result.dialogue.includes('sentença de morte') || result.outcomeText.includes('execução'));
});

test('agredir soldado mafioso gera retaliação severa proporcional ao cargo', () => {
  const soldado = makePerson({ mafiaRank: 'Soldado' });
  const result = interact(soldado, 'fight', 'Associado');
  assert.ok(result.retaliationDeathChance >= 0.55);
  assert.ok(result.healthDelta <= -45);
  assert.equal(result.turnedRival, true);
  assert.ok(!result.dialogue.includes('cuidar dos ferimentos'));
});

test('Don disciplinando subordinado não recebe sentença automática', () => {
  const soldado = makePerson({ mafiaRank: 'Soldado' });
  const result = interact(soldado, 'fight', 'Chefe');
  assert.ok(result.retaliationDeathChance < 0.2);
  assert.ok(!result.dialogue.includes('cuidar dos ferimentos'));
});

test('advogados mostram somente grau de faculdade', () => {
  const degrees = new Set(['Graduado', 'Pós-graduado', 'Mestre', 'Doutor']);
  for (const lawyer of LAWYER_PROFILES) {
    assert.ok(degrees.has(lawyer.knowledgeLabel), `${lawyer.name}: ${lawyer.knowledgeLabel}`);
  }
});

test('textos da noite: Diplomacia, porcentagem 30, Advogados e saldo insuficiente', () => {
  const read = (relative: string) =>
    fs.readFileSync(path.join(process.cwd(), relative), 'utf8');
  const organizacao = read('src/components/tabs/OrganizacaoTab.tsx');
  assert.ok(organizacao.includes("label: 'Diplomacia'"));
  assert.ok(organizacao.includes('Porcentagem 30'));
  assert.ok(!organizacao.includes('Tributo de trinta por cento'));
  assert.ok(organizacao.includes('Ganho por Rodada'));
  assert.ok(!organizacao.includes('rodadas na família</span>'));

  const policia = read('src/components/tabs/PoliciaTab.tsx');
  assert.ok(!policia.includes('Advogados e Honorários'));
  assert.ok(policia.includes("'Saldo insuficiente'"));
  assert.ok(!policia.includes('de cem'));
  assert.ok(!policia.includes('knowledgeLevel} de'));
});
