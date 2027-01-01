import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DEFAULT_AVATAR } from './constants';
import {
  addOrAccumulateCase,
  createNewLife,
  getParoleEligibility,
  performPoliceAction,
  prisonConductLabel,
} from './engine';
import { UPDATE_LOGS } from './updateLogs';

const read = (relative: string) => fs.readFileSync(path.join(process.cwd(), relative), 'utf8');
const atividades = read('src/components/tabs/AtividadesTab.tsx');
const eventModal = read('src/components/EventModal.tsx');
const extortionModal = read('src/components/minigames/ExtortionMinigameModal.tsx');
const policia = read('src/components/tabs/PoliciaTab.tsx');
const cafeteria = read('src/components/minigames/PrisonCafeteriaModal.tsx');
const workshop = read('src/components/minigames/PrisonWorkshopModal.tsx');
const manual = read('src/components/DevManualModal.tsx');
const testMode = read('src/components/TestModeModal.tsx');

function imprisonedEligible() {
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
  state.character.age = 30;
  state.finances.cash = 500000;
  state.pendingEvent = null;
  state.police.imprisoned = true;
  state.police.prisonCrimeSeverity = 1;
  state.police.prisonSentenceTotalDays = 300;
  state.police.prisonDaysLeft = 120;
  state.police.prisonGoodBehavior = 90;
  state.police.prisonParoleBonus = 0;
  state.police.lastParoleAttemptStep = -99;
  state.police.lawyerTier = 'adv_valentina_moretti';
  state.police.paroleRequiredPct = 30;
  return state;
}

test('atualização: conduta é Ruim, Boa ou Excelente', () => {
  assert.equal(prisonConductLabel(0), 'Ruim');
  assert.equal(prisonConductLabel(59), 'Ruim');
  assert.equal(prisonConductLabel(60), 'Boa');
  assert.equal(prisonConductLabel(84), 'Boa');
  assert.equal(prisonConductLabel(85), 'Excelente');
  assert.ok(policia.includes('data-testid="prison-conduct-label"'));
  assert.ok(policia.includes('prisonConductLabel(paroleElig.goodBehavior)'));
});

test('atualização: condicional revogada impede nova condicional e exige 100%', () => {
  const granted = performPoliceAction(imprisonedEligible(), { type: 'prison_parole' }, () => 0);
  const state = granted.nextState;
  addOrAccumulateCase(state, {
    id: 'case_voz17',
    charge: 'Extorsão',
    severity: 1,
    isOrganizedCrime: true,
    evidenceStrength: 80,
    bailAmount: 9000,
    interrogated: false,
    fortnightsPending: 0,
  });
  assert.equal(state.police.paroleRevokedNoParole, true);
  assert.equal(state.police.imprisoned, true);
  assert.equal(state.police.prisonDaysLeft, 120);
  state.police.activeCase = null;
  state.police.prisonGoodBehavior = 95;
  assert.equal(getParoleEligibility(state).eligible, false);
  const denied = performPoliceAction(state, { type: 'prison_parole' }, () => 0);
  assert.equal(denied.success, false);
  assert.ok(denied.message.includes('100% da pena'));
  assert.ok(state.timeline.some((entry) => entry.description.includes('sem nova liberdade condicional')));
});

test('atualização: título de evento longo diminui a fonte', () => {
  assert.ok(eventModal.includes('titleLength > 52'));
  assert.ok(eventModal.includes('clamp(0.68rem, 3vw, 0.9rem)'));
  assert.ok(eventModal.includes('data-testid="event-modal-title"'));
  assert.ok(eventModal.includes('whitespace-nowrap'));
});

test('atualização: sem informação abaixo do nome do advogado', () => {
  assert.ok(!policia.includes('{currentLawyer.specialty}'));
  assert.ok(!policia.includes('{lawyer.specialty}'));
  assert.ok(policia.includes('Grau de formação'));
});

test('atualização: Oficina e Refeitório usam personagem no padrão do boxe', () => {
  assert.ok(cafeteria.includes('BoxingStylePrisoner'));
  assert.ok(workshop.includes('BoxingStylePrisoner'));
  assert.ok(read('src/components/minigames/BoxingStylePrisoner.tsx').includes('data-boxing-style-character="true"'));
});

test('atualização: Cancelar e Aplicar dividem o mesmo botão clicado', () => {
  assert.ok(extortionModal.includes('data-testid="extortion-manage-decrease-split"'));
  assert.ok(extortionModal.includes('data-testid="extortion-manage-increase-split"'));
  assert.ok(extortionModal.includes("pendingManageOperation === 'decrease'"));
  assert.ok(extortionModal.includes("pendingManageOperation === 'increase'"));
  assert.ok(extortionModal.includes('Diminuir cobrança'));
  assert.ok(extortionModal.includes('Aumentar cobrança'));
  assert.ok(extortionModal.indexOf('Cancelar') < extortionModal.indexOf('Aplicar'));
});

test('atualização: Extorsão só Pagamento e aviso exato', () => {
  assert.ok(extortionModal.includes('label="Pagamento" value={formatCurrency(payer.monthlyAmount)}'));
  assert.ok(!extortionModal.includes('Pagamento / rodada'));
  assert.ok(extortionModal.includes('Você já operou nesta rodada. Gerencie as proteções ativas.'));
  assert.ok(!extortionModal.includes('comércio novo só na próxima rodada'));
});

test('atualização: valor dourado e reputação verde inativos nas cores nativas', () => {
  assert.ok(atividades.includes("extortionUsed ? 'text-[#D4AF37] opacity-45'"));
  assert.ok(atividades.includes("extortionUsed ? 'text-emerald-400 opacity-45'"));
});

test('atualização: Logs no teste e no manual, com registro desta atualização', () => {
  assert.ok(testMode.includes("id: 'logs', label: 'Logs'"));
  assert.ok(testMode.includes('<UpdateLogsPanel />'));
  assert.ok(manual.includes("id: 'logs' as ManualTab, label: 'Logs'"));
  assert.ok(manual.includes('<UpdateLogsPanel />'));
  // Histórico completo, das mais antigas para as mais recentes.
  assert.equal(UPDATE_LOGS[0].version, 'v0.1');
  const last = UPDATE_LOGS[UPDATE_LOGS.length - 1];
  assert.equal(last.version, 'v0.4');
  assert.ok(UPDATE_LOGS.some((entry) => entry.categories.some((category) => category.name === 'Sons, Música e Logs')));
  assert.ok(JSON.stringify(UPDATE_LOGS).includes('Você já operou nesta rodada'));
});

test('atualização: menu de teste atualizado com conduta e condicional', () => {
  assert.ok(testMode.includes('Conduta Ruim'));
  assert.ok(testMode.includes('Conduta Boa'));
  assert.ok(testMode.includes('Conduta Excelente'));
  assert.ok(testMode.includes('Ativar Liberdade Condicional'));
  assert.ok(testMode.includes('Revogar Condicional e Cumprir 100%'));
  assert.ok(testMode.includes('d.police.paroleRevokedNoParole = false'));
  assert.ok(!testMode.includes('nível de conhecimento e honorários'));
});
