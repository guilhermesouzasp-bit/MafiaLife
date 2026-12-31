import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { DEFAULT_AVATAR } from './constants';
import { buildConversation } from './conversation';
import {
  EXTORTION_PRESSURE_STEPS,
  extortionOwnerNoun,
  extortionPersonalityDescription,
  extortionPersonalityLabel,
  extortionPressureStepForGender,
} from './extortion';
import { assignNpcProfession, getProfessionMoneyRange, resolveNpcInteraction } from './interactions';
import { RelationshipPerson } from './types';

/** RNG determinístico que devolve os valores na ordem, repetindo o último. */
function seqRng(values: number[]): () => number {
  let index = 0;
  return () => values[Math.min(index++, values.length - 1)];
}

function makePerson(partial: Partial<RelationshipPerson>): RelationshipPerson {
  return {
    id: 'pessoa_teste',
    name: 'Marco Vitale',
    role: 'Aliado',
    gender: 'M',
    age: 40,
    personality: 'Pragmático',
    profession: 'Comerciante Influente',
    relation: 50,
    trust: 50,
    alive: true,
    avatar: DEFAULT_AVATAR,
    ...partial,
  };
}

function interact(person: RelationshipPerson, action: string, rng: () => number) {
  return resolveNpcInteraction({
    person,
    action: action as never,
    playerAge: 30,
    playerReputation: 50,
    playerHealth: 90,
    playerIntelligence: 50,
    playerBirthCity: 'New Nort',
    rng,
  });
}

test('nenhum personagem fala "rodada" nas interações', () => {
  const mae = makePerson({ name: 'Maria Vitale', role: 'Mãe', gender: 'F' });
  const conversaMae = interact(mae, 'talk', seqRng([0.3]));
  assert.ok(conversaMae.dialogue.includes('ultimamente'), conversaMae.dialogue);
  assert.ok(!conversaMae.dialogue.includes('rodada'));

  const namorada = makePerson({ name: 'Ana', role: 'Namorada', gender: 'F', profession: 'Contadora' });
  const recusaNamorada = interact(namorada, 'ask_money', seqRng([0.99, 0]));
  assert.ok(recusaNamorada.dialogue.includes('neste mês'), recusaNamorada.dialogue);
  const ajudaNamorada = interact(namorada, 'ask_money', seqRng([0, 0.5, 0.99]));
  assert.ok(ajudaNamorada.dialogue.includes('para te ajudar agora'), ajudaNamorada.dialogue);

  const avo = makePerson({ name: 'Rosa', role: 'Avó', gender: 'F', profession: 'Dona de Casa' });
  const recusaAvo = interact(avo, 'ask_money', seqRng([0.99, 0]));
  assert.ok(recusaAvo.dialogue.includes('aposentadoria deste mês'), recusaAvo.dialogue);
  assert.ok(recusaAvo.dialogue.includes('No mês que vem'), recusaAvo.dialogue);

  const recusaMae = interact(mae, 'ask_money', seqRng([0.99, 0]));
  assert.ok(recusaMae.dialogue.includes('contas deste mês'), recusaMae.dialogue);

  const calculista = makePerson({ personality: 'Calculista' });
  const intimidado = interact(calculista, 'intimidate', seqRng([0, 0]));
  assert.ok(intimidado.dialogue.includes('Você ganhou essa.'), intimidado.dialogue);

  for (const result of [conversaMae, recusaNamorada, ajudaNamorada, recusaAvo, recusaMae, intimidado]) {
    assert.ok(!result.dialogue.includes('rodada'), result.dialogue);
  }

  const source = fs.readFileSync(path.join(process.cwd(), 'src/game/interactions.ts'), 'utf8');
  assert.ok(!source.includes('rodada'), 'interactions.ts não deve mencionar rodada');
  assert.ok(!source.includes('reais/dólares'));
  assert.ok(source.includes('cifrões ($)'));
});

test('adaptador de gênero concorda a autorreferência da mulher sem quebrar a fala do homem', () => {
  const aliada = makePerson({ name: 'Clara', gender: 'F', personality: 'Carismático' });
  const conversaAliada = interact(aliada, 'talk', seqRng([0.99]));
  assert.ok(conversaAliada.dialogue.includes('parecer desesperada'), conversaAliada.dialogue);

  const aliado = makePerson({ gender: 'M', personality: 'Carismático' });
  const conversaAliado = interact(aliado, 'talk', seqRng([0.99]));
  assert.ok(conversaAliado.dialogue.includes('parecer desesperado'), conversaAliado.dialogue);

  const generosa = makePerson({ name: 'Clara', gender: 'F', personality: 'Generoso' });
  const presente = interact(generosa, 'gift', seqRng([0]));
  assert.ok(presente.dialogue.includes('Muito obrigada'), presente.dialogue);

  // Falas de briga/suborno da mulher são desviadas para reações próprias,
  // então o restante do adaptador é travado na fonte.
  const source = fs.readFileSync(path.join(process.cwd(), 'src/game/interactions.ts'), 'utf8');
  for (const trecho of [
    "'encurralada'",
    "'tranquila'",
    "'desesperada'",
    "'desprevenida'",
    "'bondosa'",
    "'humilhada'",
    "'minha cara'",
    "'entre gente séria'",
    "'aprender a me vestir com classe'",
  ]) {
    assert.ok(source.includes(trecho), `adaptador deve conter ${trecho}`);
  }
});

test('conversa: orgulhosa/orgulhoso, mulher da Família sem "irmão" e amiga coerente', () => {
  const mae = { name: 'Maria', gender: 'F' as const, role: 'Mãe' as const };
  const scriptMae = buildConversation(mae, 'talk', seqRng([0, 0.99, 0]));
  assert.ok(scriptMae.firstStep.choices[0].next?.line.includes('orgulhosa'));
  const pai = { name: 'Marco', gender: 'M' as const, role: 'Pai' as const };
  const scriptPai = buildConversation(pai, 'talk', seqRng([0, 0.99, 0]));
  assert.ok(scriptPai.firstStep.choices[0].next?.line.includes('orgulhoso'));

  const mulherFamilia = { name: 'Clara', gender: 'F' as const, role: 'Membro da Organização' as const };
  const scriptMulher = buildConversation(mulherFamilia, 'talk', seqRng([0]));
  const fechamentoMulher = scriptMulher.firstStep.choices[0].next?.choices[0].reply || '';
  assert.ok(!fechamentoMulher.includes('irmão'), fechamentoMulher);
  const homemFamilia = { name: 'Marco', gender: 'M' as const, role: 'Membro da Organização' as const };
  const scriptHomem = buildConversation(homemFamilia, 'talk', seqRng([0]));
  assert.ok((scriptHomem.firstStep.choices[0].next?.choices[0].reply || '').includes('irmão'));

  const amiga = { name: 'Clara', gender: 'F' as const, role: 'Amigo(a)' as const };
  const scriptAmiga = buildConversation(
    amiga,
    'friendship',
    seqRng([0, 0, 0, 0, 0, 0, 0, 0, 0, 0.99, 0])
  );
  assert.ok(!scriptAmiga.firstStep.line.includes('meu amigo'), scriptAmiga.firstStep.line);
  assert.ok((scriptAmiga.firstStep.choices[0].next?.line || '').includes('nossa amizade'));
  assert.ok(
    (scriptAmiga.firstStep.choices[2].next?.line || '').startsWith('Amiga de verdade'),
    scriptAmiga.firstStep.choices[2].next?.line
  );
  const amigo = { name: 'Marco', gender: 'M' as const, role: 'Amigo(a)' as const };
  const scriptAmigo = buildConversation(amigo, 'friendship', seqRng([0]));
  assert.ok(scriptAmigo.firstStep.line.includes('meu amigo'));
});

test('cena casual: Obrigada/criada para mulher, Obrigado/criado para homem', () => {
  const mulher = { name: 'Clara', gender: 'F' as const, role: 'Amigo(a)' as const };
  // rng da cena: lugar, quem inicia (pessoa) e tema "uma bebida".
  const bebidaMulher = buildConversation(mulher, 'romance', seqRng([0, 0, 0.2, 0]));
  assert.equal(bebidaMulher.firstStep.choices[2].label, 'Obrigada, mas já estou de saída.');
  // tema "a cidade"
  const cidadeMulher = buildConversation(mulher, 'romance', seqRng([0, 0, 0.55, 0]));
  assert.ok(cidadeMulher.firstStep.choices[0].label.includes('fui criada aqui'));

  const homem = { name: 'Marco', gender: 'M' as const, role: 'Amigo(a)' as const };
  const bebidaHomem = buildConversation(homem, 'romance', seqRng([0, 0, 0.2, 0]));
  assert.equal(bebidaHomem.firstStep.choices[2].label, 'Obrigado, mas já estou de saída.');
  const cidadeHomem = buildConversation(homem, 'romance', seqRng([0, 0, 0.55, 0]));
  assert.ok(cidadeHomem.firstStep.choices[0].label.includes('fui criado aqui'));
});

test('extorsão: personalidade, descrição e pressão concordam com a dona', () => {
  assert.equal(extortionPersonalityLabel('medroso', 'F'), 'Medrosa');
  assert.equal(extortionPersonalityLabel('pragmatico', 'F'), 'Pragmática');
  assert.equal(extortionPersonalityLabel('teimoso', 'F'), 'Teimosa');
  assert.equal(extortionPersonalityLabel('orgulhoso', 'F'), 'Orgulhosa');
  assert.equal(extortionPersonalityLabel('medroso', 'M'), 'Medroso');
  assert.equal(extortionPersonalityLabel('orgulhoso', 'M'), 'Orgulhoso');
  assert.ok(
    extortionPersonalityDescription('protegido_por_outra_familia', 'F').includes('proteção dela')
  );
  assert.ok(
    extortionPersonalityDescription('protegido_por_outra_familia', 'M').includes('proteção dele')
  );
  assert.equal(extortionOwnerNoun('F'), 'a dona');
  assert.equal(extortionOwnerNoun('M'), 'o dono');

  const conversaDona = extortionPressureStepForGender(EXTORTION_PRESSURE_STEPS[0], 'F');
  assert.ok(conversaDona.description.includes('cumprimenta a dona'), conversaDona.description);
  const agressaoDona = extortionPressureStepForGender(EXTORTION_PRESSURE_STEPS[3], 'F');
  assert.equal(agressaoDona.label, 'Agressão à dona');
  assert.ok(agressaoDona.description.includes('contra a dona'), agressaoDona.description);
  const agressaoDono = extortionPressureStepForGender(EXTORTION_PRESSURE_STEPS[3], 'M');
  assert.equal(agressaoDono.label, 'Agressão ao dono');

  const modal = fs.readFileSync(
    path.join(process.cwd(), 'src/components/minigames/ExtortionMinigameModal.tsx'),
    'utf8'
  );
  assert.ok(!modal.includes("'O dono treme"), 'modal não deve fixar "O dono" nas recusas');
  assert.ok(!modal.includes("'O dono faz as contas"));
  assert.ok(!modal.includes("'O dono cruza os braços"));
  assert.ok(modal.includes('extortionOwnerNoun'));
  assert.ok(modal.includes('extortionPersonalityLabel'));
  assert.ok(modal.includes('extortionPersonalityDescription'));
  assert.ok(modal.includes('extortionPressureStepForGender'));
  assert.ok(!modal.includes('o dono paga'));
  assert.ok(!modal.includes('rancor no dono</p>'));
});

test('profissões de mulher rival, aliada e integrante usam formas femininas', () => {
  const sweep = (role: 'Rival' | 'Aliado' | 'Membro da Organização', gender: 'M' | 'F') => {
    const found = new Set<string>();
    for (let i = 0; i < 100; i += 1) {
      found.add(assignNpcProfession(role, 40, gender, undefined, undefined, () => i / 100));
    }
    return found;
  };

  const rivalMulher = sweep('Rival', 'F');
  for (const masculina of [
    'Cobrador da Máfia',
    'Operador de Contrabando',
    'Operador de Jogos',
    'Intermediário de Cargas',
  ]) {
    assert.ok(!rivalMulher.has(masculina), masculina);
  }
  for (const feminina of [
    'Cobradora da Máfia',
    'Operadora de Contrabando',
    'Operadora de Jogos',
    'Intermediária de Cargas',
    'Agiota de Bairro',
  ]) {
    assert.ok(rivalMulher.has(feminina), feminina);
  }
  assert.deepEqual(sweep('Membro da Organização', 'F'), rivalMulher);

  const aliada = sweep('Aliado', 'F');
  for (const feminina of [
    'Despachante Aduaneira',
    'Advogada Criminalista',
    'Corretora de Imóveis',
    'Contadora de Negócios',
  ]) {
    assert.ok(aliada.has(feminina), feminina);
  }
  for (const masculina of [
    'Despachante Aduaneiro',
    'Advogado Criminalista',
    'Corretor de Imóveis',
    'Contador de Negócios',
  ]) {
    assert.ok(!aliada.has(masculina), masculina);
  }

  // Homem continua igual e profissão já salva em save antigo segue válida.
  assert.ok(sweep('Rival', 'M').has('Cobrador da Máfia'));
  assert.ok(sweep('Aliado', 'M').has('Advogado Criminalista'));
  assert.deepEqual(getProfessionMoneyRange('Operadora de Jogos'), getProfessionMoneyRange('Operador de Jogos'));
  assert.deepEqual(
    getProfessionMoneyRange('Intermediária de Cargas'),
    getProfessionMoneyRange('Intermediário de Cargas')
  );
  assert.deepEqual(getProfessionMoneyRange('Cobradora da Máfia'), getProfessionMoneyRange('Cobrador da Máfia'));
});
