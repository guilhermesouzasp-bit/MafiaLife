import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { MALE_NAMES, RANK_REQUIREMENTS } from './constants';
import {
  addOrAccumulateCase,
  advanceParoleLawyerThreshold,
  createTestLife,
  getEffectiveLawyerTier,
  getFamilyLawyerTier,
  getParoleChanceBreakdown,
  getParoleEligibility,
} from './engine';
import { buildCourtroomLines } from '../components/CourtroomCutsceneModal';
import { UPDATE_LOGS } from './updateLogs';
const read = (r: string) => fs.readFileSync(path.join(process.cwd(), r), 'utf8');

test('voz22: crime na condicional volta preso, sem prazo em liberdade', () => {
  const state = createTestLife(() => 0.5);
  state.police.paroleActive = true;
  state.police.paroleDaysLeft = 900;
  state.police.paroleRoundsLeft = 30;
  state.police.paroleSentenceTotalDays = 1800;
  state.police.imprisoned = false;
  addOrAccumulateCase(state, {
    id: 'case_voz22',
    charge: 'Furto qualificado',
    severity: 1,
    isOrganizedCrime: false,
    evidenceStrength: 60,
    bailAmount: 9000,
    interrogated: false,
    fortnightsPending: 0,
  });

  test('voz22: advogado contratado preserva e continua reduzindo o mínimo após flagrante na condicional', () => {
    const state = createTestLife(() => 0.5);
    state.police.paroleActive = true;
    state.police.paroleDaysLeft = 900;
    state.police.paroleRoundsLeft = 30;
    state.police.paroleSentenceTotalDays = 1800;
    state.police.paroleRequiredPct = 45;
    state.police.imprisoned = false;
    state.police.lawyerTier = 'adv_helena_vasconcellos';
    addOrAccumulateCase(state, {
      id: 'case_voz22_lawyer',
      charge: 'Furto qualificado',
      severity: 1,
      isOrganizedCrime: false,
      evidenceStrength: 60,
      bailAmount: 9000,
      interrogated: false,
      fortnightsPending: 0,
      caughtInTheAct: true,
    });
    assert.equal(state.police.paroleRequiredPct, 45);
    assert.equal(state.police.paroleLawyerReductionPreserved, true);
    assert.equal(state.police.paroleLawyerReductionCancelled, false);
    assert.equal(state.police.paroleRevokedNoParole, false);
    assert.equal(advanceParoleLawyerThreshold(state), 42);
  });

  test('voz22: flagrante na condicional sem advogado cancela a redução do mínimo', () => {
    const state = createTestLife(() => 0.5);
    state.police.paroleActive = true;
    state.police.paroleDaysLeft = 900;
    state.police.paroleRoundsLeft = 30;
    state.police.paroleSentenceTotalDays = 1800;
    state.police.paroleRequiredPct = 45;
    state.police.imprisoned = false;
    state.police.lawyerTier = 'publico';
    addOrAccumulateCase(state, {
      id: 'case_voz22_no_lawyer',
      charge: 'Furto qualificado',
      severity: 1,
      isOrganizedCrime: false,
      evidenceStrength: 60,
      bailAmount: 9000,
      interrogated: false,
      fortnightsPending: 0,
      caughtInTheAct: true,
    });
    assert.equal(state.police.paroleRequiredPct, 70);
    assert.equal(state.police.paroleLawyerReductionCancelled, true);
    assert.equal(getParoleEligibility(state).requiredPct, 70);
    assert.equal(advanceParoleLawyerThreshold(state), 70);
  });

  test('voz22: julgamento registra a declaração formal do réu antes da decisão', () => {
    const lines = buildCourtroomLines({
      judgeName: 'Arthur Nóbrega',
      charge: 'Furto qualificado',
      lawyerName: 'Helena Vasconcellos',
      acquitted: false,
      sentencedLife: false,
      assetsConfiscated: false,
      verdictMessage: '',
      penaltyLabel: '1 ano',
      plea: 'guilty',
    });
    assert.match(lines[1], /declara-se CULPADO/);
  });
  assert.equal(state.police.imprisoned, true);
  assert.equal(state.police.paroleActive, false);
  assert.equal(state.police.activeCase?.detainedAwaitingTrial, true);
  assert.equal(state.police.activeCase?.trialRoundsLeft, undefined);
});

test('voz22: condicional 70 até 30 com PhD e chance com Advogado', () => {
  const state = createTestLife(() => 0.5);
  state.police.imprisoned = true;
  state.police.prisonSentenceTotalDays = 3600;
  state.police.prisonDaysLeft = 1800;
  state.police.lawyerTier = 'adv_valentina_moretti';
  state.police.prisonGoodBehavior = 90;
  assert.equal(getParoleEligibility(state).requiredPct, 70);
  for (let i = 0; i < 12; i += 1) advanceParoleLawyerThreshold(state);
  assert.equal(getParoleEligibility(state).requiredPct, 30);
  const breakdown = getParoleChanceBreakdown(state);
  assert.ok(breakdown.lawyerBonusPct > 0);
  assert.equal(breakdown.basePct + breakdown.lawyerBonusPct, breakdown.totalPct);
  const policia = read('src/components/tabs/PoliciaTab.tsx');
  assert.ok(policia.includes('+{lawyerParoleBonusPct}% Advogado'));
});

test('voz22: notoriedade 50 a 100 define advogado da Família', () => {
  const state = createTestLife(() => 0.5);
  state.police.imprisoned = true;
  state.membership!.notoriety = 49;
  assert.equal(getFamilyLawyerTier(state), null);
  state.membership!.notoriety = 50;
  assert.equal(getFamilyLawyerTier(state), 'adv_rafael_mendes');
  assert.equal(getEffectiveLawyerTier(state), 'adv_rafael_mendes');
  state.membership!.notoriety = 100;
  assert.equal(getFamilyLawyerTier(state), 'adv_valentina_moretti');
});

test('voz22: lealdade fora de requisitos, manual e tela Família', () => {
  assert.equal('minLoyalty' in RANK_REQUIREMENTS.Soldado, false);
  assert.ok(!read('src/components/tabs/OrganizacaoTab.tsx').includes("label: 'Lealdade'"));
  const manual = read('src/components/DevManualModal.tsx');
  for (const obsolete of ['Lealdade', 'agiota', 'repercussões', 'dossiê', 'desativadas por enquanto']) {
    assert.ok(!manual.includes(obsolete), obsolete);
  }
  assert.ok(manual.includes('70%'));
  assert.ok(manual.includes('Você está sendo monitorado pela polícia'));
});

test('voz22: tutorial, monitorado, execução e biblioteca', () => {
  const tutorial = read('src/components/TutorialOverlay.tsx');
  assert.ok(tutorial.includes("id: 'passar-rodada'"));
  assert.ok(tutorial.indexOf("id: 'passar-rodada'") > tutorial.indexOf("id: 'config'"));
  assert.ok(read('src/components/tabs/VidaTab.tsx').includes('Você está sendo monitorado pela polícia'));
  assert.ok(!read('src/components/KillMethodModal.tsx').includes('method.shortDesc'));
  const events = read('src/game/events.ts');
  assert.ok(events.includes('pickRandom(MALE_NAMES, rng)'));
  assert.ok(MALE_NAMES.length > 0);
  const books = read('src/components/minigames/BookReadingModal.tsx');
  assert.ok(books.includes('grid grid-cols-3'));
  assert.ok(books.includes('aspect-[3/4]'));
  const last = UPDATE_LOGS[UPDATE_LOGS.length - 1];
  assert.equal(last.version, 'v0.4');
  assert.ok(last.categories.length >= 3);
});
