import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { buildCourtroomLines } from '../components/CourtroomCutsceneModal';
import { DEFAULT_AVATAR } from './constants';
import {
  calculateParoleChance,
  createNewLife,
  getLawyerParoleBonus,
  getRecidivismInfo,
  performPoliceAction,
} from './engine';
import {
  SAFE_LOOT_MAX_MULTIPLIER,
  SAFE_LOOT_MIN_MULTIPLIER,
  computeCrimePayout,
  rollSafeLootMultiplier,
  summarizeSafeCrack,
} from './minigames';

const read = (relative: string) => fs.readFileSync(path.join(process.cwd(), relative), 'utf8');
const atividades = read('src/components/tabs/AtividadesTab.tsx');
const serverCommands = read('server/gameCommands.ts');
const extortionModal = read('src/components/minigames/ExtortionMinigameModal.tsx');
const organizacao = read('src/components/tabs/OrganizacaoTab.tsx');
const policia = read('src/components/tabs/PoliciaTab.tsx');

function newState() {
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
  return state;
}

test('décima quinta rodada: conteúdo do cofre varia, nunca sempre o máximo', () => {
  assert.equal(rollSafeLootMultiplier(() => 0), SAFE_LOOT_MIN_MULTIPLIER);
  assert.equal(rollSafeLootMultiplier(() => 0.999999), SAFE_LOOT_MAX_MULTIPLIER);
  const poor = summarizeSafeCrack(3, 3, 3, false, () => 0);
  const rich = summarizeSafeCrack(3, 3, 3, false, () => 0.999999);
  const poorNet = computeCrimePayout(
    Math.round(16000 * poor.lootMultiplier),
    poor.payoutMultiplier,
    0.3
  ).netProfit;
  const richNet = computeCrimePayout(
    Math.round(16000 * rich.lootMultiplier),
    rich.payoutMultiplier,
    0.3
  ).netProfit;
  assert.ok(poorNet < richNet);
  assert.ok(!atividades.includes('baseRewardOverride: Math.round('));
  assert.ok(serverCommands.includes("return {\n      type: 'petty_crime',\n      crimeType: action.crimeType,"));
  assert.ok(atividades.includes('SAFE_LOOT_MIN_MULTIPLIER'));
});

test('décima quinta rodada: extorsão ativa para gerenciar, comércio novo só na próxima rodada', () => {
  assert.ok(atividades.includes("op.id !== 'furto' && isDoneThisMonth(`petty_crime:${op.id}`)"));
  assert.ok(atividades.includes("newExtortionBlocked={isDoneThisMonth('petty_crime:furto') || !canPerformPettyCrime(state, 'furto')}"));
  assert.ok(extortionModal.includes('disabled={newExtortionBlocked}'));
  assert.ok(extortionModal.includes('Você já operou nesta rodada. Gerencie as proteções ativas.'));
  // Gerenciar continua sem trava.
  assert.ok(!extortionModal.includes('disabled={newExtortionBlocked}\n                        onClick={() => { playUiClick(); setManageId'));
});

test('décima quinta rodada: pagamento sem cortar o valor', () => {
  assert.ok(extortionModal.includes('label="Pagamento" value={formatCurrency(managedProtection.monthlyAmount)}'));
  assert.ok(extortionModal.includes('label="Pagamento" value={formatCurrency(payer.monthlyAmount)}'));
  assert.ok(extortionModal.includes('whitespace-nowrap shrink-0'));
});

test('décima quinta rodada: nome da família maior e sem missões concluídas', () => {
  assert.ok(organizacao.includes('text-[clamp(1.35rem,6vw,2rem)]'));
  assert.ok(!organizacao.includes('missões concluídas'));
});

test('décima quinta rodada: reincidência detectada pelos antecedentes', () => {
  const info = getRecidivismInfo(
    ['Extorsão (14 rodadas)', 'Fraude Documental (Fiança paga: $4.000)', 'Ocorrência Juvenil: Extorsão (Rodada 3)'],
    ['Extorsão']
  );
  assert.equal(info.priorConvictions, 2);
  assert.equal(info.sameCrime, 'Extorsão');
  const clean = getRecidivismInfo([], ['Extorsão']);
  assert.equal(clean.priorConvictions, 0);
  assert.equal(clean.sameCrime, null);
});

test('décima quinta rodada: reincidente tem chance menor de fiança', () => {
  const makeCase = (record: string[]) => {
    const state = newState();
    state.police.criminalRecord = record;
    state.police.activeCase = {
      id: 'case_bail',
      charge: 'Extorsão',
      severity: 1,
      isOrganizedCrime: false,
      evidenceStrength: 95,
      bailAmount: 9000,
      interrogated: true,
      fortnightsPending: 0,
      charges: [
        { charge: 'Extorsão', severity: 1, isOrganizedCrime: false, bailAmount: 9000 },
      ],
    };
    return state;
  };
  // rng 0.5: sem antecedentes a fiança sai (chance 0,6); reincidente no mesmo
  // crime cai para 0,4 e a fiança não sai.
  const first = performPoliceAction(makeCase([]), { type: 'face_trial' }, () => 0.5);
  assert.equal(first.nextState.police.activeCase?.bailGrantedByJudge, true);
  const repeat = performPoliceAction(
    makeCase(['Extorsão (14 rodadas)']),
    { type: 'face_trial' },
    () => 0.5
  );
  assert.notEqual(repeat.nextState.police.activeCase?.bailGrantedByJudge, true);
  assert.equal(repeat.nextState.police.imprisoned, true);
});

test('décima quinta rodada: juiz fala formal do reincidente e da ligação com a máfia', () => {
  const lines = buildCourtroomLines({
    judgeName: 'Arthur Nóbrega',
    charge: 'Extorsão',
    charges: ['Extorsão'],
    lawyerName: 'Defensor Público',
    acquitted: false,
    sentencedLife: false,
    assetsConfiscated: true,
    verdictMessage: '',
    penaltyLabel: '14 rodadas',
    recidivistSameCrime: 'Extorsão',
    organizedCrime: true,
  });
  const addendum = lines.find((line) => line.includes('reincidente no mesmo crime'));
  assert.ok(addendum);
  assert.ok(addendum!.includes('ligação com a máfia'));
  assert.ok(addendum!.includes('condeno') === false);
  // Sem reincidência e sem máfia, nenhum adendo.
  const plain = buildCourtroomLines({
    judgeName: 'Arthur Nóbrega',
    charge: 'Fraude Documental',
    charges: ['Fraude Documental'],
    lawyerName: 'Defensor Público',
    acquitted: false,
    sentencedLife: false,
    assetsConfiscated: false,
    verdictMessage: '',
    penaltyLabel: '8 rodadas',
  });
  assert.ok(!plain.some((line) => line.includes('reincidente')));
});

test('décima quinta rodada: penitenciária com porcentagem da pena e conduta nomeada', () => {
  assert.ok(policia.includes('`${paroleElig.servedPct}%`'));
  assert.ok(policia.includes('prisonConductLabel(paroleElig.goodBehavior)'));
  assert.ok(!policia.includes('% necessários'));
  assert.ok(!policia.includes('% mínimos'));
});

test('décima quinta rodada: advogado contratado aumenta a condicional conforme o nível', () => {
  const state = newState();
  state.police.imprisoned = true;
  state.police.prisonDaysLeft = 100;
  state.police.prisonSentenceTotalDays = 360;
  state.police.prisonCrimeSeverity = 2;
  state.police.prisonGoodBehavior = 80;
  state.police.lawyerTier = 'publico';
  const withoutLawyer = calculateParoleChance(state);
  assert.equal(getLawyerParoleBonus(state), 0);

  state.police.lawyerTier = 'adv_rafael_mendes';
  const lowLawyer = calculateParoleChance(state);
  state.police.lawyerTier = 'adv_valentina_moretti';
  const topLawyer = calculateParoleChance(state);
  assert.ok(lowLawyer > withoutLawyer);
  assert.ok(topLawyer > lowLawyer);
  assert.ok(getLawyerParoleBonus(state) > 0);
  assert.ok(policia.includes('Advogado contratado'));
});
