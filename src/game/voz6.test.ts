import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { buildCourtroomLines } from '../components/CourtroomCutsceneModal';
import { BUSINESS_TEMPLATES, DEFAULT_AVATAR } from './constants';
import { buildConversation, conversationContextForPerson } from './conversation';
import {
  MINIGAME_FLAGRANTE_CHANCE,
  OPEN_CASE_TRIAL_ROUNDS,
  advanceOneMonth,
  createNewLife,
  createTestLife,
  getCharacterCargoLabel,
  performActivity,
  performRelationshipAction,
  rollMinigameCaughtInTheAct,
} from './engine';
import { CAR_THEFT_MAX_REWARD, CAR_THEFT_TARGETS, PETTY_CRIME_CONFIGS } from './minigames';
import { parseTimelineValues } from './timelineFormat';

const read = (relative: string) => fs.readFileSync(path.join(process.cwd(), relative), 'utf8');

function adultState() {
  const state = createTestLife(() => 0.5);
  state.character.age = 30;
  state.character.attributes.saude = 100;
  state.character.attributes.felicidade = 90;
  state.membership = null;
  state.businesses = [];
  state.finances.cash = 500000;
  state.finances.bankBalance = 500000;
  state.police.imprisoned = false;
  state.police.fugitive = false;
  state.police.suspicion = 0;
  state.pendingEvent = null;
  state.monthsUntilNextEvent = 99;
  return state;
}

test('sexta rodada: reputação e dinheiro dos mini-games na ordem pedida', () => {
  const order = ['fraude', 'roubo_carro', 'contrabando', 'furto', 'assalto'] as const;
  assert.deepEqual(order.map((id) => PETTY_CRIME_CONFIGS[id].personalRepGain), [1, 2, 3, 4, 5]);
  assert.deepEqual(order.map((id) => PETTY_CRIME_CONFIGS[id].orgRepGain), [1, 2, 3, 4, 5]);
  const rewards = order.map((id) => PETTY_CRIME_CONFIGS[id].reward);
  for (let i = 1; i < rewards.length; i++) {
    assert.ok(rewards[i] > rewards[i - 1], `dinheiro crescente: ${rewards.join(', ')}`);
  }
});

test('sexta rodada: Roubo de Carros com teto de $10.000 distribuído pela dificuldade', () => {
  assert.equal(CAR_THEFT_MAX_REWARD, 10000);
  const sorted = [...CAR_THEFT_TARGETS].sort((a, b) => a.timeLimitSec - b.timeLimitSec);
  assert.equal(sorted[0].baseReward, 10000, 'alvo mais difícil (menos tempo) paga o teto');
  for (const target of CAR_THEFT_TARGETS) {
    assert.ok(target.baseReward <= 10000, `${target.name} acima do teto`);
  }
  const byReward = [...CAR_THEFT_TARGETS].sort((a, b) => a.baseReward - b.baseReward);
  for (let i = 1; i < byReward.length; i++) {
    assert.ok(byReward[i].timeLimitSec < byReward[i - 1].timeLimitSec, 'mais dinheiro, menos tempo');
  }
});

test('sexta rodada: mini-game pego é 90% processo sem prisão e 10% flagrante', () => {
  assert.equal(MINIGAME_FLAGRANTE_CHANCE, 0.1);
  assert.equal(rollMinigameCaughtInTheAct(() => 0.09), true);
  assert.equal(rollMinigameCaughtInTheAct(() => 0.1), false);
  assert.equal(rollMinigameCaughtInTheAct(() => 0.99), false);

  const processo = performActivity(
    adultState(),
    { type: 'petty_crime', crimeType: 'fraude', caughtByPolice: true },
    () => 0.5
  );
  assert.equal(processo.success, false);
  assert.equal(processo.nextState.police.imprisoned, false, 'processo aberto não prende de imediato');
  assert.ok(processo.nextState.police.activeCase);
  assert.equal(processo.nextState.police.activeCase!.trialRoundsLeft, OPEN_CASE_TRIAL_ROUNDS);
  assert.equal(OPEN_CASE_TRIAL_ROUNDS, 4);

  const flagrante = performActivity(
    adultState(),
    { type: 'petty_crime', crimeType: 'fraude', caughtByPolice: true },
    () => 0.01
  );
  assert.equal(flagrante.nextState.police.imprisoned, true, 'flagrante detém');
  assert.equal(flagrante.nextState.police.activeCase!.detainedAwaitingTrial, true);
  assert.equal(flagrante.nextState.police.activeCase!.trialPrepRoundsLeft, 2);
  assert.equal(getCharacterCargoLabel(flagrante.nextState), 'Detido');
});

test('sexta rodada: processo aberto tem 4 rodadas e julgamento automático com cena do juiz na seguinte', () => {
  const processo = performActivity(
    adultState(),
    { type: 'petty_crime', crimeType: 'contrabando', caughtByPolice: true },
    () => 0.5
  );
  let state = processo.nextState;
  for (let round = 1; round <= 4; round++) {
    state.pendingEvent = null;
    state.monthsUntilNextEvent = 99;
    state.character.attributes.saude = 100;
    state = advanceOneMonth(state, () => 0.99).nextState;
    assert.ok(state.police.activeCase, `processo continua aberto na rodada ${round} do prazo`);
    assert.equal(state.pendingTrialCutscene ?? null, null);
  }
  assert.equal(state.police.activeCase!.trialRoundsLeft, 0);
  state.pendingEvent = null;
  state.monthsUntilNextEvent = 99;
  state.character.attributes.saude = 100;
  state = advanceOneMonth(state, () => 0.99).nextState;
  assert.ok(state.pendingTrialCutscene, 'julgamento automático gera a cena do juiz');
  assert.ok(state.pendingTrialCutscene!.charge.length > 0);
  assert.ok(state.pendingTrialCutscene!.verdictMessage.length > 0);
});

test('sexta rodada: falas do juiz sem painel, rodada ou menu', () => {
  const lines = buildCourtroomLines({
    charge: 'Fraude Documental',
    charges: ['Fraude Documental'],
    lawyerName: 'Rafael Mendes',
    acquitted: false,
    sentencedLife: false,
    assetsConfiscated: false,
    verdictMessage: '',
    penaltyLabel: '2 anos',
    bailGranted: true,
    bailAmount: 20000,
  } as never);
  const joined = lines.join(' ');
  assert.ok(!/painel|rodada|menu/i.test(joined), joined);
  assert.ok(joined.includes('fiança'));
});

test('sexta rodada: história inicial sem chegou sozinho e atributos aleatórios com reputação 0', () => {
  const state = createNewLife(
    {
      firstName: 'Marco',
      lastName: 'Valenti',
      birthCity: 'New Nort',
      country: 'New Nort',
      avatar: DEFAULT_AVATAR,
      startingOrigin: 'associado',
      startingDistrict: 'orkle',
    },
    () => 0.25
  );
  const story = state.timeline[0]?.description || '';
  assert.ok(!story.includes('completamente sozinho'), story);
  assert.ok(!/chegou/i.test(story), story);
  assert.ok(story.includes('dinheiro e pelo poder'), story);
  for (const value of [
    state.character.attributes.saude,
    state.character.attributes.felicidade,
    state.character.attributes.inteligencia,
  ]) {
    assert.ok(Number.isInteger(value) && value >= 0 && value <= 100);
  }
  assert.equal(state.character.attributes.reputacao, 0);
});

test('sexta rodada: linha do tempo separa valores sem parênteses, inclusive registros antigos', () => {
  const old = parseTimelineValues(
    'Operação concluída com sucesso. (+$7.000 líquidos) (30% Tributo: -$3.000) +4 Reputação.'
  );
  assert.deepEqual(old.values.map((v) => v.kind), ['money', 'tribute', 'reputation']);
  assert.ok(old.values.every((v) => !v.text.includes('(') && !v.text.includes(')')));
  assert.ok(old.values[1].text.includes('30% Tributo'));
  assert.equal(old.values[2].text, '+4 Reputação');
  assert.ok(!old.text.includes('$'));

  const current = parseTimelineValues(
    'Operação concluída com sucesso. +$7.000 · 30% Tributo: -$3.000 · +2 Reputação.'
  );
  assert.deepEqual(current.values.map((v) => v.kind), ['money', 'tribute', 'reputation']);
  assert.equal(current.values[2].text, '+2 Reputação');
});

test('sexta rodada: conversa com escolhas respeita quem a pessoa é', () => {
  const partner = {
    name: 'Elena Moretti',
    gender: 'F' as const,
    role: 'Namorada' as const,
  };
  assert.equal(conversationContextForPerson(partner), 'romance');
  const script = buildConversation(partner, 'romance', () => 0);
  assert.equal(script.firstStep.choices.length, 3);
  const warm = script.firstStep.choices.find((c) => c.id === 'warm')!;
  assert.ok(warm.next);
  assert.equal(warm.next!.choices.length, 3);
  const closeWarm = warm.next!.choices.find((c) => c.id === 'close_warm')!;
  assert.ok(warm.relationDelta + closeWarm.relationDelta > 0);
  const allLines = [
    script.firstStep.line,
    warm.next!.line,
    closeWarm.reply,
    ...script.firstStep.choices.map((c) => c.label),
  ].join(' ');
  assert.ok(!/painel|rodada|menu|mafioso|homem da Família/i.test(allLines), allLines);

  const mafiaWoman = buildConversation(
    { name: 'Valentina Moretti', gender: 'F', role: 'Membro da Organização', mafiaRank: 'Soldado' },
    'talk',
    () => 0
  );
  const mafiaWarm = mafiaWoman.firstStep.choices.find((c) => c.id === 'warm')!;
  assert.ok(mafiaWarm.next!.line.includes('mulher da Família'), mafiaWarm.next!.line);

  const boss = buildConversation(
    { name: 'Don Salvatore', gender: 'M', role: 'Membro da Organização', mafiaRank: 'Chefe' },
    'talk',
    () => 0
  );
  const distant = boss.firstStep.choices.find((c) => c.id === 'distant')!;
  assert.ok(distant.relationDelta < 0 && distant.trustDelta < 0, 'cúpula não tolera distância/afronta');
});

test('sexta rodada: conversa confirma pelo Conversar e romance/amizade criam vínculo com a pessoa da cena', () => {
  const state = adultState();
  state.relationships.push({
    id: 'rel_conversa',
    name: 'Elena Moretti',
    role: 'Namorada',
    gender: 'F',
    age: 28,
    personality: 'Leal',
    profession: 'Professora',
    relation: 60,
    trust: 60,
    alive: true,
    avatar: DEFAULT_AVATAR,
  });
  const talk = performRelationshipAction(state, {
    type: 'talk',
    personId: 'rel_conversa',
    conversation: { relationDelta: 6, trustDelta: 4, closingLine: 'Te amo. Não demora para voltar para casa, ouviu?' },
  });
  assert.equal(talk.success, true);
  const partner = talk.nextState.relationships.find((r) => r.id === 'rel_conversa')!;
  assert.ok(partner.relation > 60 && partner.trust > 60);
  assert.equal(talk.feedback?.dialogue, 'Te amo. Não demora para voltar para casa, ouviu?');

  const romance = performRelationshipAction(adultState(), {
    type: 'date_new',
    candidate: {
      name: 'Sofia Bellini',
      age: 27,
      personality: 'Generoso',
      profession: 'Arquiteta',
      avatar: DEFAULT_AVATAR,
    },
    conversation: { relationDelta: 6, trustDelta: 4, closingLine: 'Então está combinado: a gente se vê de novo.' },
  });
  assert.equal(romance.success, true);
  const girlfriend = romance.nextState.relationships.find((r) => r.name === 'Sofia Bellini')!;
  assert.equal(girlfriend.role, 'Namorada');
  assert.equal(girlfriend.relation, 78);
  assert.equal(girlfriend.trust, 69);

  const friendship = performRelationshipAction(adultState(), {
    type: 'make_friend',
    candidate: {
      name: 'Marco Romano',
      gender: 'M',
      age: 31,
      personality: 'Leal',
      profession: 'Mecânico',
      avatar: DEFAULT_AVATAR,
    },
    conversation: { relationDelta: 3, trustDelta: 2, closingLine: 'Fechado então: quando quiser tomar alguma coisa, me chama.' },
  });
  assert.equal(friendship.success, true);
  const friend = friendship.nextState.relationships.find((r) => r.name === 'Marco Romano')!;
  assert.equal(friend.role, 'Amigo(a)');
  assert.equal(friend.relation, 65);
  assert.equal(friend.trust, 57);
});

test('sexta rodada: advogados sem texto de honorários e setas embaixo; negócios sem imagem', () => {
  const policia = read('src/components/tabs/PoliciaTab.tsx');
  assert.ok(!policia.includes('honorários são cobrados'));
  assert.ok(policia.indexOf('data-testid="lawyer-carousel"') < policia.indexOf('data-testid="lawyer-previous-btn"'));
  assert.ok(policia.includes('data-testid="lawyer-next-btn"'));
  assert.ok(policia.includes('data-testid="open-case-trial-rounds"'));

  const negocios = read('src/components/tabs/NegociosTab.tsx');
  assert.ok(!negocios.includes('MediaThumb'));
  assert.ok(negocios.includes('tpl.description'));
  for (const template of BUSINESS_TEMPLATES) {
    assert.ok(template.description.length > 10, template.category);
    assert.ok(!('image' in template), template.category);
  }
});
