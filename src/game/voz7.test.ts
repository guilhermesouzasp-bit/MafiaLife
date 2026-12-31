import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { addOrAccumulateCase, advanceOneMonth, createTestLife, performPoliceAction } from './engine';
import { computeStateDeltas } from './uiDeltas';
import type { LegalCase } from './types';

const read = (relative: string) => fs.readFileSync(path.join(process.cwd(), relative), 'utf8');

function caseFixture(overrides: Partial<LegalCase>): LegalCase {
  return {
    id: 'caso_teste',
    charge: 'Fraude Documental',
    severity: 1,
    isOrganizedCrime: false,
    evidenceStrength: 40,
    bailAmount: 4000,
    interrogated: false,
    fortnightsPending: 0,
    charges: [
      {
        charge: 'Fraude Documental',
        severity: 1,
        isOrganizedCrime: false,
        bailAmount: 4000,
      },
    ],
    ...overrides,
  };
}

test('sétima rodada: reincidir com fiança concedida não paga prende, revoga e obriga julgamento do somatório sem fiança', () => {
  const state = createTestLife(() => 0.5);
  state.character.age = 30;
  state.police.imprisoned = false;
  state.police.prisonDaysLeft = 0;
  state.police.activeCase = caseFixture({
    bailGrantedByJudge: true,
    bailRoundsLeft: 2,
    sentencedDays: 360,
  });

  const accumulated = addOrAccumulateCase(
    state,
    caseFixture({
      id: 'caso_novo',
      charge: 'Roubo de Carros',
      severity: 2,
      bailAmount: 6000,
      caughtInTheAct: true,
      charges: [
        {
          charge: 'Roubo de Carros',
          severity: 2,
          isOrganizedCrime: false,
          bailAmount: 6000,
        },
      ],
    }),
  );

  assert.equal(state.police.imprisoned, true);
  assert.equal(accumulated.mandatoryTrial, true);
  assert.equal(accumulated.bailRevokedByRecidivism, true);
  assert.equal(accumulated.bailGrantedByJudge, false);
  assert.equal(accumulated.bailRoundsLeft, undefined);
  assert.equal(accumulated.nonBailable, true);
  assert.equal(accumulated.detainedAwaitingTrial, true);
  assert.equal(accumulated.charges?.length, 2);
  assert.equal(accumulated.bailAmount, 10000);

  // Pagar a fiança do primeiro crime não é mais possível.
  const payAttempt = performPoliceAction(state, { type: 'pay_bail' }, () => 0.5);
  assert.equal(payAttempt.success, false);
  assert.equal(payAttempt.nextState.police.activeCase?.mandatoryTrial, true);

  // O julgamento não começa sozinho no avanço de rodada.
  const advanced = advanceOneMonth(state, () => 0.5).nextState;
  assert.equal(advanced.police.activeCase?.mandatoryTrial, true);
  assert.equal(advanced.police.prisonDaysLeft, 0);

  // Ao iniciar, é condenado pelo somatório, sem fiança e sem absolvição.
  for (const roll of [0, 0.5, 0.99]) {
    const tried = performPoliceAction(state, { type: 'face_trial' }, () => roll);
    assert.equal(tried.nextState.police.activeCase, null);
    assert.equal(tried.nextState.police.imprisoned, true);
    assert.ok(
      tried.nextState.police.prisonDaysLeft > 0 || tried.nextState.police.isLifeSentence,
      `roll ${roll} deveria condenar`,
    );
  }
});

test('sétima rodada: prazo da fiança curto e bônus de defesa só com símbolo e número', () => {
  const policia = read('src/components/tabs/PoliciaTab.tsx');
  assert.ok(policia.includes('Prazo para pagar a fiança:'));
  assert.ok(policia.includes("'uma rodada'"));
  assert.ok(policia.includes("'duas rodadas'"));
  assert.ok(!policia.includes('pena é cumprida automaticamente'));
  assert.ok(policia.includes('Bônus de defesa: +{lawyer.defenseBonus}'));
  assert.ok(policia.includes('+{currentLawyer.defenseBonus}'));
  assert.ok(!policia.includes('pontos de bônus'));
});

test('sétima rodada: Diplomacia sem conflitos/confiança/risco, Outras Famílias fora da Hierarquia', () => {
  const organizacao = read('src/components/tabs/OrganizacaoTab.tsx');
  assert.ok(organizacao.includes("orgSubTab === 'repercussoes'"));
  assert.ok(!organizacao.includes("orgSubTab === 'hierarquia') && ("));
  assert.ok(organizacao.includes('Outras Famílias de New Nort'));
  assert.ok(!organizacao.includes('Relação:'));
  assert.ok(!organizacao.includes('Aliada'));
  assert.ok(!organizacao.includes('Hostil'));
  const ficha = read('src/components/CharacterSheetModal.tsx');
  assert.ok(!ficha.includes('Diplomacia</span>'));
  const consequences = read('src/game/consequences.ts');
  assert.ok(consequences.includes("if (input.kind === 'confianca_org') return null;"));
  assert.ok(consequences.includes("c.kind !== 'confianca_org'"));
  assert.ok(consequences.includes('suspeita_morte'));
});

test('sétima rodada: ganho verde, perda vermelha e reputação ganha dourada', () => {
  const before = createTestLife(() => 0.5);
  before.character.age = 30;
  const after = JSON.parse(JSON.stringify(before));
  after.finances.cash += 1000;
  after.character.attributes.reputacao += 3;
  after.character.attributes.saude -= 2;
  const deltas = computeStateDeltas(before, after).floatingItems;
  assert.equal(deltas.find((d) => d.label.includes('$'))?.tone, 'positive');
  assert.equal(deltas.find((d) => d.label.includes('Reputação'))?.tone, 'gold');
  assert.equal(deltas.find((d) => d.label.includes('Saúde'))?.tone, 'negative');

  const vida = read('src/components/tabs/VidaTab.tsx');
  assert.ok(vida.includes("value.kind === 'tribute' || value.text.startsWith('-')"));
  const app = read('src/App.tsx');
  assert.ok(app.includes('renderFeedbackText(feedback.text)'));
  assert.ok(app.includes("isLoss ? 'text-red-400'"));
  assert.ok(app.includes("isReputationGain ? 'text-[#D4AF37]'"));
});

test('sétima rodada: sirene só preso no crime, porta de cela no condenado e sino triplo no boxe', () => {
  const app = read('src/App.tsx');
  assert.ok(app.includes('arrestedCommittingCrime'));
  assert.ok(app.includes('playPoliceSiren()'));
  assert.ok(app.includes('playPrisonCellDoor()'));
  const sound = read('src/game/sound.ts');
  assert.ok(sound.includes('export function playPrisonCellDoor'));
  assert.ok(sound.includes('[0, 0.32, 0.64]'));
  const boxing = read('src/components/minigames/BoxingMinigameModal.tsx');
  assert.ok(boxing.includes('playBoxingBell()'));
});

test('sétima rodada: trabalho do presídio só em Atividades e linha do laranja removida', () => {
  const atividades = read('src/components/tabs/AtividadesTab.tsx');
  assert.ok(atividades.includes('data-testid="atividades-prison-work"'));
  const policia = read('src/components/tabs/PoliciaTab.tsx');
  assert.ok(!policia.includes('Trabalho no Presídio'));
  assert.ok(!policia.includes('exigem laranja'));
  assert.ok(!policia.includes('12%'));
});

test('sétima rodada: Par e Ímpar com cores diferentes e Como jogar antes de cada jogo', () => {
  const roulette = read('src/components/minigames/RouletteBetModal.tsx');
  const par = roulette.slice(roulette.indexOf("label: 'Par'"), roulette.indexOf("label: 'Ímpar'"));
  const impar = roulette.slice(roulette.indexOf("label: 'Ímpar'"), roulette.indexOf("label: 'Número Exato'"));
  assert.ok(par.includes('#14532D'));
  assert.ok(impar.includes('#7C2D12'));
  assert.ok(!roulette.includes('O zero verde faz cor e paridade perderem'));

  const atividades = read('src/components/tabs/AtividadesTab.tsx');
  assert.ok(atividades.includes('data-testid="casino-how-to-play"'));
  assert.ok(atividades.includes('>Como jogar<') || atividades.includes('Como jogar\n'));
  assert.ok(atividades.includes("setCasinoHowToPlay('dados')"));
  assert.ok(atividades.includes("setCasinoHowToPlay('roleta')"));
  assert.ok(atividades.includes("setCasinoHowToPlay('caca_niquel')"));
  assert.ok(atividades.includes('casino-how-to-play-paytable'));
  assert.ok(!atividades.includes('Tridimensional'));
  assert.ok(!atividades.includes('tridimensional'));
  const slot = read('src/components/minigames/SlotMachineBetModal.tsx');
  assert.ok(!slot.includes('Tabela de Prêmios da Trinca'));
  assert.ok(!slot.includes('Trinca paga · Par devolve a aposta'));
});

test('sétima rodada: títulos em uma linha com exceção da linha do tempo e Decidir em tom escuro', () => {
  const css = read('src/index.css');
  assert.ok(css.includes('white-space: nowrap !important'));
  assert.ok(css.includes('[data-testid="timeline-list"] *'));
  const eventModal = read('src/components/EventModal.tsx');
  assert.ok(eventModal.includes('data-testid="event-decide-bar"'));
  assert.ok(eventModal.includes('bg-[#0B0B10]'));
  assert.ok(!eventModal.includes('bg-[#D4AF37] hover:bg-[#E2BE48] px-4 py-2.5'));
});

test('sétima rodada: julgamento obrigatório força Jurídico e inativa o resto sem texto genérico', () => {
  const app = read('src/App.tsx');
  assert.ok(app.includes('mandatoryTrial'));
  assert.ok(app.includes("tab !== 'policia'"));
  assert.ok(!app.includes('Você é obrigado a iniciar o julgamento'));
  const policia = read('src/components/tabs/PoliciaTab.tsx');
  assert.ok(policia.includes('data-testid="mandatory-trial-no-bail"'));
  assert.ok(policia.includes('Sem direito à fiança'));
});

test('sétima rodada: conversa de romance e amizade com texto letra por letra igual ao juiz', () => {
  const conversation = read('src/components/ConversationModal.tsx');
  assert.ok(conversation.includes('Animação letra por letra na fala da pessoa, igual à fala do juiz'));
  assert.ok(conversation.includes('latestPersonLine.slice(0, typedCount)'));
  assert.ok(conversation.includes('animate-cursor-blink'));
  assert.ok(conversation.includes('completeTypingNow'));
  assert.ok(conversation.includes('disabled={isTyping}'));
  const courtroom = read('src/components/CourtroomCutsceneModal.tsx');
  assert.ok(courtroom.includes('}, 24);'));
  assert.ok(conversation.includes('}, 24);'));
});
