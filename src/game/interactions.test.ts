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

test('agredir membro da cúpula da própria Família é quase sempre sentença de morte', () => {
  const capo = makePerson({ mafiaRank: 'Caporegime' });
  const result = interact(capo, 'fight', 'Soldado');
  assert.ok(result.retaliationDeathChance >= 0.95);
  assert.equal(result.tone, 'danger');
  assert.ok(!result.dialogue.includes('cuidar dos ferimentos'));
  assert.ok(result.outcomeText.includes('cúpula'));
});

test('intimidar o Don também é quase sempre sentença de morte', () => {
  const don = makePerson({ mafiaRank: 'Chefe' });
  const result = interact(don, 'intimidate', 'Caporegime');
  assert.ok(result.retaliationDeathChance >= 0.95);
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
  const degrees = new Set(['Graduado', 'Pós-graduado', 'Mestre', 'Doutor', 'Doutor - PhD']);
  for (const lawyer of LAWYER_PROFILES) {
    assert.ok(degrees.has(lawyer.knowledgeLabel), `${lawyer.name}: ${lawyer.knowledgeLabel}`);
  }
  // Somente o nível mais alto recebe o grau máximo.
  const byKnowledge = [...LAWYER_PROFILES].sort((a, b) => b.knowledgeLevel - a.knowledgeLevel);
  assert.equal(byKnowledge[0].name, 'Valentina Moretti');
  assert.equal(byKnowledge[0].knowledgeLabel, 'Doutor - PhD');
  assert.equal(byKnowledge[1].name, 'Augusto Ferraz');
  assert.equal(byKnowledge[1].knowledgeLabel, 'Doutor');
  assert.equal(
    LAWYER_PROFILES.filter((lawyer) => lawyer.knowledgeLabel === 'Doutor - PhD').length,
    1
  );
});

test('textos da noite: Diplomacia, porcentagem 30, Advogados e saldo insuficiente', () => {
  const read = (relative: string) =>
    fs.readFileSync(path.join(process.cwd(), relative), 'utf8');
  const organizacao = read('src/components/tabs/OrganizacaoTab.tsx');
  assert.ok(organizacao.includes("label: 'Diplomacia'"));
  assert.ok(organizacao.includes('30%'));
  assert.ok(!organizacao.includes('Porcentagem 30'));
  assert.ok(!organizacao.includes('Tributo de trinta por cento'));
  assert.ok(organizacao.includes('Ganho por Rodada'));
  assert.ok(!organizacao.includes('rodadas na família</span>'));

  const policia = read('src/components/tabs/PoliciaTab.tsx');
  assert.ok(!policia.includes('Advogados e Honorários'));
  assert.ok(policia.includes("'Saldo insuficiente'"));
  assert.ok(!policia.includes('de cem'));
  assert.ok(!policia.includes('knowledgeLevel} de'));
});

test('chance pequena contra a cúpula só com motivo muito específico', () => {
  const capo = makePerson({ mafiaRank: 'Caporegime', relation: 95, trust: 95 });
  const result = interact(capo, 'fight', 'Soldado');
  assert.ok(result.retaliationDeathChance < 0.95);
  assert.ok(result.retaliationDeathChance >= 0.75);
});

test('personagem nunca se chama de mafioso nas falas e consequências', () => {
  for (const rank of ['Associado', 'Soldado', 'Caporegime', 'Chefe'] as MafiaRank[]) {
    for (const action of ['intimidate', 'fight'] as const) {
      const result = interact(makePerson({ mafiaRank: rank }), action, 'Associado');
      assert.ok(!/mafioso/i.test(result.dialogue), `${rank}/${action}: ${result.dialogue}`);
      assert.ok(!/mafioso/i.test(result.outcomeText), `${rank}/${action}: ${result.outcomeText}`);
    }
  }
});

test('modal de interações sem aviso prévio e casamento só para a namorada', () => {
  const modal = fs.readFileSync(
    path.join(process.cwd(), 'src/components/NpcInteractionModal.tsx'),
    'utf8'
  );
  assert.ok(!modal.includes('Código da Família:'));
  assert.ok(!modal.includes('mafia-code-warning'));
  assert.ok(modal.includes("person.role === 'Namorada'"));
  assert.ok(modal.includes('Pedir em Casamento'));
  assert.ok(!modal.includes('w-full min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg border border-white/10'));
  // morte do jogador fecha o diálogo: tela de morte direto
  assert.ok(modal.includes('if (!character.alive) return null;'));
});

test('namorada nunca fala como homem da Família nem promete retaliação pesada', () => {
  const namorada = makePerson({
    name: 'Giulia Romano',
    role: 'Namorada',
    gender: 'F',
    age: 26,
    profession: 'Professora',
    orgId: undefined,
    // Mesmo se o save trouxer cargo antigo, a relação manda na reação.
    mafiaRank: 'Soldado',
  });
  for (const action of ['intimidate', 'fight'] as const) {
    const result = interact(namorada, action, 'Associado');
    assert.ok(!/homem da Família/i.test(result.dialogue), result.dialogue);
    assert.ok(!/retaliação/i.test(result.dialogue), result.dialogue);
    assert.ok(!/retaliação veio pesada/i.test(result.outcomeText), result.outcomeText);
    // Sem sentença da Família: no máximo o risco genérico de confronto.
    assert.ok(result.retaliationDeathChance < 0.05);
  }
});

test('mulher da Família se refere a si mesma no feminino', () => {
  const soldada = makePerson({
    name: 'Valentina Greco',
    gender: 'F',
    mafiaRank: 'Soldado',
  });
  for (const action of ['intimidate', 'fight'] as const) {
    const result = interact(soldada, action, 'Associado');
    assert.ok(!/um homem da Família/i.test(result.dialogue), result.dialogue);
    assert.ok(/uma mulher da Família/i.test(result.dialogue), result.dialogue);
    assert.ok(result.retaliationDeathChance > 0, 'código da Família continua valendo');
  }
});

test('civil mulher reage como civil, sem fala de homem da Família', () => {
  const civil = makePerson({
    name: 'Maria Clara Souza',
    role: 'Amigo(a)',
    gender: 'F',
    age: 31,
    profession: 'Enfermeira',
    orgId: undefined,
  });
  for (const action of ['intimidate', 'fight'] as const) {
    const result = interact(civil, action, 'Associado');
    assert.ok(!/homem da Família/i.test(result.dialogue), result.dialogue);
    assert.ok(!/retaliação/i.test(result.dialogue), result.dialogue);
    assert.ok(result.retaliationDeathChance < 0.05);
  }
});
