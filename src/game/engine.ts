import { getNewNortDistrictById } from './newNortMapData';
import {
  RouletteBet,
  SlotSymbolId,
  resolveRouletteBet,
  resolveSlotMachineBet,
} from './casinoGames';
import { sanitizeTimelineImpact, stripAttributeLossesFromTimeline } from './timelineFormat';
import {
  advanceExtortionProtections,
  clampExtortionDemand,
  extortionTension,
  stripExtortionBusinessCategory,
} from './extortion';
import {
  FAMILY_CRIME_TRIBUTE_RATE,
  PETTY_CRIME_CONFIGS,
  PettyCrimeId,
  computeCrimePayout,
} from './minigames';
import {
  ABUSIVE_LOAN_INTEREST_RATE,
  ACCOUNTANT_BENEFITS,
  ACCOUNTANT_TIERS,
  AVATAR_SKIN_TONES,
  BIRTH_ERAS,
  BUSINESS_TEMPLATES,
  CLOTHING_CATALOG,
  CLOTHING_STORES,
  clothingReputationBonusForOutfit,
  DEFAULT_AVATAR,
  DOCTOR_PROFILES,
  FEMALE_NAMES,
  FOOD_PLANS,
  GAME_START_YEAR,
  GYM_PLANS,
  HEALTH_PLANS,
  ILLNESS_CATALOG,
  INITIAL_ORGANIZATIONS,
  INITIAL_TERRITORIES,
  INVESTMENT_CATALOG,
  InvestmentCatalogItem,
  JOBS_CATALOG,
  KILL_METHODS,
  LAST_NAMES,
  LAWYER_OPTIONS,
  getLawyerProfile,
  migrateLawyerTier,
  MAFIA_MISSIONS_BY_RANK,
  MAFIA_RANKS,
  MAFIA_TRIBUTE_RATE,
  MALE_NAMES,
  MAX_GAME_YEAR,
  ACTIVE_SAVE_ID_KEY,
  MONTH_NAMES_FULL,
  NOMINEE_FEE_RATE,
  PERSONALITIES,
  PROPERTY_CATALOG,
  RANK_REQUIREMENTS,
  SAVE_STORAGE_KEY,
  SAVES_LIST_STORAGE_KEY,
  TERRITORY_MIN_RANK,
  UNIVERSITY_COURSES,
  VEHICLE_CATALOG,
  generateNpcAvatar,
  normalizeAvatarSkinTone,
  normalizeHairStyleForGender,
  getDoctorProfileById,
  getFoodPlan,
  getGiftById,
  getGymPlan,
  getHealthPlan,
  getMedicalSpecialist,
  getOrgRankLabel,
  getPsychologistProfileById,
} from './constants';
import { getEventTemplateKey, pickNextYearlyEvent } from './events';
import {
  assignNpcProfession,
  evolveProfessionByAge,
  resolveNpcInteraction,
} from './interactions';
import { formatOrgPreposition, formatRelativeName, getSchoolStageForAge } from './grammar';
import {
  BoxingMatchOutcome,
  MAX_STRENGTH_SCORE,
  MIN_READING_AGE,
  calculateBookIntelGain,
  calculateGymStrengthGain,
  getBookById,
  getBooksForAge,
  getGymStrengthInfo,
  isReadingUnlockedForAge,
  summarizePrisonCafeteria,
  summarizePrisonWorkshop,
} from './minigames';
import { tickStoryArcs } from './storyArcs';
import {
  calculateLifestyleStatus,
  createInitialDynasty,
  createInitialPoliticalContacts,
  getDynastyReputationTitle,
  getDynastyState,
  getPoliticalContacts,
  getPoliticalMonthlySuspicionRelief,
  getPoliticalReceitaMultiplier,
  getPoliticalTrialBonus,
  getPropertyPurchaseQualityGains,
  getVehiclePurchaseQualityGains,
  simulateRivalTerritoryDynamics,
} from './systems';
import {
  AccountantBenefitsLevel,
  AccountantTier,
  ActiveIllness,
  AssaultMethodId,
  AssociadoFamilyMode,
  Attributes,
  AvatarConfig,
  AvatarOutfit,
  BirthEraId,
  BodyPartId,
  Business,
  BusinessAccountant,
  BusinessCategory,
  CharacterProfile,
  DynastyAncestor,
  EventEffects,
  ExtortionProtection,
  FoodPlanId,
  GameEvent,
  GameState,
  GymPlanId,
  HealthPlanId,
  HealthState,
  KillMethodId,
  LawyerTier,
  LegalCase,
  LegalCharge,
  LifestylePlans,
  MafiaRank,
  MedicalSpecialtyId,
  MonthlyActivityTracker,
  MonthlyAttributeChange,
  Territory,
  MonthlyFinancialLineItem,
  MonthlyFinancialSummary,
  NpcInteractionAction,
  NpcInteractionFeedback,
  Organization,
  PoliticalContactRole,
  RelationshipPerson,
  SchoolClassState,
  StartingOriginId,
  TimelineCategory,
  TimelineEntry,
} from './types';
import {
  STARTING_ORIGINS,
  createDefaultSandboxState,
  ensureSandboxState,
  processSandboxMonth,
} from './sandbox';

function createSeededSchoolRng(seedStr: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h += 0x6d2b79f5;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildSchoolClassForStage(
  age: number,
  birthYear: number,
  lastName: string,
  rng: () => number
): SchoolClassState {
  const stage = getSchoolStageForAge(age);
  const teacherGender: 'M' | 'F' = rng() < 0.58 ? 'F' : 'M';
  const teacherFirst =
    teacherGender === 'F'
      ? FEMALE_NAMES[Math.floor(rng() * FEMALE_NAMES.length)]
      : MALE_NAMES[Math.floor(rng() * MALE_NAMES.length)];
  const teacherLast = LAST_NAMES[Math.floor(rng() * LAST_NAMES.length)];
  const teacherAge = 29 + Math.floor(rng() * 25);
  const teacherRoleTitle =
    teacherGender === 'F'
      ? stage === 'Ensino Infantil'
        ? 'Professora do Ensino Infantil'
        : stage === 'Ensino Médio'
        ? 'Professora do Ensino Médio'
        : 'Professora do Ensino Fundamental'
      : stage === 'Ensino Infantil'
      ? 'Professor do Ensino Infantil'
      : stage === 'Ensino Médio'
      ? 'Professor do Ensino Médio'
      : 'Professor do Ensino Fundamental';

  const rawTeacherAvatar = generateNpcAvatar(teacherGender, rng);
  const teacherAvatar: AvatarConfig = {
    ...rawTeacherAvatar,
    outfit: teacherGender === 'F' ? 'blazer_offwhite' : 'blazer',
    accessory: rng() < 0.45 ? 'oculos' : 'nenhum',
  };

  const teacher: RelationshipPerson = {
    id: `school_teacher_${stage.replace(/\s+/g, '_').toLowerCase()}`,
    name: `${teacherFirst} ${teacherLast}`,
    role: 'Amigo(a)',
    gender: teacherGender,
    age: teacherAge,
    personality: PERSONALITIES[Math.floor(rng() * PERSONALITIES.length)],
    profession: teacherRoleTitle,
    relation: 58 + Math.floor(rng() * 18),
    trust: 62 + Math.floor(rng() * 16),
    alive: true,
    avatar: teacherAvatar,
  };

  const usedNames = new Set<string>([teacher.name]);
  const students: RelationshipPerson[] = [];
  for (let i = 0; i < 4; i++) {
    const g: 'M' | 'F' = i % 2 === 0 ? 'M' : 'F';
    let fullName = '';
    for (let tries = 0; tries < 6; tries++) {
      const fn =
        g === 'F'
          ? FEMALE_NAMES[Math.floor(rng() * FEMALE_NAMES.length)]
          : MALE_NAMES[Math.floor(rng() * MALE_NAMES.length)];
      const ln = LAST_NAMES[Math.floor(rng() * LAST_NAMES.length)];
      const candidate = `${fn} ${ln === lastName ? LAST_NAMES[(LAST_NAMES.indexOf(ln) + 3) % LAST_NAMES.length] : ln}`;
      if (!usedNames.has(candidate)) {
        fullName = candidate;
        usedNames.add(candidate);
        break;
      }
    }
    if (!fullName) fullName = `Aluno ${i + 1}`;
    const studentAge = Math.max(4, Math.min(17, age + (i === 3 ? 1 : 0)));
    students.push({
      id: `school_student_${stage.replace(/\s+/g, '_').toLowerCase()}_${i}_${birthYear}`,
      name: fullName,
      role: 'Amigo(a)',
      gender: g,
      age: studentAge,
      personality: PERSONALITIES[Math.floor(rng() * PERSONALITIES.length)],
      profession: g === 'F' ? `Aluna · ${stage}` : `Aluno · ${stage}`,
      relation: 44 + Math.floor(rng() * 24),
      trust: 45 + Math.floor(rng() * 22),
      alive: true,
      avatar: generateNpcAvatar(g, rng),
    });
  }

  return {
    stage,
    teacher,
    students,
    befriendedStudentIds: [],
  };
}

export function ensureSchoolClass(
  state: GameState,
  _rng: () => number = Math.random
): SchoolClassState | null {
  if (state.character.age < 4 || state.character.age > 17) {
    return null;
  }
  const stage = getSchoolStageForAge(state.character.age);
  if (state.schoolClass && state.schoolClass.stage === stage) {
    state.schoolClass.students = state.schoolClass.students.map((st, idx) => ({
      ...st,
      age: Math.max(4, Math.min(17, state.character.age + (idx === 3 ? 1 : 0))),
      profession: st.gender === 'F' ? `Aluna · ${stage}` : `Aluno · ${stage}`,
    }));
    return state.schoolClass;
  }
  const seeded = createSeededSchoolRng(
    `${state.character.birthYear}_${state.character.lastName}_${stage}`
  );
  const generated = buildSchoolClassForStage(
    state.character.age,
    state.character.birthYear,
    state.character.lastName,
    seeded
  );
  state.schoolClass = generated;
  return generated;
}

/** Versão pura somente-leitura para exibir Professor e Alunos no menu de Educação */
export function getSchoolClassForView(state: GameState): SchoolClassState | null {
  if (state.character.age < 4 || state.character.age > 17) {
    return null;
  }
  const stage = getSchoolStageForAge(state.character.age);
  if (state.schoolClass && state.schoolClass.stage === stage) {
    return state.schoolClass;
  }
  const seeded = createSeededSchoolRng(
    `${state.character.birthYear}_${state.character.lastName}_${stage}`
  );
  return buildSchoolClassForStage(
    state.character.age,
    state.character.birthYear,
    state.character.lastName,
    seeded
  );
}

export {
  calculateLifestyleStatus,
  getDynastyReputationTitle,
  getDynastyState,
  getPoliticalContacts,
  getPoliticalMonthlySuspicionRelief,
  getPoliticalReceitaMultiplier,
  getPoliticalTrialBonus,
};

export const IMPRISONMENT_HAPPINESS_PENALTY = 50;

/**
 * Sempre que o jogador entra no presídio (transição livre -> preso),
 * aplica automaticamente a penalidade de -50 pontos de Felicidade.
 */
function applyImprisonmentHappinessShock(state: GameState, wasImprisoned: boolean): void {
  if (!wasImprisoned && state.police.imprisoned) {
    state.character.attributes.felicidade = Math.max(
      0,
      Math.min(100, Math.round(state.character.attributes.felicidade - IMPRISONMENT_HAPPINESS_PENALTY))
    );
  }
}

export function createEmptyActivityTracker(): MonthlyActivityTracker {
  return {
    studiedOrRead: false,
    trainedHealth: false,
    hadLeisureOrSocial: false,
    boostedReputation: false,
    boostedLoyalty: false,
  };
}

export function createEmptyInactivityTracker(): Record<keyof Attributes, number> {
  return {
    saude: 0,
    felicidade: 0,
    inteligencia: 0,
    reputacao: 0,
    lealdade: 0,
  };
}

/** Pelo menos um evento a cada rodada: sem intervalo de espera entre decisões. */
export const MIN_EVENT_COOLDOWN_MONTHS = 0;
export const MAX_EVENT_COOLDOWN_MONTHS = 0;

export function rollNextEventCooldownMonths(_rng: () => number = Math.random): number {
  return 0;
}

/**
 * Calcula o ponto fixo mínimo (piso padrão) de cada atributo de forma relativa
 * aos valores rolados pelo algoritmo na criação do personagem.
 */
export function computeAttributeBaselineFloor(initial: Attributes): Attributes {
  return {
    saude: clamp(Math.round(initial.saude * 0.2), 16, initial.saude),
    felicidade: clamp(Math.round(initial.felicidade * 0.05), 0, initial.felicidade),
    inteligencia: clamp(Math.round(initial.inteligencia * 0.1), 0, initial.inteligencia),
    reputacao: 0,
    lealdade: 0,
  };
}

function markMonthlyActivity(state: GameState, key: keyof MonthlyActivityTracker): void {
  if (!state.monthlyActivityTracker) {
    state.monthlyActivityTracker = createEmptyActivityTracker();
  }
  state.monthlyActivityTracker[key] = true;
  if (!state.attributeInactivityMonths) {
    state.attributeInactivityMonths = createEmptyInactivityTracker();
  }
  if (key === 'studiedOrRead') state.attributeInactivityMonths.inteligencia = 0;
  else if (key === 'trainedHealth') state.attributeInactivityMonths.saude = 0;
  else if (key === 'hadLeisureOrSocial') state.attributeInactivityMonths.felicidade = 0;
  else if (key === 'boostedReputation') state.attributeInactivityMonths.reputacao = 0;
  else if (key === 'boostedLoyalty') state.attributeInactivityMonths.lealdade = 0;
}

export const MAX_ACTIVITY_USES_PER_MONTH = 1;

export function getActivityMonthlyCount(state: GameState, activityKey: string): number {
  return state.monthlyActivityCounts?.[activityKey] ?? 0;
}

/**
 * Sistema de desgaste (rendimento decrescente): atividades podem ser repetidas
 * livremente no mesmo mês, mas os ganhos caem progressivamente conforme o cansaço.
 * 1º uso: 100% · 2º uso: 65% · 3º uso: 35% · 4º uso: 15% · 5º+ uso: 0% (esgotado no mês)
 */
export function getActivityWearMultiplier(usesBefore: number): number {
  if (usesBefore <= 0) return 1;
  if (usesBefore === 1) return 0.65;
  if (usesBefore === 2) return 0.35;
  if (usesBefore === 3) return 0.15;
  return 0;
}

export function scaleGainByWear(baseGain: number, usesBefore: number): number {
  if (baseGain <= 0) return 0;
  const mult = getActivityWearMultiplier(usesBefore);
  if (mult <= 0) return 0;
  return Math.max(0, Math.round(baseGain * mult));
}

/** Desgaste oculto e discreto: o rendimento reduz silenciosamente sem exibir avisos explícitos */
export function getWearFeedbackSuffix(_usesBefore: number): string {
  return '';
}

function applyDriftWithFloor(current: number, delta: number, floor: number): number {
  if (delta > 0) return clamp(current + delta, 0, 100);
  if (delta < 0) {
    if (current <= floor) return current;
    return Math.max(floor, current + delta);
  }
  return current;
}

/**
 * Calcula a redução progressiva e crescente de um atributo quando o jogador não
 * pratica ações que aumentem ou preservem aquele atributo ao longo das rodadas:
 * - Rodada 1–2 parada: -1
 * - Rodada 3–4 parada: -2
 * - Rodada 5–6 parada: -3
 * - ... escalando progressivamente até -8 por rodada se continuar negligenciado.
 */
export function computeInactivityDecayForAge(inactivityMonths: number, age: number): number {
  if (inactivityMonths <= 0) return 0;
  const baseDecay = 1 + Math.floor((inactivityMonths - 1) / 2);
  const youthExtra = age <= 17 && inactivityMonths >= 4 ? 1 : 0;
  return -Math.min(6, baseDecay + youthExtra);
}

/**
 * Evolução mensal dinâmica dos atributos conforme a condição atual do jogador,
 * a fase da vida e o tempo consecutivo sem praticar ações que aumentem cada
 * atributo: quanto mais tempo sem praticar, maior o desgaste progressivo.
 */
export function applyMonthlyAttributeTrends(
  state: GameState,
  rng: () => number = Math.random
): MonthlyAttributeChange[] {
  const attr = state.character.attributes;
  const floor: Attributes = state.character.baseAttributes
    ? state.character.baseAttributes
    : computeAttributeBaselineFloor(attr);
  state.character.baseAttributes = floor;

  const tracker = state.monthlyActivityTracker || createEmptyActivityTracker();
  if (!state.attributeInactivityMonths) {
    state.attributeInactivityMonths = createEmptyInactivityTracker();
  }
  const inactivity = state.attributeInactivityMonths;

  const age = state.character.age;
  const imprisoned = state.police.imprisoned;
  const fugitive = Boolean(state.police.fugitive);
  const enrolled = Boolean(state.character.enrolledCourseId) && !imprisoned && !fugitive;
  const liquidWealth = state.finances.cash + state.finances.bankBalance;

  const deltas: Record<keyof Attributes, number> = {
    inteligencia: 0,
    saude: 0,
    felicidade: 0,
    reputacao: 0,
    lealdade: 0,
  };

  // 1) Inteligência: leitura, estudo ou faculdade mantém/aumenta; sem prática, desgasta progressivamente
  if (enrolled && tracker.studiedOrRead) {
    inactivity.inteligencia = 0;
    deltas.inteligencia = rng() < 0.45 ? 2 : 1;
  } else if (enrolled || tracker.studiedOrRead) {
    inactivity.inteligencia = 0;
    deltas.inteligencia = rng() < 0.25 ? 2 : 1;
  } else if (age >= MIN_READING_AGE) {
    inactivity.inteligencia = (inactivity.inteligencia || 0) + 1;
    deltas.inteligencia = computeInactivityDecayForAge(inactivity.inteligencia, age);
  }

  const lifestyle = calculateLifestyleStatus(state);

  // 2) Saúde: academia, check-up, esportes ou médico mantém/aumenta; sem prática, desgasta progressivamente
  if (tracker.trainedHealth && !imprisoned && !state.character.illness) {
    inactivity.saude = 0;
    deltas.saude = (rng() < 0.3 ? 2 : 1) + Math.min(2, lifestyle.monthlyRestHealthGain);
  } else if (
    !imprisoned &&
    !state.character.illness &&
    lifestyle.monthlyRestHealthGain > 0 &&
    (inactivity.saude || 0) === 0
  ) {
    inactivity.saude = 1;
    deltas.saude = lifestyle.monthlyRestHealthGain;
  } else if (state.character.illness) {
    inactivity.saude = (inactivity.saude || 0) + 1;
    deltas.saude = -1;
  } else if (imprisoned) {
    inactivity.saude = (inactivity.saude || 0) + 1;
    deltas.saude = Math.min(-2, computeInactivityDecayForAge(inactivity.saude, age));
  } else if (age >= 4) {
    inactivity.saude = (inactivity.saude || 0) + 1;
    deltas.saude = computeInactivityDecayForAge(inactivity.saude, age);
  }

  // 3) Felicidade: lazer/socialização mantém/aumenta; sem prática, desgasta progressivamente
  if (imprisoned || fugitive) {
    inactivity.felicidade = (inactivity.felicidade || 0) + 1;
    deltas.felicidade = Math.min(-3, computeInactivityDecayForAge(inactivity.felicidade, age) - 1);
  } else if (tracker.hadLeisureOrSocial) {
    inactivity.felicidade = 0;
    deltas.felicidade = (rng() < 0.3 ? 2 : 1) + Math.min(2, lifestyle.monthlyLeisureHappinessGain);
  } else if (lifestyle.monthlyLeisureHappinessGain > 0 && (inactivity.felicidade || 0) === 0) {
    inactivity.felicidade = 1;
    deltas.felicidade = lifestyle.monthlyLeisureHappinessGain;
  } else if (age >= 4) {
    inactivity.felicidade = (inactivity.felicidade || 0) + 1;
    const baseDecay = computeInactivityDecayForAge(inactivity.felicidade, age);
    const stressPenalty = liquidWealth < 0 ? -1 : 0;
    deltas.felicidade = baseDecay + stressPenalty;
  }

  // 4) Reputação (ativa e visível a partir dos 18 anos): ações que elevam reputação zeram o desgaste
  if (age >= 18) {
    if (tracker.boostedReputation || tracker.boostedLoyalty) {
      inactivity.reputacao = 0;
      deltas.reputacao = rng() < 0.3 ? 2 : 1;
    } else {
      inactivity.reputacao = (inactivity.reputacao || 0) + 1;
      deltas.reputacao = computeInactivityDecayForAge(inactivity.reputacao, age);
    }
  } else {
    inactivity.reputacao = 0;
  }

  const labels: Record<keyof Attributes, string> = {
    saude: 'Saúde',
    felicidade: 'Felicidade',
    inteligencia: 'Inteligência',
    reputacao: 'Reputação',
    lealdade: 'Reputação',
  };

  const changes: MonthlyAttributeChange[] = [];
  (['saude', 'felicidade', 'inteligencia', 'reputacao'] as Array<keyof Attributes>).forEach((key) => {
    const rawDelta = deltas[key];
    if (rawDelta === 0) return;
    const before = attr[key];
    let after = applyDriftWithFloor(before, rawDelta, floor[key]);
    if (key === 'reputacao' && rawDelta > 0) {
      after = cappedReputationValue(state, before, after - before);
    }
    const actualDelta = after - before;
    attr[key] = after;
    if (actualDelta !== 0) {
      changes.push({
        key,
        label: labels[key],
        delta: actualDelta,
        value: after,
        floor: floor[key],
      });
    }
  });

  // Mantém lealdade sincronizada com reputacao para compatibilidade interna
  attr.lealdade = attr.reputacao;
  inactivity.lealdade = inactivity.reputacao;

  // Reseta rastreador mensal de ações para o novo mês (mantendo o contador de meses inativos)
  state.monthlyActivityTracker = createEmptyActivityTracker();
  return changes;
}

function clamp(val: number, min = 0, max = 100): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, Math.round(val)));
}

function clampSuspicion(val: number, fugitive: boolean): number {
  if (fugitive) return 200;
  return clamp(val, 0, 100);
}

export function createDefaultLifestylePlans(): LifestylePlans {
  return {
    foodPlanId: 'caseira',
    gymPlanId: 'nenhuma',
    healthPlanId: 'nenhum',
  };
}

export function ensureLifestylePlans(state: GameState): LifestylePlans {
  if (!state.lifestylePlans) {
    state.lifestylePlans = createDefaultLifestylePlans();
  }
  if (!FOOD_PLANS.some((f) => f.id === state.lifestylePlans!.foodPlanId)) {
    state.lifestylePlans.foodPlanId = 'caseira';
  }
  if (!GYM_PLANS.some((g) => g.id === state.lifestylePlans!.gymPlanId)) {
    state.lifestylePlans.gymPlanId = 'nenhuma';
  }
  if (!HEALTH_PLANS.some((h) => h.id === state.lifestylePlans!.healthPlanId)) {
    state.lifestylePlans.healthPlanId = 'nenhum';
  }
  return state.lifestylePlans;
}

export function ensureHealthState(state: GameState): HealthState {
  if (!state.health) {
    state.health = { activeIllness: null };
  }
  return state.health;
}

export function isMedicalSpecialtyUnlocked(
  state: GameState,
  specialtyId: MedicalSpecialtyId
): boolean {
  if (specialtyId === 'clinico_geral') return true;
  const plans = ensureLifestylePlans(state);
  return getHealthPlan(plans.healthPlanId).unlocksSpecialists;
}

export function getDoctorConsultationCost(
  state: GameState,
  specialtyId: MedicalSpecialtyId = 'clinico_geral',
  doctorId?: string
): number {
  if (state.character.age < 18) return 0;
  const docProfile = doctorId ? getDoctorProfileById(doctorId) : null;
  const baseCost = docProfile ? docProfile.baseCost : getMedicalSpecialist(specialtyId).baseCost;
  const plans = ensureLifestylePlans(state);
  const healthPlan = getHealthPlan(plans.healthPlanId);
  const discounted = Math.round(baseCost * (1 - healthPlan.consultationDiscount));
  return Math.max(0, discounted);
}

export function getPsychologistConsultationCost(state: GameState, psychologistId?: string): number {
  if (state.character.age < 18) return 0;
  const psy = getPsychologistProfileById(psychologistId);
  const plans = ensureLifestylePlans(state);
  const healthPlan = getHealthPlan(plans.healthPlanId);
  return Math.max(0, Math.round(psy.cost * (1 - healthPlan.consultationDiscount * 0.5)));
}

export function contractIllnessById(
  state: GameState,
  illnessId: string
): ActiveIllness | null {
  const tpl = ILLNESS_CATALOG.find((i) => i.id === illnessId);
  if (!tpl) return null;
  const active: ActiveIllness = {
    id: tpl.id,
    name: tpl.name,
    severity: tpl.severity,
    specialty: tpl.specialty,
    description: tpl.description,
    monthsActive: 1,
    monthlyHealthDrain: tpl.monthlyHealthDrain,
    monthlyHappinessDrain: tpl.monthlyHappinessDrain,
    lethalRisk: tpl.lethalRisk,
  };
  const health = ensureHealthState(state);
  health.activeIllness = active;
  state.character.illness = active.name;
  return active;
}

/**
 * Garante que nenhum atributo ou barra percentual do jogo jamais exceda seus limites [0, 100]
 * (ou limites específicos como Força [0, 320], Condicional [0, 35], Suspeita Foragido = 200).
 */
export function clampAllGameStateBounds(state: GameState): GameState {
  if (!state || !state.character) return state;

  const attr = state.character.attributes;
  if (attr) {
    attr.saude = clamp(attr.saude, 0, 100);
    attr.felicidade = clamp(attr.felicidade, 0, 100);
    attr.inteligencia = clamp(attr.inteligencia, 0, 100);
    attr.reputacao = clamp(attr.reputacao, 0, 100);
    attr.lealdade = attr.reputacao;
  }

  if (state.character.baseAttributes) {
    const base = state.character.baseAttributes;
    base.saude = clamp(base.saude, 0, 100);
    base.felicidade = clamp(base.felicidade, 0, 100);
    base.inteligencia = clamp(base.inteligencia, 0, 100);
    base.reputacao = clamp(base.reputacao, 0, 100);
    base.lealdade = clamp(base.lealdade, 0, 100);
  }

  state.character.coursePerformance = clamp(state.character.coursePerformance ?? 0, 0, 100);
  state.character.strengthScore = clamp(state.character.strengthScore ?? 0, 0, MAX_STRENGTH_SCORE);
  if (typeof state.character.schoolGrade === 'number') {
    state.character.schoolGrade = clamp(state.character.schoolGrade, 0, 100);
  }

  if (state.membership) {
    state.membership.notoriety = clamp(state.membership.notoriety ?? 0, 0, 100);
  }

  if (state.orgReputations) {
    for (const orgId of Object.keys(state.orgReputations)) {
      state.orgReputations[orgId] = clamp(state.orgReputations[orgId], 0, 100);
    }
  }

  if (Array.isArray(state.organizations)) {
    for (const org of state.organizations) {
      org.power = clamp(org.power, 0, 100);
      org.reputation = clamp(org.reputation, 0, 100);
    }
  }

  if (Array.isArray(state.territories)) {
    for (const t of state.territories) {
      t.playerControl = clamp(t.playerControl, 0, 100);
      t.disputeLevel = clamp(t.disputeLevel, 0, 100);
      t.influence = clamp(t.influence, 0, 100);
      t.wealth = clamp(t.wealth, 0, 100);
    }
  }

  if (Array.isArray(state.relationships)) {
    for (const r of state.relationships) {
      r.relation = clamp(r.relation, 0, 100);
      r.trust = clamp(r.trust, 0, 100);
    }
  }

  if (state.police) {
    if (state.police.activeCase) normalizeLegalCase(state.police.activeCase);
    state.police.suspicion = clampSuspicion(state.police.suspicion, Boolean(state.police.fugitive));
    state.police.prisonRespect = clamp(state.police.prisonRespect ?? 0, 0, 100);
    state.police.prisonGoodBehavior = clamp(state.police.prisonGoodBehavior ?? 20, 0, 100);
    state.police.prisonParoleBonus = clamp(state.police.prisonParoleBonus ?? 0, 0, 35);
    if (Array.isArray(state.police.politicalContacts)) {
      for (const c of state.police.politicalContacts) {
        c.influence = clamp(c.influence, 0, 100);
      }
    }
  }

  if (Array.isArray(state.businesses)) {
    for (const b of state.businesses) {
      b.condition = clamp(b.condition, 0, 100);
      if (b.accountant) {
        b.accountant.loyalty = clamp(b.accountant.loyalty, 0, 100);
        b.accountant.competence = clamp(b.accountant.competence, 0, 100);
      }
    }
  }

  if (state.finances) {
    if (Array.isArray(state.finances.properties)) {
      for (const p of state.finances.properties) {
        p.condition = clamp(p.condition, 0, 100);
      }
    }
    if (Array.isArray(state.finances.vehicles)) {
      for (const v of state.finances.vehicles) {
        v.condition = clamp(v.condition, 0, 100);
      }
    }
  }

  if (state.dynasty) {
    state.dynasty.streetRespect = clamp(state.dynasty.streetRespect, 0, 100);
  }

  // Sincroniza flag character.illness com health.activeIllness
  const health = ensureHealthState(state);
  state.character.illness = health.activeIllness ? health.activeIllness.name : undefined;

  return state;
}

function uid(prefix: string, rng: () => number = Math.random): string {
  return `${prefix}_${Math.floor(rng() * 1e9).toString(36)}`;
}

export function formatCurrency(amount: number): string {
  const sign = amount < 0 ? '-' : '';
  const abs = Math.abs(Math.round(amount));
  return `${sign}$${abs.toLocaleString('pt-BR')}`;
}

export function isInvestmentAvailableInYear(
  _item: Pick<InvestmentCatalogItem, 'minYear' | 'maxYear'>,
  _year: number
): boolean {
  return true;
}

export function getMafiaTributeRate(state: GameState): number {
  if (!state.membership) return 0;
  return MAFIA_TRIBUTE_RATE[state.membership.rank] ?? 0;
}

export function canPerformTerritoryActions(state: GameState): boolean {
  if (!state.membership) return false;
  return MAFIA_RANKS.indexOf(state.membership.rank) >= MAFIA_RANKS.indexOf(TERRITORY_MIN_RANK);
}

/** O jogador só passa a tomar decisões internas na Máfia/Família a partir de Caporegime (Capo). */
export function canPerformPettyCrime(state: GameState, crimeType: PettyCrimeId): boolean {
  const minRank = PETTY_CRIME_CONFIGS[crimeType].minRank;
  if (!minRank) return true;
  if (!state.membership) return false;
  return MAFIA_RANKS.indexOf(state.membership.rank) >= MAFIA_RANKS.indexOf(minRank);
}

export function canMakeMafiaDecisions(state: GameState): boolean {
  if (!state.membership) return false;
  return MAFIA_RANKS.indexOf(state.membership.rank) >= MAFIA_RANKS.indexOf('Caporegime');
}

export function addMafiaNotoriety(state: GameState, delta: number): void {
  if (!state.membership || delta === 0) return;
  state.membership.notoriety = clamp((state.membership.notoriety ?? 0) + delta, 0, 100);
}

export const MIN_ORG_JOIN_REPUTATION = 50;
export const FAMILY_ORIGIN_ORG_REPUTATION_BOOST = 35;

export function ensureOrgReputations(state: GameState): Record<string, number> {
  const unifiedRep = clamp(state.character?.attributes?.reputacao ?? 0, 0, 100);
  const map: Record<string, number> = state.orgReputations ? { ...state.orgReputations } : {};
  for (const org of state.organizations || INITIAL_ORGANIZATIONS) {
    map[org.id] = unifiedRep;
  }
  state.orgReputations = map;
  return state.orgReputations;
}

export function getOrgReputation(state: GameState, _orgId: string): number {
  return clamp(state.character?.attributes?.reputacao ?? 0, 0, 100);
}

export function getFatherOrgId(state: GameState): string | null {
  const father = state.relationships?.find((r) => r.role === 'Pai');
  return father?.orgId || null;
}

/**
 * Teto de reputação e de missões no limite do requisito de promoção atual:
 * atingiu o requisito da próxima promoção, não acumula além dele. Ao ser
 * promovido, o teto passa a ser o requisito seguinte. Sem Família, o teto de
 * reputação é o requisito para ingressar; no cargo máximo, volta a 100.
 * O teto limita somente ganhos: valor já acima dele (save antigo ou ingresso
 * na Família com reputação maior que o requisito de Soldado) nunca é reduzido.
 */
export function getPromotionCaps(state: GameState): {
  reputationCap: number;
  missionsCap: number | null;
} {
  if (!state.membership) {
    return { reputationCap: MIN_ORG_JOIN_REPUTATION, missionsCap: null };
  }
  const curIdx = MAFIA_RANKS.indexOf(state.membership.rank);
  const nextRank = MAFIA_RANKS[curIdx + 1];
  if (!nextRank) return { reputationCap: 100, missionsCap: null };
  const req = RANK_REQUIREMENTS[nextRank];
  return { reputationCap: req.minReputacao, missionsCap: req.minMissions };
}

/** Aplica um ganho de reputação respeitando o teto da promoção atual. */
export function cappedReputationValue(state: GameState, current: number, delta: number): number {
  if (delta <= 0) return clamp(current + delta, 0, 100);
  const { reputationCap } = getPromotionCaps(state);
  return clamp(Math.min(current + delta, Math.max(current, reputationCap)), 0, 100);
}

/** Soma reputação (ganho ou perda) já com o teto e sincroniza lealdade. */
export function gainReputation(state: GameState, delta: number): number {
  const attr = state.character.attributes;
  attr.reputacao = cappedReputationValue(state, attr.reputacao, delta);
  attr.lealdade = attr.reputacao;
  return attr.reputacao;
}

/**
 * Roupa concede atributo somente na compra. Vestir, trocar ou sincronizar
 * não concede nem retira reputação. Apenas zera o marcador antigo de bônus
 * enquanto vestida, sem mexer no atributo já ganho em save antigo.
 */
export function syncClothingReputation(state: GameState, _previousOutfit?: AvatarOutfit): number {
  state.clothingReputationBonus = 0;
  return 0;
}

/** Aluguel por rodada: 5% do valor do imóvel, do carro ou da motocicleta. */
export const RENTAL_RATE_PER_ROUND = 0.05;

export function rentalCostPerRound(value: number): number {
  return Math.max(0, Math.round((value || 0) * RENTAL_RATE_PER_ROUND));
}

/** Renda por rodada de imóvel próprio colocado para aluguel: 5% do valor. */
export function propertyRentIncomePerRound(prop: { value: number }): number {
  return rentalCostPerRound(prop.value);
}

export function addOrgReputation(state: GameState, _orgId: string, delta: number): number {
  const next = cappedReputationValue(state, state.character?.attributes?.reputacao ?? 0, delta);
  if (state.character?.attributes) {
    state.character.attributes.reputacao = next;
    state.character.attributes.lealdade = next;
  }
  const map: Record<string, number> = state.orgReputations ? { ...state.orgReputations } : {};
  for (const org of state.organizations || INITIAL_ORGANIZATIONS) {
    map[org.id] = next;
  }
  state.orgReputations = map;
  return next;
}

/**
 * Calcula os gastos mensais fixos projetados em tempo real (honorários, estilo de vida,
 * moradia, imóveis, veículos, faculdade, empréstimos e custos empresariais).
 */
export function calculateProjectedMonthlyExpenses(state: GameState): {
  lawyerFee: number;
  livingCost: number;
  lifestyleCost: number;
  tuition: number;
  assetsUpkeep: number;
  businessExpense: number;
  debtPayments: number;
  total: number;
} {
  const age = state.character.age;
  if (age < 18) {
    return {
      lawyerFee: 0,
      livingCost: 0,
      lifestyleCost: 0,
      tuition: 0,
      assetsUpkeep: 0,
      businessExpense: 0,
      debtPayments: 0,
      total: 0,
    };
  }
  const lawyerFee =
    state.police.lawyerTier !== 'publico'
      ? getLawyerRetainer(state.police.lawyerTier, state.police.imprisoned)
      : 0;
  const plans = ensureLifestylePlans(state);
  // Alimentação não aparece como linha própria: o valor do plano entra no
  // custo de vida. Academia e plano de saúde seguem no estilo de vida.
  const foodCost = state.police.imprisoned ? 0 : getFoodPlan(plans.foodPlanId).monthlyCost;
  const livingCost =
    Math.round(
      (state.police.imprisoned ? 600 : 2280 + state.finances.properties.length * 1600) / 12
    ) + foodCost;
  const lifestyleCost = state.police.imprisoned
    ? 0
    : getGymPlan(plans.gymPlanId).monthlyCost +
      getHealthPlan(plans.healthPlanId).monthlyCost;
  const enrolledCourse =
    state.character.enrolledCourseId && !state.police.imprisoned && !state.police.fugitive
      ? UNIVERSITY_COURSES.find((c) => c.id === state.character.enrolledCourseId)
      : null;
  const tuition = enrolledCourse ? enrolledCourse.tuition : 0;
  const propUpkeep = state.finances.properties.reduce(
    (s, p) => s + (p.rentedFromStore ? (p.rentalCostPerRound ?? rentalCostPerRound(p.value)) : p.annualUpkeep / 12),
    0
  );
  const vehUpkeep = state.finances.vehicles.reduce(
    (s, v) =>
      s +
      (v.rentedFromStore
        ? (v.rentalCostPerRound ?? rentalCostPerRound(v.value))
        : v.irreparable
          ? 0
          : v.annualUpkeep / 12),
    0
  );
  const assetsUpkeep = Math.round(propUpkeep + vehUpkeep);
  const businessExpense = Math.round(
    state.businesses.reduce((s, b) => s + calculateBusinessAnnual(b).expense / 12, 0)
  );
  const debtPayments = state.finances.debts.reduce((s, d) => {
    const annualInstallment = d.principal / Math.max(1, d.yearsLeft) + d.principal * d.interestRate;
    return s + Math.round(annualInstallment / 12);
  }, 0);
  const total =
    lawyerFee + livingCost + lifestyleCost + tuition + assetsUpkeep + businessExpense + debtPayments;
  return {
    lawyerFee,
    livingCost,
    lifestyleCost,
    tuition,
    assetsUpkeep,
    businessExpense,
    debtPayments,
    total,
  };
}

export function applyMafiaProfitCut(
  state: GameState,
  grossProfit: number,
  options?: { countAsMafiaProfit?: boolean; notorietyBonus?: number; rateOverride?: number }
): { netProfit: number; tribute: number } {
  const roundedGross = Math.round(grossProfit);
  if (!state.membership || roundedGross <= 0) {
    return { netProfit: roundedGross, tribute: 0 };
  }
  const rate =
    typeof options?.rateOverride === 'number'
      ? Math.max(0, Math.min(1, options.rateOverride))
      : getMafiaTributeRate(state);
  const tribute = Math.round(roundedGross * rate);
  const netProfit = Math.max(0, roundedGross - tribute);

  if (tribute > 0) {
    state.membership.totalTributePaid = (state.membership.totalTributePaid ?? 0) + tribute;
  }
  if (tribute > 0 || options?.countAsMafiaProfit) {
    state.membership.totalMafiaProfit = (state.membership.totalMafiaProfit ?? 0) + roundedGross;
    const profitNotoriety =
      tribute > 0
        ? Math.min(3, Math.floor(tribute / 2800))
        : Math.min(3, Math.floor(roundedGross / 8000));
    addMafiaNotoriety(state, profitNotoriety + (options?.notorietyBonus ?? 0));
  } else if (options?.notorietyBonus) {
    addMafiaNotoriety(state, options.notorietyBonus);
  }
  return { netProfit, tribute };
}

export function formatRelationshipDeathLabel(
  role: RelationshipPerson['role'],
  gender: 'M' | 'F'
): string {
  switch (role) {
    case 'Pai':
      return 'seu pai';
    case 'Mãe':
      return 'sua mãe';
    case 'Irmão':
      return gender === 'F' ? 'sua irmã' : 'seu irmão';
    case 'Esposa':
      return 'sua esposa';
    case 'Namorada':
      return 'sua namorada';
    case 'Filho(a)':
      return gender === 'F' ? 'sua filha' : 'seu filho';
    case 'Amigo(a)':
      return gender === 'F' ? 'sua amiga' : 'seu amigo';
    case 'Aliado':
      return gender === 'F' ? 'sua aliada' : 'seu aliado';
    case 'Rival':
      return gender === 'F' ? 'sua rival' : 'seu rival';
    case 'Membro da Organização':
      return 'um integrante da Família';
    default:
      return 'um conhecido';
  }
}

function rollLethalRisk(
  state: GameState,
  baseChance: number,
  reason: string,
  rng: () => number
): boolean {
  const healthFactor = 1.25 - (state.character.attributes.saude / 100) * 0.5;
  const effectiveChance = Math.min(0.85, Math.max(0.01, baseChance * healthFactor));
  if (state.character.attributes.saude <= 0 || rng() < effectiveChance) {
    state.character.alive = false;
    state.character.deathReason = reason;
    addTimeline(
      state,
      'vida',
      'Fim da Jornada',
      `Você faleceu. Causa: ${reason}`
    );
    return true;
  }
  return false;
}

export function getCheckupCost(age: number): number {
  return age >= 18 ? 1200 : 0;
}

export function getLeisureCost(_age: number): number {
  return 0;
}

export function getMonthlyVehicleWear(vehicleAge: number): number {
  if (vehicleAge <= 3) return 1;
  if (vehicleAge <= 7) return 2;
  if (vehicleAge <= 12) return 4;
  if (vehicleAge <= 17) return 6;
  return 9;
}

export function getPropertyGarageOccupancy(state: GameState, propertyId: string): number {
  return state.finances.vehicles.filter((v) => v.garagePropertyId === propertyId).length;
}

export function getTotalGarageStats(state: GameState): {
  totalSlots: number;
  usedSlots: number;
  freeSlots: number;
} {
  // Rented houses cannot receive new vehicles; count only own-use properties for free capacity
  const ownUseProperties = state.finances.properties.filter((p) => !p.forRent);
  const totalSlots = ownUseProperties.reduce((sum, p) => sum + (p.garageCapacity || 1), 0);
  const usedInOwnUse = ownUseProperties.reduce(
    (sum, p) => sum + getPropertyGarageOccupancy(state, p.id),
    0
  );
  return {
    totalSlots,
    usedSlots: usedInOwnUse,
    freeSlots: Math.max(0, totalSlots - usedInOwnUse),
  };
}

export function getAccountantMonthlyTotalCost(acc: BusinessAccountant): number {
  return acc.monthlySalary + ACCOUNTANT_BENEFITS[acc.benefitsLevel].extraMonthlyCost;
}

export function calculateAccountantQuality(acc: BusinessAccountant): number {
  return clamp(Math.round(acc.loyalty * 0.55 + acc.competence * 0.45));
}

export function calculateReceitaRisk(biz: Business): number {
  if (!biz.illicitFront) return 0;
  if (!biz.accountant) return 0.5;
  const quality = calculateAccountantQuality(biz.accountant);
  if (quality < 45) return 0.42;
  if (quality < 60) return 0.26;
  if (quality < 75) return 0.12;
  if (quality < 88) return 0.05;
  return 0.02;
}

export function getCurrentYear(character: Pick<CharacterProfile, 'birthYear' | 'age'>): number {
  return Math.max(1, character.age);
}

export function formatGameDate(character: Pick<CharacterProfile, 'birthYear' | 'age' | 'currentMonth' | 'currentDay'>): string {
  const monthNum = clamp(character.currentMonth || 1, 1, 12);
  return MONTH_NAMES_FULL[monthNum - 1] ?? 'Janeiro';
}

export function formatRoundLabel(roundNumber?: number): string {
  return `Rodada ${Math.max(1, Math.round(roundNumber ?? 1))}`;
}

export function formatPrisonRemaining(daysLeft: number, isLifeSentence?: boolean): string {
  if (isLifeSentence || daysLeft >= 36000) return 'Prisão Perpétua';
  if (daysLeft <= 0) return '0 rodadas';
  const totalRounds = Math.max(1, Math.ceil(daysLeft / 30));
  return totalRounds === 1 ? '1 rodada' : `${totalRounds} rodadas`;
}

export function getLawyerRetainer(tier: LawyerTier, imprisoned: boolean): number {
  const base = LAWYER_OPTIONS[migrateLawyerTier(tier)].retainer;
  return imprisoned ? base * 2 : base;
}

export interface ParoleEligibility {
  eligible: boolean;
  servedDays: number;
  totalDays: number;
  servedPct: number;
  requiredPct: number;
  goodBehavior: number;
  minGoodBehavior: number;
  hasServedEnough: boolean;
  hasGoodBehavior: boolean;
  paroleBonus: number;
}

export type PrisonConductLabel = 'Ruim' | 'Boa' | 'Excelente';

/** Conduta prisional em três faixas: ruim, boa ou excelente. */
export function prisonConductLabel(goodBehavior: number): PrisonConductLabel {
  if (goodBehavior >= 85) return 'Excelente';
  if (goodBehavior >= 60) return 'Boa';
  return 'Ruim';
}

export const PAROLE_BASE_REQUIRED_PCT = 70;
export const PAROLE_LAWYER_FLOOR_PCT: Record<string, number> = {
  adv_rafael_mendes: 62,
  adv_beatriz_almeida: 55,
  adv_tomas_ribeiro: 48,
  adv_helena_vasconcellos: 42,
  adv_augusto_ferraz: 36,
  adv_valentina_moretti: 30,
};

/** Advogado colocado pela Família a partir de 50 de notoriedade. */
export function getFamilyLawyerTier(state: GameState): LawyerTier | null {
  const notoriety = state.membership?.notoriety ?? 0;
  if (!state.membership || notoriety < 50) return null;
  if (!(state.police.activeCase || state.police.imprisoned || state.police.paroleActive)) return null;
  if (notoriety >= 95) return 'adv_valentina_moretti';
  if (notoriety >= 90) return 'adv_augusto_ferraz';
  if (notoriety >= 80) return 'adv_helena_vasconcellos';
  if (notoriety >= 70) return 'adv_tomas_ribeiro';
  if (notoriety >= 60) return 'adv_beatriz_almeida';
  return 'adv_rafael_mendes';
}

/** Advogado que acompanha processo ou prisão: contratado ou da Família, o melhor. */
export function getEffectiveLawyerTier(state: GameState): LawyerTier {
  const contracted = migrateLawyerTier(state.police.lawyerTier);
  const family = getFamilyLawyerTier(state);
  if (!family) return contracted;
  if (contracted === 'publico') return family;
  return LAWYER_OPTIONS[family].defenseBonus > LAWYER_OPTIONS[contracted].defenseBonus ? family : contracted;
}

export function getParoleRequiredPct(state: GameState): number {
  const stored = state.police.paroleRequiredPct ?? PAROLE_BASE_REQUIRED_PCT;
  if (state.police.paroleLawyerReductionCancelled) {
    return Math.min(PAROLE_BASE_REQUIRED_PCT, Math.max(30, stored));
  }
  const effective = getEffectiveLawyerTier(state);
  const floor = PAROLE_LAWYER_FLOOR_PCT[effective];
  const bounded = floor ? Math.max(floor, stored) : stored;
  return Math.min(PAROLE_BASE_REQUIRED_PCT, Math.max(30, bounded));
}

/** Uma rodada de honorários pagos (ou de advogado da Família) reduz o mínimo em 5. */
export function advanceParoleLawyerThreshold(state: GameState): number {
  if (!state.police.imprisoned) return getParoleRequiredPct(state);
  if (state.police.paroleLawyerReductionCancelled) return getParoleRequiredPct(state);
  const effective = getEffectiveLawyerTier(state);
  const floor = PAROLE_LAWYER_FLOOR_PCT[effective];
  if (!floor) return getParoleRequiredPct(state);
  const current = getParoleRequiredPct(state);
  state.police.paroleRequiredPct = Math.max(floor, current - 5);
  return state.police.paroleRequiredPct;
}

export function getParoleEligibility(state: GameState): ParoleEligibility {
  const requiredPct = getParoleRequiredPct(state);
  const minGoodBehavior = 60;
  const totalDays = Math.max(
    1,
    state.police.prisonSentenceTotalDays || state.police.prisonDaysLeft || 360
  );
  const daysLeft = Math.max(0, state.police.prisonDaysLeft || 0);
  const servedDays = Math.max(0, totalDays - daysLeft);
  const servedPct = Math.min(100, Math.round((servedDays / totalDays) * 100));
  const goodBehavior = state.police.prisonGoodBehavior ?? 20;
  const paroleBonus = state.police.prisonParoleBonus ?? 0;
  const hasServedEnough = !state.police.isLifeSentence && servedPct >= requiredPct;
  const hasGoodBehavior = goodBehavior >= minGoodBehavior;
  const detainedWithoutSentence = Boolean(
    state.police.activeCase?.detainedAwaitingTrial || state.police.activeCase?.mandatoryTrial
  );
  const eligible =
    state.police.imprisoned &&
    !detainedWithoutSentence &&
    !state.police.isLifeSentence &&
    hasServedEnough &&
    hasGoodBehavior &&
    !state.police.paroleRevokedNoParole;

  return {
    eligible,
    servedDays,
    totalDays,
    servedPct,
    requiredPct,
    goodBehavior,
    minGoodBehavior,
    hasServedEnough,
    hasGoodBehavior,
    paroleBonus,
  };
}

/** Bônus de condicional do advogado contratado (defensor público não entra). */
export function getLawyerParoleBonus(state: GameState): number {
  const tier = getEffectiveLawyerTier(state);
  if (tier === 'publico') return 0;
  return LAWYER_OPTIONS[tier].defenseBonus / 100;
}

export function calculateParoleChance(state: GameState): number {
  const elig = getParoleEligibility(state);
  if (!elig.eligible) {
    return 0;
  }

  const lawyer = LAWYER_OPTIONS[getEffectiveLawyerTier(state)];
  const severity = state.police.prisonCrimeSeverity || 2;
  const extraServedMargin = Math.max(0, elig.servedPct - elig.requiredPct) / 100;
  const behaviorFactor = Math.max(0, elig.goodBehavior - 50) / 100;
  const bonusFactor = Math.min(35, elig.paroleBonus) / 100;

  const judgeBonus = getPoliticalTrialBonus(state) / 200;
  // Advogado contratado durante a pena: quanto maior o nível, maior a chance.
  const contractedLawyerBonus = getLawyerParoleBonus(state);

  if (severity === 3) {
    const raw =
      0.04 +
      (lawyer.defenseBonus / 100) * 0.14 +
      contractedLawyerBonus * 0.18 +
      behaviorFactor * 0.16 +
      extraServedMargin * 0.25 +
      bonusFactor * 0.6 +
      judgeBonus;
    return Math.min(0.55, Math.max(0.04, Number(raw.toFixed(3))));
  }

  const severityBase = severity === 1 ? 0.22 : 0.14;
  const raw =
    severityBase +
    (lawyer.defenseBonus / 100) * 0.34 +
    contractedLawyerBonus * 0.3 +
    behaviorFactor * 0.28 +
    extraServedMargin * 0.25 +
    bonusFactor * 0.75 +
    judgeBonus;
  return Math.min(0.92, Math.max(0.12, Number(raw.toFixed(3))));
}

export function getParoleChanceBreakdown(state: GameState): { totalPct: number; lawyerBonusPct: number; basePct: number } {
  const totalPct = Math.round(calculateParoleChance(state) * 100);
  const lawyerBonusPct = Math.round(getLawyerParoleBonus(state) * 30);
  return { totalPct, lawyerBonusPct, basePct: Math.max(0, totalPct - lawyerBonusPct) };
}

export interface ParoleStatus {
  active: boolean;
  daysLeft: number;
  roundsLeft: number;
  sentenceTotalDays: number;
}

/**
 * Condicional ativa: o jogador está em liberdade, mas a pena restante não
 * foi zerada — ela segue em `prisonDaysLeft` (e espelhada em
 * `paroleDaysLeft`/`paroleRoundsLeft`) e diminui a cada rodada. Saves
 * antigos sem esses campos simplesmente não têm condicional ativa.
 */
export function getParoleStatus(state: GameState): ParoleStatus {
  const daysLeft = Math.max(
    0,
    state.police.paroleDaysLeft ?? (state.police.paroleActive ? state.police.prisonDaysLeft || 0 : 0)
  );
  const active = Boolean(state.police.paroleActive) && !state.police.imprisoned && daysLeft > 0;
  return {
    active,
    daysLeft: active ? daysLeft : 0,
    roundsLeft: active ? Math.max(1, Math.ceil(daysLeft / 30)) : 0,
    sentenceTotalDays: active
      ? Math.max(daysLeft, state.police.paroleSentenceTotalDays || state.police.prisonSentenceTotalDays || daysLeft)
      : 0,
  };
}

export function isOnParole(state: GameState): boolean {
  return getParoleStatus(state).active;
}

/** Limpa os campos da condicional sem mexer na pena restante em prisonDaysLeft. */
function clearParoleFields(state: GameState): void {
  state.police.paroleActive = false;
  state.police.paroleDaysLeft = 0;
  state.police.paroleRoundsLeft = 0;
  state.police.paroleSentenceTotalDays = 0;
}

/**
 * Revoga a condicional: o jogador volta preso para cumprir a pena restante
 * (que continua em `prisonDaysLeft`) e o processo novo segue o curso
 * normal — se for condenado, a pena nova soma ao restante; se for
 * absolvido, continua preso até terminar o restante.
 */
export function revokeParole(
  state: GameState,
  reason?: string,
  options?: { preserveLawyerReduction?: boolean; cancelLawyerReduction?: boolean }
): boolean {
  const status = getParoleStatus(state);
  if (!status.active) return false;
  const remainingLabel = formatPrisonRemaining(status.daysLeft);
  clearParoleFields(state);
  state.police.paroleRevokedNoParole = !options?.preserveLawyerReduction;
  const wasImprisoned = state.police.imprisoned;
  state.police.imprisoned = true;
  state.police.prisonDaysLeft = status.daysLeft;
  // A contagem para uma nova condicional recomeça do restante revogado.
  state.police.prisonSentenceTotalDays = status.daysLeft;
  state.police.prisonGoodBehavior = Math.min(state.police.prisonGoodBehavior ?? 20, 35);
  state.police.prisonParoleBonus = 0;
  if (options?.preserveLawyerReduction) {
    state.police.paroleLawyerReductionPreserved = true;
    state.police.paroleLawyerReductionCancelled = false;
  } else {
    state.police.paroleRequiredPct = PAROLE_BASE_REQUIRED_PCT;
    state.police.paroleLawyerReductionPreserved = false;
    state.police.paroleLawyerReductionCancelled = Boolean(options?.cancelLawyerReduction);
  }
  state.police.prisonActivitiesDoneThisMonth = [];
  applyImprisonmentHappinessShock(state, wasImprisoned);
  addTimeline(
    state,
    'policia',
    'Condicional Revogada',
    reason
      ? `Sua liberdade condicional foi revogada por ${reason}. Você voltou ao presídio para cumprir 100% da pena restante de ${remainingLabel}, sem nova liberdade condicional, e o processo novo segue para julgamento.`
      : `Sua liberdade condicional foi revogada. Você voltou ao presídio para cumprir 100% da pena restante de ${remainingLabel}, sem nova liberdade condicional.`
  );
  return true;
}

/**
 * Advogado encerrado nesta rodada só pode ser recontratado na rodada
 * seguinte; qualquer outro advogado pode ser contratado de imediato.
 */
export function isLawyerRehireBlocked(state: GameState, tier: LawyerTier): boolean {
  if (!tier || tier === 'publico') return false;
  return (
    state.police.lawyerRescindedTier === tier &&
    (state.police.lawyerRescindedStep ?? -99) === (state.fortnightsElapsed || 0)
  );
}

export function cloneState(state: GameState): GameState {
  return JSON.parse(JSON.stringify(state)) as GameState;
}

function spendFunds(state: GameState, amount: number): boolean {
  if (!Number.isFinite(amount) || amount < 0) return false;
  const availCash = Math.max(0, state.finances.cash);
  const availBank = Math.max(0, state.finances.bankBalance);
  if (availCash + availBank < amount) {
    return false;
  }
  if (availCash >= amount) {
    state.finances.cash -= amount;
  } else {
    const rem = amount - availCash;
    state.finances.cash -= availCash;
    state.finances.bankBalance -= rem;
  }
  return true;
}

export function addTimeline(
  state: GameState,
  category: TimelineCategory,
  title: string,
  description: string,
  impact?: string
): void {
  const entry: TimelineEntry = {
    id: uid('tl'),
    age: state.character.age,
    day: state.character.currentDay || 1,
    month: state.character.currentMonth || 1,
    year: getCurrentYear(state.character),
    round: state.roundNumber ?? state.sandbox?.roundNumber ?? Math.max(1, (state.fortnightsElapsed || 0) + 1),
    category,
    title,
    description: stripAttributeLossesFromTimeline(description),
    impact: sanitizeTimelineImpact(impact),
  };
  state.timeline.unshift(entry);
  if (state.timeline.length > 280) {
    state.timeline = state.timeline.slice(0, 280);
  }
}


// =============================================================================
// Processo criminal acumulativo: crimes novos somam acusações ao processo
// ativo em vez de substituí-lo. O juiz julga o conjunto de uma só vez.
// =============================================================================

/** Rodadas de preparo do detido em flagrante antes do julgamento automático. */
export const TRIAL_PREP_ROUNDS = 2;
/** Rodadas para pagar a fiança concedida antes de cumprir a pena automaticamente. */
export const BAIL_PAYMENT_ROUNDS = 2;
/** Rodadas para iniciar o julgamento de processo aberto sem prisão imediata. */
export const OPEN_CASE_TRIAL_ROUNDS = 4;
/** Chance de prisão em flagrante ao ser pego em um mini-game de crime. */
export const MINIGAME_FLAGRANTE_CHANCE = 0.1;

/**
 * Ao ser pego em um mini-game de crime: 10% de prisão em flagrante (detido
 * aguardando julgamento) e 90% de processo aberto sem prisão imediata.
 */
export function rollMinigameCaughtInTheAct(rng: () => number): boolean {
  return rng() < MINIGAME_FLAGRANTE_CHANCE;
}

/** Une os nomes das acusações de forma legível: "A; B e C". */
export function formatLegalChargeList(names: string[]): string {
  if (names.length <= 1) return names[0] ?? '';
  return `${names.slice(0, -1).join('; ')} e ${names[names.length - 1]}`;
}

function legalChargeFromCaseFields(c: LegalCase): LegalCharge {
  return {
    charge: c.charge,
    severity: c.severity,
    bailAmount: c.bailAmount,
    isOrganizedCrime: c.isOrganizedCrime,
    nonBailable: c.nonBailable,
    isHeinous: c.isHeinous,
    isHomicide: c.isHomicide,
    isAggravated: c.isAggravated,
    caughtInTheAct: c.caughtInTheAct,
  };
}

/**
 * Normaliza um processo (inclusive de save antigo, sem `charges`): garante a
 * lista de acusações, sincroniza gravidade máxima, flags (OU de todas as
 * acusações) e o texto legível em `charge`. Não recalcula `bailAmount` a
 * partir das acusações para não desfazer redução de fiança já concedida por
 * favor judicial; a soma é mantida na acumulação. Prazos ausentes ganham o
 * padrão de duas rodadas, sem punição retroativa.
 */
export function normalizeLegalCase(c: LegalCase): LegalCase {
  if (!Array.isArray(c.charges) || c.charges.length === 0) {
    c.charges = [legalChargeFromCaseFields(c)];
  }
  const charges = c.charges;
  const gravest = charges.reduce((best, ch) => (ch.severity > best.severity ? ch : best), charges[0]);
  if (c.severity > gravest.severity) gravest.severity = c.severity;
  const flagKeys = [
    'isOrganizedCrime',
    'nonBailable',
    'isHeinous',
    'isHomicide',
    'isAggravated',
    'caughtInTheAct',
  ] as const;
  for (const key of flagKeys) {
    if (c[key] && !charges.some((ch) => ch[key])) gravest[key] = true;
  }
  c.severity = charges.reduce<1 | 2 | 3>((max, ch) => (ch.severity > max ? ch.severity : max), 1);
  c.isOrganizedCrime = charges.some((ch) => ch.isOrganizedCrime);
  c.nonBailable = charges.some((ch) => ch.nonBailable);
  c.isHeinous = charges.some((ch) => ch.isHeinous);
  c.isHomicide = charges.some((ch) => ch.isHomicide);
  c.isAggravated = charges.some((ch) => ch.isAggravated);
  c.caughtInTheAct = charges.some((ch) => ch.caughtInTheAct);
  c.charge = formatLegalChargeList(charges.map((ch) => ch.charge));
  if (c.bailGrantedByJudge && c.bailRoundsLeft === undefined) {
    c.bailRoundsLeft = BAIL_PAYMENT_ROUNDS;
  }
  if (c.mandatoryTrial) {
    c.detainedAwaitingTrial = true;
    c.bailGrantedByJudge = false;
    c.bailRoundsLeft = undefined;
    c.trialPrepRoundsLeft = undefined;
    c.trialRoundsLeft = undefined;
    c.nonBailable = true;
  }
  if (c.detainedAwaitingTrial && !c.mandatoryTrial && c.trialPrepRoundsLeft === undefined) {
    c.trialPrepRoundsLeft = TRIAL_PREP_ROUNDS;
  }
  if (!c.detainedAwaitingTrial && !c.bailGrantedByJudge && !c.mandatoryTrial && c.trialRoundsLeft === undefined) {
    c.trialRoundsLeft = OPEN_CASE_TRIAL_ROUNDS;
  }
  return c;
}

/** Acusações do processo, já normalizadas (save antigo vira lista de uma). */
export function getLegalCaseCharges(c: LegalCase): LegalCharge[] {
  const copy: LegalCase = {
    ...c,
    charges: Array.isArray(c.charges) ? c.charges.map((ch) => ({ ...ch })) : undefined,
  };
  return normalizeLegalCase(copy).charges ?? [];
}

/** Nomes de todas as acusações do processo, na ordem em que foram acumuladas. */
export function getLegalChargeNames(c: LegalCase): string[] {
  return getLegalCaseCharges(c).map((ch) => ch.charge);
}

/**
 * Detenção aguardando julgamento: o jogador fica preso (`imprisoned`), mas
 * sem pena fictícia — `prisonDaysLeft` não é alterado (continua zero para
 * quem não cumpre outra pena, e o avanço de rodada não o decrementa nem
 * solta o detido). As atividades e a condicional do presídio ficam
 * bloqueadas até a condenação; contratar advogado e ir a julgamento antes
 * do prazo continuam disponíveis.
 */
function startDetentionAwaitingTrial(state: GameState, c: LegalCase): void {
  c.detainedAwaitingTrial = true;
  c.trialPrepRoundsLeft = TRIAL_PREP_ROUNDS;
  const wasImprisoned = state.police.imprisoned;
  state.police.imprisoned = true;
  applyImprisonmentHappinessShock(state, wasImprisoned);
}

/** Solta o detido somente se ele não estiver cumprindo outra pena. */
function releaseDetentionIfNoSentence(state: GameState): void {
  if ((state.police.prisonDaysLeft || 0) <= 0 && !state.police.isLifeSentence) {
    state.police.imprisoned = false;
  }
}

/**
 * Abre o processo ou acumula a nova acusação no processo ativo: gravidade é
 * a máxima, fiança é a soma, força das provas é a maior mais bônus por
 * acusação extra (teto de noventa e sete por cento) e as flags são o OU de
 * todas. Se o processo já tinha fiança concedida e ainda não paga, novo
 * crime nesse período revoga a fiança: o jogador é preso automaticamente e
 * aguarda iniciar o julgamento do somatório, sem direito à fiança e com o
 * resto do jogo inativo. Crime em flagrante detém o jogador aguardando
 * julgamento com duas rodadas de preparo.
 */
export function addOrAccumulateCase(
  state: GameState,
  novoCaso: LegalCase,
  options?: { committedNewCrime?: boolean }
): LegalCase {
  normalizeLegalCase(novoCaso);
  // Processo novo durante a liberdade condicional revoga o benefício: volta
  // preso para cumprir a pena restante e o processo novo segue normalmente.
  const hadContractedLawyer = migrateLawyerTier(state.police.lawyerTier) !== 'publico';
  const paroleWasRevoked = revokeParole(state, `novo processo de ${novoCaso.charge}`, {
    preserveLawyerReduction: Boolean(novoCaso.caughtInTheAct && hadContractedLawyer),
    cancelLawyerReduction: Boolean(novoCaso.caughtInTheAct && !hadContractedLawyer),
  });
  const existing = state.police.activeCase;
  if (!existing) {
    state.police.activeCase = novoCaso;
    if (paroleWasRevoked) {
      novoCaso.trialRoundsLeft = undefined;
      startDetentionAwaitingTrial(state, novoCaso);
    } else if (novoCaso.caughtInTheAct) {
      novoCaso.trialRoundsLeft = undefined;
      startDetentionAwaitingTrial(state, novoCaso);
    } else if (novoCaso.trialRoundsLeft === undefined) {
      novoCaso.trialRoundsLeft = OPEN_CASE_TRIAL_ROUNDS;
    }
    return novoCaso;
  }
  normalizeLegalCase(existing);
  // Acusação passiva (denúncia do fisco, operação, evento) reabre o julgamento
  // do conjunto, mas não revoga a fiança como reincidência: revogar, prender e
  // obrigar o julgamento só quando o jogador comete outro crime no período.
  const committedNewCrime = options?.committedNewCrime !== false;
  const wasBailGranted = Boolean(existing.bailGrantedByJudge) && committedNewCrime;
  const reopenTrial = Boolean(existing.bailGrantedByJudge) && !committedNewCrime;
  const newCharges = novoCaso.charges ?? [];
  existing.charges = [...(existing.charges ?? []), ...newCharges];
  existing.bailAmount = Math.max(0, existing.bailAmount || 0) + Math.max(0, novoCaso.bailAmount || 0);
  existing.evidenceStrength = Math.min(
    97,
    Math.max(existing.evidenceStrength || 0, novoCaso.evidenceStrength || 0) +
      5 * Math.max(1, newCharges.length)
  );
  existing.interrogated = existing.interrogated || novoCaso.interrogated;
  if (wasBailGranted) {
    existing.bailGrantedByJudge = false;
    existing.sentencedDays = undefined;
    existing.sentencedLife = undefined;
    existing.bailRoundsLeft = undefined;
    existing.trialRoundsLeft = undefined;
    existing.trialPrepRoundsLeft = undefined;
    existing.bailRevokedByRecidivism = true;
    existing.mandatoryTrial = true;
    existing.nonBailable = true;
  } else if (reopenTrial) {
    existing.bailGrantedByJudge = false;
    existing.sentencedDays = undefined;
    existing.sentencedLife = undefined;
    existing.bailRoundsLeft = undefined;
    existing.trialRoundsLeft = OPEN_CASE_TRIAL_ROUNDS;
  } else if (!existing.detainedAwaitingTrial && !novoCaso.caughtInTheAct) {
    // Acusação nova em processo aberto reinicia o prazo de preparo.
    existing.trialRoundsLeft = OPEN_CASE_TRIAL_ROUNDS;
  }
  normalizeLegalCase(existing);
  if (wasBailGranted) {
    existing.detainedAwaitingTrial = true;
    const wasImprisoned = state.police.imprisoned;
    state.police.imprisoned = true;
    applyImprisonmentHappinessShock(state, wasImprisoned);
  } else if (novoCaso.caughtInTheAct || paroleWasRevoked) {
    existing.trialRoundsLeft = undefined;
    startDetentionAwaitingTrial(state, existing);
  }
  return existing;
}

function rollChargeSentenceDays(
  state: GameState,
  charge: LegalCharge,
  rng: () => number
): { days: number; life: boolean } {
  if (charge.isHomicide) {
    const hasPriorHomicide = state.police.criminalRecord.some(
      (rec) => rec.toLowerCase().includes('homicídio') || rec.toLowerCase().includes('assassinato')
    );
    if ((charge.isAggravated && rng() < 0.35) || hasPriorHomicide) {
      return { days: 36500, life: true };
    }
    const years = 20 + Math.floor(rng() * 16);
    return { days: years * 360, life: false };
  }
  if (charge.isHeinous) {
    const years = 8 + Math.floor(rng() * 11);
    return { days: years * 360, life: false };
  }
  if (charge.severity === 1) {
    return { days: (6 + Math.floor(rng() * 7)) * 30, life: false };
  }
  if (charge.severity === 2) {
    return { days: (14 + Math.floor(rng() * 13)) * 30, life: false };
  }
  return { days: (28 + Math.floor(rng() * 21)) * 30, life: false };
}

/**
 * Julgamento do conjunto de acusações do processo ativo. A pena soma a pena
 * de cada acusação (prisão perpétua domina o total), a chance de absolvição
 * piora com mais acusações e a fiança é o total acumulado.
 */
export interface RecidivismInfo {
  /** Condenações anteriores registradas na ficha. */
  priorConvictions: number;
  /** Crime atual já cometido antes, quando houver. */
  sameCrime: string | null;
}

/** Reincidência a partir dos antecedentes: condenações anteriores e mesmo crime. */
export function getRecidivismInfo(
  criminalRecord: string[],
  chargeNames: string[]
): RecidivismInfo {
  const records = (criminalRecord ?? []).filter(
    (rec) => typeof rec === 'string' && !rec.startsWith('Ocorrência Juvenil')
  );
  const sameCrime =
    chargeNames.find((name) =>
      records.some((rec) => rec.toLowerCase().includes(name.toLowerCase()))
    ) ?? null;
  return { priorConvictions: records.length, sameCrime };
}

interface TrialResolution {
  message: string;
  success: boolean;
  acquitted: boolean;
  sentencedLife: boolean;
  assetsConfiscated: boolean;
  penaltyLabel: string;
  bailGranted: boolean;
  bailAmount?: number;
  charge: string;
  charges: string[];
  lawyerName: string;
  /** Crime repetido de condenação anterior, para a fala formal do juiz. */
  recidivistSameCrime?: string | null;
  /** Crime ligado à máfia, para a fala formal do juiz. */
  organizedCrime?: boolean;
}

function resolveTrial(state: GameState, rng: () => number): TrialResolution {
  const c = normalizeLegalCase(state.police.activeCase as LegalCase);
  const charges = c.charges ?? [];
  const chargeCount = Math.max(1, charges.length);
  const recidivism = getRecidivismInfo(
    state.police.criminalRecord,
    charges.map((ch) => ch.charge)
  );
  const lawyer = LAWYER_OPTIONS[getEffectiveLawyerTier(state)];
  const judgeBonus = getPoliticalTrialBonus(state);
  const acquittalChance = Math.min(
    0.92,
    Math.max(
      0.1 - Math.min(0.05, (chargeCount - 1) * 0.02),
      (lawyer.defenseBonus + judgeBonus + state.character.attributes.reputacao * 0.3 - c.evidenceStrength * 0.5) /
        100 +
        0.28 -
        (chargeCount - 1) * 0.07
    )
  );
  if (!c.mandatoryTrial && !c.bailRevokedByRecidivism && rng() < acquittalChance) {
    const wasDetained = Boolean(c.detainedAwaitingTrial);
    state.police.activeCase = null;
    if (wasDetained) releaseDetentionIfNoSentence(state);
    state.police.suspicion = clampSuspicion(state.police.suspicion - 25, state.police.fugitive);
    state.careerStats.lawsuitsWon += 1;
    const remainingAfterAcquittal =
      state.police.imprisoned && (state.police.prisonDaysLeft || 0) > 0
        ? ` A absolvição não apaga a pena restante da condicional revogada: restam ${formatPrisonRemaining(state.police.prisonDaysLeft)} para cumprir.`
        : '';
    addTimeline(
      state,
      'policia',
      'Absolvido no Tribunal',
      (chargeCount > 1
        ? `Sua defesa (${lawyer.name}) derrotou todas as acusações: ${c.charge}.`
        : `Sua defesa (${lawyer.name}) derrotou a acusação de ${c.charge}.`) + remainingAfterAcquittal
    );
    checkAndUnlockAchievements(state);
    return {
      message: 'Você foi ABSOLVIDO pelo tribunal!',
      success: true,
      acquitted: true,
      sentencedLife: false,
      assetsConfiscated: false,
      penaltyLabel: 'Absolvido',
      bailGranted: false,
      charge: c.charge,
      charges: charges.map((ch) => ch.charge),
      lawyerName: lawyer.name,
    };
  }

  let sentencedLife = false;
  let newDays = 0;
  for (const charge of charges) {
    const rolled = rollChargeSentenceDays(state, charge, rng);
    if (rolled.life) sentencedLife = true;
    newDays += rolled.days;
  }
  if (sentencedLife) newDays = 36500;

  const priorFugitiveDays = state.police.fugitive ? Math.max(0, state.police.fugitiveDaysOwed || 0) : 0;
  const totalDays = sentencedLife ? 36500 : (state.police.prisonDaysLeft || 0) + priorFugitiveDays + newDays;
  const sentenceLabel = formatPrisonRemaining(newDays, sentencedLife);
  const totalLabel = formatPrisonRemaining(totalDays, sentencedLife || state.police.isLifeSentence);

  const detainedWithoutSentence =
    Boolean(c.detainedAwaitingTrial) &&
    (state.police.prisonDaysLeft || 0) <= 0 &&
    !state.police.isLifeSentence;
  const canGrantBail =
    !c.mandatoryTrial &&
    !c.bailRevokedByRecidivism &&
    !sentencedLife &&
    !c.isHomicide &&
    !c.isHeinous &&
    !c.nonBailable &&
    (!state.police.imprisoned || detainedWithoutSentence) &&
    !state.police.fugitive;
  // Reincidente tem chance menor de fiança; repetir o mesmo crime pesa mais.
  const recidivismBailPenalty =
    Math.min(0.36, recidivism.priorConvictions * 0.12) +
    (recidivism.sameCrime ? 0.08 : 0);
  const bailGrantChance = canGrantBail
    ? Math.max(
        0.02,
        (c.severity === 1 ? 0.6 : c.severity === 2 ? 0.45 : 0.28) -
          (chargeCount - 1) * 0.05 -
          recidivismBailPenalty +
          lawyer.defenseBonus * 0.004
      )
    : 0;
  if (canGrantBail && rng() < bailGrantChance) {
    const wasDetained = Boolean(c.detainedAwaitingTrial);
    // A sentença com fiança já inclui a pena restante da condicional.
    clearParoleFields(state);
    c.bailGrantedByJudge = true;
    c.sentencedDays = totalDays;
    c.sentencedLife = false;
    c.bailRoundsLeft = BAIL_PAYMENT_ROUNDS;
    c.detainedAwaitingTrial = false;
    c.trialPrepRoundsLeft = undefined;
    if (wasDetained) releaseDetentionIfNoSentence(state);
    addTimeline(
      state,
      'policia',
      'Sentença com Direito à Fiança',
      `O juiz condenou você a ${sentenceLabel} por "${c.charge}", mas concedeu o direito de responder em liberdade mediante fiança de ${formatCurrency(c.bailAmount)}.`
    );
    return {
      message: `Condenado a ${sentenceLabel} com direito à fiança de ${formatCurrency(c.bailAmount)}! Você tem duas rodadas para pagar ou cumprir a pena.`,
      success: false,
      acquitted: false,
      sentencedLife: false,
      assetsConfiscated: false,
      penaltyLabel: sentenceLabel,
      bailGranted: true,
      bailAmount: c.bailAmount,
      charge: c.charge,
      charges: charges.map((ch) => ch.charge),
      lawyerName: lawyer.name,
      recidivistSameCrime: recidivism.sameCrime,
      organizedCrime: Boolean(c.isOrganizedCrime),
    };
  }

  // Condenação encerra qualquer condicional: a pena nova já somou o restante.
  clearParoleFields(state);
  state.police.criminalRecord.push(
    sentencedLife
      ? `${c.charge} (Prisão Perpétua)`
      : priorFugitiveDays > 0
      ? `${c.charge} (${sentenceLabel} + pena pendente = ${totalLabel})`
      : `${c.charge} (${sentenceLabel})`
  );
  state.police.activeCase = null;
  const wasImprisoned = state.police.imprisoned;
  state.police.imprisoned = true;
  if (sentencedLife) {
    state.police.isLifeSentence = true;
  }
  applyImprisonmentHappinessShock(state, wasImprisoned);
  state.police.fugitive = false;
  state.police.fugitiveDaysOwed = 0;
  state.police.suspicion = Math.min(100, state.police.suspicion);
  state.police.prisonDaysLeft = totalDays;
  state.police.prisonSentenceTotalDays = Math.max(
    totalDays,
    (state.police.prisonSentenceTotalDays || 0) + priorFugitiveDays + newDays
  );
  state.police.prisonCrimeSeverity = c.severity;
  state.police.prisonGoodBehavior = priorFugitiveDays > 0 ? 10 : 20;
  state.police.prisonParoleBonus = 0;
  if (!state.police.paroleLawyerReductionPreserved) {
    state.police.paroleRequiredPct = PAROLE_BASE_REQUIRED_PCT;
  }
  state.police.prisonActivitiesDoneThisMonth = [];
  state.police.prisonConfiscated = false;
  state.character.job = null;
  state.character.jobAsCover = false;
  state.careerStats.arrests += 1;
  addTimeline(
    state,
    'policia',
    sentencedLife ? 'Condenação: Prisão Perpétua' : 'Condenação Judicial',
    sentencedLife
      ? `Condenado à Prisão Perpétua por "${c.charge}".`
      : priorFugitiveDays > 0
      ? `Condenado a ${sentenceLabel} por "${c.charge}", somados à pena pendente da fuga (${formatPrisonRemaining(priorFugitiveDays)}). Total: ${totalLabel}.`
      : `Condenado a ${sentenceLabel} por "${c.charge}".`
  );

  const trialDetails = {
    success: false,
    acquitted: false,
    sentencedLife,
    assetsConfiscated: Boolean(c.isOrganizedCrime),
    penaltyLabel: sentencedLife ? 'Prisão Perpétua' : totalLabel,
    bailGranted: false,
    charge: c.charge,
    charges: charges.map((ch) => ch.charge),
    lawyerName: lawyer.name,
    recidivistSameCrime: recidivism.sameCrime,
    organizedCrime: Boolean(c.isOrganizedCrime),
  };
  if (c.isOrganizedCrime) {
    confiscateOrganizedCrimeAssets(state, c.charge);
    return {
      ...trialDetails,
      message: sentencedLife
        ? `Condenado à Prisão Perpétua por crime ligado à máfia! Seus bens e conta bancária foram confiscados.`
        : priorFugitiveDays > 0
        ? `Condenado a ${totalLabel} (incluindo pena pendente da fuga) por crime ligado à máfia! Seus bens e conta bancária foram confiscados.`
        : `Condenado a ${sentenceLabel} por crime ligado à máfia! Seus bens e conta bancária foram confiscados pela justiça.`,
    };
  }
  return {
    ...trialDetails,
    message: sentencedLife
      ? `Condenado à Prisão Perpétua por "${c.charge}".`
      : priorFugitiveDays > 0
      ? `Condenado a ${totalLabel} de prisão por "${c.charge}" (somada à pena anterior da fuga).`
      : `Condenado a ${sentenceLabel} de prisão por "${c.charge}".`,
  };
}

/** Cumpre a pena da sentença com fiança, por escolha ou por prazo vencido. */
function applyPrisonSentenceFromBail(
  state: GameState,
  automatic: boolean
): { message: string; success: boolean } {
  const c = normalizeLegalCase(state.police.activeCase as LegalCase);
  const totalDays = Math.max(30, c.sentencedDays || c.severity * 180);
  const totalLabel = formatPrisonRemaining(totalDays, Boolean(c.sentencedLife));
  clearParoleFields(state);
  state.police.criminalRecord.push(`${c.charge} (${totalLabel})`);
  state.police.activeCase = null;
  const wasImprisoned = state.police.imprisoned;
  state.police.imprisoned = true;
  if (c.sentencedLife) state.police.isLifeSentence = true;
  applyImprisonmentHappinessShock(state, wasImprisoned);
  state.police.fugitive = false;
  state.police.fugitiveDaysOwed = 0;
  state.police.suspicion = Math.min(100, state.police.suspicion);
  state.police.prisonDaysLeft = Math.max(state.police.prisonDaysLeft || 0, totalDays);
  state.police.prisonSentenceTotalDays = Math.max(
    state.police.prisonDaysLeft,
    (state.police.prisonSentenceTotalDays || 0) + totalDays
  );
  state.police.prisonCrimeSeverity = c.severity;
  state.police.prisonGoodBehavior = 20;
  state.police.prisonParoleBonus = 0;
  if (!state.police.paroleLawyerReductionPreserved) {
    state.police.paroleRequiredPct = PAROLE_BASE_REQUIRED_PCT;
  }
  state.police.prisonActivitiesDoneThisMonth = [];
  state.police.prisonConfiscated = false;
  state.character.job = null;
  state.character.jobAsCover = false;
  state.careerStats.arrests += 1;
  addTimeline(
    state,
    'policia',
    automatic ? 'Fiança Não Paga no Prazo' : 'Condenação Judicial',
    automatic
      ? `O prazo para recolher a fiança de ${formatCurrency(c.bailAmount)} terminou sem pagamento. Você começou a cumprir a pena de ${totalLabel} por "${c.charge}".`
      : `Você optou por cumprir pena de ${totalLabel} por "${c.charge}".`
  );
  if (c.isOrganizedCrime) {
    confiscateOrganizedCrimeAssets(state, c.charge);
  }
  return {
    message: automatic
      ? `O prazo para pagar a fiança terminou. Você foi encaminhado ao presídio por ${totalLabel}.`
      : `Encaminhado ao presídio por ${totalLabel}.`,
    success: false,
  };
}

/**
 * Prazos do processo no avanço de rodada: preparo do detido em flagrante e
 * pagamento da fiança concedida, cada um de até duas rodadas. Ao zerar, o
 * julgamento acontece automaticamente ou a pena começa a ser cumprida.
 */
function processLegalCaseDeadlines(state: GameState, rng: () => number, logs: string[]): void {
  const c = state.police.activeCase;
  if (!c || !state.character.alive) return;
  const deadlineWasUndefined =
    (Boolean(c.bailGrantedByJudge) && c.bailRoundsLeft === undefined) ||
    (Boolean(c.detainedAwaitingTrial) && c.trialPrepRoundsLeft === undefined) ||
    (!c.bailGrantedByJudge && !c.detainedAwaitingTrial && c.trialRoundsLeft === undefined);
  normalizeLegalCase(c);
  if (c.mandatoryTrial) return;
  if (deadlineWasUndefined) return;
  if (c.bailGrantedByJudge) {
    c.bailRoundsLeft = (c.bailRoundsLeft ?? BAIL_PAYMENT_ROUNDS) - 1;
    if (c.bailRoundsLeft <= 0) {
      logs.push(applyPrisonSentenceFromBail(state, true).message);
    } else {
      logs.push(
        `Prazo para pagar a fiança: uma rodada.`
      );
    }
    return;
  }
  if (c.detainedAwaitingTrial) {
    c.trialPrepRoundsLeft = (c.trialPrepRoundsLeft ?? TRIAL_PREP_ROUNDS) - 1;
    if (c.trialPrepRoundsLeft <= 0) {
      logs.push('O prazo de preparo terminou e você foi levado a julgamento automaticamente.');
      logs.push(resolveTrial(state, rng).message);
    } else {
      logs.push(
        'Você está detido aguardando julgamento. Resta uma rodada de preparo antes do julgamento automático.'
      );
    }
    return;
  }
  // Processo aberto sem prisão: quatro rodadas para iniciar o julgamento.
  // Passado o prazo sem o jogador iniciar, na rodada seguinte o julgamento
  // acontece automaticamente, com a cena do juiz falando a sentença.
  const roundsLeft = c.trialRoundsLeft ?? OPEN_CASE_TRIAL_ROUNDS;
  if (roundsLeft <= 0) {
    const res = resolveTrial(state, rng);
    state.pendingTrialCutscene = {
      charge: res.charge,
      charges: res.charges,
      lawyerName: res.lawyerName,
      acquitted: res.acquitted,
      sentencedLife: res.sentencedLife,
      assetsConfiscated: res.assetsConfiscated,
      verdictMessage: res.message,
      penaltyLabel: res.penaltyLabel,
      bailGranted: res.bailGranted,
      bailAmount: res.bailAmount,
      recidivistSameCrime: res.recidivistSameCrime ?? null,
      organizedCrime: Boolean(res.organizedCrime),
    };
    logs.push('O prazo do processo terminou e o julgamento foi realizado.');
    logs.push(res.message);
    return;
  }
  c.trialRoundsLeft = roundsLeft - 1;
  if (c.trialRoundsLeft === 0) {
    logs.push(
      `Última rodada para ir a julgamento pelo processo de ${c.charge}.`
    );
  } else if (c.trialRoundsLeft === 1) {
    logs.push(`Resta uma rodada para ir a julgamento pelo processo de ${c.charge}.`);
  }
}

export function calculateBusinessAnnual(biz: Business): { revenue: number; expense: number; heat: number } {
  const levelMultiplier = 1 + (biz.level - 1) * 0.48;
  const staffRatio = biz.maxStaff > 0 ? 0.72 + (biz.staffCount / biz.maxStaff) * 0.68 : 1;
  const conditionFactor = Math.max(0.45, biz.condition / 100);
  const illicitBonus = biz.illicitFront ? 1.55 : 1.0;

  const revenue = Math.round(biz.baseRevenue * levelMultiplier * staffRatio * conditionFactor * illicitBonus);
  const staffWages = biz.staffCount * 680;
  const accountantAnnual = biz.accountant ? getAccountantMonthlyTotalCost(biz.accountant) * 12 : 0;
  const expense = Math.round(biz.baseExpense * (1 + (biz.level - 1) * 0.22) + staffWages + accountantAnnual);
  const heat = biz.illicitFront ? 6 + biz.level * 2 : 0;
  return { revenue, expense, heat };
}

export function calculateNetWorth(state: GameState): number {
  const propertiesVal = state.finances.properties.reduce(
    (sum, p) => sum + (p.rentedFromStore ? 0 : p.value),
    0
  );
  const vehiclesVal = state.finances.vehicles.reduce(
    (sum, v) => sum + (v.rentedFromStore ? 0 : v.value),
    0
  );
  const investmentsVal = state.finances.investments.reduce((sum, i) => sum + i.currentValue, 0);
  const businessVal = state.businesses.reduce((sum, b) => sum + b.value, 0);
  const debtVal = state.finances.debts.reduce((sum, d) => sum + d.principal, 0);
  return Math.round(
    state.finances.cash +
      state.finances.bankBalance +
      propertiesVal +
      vehiclesVal +
      investmentsVal +
      businessVal -
      debtVal
  );
}

export function getCharacterCargoLabel(state: GameState): string {
  if (state.police.activeCase?.detainedAwaitingTrial && state.police.imprisoned) {
    return 'Detido';
  }
  if (state.police.imprisoned) {
    return `Preso (${formatPrisonRemaining(state.police.prisonDaysLeft)})`;
  }
  if (state.membership) {
    const org = state.organizations.find((o) => o.id === state.membership?.orgId);
    const rankLabel = getOrgRankLabel(state.membership.rank, org?.id);
    return `${rankLabel} · ${org?.name || 'Família'}`;
  }
  if (state.character.job) {
    return state.character.job.title;
  }
  if (state.businesses.length > 0) {
    return 'Empresário';
  }
  if (state.character.age < 18) {
    if (state.character.age <= 3) return 'Bebê';
    if (state.character.age <= 8) return 'Criança';
    if (state.character.age <= 13) return 'Pré-Adolescente';
    return 'Adolescente';
  }
  return 'Associado';
}

function hashStringDeterministic(value: string): number {
  let h = 2166136261;
  for (let i = 0; i < value.length; i++) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/**
 * Calcula ou retorna o atributo Riqueza (0-100) de um personagem em Relacionamentos.
 * Mantém compatibilidade com saves antigos derivando de forma determinística a partir do cargo/profissão.
 */
export function getRelationshipWealth(person: Pick<RelationshipPerson, 'id' | 'wealth' | 'mafiaRank' | 'orgId' | 'profession' | 'role' | 'age'>): number {
  if (typeof person.wealth === 'number' && Number.isFinite(person.wealth)) {
    return clamp(Math.round(person.wealth), 0, 100);
  }
  const seed = hashStringDeterministic(`${person.id}:${person.profession}:${person.role}`);
  const jitter = (seed % 15) - 7; // -7..+7
  const prof = (person.profession || '').toLowerCase();

  let base = 42;
  if (person.mafiaRank === 'Chefe') base = 94;
  else if (person.mafiaRank === 'Subchefe') base = 86;
  else if (person.mafiaRank === 'Conselheiro') base = 83;
  else if (person.mafiaRank === 'Caporegime') base = 74;
  else if (person.mafiaRank === 'Soldado') base = 58;
  else if (person.mafiaRank === 'Associado') base = 44;
  else if (person.age < 16) base = 18;
  else if (/(juiz|desembargador|banqueir|empres[áa]ri|diretor|executivo|investidor|magnata|dono|milion)/.test(prof)) base = 84;
  else if (/(m[ée]dic|cirurgi|advogad|promotor|engenheir|arquitet|piloto|contador|delegad)/.test(prof)) base = 74;
  else if (/(professor|enfermeir|jornalista|chef|comerciante|gerente|corretor|detetive|policial)/.test(prof)) base = 56;
  else if (/(mec[âa]nic|eletricista|barbeir|gar[çc]om|motorista|porteiro|vendedor|balconista|oper[áa]ri|padeir)/.test(prof)) base = 36;
  else if (/(estudante|estagi[áa]ri|desempregad|aposentad|aprendiz)/.test(prof)) base = 26;
  else if (person.role === 'Pai' || person.role === 'Mãe') base = 46;
  else if (person.role === 'Avô' || person.role === 'Avó') base = 38;
  else if (person.orgId) base = 52;

  return clamp(base + jitter, 5, 100);
}



const RELAX_SCENES = [
  'Você apagou cedo e dormiu oito horas seguidas sem interrupções.',
  'Você tirou um cochilo profundo e acordou com a mente renovada.',
  'Você descansou bem a noite inteira e recuperou toda a disposição.',
  'Você dormiu tranquilamente ouvindo a chuva leve do lado de fora.',
  'Você teve uma noite de sono pesado e acordou com a cabeça leve.',
];

const HOBBY_SCENES = [
  'Você passou a tarde desmontando e consertando um rádio antigo na bancada até ele voltar a tocar.',
  'Você desenhou fachadas e becos de New Nort em um caderno enquanto tomava um café forte.',
  'Você praticou truques de baralho diante do espelho até dominar o corte falso.',
  'Você cuidou da oficina improvisada lixando madeira e restaurando uma velha caixa de relógios.',
  'Você preparou receitas novas na cozinha testando temperos até acertar o ponto.',
  'Você passou horas montando maquetes e organizando sua coleção pessoal com calma.',
];

const MUSIC_SCENES = [
  'Você colocou um disco de jazz antigo na vitrola e deixou o saxofone preencher a sala inteira.',
  'Você sentou perto da janela ouvindo blues clássico enquanto as luzes da cidade acendiam.',
  'Você sintonizou uma rádio noturna independente e descobriu faixas marcantes dos anos 70.',
  'Você ouviu soul e rock clássico no volume alto para espantar o cansaço da rotina.',
  'Você revirou uma pilha de fitas antigas e passou uma hora relembrando músicas da juventude.',
];

const MEDITATE_SCENES = [
  'Você caminhou pelo parque logo ao amanhecer, ouvindo o vento nas árvores e respirando fundo.',
  'Você subiu no terraço com uma xícara de chá e passou vinte minutos em silêncio olhando a baía.',
  'Você fez alongamentos calmos no chão da sala e treinou respiração profunda até desacelerar.',
  'Você percorreu o calçadão vazio antes do trânsito começar, limpando a cabeça de preocupações.',
  'Você se sentou em um banco sombreado na praça e ficou apenas observando o movimento tranquilo.',
];

const FRIEND_MEET_ADULT = [
  'Vocês puxaram papo no balcão de um bar debatendo um jogo de boxe e dividiram a próxima rodada.',
  'Vocês se ajudaram a trocar um pneu na avenida chuvosa e acabaram tomando café juntos depois.',
  'Vocês dividiram a última mesa livre de uma lanchonete cheia e a conversa rendeu por horas.',
  'Vocês se conheceram em uma noite de sinuca no bairro e rapidamente criaram afinidade.',
  'Amigos em comum apresentaram vocês em um churrasco de domingo e logo trocaram contato.',
];

const FRIEND_MEET_YOUTH = [
  'Vocês se conheceram disputando partida no fliperama do bairro e riram o resto da tarde.',
  'Vocês fizeram dupla em um trabalho da escola e descobriram gostar das mesmas coisas.',
  'Vocês se esbarraram na quadra da praça e passaram horas jogando juntos.',
];

const ROMANCE_MEET_SCENES = [
  'Vocês trocaram olhares em uma cafeteria movimentada e a conversa não teve fim até o fechamento.',
  'Vocês se conheceram em uma noite de jazz ao vivo e dançaram bem perto do palco.',
  'Vocês esbarraram em uma livraria do centro e descobriram o mesmo gosto por romances policiais.',
  'Conhecidos apresentaram vocês em um jantar animado e logo marcaram o próximo encontro.',
  'Vocês dividiram o guarda-chuva esperando o ônibus e acabaram jantando em uma cantina italiana.',
];

export function getCareerTrajectory(state: GameState): string {
  const netWorth = calculateNetWorth(state);
  const org = state.membership;
  if (state.police.imprisoned && state.police.prisonDaysLeft >= 3600) {
    return 'Condenado de Alta Periculosidade';
  }
  if (org?.rank === 'Chefe') {
    return getOrgRankLabel('Chefe', org.orgId);
  }
  if (org && (org.rank === 'Subchefe' || org.rank === 'Conselheiro')) {
    return 'Cúpula da Máfia';
  }
  if (state.businesses.length >= 3 && netWorth >= 1000000 && !org) {
    return 'Império Empresarial';
  }
  if (state.character.formerCriminal && !org && state.police.suspicion < 25) {
    return 'Sobrevivente Regenerado';
  }
  if (state.businesses.length >= 1 && state.character.attributes.reputacao >= 65 && !org) {
    return 'Empresário Respeitado';
  }
  if (org) {
    return `Membro Ativo (${org.rank})`;
  }
  if (state.character.job) {
    return `Carreira Civil · ${state.character.job.title}`;
  }
  return state.character.age < 18 ? 'Em Formação' : 'Associado';
}

function confiscateOrganizedCrimeAssets(state: GameState, reasonLabel: string): string {
  const seizedBank = state.finances.bankBalance;
  const seizedProps = state.finances.properties.length;
  const seizedVehs = state.finances.vehicles.length;
  const seizedBiz = state.businesses.length;
  const seizedInv = state.finances.investments.length;

  state.finances.bankBalance = 0;
  state.finances.properties = [];
  state.finances.vehicles = [];
  state.businesses = [];
  state.finances.investments = [];
  state.police.prisonConfiscated = true;

  const summary = `Confisco Judicial (${reasonLabel}): saldo bancário (${formatCurrency(seizedBank)}), ${seizedProps} imóvel(is), ${seizedVehs} veículo(s), ${seizedBiz} empresa(s) e ${seizedInv} investimento(s) apreendidos pelo Estado.`;
  addTimeline(state, 'policia', 'Confisco Judicial de Bens e Contas', summary);
  return summary;
}

export interface CreateCharacterInput {
  firstName: string;
  lastName: string;
  birthCity: string;
  country: string;
  avatar: AvatarConfig;
  birthYear?: number;
  birthEraId?: BirthEraId;
  hasMafiaFamily?: boolean;
  fatherOrgId?: string;
  forceAffair?: boolean;
  /** Permite controlar explicitamente se o personagem nasce com pai presente */
  hasFather?: boolean;
  /** Origem sandbox: 'associado' ou 'herdeiro' (mantém compatibilidade interna com 'classic'/'civil') */
  startingOrigin?: StartingOriginId;
  /** Mantido apenas para compatibilidade interna de cálculos legados */
  startingAge?: number;
  /** Família inicial escolhida para as origens 'associado' ou 'herdeiro' */
  startingOrgId?: string;
  /** Para Associado de Rua: iniciar com esposa e filhos, apenas esposa, solteiro ou aleatório */
  associadoFamilyMode?: AssociadoFamilyMode;
  /** Distrito inicial de New Nort (orkle, sabar, corino, bronx, atlantic) */
  startingDistrict?: string;
}

let lastRandomFatherOrgId: string | null = null;

/**
 * Ensures the player's appearance (skinTone, hairColor, eyeColor, faceShape) genetically matches
 * at least one parent (Pai or Mãe, or both), except in a rare (~9%) affair exception ("mãe pulou a cerca").
 */
export function reconcileFamilyGenetics(
  playerAvatar: AvatarConfig,
  fatherAvatar: AvatarConfig,
  motherAvatar: AvatarConfig,
  rng: () => number = Math.random,
  forceAffair?: boolean
): { fatherAvatar: AvatarConfig; motherAvatar: AvatarConfig; motherJumpedFence: boolean } {
  const fAvatar: AvatarConfig = { ...fatherAvatar };
  const mAvatar: AvatarConfig = { ...motherAvatar };
  const motherJumpedFence = forceAffair !== undefined ? forceAffair : rng() < 0.09;

  const skinHexes = [...AVATAR_SKIN_TONES];
  const playerSkinIdx = Math.max(0, skinHexes.indexOf(playerAvatar.skinTone));

  if (motherJumpedFence) {
    // Rare affair case: neither parent shares the player's skin tone (distant tone)
    const distantTones = skinHexes.filter(
      (hex, idx) => hex !== playerAvatar.skinTone && Math.abs(idx - playerSkinIdx) >= 2
    );
    const pool = distantTones.length > 0 ? distantTones : skinHexes.filter((h) => h !== playerAvatar.skinTone);
    const sharedParentTone = pool[Math.floor(rng() * pool.length)] || skinHexes[0];
    fAvatar.skinTone = sharedParentTone;
    mAvatar.skinTone = sharedParentTone;
  } else {
    // Standard genetics (~91%): at least one parent (or both) has the exact same skinTone as the player
    const mode = rng();
    if (mode < 0.45) {
      // Both parents match player's skinTone
      fAvatar.skinTone = playerAvatar.skinTone;
      mAvatar.skinTone = playerAvatar.skinTone;
    } else if (mode < 0.75) {
      // Father matches player's skinTone, mother has a close or matching tone
      fAvatar.skinTone = playerAvatar.skinTone;
    } else {
      // Mother matches player's skinTone, father has a close or matching tone
      mAvatar.skinTone = playerAvatar.skinTone;
    }

    // Also align hairColor, eyeColor, and faceShape with at least one parent
    if (rng() < 0.6) {
      fAvatar.hairColor = playerAvatar.hairColor;
      mAvatar.eyeColor = playerAvatar.eyeColor;
    } else {
      mAvatar.hairColor = playerAvatar.hairColor;
      fAvatar.eyeColor = playerAvatar.eyeColor;
    }
    if (rng() < 0.55) {
      fAvatar.faceShape = playerAvatar.faceShape;
    }
  }

  return { fatherAvatar: fAvatar, motherAvatar: mAvatar, motherJumpedFence };
}

const BLOOD_FAMILY_ROLES = ['Pai', 'Mãe', 'Avô', 'Avó', 'Irmão'] as const;

/**
 * Garante a família de sangue de um save antigo que surgiu sem ela (início
 * adulto de versões anteriores apagava os relacionamentos). Gera pai e/ou
 * mãe (pelo menos um dos dois), irmãos e avós semelhantes ao personagem
 * principal — mesmo sobrenome, traços herdados e idades coerentes. Quem já
 * tem família de sangue não é tocado, então nunca duplica.
 */
export function ensureBloodFamily(state: GameState): boolean {
  if (!Array.isArray(state.relationships)) state.relationships = [];
  if (state.relationships.some((person) => BLOOD_FAMILY_ROLES.includes(person.role as never))) {
    return false;
  }
  // Semente estável por vida: recarregar o mesmo save antigo gera a mesma família.
  const seedSource = `${state.lifeId || ''}:${state.character.firstName}:${state.character.lastName}`;
  let seed = 2166136261;
  for (let i = 0; i < seedSource.length; i += 1) {
    seed ^= seedSource.charCodeAt(i);
    seed = Math.imul(seed, 16777619);
  }
  const rng = () => {
    seed = Math.imul(seed ^ (seed >>> 15), 2246822519);
    seed = Math.imul(seed ^ (seed >>> 13), 3266489917);
    seed ^= seed >>> 16;
    return (seed >>> 0) / 4294967296;
  };

  const lastName = state.character.lastName || 'Bellini';
  const playerAge = Math.max(1, state.character.age || 24);
  const playerAvatar: AvatarConfig = { ...DEFAULT_AVATAR, ...(state.character.avatar || {}) };
  const pickName = (names: string[]) => `${names[Math.floor(rng() * names.length)]} ${lastName}`;
  const similarAvatar = (gender: 'M' | 'F', elder: boolean): AvatarConfig => {
    const raw = generateNpcAvatar(gender, rng);
    return {
      ...raw,
      skinTone: rng() < 0.75 ? playerAvatar.skinTone : raw.skinTone,
      hairColor: elder ? (rng() < 0.65 ? '#B5B2AC' : '#9CA3AF') : rng() < 0.6 ? playerAvatar.hairColor : raw.hairColor,
      eyeColor: rng() < 0.6 ? playerAvatar.eyeColor : raw.eyeColor,
      faceShape: rng() < 0.55 ? playerAvatar.faceShape : raw.faceShape,
      agingLevel: elder ? 'veterano' : raw.agingLevel,
    };
  };
  const makePerson = (
    role: RelationshipPerson['role'],
    gender: 'M' | 'F',
    age: number,
    relationBase: number,
    trust: number,
    elder = false
  ): RelationshipPerson => ({
    id: uid('rel', rng),
    name: pickName(gender === 'F' ? FEMALE_NAMES : MALE_NAMES),
    role,
    gender,
    age,
    personality: PERSONALITIES[Math.floor(rng() * PERSONALITIES.length)],
    profession: assignNpcProfession(role, age, gender, undefined, undefined, rng),
    relation: relationBase + Math.floor(rng() * 16),
    trust,
    alive: true,
    avatar: similarAvatar(gender, elder),
  });

  const motherAge = playerAge + 24 + Math.floor(rng() * 10);
  const family: RelationshipPerson[] = [];
  // Pelo menos um dos pais: a mãe sempre; o pai na maioria das vidas.
  if (rng() >= 0.22) {
    family.push(makePerson('Pai', 'M', playerAge + 26 + Math.floor(rng() * 12), 78, 80));
  }
  family.push(makePerson('Mãe', 'F', motherAge, 82, 85));
  family.push(makePerson('Avô', 'M', motherAge + 24 + Math.floor(rng() * 10), 72, 78, true));
  family.push(makePerson('Avó', 'F', motherAge + 22 + Math.floor(rng() * 9), 76, 82, true));
  const siblingCount = rng() < 0.35 ? 2 : 1;
  for (let i = 0; i < siblingCount; i += 1) {
    const gender: 'M' | 'F' = rng() > 0.5 ? 'F' : 'M';
    const age = Math.max(2, playerAge + Math.floor(rng() * 11) - 4);
    family.push(makePerson('Irmão', gender, age, 65, 70));
  }
  state.relationships = [...family, ...state.relationships];
  return true;
}

export function createNewLife(
  input: CreateCharacterInput,
  rng: () => number = Math.random,
  generation = 1,
  inheritanceCash = 0
): GameState {
  const firstName = input.firstName.trim() || MALE_NAMES[Math.floor(rng() * MALE_NAMES.length)];
  const lastName = input.lastName.trim() || LAST_NAMES[Math.floor(rng() * LAST_NAMES.length)];
  const country = 'New Nort';
  const birthCity = 'New Nort';

  // Atributos iniciais: saúde sempre 100 ao surgir; felicidade aleatória
  // com mínimo de 30 e inteligência aleatória com mínimo de 10. A
  // reputação sempre começa em zero.
  const inteligencia = 10 + Math.floor(rng() * 91);
  const reputacao = 0;
  const saude = 100;
  const felicidade = 30 + Math.floor(rng() * 71);

  const playerAvatar: AvatarConfig = { ...DEFAULT_AVATAR, ...(input.avatar || {}), gender: 'M' };

  const fatherName = `${MALE_NAMES[Math.floor(rng() * MALE_NAMES.length)]} ${lastName}`;
  const motherName = `${FEMALE_NAMES[Math.floor(rng() * FEMALE_NAMES.length)]} ${lastName}`;
  const grandfatherName = `${MALE_NAMES[Math.floor(rng() * MALE_NAMES.length)]} ${lastName}`;
  const grandmotherName = `${FEMALE_NAMES[Math.floor(rng() * FEMALE_NAMES.length)]} ${lastName}`;
  const siblingIsFemale = rng() > 0.5;
  const siblingName = `${
    siblingIsFemale
      ? FEMALE_NAMES[Math.floor(rng() * FEMALE_NAMES.length)]
      : MALE_NAMES[Math.floor(rng() * MALE_NAMES.length)]
  } ${lastName}`;

  const fatherAge = 26 + Math.floor(rng() * 12);
  const motherAge = 24 + Math.floor(rng() * 10);
  const grandfatherAge = motherAge + 24 + Math.floor(rng() * 10);
  const grandmotherAge = motherAge + 22 + Math.floor(rng() * 9);

  // Chance (~22%) de o personagem nascer sem pai presente quando nenhuma família mafiosa paterna foi forçada
  const hasFather =
    input.hasFather !== undefined
      ? input.hasFather
      : input.fatherOrgId !== undefined
      ? Boolean(input.fatherOrgId)
      : input.hasMafiaFamily === true
      ? true
      : rng() >= 0.22;

  // Chance (~55%) de nascer com pai na máfia quando o pai está presente
  const hasMafiaFather =
    !hasFather
      ? false
      : input.fatherOrgId !== undefined
      ? Boolean(input.fatherOrgId)
      : input.hasMafiaFamily !== undefined
      ? input.hasMafiaFamily
      : rng() < 0.55;

  let fatherOrg: Organization | undefined = undefined;
  if (hasMafiaFather) {
    if (input.fatherOrgId) {
      fatherOrg = INITIAL_ORGANIZATIONS.find((o) => o.id === input.fatherOrgId);
    }
    if (!fatherOrg) {
      const pool =
        rng === Math.random && lastRandomFatherOrgId && INITIAL_ORGANIZATIONS.length > 1
          ? INITIAL_ORGANIZATIONS.filter((o) => o.id !== lastRandomFatherOrgId)
          : INITIAL_ORGANIZATIONS;
      fatherOrg = pool[Math.floor(rng() * pool.length)] || INITIAL_ORGANIZATIONS[0];
      if (rng === Math.random && fatherOrg) {
        lastRandomFatherOrgId = fatherOrg.id;
      }
    }
  }
  const fatherRank: MafiaRank | undefined = hasMafiaFather
    ? rng() < 0.35
      ? 'Caporegime'
      : 'Soldado'
    : undefined;

  const rawFatherAvatar = generateNpcAvatar('M', rng);
  const rawMotherAvatar = generateNpcAvatar('F', rng);
  const genetics = reconcileFamilyGenetics(
    playerAvatar,
    rawFatherAvatar,
    rawMotherAvatar,
    rng,
    hasFather ? input.forceAffair : false
  );
  const fatherAvatar = genetics.fatherAvatar;
  const motherAvatar: AvatarConfig = hasFather
    ? genetics.motherAvatar
    : {
        ...genetics.motherAvatar,
        skinTone: playerAvatar.skinTone,
        hairColor: playerAvatar.hairColor,
        eyeColor: playerAvatar.eyeColor,
      };
  const motherJumpedFence = hasFather ? genetics.motherJumpedFence : false;

  const rawGrandfatherAvatar = generateNpcAvatar('M', rng);
  const grandfatherAvatar: AvatarConfig = {
    ...rawGrandfatherAvatar,
    skinTone: hasFather ? fatherAvatar.skinTone : motherAvatar.skinTone,
    hairColor: rng() < 0.6 ? '#9CA3AF' : '#B5B2AC',
    agingLevel: 'veterano',
  };
  const rawGrandmotherAvatar = generateNpcAvatar('F', rng);
  const grandmotherAvatar: AvatarConfig = {
    ...rawGrandmotherAvatar,
    skinTone: motherAvatar.skinTone,
    hairColor: rng() < 0.65 ? '#B5B2AC' : '#9CA3AF',
    agingLevel: 'veterano',
  };

  const fatherProfession = assignNpcProfession(
    'Pai',
    fatherAge,
    'M',
    fatherOrg?.name,
    fatherRank,
    rng,
    fatherOrg?.id
  );
  const motherProfession = assignNpcProfession('Mãe', motherAge, 'F', undefined, undefined, rng);
  const grandfatherProfession = assignNpcProfession('Avô', grandfatherAge, 'M', undefined, undefined, rng);
  const grandmotherProfession = assignNpcProfession('Avó', grandmotherAge, 'F', undefined, undefined, rng);

  const relationships: RelationshipPerson[] = [];

  if (hasFather) {
    relationships.push({
      id: uid('rel', rng),
      name: fatherName,
      role: 'Pai',
      gender: 'M',
      age: fatherAge,
      personality: PERSONALITIES[Math.floor(rng() * PERSONALITIES.length)],
      profession: fatherProfession,
      orgId: fatherOrg?.id,
      mafiaRank: fatherRank,
      relation: 78 + Math.floor(rng() * 18),
      trust: 80,
      alive: true,
      avatar: fatherAvatar,
    });
  }

  relationships.push(
    {
      id: uid('rel', rng),
      name: motherName,
      role: 'Mãe',
      gender: 'F',
      age: motherAge,
      personality: PERSONALITIES[Math.floor(rng() * PERSONALITIES.length)],
      profession: motherProfession,
      relation: 82 + Math.floor(rng() * 16),
      trust: 85,
      alive: true,
      avatar: motherAvatar,
    },
    {
      id: uid('rel', rng),
      name: grandfatherName,
      role: 'Avô',
      gender: 'M',
      age: grandfatherAge,
      personality: PERSONALITIES[Math.floor(rng() * PERSONALITIES.length)],
      profession: grandfatherProfession,
      relation: 72 + Math.floor(rng() * 20),
      trust: 78,
      alive: true,
      avatar: grandfatherAvatar,
    },
    {
      id: uid('rel', rng),
      name: grandmotherName,
      role: 'Avó',
      gender: 'F',
      age: grandmotherAge,
      personality: PERSONALITIES[Math.floor(rng() * PERSONALITIES.length)],
      profession: grandmotherProfession,
      relation: 76 + Math.floor(rng() * 18),
      trust: 82,
      alive: true,
      avatar: grandmotherAvatar,
    }
  );

  // Pelo menos um irmão ou irmã sempre; um segundo em parte das vidas.
  const siblingCount = rng() < 0.35 ? 2 : 1;
  for (let siblingIndex = 0; siblingIndex < siblingCount; siblingIndex += 1) {
    const sGender: 'M' | 'F' =
      siblingIndex === 0 ? (siblingIsFemale ? 'F' : 'M') : rng() > 0.5 ? 'F' : 'M';
    const currentSiblingName =
      siblingIndex === 0
        ? siblingName
        : `${(sGender === 'F' ? FEMALE_NAMES : MALE_NAMES)[Math.floor(rng() * (sGender === 'F' ? FEMALE_NAMES : MALE_NAMES).length)]} ${lastName}`;
    const siblingAge = 3 + Math.floor(rng() * 6);
    const rawSiblingAvatar = generateNpcAvatar(sGender, rng);
    const siblingAvatar: AvatarConfig = {
      ...rawSiblingAvatar,
      // Irmãos puxam o tom de pele do jogador; o sorteio preserva a sequência do gerador.
      skinTone: hasFather && rng() < 0.5 ? playerAvatar.skinTone : playerAvatar.skinTone,
      hairColor: hasFather && rng() < 0.5 ? fatherAvatar.hairColor : motherAvatar.hairColor,
      eyeColor: hasFather && rng() < 0.5 ? fatherAvatar.eyeColor : motherAvatar.eyeColor,
      faceShape: rng() < 0.55 ? playerAvatar.faceShape : rawSiblingAvatar.faceShape,
    };
    relationships.push({
      id: uid('rel', rng),
      name: currentSiblingName,
      role: 'Irmão',
      gender: sGender,
      age: siblingAge,
      personality: PERSONALITIES[Math.floor(rng() * PERSONALITIES.length)],
      profession: assignNpcProfession('Irmão', siblingAge, sGender, undefined, undefined, rng),
      relation: 65 + Math.floor(rng() * 20),
      trust: 70,
      alive: true,
      avatar: siblingAvatar,
    });
  }

  const matchedEra = input.birthEraId
    ? BIRTH_ERAS.find((e) => e.id === input.birthEraId)
    : BIRTH_ERAS.find((e) => e.birthYear === input.birthYear);
  const birthYear = input.birthYear ?? matchedEra?.birthYear ?? GAME_START_YEAR;
  const birthEraId: BirthEraId = matchedEra?.id ?? 'era_1942';
  const startCash = inheritanceCash;

  const initialAttributes: Attributes = {
    saude,
    felicidade,
    inteligencia,
    reputacao,
    lealdade: 0,
  };

  const initialTerritories = JSON.parse(JSON.stringify(INITIAL_TERRITORIES)) as Territory[];
  const homeTerritory =
    initialTerritories[Math.floor(rng() * initialTerritories.length)] ?? initialTerritories[0];

  const startingOrigin: StartingOriginId = input.startingOrigin || 'classic';
  const isSandboxAdult = startingOrigin !== 'classic';
  const sandboxStartAge = isSandboxAdult
    ? Math.max(20, Math.min(32, Math.round(input.startingAge || 24)))
    : 1;

  const state: GameState = {
    lifeId: uid('life', rng),
    version: 11,
    extortionProtections: [],
    fortnightsElapsed: 0,
    roundNumber: 1,
    startingOrigin,
    sandbox: createDefaultSandboxState(startingOrigin),
    monthlyDevActionsUsed: 0,
    monthlyActivityCounts: {},
    monthlyCheckupUsed: false,
    monthlyLeisureUsed: false,
    monthlyFatherLessonUsed: false,
    monthlyYouthActionUsed: false,
    monthlyActivityTracker: createEmptyActivityTracker(),
    attributeInactivityMonths: createEmptyInactivityTracker(),
    clothingUnlocked: isSandboxAdult,
    ownedOutfits: [playerAvatar.outfit],
    clothingReputationBonus: 0,
    character: {
      firstName,
      lastName,
      birthCity,
      homeTerritoryId: homeTerritory?.id,
      country,
      age: 1,
      birthYear,
      birthEraId,
      currentMonth: 1,
      currentDay: 1,
      alive: true,
      educationLevel: 'Ensino Infantil',
      studying: false,
      schoolGrade: Math.floor(68 + rng() * 16),
      enrolledCourseId: null,
      courseMonthsCompleted: 0,
      coursePerformance: 0,
      completedDegrees: [],
      job: null,
      jobAsCover: false,
      formerCriminal: false,
      avatar: playerAvatar,
      attributes: initialAttributes,
      baseAttributes: computeAttributeBaselineFloor(initialAttributes),
      strengthScore: 0,
    },
    membership: null,
    organizations: JSON.parse(JSON.stringify(INITIAL_ORGANIZATIONS)) as Organization[],
    orgReputations: Object.fromEntries(
      INITIAL_ORGANIZATIONS.map((o) => [
        o.id,
        hasMafiaFather && fatherOrg?.id === o.id ? FAMILY_ORIGIN_ORG_REPUTATION_BOOST : 0,
      ])
    ),
    businesses: [],
    finances: {
      cash: startCash,
      bankBalance: 0,
      debts: [],
      properties: [],
      vehicles: [],
      investments: [],
      lastYearIncome: 0,
      lastYearExpenses: 0,
      inheritanceReceived: inheritanceCash,
    },
    relationships,
    police: {
      suspicion: 0,
      fugitive: false,
      fugitiveDaysOwed: 0,
      underInvestigation: false,
      interrogationsCount: 0,
      activeCase: null,
      lawyerTier: 'publico',
      lawyerChangedThisMonth: false,
      lawyerRescindedTier: null,
      lawyerRescindedStep: -99,
      imprisoned: false,
      paroleActive: false,
      paroleDaysLeft: 0,
      paroleRoundsLeft: 0,
      paroleSentenceTotalDays: 0,
      paroleOutcome: null,
      prisonDaysLeft: 0,
      prisonSentenceTotalDays: 0,
      prisonTotalDaysServed: 0,
      prisonRespect: 0,
      prisonGoodBehavior: 20,
      prisonParoleBonus: 0,
      prisonActivitiesDoneThisMonth: [],
      prisonCrimeSeverity: 1,
      prisonConfiscated: false,
      lastParoleAttemptStep: -99,
      lastBehaviorActionStep: -99,
      criminalRecord: [],
      politicalContacts: createInitialPoliticalContacts(),
      politicalBusinessShieldMonths: 0,
      lastRaidEscapeTick: -99,
    },
    territories: initialTerritories,
    timeline: [],
    unlockedAchievements: {},
    usedEventIds: [],
    careerStats: {
      crimesCommitted: 0,
      mafiaMissions: 0,
      businessesBought: 0,
      businessesSold: 0,
      marriages: 0,
      childrenCount: 0,
      territoriesCaptured: 0,
      arrests: 0,
      lawsuitsWon: 0,
      peakNetWorth: startCash,
      generation,
    },
    pendingEvent: null,
    monthsUntilNextEvent: 0,
    pendingMafiaChoice: false,
    currentSituationSummary: `Você nasceu em ${birthCity}, no seio da família ${lastName}.`,
    actionsTakenThisYear: 0,
    activeRivalConflict: null,
    rivalActivityLog: [],
    activeStoryArc: null,
    completedStoryArcIds: [],
    dynasty: createInitialDynasty(lastName),
    lifestylePlans: createDefaultLifestylePlans(),
    health: { activeIllness: null },
  };

  const affairNote = motherJumpedFence
    ? ' As más línguas da vizinhança comentam em voz baixa que sua aparência não puxou nenhum dos pais e que sua mãe teria pulado a cerca.'
    : '';
  const familyOriginNote = hasMafiaFather
    ? ` Seu pai tem vínculos diretos com a ${fatherOrg!.name} (+${FAMILY_ORIGIN_ORG_REPUTATION_BOOST} de reputação inicial com a família dele).`
    : '';
  const birthNarrative = hasFather
    ? `Você nasceu em ${birthCity} no seio da família ${lastName}. Seus pais são ${fatherName} (pai) (${fatherProfession}) e ${motherName} (mãe) (${motherProfession}).${familyOriginNote}${affairNote}`
    : `Você nasceu em ${birthCity} no seio da família ${lastName}, sem a presença de um pai, sendo criado por ${motherName} (mãe) (${motherProfession}) com o apoio de ${grandfatherName} (vovô) e ${grandmotherName} (vovó).`;

  if (isSandboxAdult) {
    const originDef = STARTING_ORIGINS.find((o) => o.id === startingOrigin) || STARTING_ORIGINS[0];
    state.character.age = sandboxStartAge;
    state.character.educationLevel = 'Ensino Médio';
    state.character.birthYear = (input.birthYear ?? matchedEra?.birthYear ?? 1972) - sandboxStartAge;
    state.character.attributes.reputacao = 0;
    state.character.attributes.lealdade = 0;
    state.finances.cash = originDef.startingCash + inheritanceCash;
    state.finances.bankBalance = originDef.startingBank;
    state.police.suspicion = originDef.startingSuspicion;
    state.careerStats.peakNetWorth = state.finances.cash + state.finances.bankBalance;
    state.dynasty = {
      ...createInitialDynasty(lastName),
      streetRespect: originDef.startingRespect,
    };

    // O jogador adulto surge com a família de sangue (pais, irmãos e avós),
    // envelhecida junto com ele; sem esposa nem filhos no início.
    const familyYears = Math.max(0, sandboxStartAge - 1);
    state.relationships = state.relationships.map((person) => {
      const agedAge = person.age + familyYears;
      return {
        ...person,
        age: agedAge,
        profession: assignNpcProfession(
          person.role,
          agedAge,
          person.gender,
          person.orgId ? state.organizations.find((o) => o.id === person.orgId)?.name : undefined,
          person.mafiaRank,
          rng,
          person.orgId
        ),
        avatar: {
          ...person.avatar,
          agingLevel:
            agedAge >= 58 ? 'veterano' : agedAge >= 42 ? 'maduro' : person.avatar.agingLevel,
        },
      };
    });
    state.careerStats.marriages = 0;
    state.careerStats.childrenCount = 0;

    const startDistrictDefForOrg = getNewNortDistrictById(input.startingDistrict || 'corino');
    const districtOwnerOrg = state.organizations.find((o) => o.id === startDistrictDefForOrg.ownerOrgId);
    const chosenOrg =
      (input.startingOrgId
        ? state.organizations.find((o) => o.id === input.startingOrgId)
        : districtOwnerOrg) ||
      districtOwnerOrg ||
      fatherOrg ||
      state.organizations[Math.floor(rng() * state.organizations.length)] ||
      state.organizations[0];

    if (startingOrigin === 'associado' && chosenOrg) {
      state.membership = {
        orgId: chosenOrg.id,
        rank: 'Associado',
        monthsInOrg: 4,
        yearsInOrg: 0,
        missionsCompleted: 1,
        alias: firstName,
        notoriety: 0,
        totalMafiaProfit: 0,
        totalTributePaid: 0,
      };

      const startDistDef = getNewNortDistrictById(input.startingDistrict || 'corino');
      const familyNote = '';
      const fixedReason =
        ' Entrou para a Família pelo dinheiro e pelo poder, decidido a construir o próprio império em New Nort.';
      state.currentSituationSummary = `Rodada 1 · Associado da ${chosenOrg.name} em ${startDistDef.name}, New Nort.`;
      addTimeline(
        state,
        'organizacao',
        `Sua História até Aqui · ${startDistDef.name}`,
        `Nascido e criado em ${startDistDef.name}, na cidade de New Nort.${familyNote}${fixedReason} Agora dá seus primeiros passos como Associado da ${chosenOrg.name}.`,
        `+${formatCurrency(originDef.startingCash)}`
      );
    } else if (startingOrigin === 'herdeiro' && chosenOrg) {
      state.membership = {
        orgId: chosenOrg.id,
        rank: 'Soldado',
        monthsInOrg: 12,
        yearsInOrg: 1,
        missionsCompleted: 4,
        alias: `${firstName} "${lastName}"`,
        notoriety: 0,
        totalMafiaProfit: 18000,
        totalTributePaid: 3200,
      };
      addOrgReputation(state, chosenOrg.id, 78);
      if (state.police.politicalContacts && state.police.politicalContacts[0]) {
        state.police.politicalContacts[0].influence = Math.min(
          100,
          state.police.politicalContacts[0].influence + 22
        );
      }
      // Rival heat & initial mole tension for Mafia Heir origin
      const rival = state.organizations.find((o) => o.id !== chosenOrg.id);
      if (rival) {
        chosenOrg.relations[rival.id] = -38;
        rival.relations[chosenOrg.id] = -38;
        if (state.dynasty) {
          state.dynasty.inheritedEnemies = [rival.name];
        }
      }
      // Investigação interna desativada por enquanto: nenhum caso novo nasce na criação.
      const heirDistDef = getNewNortDistrictById(input.startingDistrict || 'corino');
      state.currentSituationSummary = `Rodada 1 · Herdeiro da ${chosenOrg.name} em ${heirDistDef.name}, New Nort.`;
      addTimeline(
        state,
        'organizacao',
        `Sua História até Aqui · ${heirDistDef.name}`,
        `Nascido e criado em ${heirDistDef.name}, na cidade de New Nort. Cresceu ouvindo o nome da ${chosenOrg.name} dentro de casa e entrou para a Família pelo dinheiro e pelo poder, pronto para erguer o próprio nome.`,
        `+${formatCurrency(originDef.startingCash + originDef.startingBank)}`
      );
    } else {
      const startDistDef = getNewNortDistrictById(input.startingDistrict || 'corino');
      state.currentSituationSummary = `Rodada 1 em ${startDistDef.name}, New Nort.`;
      addTimeline(
        state,
        'vida',
        `Sua História até Aqui · ${startDistDef.name}`,
        `Nascido e criado em ${startDistDef.name}, na cidade de New Nort. Cansado de ver os outros mandarem na cidade, decidiu buscar dinheiro e poder por conta própria.`,
        `+${formatCurrency(originDef.startingCash)}`
      );
    }
    const sb = ensureSandboxState(state);
    const chosenStartDist = input.startingDistrict || 'corino';
    sb.startingDistrict = chosenStartDist;
    sb.currentDistrict = chosenStartDist;
  } else {
    addTimeline(
      state,
      'vida',
      'Nascimento',
      birthNarrative,
      inheritanceCash > 0 ? `Herança familiar inicial: ${formatCurrency(inheritanceCash)}` : undefined
    );
  }

  checkAndUnlockAchievements(state);
  clampAllGameStateBounds(state);
  return state;
}

export function checkAndUnlockAchievements(state: GameState): string[] {
  const newlyUnlocked: string[] = [];
  const unlock = (id: string, condition: boolean) => {
    if (condition && state.unlockedAchievements[id] === undefined) {
      state.unlockedAchievements[id] = state.character.age;
      newlyUnlocked.push(id);
    }
  };

  const netWorth = calculateNetWorth(state);
  if (netWorth > state.careerStats.peakNetWorth) {
    state.careerStats.peakNetWorth = netWorth;
  }

  unlock('primeiro_dinheiro', netWorth >= 10000);
  unlock('milionario', netWorth >= 1000000);
  unlock('imperio_bilionario', netWorth >= 10000000);
  unlock('batismo_sangue', state.membership !== null);
  unlock(
    'caporegime_rank',
    state.membership !== null &&
      MAFIA_RANKS.indexOf(state.membership.rank) >= MAFIA_RANKS.indexOf('Caporegime')
  );
  unlock('chefe_supremo', state.membership?.rank === 'Chefe');
  unlock('proprietario', state.careerStats.businessesBought >= 1);
  unlock('conglomerado', state.businesses.length >= 4);

  const playerControlledTerritories = state.territories.filter(
    (t) =>
      t.playerControl >= 55 ||
      (state.membership?.rank === 'Chefe' && t.dominantOrgId === state.membership.orgId)
  ).length;

  unlock('dono_distrito', playerControlledTerritories >= 1);
  unlock('rei_cidade', playerControlledTerritories >= 4);
  unlock('ficha_limpa', state.careerStats.lawsuitsWon >= 1);
  unlock('vida_nova', state.character.formerCriminal && state.membership === null);
  unlock('familia_unida', state.careerStats.marriages >= 1 && state.careerStats.childrenCount >= 1);
  unlock('longevidade', state.character.age >= 80 && state.character.alive);

  return newlyUnlocked;
}

function applyEffects(state: GameState, effects: EventEffects, rng: () => number): void {
  const attr = state.character.attributes;
  const isMinor = state.character.age < 18;
  // Menores de idade nunca arcam com despesas em dinheiro (custos ficam a cargo dos pais)
  if (effects.cash && !(isMinor && effects.cash < 0)) {
    state.finances.cash += effects.cash;
  }
  if (effects.bankBalance && !(isMinor && effects.bankBalance < 0)) {
    state.finances.bankBalance = Math.max(0, state.finances.bankBalance + effects.bankBalance);
  }
  if (effects.inteligencia) attr.inteligencia = clamp(attr.inteligencia + effects.inteligencia);
  const unifiedRepDelta =
    (effects.reputacao || 0) +
    (effects.lealdade
      ? effects.reputacao
        ? Math.round(effects.lealdade * 0.5)
        : effects.lealdade
      : 0);
  if (unifiedRepDelta) {
    gainReputation(state, unifiedRepDelta);
  }
  attr.lealdade = attr.reputacao;
  if (effects.saude) attr.saude = clamp(attr.saude + effects.saude);
  if (effects.felicidade) attr.felicidade = clamp(attr.felicidade + effects.felicidade);
  if (effects.suspicion) state.police.suspicion = clampSuspicion(state.police.suspicion + effects.suspicion, state.police.fugitive);
  if (effects.dynastyRespectDelta) {
    if (!state.dynasty) state.dynasty = createInitialDynasty(state.character.lastName);
    state.dynasty.streetRespect = clamp(state.dynasty.streetRespect + effects.dynastyRespectDelta);
  }

  if (effects.orgRepDelta) {
    addOrgReputation(state, effects.orgRepDelta.orgId, effects.orgRepDelta.amount);
  }

  if (effects.fatherOrgRepDelta) {
    const father = state.relationships.find((r) => r.role === 'Pai');
    if (father?.orgId) {
      addOrgReputation(state, father.orgId, effects.fatherOrgRepDelta);
    }
  }

  if (effects.unlockClothing) {
    state.clothingUnlocked = true;
    if (!state.ownedOutfits || state.ownedOutfits.length === 0) {
      state.ownedOutfits = [state.character.avatar.outfit];
    }
  }

  if (effects.grantOutfit) {
    state.clothingUnlocked = true;
    if (!state.ownedOutfits || state.ownedOutfits.length === 0) {
      state.ownedOutfits = [state.character.avatar.outfit];
    }
    if (!state.ownedOutfits.includes(effects.grantOutfit)) {
      state.ownedOutfits.push(effects.grantOutfit);
    }
    const outfitBeforeGrant = state.character.avatar.outfit;
    state.character.avatar.outfit = effects.grantOutfit;
    syncClothingReputation(state, outfitBeforeGrant);
  }

  if (effects.joinOrgId && !state.membership) {
    const org = state.organizations.find((o) => o.id === effects.joinOrgId);
    if (org) {
      const currentRep = getOrgReputation(state, org.id);
      if (currentRep >= MIN_ORG_JOIN_REPUTATION) {
        state.membership = {
          orgId: org.id,
          rank: 'Associado',
          monthsInOrg: 0,
          yearsInOrg: 0,
          missionsCompleted: 0,
          alias: `${state.character.firstName} "Sombra"`,
          notoriety: 4,
          totalMafiaProfit: 0,
          totalTributePaid: 0,
        };
        org.membersCount += 1;
        addTimeline(
          state,
          'organizacao',
          `Ingresso na ${org.name}`,
          `Com ${currentRep} de reputação junto ao clã, você foi aceito como Associado na ${org.name}.`
        );
      } else {
        const updatedRep = addOrgReputation(state, org.id, 15);
        addTimeline(
          state,
          'organizacao',
          `Reputação com a ${org.name}: ${updatedRep}`,
          `Sua colaboração aproximou você da ${org.name} (${updatedRep}/${MIN_ORG_JOIN_REPUTATION} necessários para ingressar).`
        );
      }
    }
  }

  if (effects.promoteOrg && state.membership) {
    const idx = MAFIA_RANKS.indexOf(state.membership.rank);
    if (idx < MAFIA_RANKS.length - 1) {
      state.membership.rank = MAFIA_RANKS[idx + 1];
      syncClothingReputation(state);
    }
  }

  if (effects.expelOrg && state.membership) {
    state.character.attributes.reputacao = clamp(state.character.attributes.reputacao - 15);
    state.character.attributes.lealdade = state.character.attributes.reputacao;
  }

  if (effects.relationshipDelta || effects.trustDelta) {
    const target = effects.targetRelationshipId
      ? state.relationships.find((r) => r.id === effects.targetRelationshipId)
      : state.relationships.find((r) => r.alive);
    if (target) {
      if (effects.relationshipDelta) target.relation = clamp(target.relation + effects.relationshipDelta);
      if (effects.trustDelta) target.trust = clamp(target.trust + effects.trustDelta);
    }
  }

  if (effects.addRival) {
    const g: 'M' | 'F' = rng() > 0.7 ? 'F' : 'M';
    const rivalAge = Math.max(16, state.character.age + Math.floor(rng() * 10 - 5));
    state.relationships.push({
      id: uid('rel', rng),
      name: `${g === 'F' ? FEMALE_NAMES[Math.floor(rng() * FEMALE_NAMES.length)] : MALE_NAMES[Math.floor(rng() * MALE_NAMES.length)]} ${LAST_NAMES[Math.floor(rng() * LAST_NAMES.length)]}`,
      role: 'Rival',
      gender: g,
      age: rivalAge,
      personality: PERSONALITIES[Math.floor(rng() * PERSONALITIES.length)],
      profession: assignNpcProfession('Rival', rivalAge, g, undefined, undefined, rng),
      relation: 15,
      trust: 10,
      alive: true,
      avatar: generateNpcAvatar(g, rng),
    });
  }

  if (effects.addAlly) {
    const g: 'M' | 'F' = rng() > 0.65 ? 'F' : 'M';
    const allyAge = Math.max(14, state.character.age + Math.floor(rng() * 8 - 4));
    state.relationships.push({
      id: uid('rel', rng),
      name: `${g === 'F' ? FEMALE_NAMES[Math.floor(rng() * FEMALE_NAMES.length)] : MALE_NAMES[Math.floor(rng() * MALE_NAMES.length)]} ${LAST_NAMES[Math.floor(rng() * LAST_NAMES.length)]}`,
      role: 'Aliado',
      gender: g,
      age: allyAge,
      personality: PERSONALITIES[Math.floor(rng() * PERSONALITIES.length)],
      profession: assignNpcProfession('Aliado', allyAge, g, undefined, undefined, rng),
      relation: 74,
      trust: 70,
      alive: true,
      avatar: generateNpcAvatar(g, rng),
    });
  }

  if (effects.addCharge) {
    const isOrg = Boolean(effects.chargeIsOrganizedCrime || state.membership);
    const sev: 1 | 2 | 3 = state.membership && MAFIA_RANKS.indexOf(state.membership.rank) >= 3 ? 3 : 2;
    addOrAccumulateCase(state, {
      id: uid('case', rng),
      charge: effects.addCharge,
      severity: sev,
      isOrganizedCrime: isOrg,
      evidenceStrength: 62,
      bailAmount: sev === 3 ? 65000 : 25000,
      interrogated: false,
      fortnightsPending: 0,
    }, { committedNewCrime: false });
  }

  if (effects.businessDeltaValue && state.businesses.length > 0) {
    state.businesses[0].value = Math.max(10000, state.businesses[0].value + effects.businessDeltaValue);
  }

  if (effects.territoryInfluenceDelta) {
    const t = state.territories.find((item) => item.id === effects.territoryInfluenceDelta?.territoryId);
    if (t) {
      t.playerControl = clamp(t.playerControl + effects.territoryInfluenceDelta.amount);
      t.disputeLevel = clamp(t.disputeLevel + 8);
      if (t.playerControl >= 60 && state.membership) {
        t.dominantOrgId = state.membership.orgId;
      }
    }
  }

  if (effects.stealVehicle && state.finances.vehicles.length > 0) {
    const stolen = state.finances.vehicles.shift();
    if (stolen) {
      addTimeline(
        state,
        'crime',
        `Veículo Roubado na Garagem: ${stolen.name}`,
        `Soldados invadiram sua garagem e levaram seu ${stolen.name}.`
      );
    }
  }

  if (effects.prisonDays && effects.prisonDays > 0) {
    // Prisão nova durante a condicional revoga o benefício e soma ao restante.
    revokeParole(state, 'nova prisão');
    const priorFugitiveDays = state.police.fugitive ? Math.max(0, state.police.fugitiveDaysOwed || 0) : 0;
    const totalAddedDays = effects.prisonDays + priorFugitiveDays;
    const wasImprisoned = state.police.imprisoned;
    state.police.imprisoned = true;
    applyImprisonmentHappinessShock(state, wasImprisoned);
    state.police.fugitive = false;
    state.police.fugitiveDaysOwed = 0;
    state.police.suspicion = Math.min(100, state.police.suspicion);
    state.police.prisonDaysLeft = (state.police.prisonDaysLeft || 0) + totalAddedDays;
    state.police.prisonSentenceTotalDays = Math.max(
      state.police.prisonDaysLeft,
      (state.police.prisonSentenceTotalDays || 0) + totalAddedDays
    );
    state.police.prisonCrimeSeverity = 3;
    state.police.prisonGoodBehavior = 20;
    state.police.prisonParoleBonus = 0;
    if (!state.police.paroleLawyerReductionPreserved) {
      state.police.paroleRequiredPct = PAROLE_BASE_REQUIRED_PCT;
    }
    state.police.prisonActivitiesDoneThisMonth = [];
    state.character.job = null;
    state.character.jobAsCover = false;
    state.careerStats.arrests += 1;
    if (state.membership) {
      confiscateOrganizedCrimeAssets(state, 'Organização Criminosa');
    }
  }

  if (effects.lethalBetrayal) {
    state.character.alive = false;
    state.character.attributes.saude = 0;
    state.character.deathReason =
      effects.deathReason || 'Executado pela Família por tentar abandonar o juramento de sangue.';
  } else if (state.character.attributes.saude <= 0) {
    state.character.alive = false;
    const targetPerson = effects.targetRelationshipId
      ? state.relationships.find((r) => r.id === effects.targetRelationshipId)
      : undefined;
    state.character.deathReason =
      effects.deathReason ||
      (targetPerson
        ? `Morto em confronto envolvendo ${formatRelativeName(targetPerson)}.`
        : 'Complicações graves de saúde.');
  } else if (effects.deathChance && rng() < effects.deathChance) {
    state.character.alive = false;
    const targetPerson = effects.targetRelationshipId
      ? state.relationships.find((r) => r.id === effects.targetRelationshipId)
      : undefined;
    state.character.deathReason =
      effects.deathReason ||
      (targetPerson
        ? `Morto por ${formatRelativeName(targetPerson)}.`
        : 'Eliminado em um ajuste de contas.');
  }

  if (state.finances.cash < 0 && state.finances.bankBalance > 0) {
    const cover = Math.min(state.finances.bankBalance, Math.abs(state.finances.cash));
    state.finances.bankBalance -= cover;
    state.finances.cash += cover;
  }
}

export function resolveEventChoice(
  prevState: GameState,
  choiceIndex: number,
  rng: () => number = Math.random,
  killMethod?: KillMethodId
): { nextState: GameState; outcomeText: string } {
  const state = cloneState(prevState);
  const ev = state.pendingEvent;
  if (!ev) {
    return { nextState: state, outcomeText: '' };
  }

  const choice = ev.choices[choiceIndex] || ev.choices[0];
  let effectiveFailChance = choice.failChance;
  const chosenMethod =
    choice.requiresKillMethod && killMethod
      ? KILL_METHODS.find((m) => m.id === killMethod) || KILL_METHODS[0]
      : null;

  if (chosenMethod) {
    if (chosenMethod.cost > 0) {
      spendFunds(state, chosenMethod.cost);
    }
    const attr = state.character.attributes;
    const scaledVal =
      chosenMethod.scaleStat === 'inteligencia'
        ? attr.inteligencia
        : chosenMethod.scaleStat === 'saude'
        ? attr.saude
        : attr.reputacao;
    const statReduce = Math.max(0, (scaledVal - 50) * 0.0022);
    if (effectiveFailChance !== undefined) {
      effectiveFailChance = Math.max(
        0.04,
        Math.min(0.65, effectiveFailChance - chosenMethod.successModifier - statReduce)
      );
    }
    state.careerStats.crimesCommitted += 1;
  }

  const failed = effectiveFailChance !== undefined && rng() < effectiveFailChance;
  const rawText = failed && choice.failOutcomeText ? choice.failOutcomeText : choice.outcomeText;
  const baseEff = failed && choice.failEffects ? choice.failEffects : choice.effects;
  const eff = chosenMethod
    ? {
        ...baseEff,
        suspicion:
          baseEff.suspicion !== undefined
            ? Math.max(3, baseEff.suspicion + chosenMethod.suspicionModifier)
            : baseEff.suspicion,
      }
    : baseEff;

  const targetTag = choice.killTargetName ? `${choice.killTargetName} foi ${chosenMethod?.pastTenseVerb}` : `Ordem executada (${chosenMethod?.label})`;
  let effAdjusted = eff;
  let eventTributeNote = '';
  const isExecutionMission =
    Boolean(chosenMethod || choice.requiresKillMethod) || ev.id.includes('hitorder');
  const isMafiaCrimeEvent =
    !isExecutionMission &&
    Boolean(eff.cash && eff.cash > 0) &&
    (ev.category === 'crime' || ev.category === 'organizacao');
  if (isMafiaCrimeEvent && eff.cash && eff.cash > 0) {
    const fatherOrgId = getFatherOrgId(state);
    const activeFamilyId = state.membership?.orgId || fatherOrgId;
    if (activeFamilyId) {
      const tribute = Math.round(eff.cash * 0.3);
      const netCash = Math.max(0, eff.cash - tribute);
      effAdjusted = { ...eff, cash: netCash };
      if (state.membership && tribute > 0) {
        state.membership.totalTributePaid = (state.membership.totalTributePaid ?? 0) + tribute;
        state.membership.totalMafiaProfit = (state.membership.totalMafiaProfit ?? 0) + Math.round(eff.cash);
      }
      if (tribute > 0) {
        // Só o ganho líquido e o tributo aparecem: valor bruto não é
        // informado na notificação nem na linha do tempo.
        eventTributeNote = ` Ganho: +${formatCurrency(netCash)} líquidos. 30% Tributo: -${formatCurrency(tribute)}.`;
      } else if (netCash > 0) {
        eventTributeNote = ` Ganho: +${formatCurrency(netCash)} líquidos.`;
      }
    }
  }
  const text = (chosenMethod ? `${targetTag}. ${rawText}` : rawText) + eventTributeNote;

  applyEffects(state, effAdjusted, rng);

  // Advance or complete multi-month story arc if this event belongs to an arc
  if (ev.arcId) {
    if (eff.arcComplete) {
      if (!state.completedStoryArcIds) state.completedStoryArcIds = [];
      if (!state.completedStoryArcIds.includes(ev.arcId)) {
        state.completedStoryArcIds.push(ev.arcId);
      }
      state.activeStoryArc = null;
    } else if (eff.arcNextStage && state.activeStoryArc && state.activeStoryArc.arcId === ev.arcId) {
      state.activeStoryArc = {
        ...state.activeStoryArc,
        stage: eff.arcNextStage,
        branch: eff.arcBranch || state.activeStoryArc.branch,
        monthsUntilNextStage: eff.arcDelayMonths ?? 2,
      };
    }
  }

  const resolvedKey = getEventTemplateKey(ev.id);
  if (!state.usedEventIds.includes(ev.id)) {
    state.usedEventIds.push(ev.id);
  }
  if (resolvedKey !== ev.id && !state.usedEventIds.includes(resolvedKey)) {
    state.usedEventIds.push(resolvedKey);
  }
  state.pendingEvent = null;
  state.currentSituationSummary = text;

  const timelineTitle = ev.arcTitle && ev.arcStage ? `${ev.title} (${ev.arcTitle} ${ev.arcStage}/${ev.arcTotalStages || 3})` : ev.title;
  addTimeline(state, ev.category, timelineTitle, `${choice.label}: ${text}`);
  checkAndUnlockAchievements(state);

  return { nextState: state, outcomeText: text };
}

export function resolveBoxingEventChallenge(
  prevState: GameState,
  choiceIndex: number,
  outcome: BoxingMatchOutcome
): { nextState: GameState; outcomeText: string } {
  const state = cloneState(prevState);
  const ev = state.pendingEvent;
  if (!ev) {
    return { nextState: state, outcomeText: '' };
  }
  const choice = ev.choices[choiceIndex] || ev.choices[0];
  const resolvedKey = getEventTemplateKey(ev.id);
  if (!state.usedEventIds.includes(ev.id)) {
    state.usedEventIds.push(ev.id);
  }
  if (resolvedKey !== ev.id && !state.usedEventIds.includes(resolvedKey)) {
    state.usedEventIds.push(resolvedKey);
  }
  state.pendingEvent = null;

  const fightRes = performActivity(state, {
    type: 'boxing_match',
    won: outcome.won,
    byKo: outcome.byKo,
    opponentName: outcome.opponentName,
    healthDelta: outcome.healthDelta,
    happinessDelta: outcome.happinessDelta,
    strengthGain: outcome.strengthGain,
    reputationGain: outcome.reputationGain,
    cashReward: outcome.cashReward,
    summaryText: outcome.summaryText,
    allowEventChallenge: true,
  });

  fightRes.nextState.currentSituationSummary = fightRes.message || choice?.outcomeText || '';
  checkAndUnlockAchievements(fightRes.nextState);
  return {
    nextState: fightRes.nextState,
    outcomeText: fightRes.message || outcome.summaryText,
  };
}

/** Escolha de máfia (ou opção de seguir vida civil) ao completar 18 anos */
export function chooseStartingMafia(
  prevState: GameState,
  orgId: string
): { nextState: GameState; message: string; success: boolean } {
  const state = cloneState(prevState);
  if (orgId === 'none' || orgId === 'civil') {
    const fallbackOrg = state.organizations[0];
    if (!fallbackOrg) {
      return {
        nextState: state,
        message: 'Nenhuma Família disponível.',
        success: false,
      };
    }
    orgId = fallbackOrg.id;
    if (getOrgReputation(state, fallbackOrg.id) < MIN_ORG_JOIN_REPUTATION) {
      addOrgReputation(state, fallbackOrg.id, MIN_ORG_JOIN_REPUTATION);
    }
  }
  const org = state.organizations.find((o) => o.id === orgId);
  if (!org) {
    return { nextState: state, message: 'Família não encontrada.', success: false };
  }
  const orgRep = getOrgReputation(state, org.id);
  if (orgRep < MIN_ORG_JOIN_REPUTATION) {
    return {
      nextState: state,
      message: `Reputação insuficiente com a ${org.name} (${orgRep}/${MIN_ORG_JOIN_REPUTATION}).`,
      success: false,
    };
  }
  state.membership = {
    orgId: org.id,
    rank: 'Associado',
    monthsInOrg: 0,
    yearsInOrg: 0,
    missionsCompleted: 0,
    alias: `${state.character.firstName} "${state.character.lastName}"`,
    notoriety: 4,
    totalMafiaProfit: 0,
    totalTributePaid: 0,
  };
  org.membersCount += 1;
  gainReputation(state, 6);
  state.character.attributes.lealdade = clamp(state.character.attributes.lealdade + 6);
  state.character.attributes.felicidade = clamp(state.character.attributes.felicidade + 5);
  state.pendingMafiaChoice = false;
  addTimeline(
    state,
    'organizacao',
    `Escolha aos 18 Anos: ${org.name}`,
    `Ao atingir a maioridade com ${orgRep} de reputação no clã, você jurou lealdade à ${org.name} e ingressou como Associado sob o comando de ${org.leader}.`
  );
  checkAndUnlockAchievements(state);
  return {
    nextState: state,
    message: `Você escolheu a ${org.name} (${orgRep} de reputação) e iniciou sua trajetória na máfia como Associado!`,
    success: true,
  };
}

export function buildSeventeenthBirthdayClothingEvent(state: GameState): GameEvent {
  const father = state.relationships.find((r) => r.alive && r.role === 'Pai');
  const mother = state.relationships.find((r) => r.alive && r.role === 'Mãe');
  const grandparent = state.relationships.find((r) => r.alive && (r.role === 'Avô' || r.role === 'Avó'));
  const otherCompanion = state.relationships.find(
    (r) => r.alive && (r.role === 'Irmão' || r.role === 'Amigo(a)')
  );
  const companion = father || mother || grandparent || otherCompanion;
  const companionText = companion
    ? formatRelativeName(companion)
    : `um amigo próximo da família ${state.character.lastName}`;
  const city = state.character.birthCity;
  const bornWithoutFather = !state.relationships.some((r) => r.role === 'Pai');

  const narrative =
    bornWithoutFather && mother && companion?.id === mother.id
      ? `Nesta nova fase em ${city}, ${companionText} juntou economias com esforço para levar você até o centro e escolher um traje novo que marque sua entrada na vida adulta.`
      : `Nesta nova fase em ${city}, ${companionText} convidou você para passear pelo centro e escolher um traje novo que combine com essa nova fase da sua vida.`;

  return {
    id: 'aniversario_17_loja_roupas',
    title: 'Aniversário',
    category: 'vida',
    narrative,
    minAge: 17,
    maxAge: 17,
    choices: [
      {
        id: 'ir_ate_loja',
        label: 'Ir até a Loja',
        detail: 'Visitar a loja tradicional do centro',
        outcomeText: `${companionText} acompanhou você até o comércio tradicional do centro para conhecer os trajes disponíveis.`,
        effects: {
          unlockClothing: true,
          felicidade: 4,
        },
      },
    ],
  };
}

/**
 * Avança 1 mês de vida do personagem (1/12 de ano).
 * Ao completar 12 meses, o personagem faz aniversário e avança 1 ano de idade.
 */
export function shouldShowMonthlyFinancialSummary(state: GameState): boolean {
  return Boolean(state.character.alive && state.character.age >= 18);
}

export function advanceOneMonth(
  prevState: GameState,
  rng: () => number = Math.random
): { nextState: GameState; logs: string[]; summary: MonthlyFinancialSummary } {
  const state = cloneState(prevState);
  if (!state.character.alive) {
    return {
      nextState: state,
      logs: ['A história deste personagem já foi encerrada.'],
      summary: {
        dateLabel: formatRoundLabel(state.roundNumber ?? Math.max(1, (state.fortnightsElapsed || 0) + 1)),
        age: state.character.age,
        items: [],
        totalIncome: 0,
        totalExpenses: 0,
        netCashChange: 0,
        netBankChange: 0,
        netInvestmentChange: 0,
        totalNetResult: 0,
        attributeChanges: [],
      },
    };
  }

  state.fortnightsElapsed = (state.fortnightsElapsed || 0) + 1;
  state.monthlyDevActionsUsed = 0;
  state.monthlyActivityCounts = {};
  state.monthlyCheckupUsed = false;
  state.monthlyLeisureUsed = false;
  state.monthlyFatherLessonUsed = false;
  state.monthlyYouthActionUsed = false;
  state.police.prisonActivitiesDoneThisMonth = [];
  const logs: string[] = [];

  // Advance calendar by 1 month
  let yearWrapped = false;
  state.character.currentDay = 1;
  state.character.currentMonth = (state.character.currentMonth || 1) + 1;
  if (state.character.currentMonth > 12) {
    state.character.currentMonth = 1;
    state.character.age += 1;
    state.actionsTakenThisYear = 0;
    yearWrapped = true;
  }

  const age = state.character.age;
  // Track exact months in organization
  if (state.membership) {
    state.membership.monthsInOrg = (state.membership.monthsInOrg || 0) + 1;
    state.membership.yearsInOrg = Math.floor(state.membership.monthsInOrg / 12);
  }

  // 1. Annual Birthday Milestones
  if (yearWrapped) {
    if (age === 6) {
      state.character.educationLevel = 'Ensino Fundamental I';
      addTimeline(state, 'vida', 'Ensino Fundamental I', 'Você iniciou o Ensino Fundamental I.');
      logs.push('Você iniciou o Ensino Fundamental I.');
    } else if (age === 12) {
      state.character.educationLevel = 'Ensino Fundamental II';
      addTimeline(state, 'vida', 'Ensino Fundamental II', 'Você avançou para o Ensino Fundamental II.');
      logs.push('Você avançou para o Ensino Fundamental II.');
    } else if (age === 16) {
      state.character.educationLevel = 'Ensino Médio';
      addTimeline(state, 'vida', 'Ensino Médio', 'Você avançou para o Ensino Médio.');
      logs.push('Você avançou para o Ensino Médio.');
    } else if (age === 17 && !state.clothingUnlocked) {
      state.clothingUnlocked = true;
      if (!state.ownedOutfits || state.ownedOutfits.length === 0) {
        state.ownedOutfits = [state.character.avatar.outfit];
      }
      state.pendingEvent = buildSeventeenthBirthdayClothingEvent(state);
      if (!state.usedEventIds.includes('aniversario_17_loja_roupas')) {
        state.usedEventIds.push('aniversario_17_loja_roupas');
      }
      addTimeline(
        state,
        'vida',
        'Aniversário',
        'Você fez aniversário e recebeu um convite para visitar o comércio tradicional do centro.'
      );
      logs.push('Você fez aniversário!');
    } else if (age === 18) {
      state.clothingUnlocked = true;
      if (
        state.character.educationLevel === 'Infância' ||
        state.character.educationLevel === 'Ensino Infantil' ||
        state.character.educationLevel === 'Ensino Fundamental' ||
        state.character.educationLevel === 'Ensino Fundamental I' ||
        state.character.educationLevel === 'Ensino Fundamental II'
      ) {
        state.character.educationLevel = 'Ensino Médio';
      }
      logs.push('Você atingiu a maioridade! Chegou a hora de escolher qual máfia irá integrar.');
      addTimeline(state, 'vida', 'Maioridade', 'Você atingiu a maioridade e agora responde plenamente por seus atos.');
      if (!state.membership && !state.police.imprisoned) {
        state.pendingMafiaChoice = true;
        state.pendingEvent = null;
      }
    }

    if (state.character.job && !state.police.imprisoned) {
      state.character.job.yearsWorked += 1;
    }

    // Aging relationships & inheritance
    for (const person of state.relationships) {
      if (!person.alive) continue;
      person.age += 1;
      person.profession = evolveProfessionByAge(person, rng);
      if (person.gender === 'M' && person.avatar) {
        if (person.age >= 56 && person.avatar.hairStyle === 'calvo' && rng() < 0.08) {
          person.avatar.hairStyle = 'careca';
        } else if (person.age >= 42 && person.avatar.hairStyle !== 'calvo' && person.avatar.hairStyle !== 'careca' && rng() < 0.06) {
          person.avatar.hairStyle = 'calvo';
        }
      }
      const deathRisk = person.age > 85 ? 0.28 : person.age > 74 ? 0.09 : person.age > 62 ? 0.025 : 0.002;
      if (rng() < deathRisk) {
        person.alive = false;
        const formattedName = formatRelativeName(person);
        state.character.attributes.felicidade = clamp(state.character.attributes.felicidade - 18);
        addTimeline(
          state,
          'relacionamentos',
          `Falecimento de ${formattedName}`,
          `${formattedName} faleceu.`
        );
        logs.push(`${formattedName} faleceu.`);

        if (
          (person.role === 'Pai' ||
            person.role === 'Mãe' ||
            person.role === 'Avô' ||
            person.role === 'Avó' ||
            person.role === 'Esposa') &&
          person.relation >= 40
        ) {
          const baseInheritance =
            person.role === 'Avô' || person.role === 'Avó'
              ? 3500 + rng() * 9500
              : 8000 + rng() * 22000;
          const inheritance = Math.round(baseInheritance * (person.relation / 100));
          state.finances.bankBalance += inheritance;
          state.finances.inheritanceReceived += inheritance;
          addTimeline(
            state,
            'financas',
            'Herança Recebida',
            `Você recebeu ${formatCurrency(inheritance)} de herança deixada por ${formattedName}.`,
            `+${formatCurrency(inheritance)}`
          );
          logs.push(`Você herdou ${formatCurrency(inheritance)} de ${formattedName}.`);
        }
      }
    }

    // Atualizar turma escolar quando entra na fase escolar ou troca de etapa
    if (age >= 4 && age <= 17) {
      ensureSchoolClass(state, rng);
    } else if (age >= 18) {
      state.schoolClass = undefined;
    }

    // Natural male baldness progression caused by aging
    if (state.character.avatar && state.character.avatar.gender !== 'F') {
      const currentHair = state.character.avatar.hairStyle;
      if (age >= 56 && currentHair === 'calvo' && rng() < 0.1) {
        state.character.avatar.hairStyle = 'careca';
        addTimeline(state, 'vida', 'Cabelo Caído', 'Com o passar dos anos, você ficou completamente careca.');
        logs.push('A idade chegou: você ficou careca.');
      } else if (age >= 42 && currentHair !== 'calvo' && currentHair !== 'careca' && rng() < 0.07) {
        state.character.avatar.hairStyle = 'calvo';
        addTimeline(state, 'vida', 'Calvície Natural', 'Os sinais do tempo apareceram e você começou a ficar calvo.');
        logs.push('Com o envelhecimento, você ficou calvo.');
      }
    }

    // Senior aging & realistic ~100-year mortality curve (crossing 100 is very rare, not impossible)
    if (age >= 60) {
      const decay = age >= 88 ? 8 : age >= 78 ? 6 : age >= 68 ? 4 : 2;
      state.character.attributes.saude = clamp(state.character.attributes.saude - decay);
    }
    const saudeNow = state.character.attributes.saude;
    let naturalDeathChance = 0;
    if (age >= 100) naturalDeathChance = 0.72;
    else if (age >= 96) naturalDeathChance = 0.48;
    else if (age >= 92) naturalDeathChance = 0.30;
    else if (age >= 88) naturalDeathChance = 0.16;
    else if (age >= 82) naturalDeathChance = 0.07;
    else if (age >= 74 && saudeNow < 50) naturalDeathChance = 0.08;

    if (saudeNow < 35 && age >= 70) {
      naturalDeathChance = Math.min(0.92, naturalDeathChance + 0.12);
    }

    if (saudeNow < 25 && age >= 35 && rng() < 0.24) {
      state.character.alive = false;
      state.character.deathReason = 'Parada cardiorrespiratória decorrente de saúde debilitada.';
    } else if (naturalDeathChance > 0 && rng() < naturalDeathChance) {
      state.character.alive = false;
      state.character.deathReason =
        age >= 88
          ? 'Falecimento por causas naturais em idade avançada.'
          : 'Complicações cardiovasculares agravadas pela idade avançada.';
    }
  }

  // Monthly critical health mortality risk (any adult age)
  if (state.character.alive && age >= 18 && state.character.attributes.saude <= 15 && rng() < 0.14) {
    state.character.alive = false;
    state.character.deathReason = 'Falência orgânica decorrente de saúde crítica.';
  }

  // Monthly school grade gentle drift if student (4..17) hasn't studied this month
  if (state.character.alive && age >= 4 && age <= 17) {
    if (typeof state.character.schoolGrade !== 'number') {
      state.character.schoolGrade = 72;
    }
    const studiedRecently = Boolean(state.monthlyActivityTracker?.studiedOrRead);
    if (!studiedRecently && state.character.schoolGrade > 35) {
      state.character.schoolGrade = clamp(state.character.schoolGrade - 2, 0, 100);
    }
  }

  // School-mandated psychologist check for minors with low happiness
  if (state.character.alive && age >= 6 && age <= 17 && !state.police.imprisoned) {
    const health = ensureHealthState(state);
    if (!health.schoolPsychologistRequired && state.character.attributes.felicidade <= 38 && rng() < 0.35) {
      health.schoolPsychologistRequired = true;
      addTimeline(
        state,
        'saude',
        'Recomendação Escolar: Psicólogo',
        'A coordenação da escola conversou com seus responsáveis sobre seu bem-estar emocional e determinou acompanhamento psicológico. Peça aos seus pais em Bem-estar.'
      );
    }
  }

  // Silent friendship decay from prolonged inactivity (happens without notifying the player)
  if (state.character.alive && age >= 6) {
    const keptRelationships: RelationshipPerson[] = [];
    for (const person of state.relationships) {
      if (person.alive && person.role === 'Amigo(a)') {
        const lastStep = person.lastInteractedStep ?? 0;
        const gap = state.fortnightsElapsed - lastStep;
        if (gap >= 2) {
          person.neglectMonths = (person.neglectMonths ?? 0) + 1;
          if (person.neglectMonths >= 4) {
            const decay = person.neglectMonths >= 7 ? 7 : 5;
            person.relation = clamp(person.relation - decay, 0, 100);
            person.trust = clamp(person.trust - 2, 0, 100);
          }
          if (person.relation <= 6 || (person.neglectMonths >= 10 && person.relation <= 18)) {
            continue; // Silently drift apart without informing the player
          }
        } else {
          person.neglectMonths = 0;
        }
      }
      keptRelationships.push(person);
    }
    state.relationships = keptRelationships;
  }

  // 1b. Monthly University Tuition, Course Progress, Performance & Graduation (suspended while imprisoned or fugitive)
  let universityTuitionPaidThisMonth = 0;
  let universityCourseNamePaid = '';
  if (state.character.enrolledCourseId && !state.police.imprisoned && !state.police.fugitive) {
    const course = UNIVERSITY_COURSES.find((c) => c.id === state.character.enrolledCourseId);
    if (course) {
      const paidMonthly = spendFunds(state, course.tuition);
      if (!paidMonthly) {
        state.character.coursePerformance = clamp((state.character.coursePerformance ?? 60) - 6);
        logs.push(`Taxa da faculdade (${formatCurrency(course.tuition)} por rodada) em atraso! Sem avanço acadêmico nesta rodada.`);
      } else {
        universityTuitionPaidThisMonth = course.tuition;
        universityCourseNamePaid = course.name;
        state.character.courseMonthsCompleted = (state.character.courseMonthsCompleted || 0) + 1;
        const curPerf = state.character.coursePerformance ?? 60;
        const perfDrift =
          state.character.attributes.inteligencia >= 72 && state.character.attributes.felicidade >= 50
            ? 1
            : state.character.attributes.felicidade < 35
            ? -3
            : -1;
        state.character.coursePerformance = clamp(curPerf + perfDrift);

        if (state.character.courseMonthsCompleted % 6 === 0) {
          state.character.attributes.inteligencia = clamp(state.character.attributes.inteligencia + 2);
        }
        if (state.character.courseMonthsCompleted >= course.durationMonths) {
          if (state.character.coursePerformance < 50) {
            state.character.courseMonthsCompleted = Math.max(0, course.durationMonths - 2);
            logs.push(`Desempenho baixo em ${course.name} (${state.character.coursePerformance}%). Clique em "Estudar mais!" na aba Atividades para se formar.`);
          } else {
            const withHonors = state.character.coursePerformance >= 85;
            if (!state.character.completedDegrees.includes(course.id)) {
              state.character.completedDegrees.push(course.id);
            }
            state.character.educationLevel = 'Ensino Superior';
            state.character.enrolledCourseId = null;
            state.character.courseMonthsCompleted = 0;
            state.character.coursePerformance = 0;
            state.character.studying = false;
            state.character.attributes.inteligencia = clamp(
              state.character.attributes.inteligencia + (withHonors ? 10 : 6)
            );
            state.character.attributes.felicidade = clamp(
              state.character.attributes.felicidade + (withHonors ? 12 : 8)
            );
            if (withHonors) {
              gainReputation(state, 4);
            }
            addTimeline(
              state,
              'vida',
              withHonors ? `Formatura com Honras em ${course.name}` : `Formatura em ${course.name}`,
              `Você concluiu a faculdade de ${course.name}${withHonors ? ' com honras acadêmicas' : ''} e conquistou seu diploma superior!`
            );
            logs.push(`Formatura concluída! Você recebeu o diploma em ${course.name}.`);
          }
        }
      }
    }
  }

  // 2. Prison 1-month (30-day) countdown & Good Behavior progress
  // Detido aguardando julgamento sem outra pena não tem pena para decrementar
  // nem é solto por este bloco; o prazo de preparo é tratado no fim da rodada.
  const detainedWithoutSentence =
    Boolean(state.police.activeCase?.detainedAwaitingTrial) &&
    (state.police.prisonDaysLeft || 0) <= 0 &&
    !state.police.isLifeSentence;
  // Liberdade condicional: a pena restante diminui uma rodada por avanço,
  // mesmo em liberdade. Ao zerar, a condicional está cumprida de vez.
  const paroleStatus = getParoleStatus(state);
  if (paroleStatus.active) {
    const remainingDays = Math.max(0, paroleStatus.daysLeft - 30);
    state.police.prisonTotalDaysServed += Math.min(30, paroleStatus.daysLeft);
    if (remainingDays <= 0) {
      clearParoleFields(state);
      state.police.paroleRevokedNoParole = false;
      state.police.prisonDaysLeft = 0;
      state.police.prisonSentenceTotalDays = 0;
      state.police.prisonParoleBonus = 0;
      state.police.paroleRequiredPct = PAROLE_BASE_REQUIRED_PCT;
      state.police.paroleLawyerReductionPreserved = false;
      state.police.paroleLawyerReductionCancelled = false;
      state.police.prisonActivitiesDoneThisMonth = [];
      state.police.underInvestigation = false;
      state.police.suspicion = Math.max(10, state.police.suspicion - 35);
      state.police.prisonGoodBehavior = 20;
      addTimeline(
        state,
        'policia',
        'Condicional Cumprida e Direitos Renovados',
        'Você cumpriu integralmente a pena restante em liberdade condicional e teve seus direitos de cidadão restaurados.'
      );
      logs.push('Você cumpriu a liberdade condicional e renovou seus direitos civis.');
    } else {
      state.police.paroleDaysLeft = remainingDays;
      state.police.paroleRoundsLeft = Math.ceil(remainingDays / 30);
      state.police.prisonDaysLeft = remainingDays;
      logs.push(
        `Liberdade condicional em curso: restam ${formatPrisonRemaining(remainingDays)} de pena.`
      );
    }
  }
  if (state.police.imprisoned && !detainedWithoutSentence) {
    const familyLawyer = getFamilyLawyerTier(state);
    if (familyLawyer && getEffectiveLawyerTier(state) === familyLawyer && migrateLawyerTier(state.police.lawyerTier) !== familyLawyer) {
      advanceParoleLawyerThreshold(state);
    }
    if (!state.police.isLifeSentence) {
      state.police.prisonDaysLeft = Math.max(0, state.police.prisonDaysLeft - 30);
    }
    state.police.prisonTotalDaysServed += 30;
    state.police.prisonGoodBehavior = clamp((state.police.prisonGoodBehavior ?? 20) + 4);
    if (state.fortnightsElapsed % 4 === 0) {
      state.character.attributes.saude = clamp(state.character.attributes.saude - 1);
    }
    if (state.fortnightsElapsed % 2 === 0) {
      state.character.attributes.felicidade = clamp(state.character.attributes.felicidade - 3);
    }
    if (
      !state.police.isLifeSentence &&
      state.police.prisonDaysLeft === 0 &&
      !state.police.activeCase?.detainedAwaitingTrial
    ) {
      state.police.imprisoned = false;
      state.police.isLifeSentence = false;
      state.police.fugitive = false;
      state.police.fugitiveDaysOwed = 0;
      clearParoleFields(state);
      state.police.paroleRevokedNoParole = false;
      state.police.prisonSentenceTotalDays = 0;
      state.police.prisonParoleBonus = 0;
      state.police.paroleRequiredPct = PAROLE_BASE_REQUIRED_PCT;
      state.police.prisonActivitiesDoneThisMonth = [];
      state.police.paroleLawyerReductionPreserved = false;
      state.police.paroleLawyerReductionCancelled = false;
      state.police.underInvestigation = false;
      state.police.suspicion = Math.max(10, state.police.suspicion - 35);
      state.police.prisonGoodBehavior = 20;
      state.character.attributes.felicidade = clamp(state.character.attributes.felicidade + 14);
      addTimeline(
        state,
        'policia',
        'Liberdade Concedida e Direitos Renovados',
        'Você cumpriu integralmente sua pena, deixou o presídio e teve seus direitos de cidadão restaurados.'
      );
      logs.push('Você cumpriu sua pena, recuperou a liberdade e renovou seus direitos civis.');
    } else if (yearWrapped) {
      logs.push(
        state.police.isLifeSentence
          ? 'Cumprindo Prisão Perpétua.'
          : `Cumprindo pena na prisão. Restam ${formatPrisonRemaining(state.police.prisonDaysLeft, state.police.isLifeSentence)}.`
      );
    }
  }

  // 2b. Dynamic Monthly Attribute Trends (based on player condition & previous month activity, bounded by relative baseline floor)
  const attributeChanges = applyMonthlyAttributeTrends(state, rng);

  // 3. Monthly Prorated Finances (1/12 of annual cash flow) + Detailed Monthly Summary
  const STEP_DIV = 12;
  let stepIncome = 0;
  let stepExpense = 0;
  const summaryItems: MonthlyFinancialLineItem[] = [];

  if (state.character.job && !state.police.imprisoned) {
    const salaryMonth = state.character.job.salary / STEP_DIV;
    stepIncome += salaryMonth;
    const roundedSalary = Math.round(salaryMonth);
    if (roundedSalary > 0) {
      summaryItems.push({
        id: 'salary',
        label: `Salário · ${state.character.job.title}`,
        detail: state.character.jobAsCover ? 'Carreira formal (Lavar Dinheiro)' : state.character.job.sector,
        amount: roundedSalary,
        category: 'trabalho',
      });
    }
  }

  if (state.membership) {
    const rankInfo = RANK_REQUIREMENTS[state.membership.rank];
    const stipend = state.police.imprisoned ? rankInfo.stipend * 0.35 : rankInfo.stipend;
    const stipendMonth = stipend / STEP_DIV;
    stepIncome += stipendMonth;
    const roundedStipend = Math.round(stipendMonth);
    if (roundedStipend > 0) {
      const rankLabel = getOrgRankLabel(state.membership.rank, state.membership.orgId);
      summaryItems.push({
        id: 'mafia_stipend',
        label: `Repasse da Máfia (${rankLabel})`,
        detail: state.police.imprisoned ? 'Auxílio reduzido na prisão' : 'Cota por rodada da Família',
        amount: roundedStipend,
        category: 'mafia',
      });
    }
  }

  const controlledTerritories = state.territories.filter((t) => t.playerControl >= 50);
  const territoryIncome = controlledTerritories.reduce(
    (sum, t) => sum + (t.potentialIncome * (t.playerControl / 100) * 0.26) / STEP_DIV,
    0
  );
  if (territoryIncome > 0) {
    stepIncome += territoryIncome;
    const roundedTerr = Math.round(territoryIncome);
    if (roundedTerr > 0) {
      summaryItems.push({
        id: 'territories',
        label: `Territórios (${controlledTerritories.length} ${controlledTerritories.length === 1 ? 'região' : 'regiões'})`,
        detail: controlledTerritories.map((t) => t.name).slice(0, 3).join(', '),
        amount: roundedTerr,
        category: 'ativo',
      });
    }
  }

  // Proteção recorrente de comércios extorquidos: paga por rodada, com
  // medo arrefecendo, rancor subindo em valor abusivo e risco de o
  // comércio quebrar ou denunciar (ver extortion.ts).
  if (state.extortionProtections && state.extortionProtections.length > 0) {
    const extortionMonth = advanceExtortionProtections(state.extortionProtections, rng);
    state.extortionProtections = extortionMonth.protections;
    if (extortionMonth.totalPaid > 0) {
      stepIncome += extortionMonth.totalPaid;
      summaryItems.push({
        id: 'extortion_protection',
        label: `Proteção de Comércios (${extortionMonth.payments.length} ${extortionMonth.payments.length === 1 ? 'comércio' : 'comércios'})`,
        detail: extortionMonth.payments
          .map((payment) => `${payment.protection.businessName} (${formatCurrency(payment.amount)})`)
          .slice(0, 3)
          .join(' · '),
        amount: extortionMonth.totalPaid,
        category: 'mafia',
      });
      for (const payment of extortionMonth.payments) {
        addTimeline(
          state,
          'crime',
          `Proteção Recebida · ${payment.protection.businessName}`,
          `${payment.protection.ownerName} pagou ${formatCurrency(payment.amount)} pela proteção do comércio ${payment.protection.businessName} nesta rodada.`
        );
      }
      logs.push(
        `Proteção de comércios rendeu ${formatCurrency(extortionMonth.totalPaid)} nesta rodada.`
      );
    }
    for (const broken of extortionMonth.brokenNow) {
      addTimeline(
        state,
        'crime',
        `Comércio Quebrou · ${broken.businessName}`,
        `O comércio ${broken.businessName}, de ${broken.ownerName}, não aguentou pagar ${formatCurrency(broken.monthlyAmount)} por rodada e fechou as portas. A proteção recorrente acabou.`
      );
      logs.push(`O comércio ${broken.businessName} quebrou, fechou as portas e parou de pagar proteção.`);
    }
    for (const overdue of extortionMonth.overdueNow) {
      addTimeline(
        state,
        'crime',
        `Pagamento em Atraso · ${overdue.businessName}`,
        `${overdue.ownerName} quebrou o acordo de proteção do comércio ${overdue.businessName} e não pagou ${formatCurrency(overdue.monthlyAmount)} nesta rodada. A tensão do acordo chegou ao limite.`
      );
      logs.push(
        `Pagamento em atraso: ${overdue.businessName} não pagou a proteção nesta rodada e quebrou o acordo.`
      );
    }
    for (const denounced of extortionMonth.denouncedNow) {
      state.police.suspicion = clampSuspicion(state.police.suspicion + 18, state.police.fugitive);
      // A denúncia abre processo de extorsão (ou acumula a acusação desse
      // comércio no processo ativo, sem duplicar a mesma acusação) e a
      // exposição custa reputação. Só notificação e processo: nenhuma
      // tela nova fica pendente por causa do comércio.
      const extortionCharge = `Extorsão contra ${denounced.businessName}`;
      const alreadyCharged = state.police.activeCase
        ? getLegalChargeNames(state.police.activeCase).includes(extortionCharge)
        : false;
      const wasOnParole = isOnParole(state);
      if (!alreadyCharged && state.character.age >= 18) {
        addOrAccumulateCase(
          state,
          {
            id: uid('case', rng),
            charge: extortionCharge,
            severity: 2,
            isOrganizedCrime: Boolean(state.membership),
            evidenceStrength: Math.min(90, 58 + Math.round(extortionTension(denounced) * 0.3)),
            bailAmount: 24000,
            interrogated: false,
            fortnightsPending: 0,
          },
          { committedNewCrime: false }
        );
      }
      addOrgReputation(state, state.membership?.orgId || '', -4);
      const paroleNote =
        wasOnParole && state.police.imprisoned
          ? ' A denúncia também revogou sua liberdade condicional.'
          : '';
      addTimeline(
        state,
        'policia',
        `Denúncia de Extorsão · ${denounced.businessName}`,
        `${denounced.ownerName}, dono do comércio ${denounced.businessName}, cansou de pagar ${formatCurrency(denounced.monthlyAmount)} por rodada e denunciou a extorsão à polícia. A proteção recorrente acabou, um processo de extorsão foi aberto contra você e sua reputação sofreu com a exposição.${paroleNote}`
      );
      logs.push(
        `${denounced.ownerName} denunciou a extorsão do comércio ${denounced.businessName} à polícia. Processo de extorsão aberto.${paroleNote}`
      );
    }
  }

  const survivingBusinesses: Business[] = [];
  let bizMonthNetTotal = 0;
  let bizCounted = 0;
  const bizDetails: string[] = [];
  for (const biz of state.businesses) {
    if (yearWrapped) biz.yearsOwned += 1;
    if (state.fortnightsElapsed % 3 === 0) {
      biz.condition = clamp(biz.condition - 1, 25, 100);
    }
    // Accountant loyalty drift & New Nort tax audit risk when Fachada Ativa is enabled
    if (biz.accountant) {
      const tierDef = ACCOUNTANT_TIERS[biz.accountant.tier] ?? Object.values(ACCOUNTANT_TIERS)[0];
      const benDef =
        ACCOUNTANT_BENEFITS[biz.accountant.benefitsLevel] ?? Object.values(ACCOUNTANT_BENEFITS)[0];
      const salaryBonus = Math.round(((biz.accountant.monthlySalary - tierDef.monthlySalary) / tierDef.monthlySalary) * 30);
      const targetLoyalty = clamp(52 + benDef.loyaltyTargetBonus + salaryBonus, 15, 100);
      if (biz.accountant.loyalty < targetLoyalty) {
        biz.accountant.loyalty = clamp(biz.accountant.loyalty + 3);
      } else if (biz.accountant.loyalty > targetLoyalty) {
        biz.accountant.loyalty = clamp(biz.accountant.loyalty - 4);
      }
    }

    const metrics = calculateBusinessAnnual(biz);
    const bizRevMonth = metrics.revenue / STEP_DIV;
    const bizExpMonth = metrics.expense / STEP_DIV;
    stepIncome += bizRevMonth;
    stepExpense += bizExpMonth;
    const bizNet = Math.round(bizRevMonth - bizExpMonth);
    bizMonthNetTotal += bizNet;
    bizCounted += 1;
    bizDetails.push(`${biz.name} (${bizNet >= 0 ? '+' : ''}${formatCurrency(bizNet)})`);

    if (metrics.heat > 0 && state.fortnightsElapsed % 6 === 0) {
      state.police.suspicion = clampSuspicion(
        state.police.suspicion + Math.round(metrics.heat * 0.3),
        state.police.fugitive
      );
    }

    // Denúncia do fisco de New Nort & business closure if accountant does poor work on Fachada Ativa
    if (biz.illicitFront) {
      const receitaRisk = calculateReceitaRisk(biz) * getPoliticalReceitaMultiplier(state);
      if (rng() < receitaRisk) {
        state.police.suspicion = clampSuspicion(state.police.suspicion + 28, state.police.fugitive);
        // Nova denúncia acumula acusação no processo ativo, sem substituí-lo.
        addOrAccumulateCase(state, {
          id: uid('case', rng),
          charge: `Denúncia do fisco de New Nort e caixa paralelo (${biz.name})`,
          severity: 2,
          isOrganizedCrime: Boolean(state.membership),
          evidenceStrength: 78,
          bailAmount: 36000,
          interrogated: false,
          fortnightsPending: 0,
        }, { committedNewCrime: false });
        const accLabel = biz.accountant ? `${biz.accountant.name} (confiança ${biz.accountant.loyalty}%)` : 'sem contador';
        addTimeline(
          state,
          'policia',
          `Interdição do fisco de New Nort: ${biz.name}`,
          `O trabalho deficiente do contador ${accLabel} expôs a operação de Lavar Dinheiro. O fisco de New Nort denunciou você e lacrou o estabelecimento!`
        );
        logs.push(`O fisco de New Nort lacrou ${biz.name} após falha contábil!`);
        continue; // Business permanently closed by the New Nort tax authority
      }
    }
    survivingBusinesses.push(biz);
  }
  state.businesses = survivingBusinesses;

  if (bizCounted > 0) {
    summaryItems.push({
      id: 'businesses',
      label: `Empresas (${bizCounted} ${bizCounted === 1 ? 'ativa' : 'ativas'})`,
      detail: bizDetails.slice(0, 3).join(' · '),
      amount: bizMonthNetTotal,
      category: 'ativo',
    });
  }

  let rentMonthTotal = 0;
  let rentedCount = 0;
  let propUpkeepTotal = 0;
  let rentalsPaidTotal = 0;
  let rentalsPaidCount = 0;
  for (const prop of state.finances.properties) {
    prop.rentToggledThisMonth = false;
    if (prop.rentedFromStore) {
      const rentCost = prop.rentalCostPerRound ?? rentalCostPerRound(prop.value);
      stepExpense += rentCost;
      rentalsPaidTotal += rentCost;
      rentalsPaidCount += 1;
      continue;
    }
    if (prop.forRent) {
      const rMonth = propertyRentIncomePerRound(prop);
      stepIncome += rMonth;
      rentMonthTotal += rMonth;
      rentedCount += 1;
    }
    const pUpkeep = prop.annualUpkeep / STEP_DIV;
    stepExpense += pUpkeep;
    propUpkeepTotal += pUpkeep;
    if (state.fortnightsElapsed % 4 === 0) {
      prop.condition = clamp(prop.condition - 1, 20, 100);
    }
    if (yearWrapped) {
      prop.value = Math.round(prop.value * (1 + (rng() * 0.04 - 0.005)));
    }
  }
  if (rentedCount > 0) {
    const roundedRent = Math.round(rentMonthTotal);
    if (roundedRent > 0) {
      summaryItems.push({
        id: 'properties_rent',
        label: `Aluguel de Imóveis (${rentedCount} ${rentedCount === 1 ? 'alugado' : 'alugados'})`,
        detail: 'Renda por rodada de locação',
        amount: roundedRent,
        category: 'ativo',
      });
    }
  }
  if (state.finances.properties.length > 0) {
    const roundedPropUpkeep = Math.round(propUpkeepTotal);
    if (roundedPropUpkeep > 0) {
      summaryItems.push({
        id: 'properties_upkeep',
        label: `Manutenção de Imóveis (${state.finances.properties.filter((p) => !p.rentedFromStore).length})`,
        detail: 'Conservação e taxas prediais',
        amount: -roundedPropUpkeep,
        category: 'despesa',
      });
    }
  }

  // Monthly vehicle wear accelerates with vehicle age until reaching irreparable state
  let vehUpkeepTotal = 0;
  let activeVehCount = 0;
  for (const veh of state.finances.vehicles) {
    if (veh.rentedFromStore) {
      const rentCost = veh.rentalCostPerRound ?? rentalCostPerRound(veh.value);
      stepExpense += rentCost;
      rentalsPaidTotal += rentCost;
      rentalsPaidCount += 1;
      continue;
    }
    const vUpkeep = veh.irreparable ? 0 : veh.annualUpkeep / STEP_DIV;
    stepExpense += vUpkeep;
    vehUpkeepTotal += vUpkeep;
    if (!veh.irreparable) activeVehCount += 1;
    if (!veh.irreparable) {
      veh.monthsOwned = (veh.monthsOwned ?? 0) + 1;
      const vehAge = Math.floor(veh.monthsOwned / 12);
      const wear = getMonthlyVehicleWear(vehAge);
      veh.condition = clamp(veh.condition - wear, 0, 100);
      if (veh.condition <= 0 || (vehAge >= 16 && veh.condition <= 8)) {
        veh.condition = 0;
        veh.irreparable = true;
        veh.value = Math.max(800, Math.round(veh.value * 0.18));
        addTimeline(
          state,
          'financas',
          `Veículo Irreparável: ${veh.name}`,
          `O desgaste acumulado dos anos levou ${veh.name} à perda total mecânica. Não pode mais ser reparado.`
        );
        logs.push(`${veh.name} tornou-se irreparável pelo desgaste do tempo!`);
      }
    }
    if (yearWrapped && !veh.irreparable) {
      veh.value = Math.max(1500, Math.round(veh.value * 0.95));
    }
  }
  if (activeVehCount > 0) {
    const roundedVehUpkeep = Math.round(vehUpkeepTotal);
    if (roundedVehUpkeep > 0) {
      summaryItems.push({
        id: 'vehicles_upkeep',
        label: `Manutenção de Veículos (${activeVehCount})`,
        detail: 'Combustível e revisão da frota',
        amount: -roundedVehUpkeep,
        category: 'despesa',
      });
    }
  }

  if (rentalsPaidCount > 0 && rentalsPaidTotal > 0) {
    summaryItems.push({
      id: 'rentals_paid',
      label: `Aluguéis Pagos (${rentalsPaidCount} ${rentalsPaidCount === 1 ? 'item alugado' : 'itens alugados'})`,
      detail: 'Imóveis e veículos alugados na loja',
      amount: -Math.round(rentalsPaidTotal),
      category: 'despesa',
    });
  }

  let investmentDeltaTotal = 0;
  for (const inv of state.finances.investments) {
    const prevVal = inv.currentValue;
    const swing = (inv.annualYieldRate + (rng() * 2 - 1) * inv.volatility) / STEP_DIV;
    inv.currentValue = Math.max(100, Math.round(inv.currentValue * (1 + swing)));
    investmentDeltaTotal += inv.currentValue - prevVal;
  }
  if (state.finances.investments.length > 0 && investmentDeltaTotal !== 0) {
    summaryItems.push({
      id: 'investments',
      label: `Investimentos (${state.finances.investments.length} ${state.finances.investments.length === 1 ? 'ativo' : 'ativos'})`,
      detail: 'Variação da carteira na rodada',
      amount: investmentDeltaTotal,
      category: 'ativo',
    });
  }

  let bankInterestGain = 0;
  if (state.finances.bankBalance > 0) {
    bankInterestGain = Math.round((state.finances.bankBalance * 0.03) / STEP_DIV);
    state.finances.bankBalance += bankInterestGain;
    if (bankInterestGain > 0) {
      summaryItems.push({
        id: 'bank_interest',
        label: 'Rendimento Bancário',
        detail: 'Juros de 0,25% por rodada sobre saldo em conta',
        amount: bankInterestGain,
        category: 'banco',
      });
    }
  }

  const remainingDebts = [];
  let debtBankDebits = 0;
  const activeDebtsCount = state.finances.debts.length;
  for (const debt of state.finances.debts) {
    // Amortização pela fatia do principal nos meses restantes: o saldo zera
    // no vencimento, sem perdão do resíduo.
    if (!Number.isFinite(debt.monthsLeft) || (debt.monthsLeft as number) <= 0) {
      debt.monthsLeft = Math.max(1, debt.yearsLeft * STEP_DIV);
    }
    const monthsLeft = Math.max(1, debt.monthsLeft as number);
    const principalSlice = monthsLeft <= 1 ? debt.principal : debt.principal / monthsLeft;
    const stepInterest = (debt.principal * debt.interestRate) / STEP_DIV;
    const stepPayment = Math.round(principalSlice + stepInterest);
    state.finances.bankBalance -= stepPayment;
    debtBankDebits += stepPayment;
    debt.principal = Math.max(0, Math.round(debt.principal - principalSlice));
    debt.monthsLeft = monthsLeft - 1;
    debt.yearsLeft = Math.max(0, Math.ceil((debt.monthsLeft as number) / STEP_DIV));
    if (debt.principal > 50) {
      remainingDebts.push(debt);
    }
  }
  state.finances.debts = remainingDebts;
  if (debtBankDebits > 0) {
    summaryItems.push({
      id: 'loan_debits',
      label: `Empréstimos (${activeDebtsCount} ${activeDebtsCount === 1 ? 'contrato' : 'contratos'})`,
      detail: 'Debitado automaticamente da Conta Bancária',
      amount: -debtBankDebits,
      category: 'banco',
    });
  }

  if (universityTuitionPaidThisMonth > 0) {
    summaryItems.push({
      id: 'university_tuition',
      label: `Taxa da Faculdade`,
      detail: universityCourseNamePaid,
      amount: -universityTuitionPaidThisMonth,
      category: 'despesa',
    });
  }

  // Monthly legal defense retainer billing (always billed monthly for adults 18+)
  // Contratação já debitou a primeira rodada; não cobrar de novo no avanço seguinte.
  if (age >= 18 && state.police.lawyerTier !== 'publico' && !state.police.lawyerChangedThisMonth) {
    const lawyerOpt = LAWYER_OPTIONS[state.police.lawyerTier];
    const lawyerMonthlyFee = getLawyerRetainer(state.police.lawyerTier, state.police.imprisoned);
    if (lawyerMonthlyFee > 0) {
      const projectedLiquidAfterPrior =
        state.finances.cash +
        state.finances.bankBalance +
        Math.round(stepIncome) -
        Math.round(stepExpense);
      if (projectedLiquidAfterPrior >= lawyerMonthlyFee || state.finances.cash + state.finances.bankBalance >= lawyerMonthlyFee) {
        stepExpense += lawyerMonthlyFee;
        summaryItems.push({
          id: 'legal_defense',
          label: `Honorários: ${lawyerOpt.name}`,
          detail: state.police.imprisoned
            ? 'Cobrança fixa por rodada (+100% taxa prisional)'
            : 'Honorários jurídicos por rodada',
          amount: -lawyerMonthlyFee,
          category: 'despesa',
        });
        if (state.police.imprisoned) advanceParoleLawyerThreshold(state);
      } else {
        state.police.lawyerRescindedTier = state.police.lawyerTier;
        state.police.lawyerRescindedStep = state.fortnightsElapsed || 0;
        state.police.lawyerTier = 'publico';
        addTimeline(
          state,
          'policia',
          'Contrato Jurídico Encerrado',
          `Sem saldo para cobrir os honorários por rodada de ${lawyerOpt.name} (${formatCurrency(lawyerMonthlyFee)} por rodada), sua defesa foi revertida para o Defensor Público.`
        );
        logs.push(`Defesa jurídica revertida para Defensor Público por falta de saldo para honorários por rodada.`);
      }
    }
  }

  state.police.lawyerChangedThisMonth = false;

  const livingCostAnnual =
    age < 18 ? 0 : state.police.imprisoned ? 600 : 2280 + state.finances.properties.length * 1600;
  const livingCostMonth = livingCostAnnual / STEP_DIV;
  stepExpense += livingCostMonth;
  const roundedLivingCost = Math.round(livingCostMonth);
  // O valor da alimentação entra nesta linha do fechamento, sem linha própria.
  const livingCostItem: MonthlyFinancialLineItem | null =
    roundedLivingCost > 0
      ? {
          id: 'living_cost',
          label: 'Custo de Vida',
          detail: state.police.imprisoned
            ? 'Despesas básicas no presídio'
            : 'Moradia e despesas básicas',
          amount: -roundedLivingCost,
          category: 'despesa',
        }
      : null;
  if (livingCostItem) {
    summaryItems.push(livingCostItem);
  }

  // Estilo de Vida mensal (Alimentação, Academia e Plano de Saúde — 18+ fora da prisão)
  const lifestylePlans = ensureLifestylePlans(state);
  const foodPlan = getFoodPlan(lifestylePlans.foodPlanId);
  const gymPlan = getGymPlan(lifestylePlans.gymPlanId);
  const healthPlan = getHealthPlan(lifestylePlans.healthPlanId);

  if (age >= 18 && !state.police.imprisoned) {
    const availableForLifestyle =
      Math.max(0, state.finances.cash) +
      Math.max(0, state.finances.bankBalance) +
      Math.max(0, Math.round(stepIncome));

    // Alimentação mensal (sempre ativa; rebaixa para básica se sem saldo para categoria premium)
    let activeFood = foodPlan;
    if (activeFood.id !== 'basica' && availableForLifestyle < activeFood.monthlyCost) {
      lifestylePlans.foodPlanId = 'basica';
      activeFood = getFoodPlan('basica');
      addTimeline(
        state,
        'financas',
        'Alimentação Rebaixada',
        `Sem saldo suficiente para manter ${foodPlan.name}, sua dieta foi ajustada para Alimentação Básica.`
      );
    }
    stepExpense += activeFood.monthlyCost;
    // Sem linha própria no fechamento: o plano segue valendo (efeitos e
    // rebaixamento), mas o valor é somado ao Custo de Vida.
    if (livingCostItem) {
      livingCostItem.amount -= activeFood.monthlyCost;
    } else {
      summaryItems.push({
        id: 'living_cost',
        label: 'Custo de Vida',
        detail: 'Moradia e despesas básicas',
        amount: -activeFood.monthlyCost,
        category: 'despesa',
      });
    }

    // Academia mensal (opcional)
    let activeGym = gymPlan;
    if (activeGym.monthlyCost > 0) {
      if (availableForLifestyle >= activeFood.monthlyCost + activeGym.monthlyCost) {
        stepExpense += activeGym.monthlyCost;
        summaryItems.push({
          id: 'lifestyle_gym',
          label: `Academia (${activeGym.name})`,
          detail: 'Taxa de treino e bem-estar',
          amount: -activeGym.monthlyCost,
          category: 'despesa',
        });
      } else {
        lifestylePlans.gymPlanId = 'nenhuma';
        activeGym = getGymPlan('nenhuma');
        addTimeline(
          state,
          'financas',
          'Matrícula na Academia Cancelada',
          `Sem saldo para cobrir ${gymPlan.name} (${formatCurrency(gymPlan.monthlyCost)} por rodada), sua academia foi cancelada.`
        );
      }
    }

    // Plano de Saúde mensal (opcional)
    let activeHealthPlan = healthPlan;
    if (activeHealthPlan.monthlyCost > 0) {
      if (
        availableForLifestyle >=
        activeFood.monthlyCost + activeGym.monthlyCost + activeHealthPlan.monthlyCost
      ) {
        stepExpense += activeHealthPlan.monthlyCost;
        summaryItems.push({
          id: 'lifestyle_health_plan',
          label: activeHealthPlan.name,
          detail: 'Taxa do plano de saúde',
          amount: -activeHealthPlan.monthlyCost,
          category: 'despesa',
        });
      } else {
        lifestylePlans.healthPlanId = 'nenhum';
        activeHealthPlan = getHealthPlan('nenhum');
        addTimeline(
          state,
          'saude',
          'Plano de Saúde Cancelado',
          `Sem saldo para cobrir ${healthPlan.name} (${formatCurrency(healthPlan.monthlyCost)} por rodada), seu plano foi suspenso.`
        );
      }
    }

    // Aplica impactos mensais de Alimentação + Academia na Saúde e Felicidade (com limites rígidos)
    const lifestyleHealthDelta = activeFood.monthlyHealthDelta + activeGym.monthlyHealthDelta;
    const lifestyleHappyDelta = activeFood.monthlyHappinessDelta + activeGym.monthlyHappinessDelta;
    if (lifestyleHealthDelta !== 0) {
      state.character.attributes.saude = clamp(
        state.character.attributes.saude + lifestyleHealthDelta
      );
    }
    if (lifestyleHappyDelta !== 0) {
      state.character.attributes.felicidade = clamp(
        state.character.attributes.felicidade + lifestyleHappyDelta
      );
    }
  }

  // Sistema de Saúde & Doenças (Leves, Medianas e Graves)
  if (state.character.alive && age >= 4) {
    const health = ensureHealthState(state);
    const curFood = getFoodPlan(lifestylePlans.foodPlanId);
    const curGym = getGymPlan(lifestylePlans.gymPlanId);
    const curHealthPlan = getHealthPlan(lifestylePlans.healthPlanId);

    if (health.activeIllness) {
      const ill = health.activeIllness;
      ill.monthsActive += 1;
      const minSaudeFloor = age < 18 ? 20 : 0;
      state.character.attributes.saude = clamp(
        Math.max(minSaudeFloor, state.character.attributes.saude - ill.monthlyHealthDrain)
      );
      state.character.attributes.felicidade = clamp(
        state.character.attributes.felicidade - ill.monthlyHappinessDrain
      );
      state.character.illness = ill.name;

      // Recuperação natural possível para doenças leves (e cuidados parentais em menores)
      const minorParentRecovery = age < 18 && ill.monthsActive >= 2 && rng() < 0.65;
      const lightNaturalRecovery =
        ill.severity === 'leve' &&
        ill.monthsActive >= 2 &&
        state.character.attributes.saude >= 50 &&
        rng() < 0.35;
      const mediumNaturalRecovery =
        ill.severity === 'mediana' &&
        ill.monthsActive >= 5 &&
        state.character.attributes.saude >= 55 &&
        rng() < 0.22;

      if (minorParentRecovery || lightNaturalRecovery || mediumNaturalRecovery) {
        health.activeIllness = null;
        state.character.illness = undefined;
        addTimeline(
          state,
          'saude',
          `Recuperado de ${ill.name}`,
          minorParentRecovery
            ? `Com os cuidados da família e repouso, você se recuperou completamente de ${ill.name}.`
            : `Seu organismo superou ${ill.name} após recuperação e repouso.`
        );
        logs.push(`Você se recuperou de ${ill.name}.`);
      } else if (
        age >= 18 &&
        ill.severity === 'grave' &&
        ill.lethalRisk > 0 &&
        (state.character.attributes.saude <= 10 ||
          (ill.monthsActive >= 3 && state.character.attributes.saude <= 22 && rng() < ill.lethalRisk))
      ) {
        state.character.alive = false;
        state.character.deathReason = `Complicações fatais decorrentes de ${ill.name} sem tratamento adequado.`;
      } else {
        logs.push(
          `Doença ativa (${ill.severity}): ${ill.name} (-${ill.monthlyHealthDrain} Saúde). Procure "Ir ao Médico" em Atividades.`
        );
      }
    } else {
      // Probabilidade mensal de contrair uma doença (modulada por saúde, idade, prisão e Estilo de Vida)
      const saudeVal = state.character.attributes.saude;
      const baseChance =
        saudeVal < 35 ? 0.06 : saudeVal < 60 ? 0.032 : saudeVal < 80 ? 0.018 : 0.01;
      const prisonMod = state.police.imprisoned ? 1.55 : 1;
      const ageMod = age >= 65 ? 1.35 : age >= 45 ? 1.12 : age < 18 ? 0.65 : 1;
      const lifestyleRiskMod =
        age >= 18
          ? curFood.illnessRiskMultiplier *
            curGym.illnessRiskMultiplier *
            curHealthPlan.illnessRiskMultiplier
          : 0.85;
      const finalIllnessChance = Math.min(0.2, baseChance * prisonMod * ageMod * lifestyleRiskMod);

      if (rng() < finalIllnessChance) {
        const eligible = ILLNESS_CATALOG.filter((i) => {
          if ((i.minAge ?? 0) > age) return false;
          if (age < 18 && i.severity === 'grave') return false;
          return true;
        });
        // Distribuição de gravidade: saúde baixa / idade avançada elevam chance de mediana/grave
        const sevRoll = rng();
        const allowGrave = age >= 18 && (saudeVal < 60 || age >= 55 || state.police.imprisoned);
        const graveThreshold = allowGrave ? (saudeVal < 40 || age >= 65 ? 0.18 : 0.08) : 0;
        const medianaThreshold = graveThreshold + (saudeVal < 55 ? 0.32 : 0.22);
        const targetSeverity =
          sevRoll < graveThreshold
            ? 'grave'
            : sevRoll < medianaThreshold
            ? 'mediana'
            : 'leve';
        const pool = eligible.filter((i) => i.severity === targetSeverity);
        const picked =
          (pool.length > 0 ? pool : eligible)[
            Math.floor(rng() * (pool.length > 0 ? pool.length : eligible.length))
          ];
        if (picked) {
          const active = contractIllnessById(state, picked.id);
          if (active) {
            const sevLabel =
              active.severity === 'grave'
                ? 'Grave'
                : active.severity === 'mediana'
                ? 'Mediana'
                : 'Leve';
            const specName = getMedicalSpecialist(active.specialty).name;
            addTimeline(
              state,
              'saude',
              `Doença (${sevLabel}): ${active.name}`,
              `Você contraiu ${active.name} (${sevLabel}). ${active.description} Especialista indicado: ${specName}.`
            );
            logs.push(`Você ficou doente: ${active.name} (${sevLabel}). Vá ao médico!`);
          }
        }
      }
    }
  }

  const roundedInc = Math.round(stepIncome);
  const roundedExp = Math.round(stepExpense);
  let netStepFlow = roundedInc - roundedExp;
  let monthlyTribute = 0;

  // A máfia cobra uma porcentagem de todo lucro que o jogador fizer
  if (netStepFlow > 0 && state.membership) {
    const tributeRate = getMafiaTributeRate(state);
    const cut = applyMafiaProfitCut(state, netStepFlow, { countAsMafiaProfit: true });
    netStepFlow = cut.netProfit;
    monthlyTribute = cut.tribute;
    if (monthlyTribute > 0) {
      const rankLabel = getOrgRankLabel(state.membership.rank, state.membership.orgId);
      summaryItems.push({
        id: 'mafia_tribute',
        label: `Tributo da Família (${Math.round(tributeRate * 100)}%)`,
        detail: `Parcela da Família (${rankLabel})`,
        amount: -monthlyTribute,
        category: 'mafia',
      });
    }
  }

  const cashBeforeFlow = state.finances.cash;
  const bankBeforeCover = state.finances.bankBalance;
  state.finances.cash += netStepFlow;

  let bankCoverAmount = 0;
  if (state.finances.cash < 0 && state.finances.bankBalance > 0) {
    bankCoverAmount = Math.min(state.finances.bankBalance, Math.abs(state.finances.cash));
    state.finances.bankBalance -= bankCoverAmount;
    state.finances.cash += bankCoverAmount;
  }

  const totalMonthlyExpensesActual =
    stepExpense + debtBankDebits + monthlyTribute + universityTuitionPaidThisMonth;
  state.finances.lastYearIncome = Math.round(stepIncome * STEP_DIV);
  state.finances.lastYearExpenses = Math.round(totalMonthlyExpensesActual * STEP_DIV);

  const summaryIncomeTotal = summaryItems
    .filter((i) => i.amount > 0)
    .reduce((sum, i) => sum + i.amount, 0);
  const summaryExpenseTotal = summaryItems
    .filter((i) => i.amount < 0)
    .reduce((sum, i) => sum + Math.abs(i.amount), 0);
  const summary: MonthlyFinancialSummary = {
    dateLabel: formatRoundLabel(state.roundNumber ?? Math.max(1, (state.fortnightsElapsed || 0) + 1)),
    age: state.character.age,
    items: summaryItems,
    totalIncome: summaryIncomeTotal,
    totalExpenses: summaryExpenseTotal,
    netCashChange: state.finances.cash - cashBeforeFlow,
    netBankChange: bankInterestGain - debtBankDebits - (bankBeforeCover - state.finances.bankBalance),
    netInvestmentChange: investmentDeltaTotal,
    totalNetResult: summaryIncomeTotal - summaryExpenseTotal,
    attributeChanges,
  };
  state.finances.lastMonthlySummary = summary;
  const prevHistory = Array.isArray(state.finances.monthlyHistory) ? state.finances.monthlyHistory : [];
  state.finances.monthlyHistory = [...prevHistory.slice(-11), summary];

  // 4. Police scrutiny + Fugitive 200% manhunt + Professional Cover (Fachada) mitigation
  if (!state.police.imprisoned) {
    if (state.police.fugitive) {
      state.police.suspicion = 200;
      state.police.underInvestigation = true;
      // Constant manhunt risk of lethal shootout or recapture while fugitive
      if (state.character.alive && rng() < 0.035) {
        state.character.alive = false;
        state.character.deathReason = 'Morto em tiroteio com a polícia durante perseguição como foragido.';
      } else if (rng() < 0.14) {
        const extraMonths = 12;
        const totalMonths = Math.max(12, Math.ceil(state.police.fugitiveDaysOwed / 30) + extraMonths);
        const totalDays = totalMonths * 30;
        const wasImprisoned = state.police.imprisoned;
        state.police.imprisoned = true;
        applyImprisonmentHappinessShock(state, wasImprisoned);
        state.police.fugitive = false;
        state.police.fugitiveDaysOwed = 0;
        state.police.prisonDaysLeft = totalDays;
        state.police.prisonSentenceTotalDays = totalDays;
        state.police.prisonCrimeSeverity = 3;
        state.police.prisonGoodBehavior = 10;
        state.police.prisonParoleBonus = 0;
      state.police.paroleRequiredPct = PAROLE_BASE_REQUIRED_PCT;
        state.police.prisonActivitiesDoneThisMonth = [];
        state.police.suspicion = 100;
        state.careerStats.arrests += 1;
        state.police.criminalRecord.push(`Recaptura após fuga (${totalMonths} rodadas)`);
        addTimeline(
          state,
          'policia',
          'Recapturado pela Polícia',
          `A caçada policial de 200% terminou: você foi localizado e reconduzido ao presídio (${formatPrisonRemaining(totalDays)}).`
        );
        logs.push(`Você foi recapturado pela polícia e voltou ao presídio (${formatPrisonRemaining(totalDays)})!`);
      }
    } else {
      // Decrement political business shield duration
      if ((state.police.politicalBusinessShieldMonths ?? 0) > 0) {
        state.police.politicalBusinessShieldMonths = Math.max(
          0,
          (state.police.politicalBusinessShieldMonths ?? 0) - 1
        );
      }

      // Passive suspicion reduction from Delegado Seccional influence
      const politicalRelief = getPoliticalMonthlySuspicionRelief(state);
      if (politicalRelief > 0 && state.police.suspicion > 0) {
        state.police.suspicion = clamp(state.police.suspicion - politicalRelief);
      }

      // Sistema de prestígio e ostentação removido: nenhum acréscimo automático de suspeita por luxo

      const hasCover = Boolean(state.character.job && state.character.jobAsCover);
      const coverPower = hasCover ? state.character.job!.coverPower : 0;

      // Active university-degree job used as cover reduces police suspicion every month
      if (hasCover && state.police.suspicion > 0) {
        state.police.suspicion = clamp(state.police.suspicion - coverPower);
      }

      const rankIdx = state.membership ? MAFIA_RANKS.indexOf(state.membership.rank) : -1;
      const rankHeat =
        rankIdx === 5 ? 14 : rankIdx === 4 ? 10 : rankIdx === 3 ? 8 : rankIdx === 2 ? 4 : rankIdx >= 0 ? 1 : 0;

      if (rankHeat > 0 && state.fortnightsElapsed % 6 === 0) {
        const effectiveHeat = hasCover ? Math.max(1, Math.ceil(rankHeat / 4)) : Math.ceil(rankHeat / 2);
        state.police.suspicion = clamp(state.police.suspicion + effectiveHeat);
      } else if (
        state.police.suspicion > 0 &&
        state.businesses.every((b) => !b.illicitFront) &&
        state.fortnightsElapsed % 6 === 0
      ) {
        state.police.suspicion = clamp(state.police.suspicion - 2);
      }

      state.police.underInvestigation = state.police.suspicion >= 40;
    }

    const hasCover = !state.police.fugitive && Boolean(state.character.job && state.character.jobAsCover);
    const rankIdx = state.membership ? MAFIA_RANKS.indexOf(state.membership.rank) : -1;

    if (!state.police.imprisoned && state.police.activeCase && !state.police.activeCase.bailGrantedByJudge) {
      state.police.activeCase.fortnightsPending += 1;
      if (state.police.activeCase.fortnightsPending >= 12 && rng() < 0.25) {
        const c = state.police.activeCase;
        const months = (c.severity * 3 + 2) * 12;
        const newDays = months * 30;
        const priorFugitiveDays = state.police.fugitive ? Math.max(0, state.police.fugitiveDaysOwed || 0) : 0;
        const totalDays = (state.police.prisonDaysLeft || 0) + priorFugitiveDays + newDays;
        const totalMonths = Math.max(1, Math.round(totalDays / 30));
        state.police.criminalRecord.push(`${c.charge} (${totalMonths} rodadas - mandado cumprido)`);
        state.police.activeCase = null;
        const wasImprisoned = state.police.imprisoned;
        state.police.imprisoned = true;
        applyImprisonmentHappinessShock(state, wasImprisoned);
        state.police.fugitive = false;
        state.police.fugitiveDaysOwed = 0;
        state.police.suspicion = Math.min(100, state.police.suspicion);
        state.police.prisonDaysLeft = totalDays;
        state.police.prisonSentenceTotalDays = Math.max(totalDays, (state.police.prisonSentenceTotalDays || 0) + priorFugitiveDays + newDays);
        state.police.prisonCrimeSeverity = c.severity;
        state.police.prisonGoodBehavior = 20;
        state.police.prisonParoleBonus = 0;
      state.police.paroleRequiredPct = PAROLE_BASE_REQUIRED_PCT;
        state.police.prisonActivitiesDoneThisMonth = [];
        state.character.job = null;
        state.character.jobAsCover = false;
        state.careerStats.arrests += 1;
        addTimeline(
          state,
          'policia',
          'Prisão Preventiva Executada',
          priorFugitiveDays > 0
            ? `Você ignorou o processo de "${c.charge}" enquanto foragido e foi preso por ${formatPrisonRemaining(totalDays)} (somando a pena anterior pendente).`
            : `Você ignorou o processo de "${c.charge}" e foi preso por ${months} rodadas.`
        );
        if (c.isOrganizedCrime) {
          confiscateOrganizedCrimeAssets(state, c.charge);
        }
        logs.push(`Mandado cumprido: você foi preso por ${months} rodadas!`);
      }
    }
    // Nova operação federal acumula acusação no processo ativo, sem substituí-lo.
    if (!state.police.imprisoned && !state.police.fugitive && age >= 18 && state.fortnightsElapsed % 3 === 0) {
      const controlledCount = state.territories.filter((t) => t.playerControl >= 50).length;
      const topExposure =
        rankIdx >= 3 || controlledCount >= 2 || state.businesses.filter((b) => b.illicitFront).length >= 2;
      let indictmentChance =
        state.police.suspicion >= 80
          ? 0.45
          : state.police.suspicion >= 60
          ? topExposure
            ? 0.35
            : 0.22
          : topExposure && state.police.suspicion >= 45
          ? 0.18
          : 0;

      // Active professional cover significantly masks the player from police raids
      if (hasCover) {
        indictmentChance *= 0.35;
      }

      if (indictmentChance > 0 && rng() < indictmentChance) {
        // When using a respected degree career as cover, police struggle to tie player to mafia
        const coverDecouplesMafia = hasCover && state.police.suspicion < 82;
        const isOrgCrime = !coverDecouplesMafia && Boolean(state.membership || rankIdx >= 0 || controlledCount >= 2);
        const chargesList =
          isOrgCrime && rankIdx >= 3
            ? [
                'Liderança de família mafiosa (Lei Antimáfia)',
                'Conspiração federal, extorsão e lavagem de capitais',
                'Comando interestadual da máfia',
              ]
            : isOrgCrime
            ? [
                'Associação em família mafiosa e extorsão',
                'Lavagem de capitais pela máfia',
                'Contrabando ligado à máfia',
              ]
            : [
                'Evasão fiscal e fraude comercial',
                'Irregularidade contábil e movimentação atípica',
              ];
        const charge = chargesList[Math.floor(rng() * chargesList.length)];
        const severity: 1 | 2 | 3 = isOrgCrime && (rankIdx >= 3 || state.police.suspicion >= 85) ? 3 : 2;
        const baseEvidence = Math.round(state.police.suspicion * 0.88 + (rankIdx >= 3 ? 10 : 0));
        const hadActiveCase = Boolean(state.police.activeCase);
        addOrAccumulateCase(state, {
          id: uid('case', rng),
          charge,
          severity,
          isOrganizedCrime: isOrgCrime,
          evidenceStrength: Math.max(25, Math.min(94, hasCover ? baseEvidence - 20 : baseEvidence)),
          bailAmount: severity === 3 ? 85000 : 28000,
          interrogated: false,
          fortnightsPending: 0,
        }, { committedNewCrime: false });
        state.police.interrogationsCount += 1;
        addTimeline(
          state,
          'policia',
          'Operação Federal e Processo',
          hadActiveCase
            ? `A polícia reuniu novas provas contra você por "${charge}". A acusação foi acrescentada ao processo ativo e será julgada junto com as demais.`
            : `A polícia reuniu provas contra você por "${charge}". Você responderá ao processo perante a Justiça.`
        );
        logs.push(
          hadActiveCase
            ? `Alerta máximo: nova acusação acrescentada ao processo por "${charge}"!`
            : `Alerta máximo: processo criminal aberto por "${charge}"!`
        );
      }
    }
  }

  // Rival assassination attempt risk for high-notoriety Mafia figures with active turf wars
  if (
    state.character.alive &&
    !state.police.imprisoned &&
    state.membership &&
    (state.membership.notoriety ?? 0) >= 65 &&
    state.fortnightsElapsed % 4 === 0
  ) {
    const hotTurfs = state.territories.filter((t) => t.disputeLevel >= 45 && t.playerControl >= 30).length;
    if (hotTurfs >= 2 && rng() < 0.025) {
      state.character.alive = false;
      state.character.deathReason = 'Eliminado em emboscada armada encomendada por uma família rival.';
    }
  }

  if (!state.character.alive) {
    addTimeline(
      state,
      'vida',
      'Fim da Jornada',
      `Você faleceu. Causa: ${state.character.deathReason}`
    );
    state.currentSituationSummary = `Sua vida terminou (${state.character.deathReason}).`;
    checkAndUnlockAchievements(state);
    return { nextState: state, logs, summary };
  }

  // 4.5 Living Rival Territory Dynamics (ambient rival clashes + active player turf conflicts)
  if (state.character.alive && age >= 18) {
    const rivalSim = simulateRivalTerritoryDynamics(state, rng);
    if (rivalSim.expiredConflictMessage) {
      addTimeline(state, 'territorio', 'Conflito Territorial Expirado', rivalSim.expiredConflictMessage);
      logs.push(rivalSim.expiredConflictMessage);
    }
    if (rivalSim.newConflict) {
      addTimeline(
        state,
        'territorio',
        rivalSim.newConflict.title,
        `${rivalSim.newConflict.description} Responda no Mapa.`
      );
      logs.push(`Alerta territorial: ${rivalSim.newConflict.title}.`);
    }
  }

  // 5. Multi-Month Story Arcs & Variable Narrative Decision Event Cadence
  if (!state.pendingEvent && !state.pendingMafiaChoice && age >= 1) {
    const arcEvent =
      state.activeStoryArc || (state.monthsUntilNextEvent ?? 0) <= 0
        ? tickStoryArcs(state, rng)
        : null;

    if (arcEvent) {
      state.pendingEvent = arcEvent;
      state.monthsUntilNextEvent = rollNextEventCooldownMonths(rng);
    } else {
      const remainingCooldown = state.monthsUntilNextEvent ?? 0;
      if (remainingCooldown > 0) {
        state.monthsUntilNextEvent = remainingCooldown - 1;
      } else {
        const yearlyEvent = pickNextYearlyEvent(state, rng);
        if (yearlyEvent) {
          state.pendingEvent = yearlyEvent;
          state.monthsUntilNextEvent = rollNextEventCooldownMonths(rng);
          const tplKey = getEventTemplateKey(yearlyEvent.id);
          if (!state.usedEventIds.includes(yearlyEvent.id)) {
            state.usedEventIds.push(yearlyEvent.id);
          }
          if (tplKey !== yearlyEvent.id && !state.usedEventIds.includes(tplKey)) {
            state.usedEventIds.push(tplKey);
          }
        }
      }
    }
  }

  // 6. Sistemas mensais complementares (rodada, vícios e gangue; sistemas desativados não produzem efeitos)
  const sandboxTick = processSandboxMonth(state, rng);
  if (sandboxTick.logs.length > 0) {
    logs.push(...sandboxTick.logs);
  }

  if (!state.character.alive) {
    addTimeline(
      state,
      'vida',
      'Fim da Jornada',
      `Você faleceu. Causa: ${state.character.deathReason}`
    );
    state.currentSituationSummary = `Sua vida terminou (${state.character.deathReason}).`;
    checkAndUnlockAchievements(state);
    clampAllGameStateBounds(state);
    return { nextState: state, logs, summary };
  }

  // Prazos de preparo do detido e de pagamento da fiança vencem nesta rodada.
  processLegalCaseDeadlines(state, rng, logs);

  const dateLabel = formatGameDate(state.character);
  state.currentSituationSummary = logs.length > 0 ? logs.join(' ') : `${dateLabel}.`;

  checkAndUnlockAchievements(state);
  clampAllGameStateBounds(state);
  return { nextState: state, logs, summary };
}

/** Advances a full year (12 x 1 mês). Useful for multi-year simulations and unit tests. */
export function ageUpOneYear(
  prevState: GameState,
  rng: () => number = Math.random
): { nextState: GameState; yearLogs: string[] } {
  let current = cloneState(prevState);
  const allLogs: string[] = [];
  for (let i = 0; i < 12; i++) {
    if (!current.character.alive) break;
    if (current.pendingEvent) {
      current = resolveEventChoice(current, 0, rng).nextState;
    }
    const step = advanceOneMonth(current, rng);
    current = step.nextState;
    allLogs.push(...step.logs);
  }
  return { nextState: current, yearLogs: allLogs };
}

export function performActivity(
  prevState: GameState,
  activity:
    | { type: 'study_intel'; bookId?: string }
    | {
        type: 'play_chess';
        difficulty: 'easy' | 'medium' | 'hard';
        outcome:
          | 'checkmate_win'
          | 'checkmate_loss'
          | 'stalemate'
          | 'draw_material'
          | 'draw_moves'
          | 'resign';
        playerMoves: number;
        intelGain: number;
      }
    | {
        type: 'train_vitality';
        minigameGain?: number;
        repsCompleted?: number;
        perfectReps?: number;
        ratingLabel?: string;
      }
    | { type: 'prison_lecture' }
    | { type: 'medical_checkup'; specialtyId?: MedicalSpecialtyId; doctorId?: string }
    | { type: 'psychologist_visit'; psychologistId?: string }
    | {
        type: 'boxing_match';
        won: boolean;
        byKo?: boolean;
        opponentName: string;
        healthDelta: number;
        happinessDelta: number;
        strengthGain: number;
        reputationGain: number;
        cashReward: number;
        summaryText: string;
        allowEventChallenge?: boolean;
      }
    | { type: 'ask_parents_doctor' }
    | { type: 'ask_parents_psychologist' }
    | { type: 'relax_happiness' }
    | { type: 'baby_play_blocks' }
    | { type: 'baby_storytime' }
    | { type: 'baby_nap_care' }
    | { type: 'school_daycare_play' }
    | { type: 'school_class_focus' }
    | { type: 'school_group_project' }
    | { type: 'school_extra_tutoring' }
    | { type: 'school_recess_friends' }
    | { type: 'school_pe_sports' }
    | { type: 'youth_street_play' }
    | { type: 'youth_school_study' }
    | { type: 'youth_errands' }
    | { type: 'youth_boxing' }
    | { type: 'youth_apprentice' }
    | { type: 'enroll_course'; courseId: string }
    | { type: 'study_course' }
    | { type: 'drop_course' }
    | { type: 'apply_job'; jobId: string }
    | { type: 'toggle_job_cover' }
    | { type: 'quit_job' }
    | {
        type: 'petty_crime';
        crimeType: 'furto' | 'fraude' | 'roubo_carro' | 'contrabando' | 'assalto';
        targetOrgId?: string;
        minigameMultiplier?: number;
        suspicionMultiplier?: number;
        caughtByPolice?: boolean;
        /** Flagrante detém aguardando julgamento; processo reúne provas sem prisão imediata. */
        policeOutcome?: 'flagrante' | 'processo';
        minigameSucceeded?: boolean;
        baseRewardOverride?: number;
        crimeLabelOverride?: string;
        /** Proteção recorrente firmada na extorsão (somente crimeType 'furto'). */
        extortionProtection?: ExtortionProtection;
      }
    | {
        type: 'gamble';
        stake: number;
        chosenNumber?: number;
        rolledNumber?: number;
        casinoGame?: 'dados' | 'roleta' | 'caca_niquel';
        rouletteBet?: RouletteBet;
        rouletteDrawnNumber?: number;
        slotSymbols?: [SlotSymbolId, SlotSymbolId, SlotSymbolId];
      }
    | { type: 'dev_hobby' }
    | { type: 'dev_music' }
    | {
        type: 'manage_extortion';
        protectionId: string;
        operation: 'increase' | 'decrease' | 'end' | 'threaten' | 'assault';
      }
    | { type: 'dev_meditate' }
    | { type: 'school_talk_teacher' }
    | { type: 'school_interact_student'; studentId: string; interaction: 'talk' | 'study' | 'hangout' }
    | { type: 'school_befriend_student'; studentId: string }
    | { type: 'flee_crime'; crimeType: 'furto' | 'fraude' | 'roubo_carro' | 'contrabando' | 'assalto' },
  rng: () => number = Math.random
): { nextState: GameState; message: string; success: boolean } {
  const state = cloneState(prevState);
  if (!state.character.alive) return { nextState: state, message: 'Personagem falecido.', success: false };

  const attr = state.character.attributes;
  if (!state.monthlyActivityCounts) state.monthlyActivityCounts = {};
  const recordActivityUse = (key: string): number => {
    const next = (state.monthlyActivityCounts![key] || 0) + 1;
    state.monthlyActivityCounts![key] = next;
    return next;
  };
  const alreadyDoneThisMonth = (key: string): boolean => getActivityMonthlyCount(state, key) >= 1;
  const addSchoolGrade = (delta: number) => {
    if (state.character.age >= 4 && state.character.age <= 17 && delta > 0) {
      state.character.schoolGrade = clamp((state.character.schoolGrade ?? 72) + delta, 0, 100);
    }
  };

  switch (activity.type) {
    case 'play_chess': {
      if (alreadyDoneThisMonth('play_chess')) {
        return {
          nextState: state,
          message: 'Você já disputou uma partida no Clube de Xadrez nesta rodada.',
          success: false,
        };
      }
      const usesBefore = getActivityMonthlyCount(state, 'play_chess');
      recordActivityUse('play_chess');
      state.monthlyDevActionsUsed = (state.monthlyDevActionsUsed || 0) + 1;
      markMonthlyActivity(state, 'studiedOrRead');
      const diffName =
        activity.difficulty === 'hard'
          ? 'Mestre de New Nort'
          : activity.difficulty === 'medium'
          ? 'Enxadrista do Clube'
          : 'Amador do Bar';
      const clampedBase = clamp(Math.round(activity.intelGain), 0, 12);
      const gain = clampedBase > 0 ? scaleGainByWear(clampedBase, usesBefore) : 0;
      if (gain > 0) {
        attr.inteligencia = clamp(attr.inteligencia + gain);
        addSchoolGrade(scaleGainByWear(2, usesBefore));
      }
      const outcomeSummary =
        activity.outcome === 'checkmate_win'
          ? `Venceu por xeque-mate contra ${diffName} em ${activity.playerMoves} lances.`
          : activity.outcome === 'checkmate_loss'
          ? `Foi derrotado por ${diffName} após ${activity.playerMoves} lances, mas aprendeu novas linhas.`
          : activity.outcome === 'resign'
          ? `Encerrou a partida contra ${diffName} após ${activity.playerMoves} lances.`
          : `Empatou contra ${diffName} após ${activity.playerMoves} lances.`;
      addTimeline(state, 'vida', `Xadrez: ${diffName}`, outcomeSummary);
      clampAllGameStateBounds(state);
      return {
        nextState: state,
        message: `${outcomeSummary}${gain > 0 ? ` (+${gain} Inteligência)` : ''}`,
        success: true,
      };
    }

    case 'study_intel': {
      if (!isReadingUnlockedForAge(state.character.age)) {
        return {
          nextState: state,
          message: 'A leitura de livros fica disponível somente a partir dos 4 anos de idade.',
          success: false,
        };
      }
      if (alreadyDoneThisMonth('study_intel')) {
        return { nextState: state, message: 'Você já realizou esta atividade nesta rodada.', success: false };
      }
      const usesBefore = getActivityMonthlyCount(state, 'study_intel');
      recordActivityUse('study_intel');
      state.monthlyDevActionsUsed = (state.monthlyDevActionsUsed || 0) + 1;
      markMonthlyActivity(state, 'studiedOrRead');
      const ageBooks = getBooksForAge(state.character.age);
      const requestedBook = activity.bookId ? getBookById(activity.bookId) : undefined;
      const book =
        requestedBook && ageBooks.some((b) => b.id === requestedBook.id)
          ? requestedBook
          : state.character.age < 12
          ? ageBooks[Math.floor(rng() * ageBooks.length)]
          : requestedBook;
      const wearSuffix = getWearFeedbackSuffix(usesBefore);
      if (book) {
        const baseGain = calculateBookIntelGain(book);
        const gain = scaleGainByWear(baseGain, usesBefore);
        const gradeGain = scaleGainByWear(3, usesBefore);
        attr.inteligencia = clamp(attr.inteligencia + gain);
        addSchoolGrade(gradeGain);
        const conductNote = state.police.imprisoned
          ? (() => {
              state.police.prisonGoodBehavior = clamp((state.police.prisonGoodBehavior ?? 20) + 5);
              state.police.prisonParoleBonus = Math.min(35, (state.police.prisonParoleBonus || 0) + 2);
              return ` Ler preso melhorou sua conduta para ${prisonConductLabel(state.police.prisonGoodBehavior ?? 20)}.`;
            })()
          : '';
        addTimeline(
          state,
          'vida',
          `Leitura: ${book.title}`,
          `Você concluiu a leitura de "${book.title}" (${book.author}, ${book.pages} páginas).${conductNote}`
        );
        clampAllGameStateBounds(state);
        return {
          nextState: state,
          message: `Você concluiu a leitura de "${book.title}"${wearSuffix}.${conductNote}`,
          success: true,
        };
      }
      const roll = rng();
      const rawGain = roll < 0.25 ? 1 : roll < 0.72 ? 2 : 3;
      const gain = scaleGainByWear(rawGain, usesBefore);
      attr.inteligencia = clamp(attr.inteligencia + gain);
      addSchoolGrade(scaleGainByWear(2, usesBefore));
      if (gain === 0) {
        return {
          nextState: state,
          message: `Você leu mais páginas, mas o cansaço mental impediu ganhos extras nesta rodada.`,
          success: true,
        };
      }
      addTimeline(state, 'vida', 'Estudo Intensivo', 'Você dedicou tempo à leitura e estratégia.');
      clampAllGameStateBounds(state);
      return {
        nextState: state,
        message: `Sessão de leitura concluída com aproveitamento${wearSuffix}.`,
        success: true,
      };
    }
    case 'train_vitality': {
      if (state.character.age < 12) {
        return { nextState: state, message: 'A academia é liberada somente a partir dos 12 anos de idade.', success: false };
      }
      if (alreadyDoneThisMonth('train_vitality')) {
        return { nextState: state, message: 'Você já treinou na academia nesta rodada.', success: false };
      }
      const curStrength = state.character.strengthScore || 0;
      const usesBefore = getActivityMonthlyCount(state, 'train_vitality');
      recordActivityUse('train_vitality');
      state.monthlyDevActionsUsed = (state.monthlyDevActionsUsed || 0) + 1;
      markMonthlyActivity(state, 'trainedHealth');
      const gymPlan = getGymPlan(ensureLifestylePlans(state).gymPlanId);
      const planStrengthBonus = state.character.age >= 18 ? gymPlan.strengthBonusPerSession : 0;
      const wearSuffix = getWearFeedbackSuffix(usesBefore);

      if (typeof activity.minigameGain === 'number') {
        const baseGain = Math.max(0, Math.min(4, Math.round(activity.minigameGain)));
        const gain = scaleGainByWear(baseGain, usesBefore);
        attr.saude = clamp(attr.saude + gain);
        const rawStrength =
          calculateGymStrengthGain(Math.max(1, baseGain), activity.perfectReps || 0) + planStrengthBonus;
        const strengthGain = scaleGainByWear(rawStrength, usesBefore);
        state.character.strengthScore = clamp(curStrength + strengthGain, 0, MAX_STRENGTH_SCORE);
        const strengthInfo = getGymStrengthInfo(state.character.strengthScore);
        const repsText = activity.repsCompleted ? `${activity.repsCompleted} repetições de supino` : 'sessão de supino';
        const label = activity.ratingLabel || 'Treino na Academia';
        addTimeline(
          state,
          'saude',
          label,
          `Você completou ${repsText} (${gymPlan.name}) — Força: ${strengthInfo.score}/${MAX_STRENGTH_SCORE} pontos · Nível ${strengthInfo.level}.`
        );
        clampAllGameStateBounds(state);
        return {
          nextState: state,
          message: `${label} concluído! Força: ${strengthInfo.score}/${MAX_STRENGTH_SCORE} pontos${wearSuffix}.`,
          success: true,
        };
      }
      const roll = rng();
      const rawGain = roll < 0.25 ? 1 : roll < 0.72 ? 2 : 3;
      const gain = scaleGainByWear(rawGain, usesBefore);
      attr.saude = clamp(attr.saude + gain);
      const strengthGain = scaleGainByWear(calculateGymStrengthGain(Math.max(1, rawGain), 0) + planStrengthBonus, usesBefore);
      state.character.strengthScore = clamp(curStrength + strengthGain, 0, MAX_STRENGTH_SCORE);
      const strengthInfo = getGymStrengthInfo(state.character.strengthScore);
      clampAllGameStateBounds(state);
      if (gain === 0) {
        return {
          nextState: state,
          message: `Corpo fatigado pelos treinos repetidos nesta rodada (Força: ${strengthInfo.score}/${MAX_STRENGTH_SCORE} pontos).`,
          success: true,
        };
      }
      addTimeline(
        state,
        'saude',
        'Treino Físico',
        `Você treinou condicionamento físico (Força: ${strengthInfo.score}/${MAX_STRENGTH_SCORE} pontos · Nível ${strengthInfo.level}).`
      );
      return {
        nextState: state,
        message: `Treino físico concluído (Força: ${strengthInfo.score}/${MAX_STRENGTH_SCORE})${wearSuffix}.`,
        success: true,
      };
    }
    case 'prison_lecture': {
      if (!state.police.imprisoned) {
        return { nextState: state, message: 'A palestra de assistência é somente para quem está preso.', success: false };
      }
      if (state.police.prisonDaysLeft <= 30 && !state.police.isLifeSentence) {
        return { nextState: state, message: 'Falta apenas 1 rodada para sua soltura; as atividades do presídio estão inativas.', success: false };
      }
      if (alreadyDoneThisMonth('prison_lecture')) {
        return { nextState: state, message: 'Você já foi à palestra de assistência nesta rodada.', success: false };
      }
      recordActivityUse('prison_lecture');
      state.monthlyDevActionsUsed = (state.monthlyDevActionsUsed || 0) + 1;
      markMonthlyActivity(state, 'hadLeisureOrSocial');
      state.police.prisonGoodBehavior = clamp((state.police.prisonGoodBehavior ?? 20) + 6);
      state.police.prisonParoleBonus = Math.min(35, (state.police.prisonParoleBonus || 0) + 3);
      attr.felicidade = clamp(attr.felicidade + 2);
      attr.inteligencia = clamp(attr.inteligencia + 1);
      const lectureText =
        'Você participou da palestra de assistência do presídio, ouviu conselhos sobre a vida depois da pena e saiu com a cabeça mais no lugar.';
      addTimeline(state, 'vida', 'Palestra de Assistência', lectureText);
      clampAllGameStateBounds(state);
      return {
        nextState: state,
        message: `${lectureText} Conduta ${prisonConductLabel(state.police.prisonGoodBehavior ?? 20)}.`,
        success: true,
      };
    }
    case 'medical_checkup': {
      if (state.character.age < 18) {
        return {
          nextState: state,
          message:
            'Menores de idade não podem ir ao médico por conta própria. Quando ficar doente, use a opção "Pedir para ir ao médico" em Bem-estar.',
          success: false,
        };
      }
      const docProfile = activity.doctorId
        ? getDoctorProfileById(activity.doctorId)
        : DOCTOR_PROFILES.find((d) => d.specialtyId === (activity.specialtyId || 'clinico_geral')) ||
          DOCTOR_PROFILES[0];
      const specialtyId: MedicalSpecialtyId = docProfile.specialtyId;
      if (!activity.doctorId && activity.specialtyId && !isMedicalSpecialtyUnlocked(state, activity.specialtyId)) {
        return {
          nextState: state,
          message: 'Essa especialidade médica exige um Plano de Saúde ativo em Finanças > Estilo de Vida.',
          success: false,
        };
      }
      const health = ensureHealthState(state);
      const activeIllness = health.activeIllness;

      const cost = getDoctorConsultationCost(state, specialtyId, docProfile.id);
      if (cost > 0 && !spendFunds(state, cost)) {
        return {
          nextState: state,
          message: `Saldo insuficiente para consulta com ${docProfile.name} (${formatCurrency(cost)}).`,
          success: false,
        };
      }

      const usesBefore = getActivityMonthlyCount(state, 'medical_checkup');
      recordActivityUse('medical_checkup');
      state.monthlyCheckupUsed = true;
      health.lastDoctorVisitStep = state.fortnightsElapsed;
      markMonthlyActivity(state, 'trainedHealth');

      const healthPlan = getHealthPlan(ensureLifestylePlans(state).healthPlanId);
      const costDesc = cost === 0 ? `coberta pelo ${healthPlan.name}` : `por ${formatCurrency(cost)}`;
      const efficacyRatio = docProfile.efficacy / 100;

      if (activeIllness) {
        const isExactSpecialist = specialtyId === activeIllness.specialty;
        const isGeneral = specialtyId === 'clinico_geral';
        const severityFactor =
          activeIllness.severity === 'leve' ? 1.05 : activeIllness.severity === 'mediana' ? 0.92 : 0.85;
        const matchFactor = isExactSpecialist ? 1.05 : isGeneral ? (activeIllness.severity === 'leve' ? 0.95 : 0.55) : 0.48;
        const finalCureChance = Math.min(
          0.95,
          Math.max(0.18, efficacyRatio * severityFactor * matchFactor + healthPlan.cureBonusChance)
        );
        if (rng() < finalCureChance) {
          const healedName = activeIllness.name;
          const healBoost = Math.max(
            6,
            Math.round(
              (activeIllness.severity === 'grave' ? 20 : activeIllness.severity === 'mediana' ? 15 : 12) *
                (0.75 + efficacyRatio * 0.35)
            )
          );
          health.activeIllness = null;
          state.character.illness = undefined;
          attr.saude = clamp(attr.saude + healBoost);
          attr.felicidade = clamp(attr.felicidade + 5);
          addTimeline(
            state,
            'saude',
            `Curado por ${docProfile.name}`,
            `Consulta com ${docProfile.name} (${docProfile.specialtyLabel} · Eficácia ${docProfile.efficacy}%, ${costDesc}) curou ${healedName} (+${healBoost} Saúde).`
          );
          clampAllGameStateBounds(state);
          return {
            nextState: state,
            message: `${docProfile.name} curou ${healedName} (${costDesc})! +${healBoost} Saúde.`,
            success: true,
          };
        }

        const idealSpec = getMedicalSpecialist(activeIllness.specialty);
        if (rng() < 0.45) {
          const relief = Math.max(3, scaleGainByWear(isExactSpecialist ? 9 : 5, usesBefore));
          attr.saude = clamp(attr.saude + relief);
          const tip = isExactSpecialist
            ? `${docProfile.name} aliviou os sintomas de ${activeIllness.name} (+${relief} Saúde), mas ainda não houve cura definitiva.`
            : `${docProfile.name} aliviou os sintomas (+${relief} Saúde) e indicou um ${idealSpec.name} para tratar ${activeIllness.name}.`;
          addTimeline(state, 'saude', `Consulta: ${docProfile.name}`, `${tip} (${costDesc}).`);
          clampAllGameStateBounds(state);
          return {
            nextState: state,
            message: `${tip} (${costDesc})`,
            success: true,
          };
        }

        const noResultTip = isExactSpecialist
          ? `A consulta com ${docProfile.name} (${costDesc}) não trouxe resultados para ${activeIllness.name} desta vez.`
          : `A consulta com ${docProfile.name} (${costDesc}) não trouxe resultados para ${activeIllness.name}; recomenda-se procurar um ${idealSpec.name}.`;
        addTimeline(state, 'saude', `Consulta sem Resultado: ${docProfile.name}`, noResultTip);
        clampAllGameStateBounds(state);
        return {
          nextState: state,
          message: noResultTip,
          success: true,
        };
      }

      const checkupEffective = rng() < Math.min(0.92, efficacyRatio);
      if (!checkupEffective) {
        addTimeline(
          state,
          'saude',
          `Consulta: ${docProfile.name}`,
          `A consulta preventiva com ${docProfile.name} (${docProfile.specialtyLabel}, ${costDesc}) não gerou resultados significativos desta vez.`
        );
        clampAllGameStateBounds(state);
        return {
          nextState: state,
          message: `A consulta com ${docProfile.name} (${costDesc}) não gerou melhora perceptível desta vez.`,
          success: true,
        };
      }

      const rawCheckupGain = Math.round(9 + efficacyRatio * 8);
      const checkupGain = scaleGainByWear(rawCheckupGain, usesBefore);
      const prevHealth = attr.saude;
      attr.saude = clamp(attr.saude + checkupGain);
      const actualHealthGain = Math.max(0, attr.saude - prevHealth);
      const wearSuffix = getWearFeedbackSuffix(usesBefore);
      addTimeline(
        state,
        'saude',
        `Consulta: ${docProfile.name}`,
        actualHealthGain > 0
          ? `Consulta preventiva com ${docProfile.name} (${docProfile.specialtyLabel} · Eficácia ${docProfile.efficacy}%, ${costDesc}) trouxe bons resultados (+${actualHealthGain} Saúde).`
          : `Consulta de acompanhamento realizada com ${docProfile.name} (${docProfile.specialtyLabel}, ${costDesc}).`
      );
      clampAllGameStateBounds(state);
      return {
        nextState: state,
        message:
          actualHealthGain > 0
            ? `Consulta concluída com ${docProfile.name} (${costDesc}), trazendo melhora na sua saúde${wearSuffix}.`
            : `Consulta concluída com ${docProfile.name} (${costDesc}).`,
        success: true,
      };
    }
    case 'psychologist_visit': {
      if (state.character.age < 18) {
        return {
          nextState: state,
          message: 'Menores de idade não escolhem psicólogo por conta própria. Peça aos seus pais em Bem-estar.',
          success: false,
        };
      }
      if (alreadyDoneThisMonth('psychologist_visit')) {
        return { nextState: state, message: 'Você já passou por sessão psicológica nesta rodada.', success: false };
      }
      const psy = getPsychologistProfileById(activity.psychologistId);
      const cost = getPsychologistConsultationCost(state, psy.id);
      if (cost > 0 && !spendFunds(state, cost)) {
        return {
          nextState: state,
          message: `Saldo insuficiente para sessão com ${psy.name} (${formatCurrency(cost)}).`,
          success: false,
        };
      }
      const usesBefore = getActivityMonthlyCount(state, 'psychologist_visit');
      recordActivityUse('psychologist_visit');
      markMonthlyActivity(state, 'hadLeisureOrSocial');
      markMonthlyActivity(state, 'trainedHealth');
      const effectiveHit = rng() < psy.efficacy / 100;
      const costDesc = cost === 0 ? 'coberta pelo plano' : `por ${formatCurrency(cost)}`;
      if (!effectiveHit) {
        addTimeline(
          state,
          'saude',
          `Psicólogo: ${psy.name}`,
          `Sessão de ${psy.approach} com ${psy.name} (${costDesc}) não gerou resultados claros desta vez.`
        );
        clampAllGameStateBounds(state);
        return {
          nextState: state,
          message: `A consulta com ${psy.name} (${costDesc}) não gerou resultados imediatos desta vez.`,
          success: true,
        };
      }
      const happyGain = scaleGainByWear(psy.happinessGain, usesBefore);
      const healthGain = scaleGainByWear(psy.healthGain, usesBefore);
      const prevHap = attr.felicidade;
      const prevHealth = attr.saude;
      attr.felicidade = clamp(attr.felicidade + happyGain);
      attr.saude = clamp(attr.saude + healthGain);
      const actualHapGain = Math.max(0, attr.felicidade - prevHap);
      const actualHealthGain = Math.max(0, attr.saude - prevHealth);
      const gainParts = [
        actualHapGain > 0 ? `+${actualHapGain} Felicidade` : null,
        actualHealthGain > 0 ? `+${actualHealthGain} Saúde` : null,
      ].filter((v): v is string => Boolean(v));
      const wearSuffix = getWearFeedbackSuffix(usesBefore);
      addTimeline(
        state,
        'saude',
        `Psicólogo: ${psy.name}`,
        gainParts.length > 0
          ? `Sessão de ${psy.approach} com ${psy.name} (${costDesc}) gerou bons resultados (${gainParts.join(', ')}).`
          : `Sessão de ${psy.approach} com ${psy.name} (${costDesc}) concluída com bom acompanhamento.`
      );
      clampAllGameStateBounds(state);
      return {
        nextState: state,
        message:
          gainParts.length > 0
            ? `Sessão com ${psy.name} (${costDesc}): ${gainParts.join(' · ')}${wearSuffix}.`
            : `Sessão com ${psy.name} (${costDesc}) concluída.`,
        success: true,
      };
    }
    case 'boxing_match': {
      if (state.character.age < 12) {
        return {
          nextState: state,
          message: 'O ringue de boxe é liberado a partir dos 12 anos.',
          success: false,
        };
      }
      if (!activity.allowEventChallenge && alreadyDoneThisMonth('boxing_match')) {
        return { nextState: state, message: 'Você já lutou no ringue nesta rodada.', success: false };
      }
      const usesBefore = getActivityMonthlyCount(state, 'boxing_match');
      recordActivityUse('boxing_match');
      markMonthlyActivity(state, 'trainedHealth');
      markMonthlyActivity(state, 'hadLeisureOrSocial');
      if (activity.reputationGain > 0) {
        markMonthlyActivity(state, 'boostedReputation');
      }
      const wearMult = getActivityWearMultiplier(usesBefore);
      const safeHealthDelta = Number.isFinite(activity.healthDelta)
        ? Math.max(-30, Math.min(30, activity.healthDelta))
        : 0;
      const safeHappinessDelta = Number.isFinite(activity.happinessDelta)
        ? Math.max(-30, Math.min(30, activity.happinessDelta))
        : 0;
      const hDelta =
        safeHealthDelta >= 0 ? scaleGainByWear(safeHealthDelta, usesBefore) : safeHealthDelta;
      const hapDelta =
        safeHappinessDelta >= 0
          ? scaleGainByWear(safeHappinessDelta, usesBefore)
          : safeHappinessDelta;
      const strGain = scaleGainByWear(activity.strengthGain, usesBefore);
      const repGain = scaleGainByWear(activity.reputationGain, usesBefore);
      const cashGain = Number.isFinite(activity.cashReward)
        ? Math.max(0, Math.min(50000, Math.round(activity.cashReward * Math.max(0.25, wearMult))))
        : 0;

      attr.saude = clamp(attr.saude + hDelta);
      attr.felicidade = clamp(attr.felicidade + hapDelta);
      gainReputation(state, repGain);
      attr.lealdade = attr.reputacao;
      state.character.strengthScore = clamp(
        (state.character.strengthScore || 0) + strGain,
        0,
        MAX_STRENGTH_SCORE
      );
      if (cashGain > 0) {
        state.finances.cash += cashGain;
      }
      const wearSuffix = getWearFeedbackSuffix(usesBefore);
      addTimeline(
        state,
        'saude',
        activity.won
          ? `Vitória no Boxe (${activity.byKo ? 'Nocaute' : 'Pontos'})`
          : 'Luta de Boxe Disputada',
        `${activity.summaryText}${cashGain > 0 ? ` Prêmio: ${formatCurrency(cashGain)}.` : ''}`,
        cashGain > 0 ? `+${formatCurrency(cashGain)}` : undefined
      );
      clampAllGameStateBounds(state);
      return {
        nextState: state,
        message: `${activity.summaryText}${cashGain > 0 ? ` (+${formatCurrency(cashGain)})` : ''}${wearSuffix}`,
        success: true,
      };
    }
    case 'relax_happiness': {
      const usesBefore = getActivityMonthlyCount(state, 'relax_happiness');
      if (usesBefore >= 1) {
        return {
          nextState: state,
          message: 'Você já dormiu nesta rodada.',
          success: false,
        };
      }
      recordActivityUse('relax_happiness');
      state.monthlyLeisureUsed = true;
      markMonthlyActivity(state, 'hadLeisureOrSocial');
      const lifestyle = calculateLifestyleStatus(state);
      const assetBonus = Math.min(6, Math.floor((lifestyle.lazerScore + lifestyle.descansoScore) / 35));
      const gain = 10 + assetBonus;
      attr.felicidade = clamp(attr.felicidade + gain);
      const relaxScene = RELAX_SCENES[Math.floor(rng() * RELAX_SCENES.length)];
      addTimeline(state, 'vida', 'Dormir', relaxScene);
      return {
        nextState: state,
        message: relaxScene,
        success: true,
      };
    }
    case 'ask_parents_doctor': {
      if (state.character.age >= 18) {
        return {
          nextState: state,
          message: 'Você já é maior de idade e pode escolher um médico em Bem-estar.',
          success: false,
        };
      }
      const health = ensureHealthState(state);
      const activeIllness = health.activeIllness;
      if (!activeIllness) {
        return {
          nextState: state,
          message: 'Você não está doente no momento para pedir aos seus pais para ir ao médico.',
          success: false,
        };
      }
      if (alreadyDoneThisMonth('ask_parents_doctor')) {
        return { nextState: state, message: 'Seus pais já levaram você ao médico nesta rodada.', success: false };
      }
      recordActivityUse('ask_parents_doctor');
      state.monthlyCheckupUsed = true;
      health.lastDoctorVisitStep = state.fortnightsElapsed;
      markMonthlyActivity(state, 'trainedHealth');

      const cureChance =
        activeIllness.severity === 'leve'
          ? 0.92
          : activeIllness.severity === 'mediana'
          ? 0.8
          : 0.7;

      if (rng() < cureChance) {
        const healedName = activeIllness.name;
        const healBoost =
          activeIllness.severity === 'grave'
            ? 20
            : activeIllness.severity === 'mediana'
            ? 15
            : 12;
        health.activeIllness = null;
        state.character.illness = undefined;
        attr.saude = clamp(attr.saude + healBoost);
        attr.felicidade = clamp(attr.felicidade + 5);
        addTimeline(
          state,
          'saude',
          'Levado ao Médico pelos Pais',
          `Você pediu ajuda em casa e seus pais levaram você ao consultório. O tratamento curou ${healedName} (+${healBoost} Saúde).`
        );
        clampAllGameStateBounds(state);
        return {
          nextState: state,
          message: `Seus pais levaram você ao médico e o tratamento curou ${healedName}!`,
          success: true,
        };
      }

      const relief = 10;
      attr.saude = clamp(attr.saude + relief);
      addTimeline(
        state,
        'saude',
        'Consulta Médica com os Pais',
        `Seus pais levaram você ao médico para tratar ${activeIllness.name}. Os sintomas aliviaram (+${relief} Saúde), mas ainda requer repouso.`
      );
      clampAllGameStateBounds(state);
      return {
        nextState: state,
        message: `Seus pais levaram você ao médico. Os sintomas de ${activeIllness.name} aliviaram (+${relief} Saúde).`,
        success: true,
      };
    }
    case 'ask_parents_psychologist': {
      if (state.character.age >= 18) {
        return {
          nextState: state,
          message: 'Você já é maior de idade e pode escolher um psicólogo em Bem-estar.',
          success: false,
        };
      }
      if (state.character.age < 4) {
        return {
          nextState: state,
          message: 'Acompanhamento psicológico fica disponível a partir dos 4 anos.',
          success: false,
        };
      }
      if (alreadyDoneThisMonth('ask_parents_psychologist')) {
        return { nextState: state, message: 'Você já passou pelo psicólogo com seus pais nesta rodada.', success: false };
      }
      const health = ensureHealthState(state);
      const wasSchoolMandated = Boolean(health.schoolPsychologistRequired);
      health.schoolPsychologistRequired = false;
      recordActivityUse('ask_parents_psychologist');
      markMonthlyActivity(state, 'hadLeisureOrSocial');
      markMonthlyActivity(state, 'trainedHealth');
      const effectiveHit = rng() < 0.74;
      if (!effectiveHit) {
        addTimeline(
          state,
          'saude',
          wasSchoolMandated ? 'Psicólogo por Exigência Escolar' : 'Consulta Psicológica com os Pais',
          wasSchoolMandated
            ? 'Por orientação da escola, seus pais levaram você ao psicólogo, mas a sessão não trouxe melhora imediata desta vez.'
            : 'Seus pais levaram você ao psicólogo escolhido por eles, mas a consulta não gerou resultados imediatos desta vez.'
        );
        clampAllGameStateBounds(state);
        return {
          nextState: state,
          message: 'Seus pais levaram você ao psicólogo, mas a consulta não trouxe resultados imediatos desta vez.',
          success: true,
        };
      }
      const happyGain = 11;
      const healthGain = 3;
      attr.felicidade = clamp(attr.felicidade + happyGain);
      attr.saude = clamp(attr.saude + healthGain);
      addTimeline(
        state,
        'saude',
        wasSchoolMandated ? 'Psicólogo por Exigência Escolar' : 'Consulta Psicológica com os Pais',
        wasSchoolMandated
          ? `Por orientação da escola, seus pais levaram você ao psicólogo e a sessão fez muito bem (+${happyGain} Felicidade, +${healthGain} Saúde).`
          : `Você pediu ajuda em casa e seus pais levaram você ao psicólogo escolhido por eles (+${happyGain} Felicidade, +${healthGain} Saúde).`
      );
      clampAllGameStateBounds(state);
      return {
        nextState: state,
        message: `Seus pais levaram você ao psicólogo! +${happyGain} Felicidade · +${healthGain} Saúde.`,
        success: true,
      };
    }
    case 'baby_play_blocks': {
      if (state.character.age > 3) {
        return { nextState: state, message: 'Disponível na primeira infância (0 a 3 anos).', success: false };
      }
      if (alreadyDoneThisMonth('baby_play_blocks')) {
        return { nextState: state, message: 'Você já realizou esta atividade nesta rodada.', success: false };
      }
      const usesBefore = getActivityMonthlyCount(state, 'baby_play_blocks');
      recordActivityUse('baby_play_blocks');
      markMonthlyActivity(state, 'studiedOrRead');
      markMonthlyActivity(state, 'hadLeisureOrSocial');
      const intelGain = scaleGainByWear(2 + (rng() < 0.4 ? 1 : 0), usesBefore);
      const hapGain = scaleGainByWear(3, usesBefore);
      attr.inteligencia = clamp(attr.inteligencia + intelGain);
      attr.felicidade = clamp(attr.felicidade + hapGain);
      addTimeline(state, 'vida', 'Brincadeira com Blocos em Casa', 'Você montou torres de blocos coloridos no tapete da sala sob o olhar dos seus pais.');
      clampAllGameStateBounds(state);
      return { nextState: state, message: `Você brincou com blocos em casa!${getWearFeedbackSuffix(usesBefore)}`, success: true };
    }
    case 'baby_storytime': {
      if (state.character.age > 3) {
        return { nextState: state, message: 'Disponível na primeira infância (0 a 3 anos).', success: false };
      }
      if (alreadyDoneThisMonth('baby_storytime')) {
        return { nextState: state, message: 'Você já realizou esta atividade nesta rodada.', success: false };
      }
      const usesBefore = getActivityMonthlyCount(state, 'baby_storytime');
      recordActivityUse('baby_storytime');
      markMonthlyActivity(state, 'studiedOrRead');
      markMonthlyActivity(state, 'hadLeisureOrSocial');
      attr.inteligencia = clamp(attr.inteligencia + scaleGainByWear(2, usesBefore));
      attr.felicidade = clamp(attr.felicidade + scaleGainByWear(4, usesBefore));
      const parent = state.relationships.find((r) => (r.role === 'Mãe' || r.role === 'Pai') && r.alive);
      if (parent && usesBefore < 2) parent.relation = clamp(parent.relation + 3);
      addTimeline(state, 'vida', 'Histórias no Quarto', 'Seus pais leram historinhas ilustradas para você no quarto antes de dormir.');
      clampAllGameStateBounds(state);
      return { nextState: state, message: `Momento aconchegante ouvindo histórias em casa!${getWearFeedbackSuffix(usesBefore)}`, success: true };
    }
    case 'baby_nap_care': {
      if (state.character.age > 3) {
        return { nextState: state, message: 'Disponível na primeira infância (0 a 3 anos).', success: false };
      }
      if (alreadyDoneThisMonth('baby_nap_care')) {
        return { nextState: state, message: 'Você já realizou esta atividade nesta rodada.', success: false };
      }
      const usesBefore = getActivityMonthlyCount(state, 'baby_nap_care');
      recordActivityUse('baby_nap_care');
      markMonthlyActivity(state, 'trainedHealth');
      markMonthlyActivity(state, 'hadLeisureOrSocial');
      attr.saude = clamp(attr.saude + scaleGainByWear(3, usesBefore));
      attr.felicidade = clamp(attr.felicidade + scaleGainByWear(2, usesBefore));
      addTimeline(state, 'saude', 'Tirar Soneca', 'Com um cochilo tranquilo no berço, você recarregou as energias.');
      clampAllGameStateBounds(state);
      return { nextState: state, message: `Soneca revigorante concluída!${getWearFeedbackSuffix(usesBefore)}`, success: true };
    }
    case 'school_daycare_play': {
      if (state.character.age > 3) {
        return { nextState: state, message: 'A escolinha infantil é destinada a crianças de até 3 anos.', success: false };
      }
      if (alreadyDoneThisMonth('school_daycare_play')) {
        return { nextState: state, message: 'Você já realizou esta atividade nesta rodada.', success: false };
      }
      const usesBefore = getActivityMonthlyCount(state, 'school_daycare_play');
      recordActivityUse('school_daycare_play');
      markMonthlyActivity(state, 'studiedOrRead');
      markMonthlyActivity(state, 'hadLeisureOrSocial');
      attr.inteligencia = clamp(attr.inteligencia + scaleGainByWear(2, usesBefore));
      attr.felicidade = clamp(attr.felicidade + scaleGainByWear(3, usesBefore));
      addTimeline(state, 'vida', 'Atividades na Escolinha', 'Você participou de jogos sensoriais e pinturas com outras crianças na escolinha.');
      clampAllGameStateBounds(state);
      return { nextState: state, message: `Manhã divertida na escolinha!${getWearFeedbackSuffix(usesBefore)}`, success: true };
    }
    case 'school_class_focus': {
      if (state.character.age < 4 || state.character.age > 17) {
        return { nextState: state, message: 'Disponível durante a fase escolar (4 a 17 anos).', success: false };
      }
      if (alreadyDoneThisMonth('school_class_focus')) {
        return { nextState: state, message: 'Você já realizou esta atividade nesta rodada.', success: false };
      }
      const usesBefore = getActivityMonthlyCount(state, 'school_class_focus');
      recordActivityUse('school_class_focus');
      markMonthlyActivity(state, 'studiedOrRead');
      const intelGain = scaleGainByWear(2 + (rng() < 0.45 ? 1 : 0), usesBefore);
      const gradeGain = scaleGainByWear(6, usesBefore);
      const prevIntelClass = attr.inteligencia;
      attr.inteligencia = clamp(attr.inteligencia + intelGain);
      const actualIntelClass = Math.max(0, attr.inteligencia - prevIntelClass);
      attr.felicidade = clamp(attr.felicidade + scaleGainByWear(1, usesBefore));
      addSchoolGrade(gradeGain);
      addTimeline(state, 'vida', 'Dedicação na Sala de Aula', 'Você prestou atenção nas explicações da escola e se destacou nas tarefas da turma.');
      clampAllGameStateBounds(state);
      return {
        nextState: state,
        message: `Você se dedicou nas aulas${gradeGain > 0 ? ` (+${gradeGain} Nota)` : ''}${actualIntelClass > 0 ? ` · +${actualIntelClass} Inteligência` : ''}${getWearFeedbackSuffix(usesBefore)}.`,
        success: true,
      };
    }
    case 'school_group_project': {
      if (state.character.age < 4 || state.character.age > 17) {
        return { nextState: state, message: 'Disponível durante a fase escolar (4 a 17 anos).', success: false };
      }
      if (alreadyDoneThisMonth('school_group_project')) {
        return { nextState: state, message: 'Você já realizou esta atividade nesta rodada.', success: false };
      }
      const usesBefore = getActivityMonthlyCount(state, 'school_group_project');
      recordActivityUse('school_group_project');
      markMonthlyActivity(state, 'studiedOrRead');
      markMonthlyActivity(state, 'hadLeisureOrSocial');
      const intelGain = scaleGainByWear(2, usesBefore);
      const gradeGain = scaleGainByWear(5, usesBefore);
      const hapGain = scaleGainByWear(2, usesBefore);
      attr.inteligencia = clamp(attr.inteligencia + intelGain);
      attr.felicidade = clamp(attr.felicidade + hapGain);
      addSchoolGrade(gradeGain);
      addTimeline(state, 'vida', 'Trabalho em Grupo na Escola', 'Você preparou e apresentou um trabalho em grupo elogiado pelos professores.');
      clampAllGameStateBounds(state);
      return {
        nextState: state,
        message: `Trabalho em grupo concluído${gradeGain > 0 ? ` (+${gradeGain} Nota)` : ''}${getWearFeedbackSuffix(usesBefore)}.`,
        success: true,
      };
    }
    case 'school_extra_tutoring': {
      if (state.character.age < 6 || state.character.age > 17) {
        return { nextState: state, message: 'Aulas de reforço ficam disponíveis entre 6 e 17 anos.', success: false };
      }
      if (alreadyDoneThisMonth('school_extra_tutoring')) {
        return { nextState: state, message: 'Você já realizou esta atividade nesta rodada.', success: false };
      }
      const usesBefore = getActivityMonthlyCount(state, 'school_extra_tutoring');
      recordActivityUse('school_extra_tutoring');
      markMonthlyActivity(state, 'studiedOrRead');
      const intelGain = scaleGainByWear(3, usesBefore);
      const gradeGain = scaleGainByWear(8, usesBefore);
      const prevIntelTutor = attr.inteligencia;
      attr.inteligencia = clamp(attr.inteligencia + intelGain);
      const actualIntelTutor = Math.max(0, attr.inteligencia - prevIntelTutor);
      attr.felicidade = clamp(attr.felicidade - 1);
      addSchoolGrade(gradeGain);
      addTimeline(state, 'vida', 'Aula de Reforço Escolar', 'Você revisou provas anteriores e tirou dúvidas diretamente com o professor.');
      clampAllGameStateBounds(state);
      const tutorDetails = [
        gradeGain > 0 ? `+${gradeGain} Nota` : null,
        actualIntelTutor > 0 ? `+${actualIntelTutor} Inteligência` : null,
      ].filter((v): v is string => Boolean(v));
      return {
        nextState: state,
        message: `Aula de reforço concluída${tutorDetails.length > 0 ? ` (${tutorDetails.join(' · ')})` : ''}${getWearFeedbackSuffix(usesBefore)}.`,
        success: true,
      };
    }
    case 'school_recess_friends': {
      if (state.character.age < 4 || state.character.age > 17) {
        return { nextState: state, message: 'Disponível durante a fase escolar (4 a 17 anos).', success: false };
      }
      if (alreadyDoneThisMonth('school_recess_friends')) {
        return { nextState: state, message: 'Você já realizou esta atividade nesta rodada.', success: false };
      }
      const usesBefore = getActivityMonthlyCount(state, 'school_recess_friends');
      recordActivityUse('school_recess_friends');
      markMonthlyActivity(state, 'hadLeisureOrSocial');
      attr.felicidade = clamp(attr.felicidade + scaleGainByWear(4, usesBefore));
      const existingFriend = state.relationships.find((r) => r.role === 'Amigo(a)' && r.alive);
      if (existingFriend) {
        existingFriend.relation = clamp(existingFriend.relation + scaleGainByWear(5, usesBefore));
        existingFriend.neglectMonths = 0;
        existingFriend.lastInteractedStep = state.fortnightsElapsed;
      } else if (state.relationships.length < 14) {
        const friendGender: 'M' | 'F' = rng() < 0.5 ? 'M' : 'F';
        const fnPool = friendGender === 'M' ? MALE_NAMES : FEMALE_NAMES;
        const friendName = `${fnPool[Math.floor(rng() * fnPool.length)]} ${LAST_NAMES[Math.floor(rng() * LAST_NAMES.length)]}`;
        state.relationships.push({
          id: uid('rel_school', rng),
          name: friendName,
          role: 'Amigo(a)',
          gender: friendGender,
          age: state.character.age,
          relation: 62,
          trust: 55,
          personality: PERSONALITIES[Math.floor(rng() * PERSONALITIES.length)],
          profession: 'Estudante',
          alive: true,
          avatar: generateNpcAvatar(friendGender, rng),
          lastInteractedStep: state.fortnightsElapsed,
          neglectMonths: 0,
        });
      }
      addTimeline(state, 'relacionamentos', 'Amizades no Recreio', 'Você conversou e brincou no pátio da escola com os colegas da turma.');
      clampAllGameStateBounds(state);
      return { nextState: state, message: `Intervalo animado no pátio da escola!${getWearFeedbackSuffix(usesBefore)}`, success: true };
    }
    case 'school_pe_sports': {
      if (state.character.age < 4 || state.character.age > 17) {
        return { nextState: state, message: 'Disponível durante a fase escolar (4 a 17 anos).', success: false };
      }
      if (alreadyDoneThisMonth('school_pe_sports')) {
        return { nextState: state, message: 'Você já realizou esta atividade nesta rodada.', success: false };
      }
      const usesBefore = getActivityMonthlyCount(state, 'school_pe_sports');
      recordActivityUse('school_pe_sports');
      markMonthlyActivity(state, 'trainedHealth');
      markMonthlyActivity(state, 'hadLeisureOrSocial');
      attr.saude = clamp(attr.saude + scaleGainByWear(3, usesBefore));
      attr.felicidade = clamp(attr.felicidade + scaleGainByWear(2, usesBefore));
      addSchoolGrade(scaleGainByWear(2, usesBefore));
      addTimeline(state, 'saude', 'Educação Física na Escola', 'Você correu e praticou esportes na quadra da escola durante a aula de Educação Física.');
      clampAllGameStateBounds(state);
      return { nextState: state, message: `Aula de Educação Física concluída!${getWearFeedbackSuffix(usesBefore)}`, success: true };
    }
    case 'youth_street_play': {
      if (state.character.age < 4 || state.character.age > 11) {
        return { nextState: state, message: 'Disponível durante a infância (4 a 11 anos).', success: false };
      }
      if (alreadyDoneThisMonth('youth_street_play')) {
        return { nextState: state, message: 'Você já realizou esta atividade nesta rodada.', success: false };
      }
      const usesBefore = getActivityMonthlyCount(state, 'youth_street_play');
      recordActivityUse('youth_street_play');
      state.monthlyYouthActionUsed = true;
      markMonthlyActivity(state, 'trainedHealth');
      markMonthlyActivity(state, 'hadLeisureOrSocial');
      attr.saude = clamp(attr.saude + scaleGainByWear(3, usesBefore));
      attr.felicidade = clamp(attr.felicidade + scaleGainByWear(4, usesBefore));
      addTimeline(state, 'vida', 'Futebol de Rua', 'Você brincou no campinho do bairro com os amigos da rua.');
      return { nextState: state, message: `Tarde animada de futebol de rua!${getWearFeedbackSuffix(usesBefore)}`, success: true };
    }
    case 'youth_school_study': {
      if (state.character.age < 4 || state.character.age > 17) {
        return { nextState: state, message: 'Disponível durante a fase escolar (4 a 17 anos).', success: false };
      }
      if (alreadyDoneThisMonth('youth_school_study')) {
        return { nextState: state, message: 'Você já realizou esta atividade nesta rodada.', success: false };
      }
      const usesBefore = getActivityMonthlyCount(state, 'youth_school_study');
      recordActivityUse('youth_school_study');
      state.monthlyYouthActionUsed = true;
      markMonthlyActivity(state, 'studiedOrRead');
      const intelGain = scaleGainByWear(2 + (rng() < 0.45 ? 1 : 0), usesBefore);
      const gradeGain = scaleGainByWear(7, usesBefore);
      attr.inteligencia = clamp(attr.inteligencia + intelGain);
      addSchoolGrade(gradeGain);
      addTimeline(state, 'vida', 'Estudo e Lição de Casa', 'Você revisou cadernos e completou as tarefas da escola com dedicação.');
      clampAllGameStateBounds(state);
      return {
        nextState: state,
        message: `Lição de casa concluída${gradeGain > 0 ? ` (+${gradeGain} Nota)` : ''}${getWearFeedbackSuffix(usesBefore)}.`,
        success: true,
      };
    }
    case 'youth_errands': {
      if (state.character.age < 8 || state.character.age > 13) {
        return { nextState: state, message: 'Disponível entre 8 e 13 anos.', success: false };
      }
      if (alreadyDoneThisMonth('youth_errands')) {
        return { nextState: state, message: 'Você já realizou esta atividade nesta rodada.', success: false };
      }
      const usesBefore = getActivityMonthlyCount(state, 'youth_errands');
      recordActivityUse('youth_errands');
      state.monthlyYouthActionUsed = true;
      markMonthlyActivity(state, 'boostedReputation');
      const mult = Math.max(0.2, getActivityWearMultiplier(usesBefore));
      const tip = Math.round((35 + rng() * 55) * mult);
      state.finances.cash += tip;
      gainReputation(state, scaleGainByWear(2, usesBefore));
      attr.lealdade = attr.reputacao;
      addTimeline(state, 'vida', 'Recados do Bairro', `Você ajudou comerciantes locais em entregas leves e recebeu ${formatCurrency(tip)}.`);
      return { nextState: state, message: `Recados do bairro concluídos (+${formatCurrency(tip)})${getWearFeedbackSuffix(usesBefore)}.`, success: true };
    }
    case 'youth_boxing': {
      if (state.character.age < 12 || state.character.age > 17) {
        return { nextState: state, message: 'Disponível na adolescência (12 a 17 anos).', success: false };
      }
      if (alreadyDoneThisMonth('youth_boxing')) {
        return { nextState: state, message: 'Você já realizou esta atividade nesta rodada.', success: false };
      }
      const usesBefore = getActivityMonthlyCount(state, 'youth_boxing');
      recordActivityUse('youth_boxing');
      state.monthlyYouthActionUsed = true;
      markMonthlyActivity(state, 'trainedHealth');
      markMonthlyActivity(state, 'boostedReputation');
      attr.saude = clamp(attr.saude + scaleGainByWear(3, usesBefore));
      gainReputation(state, scaleGainByWear(2, usesBefore));
      attr.lealdade = attr.reputacao;
      addTimeline(state, 'saude', 'Treino de Boxe Juvenil', 'Você treinou postura, guarda e resistência no ringue comunitário.');
      return { nextState: state, message: `Treino de boxe juvenil concluído!${getWearFeedbackSuffix(usesBefore)}`, success: true };
    }
    case 'youth_apprentice': {
      if (state.character.age < 13 || state.character.age > 17) {
        return { nextState: state, message: 'Disponível na adolescência (13 a 17 anos).', success: false };
      }
      if (alreadyDoneThisMonth('youth_apprentice')) {
        return { nextState: state, message: 'Você já realizou esta atividade nesta rodada.', success: false };
      }
      const usesBefore = getActivityMonthlyCount(state, 'youth_apprentice');
      recordActivityUse('youth_apprentice');
      state.monthlyYouthActionUsed = true;
      markMonthlyActivity(state, 'boostedReputation');
      const mult = Math.max(0.2, getActivityWearMultiplier(usesBefore));
      const wage = Math.round((120 + rng() * 130) * mult);
      state.finances.cash += wage;
      attr.inteligencia = clamp(attr.inteligencia + scaleGainByWear(1, usesBefore));
      gainReputation(state, scaleGainByWear(1, usesBefore));
      attr.lealdade = attr.reputacao;
      addTimeline(state, 'financas', 'Trabalho de Aprendiz', `Você atuou como ajudante em oficina e comércio local, recebendo ${formatCurrency(wage)}.`);
      return { nextState: state, message: `Trabalho de aprendiz concluído (+${formatCurrency(wage)})${getWearFeedbackSuffix(usesBefore)}.`, success: true };
    }
    case 'enroll_course': {
      if (state.police.imprisoned) {
        return { nextState: state, message: 'Não é possível matricular-se na faculdade estando preso.', success: false };
      }
      if (state.police.fugitive) {
        return { nextState: state, message: 'Direitos de cidadão suspensos: foragidos não podem cursar faculdade. Entregue-se à polícia para renovar seus direitos.', success: false };
      }
      if (state.character.age < 18) {
        return { nextState: state, message: 'A faculdade está disponível a partir dos 18 anos.', success: false };
      }
      const course = UNIVERSITY_COURSES.find((c) => c.id === activity.courseId);
      if (!course) {
        return { nextState: state, message: 'Curso superior não encontrado.', success: false };
      }
      if (state.character.completedDegrees.includes(course.id)) {
        return { nextState: state, message: `Você já possui o diploma de ${course.name}.`, success: false };
      }
      if (state.character.enrolledCourseId) {
        const cur = UNIVERSITY_COURSES.find((c) => c.id === state.character.enrolledCourseId);
        return {
          nextState: state,
          message: `Você já está cursando ${cur?.name || 'uma graduação'}. Conclua ou desista antes de iniciar outro curso.`,
          success: false,
        };
      }
      if (attr.inteligencia < course.minIntelligence) {
        return {
          nextState: state,
          message: `${course.name} exige pelo menos ${course.minIntelligence} de Inteligência.`,
          success: false,
        };
      }
      if (!spendFunds(state, course.tuition)) {
        return {
          nextState: state,
          message: `A primeira taxa de ${course.name} custa ${formatCurrency(course.tuition)}/rodada.`,
          success: false,
        };
      }
      state.character.enrolledCourseId = course.id;
      state.character.courseMonthsCompleted = 0;
      state.character.coursePerformance = clamp(45 + Math.round(attr.inteligencia * 0.3), 40, 80);
      state.character.studying = true;
      markMonthlyActivity(state, 'studiedOrRead');
      attr.felicidade = clamp(attr.felicidade + 4);
      addTimeline(
        state,
        'vida',
        `Ingresso na Faculdade: ${course.name}`,
        `Você se matriculou em ${course.name} (${course.durationMonths} rodadas · ${formatCurrency(course.tuition)} por rodada).`
      );
      return {
        nextState: state,
        message: `Matriculado em ${course.name} (${formatCurrency(course.tuition)} por rodada)! Avance ${course.durationMonths} rodadas para se formar.`,
        success: true,
      };
    }
    case 'study_course': {
      if (state.police.imprisoned) {
        return { nextState: state, message: 'Não é possível estudar para a faculdade estando preso.', success: false };
      }
      if (state.police.fugitive) {
        return { nextState: state, message: 'Direitos de cidadão suspensos enquanto estiver foragido.', success: false };
      }
      if (!state.character.enrolledCourseId) {
        return { nextState: state, message: 'Você não está matriculado em nenhum curso.', success: false };
      }
      if (alreadyDoneThisMonth('study_course')) {
        return { nextState: state, message: 'Você já estudou para a faculdade nesta rodada.', success: false };
      }
      recordActivityUse('study_course');
      const prevPerf = state.character.coursePerformance ?? 60;
      state.character.coursePerformance = clamp(prevPerf + 12);
      markMonthlyActivity(state, 'studiedOrRead');
      attr.inteligencia = clamp(attr.inteligencia + 2);
      attr.felicidade = clamp(attr.felicidade - 2);
      return {
        nextState: state,
        message:
          state.character.coursePerformance > prevPerf
            ? `Você se dedicou aos estudos! Desempenho subiu para ${state.character.coursePerformance}%.`
            : 'Você revisou a matéria e manteve seu ritmo de estudos na faculdade.',
        success: true,
      };
    }
    case 'drop_course': {
      if (!state.character.enrolledCourseId) {
        return { nextState: state, message: 'Você não está matriculado em nenhuma faculdade.', success: false };
      }
      const course = UNIVERSITY_COURSES.find((c) => c.id === state.character.enrolledCourseId);
      state.character.enrolledCourseId = null;
      state.character.courseMonthsCompleted = 0;
      state.character.coursePerformance = 0;
      state.character.studying = false;
      attr.felicidade = clamp(attr.felicidade - 5);
      addTimeline(
        state,
        'vida',
        'Desistência da Faculdade',
        `Você trancou e desistiu do curso de ${course?.name || 'ensino superior'}.`
      );
      return {
        nextState: state,
        message: `Você desistiu do curso de ${course?.name || 'faculdade'}.`,
        success: true,
      };
    }
    case 'apply_job': {
      if (state.character.age < 18 || state.police.imprisoned) {
        return { nextState: state, message: 'Carreira profissional exige 18 anos completos e estar em liberdade.', success: false };
      }
      if (state.police.fugitive) {
        return { nextState: state, message: 'Foragidos têm direitos civis suspensos e não podem assumir carreiras formais.', success: false };
      }
      const jobDef = JOBS_CATALOG.find((j) => j.id === activity.jobId);
      if (!jobDef) return { nextState: state, message: 'Profissão não encontrada.', success: false };
      if (state.character.job?.id === jobDef.id) {
        return { nextState: state, message: 'Você já ocupa este cargo.', success: false };
      }
      const needsDegree = jobDef.requiresDegree !== false && Boolean(jobDef.requiredDegreeId);
      if (needsDegree && !state.character.completedDegrees.includes(jobDef.requiredDegreeId)) {
        return {
          nextState: state,
          message: `Exige diploma de Curso Superior em ${jobDef.requiredDegreeName}. Conclua a faculdade primeiro.`,
          success: false,
        };
      }
      if (attr.inteligencia < jobDef.minIntelligence || attr.reputacao < jobDef.minReputacao) {
        return {
          nextState: state,
          message: `Requisitos mínimos: ${jobDef.minIntelligence} Inteligência e ${jobDef.minReputacao} Reputação.`,
          success: false,
        };
      }
      state.character.job = { ...jobDef, yearsWorked: 0 };
      state.character.jobAsCover = false;
      addTimeline(
        state,
        'vida',
        needsDegree ? 'Nova Carreira Superior' : 'Novo Emprego',
        `Você assumiu o cargo de ${jobDef.title} (${formatCurrency(Math.round(jobDef.salary / 12))} por rodada).`
      );
      return { nextState: state, message: `Contratado como ${jobDef.title}! Você pode usá-lo como fachada contra a polícia.`, success: true };
    }
    case 'toggle_job_cover': {
      if (state.police.imprisoned || state.police.fugitive) {
        return { nextState: state, message: 'Indisponível enquanto estiver preso ou foragido.', success: false };
      }
      if (!state.character.job) {
        return { nextState: state, message: 'Assuma uma profissão de curso superior primeiro para usar como fachada.', success: false };
      }
      state.character.jobAsCover = !state.character.jobAsCover;
      if (state.character.jobAsCover) {
        addTimeline(
          state,
          'policia',
          'Fachada Profissional Ativada',
          `Você passou a usar sua carreira de ${state.character.job.title} como fachada para despistar a polícia e desvincular-se da máfia.`
        );
        return {
          nextState: state,
          message: `Fachada ativa (${state.character.job.title}): reduz -${state.character.job.coverPower} suspeita por rodada e desvincula da máfia!`,
          success: true,
        };
      }
      return {
        nextState: state,
        message: 'Você desativou o uso da profissão como fachada policial.',
        success: true,
      };
    }
    case 'quit_job': {
      if (!state.character.job) return { nextState: state, message: 'Você não possui emprego atual.', success: false };
      const title = state.character.job.title;
      state.character.job = null;
      state.character.jobAsCover = false;
      addTimeline(state, 'vida', 'Demissão Voluntária', `Você deixou o cargo de ${title}.`);
      return { nextState: state, message: `Você pediu demissão de ${title}.`, success: true };
    }
    case 'flee_crime': {
      if (!canPerformPettyCrime(state, activity.crimeType)) {
        return { nextState: state, message: 'Esta operação só é liberada a partir de Soldado.', success: false };
      }
      const crimeMonthKey = `petty_crime:${activity.crimeType}`;
      recordActivityUse(crimeMonthKey);
      return {
        nextState: state,
        message: 'Você fugiu da operação. Só poderá tentar novamente na próxima rodada.',
        success: false,
      };
    }
    case 'petty_crime': {
      if (!canPerformPettyCrime(state, activity.crimeType)) {
        return { nextState: state, message: 'Esta operação só é liberada a partir de Soldado.', success: false };
      }
      if (state.character.age < 12 || state.police.imprisoned) {
        return { nextState: state, message: 'Indisponível no momento.', success: false };
      }
      const crimeMonthKey = `petty_crime:${activity.crimeType}`;
      if (alreadyDoneThisMonth(crimeMonthKey)) {
        return { nextState: state, message: 'Você já executou esta operação nesta rodada.', success: false };
      }
      recordActivityUse(crimeMonthKey);
      state.careerStats.crimesCommitted += 1;
      const baseCfg = PETTY_CRIME_CONFIGS[activity.crimeType];
      const cfg = {
        ...baseCfg,
        label: activity.crimeLabelOverride || baseCfg.label,
        reward:
          typeof activity.baseRewardOverride === 'number' && activity.baseRewardOverride > 0
            ? Math.round(activity.baseRewardOverride)
            : baseCfg.reward,
      };
      const targetOrg = state.membership
        ? state.organizations.find((o) => o.id === state.membership?.orgId) || null
        : null;

      if (activity.caughtByPolice) {
        const severity: 1 | 2 | 3 =
          activity.crimeType === 'assalto' ? 3 : activity.crimeType === 'furto' ? 1 : 2;
        const bailByCrime: Record<PettyCrimeId, number> = {
          furto: 9000,
          fraude: 14000,
          roubo_carro: 18000,
          contrabando: 22000,
          assalto: 35000,
        };
        const evidenceByCrime: Record<PettyCrimeId, number> = {
          furto: 72,
          fraude: 74,
          roubo_carro: 76,
          contrabando: 78,
          assalto: 82,
        };
        state.police.suspicion = clampSuspicion(state.police.suspicion + cfg.heat + 18, state.police.fugitive);
        addOrgReputation(state, targetOrg?.id || '', -cfg.failRepLoss);

        if (state.character.age >= 18) {
          const wasFugitive = Boolean(state.police.fugitive);
          // 90% abre processo sem prisão imediata; 10% é preso em flagrante.
          const caughtInTheAct =
            activity.policeOutcome === 'flagrante'
              ? true
              : activity.policeOutcome === 'processo'
                ? false
                : rollMinigameCaughtInTheAct(rng);
          addOrAccumulateCase(state, {
            id: uid('case', rng),
            charge: cfg.label,
            severity,
            isOrganizedCrime: Boolean(state.membership),
            evidenceStrength: evidenceByCrime[activity.crimeType],
            bailAmount: bailByCrime[activity.crimeType],
            nonBailable: false,
            isAggravated: wasFugitive,
            caughtInTheAct,
            interrogated: true,
            fortnightsPending: 0,
          });
          if (caughtInTheAct) {
            addTimeline(
              state,
              'policia',
              wasFugitive ? `Foragido Detido em Flagrante · ${cfg.label}` : `Preso em Flagrante · ${cfg.label}`,
              `A polícia deteve você em flagrante durante ${cfg.label.toLowerCase()}. Você ficou detido aguardando julgamento e precisa preparar a defesa e escolher um advogado.`
            );
            checkAndUnlockAchievements(state);
            return {
              nextState: state,
              message: `Detido em flagrante em ${cfg.label}! Você tem duas rodadas para preparar a defesa antes do julgamento.`,
              success: false,
            };
          }
          const paroleRevokedNow = state.police.imprisoned && state.police.paroleRevokedNoParole;
          addTimeline(
            state,
            'policia',
            paroleRevokedNow ? `Condicional Revogada · ${cfg.label}` : `Processo Aberto · ${cfg.label}`,
            paroleRevokedNow
              ? `A polícia reuniu provas de ${cfg.label.toLowerCase()}, revogou sua liberdade condicional e você voltou preso. O processo novo segue para julgamento.`
              : `A polícia reuniu provas de ${cfg.label.toLowerCase()} e abriu um processo contra você. Você continua em liberdade, mas responderá perante a Justiça.`
          );
          checkAndUnlockAchievements(state);
          return {
            nextState: state,
            message: paroleRevokedNow
              ? `Sua liberdade condicional foi revogada e você voltou preso. O processo de ${cfg.label} segue para julgamento.`
              : `Processo aberto por ${cfg.label}. Você não foi preso, mas tem quatro rodadas para ir a julgamento.`,
            success: false,
          };
        }

        // Menor de idade: detenção policial e registro juvenil sem transferência para presídio adulto
        attr.felicidade = clamp(attr.felicidade - 12);
        const fine = Math.max(0, Math.min(state.finances.cash, activity.crimeType === 'assalto' ? 500 : 150));
        state.finances.cash -= fine;
        const curRoundJuv = state.roundNumber ?? Math.max(1, (state.fortnightsElapsed || 0) + 1);
        state.police.criminalRecord.push(`Ocorrência Juvenil: ${cfg.label} (Rodada ${curRoundJuv})`);
        addTimeline(
          state,
          'policia',
          `Flagrante Policial · ${cfg.label}`,
          `A polícia flagrou você durante ${cfg.label.toLowerCase()}. Como menor de idade, seus responsáveis foram acionados e sua ficha registrou a ocorrência.`
        );
        return {
          nextState: state,
          message: `Você foi pego pela polícia em ${cfg.label}! Suspeita elevada e reputação em queda.`,
          success: false,
        };
      }

      const skillBonus = (attr.inteligencia + attr.saude) / 420;
      const failed =
        activity.minigameSucceeded === true
          ? false
          : activity.minigameSucceeded === false
          ? true
          : rng() < Math.max(0.14, cfg.risk - skillBonus);
      if (failed) {
        state.police.suspicion = clampSuspicion(state.police.suspicion + cfg.heat + 12, state.police.fugitive);
        addOrgReputation(state, targetOrg?.id || '', -cfg.failRepLoss);
        // Lethal gunfight risk on high-stakes crimes
        const lethalBase = activity.crimeType === 'assalto' ? 0.16 : activity.crimeType === 'contrabando' ? 0.08 : 0;
        if (lethalBase > 0) {
          attr.saude = clamp(attr.saude - (activity.crimeType === 'assalto' ? 18 : 10));
          if (
            rollLethalRisk(
              state,
              lethalBase,
              `Morto em confronto armado durante ${cfg.label.toLowerCase()}.`,
              rng
            )
          ) {
            return { nextState: state, message: state.character.deathReason || 'Você morreu durante a ação.', success: false };
          }
        }
        if (rng() < 0.55 && state.character.age >= 18) {
          const severity: 1 | 2 | 3 =
            activity.crimeType === 'assalto' ? 3 : activity.crimeType === 'furto' ? 1 : 2;
          const bailByCrime: Record<PettyCrimeId, number> = {
            furto: 9000,
            fraude: 14000,
            roubo_carro: 18000,
            contrabando: 22000,
            assalto: 35000,
          };
          const wasFugitive = Boolean(state.police.fugitive);
          // 90% abre processo sem prisão imediata; 10% é preso em flagrante.
          const caughtInTheAct = rollMinigameCaughtInTheAct(rng);
          addOrAccumulateCase(state, {
            id: uid('case', rng),
            charge: cfg.label,
            severity,
            isOrganizedCrime: Boolean(state.membership),
            evidenceStrength: wasFugitive ? 82 : 70,
            bailAmount: bailByCrime[activity.crimeType],
            nonBailable: false,
            isAggravated: wasFugitive,
            caughtInTheAct,
            interrogated: true,
            fortnightsPending: 0,
          });
          if (!caughtInTheAct) {
            const paroleRevokedNow = state.police.imprisoned && state.police.paroleRevokedNoParole;
            addTimeline(
              state,
              'policia',
              paroleRevokedNow ? `Condicional Revogada · ${cfg.label}` : `Processo Aberto · ${cfg.label}`,
              paroleRevokedNow
                ? `A operação de ${cfg.label.toLowerCase()} deu errado, sua liberdade condicional foi revogada e você voltou preso. O processo novo segue para julgamento.`
                : `A operação de ${cfg.label.toLowerCase()} deu errado e a polícia abriu um processo contra você. Você continua em liberdade, mas responderá perante a Justiça.`
            );
            return {
              nextState: state,
              message: paroleRevokedNow
                ? `Sua liberdade condicional foi revogada e você voltou preso. O processo de ${cfg.label} segue para julgamento.`
                : `A operação de ${cfg.label} falhou e um processo foi aberto contra você. Você tem quatro rodadas para ir a julgamento.`,
              success: false,
            };
          }
          addTimeline(
            state,
            'policia',
            wasFugitive ? `Foragido Detido em ${cfg.label}` : `Flagrante em ${cfg.label}`,
            'A polícia deteve você em flagrante. Você ficou detido aguardando julgamento e precisa preparar a defesa e escolher um advogado.'
          );
          return {
            nextState: state,
            message: `A operação "${cfg.label}" falhou e você foi detido em flagrante! Você tem duas rodadas para preparar a defesa antes do julgamento.`,
            success: false,
          };
        }
        addTimeline(state, 'crime', `Falha em ${cfg.label}`, 'Você escapou por pouco sem lucro.');
        return { nextState: state, message: `A tentativa de ${cfg.label} falhou e aumentou a suspeita.`, success: false };
      }
      const committedForMafia = Boolean(state.membership || targetOrg);
      const payout = computeCrimePayout(
        cfg.reward,
        typeof activity.minigameMultiplier === 'number' ? activity.minigameMultiplier : 1,
        committedForMafia ? FAMILY_CRIME_TRIBUTE_RATE : 0
      );
      const heatMult =
        typeof activity.suspicionMultiplier === 'number'
          ? Math.max(0.5, Math.min(1.4, activity.suspicionMultiplier))
          : 1;
      const scaledHeat = Math.max(3, Math.round(cfg.heat * heatMult));
      let crimeCut: { netProfit: number; tribute: number };
      if (state.membership) {
        crimeCut = applyMafiaProfitCut(state, payout.grossReward, {
          countAsMafiaProfit: true,
          notorietyBonus: activity.crimeType === 'assalto' ? 3 : activity.crimeType === 'contrabando' ? 2 : 1,
          rateOverride: FAMILY_CRIME_TRIBUTE_RATE,
        });
      } else if (committedForMafia) {
        crimeCut = { netProfit: payout.netProfit, tribute: payout.tribute };
      } else {
        crimeCut = { netProfit: payout.grossReward, tribute: 0 };
      }
      state.finances.cash += crimeCut.netProfit;
      state.police.suspicion = clampSuspicion(state.police.suspicion + scaledHeat, state.police.fugitive);
      const repGain = Math.min(5, Math.max(cfg.personalRepGain, cfg.orgRepGain)); // teto do mini-game de crimes
      let orgRepInfo = '';
      if (repGain > 0) {
        const prevRep = attr.reputacao;
        const nextRep = addOrgReputation(state, targetOrg?.id || '', repGain);
        const actualDelta = nextRep - prevRep;
        markMonthlyActivity(state, 'boostedReputation');
        if (actualDelta > 0) {
          orgRepInfo = ` · +${actualDelta} Reputação`;
        }
      }
      const tributeLabel = '30% Tributo';
      const tributeInfo =
        crimeCut.tribute > 0 ? ` · ${tributeLabel}: -${formatCurrency(crimeCut.tribute)}` : '';
      addTimeline(
        state,
        'crime',
        cfg.label,
        `Operação concluída com sucesso. +${formatCurrency(crimeCut.netProfit)}${tributeInfo}${orgRepInfo}.`
      );
      // Extorsão firmada: registra a proteção recorrente que paga a cada rodada.
      let protectionInfo = '';
      if (activity.crimeType === 'furto' && activity.extortionProtection) {
        const incoming = activity.extortionProtection;
        const protection: ExtortionProtection = {
          ...incoming,
          monthlyAmount: clampExtortionDemand(incoming.monthlyAmount),
          fear: clamp(Math.round(incoming.fear)),
          resentment: clamp(Math.round(incoming.resentment)),
          wealth: clamp(Math.round(incoming.wealth)),
          businessName: stripExtortionBusinessCategory(incoming.businessName, incoming.businessType),
          broken: false,
          monthsPaid: 0,
          overdueRounds: 0,
        };
        const existing = state.extortionProtections ?? [];
        if (!existing.some((entry) => entry.id === protection.id)) {
          state.extortionProtections = [...existing, protection];
        }
        addTimeline(
          state,
          'crime',
          `Proteção Recorrente Firmada · ${protection.businessName}`,
          `${protection.ownerName} aceitou pagar ${formatCurrency(protection.monthlyAmount)} por rodada pela proteção do comércio ${protection.businessName}.`
        );
        protectionInfo = ` Proteção recorrente de ${formatCurrency(protection.monthlyAmount)} por rodada firmada com ${protection.businessName}.`;
      }
      checkAndUnlockAchievements(state);
      return {
        nextState: state,
        message: `${cfg.label} bem-sucedido: +${formatCurrency(crimeCut.netProfit)}${tributeInfo}${orgRepInfo}!${protectionInfo}`,
        success: true,
      };
    }
    case 'gamble': {
      if (state.character.age < 18 || state.police.imprisoned) {
        return { nextState: state, message: 'Apenas adultos em liberdade podem apostar.', success: false };
      }
      const stake = Math.max(100, Math.round(activity.stake));
      if (state.finances.cash < stake) {
        return { nextState: state, message: `Dinheiro vivo insuficiente (${formatCurrency(stake)}).`, success: false };
      }
      // Cassino é isento de tributos da Máfia em todos os jogos.
      if (activity.casinoGame === 'roleta' && activity.rouletteBet) {
        const result = resolveRouletteBet(
          stake,
          activity.rouletteBet,
          typeof activity.rouletteDrawnNumber === 'number' ? activity.rouletteDrawnNumber : rng
        );
        state.finances.cash += result.netDelta;
        attr.felicidade = clamp(attr.felicidade + (result.won ? 7 : -4));
        addTimeline(
          state,
          'vida',
          'Roleta do Cassino',
          `${result.summaryText} Resultado financeiro: ${result.netDelta >= 0 ? '+' : '-'}${formatCurrency(Math.abs(result.netDelta))}.`
        );
        return {
          nextState: state,
          message: `${result.summaryText} ${result.won ? `Você lucrou ${formatCurrency(result.netDelta)}.` : `Você perdeu ${formatCurrency(stake)}.`}`,
          success: result.won,
        };
      }
      if (activity.casinoGame === 'caca_niquel') {
        const result = resolveSlotMachineBet(stake, activity.slotSymbols ?? rng);
        state.finances.cash += result.netDelta;
        attr.felicidade = clamp(attr.felicidade + (result.won ? 7 : result.refunded ? 1 : -4));
        addTimeline(
          state,
          'vida',
          'Caça-Níquel do Cassino',
          `${result.summaryText} Resultado financeiro: ${result.netDelta >= 0 ? '+' : '-'}${formatCurrency(Math.abs(result.netDelta))}.`
        );
        return {
          nextState: state,
          message: result.won
            ? `${result.summaryText} Você lucrou ${formatCurrency(result.netDelta)}.`
            : result.refunded
            ? result.summaryText
            : `${result.summaryText} Você perdeu ${formatCurrency(stake)}.`,
          success: result.won || result.refunded,
        };
      }
      if (typeof activity.chosenNumber === 'number') {
        const chosen = Math.max(1, Math.min(6, Math.round(activity.chosenNumber)));
        const rolled =
          typeof activity.rolledNumber === 'number'
            ? Math.max(1, Math.min(6, Math.round(activity.rolledNumber)))
            : 1 + Math.floor(rng() * 6);
        if (rolled === chosen) {
          state.finances.cash += stake;
          attr.felicidade = clamp(attr.felicidade + 7);
          return {
            nextState: state,
            message: `Dado caiu em ${rolled}! Você acertou e dobrou sua aposta (+${formatCurrency(stake)} líquido / ${formatCurrency(stake * 2)} no total).`,
            success: true,
          };
        }
        state.finances.cash -= stake;
        attr.felicidade = clamp(attr.felicidade - 4);
        return {
          nextState: state,
          message: `O dado caiu em ${rolled} (você escolheu ${chosen}). Você perdeu ${formatCurrency(stake)}.`,
          success: false,
        };
      }
      if (rng() < 0.46) {
        state.finances.cash += stake;
        attr.felicidade = clamp(attr.felicidade + 5);
        return {
          nextState: state,
          message: `Vitória na mesa! Você ganhou +${formatCurrency(stake)}.`,
          success: true,
        };
      }
      state.finances.cash -= stake;
      attr.felicidade = clamp(attr.felicidade - 6);
      return { nextState: state, message: `A casa venceu. Você perdeu ${formatCurrency(stake)}.`, success: false };
    }
    case 'dev_hobby': {
      if (state.character.age < 4) {
        return { nextState: state, message: 'Disponível a partir dos 4 anos de idade.', success: false };
      }
      if (alreadyDoneThisMonth('dev_hobby')) {
        return { nextState: state, message: 'Você já realizou esta atividade nesta rodada.', success: false };
      }
      const usesBefore = getActivityMonthlyCount(state, 'dev_hobby');
      recordActivityUse('dev_hobby');
      markMonthlyActivity(state, 'hadLeisureOrSocial');
      const hapGain = scaleGainByWear(5 + (rng() < 0.35 ? 1 : 0), usesBefore);
      const intelGain = scaleGainByWear(rng() < 0.45 ? 1 : 0, usesBefore);
      attr.felicidade = clamp(attr.felicidade + hapGain);
      attr.inteligencia = clamp(attr.inteligencia + intelGain);
      const hobbyScene = HOBBY_SCENES[Math.floor(rng() * HOBBY_SCENES.length)];
      addTimeline(state, 'vida', 'Praticar Hobby Pessoal', hobbyScene);
      clampAllGameStateBounds(state);
      return {
        nextState: state,
        message: `${hobbyScene}${getWearFeedbackSuffix(usesBefore)}`,
        success: true,
      };
    }
    case 'manage_extortion': {
      const protections = state.extortionProtections ?? [];
      const protection = protections.find((entry) => entry.id === activity.protectionId && !entry.broken);
      if (!protection) {
        return { nextState: state, message: 'Esse comércio não está pagando proteção.', success: false };
      }
      if (activity.operation === 'end') {
        state.extortionProtections = protections.filter((entry) => entry.id !== protection.id);
        addTimeline(
          state,
          'crime',
          `Proteção Encerrada · ${protection.businessName}`,
          `Você encerrou a cobrança de proteção do comércio ${protection.businessName}. ${protection.ownerName} não paga mais.`
        );
        return {
          nextState: state,
          message: `Cobrança encerrada: ${protection.businessName} não paga mais proteção.`,
          success: true,
        };
      }
      if (activity.operation === 'threaten' || activity.operation === 'assault') {
        const assault = activity.operation === 'assault';
        const overdueRounds = protection.overdueRounds ?? 0;
        protection.fear = clamp(protection.fear + (assault ? 24 : 14));
        protection.resentment = clamp(protection.resentment + (assault ? 20 : 10));
        if (assault) protection.wealth = clamp(protection.wealth - 3);
        const resumeChance = Math.max(
          0.08,
          Math.min(0.92, 0.28 + protection.fear / 180 + (assault ? 0.18 : 0) - extortionTension(protection) / 260)
        );
        const resumed = overdueRounds > 0 && rng() < resumeChance;
        if (resumed) protection.overdueRounds = 0;
        state.extortionProtections = protections;
        const ownerNoun = protection.ownerGender === 'F' ? 'a dona' : 'o dono';
        addTimeline(
          state,
          'crime',
          resumed
            ? `Acordo Retomado · ${protection.businessName}`
            : overdueRounds > 0
              ? `Pagamento em Atraso · ${protection.businessName}`
              : `Pressão na Proteção · ${protection.businessName}`,
          resumed
            ? `Depois da ${assault ? 'agressão' : 'ameaça'}, ${protection.ownerName} retomou o acordo e volta a pagar ${formatCurrency(protection.monthlyAmount)} por rodada pelo comércio ${protection.businessName}.`
            : overdueRounds > 0
              ? `Você ${assault ? 'agrediu' : 'ameaçou'} ${ownerNoun} do comércio ${protection.businessName}, mas o pagamento continua em atraso.`
              : `Você ${assault ? 'agrediu' : 'ameaçou'} ${ownerNoun} do comércio ${protection.businessName} para manter o acordo de proteção.`
        );
        return {
          nextState: state,
          message: resumed
            ? `${protection.businessName} retomou o acordo e volta a pagar ${formatCurrency(protection.monthlyAmount)} por rodada.`
            : overdueRounds > 0
              ? `${protection.businessName} continua com pagamento em atraso.`
              : `Pressão aplicada em ${protection.businessName}. A tensão do acordo aumentou.`,
          success: resumed || overdueRounds === 0,
        };
      }
      const delta = activity.operation === 'increase' ? 500 : -500;
      const nextAmount = clampExtortionDemand(protection.monthlyAmount + delta);
      if (nextAmount === protection.monthlyAmount) {
        return {
          nextState: state,
          message:
            activity.operation === 'increase'
              ? `A cobrança de ${protection.businessName} já está no valor máximo.`
              : `A cobrança de ${protection.businessName} já está no valor mínimo.`,
          success: false,
        };
      }
      protection.monthlyAmount = nextAmount;
      if (activity.operation === 'increase') {
        protection.resentment = clamp(protection.resentment + 8);
        protection.fear = clamp(protection.fear + 2);
      } else {
        protection.resentment = clamp(protection.resentment - 10);
        protection.fear = clamp(protection.fear - 2);
        // Aliviar a cobrança pode fazer quem estava em atraso retomar o acordo.
        if ((protection.overdueRounds ?? 0) > 0 && extortionTension(protection) < 55) {
          protection.overdueRounds = 0;
        }
      }
      state.extortionProtections = protections;
      addTimeline(
        state,
        'crime',
        `Proteção Ajustada · ${protection.businessName}`,
        `${protection.ownerName} agora paga ${formatCurrency(nextAmount)} por rodada pela proteção do comércio ${protection.businessName}.`
      );
      return {
        nextState: state,
        message: `${protection.businessName} agora paga ${formatCurrency(nextAmount)} por rodada.`,
        success: true,
      };
    }
    case 'dev_music': {
      if (state.character.age < 4) {
        return { nextState: state, message: 'Disponível a partir dos 4 anos de idade.', success: false };
      }
      if (alreadyDoneThisMonth('dev_music')) {
        return { nextState: state, message: 'Você já realizou esta atividade nesta rodada.', success: false };
      }
      const usesBefore = getActivityMonthlyCount(state, 'dev_music');
      recordActivityUse('dev_music');
      markMonthlyActivity(state, 'hadLeisureOrSocial');
      const hapGain = scaleGainByWear(5, usesBefore);
      attr.felicidade = clamp(attr.felicidade + hapGain);
      const musicScene = MUSIC_SCENES[Math.floor(rng() * MUSIC_SCENES.length)];
      addTimeline(state, 'vida', 'Ouvir Música', musicScene);
      clampAllGameStateBounds(state);
      return {
        nextState: state,
        message: `${musicScene}${getWearFeedbackSuffix(usesBefore)}`,
        success: true,
      };
    }
    case 'dev_meditate': {
      if (state.character.age < 6) {
        return { nextState: state, message: 'Disponível a partir dos 6 anos de idade.', success: false };
      }
      if (alreadyDoneThisMonth('dev_meditate')) {
        return { nextState: state, message: 'Você já realizou esta atividade nesta rodada.', success: false };
      }
      const usesBefore = getActivityMonthlyCount(state, 'dev_meditate');
      recordActivityUse('dev_meditate');
      markMonthlyActivity(state, 'hadLeisureOrSocial');
      markMonthlyActivity(state, 'trainedHealth');
      const hapGain = scaleGainByWear(4, usesBefore);
      const healthGain = scaleGainByWear(2, usesBefore);
      attr.felicidade = clamp(attr.felicidade + hapGain);
      attr.saude = clamp(attr.saude + healthGain);
      const meditateScene = MEDITATE_SCENES[Math.floor(rng() * MEDITATE_SCENES.length)];
      addTimeline(state, 'saude', 'Meditar', meditateScene);
      clampAllGameStateBounds(state);
      return {
        nextState: state,
        message: `${meditateScene}${getWearFeedbackSuffix(usesBefore)}`,
        success: true,
      };
    }
    case 'school_talk_teacher': {
      if (state.character.age < 4 || state.character.age > 17) {
        return { nextState: state, message: 'Disponível apenas durante o período escolar.', success: false };
      }
      const sc = ensureSchoolClass(state, rng);
      if (!sc) {
        return { nextState: state, message: 'Turma escolar indisponível.', success: false };
      }
      if (sc.teacherTalkedStep === state.fortnightsElapsed) {
        return { nextState: state, message: `Você já conversou com ${sc.teacher.name} nesta rodada.`, success: false };
      }
      sc.teacherTalkedStep = state.fortnightsElapsed;
      sc.teacher.relation = clamp(sc.teacher.relation + 8);
      sc.teacher.trust = clamp(sc.teacher.trust + 6);
      markMonthlyActivity(state, 'studiedOrRead');
      attr.inteligencia = clamp(attr.inteligencia + 2);
      attr.felicidade = clamp(attr.felicidade + 2);
      addSchoolGrade(4);
      addTimeline(
        state,
        'vida',
        `Conversa com ${sc.teacher.name}`,
        `Você tirou dúvidas e recebeu orientações de ${sc.teacher.name} (${sc.teacher.profession}).`
      );
      clampAllGameStateBounds(state);
      return {
        nextState: state,
        message: `${sc.teacher.name} elogiou seu interesse e ajudou a melhorar seu rendimento escolar.`,
        success: true,
      };
    }
    case 'school_interact_student': {
      if (state.character.age < 4 || state.character.age > 17) {
        return { nextState: state, message: 'Disponível apenas durante o período escolar.', success: false };
      }
      const sc = ensureSchoolClass(state, rng);
      if (!sc) {
        return { nextState: state, message: 'Turma escolar indisponível.', success: false };
      }
      const student = sc.students.find((st) => st.id === activity.studentId);
      if (!student) {
        return { nextState: state, message: 'Aluno não encontrado na turma.', success: false };
      }
      if (!sc.studentInteractedSteps) sc.studentInteractedSteps = {};
      if (sc.studentInteractedSteps[student.id] === state.fortnightsElapsed) {
        return {
          nextState: state,
          message: `Você já interagiu com ${student.name} nesta rodada.`,
          success: false,
        };
      }
      sc.studentInteractedSteps[student.id] = state.fortnightsElapsed;
      let relationDelta = 8;
      let trustDelta = 5;
      let summary = '';
      if (activity.interaction === 'study') {
        relationDelta = 7 + Math.floor(rng() * 5);
        trustDelta = 6;
        markMonthlyActivity(state, 'studiedOrRead');
        attr.inteligencia = clamp(attr.inteligencia + 1);
        addSchoolGrade(3);
        summary = `Você estudou junto com ${student.name} e revisou as matérias da turma (+${relationDelta} Relação).`;
      } else if (activity.interaction === 'hangout') {
        const friction = rng() < 0.12;
        relationDelta = friction ? -3 : 10 + Math.floor(rng() * 6);
        trustDelta = friction ? -2 : 7;
        markMonthlyActivity(state, 'hadLeisureOrSocial');
        attr.felicidade = clamp(attr.felicidade + (friction ? -1 : 3));
        summary = friction
          ? `Houve um pequeno desentendimento durante o intervalo com ${student.name} (${relationDelta} Relação).`
          : `Você passou o recreio conversando e rindo com ${student.name} (+${relationDelta} Relação).`;
      } else {
        relationDelta = 7 + Math.floor(rng() * 6);
        trustDelta = 5;
        markMonthlyActivity(state, 'hadLeisureOrSocial');
        attr.felicidade = clamp(attr.felicidade + 2);
        summary = `Você bateu um bom papo com ${student.name} na sala de aula (+${relationDelta} Relação).`;
      }
      student.relation = clamp(student.relation + relationDelta);
      student.trust = clamp(student.trust + trustDelta);
      const linkedFriend = state.relationships.find((r) => r.id === student.id && r.alive);
      if (linkedFriend) {
        linkedFriend.relation = student.relation;
        linkedFriend.trust = student.trust;
        linkedFriend.lastInteractedStep = state.fortnightsElapsed;
        linkedFriend.neglectMonths = 0;
      }
      clampAllGameStateBounds(state);
      return {
        nextState: state,
        message: summary,
        success: relationDelta >= 0,
      };
    }
    case 'school_befriend_student': {
      if (state.character.age < 4 || state.character.age > 17) {
        return { nextState: state, message: 'Disponível apenas durante o período escolar.', success: false };
      }
      const sc = ensureSchoolClass(state, rng);
      if (!sc) {
        return { nextState: state, message: 'Turma escolar indisponível.', success: false };
      }
      const student = sc.students.find((st) => st.id === activity.studentId);
      if (!student) {
        return { nextState: state, message: 'Aluno não encontrado na turma.', success: false };
      }
      const alreadyFriend =
        state.relationships.some((r) => r.id === student.id || r.name === student.name) ||
        (sc.befriendedStudentIds || []).includes(student.id);
      if (alreadyFriend) {
        return { nextState: state, message: `${student.name} já faz parte do seu círculo de amizades.`, success: false };
      }
      if (!sc.studentInteractedSteps) sc.studentInteractedSteps = {};
      if (student.relation < 45) {
        return {
          nextState: state,
          message: `Sua relação com ${student.name} ainda é baixa (${student.relation}/100). Interaja mais antes de propor amizade.`,
          success: false,
        };
      }
      const acceptChance = student.relation >= 70 ? 1 : Math.min(0.95, (student.relation - 30) / 45);
      if (rng() > acceptChance) {
        sc.studentInteractedSteps[student.id] = state.fortnightsElapsed;
        student.relation = clamp(student.relation + 3);
        return {
          nextState: state,
          message: `${student.name} ainda quer te conhecer melhor antes de firmar amizade (Relação: ${student.relation}/100).`,
          success: false,
        };
      }
      const newFriend: RelationshipPerson = {
        ...student,
        role: 'Amigo(a)',
        relation: Math.max(62, student.relation + 8),
        trust: Math.max(55, student.trust + 8),
        lastInteractedStep: state.fortnightsElapsed,
        neglectMonths: 0,
      };
      student.relation = newFriend.relation;
      student.trust = newFriend.trust;
      state.relationships.push(newFriend);
      sc.befriendedStudentIds = [...(sc.befriendedStudentIds || []), student.id];
      markMonthlyActivity(state, 'hadLeisureOrSocial');
      attr.felicidade = clamp(attr.felicidade + 4);
      addTimeline(
        state,
        'relacionamentos',
        `Amizade na Escola: ${student.name}`,
        `Com boa convivência na turma, você firmou uma nova amizade com ${student.name}.`
      );
      clampAllGameStateBounds(state);
      return {
        nextState: state,
        message: `Você fez amizade com ${student.name}! Agora vocês podem interagir em Relacionamentos.`,
        success: true,
      };
    }
  }
}

/** Cargos da cúpula exibidos na pirâmide hierárquica (Associados e Soldados formam a base operacional) */
export const PYRAMID_COMMAND_RANKS: MafiaRank[] = ['Chefe', 'Conselheiro', 'Subchefe', 'Caporegime'];

export const PYRAMID_SLOTS_BY_RANK: Record<MafiaRank, { slots: number; baseAge: number }> = {
  Chefe: { slots: 1, baseAge: 54 },
  Conselheiro: { slots: 1, baseAge: 48 },
  Subchefe: { slots: 2, baseAge: 44 },
  Caporegime: { slots: 3, baseAge: 39 },
  Soldado: { slots: 4, baseAge: 31 },
  Associado: { slots: 5, baseAge: 24 },
};

const ORG_MEMBER_NAMES_BY_ORIGIN: Record<string, { first: string[]; last: string[] }> = {
  belladonna: {
    first: ['Marco', 'Santino', 'Salvatore', 'Enzo', 'Carmine', 'Matteo', 'Paolo', 'Vito', 'Dante', 'Gino', 'Luca', 'Carlo', 'Filippo', 'Alessio', 'Ettore', 'Riccardo', 'Stefano', 'Tiziano'],
    last: ['Belladonna', 'Rinaldi', 'Moretti', 'Conti', 'Ferraro', 'Lombardi', 'Gallo', 'Greco', 'Marino', 'Romano'],
  },
  ndrangheta: {
    first: ['Domenico', 'Pasquale', 'Giuseppe', 'Antonio', 'Francesco', 'Rocco', 'Rosario', 'Nicola', 'Pietro', 'Michele', 'Bruno', 'Giorgio', 'Sandro', 'Saverio', 'Cosimo', 'Eugenio', 'Franco', 'Nino'],
    last: ['Mancuso', 'Piromalli', 'De Stefano', 'Nirta', 'Strangio', 'Barbaro', 'Morabito', 'Pelle', 'Romeo', 'Pesce'],
  },
  camorra: {
    first: ['Gennaro', 'Ciro', 'Raffaele', 'Vincenzo', 'Luigi', 'Gaetano', 'Emanuele', 'Fabio', 'Lorenzo', 'Sergio', 'Massimo', 'Claudio', 'Aniello', 'Pasqualino', 'Carmelo', 'Dario', 'Giacomo', 'Umberto'],
    last: ['Di Lauro', 'Esposito', 'Russo', 'Savastano', 'Licciardi', 'Contini', 'Mallardo', 'Schiavone', 'Amato', 'Pagano'],
  },
};

function createSeededHierarchyRng(seedKey: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < seedKey.length; i++) {
    h ^= seedKey.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h = (Math.imul(h, 1664525) + 1013904223) >>> 0;
    return h / 4294967296;
  };
}

export interface EffectiveOrgLeader {
  name: string;
  avatar: AvatarConfig;
  age: number;
  isPlayer: boolean;
}

/** Retorna o líder efetivo da organização — sempre o jogador quando este ocupa o cargo de Chefe */
export function getEffectiveOrgLeader(org: Organization, state: GameState): EffectiveOrgLeader {
  if (state.membership?.orgId === org.id && state.membership?.rank === 'Chefe') {
    return {
      name: `${state.character.firstName} ${state.character.lastName}`.trim(),
      avatar: state.character.avatar,
      age: state.character.age,
      isPlayer: true,
    };
  }
  return {
    name: org.leader,
    avatar: org.leaderAvatar,
    age: 54,
    isPlayer: false,
  };
}

export interface OrgHierarchySlotMember {
  slotKey: string;
  id: string;
  name: string;
  rank: MafiaRank;
  rankLabel: string;
  avatar: AvatarConfig;
  age: number;
  isPlayer: boolean;
  isLeader: boolean;
  relationshipId?: string;
  person?: RelationshipPerson;
}

/** Monta a lista de personagens pertencentes a cada cargo na pirâmide hierárquica com ficha completa */
function extractGivenName(fullName: string): string {
  return fullName
    .replace(/^Don\s+/i, '')
    .trim()
    .split(/\s+/)[0]
    .toLowerCase();
}

export function getOrgHierarchyMembers(
  state: GameState,
  org: Organization,
  rank: MafiaRank,
  sharedUsedNames?: Set<string>,
  sharedUsedFirstNames?: Set<string>
): OrgHierarchySlotMember[] {
  const cfg = PYRAMID_SLOTS_BY_RANK[rank];
  const rankLabel = getOrgRankLabel(rank, org.id);
  const isPlayerTier = state.membership?.orgId === org.id && state.membership?.rank === rank;
  const members: OrgHierarchySlotMember[] = [];
  const playerFullName = `${state.character.firstName} ${state.character.lastName}`.trim();
  const usedNames = sharedUsedNames ?? new Set<string>();
  const usedFirstNames = sharedUsedFirstNames ?? new Set<string>();
  usedNames.add(playerFullName);
  usedFirstNames.add(extractGivenName(playerFullName));
  if (org.leader) {
    usedNames.add(org.leader);
    usedFirstNames.add(extractGivenName(org.leader));
  }

  if (rank === 'Chefe') {
    const leader = getEffectiveOrgLeader(org, state);
    usedNames.add(leader.name);
    if (leader.isPlayer) {
      members.push({
        slotKey: `${org.id}:Chefe:player`,
        id: 'player-boss',
        name: leader.name,
        rank,
        rankLabel,
        avatar: leader.avatar,
        age: leader.age,
        isPlayer: true,
        isLeader: true,
      });
    } else {
      const bossSlotKey = `${org.id}:Chefe:0`;
      const bossPerson: RelationshipPerson = {
        id: `hierarchy-leader-${org.id}`,
        name: leader.name,
        role: 'Membro da Organização',
        gender: leader.avatar.gender || 'M',
        age: leader.age,
        relation: Math.max(20, Math.min(95, state.character.attributes.reputacao)),
        trust: Math.max(20, Math.min(95, state.character.attributes.reputacao)),
        personality: 'Calculista',
        profession: `${rankLabel} ${formatOrgPreposition(org.name)}`,
        orgId: org.id,
        mafiaRank: 'Chefe',
        alive: true,
        avatar: leader.avatar,
      };
      members.push({
        slotKey: bossSlotKey,
        id: bossPerson.id,
        name: leader.name,
        rank,
        rankLabel,
        avatar: leader.avatar,
        age: leader.age,
        isPlayer: false,
        isLeader: true,
        person: bossPerson,
      });
    }
    return members;
  }

  if (isPlayerTier) {
    members.push({
      slotKey: `${org.id}:${rank}:player`,
      id: `player-${rank}`,
      name: playerFullName,
      rank,
      rankLabel,
      avatar: state.character.avatar,
      age: state.character.age,
      isPlayer: true,
      isLeader: false,
    });
  }

  const realOrgNpcs = state.relationships.filter(
    (r) => r.alive && r.orgId === org.id && r.mafiaRank === rank
  );
  for (const npc of realOrgNpcs) {
    if (members.length >= cfg.slots) break;
    usedNames.add(npc.name);
    members.push({
      slotKey: `${org.id}:${rank}:rel:${npc.id}`,
      id: npc.id,
      name: npc.name,
      rank,
      rankLabel,
      avatar: npc.avatar,
      age: npc.age,
      isPlayer: false,
      isLeader: false,
      relationshipId: npc.id,
      person: {
        ...npc,
        profession: npc.profession || `${rankLabel} ${formatOrgPreposition(org.name)}`,
      },
    });
  }

  const namePool = ORG_MEMBER_NAMES_BY_ORIGIN[org.id] || ORG_MEMBER_NAMES_BY_ORIGIN.belladonna;
  const tierOutfit: AvatarOutfit =
    rank === 'Conselheiro' || rank === 'Subchefe'
      ? 'gala'
      : rank === 'Caporegime'
      ? 'terno'
      : rank === 'Soldado'
      ? 'sobretudo'
      : 'blazer';

  let slotIdx = 0;
  while (members.length < cfg.slots) {
    const slotKey = `${org.id}:${rank}:${slotIdx}`;
    const generation = state.eliminatedHierarchySlots?.[slotKey] ?? 0;
    const rng = createSeededHierarchyRng(`${slotKey}:gen${generation}`);
    const baseAvatar = generateNpcAvatar('M', rng);

    let fullName = '';
    for (let tries = 0; tries < 36; tries++) {
      const f = namePool.first[Math.floor(rng() * namePool.first.length)];
      const l = namePool.last[Math.floor(rng() * namePool.last.length)];
      const candidate = `${f} ${l}`;
      const given = extractGivenName(candidate);
      if (!usedNames.has(candidate) && !usedFirstNames.has(given)) {
        fullName = candidate;
        break;
      }
    }
    if (!fullName) {
      for (let fi = 0; fi < namePool.first.length; fi++) {
        const f = namePool.first[(fi + slotIdx) % namePool.first.length];
        if (usedFirstNames.has(extractGivenName(f))) continue;
        const l = namePool.last[(fi + slotIdx + generation) % namePool.last.length];
        const candidate = `${f} ${l}`;
        if (!usedNames.has(candidate)) {
          fullName = candidate;
          break;
        }
      }
    }
    if (!fullName) {
      outer: for (let fi = 0; fi < namePool.first.length; fi++) {
        for (let li = 0; li < namePool.last.length; li++) {
          const candidate = `${namePool.first[(fi + slotIdx) % namePool.first.length]} ${
            namePool.last[(li + generation) % namePool.last.length]
          }`;
          if (!usedNames.has(candidate)) {
            fullName = candidate;
            break outer;
          }
        }
      }
    }
    if (!fullName) {
      fullName = `${namePool.first[slotIdx % namePool.first.length]} ${
        namePool.last[(slotIdx + generation) % namePool.last.length]
      } ${slotIdx + 2}`;
    }
    usedNames.add(fullName);
    usedFirstNames.add(extractGivenName(fullName));

    const age = Math.max(19, cfg.baseAge + Math.floor(rng() * 11) - 4);
    const personality = PERSONALITIES[Math.floor(rng() * PERSONALITIES.length)];
    const relation = 35 + Math.floor(rng() * 40);
    const trust = 30 + Math.floor(rng() * 45);
    const memberId = `hierarchy-${org.id}-${rank}-${slotIdx}-g${generation}`;
    const memberAvatar: AvatarConfig = { ...baseAvatar, outfit: tierOutfit };

    const person: RelationshipPerson = {
      id: memberId,
      name: fullName,
      role: 'Membro da Organização',
      gender: 'M',
      age,
      relation,
      trust,
      personality,
      profession: `${rankLabel} ${formatOrgPreposition(org.name)}`,
      orgId: org.id,
      mafiaRank: rank,
      alive: true,
      avatar: memberAvatar,
    };

    members.push({
      slotKey,
      id: memberId,
      name: fullName,
      rank,
      rankLabel,
      avatar: memberAvatar,
      age,
      isPlayer: false,
      isLeader: false,
      person,
    });
    slotIdx += 1;
  }

  return members;
}

/** Constrói toda a pirâmide hierárquica da família garantindo nomes únicos entre todos os cargos */
export function getAllOrgHierarchyByRank(
  state: GameState,
  org: Organization
): Record<MafiaRank, OrgHierarchySlotMember[]> {
  const sharedUsedNames = new Set<string>([
    `${state.character.firstName} ${state.character.lastName}`.trim(),
    org.leader,
  ]);
  const sharedUsedFirstNames = new Set<string>([
    extractGivenName(`${state.character.firstName} ${state.character.lastName}`.trim()),
    extractGivenName(org.leader),
  ]);
  for (const rel of state.relationships) {
    if (rel.alive && rel.orgId === org.id) {
      sharedUsedNames.add(rel.name);
      sharedUsedFirstNames.add(extractGivenName(rel.name));
    }
  }
  const order: MafiaRank[] = ['Chefe', 'Conselheiro', 'Subchefe', 'Caporegime', 'Soldado', 'Associado'];
  const byRank = {} as Record<MafiaRank, OrgHierarchySlotMember[]>;
  for (const rank of order) {
    byRank[rank] = getOrgHierarchyMembers(state, org, rank, sharedUsedNames, sharedUsedFirstNames);
  }
  return byRank;
}

export function performOrgAction(
  prevState: GameState,
  action:
    | { type: 'join'; orgId: string }
    | { type: 'mission'; missionId: string; minigameMultiplier?: number; suspicionMultiplier?: number }
    | { type: 'flee_mission'; missionId: string }
    | { type: 'request_promotion' }
    | { type: 'challenge_leader' }
    | { type: 'rename_org'; newName: string }
    | {
        type: 'eliminate_member';
        slotKey: string;
        memberId: string;
        memberName: string;
        memberRank: MafiaRank;
        isLeader?: boolean;
        relationshipId?: string;
        killMethod?: KillMethodId;
      },
  rng: () => number = Math.random
): { nextState: GameState; message: string; success: boolean } {
  const state = cloneState(prevState);
  if (!state.character.alive) return { nextState: state, message: 'Personagem falecido.', success: false };
  if (state.character.age < 18) return { nextState: state, message: 'Disponível a partir dos 18 anos.', success: false };
  if (state.police.imprisoned) {
    return { nextState: state, message: 'Ação indisponível enquanto estiver preso.', success: false };
  }

  const attr = state.character.attributes;

  switch (action.type) {
    case 'join': {
      if (state.membership) return { nextState: state, message: 'Você já pertence a uma Família.', success: false };
      const org = state.organizations.find((o) => o.id === action.orgId);
      if (!org) return { nextState: state, message: 'Família não encontrada.', success: false };
      const orgRep = getOrgReputation(state, org.id);
      if (orgRep < MIN_ORG_JOIN_REPUTATION) {
        return {
          nextState: state,
          message: `Para ingressar na ${org.name}, você precisa de no mínimo ${MIN_ORG_JOIN_REPUTATION} de reputação com esta Família (atual: ${orgRep}/100). Realize roubos e crimes relacionados a ela na aba Atividades.`,
          success: false,
        };
      }
      if (attr.reputacao < 18 && attr.saude < 35) {
        return {
          nextState: state,
          message: 'A Família exige mais presença (ao menos 18 de Reputação ou 35 de Saúde).',
          success: false,
        };
      }
      state.membership = {
        orgId: org.id,
        rank: 'Associado',
        monthsInOrg: 0,
        yearsInOrg: 0,
        missionsCompleted: 0,
        alias: `${state.character.firstName} "${state.character.lastName}"`,
        notoriety: 4,
        totalMafiaProfit: 0,
        totalTributePaid: 0,
      };
      org.membersCount += 1;
      gainReputation(state, 6);
      attr.lealdade = attr.reputacao;
      const entryRankLabel = getOrgRankLabel('Associado', org.id);
      addTimeline(
        state,
        'organizacao',
        `Batismo na ${org.name}`,
        `Com ${orgRep} de reputação junto à Família, você ingressou na ${org.name} como ${entryRankLabel}.`
      );
      checkAndUnlockAchievements(state);
      return { nextState: state, message: `Bem-vindo à ${org.name}! Você agora é ${entryRankLabel}.`, success: true };
    }
    case 'flee_mission': {
      if (!state.monthlyActivityCounts) state.monthlyActivityCounts = {};
      const key = `org_mission:${action.missionId}`;
      state.monthlyActivityCounts[key] = (state.monthlyActivityCounts[key] || 0) + 1;
      return {
        nextState: state,
        message: 'Você recuou da operação. Só poderá tentar novamente na próxima rodada.',
        success: false,
      };
    }
    case 'mission': {
      if (!state.membership) return { nextState: state, message: 'Entre em uma Família primeiro.', success: false };
      const org = state.organizations.find((o) => o.id === state.membership?.orgId)!;
      const rankMissions = MAFIA_MISSIONS_BY_RANK[state.membership.rank];
      const spec = rankMissions.find((m) => m.id === action.missionId);
      if (!spec) {
        return { nextState: state, message: 'Esta operação não corresponde ao seu cargo atual na Família.', success: false };
      }
      const missionKey = `org_mission:${action.missionId}`;
      if (getActivityMonthlyCount(state, missionKey) >= 1) {
        return { nextState: state, message: 'Esta operação só pode ser tentada novamente na próxima rodada.', success: false };
      }
      if (!state.monthlyActivityCounts) state.monthlyActivityCounts = {};
      state.monthlyActivityCounts[missionKey] = (state.monthlyActivityCounts[missionKey] || 0) + 1;
      const rankIdx = MAFIA_RANKS.indexOf(state.membership.rank);

      const bonus = (attr.inteligencia + attr.reputacao + attr.saude) / 600;
      if (rng() < Math.max(0.08, spec.failChance - bonus)) {
        state.police.suspicion = clampSuspicion(state.police.suspicion + spec.heat + 10, state.police.fugitive);
        attr.saude = clamp(attr.saude - (10 + rankIdx * 3));
        const lethalChance = 0.06 + rankIdx * 0.025;
        if (
          rollLethalRisk(
            state,
            lethalChance,
            `Morto em emboscada durante a operação "${spec.title}" pela ${org.name}.`,
            rng
          )
        ) {
          return { nextState: state, message: state.character.deathReason || 'Você morreu durante a missão.', success: false };
        }
        if (rankIdx >= 2 && rng() < 0.45 && !state.police.fugitive) {
          addOrAccumulateCase(state, {
            id: uid('case', rng),
            charge: `${spec.title} em associação mafiosa`,
            severity: rankIdx >= 3 ? 3 : 2,
            isOrganizedCrime: true,
            evidenceStrength: 68,
            bailAmount: rankIdx >= 3 ? 65000 : 25000,
            interrogated: true,
            fortnightsPending: 0,
          });
          addTimeline(state, 'policia', `Flagrante: ${spec.title}`, 'Você caiu em escuta policial e agora responde a processo!');
          return { nextState: state, message: `Operação interceptada pela polícia! Foi aberto um processo contra você.`, success: false };
        }
        addTimeline(state, 'organizacao', `Falha: ${spec.title}`, `Operação pela ${org.name} sofreu contratempo.`);
        return { nextState: state, message: `A missão "${spec.title}" falhou e gerou atenção policial.`, success: false };
      }

      const missionNotoriety = 1 + Math.min(3, Math.floor(spec.heat / 9));
      const rewardMult =
        typeof action.minigameMultiplier === 'number'
          ? Math.max(0.65, Math.min(1.75, action.minigameMultiplier))
          : 1;
      const heatMult =
        typeof action.suspicionMultiplier === 'number'
          ? Math.max(0.5, Math.min(1.4, action.suspicionMultiplier))
          : 1;
      const scaledCash = Math.round(spec.baseCash * rewardMult);
      const scaledHeat = Math.max(2, Math.round(spec.heat * heatMult));
      const cut = applyMafiaProfitCut(state, scaledCash, {
        countAsMafiaProfit: true,
        notorietyBonus: missionNotoriety,
        rateOverride: 0.3,
      });
      state.finances.cash += cut.netProfit;
      const { missionsCap } = getPromotionCaps(state);
      if (missionsCap === null || state.membership.missionsCompleted < missionsCap) {
        state.membership.missionsCompleted += 1;
      }
      state.careerStats.mafiaMissions += 1;
      gainReputation(state, spec.repGain + Math.round(spec.loyaltyGain * 0.5));
      attr.lealdade = attr.reputacao;
      markMonthlyActivity(state, 'boostedReputation');
      org.power = clamp(org.power + 1);
      state.police.suspicion = clampSuspicion(state.police.suspicion + scaledHeat, state.police.fugitive);
      const tributeLabel = cut.tribute > 0 ? ` · 30% Tributo: -${formatCurrency(cut.tribute)}` : '';
      const currentRankLabel = getOrgRankLabel(state.membership.rank, org.id);
      addTimeline(
        state,
        'organizacao',
        `${spec.title} (${org.name})`,
        `Missão de ${currentRankLabel} cumprida com êxito. +${formatCurrency(cut.netProfit)}${tributeLabel}.`
      );
      checkAndUnlockAchievements(state);
      return {
        nextState: state,
        message: `${spec.title} concluída! +${formatCurrency(cut.netProfit)}${tributeLabel} · Notoriedade: ${state.membership.notoriety ?? 0}/100.`,
        success: true,
      };
    }
    case 'request_promotion': {
      if (!state.membership) return { nextState: state, message: 'Você não está em uma Família.', success: false };
      const org = state.organizations.find((o) => o.id === state.membership?.orgId);
      const topRankLabel = getOrgRankLabel('Chefe', org?.id);
      const curIdx = MAFIA_RANKS.indexOf(state.membership.rank);
      if (curIdx >= MAFIA_RANKS.length - 1) {
        return { nextState: state, message: `Você já ocupa o cargo máximo: ${topRankLabel}.`, success: false };
      }
      const nextRank = MAFIA_RANKS[curIdx + 1];
      const nextRankLabel = getOrgRankLabel(nextRank, org?.id);
      if (nextRank === 'Chefe') {
        return {
          nextState: state,
          message: `Para se tornar ${topRankLabel}, você deve disputar a liderança da Família.`,
          success: false,
        };
      }
      const req = RANK_REQUIREMENTS[nextRank];
      const monthsInOrg = state.membership.monthsInOrg || 0;
      const curNotoriety = state.membership.notoriety ?? 0;
      const lifestyle = calculateLifestyleStatus(state);
      const effectiveRep = attr.reputacao + Math.floor(lifestyle.summitCredibilityBonus / 2);
      const totalMissionsWithCrimes =
        state.membership.missionsCompleted + (state.careerStats?.crimesCommitted ?? 0);
      if (
        effectiveRep < req.minReputacao ||
        totalMissionsWithCrimes < req.minMissions ||
        monthsInOrg < req.minMonthsInOrg ||
        curNotoriety < req.minNotoriety
      ) {
        // Pedido precipitado de promoção desgasta os atributos essenciais para ascensão
        attr.reputacao = clamp(attr.reputacao - 5);
        attr.lealdade = attr.reputacao;
        state.membership.notoriety = clamp(curNotoriety - 5, 0, 100);
        addTimeline(
          state,
          'organizacao',
          `Promoção Negada (${nextRankLabel})`,
          `A cúpula da ${org?.name || 'Família'} rejeitou seu pedido precipitado. Você perdeu moral interna (-5 Reputação, -5% Notoriedade).`
        );
        return {
          nextState: state,
          message: `Promoção negada para ${nextRankLabel}! A precipitação reduziu sua moral (-5 Reputação, -5% Notoriedade).`,
          success: false,
        };
      }
      state.membership.rank = nextRank;
      syncClothingReputation(state);
      addTimeline(state, 'organizacao', `Promoção: ${nextRankLabel}`, `Você foi promovido a ${nextRankLabel} na ${org?.name}.`);
      checkAndUnlockAchievements(state);
      return { nextState: state, message: `Parabéns! Você foi promovido ao posto de ${nextRankLabel}! Novas operações criminosas desbloqueadas.`, success: true };
    }
    case 'challenge_leader': {
      if (!state.membership) return { nextState: state, message: 'Você não integra nenhuma Família.', success: false };
      const org = state.organizations.find((o) => o.id === state.membership?.orgId)!;
      const topRankLabel = getOrgRankLabel('Chefe', org.id);
      if (state.membership.rank === 'Chefe') return { nextState: state, message: `Você já é o ${topRankLabel}.`, success: false };
      const idx = MAFIA_RANKS.indexOf(state.membership.rank);
      if (idx < 3) {
        const subLabel = getOrgRankLabel('Subchefe', org.id);
        const consLabel = getOrgRankLabel('Conselheiro', org.id);
        return { nextState: state, message: `Alcance pelo menos ${subLabel} ou ${consLabel} antes de disputar a liderança.`, success: false };
      }
      const lifestyle = calculateLifestyleStatus(state);
      const winChance = (attr.reputacao * 1.45 + attr.saude + lifestyle.summitCredibilityBonus * 2) / 360;
      if (rng() < winChance) {
        org.leader = `${state.character.firstName} ${state.character.lastName}`;
        org.leaderAvatar = { ...state.character.avatar };
        state.membership.rank = 'Chefe';
        syncClothingReputation(state);
        state.police.suspicion = clampSuspicion(state.police.suspicion + 18, state.police.fugitive);
        addTimeline(state, 'organizacao', `Novo ${topRankLabel} (${org.name})`, 'Você assumiu o comando supremo da Família!');
        checkAndUnlockAchievements(state);
        return { nextState: state, message: `Golpe interno bem-sucedido! Você agora é o ${topRankLabel} da ${org.name}!`, success: true };
      }
      attr.saude = clamp(attr.saude - 30);
      attr.reputacao = clamp(attr.reputacao - 15);
      attr.lealdade = attr.reputacao;
      if (
        rollLethalRisk(
          state,
          0.32,
          `Executado pela guarda de ${org.leader} após golpe fracassado na ${org.name}.`,
          rng
        )
      ) {
        return { nextState: state, message: state.character.deathReason || 'Você foi executado após o golpe fracassar.', success: false };
      }
      addTimeline(state, 'organizacao', 'Disputa de Poder Fracassada', `Sua tentativa contra ${org.leader} falhou.`);
      return { nextState: state, message: `A disputa contra ${org.leader} falhou e custou sua saúde e confiança.`, success: false };
    }
    case 'eliminate_member': {
      if (!state.membership) {
        return { nextState: state, message: 'Você não integra nenhuma Família.', success: false };
      }
      const org = state.organizations.find((o) => o.id === state.membership?.orgId);
      if (!org) {
        return { nextState: state, message: 'Família não encontrada.', success: false };
      }
      const method = KILL_METHODS.find((m) => m.id === action.killMethod) || KILL_METHODS[0];
      if (method.cost > 0 && !spendFunds(state, method.cost)) {
        return {
          nextState: state,
          message: `O método "${method.label}" exige ${formatCurrency(method.cost)} para ser executado.`,
          success: false,
        };
      }

      const targetRankIdx = MAFIA_RANKS.indexOf(action.memberRank);
      const playerRankIdx = MAFIA_RANKS.indexOf(state.membership.rank);
      const targetRankLabel = getOrgRankLabel(action.memberRank, org.id);
      const isBossTarget = Boolean(action.isLeader) || action.memberRank === 'Chefe';

      // Apagar um membro da própria família é EXTREMAMENTE arriscado
      const baseChance = isBossTarget
        ? 0.14
        : targetRankIdx >= 4
        ? 0.20
        : targetRankIdx >= 3
        ? 0.24
        : targetRankIdx >= 2
        ? 0.30
        : 0.36;
      const rankEdge = (playerRankIdx - targetRankIdx) * 0.035;
      const scaledStatVal =
        method.scaleStat === 'inteligencia'
          ? attr.inteligencia
          : method.scaleStat === 'saude'
          ? attr.saude
          : attr.reputacao;
      const skillBonus = (scaledStatVal * 0.12 + attr.inteligencia * 0.06) / 100;
      const maxCap = isBossTarget ? 0.34 : targetRankIdx >= 3 ? 0.46 : 0.58;
      const successChance = Math.max(
        0.08,
        Math.min(maxCap, baseChance + rankEdge + skillBonus + method.successModifier)
      );

      if (rng() < successChance) {
        if (!state.eliminatedHierarchySlots) state.eliminatedHierarchySlots = {};
        state.eliminatedHierarchySlots[action.slotKey] =
          (state.eliminatedHierarchySlots[action.slotKey] ?? 0) + 1;

        if (action.relationshipId) {
          const npc = state.relationships.find((r) => r.id === action.relationshipId);
          if (npc) {
            npc.alive = false;
            npc.relation = 0;
          }
        }

        org.membersCount = Math.max(6, org.membersCount - 1);
        state.careerStats.crimesCommitted += 1;

        const baseSusp = isBossTarget ? 32 : 22;
        const suspGain = Math.max(12, baseSusp + method.suspicionModifier);
        state.police.suspicion = clampSuspicion(state.police.suspicion + suspGain, state.police.fugitive);

        if (isBossTarget) {
          const topRankLabel = getOrgRankLabel('Chefe', org.id);
          const consLabel = getOrgRankLabel('Conselheiro', org.id);
          attr.saude = clamp(attr.saude - (method.id === 'veneno' || method.id === 'freios' ? 4 : 14));

          if (state.membership.rank === 'Conselheiro') {
            org.leader = `${state.character.firstName} ${state.character.lastName}`.trim();
            org.leaderAvatar = { ...state.character.avatar };
            state.membership.rank = 'Chefe';
            syncClothingReputation(state);
        syncClothingReputation(state);
            gainReputation(state, 10);
            attr.lealdade = attr.reputacao;
            addTimeline(
              state,
              'organizacao',
              `Golpe Fatal (${method.label}): ${action.memberName}`,
              `${action.memberName} (${targetRankLabel}) foi ${method.pastTenseVerb} e você, como ${consLabel}, assumiu o posto de ${topRankLabel} da ${org.name}.`,
              `+10 Reputação · +${suspGain} Suspeita`
            );
            checkAndUnlockAchievements(state);
            return {
              nextState: state,
              message: `${action.memberName} foi ${method.pastTenseVerb}! Como ${consLabel}, você assumiu como ${topRankLabel} da ${org.name}.`,
              success: true,
            };
          }

          // When a non-Consigliere kills the Don, the family's single Consigliere assumes leadership.
          const consigliere = getOrgHierarchyMembers(state, org, 'Conselheiro').find((m) => !m.isPlayer);
          const successorName = consigliere?.name || `${consLabel} da ${org.name}`;
          if (consigliere) {
            org.leader = consigliere.name;
            org.leaderAvatar = { ...consigliere.avatar };
            if (!state.eliminatedHierarchySlots) state.eliminatedHierarchySlots = {};
            state.eliminatedHierarchySlots[consigliere.slotKey] =
              (state.eliminatedHierarchySlots[consigliere.slotKey] ?? 0) + 1;
            if (consigliere.relationshipId) {
              const relNpc = state.relationships.find((r) => r.id === consigliere.relationshipId);
              if (relNpc) {
                relNpc.mafiaRank = 'Chefe';
                relNpc.profession = `${topRankLabel} ${formatOrgPreposition(org.name)}`;
              }
            }
          }
          gainReputation(state, 12);
          attr.lealdade = attr.reputacao;
          addTimeline(
            state,
            'organizacao',
            `Golpe Fatal (${method.label}): ${action.memberName}`,
            `${action.memberName} (${targetRankLabel}) foi ${method.pastTenseVerb}. Seguindo a hierarquia, o ${consLabel} ${successorName} assumiu como novo ${topRankLabel} da ${org.name}.`,
            `+12 Reputação · +${suspGain} Suspeita`
          );
          checkAndUnlockAchievements(state);
          return {
            nextState: state,
            message: `${action.memberName} foi ${method.pastTenseVerb}! O ${consLabel} ${successorName} assumiu como ${topRankLabel} da ${org.name}.`,
            success: true,
          };
        }

        // Mesmo quando dá certo, matar alguém da própria família pode levantar suspeita interna
        const exposedToFamily = rng() < (method.stealthLabel === 'Alto Sigilo' ? 0.25 : 0.45);
        if (exposedToFamily) {
          attr.reputacao = clamp(attr.reputacao - 18);
          attr.lealdade = attr.reputacao;
          attr.saude = clamp(attr.saude - 18);
          addTimeline(
            state,
            'organizacao',
            `Execução Interna Suspeita (${method.label}): ${action.memberName}`,
            `${action.memberName} (${targetRankLabel}) foi ${method.pastTenseVerb}, mas oficiais da ${org.name} desconfiaram da sua participação e você sofreu represálias.`,
            `-18 Reputação · -18 Saúde · +${suspGain} Suspeita`
          );
          return {
            nextState: state,
            message: `${action.memberName} foi ${method.pastTenseVerb}, mas a cúpula da ${org.name} suspeitou de você (-18 Reputação, -18 Saúde, +${suspGain} Suspeita).`,
            success: true,
          };
        }

        gainReputation(state, 6);
        attr.lealdade = attr.reputacao;
        addTimeline(
          state,
          'organizacao',
          `Queima de Arquivo (${method.label}): ${action.memberName}`,
          `${action.memberName} (${targetRankLabel}) foi ${method.pastTenseVerb} dentro da ${org.name}.`,
          `+6 Reputação · +${suspGain} Suspeita`
        );
        return {
          nextState: state,
          message: `${action.memberName} (${targetRankLabel}) foi ${method.pastTenseVerb}. A vaga foi redistribuída na hierarquia (+${suspGain} Suspeita).`,
          success: true,
        };
      }

      // ATENTADO FRACASSADO — emboscada fatal garantida por traição!
      const deathReason = `Emboscado e morto por traição pela ${org.name} após falhar na tentativa de ${method.label.toLowerCase()} ${action.memberName} (${targetRankLabel}).`;
      attr.saude = 0;
      attr.felicidade = 0;
      attr.reputacao = clamp(attr.reputacao - (isBossTarget ? 34 : 24));
      attr.lealdade = attr.reputacao;
      state.character.alive = false;
      state.character.deathReason = deathReason;
      addTimeline(
        state,
        'organizacao',
        'Emboscado e Morto por Traição',
        `${action.memberName} (${targetRankLabel}) escapou da tentativa de ${method.label.toLowerCase()}. A ${org.name} cercou você em uma emboscada fatal e encerrou sua vida por traição.`,
        'Traição Fatal'
      );
      return {
        nextState: state,
        message: deathReason,
        success: false,
      };
    }
    case 'rename_org': {
      if (!state.membership) {
        return { nextState: state, message: 'Você não integra nenhuma Família.', success: false };
      }
      const org = state.organizations.find((o) => o.id === state.membership?.orgId);
      if (!org) {
        return { nextState: state, message: 'Família não encontrada.', success: false };
      }
      const topRankLabel = getOrgRankLabel('Chefe', org.id);
      if (state.membership.rank !== 'Chefe') {
        return {
          nextState: state,
          message: `Apenas o ${topRankLabel} pode alterar o nome da Família.`,
          success: false,
        };
      }
      const cleaned = (action.newName || '').replace(/\s+/g, ' ').trim();
      if (cleaned.length < 3 || cleaned.length > 36) {
        return {
          nextState: state,
          message: 'O nome da Família deve ter entre 3 e 36 caracteres.',
          success: false,
        };
      }
      const duplicate = state.organizations.some(
        (o) => o.id !== org.id && o.name.trim().toLowerCase() === cleaned.toLowerCase()
      );
      if (duplicate) {
        return {
          nextState: state,
          message: 'Já existe outra Família com esse nome na cidade.',
          success: false,
        };
      }
      if (org.name === cleaned) {
        return {
          nextState: state,
          message: `A Família já se chama ${cleaned}.`,
          success: false,
        };
      }
      const oldName = org.name;
      org.name = cleaned;
      for (const rel of state.relationships) {
        if (rel.orgId === org.id && rel.profession.includes(oldName)) {
          rel.profession = rel.profession.replace(oldName, cleaned);
        }
      }
      addTimeline(
        state,
        'organizacao',
        'Nova Identidade da Família',
        `Como ${topRankLabel}, você rebatizou ${oldName} para ${cleaned}.`
      );
      return {
        nextState: state,
        message: `Família renomeada de ${oldName} para ${cleaned}!`,
        success: true,
      };
    }
  }
}

export function performBusinessAction(
  prevState: GameState,
  action:
    | { type: 'buy'; category: BusinessCategory; customName?: string; nomineeName?: string }
    | { type: 'hire_staff'; bizId: string }
    | { type: 'fire_staff'; bizId: string }
    | { type: 'upgrade'; bizId: string }
    | { type: 'toggle_illicit'; bizId: string }
    | { type: 'hire_accountant'; bizId: string; tier: AccountantTier }
    | { type: 'set_accountant_benefits'; bizId: string; benefitsLevel: AccountantBenefitsLevel }
    | { type: 'raise_accountant_salary'; bizId: string }
    | { type: 'bonus_accountant'; bizId: string }
    | { type: 'fire_accountant'; bizId: string }
    | { type: 'repair'; bizId: string }
    | { type: 'sell'; bizId: string },
  rng: () => number = Math.random
): { nextState: GameState; message: string; success: boolean } {
  const state = cloneState(prevState);
  if (!state.character.alive || state.character.age < 18) {
    return { nextState: state, message: 'Apenas adultos vivos (a partir de 18 anos) podem administrar negócios.', success: false };
  }
  if (state.police.imprisoned) {
    return { nextState: state, message: 'Acesso bloqueado: você não pode gerenciar, comprar ou vender negócios enquanto estiver preso.', success: false };
  }

  switch (action.type) {
    case 'buy': {
      // Enforce 1x per category rule
      if (state.businesses.some((b) => b.category === action.category)) {
        return {
          nextState: state,
          message: `Você já possui 1 ${action.category}. Só é permitido um negócio de cada ramo.`,
          success: false,
        };
      }
      const tpl = BUSINESS_TEMPLATES.find((t) => t.category === action.category);
      if (!tpl) return { nextState: state, message: 'Categoria inválida.', success: false };

      let totalPrice = tpl.purchasePrice;
      let nomineeName: string | undefined;
      if (state.police.fugitive) {
        const cleanedNominee = action.nomineeName?.trim();
        if (!cleanedNominee) {
          return {
            nextState: state,
            message: 'Você está foragido! Escolha um laranja para registrar a titularidade desta empresa.',
            success: false,
          };
        }
        nomineeName = cleanedNominee;
        totalPrice = Math.round(tpl.purchasePrice * (1 + NOMINEE_FEE_RATE));
      }

      if (!spendFunds(state, totalPrice)) {
        return {
          nextState: state,
          message: `Capital insuficiente (${formatCurrency(totalPrice)} necessários${nomineeName ? ' com taxa de laranja' : ''}).`,
          success: false,
        };
      }
      const name =
        action.customName?.trim() ||
        tpl.defaultNames[state.businesses.length % tpl.defaultNames.length];
      const biz: Business = {
        id: uid('biz', rng),
        name,
        category: tpl.category,
        purchasePrice: tpl.purchasePrice,
        value: Math.round(tpl.purchasePrice * 0.9),
        baseRevenue: tpl.baseRevenue,
        baseExpense: tpl.baseExpense,
        staffCount: Math.max(2, Math.floor(tpl.maxStaff * 0.35)),
        maxStaff: tpl.maxStaff,
        level: 1,
        illicitFront: false,
        illicitOperationName: tpl.illicitOperationName,
        condition: 100,
        yearsOwned: 0,
        accountant: null,
        nomineeName,
      };
      state.businesses.push(biz);
      state.careerStats.businessesBought += 1;
      markMonthlyActivity(state, 'boostedReputation');
      addTimeline(
        state,
        'negocios',
        `Aquisição: ${name}`,
        `Você comprou ${name} (${tpl.category}) por ${formatCurrency(totalPrice)}${nomineeName ? ` em nome do laranja ${nomineeName}` : ''}.`
      );
      checkAndUnlockAchievements(state);
      return {
        nextState: state,
        message: nomineeName ? `${name} adquirido em nome do laranja ${nomineeName}!` : `Você adquiriu ${name}!`,
        success: true,
      };
    }
    case 'hire_staff': {
      const biz = state.businesses.find((b) => b.id === action.bizId);
      if (!biz) return { nextState: state, message: 'Negócio não encontrado.', success: false };
      if (biz.staffCount >= biz.maxStaff) return { nextState: state, message: 'Capacidade máxima de equipe atingida.', success: false };
      biz.staffCount += 1;
      return { nextState: state, message: `Novo funcionário contratado em ${biz.name}.`, success: true };
    }
    case 'fire_staff': {
      const biz = state.businesses.find((b) => b.id === action.bizId);
      if (!biz || biz.staffCount <= 1) return { nextState: state, message: 'Equipe mínima necessária.', success: false };
      biz.staffCount -= 1;
      return { nextState: state, message: `Equipe reduzida em ${biz.name}.`, success: true };
    }
    case 'upgrade': {
      const biz = state.businesses.find((b) => b.id === action.bizId);
      if (!biz) return { nextState: state, message: 'Negócio não encontrado.', success: false };
      if (biz.level >= 5) return { nextState: state, message: 'Estabelecimento já está no nível máximo (5).', success: false };
      const cost = Math.round(biz.purchasePrice * 0.4 * biz.level);
      if (!spendFunds(state, cost)) {
        return { nextState: state, message: `São necessários ${formatCurrency(cost)} para expandir.`, success: false };
      }
      biz.level += 1;
      biz.value += Math.round(cost * 0.85);
      biz.maxStaff += 4;
      markMonthlyActivity(state, 'boostedReputation');
      addTimeline(state, 'negocios', `Expansão: ${biz.name}`, `Nível elevado para ${biz.level}.`);
      return { nextState: state, message: `${biz.name} expandido para o Nível ${biz.level}!`, success: true };
    }
    case 'hire_accountant': {
      const biz = state.businesses.find((b) => b.id === action.bizId);
      if (!biz) return { nextState: state, message: 'Negócio não encontrado.', success: false };
      const tierDef = ACCOUNTANT_TIERS[action.tier];
      if (!tierDef) return { nextState: state, message: 'Nível de contador inválido.', success: false };
      if (!spendFunds(state, tierDef.hiringFee)) {
        return { nextState: state, message: `Taxa de contratação insuficiente (${formatCurrency(tierDef.hiringFee)}).`, success: false };
      }
      const g: 'M' | 'F' = rng() > 0.5 ? 'F' : 'M';
      const accName = `${g === 'F' ? FEMALE_NAMES[Math.floor(rng() * FEMALE_NAMES.length)] : MALE_NAMES[Math.floor(rng() * MALE_NAMES.length)]} ${LAST_NAMES[Math.floor(rng() * LAST_NAMES.length)]}`;
      biz.accountant = {
        id: uid('acc', rng),
        name: accName,
        tier: action.tier,
        monthlySalary: tierDef.monthlySalary,
        benefitsLevel: 1,
        loyalty: tierDef.initialLoyalty,
        competence: tierDef.competence,
        avatar: generateNpcAvatar(g, rng),
      };
      addTimeline(
        state,
        'negocios',
        `Contador Contratado: ${biz.name}`,
        `${accName} (${tierDef.label}) assumiu a contabilidade de ${biz.name}.`
      );
      return {
        nextState: state,
        message: `${accName} (${tierDef.label}) contratado em ${biz.name}! Agora você pode ativar Lavar Dinheiro.`,
        success: true,
      };
    }
    case 'set_accountant_benefits': {
      const biz = state.businesses.find((b) => b.id === action.bizId);
      if (!biz || !biz.accountant) return { nextState: state, message: 'Contrate um contador primeiro.', success: false };
      if (biz.accountant.benefitsLevel === action.benefitsLevel) {
        return { nextState: state, message: 'Este pacote de benefícios já está ativo.', success: false };
      }
      const prev = biz.accountant.benefitsLevel;
      biz.accountant.benefitsLevel = action.benefitsLevel;
      biz.accountant.loyalty = clamp(biz.accountant.loyalty + (action.benefitsLevel > prev ? 8 : -10));
      const ben = ACCOUNTANT_BENEFITS[action.benefitsLevel];
      return {
        nextState: state,
        message: `Benefícios de ${biz.accountant.name} alterados para ${ben.label} (Confiança: ${biz.accountant.loyalty}%).`,
        success: true,
      };
    }
    case 'raise_accountant_salary': {
      const biz = state.businesses.find((b) => b.id === action.bizId);
      if (!biz || !biz.accountant) return { nextState: state, message: 'Contrate um contador primeiro.', success: false };
      if (biz.accountant.loyalty >= 100) {
        return { nextState: state, message: `A confiança de ${biz.accountant.name} já está em 100%.`, success: false };
      }
      biz.accountant.monthlySalary = Math.round(biz.accountant.monthlySalary * 1.15);
      biz.accountant.loyalty = clamp(biz.accountant.loyalty + 14);
      return {
        nextState: state,
        message: `Salário de ${biz.accountant.name} reajustado para ${formatCurrency(biz.accountant.monthlySalary)}/rodada (+14 Confiança).`,
        success: true,
      };
    }
    case 'bonus_accountant': {
      const biz = state.businesses.find((b) => b.id === action.bizId);
      if (!biz || !biz.accountant) return { nextState: state, message: 'Contrate um contador primeiro.', success: false };
      if (biz.accountant.loyalty >= 100) {
        return { nextState: state, message: `A confiança de ${biz.accountant.name} já está em 100%.`, success: false };
      }
      const bonusCost = biz.accountant.monthlySalary;
      if (!spendFunds(state, bonusCost)) {
        return { nextState: state, message: `Bônus exige ${formatCurrency(bonusCost)}.`, success: false };
      }
      biz.accountant.loyalty = clamp(biz.accountant.loyalty + 16);
      return {
        nextState: state,
        message: `Bônus de ${formatCurrency(bonusCost)} pago a ${biz.accountant.name} (Confiança: ${biz.accountant.loyalty}%).`,
        success: true,
      };
    }
    case 'fire_accountant': {
      const biz = state.businesses.find((b) => b.id === action.bizId);
      if (!biz || !biz.accountant) return { nextState: state, message: 'Não há contador neste negócio.', success: false };
      const oldName = biz.accountant.name;
      biz.accountant = null;
      if (biz.illicitFront) {
        biz.illicitFront = false;
      }
      return {
        nextState: state,
        message: `${oldName} foi demitido de ${biz.name}. Operação de Lavar Dinheiro desativada por segurança.`,
        success: true,
      };
    }
    case 'toggle_illicit': {
      const biz = state.businesses.find((b) => b.id === action.bizId);
      if (!biz) return { nextState: state, message: 'Negócio não encontrado.', success: false };
      if (!biz.illicitFront && !biz.accountant) {
        return {
          nextState: state,
          message: 'Para ativar Lavar Dinheiro, contrate primeiro um contador para justificar a renda maior.',
          success: false,
        };
      }
      biz.illicitFront = !biz.illicitFront;
      return {
        nextState: state,
        message: biz.illicitFront
          ? `Lavar Dinheiro ativado em ${biz.name} (+55% receita). Mantenha a confiança do contador alta contra o fisco de New Nort!`
          : `Lavar Dinheiro desativado em ${biz.name}.`,
        success: true,
      };
    }
    case 'repair': {
      const biz = state.businesses.find((b) => b.id === action.bizId);
      if (!biz) return { nextState: state, message: 'Negócio não encontrado.', success: false };
      if (biz.condition >= 100) return { nextState: state, message: 'O estabelecimento já está em 100% de condição.', success: false };
      const cost = Math.round((100 - biz.condition) * 120);
      if (!spendFunds(state, cost)) {
        return { nextState: state, message: `Custo de reforma: ${formatCurrency(cost)}.`, success: false };
      }
      biz.condition = 100;
      return { nextState: state, message: `${biz.name} reformado para 100% de condição.`, success: true };
    }
    case 'sell': {
      const idx = state.businesses.findIndex((b) => b.id === action.bizId);
      if (idx === -1) return { nextState: state, message: 'Negócio não encontrado.', success: false };
      const biz = state.businesses[idx];
      const profitAboveCost = Math.max(0, biz.value - biz.purchasePrice);
      const cut = profitAboveCost > 0 ? applyMafiaProfitCut(state, profitAboveCost) : { netProfit: 0, tribute: 0 };
      const finalReceived = biz.value - cut.tribute;
      state.finances.cash += finalReceived;
      state.businesses.splice(idx, 1);
      state.careerStats.businessesSold += 1;
      const tributeNote = cut.tribute > 0 ? ` (Tributo da máfia sobre lucro: -${formatCurrency(cut.tribute)})` : '';
      addTimeline(
        state,
        'negocios',
        `Venda: ${biz.name}`,
        `Você vendeu ${biz.name} por ${formatCurrency(finalReceived)} líquidos em dinheiro vivo${tributeNote}.`
      );
      return {
        nextState: state,
        message: `${biz.name} vendido por ${formatCurrency(finalReceived)} (dinheiro vivo)${tributeNote}!`,
        success: true,
      };
    }
  }
}

export function performFinanceAction(
  prevState: GameState,
  action:
    | { type: 'deposit'; amount: number }
    | { type: 'withdraw'; amount: number }
    | { type: 'take_loan'; amount: number; years: number }
    | { type: 'pay_debt'; debtId: string; allowCash?: boolean }
    | { type: 'buy_property'; propertyIndex: number; nomineeName?: string }
    | { type: 'sell_property'; propertyId: string }
    | { type: 'toggle_property_rent'; propertyId: string }
    | { type: 'rent_property'; propertyIndex: number }
    | { type: 'return_rented_property'; propertyId: string }
    | { type: 'repair_property'; propertyId: string }
    | { type: 'buy_vehicle'; vehicleIndex: number; garagePropertyId?: string }
    | { type: 'sell_vehicle'; vehicleId: string }
    | { type: 'rent_vehicle'; vehicleIndex: number; garagePropertyId?: string }
    | { type: 'return_rented_vehicle'; vehicleId: string }
    | { type: 'repair_vehicle'; vehicleId: string }
    | { type: 'move_vehicle_garage'; vehicleId: string; targetPropertyId: string }
    | { type: 'invest'; catalogId: string; amount: number }
    | { type: 'liquidate_investment'; holdingId: string }
    | { type: 'buy_clothing'; clothingId: string }
    | { type: 'equip_clothing'; outfitId: AvatarOutfit }
    | { type: 'set_lifestyle_plan'; category: 'food' | 'gym' | 'health'; planId: string }
): { nextState: GameState; message: string; success: boolean } {
  const state = cloneState(prevState);
  if (!state.character.alive) return { nextState: state, message: 'Personagem falecido.', success: false };
  if (state.police.imprisoned) {
    return {
      nextState: state,
      message: 'Acesso bloqueado: operações financeiras, compras, vendas e investimentos são proibidos na prisão.',
      success: false,
    };
  }

  const currentYear = getCurrentYear(state.character);

  switch (action.type) {
    case 'deposit': {
      if (state.police.fugitive) {
        return {
          nextState: state,
          message: 'Direitos suspensos: foragidos não podem depositar dinheiro no banco. Entregue-se à polícia para regularizar sua situação.',
          success: false,
        };
      }
      const amt = Number.isFinite(action.amount)
        ? Math.min(Math.max(0, state.finances.cash), Math.max(0, Math.round(action.amount)))
        : 0;
      if (amt <= 0) return { nextState: state, message: 'Dinheiro vivo insuficiente para depósito.', success: false };
      state.finances.cash -= amt;
      state.finances.bankBalance += amt;
      return { nextState: state, message: `Depositado ${formatCurrency(amt)} na conta bancária.`, success: true };
    }
    case 'withdraw': {
      const amt = Number.isFinite(action.amount)
        ? Math.min(Math.max(0, state.finances.bankBalance), Math.max(0, Math.round(action.amount)))
        : 0;
      if (amt <= 0) return { nextState: state, message: 'Saldo bancário insuficiente para saque.', success: false };
      state.finances.bankBalance -= amt;
      state.finances.cash += amt;
      return { nextState: state, message: `Sacado ${formatCurrency(amt)} para dinheiro vivo.`, success: true };
    }
    case 'take_loan': {
      if (state.police.fugitive) {
        return { nextState: state, message: 'Foragidos têm direitos civis suspensos e não podem contrair empréstimos bancários.', success: false };
      }
      if (state.character.age < 18) {
        return { nextState: state, message: 'Empréstimos bancários exigem idade mínima de 18 anos.', success: false };
      }
      if (state.finances.debts.length >= 4) {
        return { nextState: state, message: 'Limite de crédito atingido (máximo de 4 empréstimos ativos). Quite um antes de pedir outro.', success: false };
      }
      const rawAmt = Math.round(action.amount);
      const lifestyle = calculateLifestyleStatus(state);
      const maxLoan = Math.round(500000 * lifestyle.loanLimitMultiplier);
      if (!Number.isFinite(rawAmt) || rawAmt < 1000 || rawAmt > maxLoan) {
        return { nextState: state, message: `O valor do empréstimo deve estar entre $1.000 e ${formatCurrency(maxLoan)}.`, success: false };
      }
      const loanYears = Math.max(2, action.years);
      const monthlyInstallment = Math.round((rawAmt / loanYears + rawAmt * ABUSIVE_LOAN_INTEREST_RATE) / 12);
      const jobMonthly = state.character.job && !state.police.imprisoned ? state.character.job.salary / 12 : 0;
      const stipendMonthly = state.membership
        ? (state.police.imprisoned ? RANK_REQUIREMENTS[state.membership.rank].stipend * 0.35 : RANK_REQUIREMENTS[state.membership.rank].stipend) / 12
        : 0;
      const bizMonthly = state.businesses.reduce((s, b) => {
        const m = calculateBusinessAnnual(b);
        return s + (m.revenue - m.expense) / 12;
      }, 0);
      const rentMonthly = state.finances.properties
        .filter((p) => p.forRent && !p.rentedFromStore)
        .reduce((s, p) => s + propertyRentIncomePerRound(p), 0);
      const territoryMonthly = state.territories
        .filter((t) => t.playerControl >= 50)
        .reduce((s, t) => s + (t.potentialIncome * (t.playerControl / 100) * 0.26) / 12, 0);
      const monthlyIncome = Math.round(jobMonthly + stipendMonthly + bizMonthly + rentMonthly + territoryMonthly);

      if (monthlyIncome <= monthlyInstallment) {
        return {
          nextState: state,
          message: `Empréstimo negado pelo banco! Sua renda por rodada (${formatCurrency(monthlyIncome)}) precisa ser maior que a parcela (${formatCurrency(monthlyInstallment)}).`,
          success: false,
        };
      }

      state.finances.bankBalance += rawAmt;
      state.finances.debts.push({
        id: uid('debt'),
        creditor: 'Banco Metropolitano',
        principal: rawAmt,
        interestRate: ABUSIVE_LOAN_INTEREST_RATE,
        yearsLeft: loanYears,
        monthsLeft: loanYears * 12,
        createdYear: currentYear,
        createdMonth: state.character.currentMonth,
      });
      addTimeline(
        state,
        'financas',
        'Empréstimo Bancário (Juros Abusivos)',
        `Você tomou empréstimo de ${formatCurrency(rawAmt)} com juros abusivos de ${((ABUSIVE_LOAN_INTEREST_RATE / 12) * 100).toFixed(1).replace('.', ',')}% por rodada (parcela estimada ${formatCurrency(monthlyInstallment)} por rodada).`
      );
      return {
        nextState: state,
        message: `Empréstimo de ${formatCurrency(rawAmt)} liberado com juros abusivos (${((ABUSIVE_LOAN_INTEREST_RATE / 12) * 100).toFixed(1).replace('.', ',')}% por rodada · parcela ${formatCurrency(monthlyInstallment)} por rodada)!`,
        success: true,
      };
    }
    case 'pay_debt': {
      const idx = state.finances.debts.findIndex((d) => d.id === action.debtId);
      if (idx === -1) return { nextState: state, message: 'Dívida não encontrada.', success: false };
      const debt = state.finances.debts[idx];
      if (state.finances.bankBalance >= debt.principal) {
        state.finances.bankBalance -= debt.principal;
        state.finances.debts.splice(idx, 1);
        return { nextState: state, message: `Dívida quitada via conta bancária (${formatCurrency(debt.principal)})!`, success: true };
      }
      if (action.allowCash && Math.max(0, state.finances.bankBalance) + state.finances.cash >= debt.principal) {
        const fromBank = Math.max(0, state.finances.bankBalance);
        const fromCash = debt.principal - fromBank;
        state.finances.bankBalance -= fromBank;
        state.finances.cash -= fromCash;
        state.finances.debts.splice(idx, 1);
        return {
          nextState: state,
          message:
            fromBank > 0
              ? `Dívida quitada (${formatCurrency(fromBank)} da conta + ${formatCurrency(fromCash)} em dinheiro vivo)!`
              : `Dívida quitada com dinheiro vivo (${formatCurrency(debt.principal)})!`,
          success: true,
        };
      }
      return {
        nextState: state,
        message: action.allowCash
          ? `Saldo insuficiente (banco + dinheiro vivo) para quitar a dívida (${formatCurrency(debt.principal)}).`
          : `Saldo bancário insuficiente para quitar a dívida (${formatCurrency(debt.principal)}). Deposite o valor na conta bancária primeiro.`,
        success: false,
      };
    }
    case 'buy_property': {
      if (state.character.age < 18) return { nextState: state, message: 'Compra de imóveis disponível a partir dos 18 anos.', success: false };
      const tpl = PROPERTY_CATALOG[action.propertyIndex];
      if (!tpl) return { nextState: state, message: 'Imóvel inválido.', success: false };
      if (state.finances.properties.some((p) => p.variantId === tpl.variantId)) {
        return { nextState: state, message: `Você já possui ${tpl.name}. Não é possível comprar a mesma casa duas vezes.`, success: false };
      }
      let totalCost = tpl.value;
      let nomineeName: string | undefined;
      if (state.police.fugitive) {
        const cleanedNominee = action.nomineeName?.trim();
        if (!cleanedNominee) {
          return {
            nextState: state,
            message: 'Você está foragido! Escolha um laranja para receber a escritura deste imóvel.',
            success: false,
          };
        }
        nomineeName = cleanedNominee;
        totalCost = Math.round(tpl.value * (1 + NOMINEE_FEE_RATE));
      }

      if (!spendFunds(state, totalCost)) {
        return {
          nextState: state,
          message: `Capital insuficiente (${formatCurrency(totalCost)}${nomineeName ? ' com taxa de laranja' : ''}).`,
          success: false,
        };
      }
      state.finances.properties.push({
        id: uid('prop'),
        variantId: tpl.variantId,
        agencyId: tpl.agencyId,
        name: tpl.name,
        type: tpl.type,
        yearBuilt: tpl.yearBuilt,
        eraMinYear: tpl.eraMinYear,
        condition: 100,
        forRent: false,
        rentToggledThisMonth: false,
        garageCapacity: tpl.garageCapacity,
        nomineeName,
        styleDesc: tpl.styleDesc,
        value: tpl.value,
        annualUpkeep: tpl.annualUpkeep,
        annualRentIncome: tpl.annualRentIncome,
        image: tpl.image,
      });
      const propQuality = getPropertyPurchaseQualityGains(tpl.value);
      state.character.attributes.saude = clamp(state.character.attributes.saude + propQuality.saudeGain);
      state.character.attributes.felicidade = clamp(
        state.character.attributes.felicidade + propQuality.felicidadeGain
      );
      markMonthlyActivity(state, 'trainedHealth');
      markMonthlyActivity(state, 'hadLeisureOrSocial');
      addTimeline(
        state,
        'financas',
        `Compra de Imóvel: ${tpl.name}`,
        `Adquirido por ${formatCurrency(totalCost)} (${tpl.garageCapacity} vaga(s) · Qualidade ${propQuality.qualityLabel}: +${propQuality.saudeGain} Saúde, +${propQuality.felicidadeGain} Felicidade)${nomineeName ? ` · Laranja: ${nomineeName}` : ''}.`
      );
      return {
        nextState: state,
        message: nomineeName
          ? `${tpl.name} registrado no nome do laranja ${nomineeName} (+${propQuality.saudeGain} Saúde · +${propQuality.felicidadeGain} Felicidade)!`
          : `${tpl.name} adicionado ao patrimônio (+${propQuality.saudeGain} Saúde · +${propQuality.felicidadeGain} Felicidade)!`,
        success: true,
      };
    }
    case 'toggle_property_rent': {
      const prop = state.finances.properties.find((p) => p.id === action.propertyId);
      if (!prop) return { nextState: state, message: 'Imóvel não encontrado.', success: false };
      if (prop.rentedFromStore) {
        return {
          nextState: state,
          message: `${prop.name} é um imóvel alugado na loja e não pode ser colocado para aluguel. Devolva o imóvel para encerrar o contrato.`,
          success: false,
        };
      }
      if (prop.forRent && prop.rentPlacedStep === (state.fortnightsElapsed || 0)) {
        return {
          nextState: state,
          message: `${prop.name} foi colocado para aluguel nesta rodada. Tirar do aluguel ou vender só fica disponível na próxima rodada.`,
          success: false,
        };
      }
      if (prop.rentToggledThisMonth) {
        return {
          nextState: state,
          message: `O status de aluguel de ${prop.name} só pode ser alterado 1 vez por rodada. Avance para a próxima rodada para alterar novamente.`,
          success: false,
        };
      }
      if (!prop.forRent) {
        const parkedCount = getPropertyGarageOccupancy(state, prop.id);
        if (parkedCount > 0) {
          return {
            nextState: state,
            message: `Não é possível alugar ${prop.name}: existem ${parkedCount} ${parkedCount === 1 ? 'veículo estacionado' : 'veículos estacionados'} na garagem. Remova ou venda ${parkedCount === 1 ? 'o veículo' : 'os veículos'} antes de alugar.`,
            success: false,
          };
        }
      }
      prop.forRent = !prop.forRent;
      prop.rentToggledThisMonth = true;
      prop.rentPlacedStep = prop.forRent ? state.fortnightsElapsed || 0 : undefined;
      return {
        nextState: state,
        message: prop.forRent
          ? `${prop.name} colocado para aluguel (+${formatCurrency(propertyRentIncomePerRound(prop))} por rodada).`
          : `${prop.name} retirado do aluguel (uso próprio).`,
        success: true,
      };
    }
    case 'rent_property': {
      if (state.police.fugitive) {
        return { nextState: state, message: 'Foragidos têm direitos civis suspensos e não podem assinar contrato de aluguel de imóvel.', success: false };
      }
      if (state.character.age < 18) return { nextState: state, message: 'Aluguel de imóveis disponível somente na maioridade.', success: false };
      const tpl = PROPERTY_CATALOG[action.propertyIndex];
      if (!tpl) return { nextState: state, message: 'Imóvel inválido.', success: false };
      if (state.finances.properties.some((p) => p.variantId === tpl.variantId)) {
        return { nextState: state, message: `Você já possui ${tpl.name}. Não é possível alugar a mesma casa.`, success: false };
      }
      const rentCost = rentalCostPerRound(tpl.value);
      if (Math.max(0, state.finances.cash) + Math.max(0, state.finances.bankBalance) < rentCost) {
        return {
          nextState: state,
          message: `Saldo insuficiente para o aluguel de ${tpl.name} (${formatCurrency(rentCost)} por rodada).`,
          success: false,
        };
      }
      state.finances.properties.push({
        id: uid('prop'),
        variantId: tpl.variantId,
        agencyId: tpl.agencyId,
        name: tpl.name,
        type: tpl.type,
        yearBuilt: tpl.yearBuilt,
        eraMinYear: tpl.eraMinYear,
        condition: 100,
        forRent: false,
        rentToggledThisMonth: false,
        rentedFromStore: true,
        rentalCostPerRound: rentCost,
        rentalStartedStep: state.fortnightsElapsed || 0,
        garageCapacity: tpl.garageCapacity,
        styleDesc: tpl.styleDesc,
        value: tpl.value,
        annualUpkeep: tpl.annualUpkeep,
        annualRentIncome: tpl.annualRentIncome,
        image: tpl.image,
      });
      addTimeline(
        state,
        'financas',
        `Imóvel Alugado: ${tpl.name}`,
        `Contrato de aluguel firmado por ${formatCurrency(rentCost)} por rodada, cobrado a cada avanço de rodada.`
      );
      return {
        nextState: state,
        message: `${tpl.name} alugado por ${formatCurrency(rentCost)} por rodada. A cobrança acontece a cada avanço de rodada e o imóvel pode ser devolvido quando você quiser.`,
        success: true,
      };
    }
    case 'return_rented_property': {
      const idx = state.finances.properties.findIndex((p) => p.id === action.propertyId);
      if (idx === -1) return { nextState: state, message: 'Imóvel não encontrado.', success: false };
      const prop = state.finances.properties[idx];
      if (!prop.rentedFromStore) {
        return { nextState: state, message: `${prop.name} é um imóvel próprio e não pode ser devolvido.`, success: false };
      }
      const parked = getPropertyGarageOccupancy(state, prop.id);
      if (parked > 0) {
        return {
          nextState: state,
          message: `Há ${parked} ${parked === 1 ? 'veículo guardado' : 'veículos guardados'} na garagem de ${prop.name}. Retire ou devolva ${parked === 1 ? 'o veículo' : 'os veículos'} antes de devolver o imóvel.`,
          success: false,
        };
      }
      state.finances.properties.splice(idx, 1);
      addTimeline(state, 'financas', `Imóvel Devolvido: ${prop.name}`, 'Contrato de aluguel encerrado e imóvel devolvido à imobiliária.');
      return { nextState: state, message: `${prop.name} devolvido. O contrato de aluguel foi encerrado.`, success: true };
    }
    case 'repair_property': {
      const prop = state.finances.properties.find((p) => p.id === action.propertyId);
      if (!prop) return { nextState: state, message: 'Imóvel não encontrado.', success: false };
      if (prop.rentedFromStore) {
        return { nextState: state, message: `${prop.name} é um imóvel alugado na loja. A conservação é responsabilidade do proprietário.`, success: false };
      }
      if (prop.condition >= 100) return { nextState: state, message: 'O imóvel já está com 100% de conservação.', success: false };
      const cost = Math.max(500, Math.round(((100 - prop.condition) / 100) * prop.value * 0.12));
      if (!spendFunds(state, cost)) {
        return { nextState: state, message: `Reforma custa ${formatCurrency(cost)}.`, success: false };
      }
      prop.condition = 100;
      prop.value = Math.round(prop.value * 1.05);
      return { nextState: state, message: `${prop.name} reformado para 100% de condição!`, success: true };
    }
    case 'sell_property': {
      const idx = state.finances.properties.findIndex((p) => p.id === action.propertyId);
      if (idx === -1) return { nextState: state, message: 'Imóvel não encontrado.', success: false };
      const prop = state.finances.properties[idx];
      if (prop.rentedFromStore) {
        return {
          nextState: state,
          message: `${prop.name} é um imóvel alugado na loja e não pode ser vendido. Devolva o imóvel para encerrar o contrato.`,
          success: false,
        };
      }
      if (prop.forRent && prop.rentPlacedStep === (state.fortnightsElapsed || 0)) {
        return {
          nextState: state,
          message: `${prop.name} foi colocado para aluguel nesta rodada. Tirar do aluguel ou vender só fica disponível na próxima rodada.`,
          success: false,
        };
      }
      const parked = getPropertyGarageOccupancy(state, prop.id);
      if (parked > 0) {
        return {
          nextState: state,
          message: `Há ${parked} veículo(s) guardado(s) na garagem de ${prop.name}. Venda os veículos antes de vender o imóvel.`,
          success: false,
        };
      }
      const resaleVal = Math.round(prop.value * (0.55 + 0.45 * (prop.condition / 100)));
      state.finances.cash += resaleVal;
      state.finances.properties.splice(idx, 1);
      addTimeline(state, 'financas', `Venda de Imóvel: ${prop.name}`, `Vendido por ${formatCurrency(resaleVal)}.`);
      return { nextState: state, message: `${prop.name} vendido por ${formatCurrency(resaleVal)} em dinheiro vivo.`, success: true };
    }
    case 'buy_vehicle': {
      if (state.police.fugitive) {
        return {
          nextState: state,
          message: 'Foragidos têm direitos civis suspensos e não podem comprar veículos em concessionárias.',
          success: false,
        };
      }
      if (state.character.age < 18) return { nextState: state, message: 'Compra de veículos disponível a partir dos 18 anos.', success: false };
      if (state.finances.properties.length === 0) {
        return {
          nextState: state,
          message: 'Sem casa não tem garagem! Compre um imóvel primeiro no Mercado Imobiliário para guardar veículos.',
          success: false,
        };
      }
      const tpl = VEHICLE_CATALOG[action.vehicleIndex];
      if (!tpl) return { nextState: state, message: 'Veículo inválido.', success: false };
      const targetProp = action.garagePropertyId
        ? state.finances.properties.find((p) => p.id === action.garagePropertyId)
        : state.finances.properties.find(
            (p) => !p.forRent && getPropertyGarageOccupancy(state, p.id) < (p.garageCapacity || 1)
          );

      if (!targetProp) {
        const hasOnlyRentedWithSpace = state.finances.properties.some(
          (p) => p.forRent && getPropertyGarageOccupancy(state, p.id) < (p.garageCapacity || 1)
        );
        return {
          nextState: state,
          message: hasOnlyRentedWithSpace
            ? 'Imóveis colocados para aluguel não podem receber veículos novos! Retire um imóvel do aluguel ou consiga outra casa.'
            : 'Todas as suas garagens estão lotadas! Compre um imóvel com mais vagas ou venda um veículo.',
          success: false,
        };
      }
      if (targetProp.forRent) {
        return {
          nextState: state,
          message: `${targetProp.name} está colocado para aluguel e não pode receber veículos novos. Retire do aluguel ou escolha outra casa.`,
          success: false,
        };
      }
      const usedInTarget = getPropertyGarageOccupancy(state, targetProp.id);
      if (usedInTarget >= (targetProp.garageCapacity || 1)) {
        return {
          nextState: state,
          message: `A garagem de ${targetProp.name} está cheia (${usedInTarget}/${targetProp.garageCapacity} vagas). Escolha outra casa.`,
          success: false,
        };
      }

      if (!spendFunds(state, tpl.value)) {
        return { nextState: state, message: `Capital insuficiente (${formatCurrency(tpl.value)}).`, success: false };
      }
      state.finances.vehicles.push({
        id: uid('veh'),
        variantId: tpl.variantId,
        dealerId: tpl.dealerId,
        vehicleKind: tpl.vehicleKind,
        garagePropertyId: targetProp.id,
        name: tpl.name,
        category: tpl.category,
        yearBuilt: tpl.yearBuilt,
        eraMinYear: tpl.eraMinYear,
        monthsOwned: 0,
        condition: 100,
        irreparable: false,
        value: tpl.value,
        annualUpkeep: tpl.annualUpkeep,
        image: tpl.image,
      });
      const vehQuality = getVehiclePurchaseQualityGains(tpl.value);
      state.character.attributes.saude = clamp(state.character.attributes.saude + vehQuality.saudeGain);
      state.character.attributes.felicidade = clamp(
        state.character.attributes.felicidade + vehQuality.felicidadeGain
      );
      markMonthlyActivity(state, 'trainedHealth');
      markMonthlyActivity(state, 'hadLeisureOrSocial');
      addTimeline(
        state,
        'financas',
        `Veículo Adquirido: ${tpl.name}`,
        `Pago ${formatCurrency(tpl.value)} (Qualidade ${vehQuality.qualityLabel}: +${vehQuality.saudeGain} Saúde, +${vehQuality.felicidadeGain} Felicidade). Guardado na garagem de ${targetProp.name}.`
      );
      return {
        nextState: state,
        message: `${tpl.name} guardado na garagem de ${targetProp.name} (+${vehQuality.saudeGain} Saúde · +${vehQuality.felicidadeGain} Felicidade)!`,
        success: true,
      };
    }
    case 'repair_vehicle': {
      const veh = state.finances.vehicles.find((v) => v.id === action.vehicleId);
      if (!veh) return { nextState: state, message: 'Veículo não encontrado.', success: false };
      if (veh.rentedFromStore) {
        return { nextState: state, message: `${veh.name} é um veículo alugado na loja. A revisão é responsabilidade da locadora.`, success: false };
      }
      if (veh.irreparable) {
        return {
          nextState: state,
          message: `${veh.name} atingiu estado irreparável pelo desgaste do tempo e não pode mais ser consertado. Venda como sucata.`,
          success: false,
        };
      }
      if (veh.condition >= 100) return { nextState: state, message: 'O veículo já está com 100% de conservação.', success: false };
      const cost = Math.max(250, Math.round(((100 - veh.condition) / 100) * veh.value * 0.14));
      if (!spendFunds(state, cost)) {
        return { nextState: state, message: `Revisão custa ${formatCurrency(cost)}.`, success: false };
      }
      veh.condition = 100;
      return { nextState: state, message: `${veh.name} revisado para 100% de condição!`, success: true };
    }
    case 'sell_vehicle': {
      const idx = state.finances.vehicles.findIndex((v) => v.id === action.vehicleId);
      if (idx === -1) return { nextState: state, message: 'Veículo não encontrado.', success: false };
      const veh = state.finances.vehicles[idx];
      if (veh.rentedFromStore) {
        return {
          nextState: state,
          message: `${veh.name} é um veículo alugado na loja e não pode ser vendido. Devolva o veículo para encerrar o contrato.`,
          success: false,
        };
      }
      const resaleVal = veh.irreparable
        ? Math.max(400, Math.round(veh.value * 0.5))
        : Math.round(veh.value * (0.5 + 0.5 * (veh.condition / 100)));
      state.finances.cash += resaleVal;
      state.finances.vehicles.splice(idx, 1);
      return {
        nextState: state,
        message: veh.irreparable
          ? `${veh.name} vendido como sucata por ${formatCurrency(resaleVal)} (vaga liberada na garagem).`
          : `${veh.name} vendido por ${formatCurrency(resaleVal)} em dinheiro vivo.`,
        success: true,
      };
    }
    case 'rent_vehicle': {
      if (state.police.fugitive) {
        return { nextState: state, message: 'Foragidos têm direitos civis suspensos e não podem assinar contrato de aluguel de veículo.', success: false };
      }
      if (state.character.age < 18) return { nextState: state, message: 'Aluguel de veículos disponível somente na maioridade.', success: false };
      if (state.finances.properties.length === 0) {
        return {
          nextState: state,
          message: 'Sem casa não tem garagem! Compre ou alugue um imóvel primeiro para guardar veículos.',
          success: false,
        };
      }
      const tpl = VEHICLE_CATALOG[action.vehicleIndex];
      if (!tpl) return { nextState: state, message: 'Veículo inválido.', success: false };
      const targetProp = action.garagePropertyId
        ? state.finances.properties.find((p) => p.id === action.garagePropertyId)
        : state.finances.properties.find(
            (p) => !p.forRent && getPropertyGarageOccupancy(state, p.id) < (p.garageCapacity || 1)
          );
      if (!targetProp) {
        return {
          nextState: state,
          message: 'Todas as suas garagens estão lotadas ou colocadas para aluguel. Libere uma vaga antes de alugar um veículo.',
          success: false,
        };
      }
      if (targetProp.forRent) {
        return {
          nextState: state,
          message: `${targetProp.name} está colocado para aluguel e não pode receber veículos. Escolha outra garagem.`,
          success: false,
        };
      }
      const usedInTarget = getPropertyGarageOccupancy(state, targetProp.id);
      if (usedInTarget >= (targetProp.garageCapacity || 1)) {
        return {
          nextState: state,
          message: `A garagem de ${targetProp.name} está cheia (${usedInTarget}/${targetProp.garageCapacity} vagas). Escolha outra casa.`,
          success: false,
        };
      }
      const rentCost = rentalCostPerRound(tpl.value);
      if (Math.max(0, state.finances.cash) + Math.max(0, state.finances.bankBalance) < rentCost) {
        return {
          nextState: state,
          message: `Saldo insuficiente para o aluguel de ${tpl.name} (${formatCurrency(rentCost)} por rodada).`,
          success: false,
        };
      }
      state.finances.vehicles.push({
        id: uid('veh'),
        variantId: tpl.variantId,
        dealerId: tpl.dealerId,
        vehicleKind: tpl.vehicleKind,
        garagePropertyId: targetProp.id,
        name: tpl.name,
        category: tpl.category,
        yearBuilt: tpl.yearBuilt,
        eraMinYear: tpl.eraMinYear,
        monthsOwned: 0,
        condition: 100,
        irreparable: false,
        rentedFromStore: true,
        rentalCostPerRound: rentCost,
        rentalStartedStep: state.fortnightsElapsed || 0,
        value: tpl.value,
        annualUpkeep: tpl.annualUpkeep,
        image: tpl.image,
      });
      addTimeline(
        state,
        'financas',
        `Veículo Alugado: ${tpl.name}`,
        `Contrato de aluguel firmado por ${formatCurrency(rentCost)} por rodada, cobrado a cada avanço de rodada. Guardado na garagem de ${targetProp.name}.`
      );
      return {
        nextState: state,
        message: `${tpl.name} alugado por ${formatCurrency(rentCost)} por rodada e guardado na garagem de ${targetProp.name}.`,
        success: true,
      };
    }
    case 'return_rented_vehicle': {
      const idx = state.finances.vehicles.findIndex((v) => v.id === action.vehicleId);
      if (idx === -1) return { nextState: state, message: 'Veículo não encontrado.', success: false };
      const veh = state.finances.vehicles[idx];
      if (!veh.rentedFromStore) {
        return { nextState: state, message: `${veh.name} é um veículo próprio e não pode ser devolvido.`, success: false };
      }
      state.finances.vehicles.splice(idx, 1);
      addTimeline(state, 'financas', `Veículo Devolvido: ${veh.name}`, 'Contrato de aluguel encerrado e veículo devolvido à locadora.');
      return { nextState: state, message: `${veh.name} devolvido. O contrato de aluguel foi encerrado e a vaga da garagem foi liberada.`, success: true };
    }
    case 'move_vehicle_garage': {
      const veh = state.finances.vehicles.find((v) => v.id === action.vehicleId);
      if (!veh) return { nextState: state, message: 'Veículo não encontrado.', success: false };
      const targetProp = state.finances.properties.find((p) => p.id === action.targetPropertyId);
      if (!targetProp) return { nextState: state, message: 'Imóvel de destino não encontrado.', success: false };
      if (targetProp.forRent) {
        return {
          nextState: state,
          message: `Não é possível transferir ${veh.name} para ${targetProp.name} porque este imóvel está alugado para outra pessoa.`,
          success: false,
        };
      }
      if (veh.garagePropertyId === targetProp.id) {
        return { nextState: state, message: `${veh.name} já está guardado na garagem de ${targetProp.name}.`, success: false };
      }
      const usedInTarget = getPropertyGarageOccupancy(state, targetProp.id);
      if (usedInTarget >= (targetProp.garageCapacity || 1)) {
        return {
          nextState: state,
          message: `A garagem de ${targetProp.name} está lotada (${usedInTarget}/${targetProp.garageCapacity} vagas).`,
          success: false,
        };
      }
      veh.garagePropertyId = targetProp.id;
      return {
        nextState: state,
        message: `${veh.name} transferido para a garagem de ${targetProp.name}.`,
        success: true,
      };
    }
    case 'invest': {
      if (state.police.fugitive) {
        return { nextState: state, message: 'Foragidos têm direitos civis suspensos e não podem realizar aplicações financeiras.', success: false };
      }
      if (state.character.age < 18) return { nextState: state, message: 'Investimentos disponíveis a partir dos 18 anos.', success: false };
      const tpl = INVESTMENT_CATALOG.find((c) => c.id === action.catalogId);
      const amt = Math.round(action.amount);
      if (!tpl || !Number.isFinite(amt) || amt <= 0) return { nextState: state, message: 'Valor de investimento inválido.', success: false };
      if (!spendFunds(state, amt)) {
        return { nextState: state, message: `Saldo insuficiente para investir ${formatCurrency(amt)}.`, success: false };
      }
      state.finances.investments.push({
        id: uid('inv'),
        name: tpl.name,
        category: tpl.category,
        investedAmount: amt,
        currentValue: amt,
        annualYieldRate: tpl.annualYieldRate,
        volatility: tpl.volatility,
      });
      return { nextState: state, message: `Aplicado ${formatCurrency(amt)} em ${tpl.name}.`, success: true };
    }
    case 'liquidate_investment': {
      const idx = state.finances.investments.findIndex((i) => i.id === action.holdingId);
      if (idx === -1) return { nextState: state, message: 'Aplicação não encontrada.', success: false };
      const inv = state.finances.investments[idx];
      const invProfit = Math.max(0, inv.currentValue - inv.investedAmount);
      const cut = invProfit > 0 ? applyMafiaProfitCut(state, invProfit) : { netProfit: 0, tribute: 0 };
      const finalValue = inv.currentValue - cut.tribute;
      state.finances.cash += finalValue;
      state.finances.investments.splice(idx, 1);
      const tributeNote = cut.tribute > 0 ? ` (Tributo da máfia: -${formatCurrency(cut.tribute)})` : '';
      return {
        nextState: state,
        message: `Resgatado ${formatCurrency(finalValue)} de ${inv.name} em dinheiro vivo${tributeNote}.`,
        success: true,
      };
    }
    case 'buy_clothing': {
      if (!state.clothingUnlocked && state.character.age < 17) {
        return {
          nextState: state,
          message: 'A Loja de Roupas e a personalização de vestimentas são desbloqueadas ao completar 17 anos.',
          success: false,
        };
      }
      const item = CLOTHING_CATALOG.find((c) => c.id === action.clothingId);
      if (!item) {
        return { nextState: state, message: 'Vestimenta não encontrada na loja.', success: false };
      }
      const store = CLOTHING_STORES.find((s) => s.id === item.storeId);
      if (!state.ownedOutfits || state.ownedOutfits.length === 0) {
        state.ownedOutfits = [state.character.avatar.outfit];
      }
      if (state.ownedOutfits.includes(item.outfitId)) {
        state.clothingUnlocked = true;
        return {
          nextState: state,
          message: `Você já possui ${item.name}. Use o botão Vestir para usar o traje.`,
          success: false,
        };
      }
      if (!spendFunds(state, item.price)) {
        return {
          nextState: state,
          message: `Saldo insuficiente para comprar ${item.name} (${formatCurrency(item.price)}).`,
          success: false,
        };
      }
      state.clothingUnlocked = true;
      state.ownedOutfits.push(item.outfitId);
      // Atributo de roupa somente na compra, uma única vez por peça.
      state.character.attributes.felicidade = clamp(state.character.attributes.felicidade + item.happinessBonus);
      const purchaseReputation = clothingReputationBonusForOutfit(item.outfitId);
      const reputationBeforePurchase = state.character.attributes.reputacao;
      if (purchaseReputation > 0) gainReputation(state, purchaseReputation);
      const reputationGainedOnPurchase = state.character.attributes.reputacao - reputationBeforePurchase;
      if (reputationGainedOnPurchase > 0) markMonthlyActivity(state, 'boostedReputation');
      markMonthlyActivity(state, 'hadLeisureOrSocial');
      const wornBonus = reputationGainedOnPurchase;
      addTimeline(
        state,
        'financas',
        `Loja de Roupas: ${item.name}`,
        `Adquirido em ${store?.name || 'Loja de Roupas'} por ${formatCurrency(item.price)} (+${item.happinessBonus} Felicidade).${wornBonus > 0 ? ` +${wornBonus} de reputação pela compra.` : ''}`
      );
      return {
        nextState: state,
        message: `${item.name} adquirido em ${store?.name || 'Loja de Roupas'} por ${formatCurrency(item.price)}. Use o botão Vestir para usar o traje.${wornBonus > 0 ? ` +${wornBonus} de reputação pela compra.` : ''}`,
        success: true,
      };
    }
    case 'equip_clothing': {
      if (!state.clothingUnlocked && state.character.age < 17) {
        return {
          nextState: state,
          message: 'A personalização de vestimentas é desbloqueada aos 17 anos.',
          success: false,
        };
      }
      if (!state.ownedOutfits || state.ownedOutfits.length === 0) {
        state.ownedOutfits = [state.character.avatar.outfit];
      }
      if (!state.ownedOutfits.includes(action.outfitId)) {
        return {
          nextState: state,
          message: 'Você ainda não comprou esta vestimenta na Loja de Roupas.',
          success: false,
        };
      }
      const outfitBeforeEquip = state.character.avatar.outfit;
      state.character.avatar.outfit = action.outfitId;
      const reputationDelta = syncClothingReputation(state, outfitBeforeEquip);
      const catalogMatch = CLOTHING_CATALOG.find((c) => c.outfitId === action.outfitId);
      clampAllGameStateBounds(state);
      const reputationNote =
        reputationDelta > 0
          ? ` Reputação +${reputationDelta}.`
          : reputationDelta < 0
            ? ` Reputação ${reputationDelta} ao trocar de roupa.`
            : '';
      return {
        nextState: state,
        message: `Vestimenta equipada: ${catalogMatch?.name || action.outfitId}!${reputationNote}`,
        success: true,
      };
    }
    case 'set_lifestyle_plan': {
      if (state.character.age < 18) {
        return {
          nextState: state,
          message: 'O menu Estilo de Vida fica disponível a partir dos 18 anos.',
          success: false,
        };
      }
      const plans = ensureLifestylePlans(state);
      if (action.category === 'food') {
        const target = FOOD_PLANS.find((f) => f.id === action.planId);
        if (!target) return { nextState: state, message: 'Categoria de alimentação inválida.', success: false };
        if (plans.foodPlanId === target.id) {
          return { nextState: state, message: `${target.name} já é sua categoria ativa.`, success: false };
        }
        plans.foodPlanId = target.id as FoodPlanId;
        addTimeline(
          state,
          'financas',
          `Alimentação: ${target.name}`,
          `Categoria de alimentação alterada para ${target.name} (${formatCurrency(target.monthlyCost)} por rodada).`
        );
        clampAllGameStateBounds(state);
        return {
          nextState: state,
          message: `Alimentação alterada para ${target.name} (${formatCurrency(target.monthlyCost)} por rodada).`,
          success: true,
        };
      }
      if (action.category === 'gym') {
        const target = GYM_PLANS.find((g) => g.id === action.planId);
        if (!target) return { nextState: state, message: 'Plano de academia inválido.', success: false };
        if (plans.gymPlanId === target.id) {
          return { nextState: state, message: `${target.name} já está ativo.`, success: false };
        }
        plans.gymPlanId = target.id as GymPlanId;
        addTimeline(
          state,
          'saude',
          `Academia: ${target.name}`,
          `Plano de academia atualizado para ${target.name} (${formatCurrency(target.monthlyCost)} por rodada).`
        );
        clampAllGameStateBounds(state);
        return {
          nextState: state,
          message: `Academia alterada para ${target.name} (${formatCurrency(target.monthlyCost)} por rodada).`,
          success: true,
        };
      }
      if (action.category === 'health') {
        const target = HEALTH_PLANS.find((h) => h.id === action.planId);
        if (!target) return { nextState: state, message: 'Plano de saúde inválido.', success: false };
        if (plans.healthPlanId === target.id) {
          return { nextState: state, message: `${target.name} já está ativo.`, success: false };
        }
        plans.healthPlanId = target.id as HealthPlanId;
        addTimeline(
          state,
          'saude',
          `Plano de Saúde: ${target.name}`,
          target.unlocksSpecialists
            ? `${target.name} contratado (${formatCurrency(target.monthlyCost)} por rodada). Especialistas liberados em Ir ao Médico!`
            : `Plano de saúde cancelado. Apenas Clínico Geral disponível.`
        );
        clampAllGameStateBounds(state);
        return {
          nextState: state,
          message: target.unlocksSpecialists
            ? `${target.name} contratado (${formatCurrency(target.monthlyCost)} por rodada)! Especialistas médicos desbloqueados.`
            : `Plano de saúde cancelado. Apenas Clínico Geral disponível.`,
          success: true,
        };
      }
      return { nextState: state, message: 'Categoria de Estilo de Vida inválida.', success: false };
    }
  }
}

export function performRelationshipAction(
  prevState: GameState,
  action:
    | {
        type: NpcInteractionAction;
        personId: string;
        giftId?: string;
        killMethod?: KillMethodId;
        assaultMethod?: AssaultMethodId;
        bodyPart?: BodyPartId;
        amount?: number;
        /** Personagem gerado da hierarquia, materializado na primeira interação. */
        personSnapshot?: RelationshipPerson;
        /** Resultado da conversa com escolhas (ação Conversar). */
        conversation?: { relationDelta: number; trustDelta: number; closingLine: string };
      }
    | {
        type: 'date_new';
        candidate?: {
          name: string;
          age: number;
          personality: string;
          profession: string;
          avatar: AvatarConfig;
        };
        conversation?: { relationDelta: number; trustDelta: number; closingLine: string };
      }
    | {
        type: 'make_friend';
        candidate?: {
          name: string;
          gender: 'M' | 'F';
          age: number;
          personality: string;
          profession: string;
          avatar: AvatarConfig;
        };
        conversation?: { relationDelta: number; trustDelta: number; closingLine: string };
      }
    | { type: 'propose_marriage'; personId: string }
    | { type: 'have_child' }
    | { type: 'break_up'; personId: string },
  rng: () => number = Math.random
): { nextState: GameState; message: string; success: boolean; feedback?: NpcInteractionFeedback } {
  const state = cloneState(prevState);
  if (!state.character.alive) return { nextState: state, message: 'Personagem falecido.', success: false };
  if (state.character.age <= 3) {
    return {
      nextState: state,
      message: 'Interações ainda não disponíveis nesta fase.',
      success: false,
    };
  }
  const attr = state.character.attributes;

  switch (action.type) {
    case 'talk':
    case 'compliment':
    case 'gift':
    case 'ask_money':
    case 'give_money':
    case 'intimate':
    case 'intimidate':
    case 'fight':
    case 'kill': {
      let p = state.relationships.find((r) => r.id === action.personId && r.alive);
      if (!p && action.personSnapshot && action.personSnapshot.id === action.personId) {
        // Integrante gerado da hierarquia: entra para Relacionamentos na
        // primeira interação, preservando família, cargo e retrato.
        p = JSON.parse(JSON.stringify(action.personSnapshot)) as RelationshipPerson;
        p.alive = true;
        state.relationships.push(p);
      }
      if (!p) return { nextState: state, message: 'Personagem indisponível ou falecido.', success: false };
      const pDisplayName = formatRelativeName(p);

      // Cada ação individual só pode ser feita uma vez por mês (rodada) por contato
      if (p.lastActionSteps?.[action.type] === state.fortnightsElapsed) {
        return {
          nextState: state,
          message: `Você já realizou esta ação com ${pDisplayName} nesta rodada.`,
          success: false,
        };
      }

      if (action.type === 'ask_money') {
        if (p.age < 12) {
          return { nextState: state, message: `${pDisplayName} ainda é muito jovem para emprestar dinheiro.`, success: false };
        }
        if (action.amount !== undefined && (action.amount <= 0 || action.amount > 10000)) {
          return {
            nextState: state,
            message: 'O limite para pedir dinheiro é de $10.000.',
            success: false,
          };
        }
      }

      if (action.type === 'give_money') {
        if (state.police.imprisoned) {
          return { nextState: state, message: 'Esta ação exige estar em liberdade.', success: false };
        }
        const giveAmt = Math.round(action.amount ?? 0);
        if (!Number.isFinite(giveAmt) || giveAmt <= 0 || giveAmt > 10000) {
          return {
            nextState: state,
            message: 'Escolha um valor entre $1 e $10.000 para dar dinheiro.',
            success: false,
          };
        }
        if (!spendFunds(state, giveAmt)) {
          return {
            nextState: state,
            message: `Você não possui ${formatCurrency(giveAmt)} disponível.`,
            success: false,
          };
        }
      }

      if (action.type === 'intimate') {
        if (state.police.imprisoned) {
          return { nextState: state, message: 'Esta ação exige estar em liberdade.', success: false };
        }
        if (p.role !== 'Namorada' && p.role !== 'Esposa') {
          return {
            nextState: state,
            message: 'Esta interação está disponível apenas com namorada ou esposa.',
            success: false,
          };
        }
        if (state.character.age < 18 || p.age < 18) {
          return {
            nextState: state,
            message: 'Esta interação exige maioridade de ambos.',
            success: false,
          };
        }
      }

      if ((action.type === 'intimidate' || action.type === 'fight' || action.type === 'kill') && state.police.imprisoned) {
        return { nextState: state, message: 'Esta ação exige estar em liberdade.', success: false };
      }
      if (action.type === 'intimidate' && state.character.age < 18) {
        return { nextState: state, message: 'A opção de intimidar está disponível somente para adultos (a partir de 18 anos).', success: false };
      }
      if (action.type === 'kill' && state.character.age < 12) {
        return { nextState: state, message: 'Ação letal disponível a partir dos 12 anos.', success: false };
      }
      if (action.type === 'fight' && state.character.age < 10) {
        return { nextState: state, message: 'Brigas físicas disponíveis a partir dos 10 anos.', success: false };
      }

      const selectedGift = action.type === 'gift' ? getGiftById(action.giftId) : undefined;
      if (action.type === 'gift' && selectedGift) {
        if (selectedGift.minAge && state.character.age < selectedGift.minAge) {
          return {
            nextState: state,
            message: `${selectedGift.name} está disponível a partir dos ${selectedGift.minAge} anos.`,
            success: false,
          };
        }
        if (!spendFunds(state, selectedGift.price)) {
          return {
            nextState: state,
            message: `${selectedGift.name} custa ${formatCurrency(selectedGift.price)}.`,
            success: false,
          };
        }
      }

      const originalRole = p.role;
      const killerSocialStatus = formatRelationshipDeathLabel(originalRole, p.gender);

      const selectedKillMethod =
        action.type === 'kill'
          ? KILL_METHODS.find((m) => m.id === action.killMethod) || KILL_METHODS[0]
          : undefined;
      if (action.type === 'kill' && selectedKillMethod && selectedKillMethod.cost > 0) {
        if (!spendFunds(state, selectedKillMethod.cost)) {
          return {
            nextState: state,
            message: `${selectedKillMethod.label} custa ${formatCurrency(selectedKillMethod.cost)}.`,
            success: false,
          };
        }
      }

      const fatherOrg = p.orgId ? state.organizations.find((o) => o.id === p.orgId) : undefined;
      const resolved = resolveNpcInteraction({
        person: p,
        action: action.type,
        playerAge: state.character.age,
        playerReputation: attr.reputacao,
        playerHealth: attr.saude,
        playerIntelligence: attr.inteligencia,
        playerBirthCity: state.character.birthCity,
        fatherOrgName: fatherOrg?.name,
        playerOrgId: state.membership?.orgId,
        playerMafiaRank: state.membership?.rank,
        giftItem: selectedGift,
        killMethod: action.type === 'kill' ? selectedKillMethod?.id : undefined,
        assaultMethod: action.type === 'fight' ? action.assaultMethod : undefined,
        bodyPart: action.type === 'fight' ? action.bodyPart : undefined,
        amount: action.amount,
        rng,
      });

      // Conversa com escolhas: os deltas e a fala final vêm das escolhas do
      // jogador na cena de conversa, limitados a uma faixa segura.
      if ((action.type === 'talk' || action.type === 'compliment') && action.conversation) {
        const clampDelta = (value: number) =>
          Math.max(-8, Math.min(10, Math.round(value || 0)));
        resolved.relationDelta = clampDelta(action.conversation.relationDelta);
        resolved.trustDelta = clampDelta(action.conversation.trustDelta);
        resolved.dialogue = action.conversation.closingLine;
        resolved.outcomeText =
          action.type === 'compliment'
            ? `Você elogiou ${p.name}.`
            : `Você conversou com ${p.name}.`;
        resolved.tone =
          resolved.relationDelta > 0 ? 'positive' : resolved.relationDelta < 0 ? 'negative' : 'neutral';
      }

      if (action.type === 'ask_money') {
        p.lastAskMoneyStep = state.fortnightsElapsed;
        if (resolved.cashGain && resolved.cashGain > 0) {
          state.finances.cash += resolved.cashGain;
        }
      }

      const lifestyleCharm =
        action.type === 'talk' || action.type === 'compliment' || action.type === 'gift' || action.type === 'give_money'
          ? Math.floor(calculateLifestyleStatus(state).socialCharmBonus / 4)
          : 0;
      p.relation = clamp(p.relation + resolved.relationDelta + (resolved.relationDelta > 0 ? lifestyleCharm : 0));
      p.trust = clamp(p.trust + resolved.trustDelta);
      p.lastInteractedAge = state.character.age;
      p.lastInteractedStep = state.fortnightsElapsed;
      p.lastActionSteps = {
        ...(p.lastActionSteps || {}),
        [action.type]: state.fortnightsElapsed,
      };
      if (
        action.type === 'talk' ||
        action.type === 'compliment' ||
        action.type === 'gift' ||
        action.type === 'give_money' ||
        action.type === 'intimate'
      ) {
        p.neglectMonths = 0;
      }

      attr.saude = clamp(attr.saude + resolved.healthDelta);
      attr.felicidade = clamp(attr.felicidade + resolved.happinessDelta);
      const unifiedRelRep =
        resolved.reputationDelta +
        (resolved.loyaltyDelta
          ? resolved.reputationDelta
            ? Math.round(resolved.loyaltyDelta * 0.5)
            : resolved.loyaltyDelta
          : 0);
      gainReputation(state, unifiedRelRep);
      attr.inteligencia = clamp(attr.inteligencia + resolved.intelligenceDelta);
      attr.lealdade = attr.reputacao;

      if (resolved.suspicionDelta !== 0) {
        state.police.suspicion = clampSuspicion(
          state.police.suspicion + resolved.suspicionDelta,
          state.police.fugitive
        );
      }

      if (resolved.turnedRival && p.role !== 'Rival') {
        p.role = 'Rival';
      }

      if (resolved.killed) {
        p.alive = false;
        state.careerStats.crimesCommitted += 1;
        if (state.membership) {
          addMafiaNotoriety(state, 4);
        }
      }

      if (resolved.charge && state.character.age >= 18) {
        const isHomicide = Boolean(resolved.isHomicide);
        const isHeinous = Boolean(resolved.isHeinous);
        const severity: 1 | 2 | 3 = isHomicide || isHeinous ? 3 : (resolved.severity ?? 2);
        addOrAccumulateCase(state, {
          id: uid('case', rng),
          charge: resolved.charge,
          severity,
          isOrganizedCrime: Boolean(state.membership),
          evidenceStrength: isHomicide ? 82 : resolved.policeCalled ? 76 : 62,
          bailAmount: isHeinous || isHomicide ? 0 : severity === 3 ? 55000 : 22000,
          interrogated: false,
          fortnightsPending: 0,
          nonBailable: Boolean(resolved.nonBailable || isHeinous || isHomicide),
          isHeinous,
          isHomicide,
          isAggravated: Boolean(resolved.isAggravated),
        });
      }

      // Consequência familiar: agredir ou intimidar a mãe pode levar o pai ou irmão a dar uma lição no jogador
      let familyRetaliationText = '';
      if (
        (action.type === 'fight' || action.type === 'intimidate') &&
        originalRole === 'Mãe' &&
        !resolved.diedSelfDefense
      ) {
        const protector = state.relationships.find(
          (r) => r.alive && r.id !== p.id && (r.role === 'Pai' || r.role === 'Irmão')
        );
        if (protector && rng() < (action.type === 'fight' ? 0.85 : 0.55)) {
          const protectorName = formatRelativeName(protector);
          const damage = action.type === 'fight' ? 14 + Math.floor(rng() * 14) : 6 + Math.floor(rng() * 7);
          attr.saude = clamp(attr.saude - damage);
          attr.felicidade = clamp(attr.felicidade - 8);
          protector.relation = clamp(protector.relation - 35);
          protector.trust = clamp(protector.trust - 35);
          familyRetaliationText = ` ${protectorName} ficou furioso ao ver isso e deu uma surra em você (-${damage} Saúde)!`;
          addTimeline(
            state,
            'relacionamentos',
            `Lição de ${protectorName}`,
            `Por ter ${action.type === 'fight' ? 'agredido' : 'intimidado'} sua mãe, ${protectorName} partiu para cima de você e deu uma lição (-${damage} Saúde).`
          );
        }
      }

      if (
        action.type === 'talk' ||
        action.type === 'compliment' ||
        action.type === 'gift' ||
        action.type === 'give_money' ||
        action.type === 'intimate'
      ) {
        markMonthlyActivity(state, 'hadLeisureOrSocial');
      } else if (action.type === 'intimidate' || action.type === 'fight' || action.type === 'kill') {
        markMonthlyActivity(state, 'boostedReputation');
      }

      const lethalDeathReason = resolved.diedSelfDefense
        ? `Morto em legítima defesa por ${killerSocialStatus}, ${p.name}.`
        : (action.type === 'fight' || action.type === 'intimidate') && p.mafiaRank && originalRole !== 'Pai' && originalRole !== 'Mãe' && originalRole !== 'Irmão' && originalRole !== 'Avô' && originalRole !== 'Avó' && originalRole !== 'Filho(a)' && originalRole !== 'Namorada' && originalRole !== 'Esposa'
        ? `Executado pela Família após ${action.type === 'fight' ? 'agredir' : 'intimidar'} ${p.name}, ${getOrgRankLabel(p.mafiaRank, p.orgId)} da Família. Nossa família não tolera afronta.`
        : resolved.killed
        ? `Morto em retaliação armada após executar ${killerSocialStatus}, ${p.name}.`
        : `Morto em confronto violento por ${killerSocialStatus}, ${p.name}.`;

      if (resolved.diedSelfDefense) {
        state.character.alive = false;
        state.character.deathReason = lethalDeathReason;
        addTimeline(state, 'vida', 'Morto em Legítima Defesa', lethalDeathReason);
      }

      const diedFromRetaliation =
        Boolean(resolved.diedSelfDefense) ||
        (resolved.retaliationDeathChance > 0 &&
          rollLethalRisk(state, resolved.retaliationDeathChance, lethalDeathReason, rng));

      let diedFromZeroHealth = false;
      if (!diedFromRetaliation && attr.saude <= 0) {
        state.character.alive = false;
        state.character.deathReason = lethalDeathReason;
        addTimeline(state, 'vida', 'Morte Súbita', lethalDeathReason);
        diedFromZeroHealth = true;
      }

      let birthNote = '';
      if (
        action.type === 'intimate' &&
        resolved.tone === 'positive' &&
        (originalRole === 'Esposa' || originalRole === 'Namorada')
      ) {
        const livingChildren = state.relationships.filter((r) => r.role === 'Filho(a)' && r.alive).length;
        const pregnancyChance = originalRole === 'Esposa' ? 0.28 : 0.15;
        if (livingChildren < 6 && rng() < pregnancyChance) {
          const g: 'M' | 'F' = rng() > 0.5 ? 'F' : 'M';
          const childName = `${g === 'F' ? FEMALE_NAMES[Math.floor(rng() * FEMALE_NAMES.length)] : MALE_NAMES[Math.floor(rng() * MALE_NAMES.length)]} ${state.character.lastName}`;
          const rawChildAvatar = generateNpcAvatar(g, rng);
          const childAvatar: AvatarConfig = {
            ...rawChildAvatar,
            skinTone: rng() < 0.55 ? state.character.avatar.skinTone : p.avatar.skinTone,
            hairColor: rng() < 0.55 ? state.character.avatar.hairColor : p.avatar.hairColor,
            eyeColor: rng() < 0.55 ? state.character.avatar.eyeColor : p.avatar.eyeColor,
          };
          state.relationships.push({
            id: uid('rel', rng),
            name: childName,
            role: 'Filho(a)',
            gender: g,
            age: 0,
            personality: PERSONALITIES[Math.floor(rng() * PERSONALITIES.length)],
            profession: g === 'F' ? 'Recém-nascida' : 'Recém-nascido',
            relation: 92,
            trust: 95,
            alive: true,
            avatar: childAvatar,
          });
          attr.felicidade = clamp(attr.felicidade + 18);
          state.careerStats.childrenCount += 1;
          birthNote = ` Rodadas depois, nasceu ${childName}, fruto desse encontro com ${p.name}!`;
          addTimeline(
            state,
            'relacionamentos',
            'Nascimento de Filho(a)',
            `Nasceu ${childName}, fruto da sua relação com ${p.name}.`
          );
        }
      }

      const finalOutcomeText = `${resolved.outcomeText}${familyRetaliationText}${birthNote}`;

      if (diedFromRetaliation || diedFromZeroHealth) {
        return {
          nextState: state,
          message: state.character.deathReason || lethalDeathReason,
          success: false,
          feedback: {
            personId: p.id,
            personName: p.name,
            action: action.type,
            actionLabel: resolved.actionLabel,
            dialogue: resolved.dialogue,
            outcomeText: state.character.deathReason || resolved.outcomeText,
            tone: 'danger',
            relationDelta: resolved.relationDelta,
            trustDelta: resolved.trustDelta,
            killed: resolved.killed,
          },
        };
      }

      if (action.type !== 'talk' && action.type !== 'compliment') {
        addTimeline(
          state,
          resolved.timelineCategory,
          resolved.timelineTitle,
          `${finalOutcomeText} ${p.name}: ${resolved.dialogue}`
        );
      }

      checkAndUnlockAchievements(state);
      return {
        nextState: state,
        message: finalOutcomeText,
        success: resolved.tone !== 'danger' && resolved.tone !== 'negative',
        feedback: {
          personId: p.id,
          personName: p.name,
          action: action.type,
          actionLabel: resolved.actionLabel,
          dialogue: resolved.dialogue,
          outcomeText: finalOutcomeText,
          tone: resolved.tone,
          relationDelta: resolved.relationDelta,
          trustDelta: resolved.trustDelta,
          cashGain: resolved.cashGain,
          killed: resolved.killed,
        },
      };
    }
    case 'make_friend': {
      if (state.police.imprisoned) return { nextState: state, message: 'Indisponível preso.', success: false };
      if (!state.monthlyActivityCounts) state.monthlyActivityCounts = {};
      if (getActivityMonthlyCount(state, 'make_friend') >= 1) {
        return { nextState: state, message: 'Você já procurou novas amizades nesta rodada.', success: false };
      }
      state.monthlyActivityCounts['make_friend'] = 1;
      const candidate = action.candidate;
      const g: 'M' | 'F' = candidate?.gender ?? (rng() > 0.5 ? 'F' : 'M');
      const name =
        candidate?.name ||
        `${g === 'F' ? FEMALE_NAMES[Math.floor(rng() * FEMALE_NAMES.length)] : MALE_NAMES[Math.floor(rng() * MALE_NAMES.length)]} ${LAST_NAMES[Math.floor(rng() * LAST_NAMES.length)]}`;
      const friendAge = candidate?.age ?? Math.max(5, state.character.age + Math.floor(rng() * 6 - 3));
      const friendProfession =
        candidate?.profession || assignNpcProfession('Amigo(a)', friendAge, g, undefined, undefined, rng);
      const friendId = uid('rel', rng);
      const friendMeetPool = state.character.age >= 18 ? FRIEND_MEET_ADULT : FRIEND_MEET_YOUTH;
      const friendScene = friendMeetPool[Math.floor(rng() * friendMeetPool.length)];
      state.relationships.push({
        id: friendId,
        name,
        role: 'Amigo(a)',
        gender: g,
        age: friendAge,
        personality: candidate?.personality || PERSONALITIES[Math.floor(rng() * PERSONALITIES.length)],
        profession: friendProfession,
        relation: clamp(62 + (action.conversation?.relationDelta ?? 0), 35, 95),
        trust: clamp(55 + (action.conversation?.trustDelta ?? 0), 30, 95),
        wealth: getRelationshipWealth({
          id: friendId,
          role: 'Amigo(a)',
          profession: friendProfession,
          age: friendAge,
        }),
        alive: true,
        avatar: candidate?.avatar || generateNpcAvatar(g, rng),
      });
      state.character.attributes.felicidade = clamp(state.character.attributes.felicidade + 5);
      markMonthlyActivity(state, 'hadLeisureOrSocial');
      addTimeline(state, 'relacionamentos', 'Nova Amizade', `Você conheceu ${name}. ${friendScene}`);
      return { nextState: state, message: `Você fez amizade com ${name}! ${friendScene}`, success: true };
    }
    case 'date_new': {
      if (state.character.age < 16 || state.police.imprisoned) {
        return { nextState: state, message: 'Disponível a partir dos 16 anos em liberdade.', success: false };
      }
      if (!state.monthlyActivityCounts) state.monthlyActivityCounts = {};
      if (getActivityMonthlyCount(state, 'date_new') >= 1) {
        return { nextState: state, message: 'Você já procurou romance nesta rodada.', success: false };
      }
      const existingPartner = state.relationships.find((r) => (r.role === 'Namorada' || r.role === 'Esposa') && r.alive);
      if (existingPartner) {
        return { nextState: state, message: `Você já tem um relacionamento com ${formatRelativeName(existingPartner)}.`, success: false };
      }
      state.monthlyActivityCounts['date_new'] = 1;
      const candidate = action.candidate;
      const name =
        candidate?.name ||
        `${FEMALE_NAMES[Math.floor(rng() * FEMALE_NAMES.length)]} ${LAST_NAMES[Math.floor(rng() * LAST_NAMES.length)]}`;
      const partnerAge = candidate?.age ?? Math.max(18, state.character.age + Math.floor(rng() * 5 - 3));
      const partnerProfession =
        candidate?.profession || assignNpcProfession('Namorada', partnerAge, 'F', undefined, undefined, rng);
      const partnerId = uid('rel', rng);
      const romanceScene = ROMANCE_MEET_SCENES[Math.floor(rng() * ROMANCE_MEET_SCENES.length)];
      state.relationships.push({
        id: partnerId,
        name,
        role: 'Namorada',
        gender: 'F',
        age: partnerAge,
        personality: candidate?.personality || PERSONALITIES[Math.floor(rng() * PERSONALITIES.length)],
        profession: partnerProfession,
        relation: clamp(72 + (action.conversation?.relationDelta ?? 0), 40, 95),
        trust: clamp(65 + (action.conversation?.trustDelta ?? 0), 35, 95),
        wealth: getRelationshipWealth({
          id: partnerId,
          role: 'Namorada',
          profession: partnerProfession,
          age: partnerAge,
        }),
        alive: true,
        avatar: candidate?.avatar || generateNpcAvatar('F', rng),
      });
      state.character.attributes.felicidade = clamp(state.character.attributes.felicidade + 10);
      markMonthlyActivity(state, 'hadLeisureOrSocial');
      addTimeline(state, 'relacionamentos', 'Novo Romance', `Você começou a namorar ${name}. ${romanceScene}`);
      return { nextState: state, message: `Você começou a namorar ${name}! ${romanceScene}`, success: true };
    }
    case 'propose_marriage': {
      const p = state.relationships.find((r) => r.id === action.personId && r.role === 'Namorada' && r.alive);
      if (!p) return { nextState: state, message: 'Relacionamento inválido para casamento.', success: false };
      if (p.lastActionSteps?.propose_marriage === state.fortnightsElapsed) {
        return {
          nextState: state,
          message: `Você já pediu ${formatRelativeName(p)} em casamento nesta rodada.`,
          success: false,
        };
      }
      if (p.relation < 65) return { nextState: state, message: `${p.name} ainda precisa de mais proximidade (65+ Relação).`, success: false };
      if (!spendFunds(state, 5000)) return { nextState: state, message: 'Cerimônia custa $5.000.', success: false };
      p.role = 'Esposa';
      p.relation = clamp(p.relation + 15);
      p.trust = clamp(p.trust + 15);
      p.lastInteractedAge = state.character.age;
      p.lastInteractedStep = state.fortnightsElapsed;
      p.lastActionSteps = {
        ...(p.lastActionSteps || {}),
        propose_marriage: state.fortnightsElapsed,
      };
      state.character.attributes.felicidade = clamp(state.character.attributes.felicidade + 18);
      markMonthlyActivity(state, 'hadLeisureOrSocial');
      state.careerStats.marriages += 1;
      addTimeline(state, 'relacionamentos', 'Casamento', `Você se casou com ${p.name}!`);
      checkAndUnlockAchievements(state);
      return { nextState: state, message: `Você e ${p.name} agora são casados!`, success: true };
    }
    case 'have_child': {
      const spouse = state.relationships.find((r) => r.role === 'Esposa' && r.alive);
      if (!spouse) return { nextState: state, message: 'Case-se primeiro para constituir família.', success: false };
      const g: 'M' | 'F' = rng() > 0.5 ? 'F' : 'M';
      const childName = `${g === 'F' ? FEMALE_NAMES[Math.floor(rng() * FEMALE_NAMES.length)] : MALE_NAMES[Math.floor(rng() * MALE_NAMES.length)]} ${state.character.lastName}`;
      const rawChildAvatar = generateNpcAvatar(g, rng);
      const childAvatar: AvatarConfig = {
        ...rawChildAvatar,
        skinTone: rng() < 0.55 ? state.character.avatar.skinTone : spouse.avatar.skinTone,
        hairColor: rng() < 0.55 ? state.character.avatar.hairColor : spouse.avatar.hairColor,
        eyeColor: rng() < 0.55 ? state.character.avatar.eyeColor : spouse.avatar.eyeColor,
      };
      state.relationships.push({
        id: uid('rel', rng),
        name: childName,
        role: 'Filho(a)',
        gender: g,
        age: 0,
        personality: PERSONALITIES[Math.floor(rng() * PERSONALITIES.length)],
        profession: g === 'F' ? 'Recém-nascida' : 'Recém-nascido',
        relation: 92,
        trust: 95,
        alive: true,
        avatar: childAvatar,
      });
      state.character.attributes.felicidade = clamp(state.character.attributes.felicidade + 20);
      markMonthlyActivity(state, 'hadLeisureOrSocial');
      state.careerStats.childrenCount += 1;
      addTimeline(state, 'relacionamentos', 'Nascimento de Filho(a)', `Nasceu ${childName}, fruto de sua união com ${spouse.name}.`);
      checkAndUnlockAchievements(state);
      return { nextState: state, message: `Parabéns! Nasceu ${childName}!`, success: true };
    }
    case 'break_up': {
      const idx = state.relationships.findIndex((r) => r.id === action.personId);
      if (idx === -1) return { nextState: state, message: 'Contato não encontrado.', success: false };
      const p = state.relationships[idx];
      state.relationships.splice(idx, 1);
      state.character.attributes.felicidade = clamp(state.character.attributes.felicidade - 12);
      return { nextState: state, message: `Você encerrou o vínculo com ${p.name}.`, success: true };
    }
  }
}

function applyPrisonTerritoryDiscovery(
  state: GameState,
  baseRisk: number,
  territoryName: string,
  rng: () => number
): string {
  if (!state.police.imprisoned) return '';
  const intelMitigation = (state.character.attributes.inteligencia / 100) * 0.1;
  const effectiveRisk = Math.min(0.6, Math.max(0.16, baseRisk - intelMitigation));
  if (rng() >= effectiveRisk) {
    return '';
  }
  const extraMonths = 4 + Math.floor(rng() * 5); // 4 a 8 meses extras
  const extraDays = extraMonths * 30;
  state.police.prisonDaysLeft += extraDays;
  state.police.prisonSentenceTotalDays =
    (state.police.prisonSentenceTotalDays || state.police.prisonDaysLeft) + extraDays;
  state.police.prisonGoodBehavior = clamp((state.police.prisonGoodBehavior ?? 20) - 12);
  state.police.prisonParoleBonus = Math.max(0, (state.police.prisonParoleBonus || 0) - 5);
  state.police.criminalRecord.push(`Comando da máfia na prisão (+${extraMonths} ${extraMonths === 1 ? 'rodada' : 'rodadas'})`);
  addTimeline(
    state,
    'policia',
    'Comando Descoberto na Prisão',
    `A inteligência policial interceptou suas ordens para ${territoryName} e ampliou sua pena em +${extraMonths} ${extraMonths === 1 ? 'rodada' : 'rodadas'}.`
  );
  return ` Alerta: a polícia descobriu que você comandava a máfia de dentro do presídio (+${extraMonths} ${extraMonths === 1 ? 'rodada' : 'rodadas'} de pena)!`;
}

export function performTerritoryAction(
  prevState: GameState,
  action:
    | { type: 'expand' | 'contest' | 'fortify' | 'truce'; territoryId: string }
    | { type: 'respond_rival_conflict'; decision: 'accept' | 'fight' | 'retreat' },
  rng: () => number = Math.random
): { nextState: GameState; message: string; success: boolean } {
  const state = cloneState(prevState);
  if (!state.character.alive || state.character.age < 18) {
    return { nextState: state, message: 'Ação bloqueada: disponível apenas para adultos (a partir de 18 anos).', success: false };
  }

  if (action.type === 'respond_rival_conflict') {
    const conflict = state.activeRivalConflict;
    if (!conflict) {
      return { nextState: state, message: 'Não há nenhum conflito rival ativo no mapa no momento.', success: false };
    }
    const territory = state.territories.find((t) => t.id === conflict.territoryId);
    const rival = state.organizations.find((o) => o.id === conflict.rivalOrgId);
    const playerOrg = state.membership
      ? state.organizations.find((o) => o.id === state.membership?.orgId)
      : undefined;

    if (!territory) {
      state.activeRivalConflict = null;
      return { nextState: state, message: 'Território do conflito não encontrado.', success: false };
    }

    if (conflict.kind === 'truce_offer') {
      if (action.decision === 'accept') {
        territory.disputeLevel = clamp(territory.disputeLevel - 30);
        if (playerOrg && rival) {
          playerOrg.relations[rival.id] = clamp((playerOrg.relations[rival.id] ?? 0) + 18, -100, 100);
          rival.relations[playerOrg.id] = clamp((rival.relations[playerOrg.id] ?? 0) + 18, -100, 100);
        }
        state.police.suspicion = clampSuspicion(state.police.suspicion - 6, state.police.fugitive);
        state.activeRivalConflict = null;
        const discoveryNote = applyPrisonTerritoryDiscovery(state, 0.24, territory.name, rng);
        const msg = `Trégua assinada com ${rival?.name || 'rivais'} em ${territory.name}. Disputa reduzida para ${territory.disputeLevel}%.${discoveryNote}`;
        state.rivalActivityLog = [msg, ...(state.rivalActivityLog || [])].slice(0, 6);
        addTimeline(state, 'territorio', `Trégua em ${territory.name}`, msg);
        return { nextState: state, message: msg, success: true };
      }

      // Recusar trégua e pressionar
      territory.playerControl = clamp(territory.playerControl + 10);
      territory.disputeLevel = clamp(territory.disputeLevel + 10);
      gainReputation(state, 3);
      state.activeRivalConflict = null;
      const discoveryNote = applyPrisonTerritoryDiscovery(state, 0.34, territory.name, rng);
      const msg = `Você recusou a trégua de ${rival?.name || 'rivais'} em ${territory.name} e avançou suas linhas (+10% controle).${discoveryNote}`;
      state.rivalActivityLog = [msg, ...(state.rivalActivityLog || [])].slice(0, 6);
      addTimeline(state, 'territorio', `Trégua Recusada em ${territory.name}`, msg);
      return { nextState: state, message: msg, success: true };
    }

    // Raid or Ambush
    if (action.decision === 'retreat') {
      territory.playerControl = clamp(territory.playerControl - 8);
      territory.disputeLevel = clamp(territory.disputeLevel - 8);
      state.activeRivalConflict = null;
      const discoveryNote = applyPrisonTerritoryDiscovery(state, 0.22, territory.name, rng);
      const msg = `Você recuou estrategicamente em ${territory.name} para preservar sua equipe (-8% controle, sem baixas).${discoveryNote}`;
      state.rivalActivityLog = [msg, ...(state.rivalActivityLog || [])].slice(0, 6);
      addTimeline(state, 'territorio', `Recuo Tático em ${territory.name}`, msg);
      return { nextState: state, message: msg, success: true };
    }

    // Fight / Defend / Counter-attack
    const lifestyle = calculateLifestyleStatus(state);
    const defendOdds = Math.min(
      0.88,
      0.42 +
        (state.character.attributes.saude + state.character.attributes.reputacao + lifestyle.summitCredibilityBonus * 2) /
          340
    );
    state.activeRivalConflict = null;
    if (rng() < defendOdds) {
      territory.playerControl = clamp(territory.playerControl + 14);
      territory.disputeLevel = clamp(territory.disputeLevel - 10);
      gainReputation(state, 4);
      state.police.suspicion = clampSuspicion(state.police.suspicion + 6, state.police.fugitive);
      if (state.dynasty) state.dynasty.streetRespect = clamp(state.dynasty.streetRespect + 3);
      if (territory.playerControl >= 55 && state.membership) {
        territory.dominantOrgId = state.membership.orgId;
      }
      const discoveryNote = applyPrisonTerritoryDiscovery(state, 0.38, territory.name, rng);
      const msg = `Ofensiva de ${rival?.name || 'rivais'} repelida em ${territory.name}! Seu controle subiu para ${territory.playerControl}%.${discoveryNote}`;
      state.rivalActivityLog = [msg, ...(state.rivalActivityLog || [])].slice(0, 6);
      addTimeline(state, 'territorio', `Defesa Vitoriosa em ${territory.name}`, msg);
      checkAndUnlockAchievements(state);
      return { nextState: state, message: msg, success: true };
    }

    territory.playerControl = clamp(territory.playerControl - 6);
    territory.disputeLevel = clamp(territory.disputeLevel + 10);
    state.character.attributes.saude = clamp(state.character.attributes.saude - 10);
    state.police.suspicion = clampSuspicion(state.police.suspicion + 8, state.police.fugitive);
    const discoveryNote = applyPrisonTerritoryDiscovery(state, 0.38, territory.name, rng);
    const msg = `O choque contra ${rival?.name || 'rivais'} em ${territory.name} foi intenso: sua equipe sofreu baixas e perdeu 6% de controle.${discoveryNote}`;
    state.rivalActivityLog = [msg, ...(state.rivalActivityLog || [])].slice(0, 6);
    addTimeline(state, 'territorio', `Confronto em ${territory.name}`, msg);
    return { nextState: state, message: msg, success: false };
  }

  if (!canPerformTerritoryActions(state)) {
    const minRankLabel = getOrgRankLabel(TERRITORY_MIN_RANK, state.membership?.orgId);
    return {
      nextState: state,
      message: `Ações nos distritos do Mapa são liberadas somente a partir do cargo ${minRankLabel} na Família.`,
      success: false,
    };
  }
  const territory = state.territories.find((t) => t.id === action.territoryId);
  if (!territory) return { nextState: state, message: 'Território inválido.', success: false };

  // Min / Max boundary validation BEFORE spending any funds!
  if ((action.type === 'expand' || action.type === 'contest') && territory.playerControl >= 100) {
    return {
      nextState: state,
      message: `Seu controle direto em ${territory.name} já está no máximo (100%).`,
      success: false,
    };
  }
  if ((action.type === 'fortify' || action.type === 'truce') && territory.disputeLevel <= 0) {
    return {
      nextState: state,
      message: `O nível de disputa em ${territory.name} já está em 0%.`,
      success: false,
    };
  }

  const cost = action.type === 'contest' ? 18000 : action.type === 'expand' ? 9000 : 6000;
  if (!spendFunds(state, cost)) {
    return { nextState: state, message: `São necessários ${formatCurrency(cost)} para esta operação.`, success: false };
  }

  switch (action.type) {
    case 'expand': {
      territory.playerControl = clamp(territory.playerControl + 16);
      territory.influence = clamp(territory.influence + 5);
      state.police.suspicion = clampSuspicion(state.police.suspicion + 7, state.police.fugitive);
      addMafiaNotoriety(state, 3);
      markMonthlyActivity(state, 'boostedReputation');
      markMonthlyActivity(state, 'boostedLoyalty');
      if (territory.playerControl >= 60 && state.membership) {
        territory.dominantOrgId = state.membership.orgId;
      }
      const discoveryNote = applyPrisonTerritoryDiscovery(state, 0.36, territory.name, rng);
      addTimeline(state, 'territorio', `Expansão em ${territory.name}`, `Sua presença no distrito subiu para ${territory.playerControl}%.`);
      checkAndUnlockAchievements(state);
      return { nextState: state, message: `Influência expandida em ${territory.name} (${territory.playerControl}%).${discoveryNote}`, success: true };
    }
    case 'contest': {
      const powerScore = (state.character.attributes.saude + state.character.attributes.reputacao + (state.membership ? 35 : 0)) / 240;
      if (rng() < Math.min(0.85, 0.35 + powerScore)) {
        territory.playerControl = clamp(territory.playerControl + 28);
        territory.disputeLevel = clamp(territory.disputeLevel + 15);
        state.police.suspicion = clampSuspicion(state.police.suspicion + 14, state.police.fugitive);
        addMafiaNotoriety(state, 6);
        markMonthlyActivity(state, 'boostedReputation');
        markMonthlyActivity(state, 'boostedLoyalty');
        if (territory.playerControl >= 55) {
          if (state.membership) territory.dominantOrgId = state.membership.orgId;
          state.careerStats.territoriesCaptured += 1;
        }
        const discoveryNote = applyPrisonTerritoryDiscovery(state, 0.44, territory.name, rng);
        addTimeline(state, 'territorio', `Disputa Vencida: ${territory.name}`, `Você tomou pontos estratégicos em ${territory.name}.`);
        checkAndUnlockAchievements(state);
        return { nextState: state, message: `Disputa vencida em ${territory.name}! Controle: ${territory.playerControl}%.${discoveryNote}`, success: true };
      }
      if (!state.police.imprisoned) {
        state.character.attributes.saude = clamp(state.character.attributes.saude - 15);
      }
      territory.disputeLevel = clamp(territory.disputeLevel + 12);
      state.police.suspicion = clampSuspicion(state.police.suspicion + 8, state.police.fugitive);
      const discoveryNote = applyPrisonTerritoryDiscovery(state, 0.44, territory.name, rng);
      if (
        !state.police.imprisoned &&
        rollLethalRisk(
          state,
          0.15,
          `Morto em confronto armado durante disputa territorial em ${territory.name}.`,
          rng
        )
      ) {
        return { nextState: state, message: state.character.deathReason || 'Você morreu no confronto territorial.', success: false };
      }
      return { nextState: state, message: `Os defensores de ${territory.name} resistiram à ofensiva.${discoveryNote}`, success: false };
    }
    case 'fortify': {
      territory.disputeLevel = clamp(territory.disputeLevel - 15);
      territory.influence = clamp(territory.influence + 8);
      addMafiaNotoriety(state, 1);
      markMonthlyActivity(state, 'boostedReputation');
      markMonthlyActivity(state, 'boostedLoyalty');
      const discoveryNote = applyPrisonTerritoryDiscovery(state, 0.26, territory.name, rng);
      return { nextState: state, message: `Defesas reforçadas em ${territory.name}. Disputa reduzida para ${territory.disputeLevel}%.${discoveryNote}`, success: true };
    }
    case 'truce': {
      territory.disputeLevel = clamp(territory.disputeLevel - 24);
      gainReputation(state, 2);
      markMonthlyActivity(state, 'boostedReputation');
      markMonthlyActivity(state, 'boostedLoyalty');
      const discoveryNote = applyPrisonTerritoryDiscovery(state, 0.24, territory.name, rng);
      return { nextState: state, message: `Acordo de trégua negociado em ${territory.name}. Disputa em ${territory.disputeLevel}%.${discoveryNote}`, success: true };
    }
  }
}

export function performPoliceAction(
  prevState: GameState,
  action:
    | { type: 'hire_lawyer'; tier: LawyerTier }
    | { type: 'rescind_lawyer' }
    | { type: 'pay_bail' }
    | { type: 'accept_prison_sentence' }
    | { type: 'face_trial'; plea?: 'innocent' | 'guilty' }
    | { type: 'surrender_to_police' }
    | { type: 'prison_good_behavior' }
    | { type: 'prison_work_program'; stonesBroken?: number; perfectStrikes?: number }
    | { type: 'prison_serve_food'; servedPlates?: number; targetPlates?: number; spills?: number }
    | { type: 'prison_study_program' }
    | { type: 'prison_rehab_course' }
    | { type: 'prison_parole' }
    | { type: 'prison_escape'; escapeBonus?: number }
    | { type: 'cultivate_contact'; role: PoliticalContactRole }
    | { type: 'call_political_favor'; role: PoliticalContactRole },
  rng: () => number = Math.random
): { nextState: GameState; message: string; success: boolean } {
  const state = cloneState(prevState);
  if (!state.character.alive) return { nextState: state, message: 'Personagem falecido.', success: false };
  if (
    action.type.startsWith('prison_') &&
    action.type !== 'prison_escape' &&
    state.police.activeCase?.detainedAwaitingTrial &&
    (state.police.prisonDaysLeft || 0) <= 0
  ) {
    return {
      nextState: state,
      message:
        'Você está detido aguardando julgamento. As atividades e a condicional do presídio só valem após uma condenação; prepare sua defesa com um advogado ou enfrente o julgamento.',
      success: false,
    };
  }

  switch (action.type) {
    case 'hire_lawyer': {
      const profile = getLawyerProfile(action.tier);
      if (!profile) {
        return { nextState: state, message: 'Advogado não encontrado.', success: false };
      }
      if (state.police.lawyerTier === action.tier) {
        return { nextState: state, message: `${profile.name} já é o seu advogado contratado.`, success: false };
      }
      if (state.police.lawyerTier !== 'publico') {
        const currentName = LAWYER_OPTIONS[state.police.lawyerTier].name;
        return {
          nextState: state,
          message: `Você já tem ${currentName} contratado. Encerre o contrato atual antes de contratar outro advogado.`,
          success: false,
        };
      }
      if (isLawyerRehireBlocked(state, action.tier)) {
        return {
          nextState: state,
          message: `O contrato com ${profile.name} foi encerrado nesta rodada. Esse mesmo advogado só pode ser contratado novamente na próxima rodada; outro advogado pode ser contratado agora.`,
          success: false,
        };
      }
      const cost = getLawyerRetainer(action.tier, state.police.imprisoned);
      if (!spendFunds(state, cost)) {
        return {
          nextState: state,
          message: `Honorários de ${formatCurrency(cost)} por rodada insuficientes${state.police.imprisoned ? ' (taxa prisional de cem por cento)' : ''}.`,
          success: false,
        };
      }
      state.police.lawyerTier = action.tier;
      state.police.paroleLawyerReductionCancelled = false;
      state.police.lawyerChangedThisMonth = true;
      state.finances.lastYearExpenses = calculateProjectedMonthlyExpenses(state).total * 12;
      addTimeline(
        state,
        'policia',
        'Advogado Contratado',
        `${profile.name} (${profile.knowledgeLabel.toLowerCase()}) passou a cuidar da sua defesa por ${formatCurrency(cost)} por rodada.`
      );
      return {
        nextState: state,
        message: `Contrato assinado com ${profile.name}: ${formatCurrency(cost)} por rodada.`,
        success: true,
      };
    }
    case 'rescind_lawyer': {
      if (state.police.lawyerTier === 'publico') {
        return { nextState: state, message: 'Você não tem advogado particular contratado.', success: false };
      }
      const previousTier = state.police.lawyerTier;
      const previousName = LAWYER_OPTIONS[previousTier].name;
      state.police.lawyerRescindedTier = previousTier;
      state.police.lawyerRescindedStep = state.fortnightsElapsed || 0;
      state.police.lawyerTier = 'publico';
      state.police.lawyerChangedThisMonth = true;
      state.finances.lastYearExpenses = calculateProjectedMonthlyExpenses(state).total * 12;
      addTimeline(
        state,
        'policia',
        'Contrato de Advocacia Encerrado',
        `O contrato com ${previousName} foi encerrado. Sua defesa voltou para o Defensor Público até você contratar outro advogado.`
      );
      return {
        nextState: state,
        message: `Contrato com ${previousName} encerrado. Outro advogado pode ser contratado agora; ${previousName} só pode voltar na próxima rodada.`,
        success: true,
      };
    }
    case 'pay_bail': {
      const c = state.police.activeCase ? normalizeLegalCase(state.police.activeCase) : null;
      if (!c) return { nextState: state, message: 'Não há processo ativo.', success: false };
      if (c.nonBailable) {
        return {
          nextState: state,
          message: 'Crime hediondo e inafiançável! Não há direito à fiança.',
          success: false,
        };
      }
      if (!c.bailGrantedByJudge) {
        return {
          nextState: state,
          message: 'A fiança só pode ser paga após o julgamento, caso o juiz conceda esse direito.',
          success: false,
        };
      }
      if (!spendFunds(state, c.bailAmount)) {
        return { nextState: state, message: `Fiança exige ${formatCurrency(c.bailAmount)}.`, success: false };
      }
      const wasDetained = Boolean(c.detainedAwaitingTrial);
      state.police.activeCase = null;
      if (wasDetained) releaseDetentionIfNoSentence(state);
      state.police.suspicion = clampSuspicion(state.police.suspicion - 20, state.police.fugitive);
      state.police.criminalRecord.push(`${c.charge} (Fiança paga: ${formatCurrency(c.bailAmount)})`);
      addTimeline(state, 'policia', 'Fiança Concedida e Paga', `Você pagou ${formatCurrency(c.bailAmount)} conforme sentença judicial e respondeu em liberdade.`);
      return { nextState: state, message: 'Fiança quitada! Você permanece em liberdade.', success: true };
    }
    case 'accept_prison_sentence': {
      const c = state.police.activeCase;
      if (!c || !c.bailGrantedByJudge) {
        return { nextState: state, message: 'Não há sentença aguardando decisão de fiança.', success: false };
      }
      const res = applyPrisonSentenceFromBail(state, false);
      return { nextState: state, message: res.message, success: res.success };
    }
    case 'face_trial': {
      const c = state.police.activeCase;
      if (!c) return { nextState: state, message: 'Não há processo para julgar.', success: false };
      if (c.bailGrantedByJudge) {
        return {
          nextState: state,
          message: 'O juiz já proferiu a sentença. Pague a fiança ou cumpra a pena.',
          success: false,
        };
      }
      const res = resolveTrial(state, rng);
      return { nextState: state, message: res.message, success: res.success };
    }
    case 'surrender_to_police': {
      if (!state.police.fugitive || state.police.imprisoned) {
        return { nextState: state, message: 'Você não está na condição de foragido.', success: false };
      }
      const owedDays = Math.max(180, state.police.fugitiveDaysOwed || 360);
      state.police.fugitive = false;
      state.police.fugitiveDaysOwed = 0;
      const wasImprisoned = state.police.imprisoned;
      state.police.imprisoned = true;
      applyImprisonmentHappinessShock(state, wasImprisoned);
      state.police.prisonDaysLeft = owedDays;
      state.police.prisonSentenceTotalDays = owedDays;
      state.police.prisonGoodBehavior = 35;
      state.police.prisonParoleBonus = 0;
      if (!state.police.paroleLawyerReductionPreserved) {
        state.police.paroleRequiredPct = PAROLE_BASE_REQUIRED_PCT;
      }
      state.police.prisonActivitiesDoneThisMonth = [];
      state.police.suspicion = 80;
      addTimeline(
        state,
        'policia',
        'Rendição Voluntária à Justiça',
        `Você se entregou voluntariamente para cumprir ${formatPrisonRemaining(owedDays)} e renovar seus direitos de cidadão.`
      );
      return {
        nextState: state,
        message: `Você se entregou à justiça (${formatPrisonRemaining(owedDays)}). Ao concluir a pena, seus direitos civis serão restaurados.`,
        success: true,
      };
    }
    case 'prison_good_behavior': {
      if (!state.police.imprisoned) return { nextState: state, message: 'Você não está preso.', success: false };
      if (state.police.prisonDaysLeft <= 30) {
        return { nextState: state, message: 'Falta apenas 1 rodada para sua soltura; as atividades do presídio estão inativas.', success: false };
      }
      const done = state.police.prisonActivitiesDoneThisMonth || [];
      if (done.includes('prison_good_behavior') || state.police.lastBehaviorActionStep === state.fortnightsElapsed) {
        return { nextState: state, message: 'Você já registrou conduta exemplar nesta rodada. Avance 1 rodada.', success: false };
      }
      if (state.police.prisonGoodBehavior >= 100 && (state.police.prisonParoleBonus || 0) >= 35) {
        return { nextState: state, message: 'Sua conduta já está Excelente e o bônus de condicional está no máximo.', success: false };
      }
      state.police.lastBehaviorActionStep = state.fortnightsElapsed;
      state.police.prisonActivitiesDoneThisMonth = [...done, 'prison_good_behavior'];
      state.police.prisonGoodBehavior = clamp((state.police.prisonGoodBehavior ?? 20) + 10);
      state.police.prisonParoleBonus = Math.min(35, (state.police.prisonParoleBonus || 0) + 4);
      markMonthlyActivity(state, 'boostedLoyalty');
      return {
        nextState: state,
        message: 'Conduta exemplar registrada nesta rodada.',
        success: true,
      };
    }
    case 'prison_work_program': {
      if (!state.police.imprisoned) return { nextState: state, message: 'Você não está preso.', success: false };
      if (state.police.prisonDaysLeft <= 30) {
        return { nextState: state, message: 'Falta apenas 1 rodada para sua soltura; as atividades do presídio estão inativas.', success: false };
      }
      const done = state.police.prisonActivitiesDoneThisMonth || [];
      if (done.includes('prison_work_program')) {
        return { nextState: state, message: 'Você já trabalhou na oficina prisional nesta rodada. Avance 1 rodada.', success: false };
      }
      const summary = summarizePrisonWorkshop(
        action.stonesBroken ?? 3,
        action.perfectStrikes ?? 1
      );
      state.police.prisonActivitiesDoneThisMonth = [...done, 'prison_work_program'];
      state.police.prisonGoodBehavior = clamp((state.police.prisonGoodBehavior ?? 20) + summary.goodBehaviorGain);
      state.police.prisonParoleBonus = Math.min(35, (state.police.prisonParoleBonus || 0) + summary.paroleBonusGain);
      state.finances.cash += summary.cashEarned;
      const desiredReduction = summary.monthsReduced * 30;
      const reduced = Math.min(desiredReduction, Math.max(0, state.police.prisonDaysLeft - 30));
      state.police.prisonDaysLeft = Math.max(30, state.police.prisonDaysLeft - reduced);
      state.police.prisonTotalDaysServed += reduced;
      const reducedMonths = Math.round(reduced / 30);
      markMonthlyActivity(state, 'trainedHealth');
      return {
        nextState: state,
        message: `Oficina prisional concluída (${summary.ratingLabel}): +${formatCurrency(summary.cashEarned)}, conduta ${prisonConductLabel(state.police.prisonGoodBehavior ?? 20)}${
          reducedMonths > 0 ? ` e -${reducedMonths} ${reducedMonths === 1 ? 'rodada' : 'rodadas'} de pena` : ''
        }.`,
        success: true,
      };
    }
    case 'prison_serve_food': {
      if (!state.police.imprisoned) return { nextState: state, message: 'Você não está preso.', success: false };
      if (state.police.prisonDaysLeft <= 30) {
        return { nextState: state, message: 'Falta apenas 1 rodada para sua soltura; as atividades do presídio estão inativas.', success: false };
      }
      const done = state.police.prisonActivitiesDoneThisMonth || [];
      if (done.includes('prison_serve_food')) {
        return { nextState: state, message: 'Você já serviu comida aos presos nesta rodada. Avance 1 rodada.', success: false };
      }
      const summary = summarizePrisonCafeteria(
        action.servedPlates ?? 4,
        action.targetPlates ?? 4,
        action.spills ?? 0
      );
      state.police.prisonActivitiesDoneThisMonth = [...done, 'prison_serve_food'];
      state.police.prisonGoodBehavior = clamp((state.police.prisonGoodBehavior ?? 20) + summary.goodBehaviorGain);
      state.police.prisonRespect = clamp((state.police.prisonRespect ?? 15) + summary.respectGain);
      state.police.prisonParoleBonus = Math.min(35, (state.police.prisonParoleBonus || 0) + summary.paroleBonusGain);
      const desiredReduction = summary.monthsReduced * 30;
      const reduced = Math.min(desiredReduction, Math.max(0, state.police.prisonDaysLeft - 30));
      state.police.prisonDaysLeft = Math.max(30, state.police.prisonDaysLeft - reduced);
      state.police.prisonTotalDaysServed += reduced;
      const reducedMonths = Math.round(reduced / 30);
      markMonthlyActivity(state, 'boostedLoyalty');
      return {
        nextState: state,
        message: `Refeitório prisional concluído (${summary.ratingLabel}): conduta ${prisonConductLabel(state.police.prisonGoodBehavior ?? 20)}, +${summary.respectGain} respeito${
          reducedMonths > 0 ? ` e -${reducedMonths} ${reducedMonths === 1 ? 'rodada' : 'rodadas'} de pena` : ''
        }.`,
        success: true,
      };
    }
    case 'prison_study_program': {
      if (!state.police.imprisoned) return { nextState: state, message: 'Você não está preso.', success: false };
      if (state.police.prisonDaysLeft <= 30) {
        return { nextState: state, message: 'Falta apenas 1 rodada para sua soltura; as atividades do presídio estão inativas.', success: false };
      }
      const done = state.police.prisonActivitiesDoneThisMonth || [];
      if (done.includes('prison_study_program')) {
        return { nextState: state, message: 'Você já frequentou a biblioteca da cela nesta rodada. Avance 1 rodada.', success: false };
      }
      state.police.prisonActivitiesDoneThisMonth = [...done, 'prison_study_program'];
      state.police.prisonGoodBehavior = clamp((state.police.prisonGoodBehavior ?? 20) + 8);
      state.police.prisonParoleBonus = Math.min(35, (state.police.prisonParoleBonus || 0) + 5);
      state.character.attributes.inteligencia = clamp(state.character.attributes.inteligencia + 2);
      const reduced = Math.min(30, Math.max(0, state.police.prisonDaysLeft - 30));
      state.police.prisonDaysLeft = Math.max(30, state.police.prisonDaysLeft - reduced);
      state.police.prisonTotalDaysServed += reduced;
      markMonthlyActivity(state, 'studiedOrRead');
      return {
        nextState: state,
        message: 'Estudos na biblioteca da cela registrados com remição de pena em rodadas.',
        success: true,
      };
    }
    case 'prison_rehab_course': {
      if (!state.police.imprisoned) return { nextState: state, message: 'Você não está preso.', success: false };
      if (state.police.prisonDaysLeft <= 30) {
        return { nextState: state, message: 'Falta apenas 1 rodada para sua soltura; as atividades do presídio estão inativas.', success: false };
      }
      const done = state.police.prisonActivitiesDoneThisMonth || [];
      if (done.includes('prison_rehab_course')) {
        return { nextState: state, message: 'Você já participou do curso de ressocialização nesta rodada. Avance 1 rodada.', success: false };
      }
      state.police.prisonActivitiesDoneThisMonth = [...done, 'prison_rehab_course'];
      state.police.prisonGoodBehavior = clamp((state.police.prisonGoodBehavior ?? 20) + 12);
      state.police.prisonParoleBonus = Math.min(35, (state.police.prisonParoleBonus || 0) + 8);
      state.character.attributes.felicidade = clamp(state.character.attributes.felicidade + 4);
      markMonthlyActivity(state, 'boostedLoyalty');
      return {
        nextState: state,
        message: 'Curso de ressocialização concluído com sucesso.',
        success: true,
      };
    }
    case 'prison_parole': {
      // Desfecho antigo não reabre a cena: só a audiência de agora registra.
      state.police.paroleOutcome = null;
      if (!state.police.imprisoned) return { nextState: state, message: 'Você não está preso.', success: false };
      const elig = getParoleEligibility(state);
      if (!elig.eligible) {
        const missing: string[] = [];
        if (!elig.hasServedEnough) {
          missing.push(`cumprir pelo menos ${elig.requiredPct}% da pena (atual: ${elig.servedPct}%)`);
        }
        if (state.police.paroleRevokedNoParole) {
          missing.push('cumprir 100% da pena, sem nova liberdade condicional após a revogação');
        }
        if (!elig.hasGoodBehavior) {
          missing.push(`alcançar conduta Boa (atual: ${prisonConductLabel(elig.goodBehavior)})`);
        }
        return {
          nextState: state,
          message: `Condicional indisponível: é necessário ${missing.join(' e ')}.`,
          success: false,
        };
      }
      if (state.fortnightsElapsed - (state.police.lastParoleAttemptStep ?? -99) < 2) {
        return {
          nextState: state,
          message: 'Aguarde pelo menos 2 rodadas entre pedidos de liberdade condicional.',
          success: false,
        };
      }
      state.police.lastParoleAttemptStep = state.fortnightsElapsed;
      const chance = calculateParoleChance(state);
      const pct = Math.round(chance * 100);
      const remainingDays = Math.max(0, state.police.prisonDaysLeft || 0);
      const remainingRounds = Math.max(1, Math.ceil(remainingDays / 30));
      if (rng() < chance) {
        // Concedida não zera a pena: o restante segue em prisonDaysLeft e
        // diminui a cada rodada em liberdade; crime novo revoga.
        state.police.imprisoned = false;
        state.police.fugitive = false;
        state.police.fugitiveDaysOwed = 0;
        state.police.paroleActive = true;
        state.police.paroleDaysLeft = remainingDays;
        state.police.paroleRoundsLeft = remainingRounds;
        state.police.paroleSentenceTotalDays = Math.max(
          remainingDays,
          state.police.prisonSentenceTotalDays || remainingDays
        );
        state.police.prisonActivitiesDoneThisMonth = [];
        const message = `Liberdade condicional concedida! Você está livre, mas restam ${formatPrisonRemaining(remainingDays)} de pena em condicional.`;
        state.police.paroleOutcome = {
          granted: true,
          message,
          chancePct: pct,
          daysLeft: remainingDays,
          roundsLeft: remainingRounds,
          step: state.fortnightsElapsed || 0,
        };
        addTimeline(
          state,
          'policia',
          'Liberdade Condicional',
          `Seu pedido de liberdade condicional foi aceito pelo juiz. Você saiu em liberdade com ${formatPrisonRemaining(remainingDays)} de pena restante para cumprir em condicional.`
        );
        return { nextState: state, message, success: true };
      }
      const message = `O juiz negou a condicional (chance estimada: ${pct}%). Continue as atividades de reabilitação ou reforce sua defesa jurídica.`;
      // Negada também registra o desfecho: a tela abre a cena do juiz mesmo
      // com success falso, sem precisar inferir pelo texto da mensagem.
      state.police.paroleOutcome = {
        granted: false,
        message,
        chancePct: pct,
        daysLeft: remainingDays,
        roundsLeft: remainingRounds,
        step: state.fortnightsElapsed || 0,
      };
      addTimeline(
        state,
        'policia',
        'Condicional Negada',
        `O juiz negou seu pedido de liberdade condicional. Restam ${formatPrisonRemaining(remainingDays)} de pena para cumprir.`
      );
      return {
        nextState: state,
        message,
        success: false,
      };
    }
    case 'prison_escape': {
      if (!state.police.imprisoned) return { nextState: state, message: 'Você não está preso.', success: false };
      if (state.police.activeCase?.mandatoryTrial) {
        return {
          nextState: state,
          message: 'Você está sob custódia aguardando o julgamento. Não há como fugir agora.',
          success: false,
        };
      }
      const bonus = typeof action.escapeBonus === 'number' ? Math.max(0, Math.min(0.28, action.escapeBonus)) : 0;
      const escapeChance = Math.min(
        0.85,
        (state.character.attributes.inteligencia + state.character.attributes.saude) / 360 + bonus
      );
      if (rng() < escapeChance) {
        const owed = Math.max(360, state.police.prisonDaysLeft);
        if (state.police.activeCase?.detainedAwaitingTrial) {
          state.police.activeCase.detainedAwaitingTrial = false;
          state.police.activeCase.trialPrepRoundsLeft = undefined;
        }
        state.police.imprisoned = false;
        clearParoleFields(state);
        state.police.prisonDaysLeft = 0;
        state.police.prisonSentenceTotalDays = 0;
        state.police.prisonParoleBonus = 0;
      state.police.paroleRequiredPct = PAROLE_BASE_REQUIRED_PCT;
        state.police.prisonActivitiesDoneThisMonth = [];
        state.police.fugitive = true;
        state.police.fugitiveDaysOwed = owed;
        state.police.suspicion = 200;
        state.police.underInvestigation = true;
        state.character.job = null;
        state.character.jobAsCover = false;
        addTimeline(
          state,
          'policia',
          'Fuga do Presídio · Procurado (200%)',
          'Você escapou da penitenciária! A polícia colocou caçada constante em 200% e seus direitos civis foram suspensos.'
        );
        return {
          nextState: state,
          message: 'Fuga bem-sucedida! Você agora é FORAGIDO (200% procurado) com direitos civis suspensos.',
          success: true,
        };
      }
      const penaltyMonths = 48;
      state.police.prisonDaysLeft += penaltyMonths * 30;
      state.police.prisonSentenceTotalDays =
        (state.police.prisonSentenceTotalDays || state.police.prisonDaysLeft) + penaltyMonths * 30;
      state.police.prisonGoodBehavior = clamp(state.police.prisonGoodBehavior - 25);
      state.police.prisonParoleBonus = Math.floor((state.police.prisonParoleBonus || 0) / 2);
      state.character.attributes.saude = clamp(state.character.attributes.saude - 18);
      if (
        rollLethalRisk(
          state,
          0.14,
          'Atingido mortalmente por disparos dos guardas durante tentativa de fuga da penitenciária.',
          rng
        )
      ) {
        return { nextState: state, message: state.character.deathReason || 'Você morreu durante a tentativa de fuga.', success: false };
      }
      addTimeline(state, 'policia', 'Tentativa de Fuga Frustrada', `Sua tentativa falhou e rendeu +${penaltyMonths} rodadas de pena.`);
      return { nextState: state, message: `Fuga frustrada! Pena estendida em +${penaltyMonths} rodadas.`, success: false };
    }
    case 'cultivate_contact': {
      if (state.character.age < 18) {
        return { nextState: state, message: 'Contatos políticos e judiciais ficam disponíveis a partir dos 18 anos.', success: false };
      }
      if (!state.police.politicalContacts || state.police.politicalContacts.length !== 3) {
        state.police.politicalContacts = createInitialPoliticalContacts();
      }
      const contact = state.police.politicalContacts.find((c) => c.id === action.role);
      if (!contact) return { nextState: state, message: 'Contato não encontrado.', success: false };
      if (contact.lastActionTick === state.fortnightsElapsed) {
        return { nextState: state, message: `Você já cultivou influência com ${contact.name} nesta rodada.`, success: false };
      }
      if (contact.influence >= 100) {
        return { nextState: state, message: `Sua influência junto a ${contact.name} já está no máximo (100%).`, success: false };
      }
      if (!spendFunds(state, contact.bribeCost)) {
        return {
          nextState: state,
          message: `São necessários ${formatCurrency(contact.bribeCost)} para cultivar influência com ${contact.roleTitle}.`,
          success: false,
        };
      }
      contact.lastActionTick = state.fortnightsElapsed;
      const lifestyle = calculateLifestyleStatus(state);
      const gain = 22 + Math.floor(lifestyle.summitCredibilityBonus / 2);
      contact.influence = clamp(contact.influence + gain);
      markMonthlyActivity(state, 'boostedReputation');
      if (rng() < 0.14 && !state.police.fugitive) {
        state.police.suspicion = clampSuspicion(state.police.suspicion + 6, state.police.fugitive);
        return {
          nextState: state,
          message: `Influência com ${contact.name} subiu para ${contact.influence}%, mas um rumor discreto gerou +6 de suspeita.`,
          success: true,
        };
      }
      addTimeline(
        state,
        'policia',
        `Contato Cultivado: ${contact.roleTitle}`,
        `Você estreitou laços nos bastidores com ${contact.name} (influência atual: ${contact.influence}%).`
      );
      return {
        nextState: state,
        message: `Influência com ${contact.name} (${contact.roleTitle}) elevada para ${contact.influence}%!`,
        success: true,
      };
    }
    case 'call_political_favor': {
      if (state.character.age < 18) {
        return { nextState: state, message: 'Favores políticos ficam disponíveis a partir dos 18 anos.', success: false };
      }
      if (!state.police.politicalContacts || state.police.politicalContacts.length !== 3) {
        state.police.politicalContacts = createInitialPoliticalContacts();
      }
      const contact = state.police.politicalContacts.find((c) => c.id === action.role);
      if (!contact) return { nextState: state, message: 'Contato não encontrado.', success: false };
      if (contact.influence < 30) {
        return {
          nextState: state,
          message: `Influência insuficiente com ${contact.name} (${contact.influence}%/30% mínimos). Cultive o contato primeiro.`,
          success: false,
        };
      }
      if (action.role === 'delegado') {
        if (state.police.imprisoned || state.police.fugitive) {
          return { nextState: state, message: 'O delegado não pode abafar inquéritos enquanto você estiver preso ou foragido.', success: false };
        }
        if (state.police.suspicion <= 0) {
          return { nextState: state, message: 'Sua suspeita policial já está zerada.', success: false };
        }
        if (!spendFunds(state, contact.favorCost)) {
          return { nextState: state, message: `São necessários ${formatCurrency(contact.favorCost)} para acionar este favor.`, success: false };
        }
        contact.influence = clamp(contact.influence - 30);
        state.police.suspicion = clamp(state.police.suspicion - 28);
        state.police.underInvestigation = state.police.suspicion >= 40;
        addTimeline(state, 'policia', `Favor do Delegado (${contact.name})`, 'Inquéritos secundários foram engavetados discretamente (-28 Suspeita).');
        return { nextState: state, message: `${contact.name} abafou o inquérito! Suspeita reduzida em -28.`, success: true };
      }
      if (action.role === 'juiz') {
        if (!state.police.activeCase && !state.police.imprisoned) {
          return { nextState: state, message: 'Este favor exige um processo ativo ou pena prisional em curso.', success: false };
        }
        if (!spendFunds(state, contact.favorCost)) {
          return { nextState: state, message: `São necessários ${formatCurrency(contact.favorCost)} para acionar o magistrado.`, success: false };
        }
        contact.influence = clamp(contact.influence - 30);
        if (state.police.activeCase) {
          normalizeLegalCase(state.police.activeCase);
          state.police.activeCase.evidenceStrength = Math.max(15, state.police.activeCase.evidenceStrength - 30);
          for (const charge of state.police.activeCase.charges ?? []) {
            charge.bailAmount = Math.round(charge.bailAmount * 0.55);
          }
          state.police.activeCase.bailAmount = Math.max(
            5000,
            (state.police.activeCase.charges ?? []).reduce((sum, charge) => sum + charge.bailAmount, 0)
          );
          addTimeline(state, 'policia', `Intervenção Judicial (${contact.name})`, 'Provas chave do processo foram anuladas e a fiança foi reduzida.');
          return {
            nextState: state,
            message: `${contact.name} anulou provas-chave (-30% força das provas) e reduziu a fiança para ${formatCurrency(state.police.activeCase.bailAmount)}!`,
            success: true,
          };
        }
        const reducedDays = Math.min(180, Math.max(0, state.police.prisonDaysLeft - 30));
        state.police.prisonDaysLeft = Math.max(30, state.police.prisonDaysLeft - reducedDays);
        state.police.prisonTotalDaysServed += reducedDays;
        state.police.prisonParoleBonus = Math.min(35, (state.police.prisonParoleBonus || 0) + 15);
        addTimeline(state, 'policia', `Revisão de Pena (${contact.name})`, 'Seu contato no tribunal antecipou a progressão de regime e reforçou a condicional.');
        return {
          nextState: state,
          message: `${contact.name} concedeu revisão favorável (-6 rodadas de pena e +15% bônus de condicional)!`,
          success: true,
        };
      }
      // politico
      if (state.police.imprisoned) {
        return { nextState: state, message: 'Indisponível enquanto estiver preso.', success: false };
      }
      if (!spendFunds(state, contact.favorCost)) {
        return { nextState: state, message: `São necessários ${formatCurrency(contact.favorCost)} para acionar a blindagem política.`, success: false };
      }
      contact.influence = clamp(contact.influence - 30);
      state.police.politicalBusinessShieldMonths = Math.max(state.police.politicalBusinessShieldMonths || 0, 3);
      gainReputation(state, 4);
      if (!state.police.fugitive) {
        state.police.suspicion = clamp(state.police.suspicion - 6);
      }
      if (state.dynasty) state.dynasty.streetRespect = clamp(state.dynasty.streetRespect + 3);
      addTimeline(
        state,
        'policia',
        `Blindagem Política (${contact.name})`,
        'Seus negócios receberam proteção contra fiscalização fiscal pelas próximas 3 rodadas.'
      );
      return {
        nextState: state,
        message: `${contact.name} blindou seus negócios por 3 rodadas contra a Receita e reforçou seu prestígio (+4 Reputação)!`,
        success: true,
      };
    }
  }
}

export function continueAsHeir(
  prevState: GameState,
  rng: () => number = Math.random,
  chosenHeirId?: string
): GameState | null {
  const chosen = chosenHeirId
    ? prevState.relationships.find((r) => r.id === chosenHeirId && r.role === 'Filho(a)' && r.alive)
    : undefined;
  const livingMaleChild = prevState.relationships.find(
    (r) => r.role === 'Filho(a)' && r.alive && r.gender === 'M'
  );
  const livingChild =
    chosen || livingMaleChild || prevState.relationships.find((r) => r.role === 'Filho(a)' && r.alive);
  if (!livingChild) return null;

  const netWorth = Math.max(0, calculateNetWorth(prevState));
  const inherited = Math.round(netWorth * 0.65);
  const [rawFirst, ...rest] = livingChild.name.split(' ');
  const first =
    livingChild.gender === 'M' && rawFirst
      ? rawFirst
      : MALE_NAMES[Math.floor(rng() * MALE_NAMES.length)];
  const familyLastName = rest.join(' ') || prevState.character.lastName;
  const heirAge = Math.max(18, Math.min(35, livingChild.age || 18));
  const currentParentYear = getCurrentYear(prevState.character);
  const nextState = createNewLife(
    {
      firstName: first,
      lastName: familyLastName,
      birthCity: prevState.character.birthCity,
      country: prevState.character.country,
      avatar: { ...DEFAULT_AVATAR, ...livingChild.avatar, gender: 'M' },
      birthYear: currentParentYear - heirAge,
    },
    rng,
    prevState.careerStats.generation + 1,
    inherited
  );

  // Build deep Dynasty & Family Tree legacy from fallen patriarch
  const prevDynasty = getDynastyState(prevState);
  const prevOrg = prevState.membership
    ? prevState.organizations.find((o) => o.id === prevState.membership?.orgId)
    : undefined;

  const fallenAncestor: DynastyAncestor = {
    id: `anc_${prevState.careerStats.generation}_${Date.now()}`,
    fullName: `${prevState.character.firstName} ${prevState.character.lastName}`,
    generation: prevState.careerStats.generation,
    ageAtDeath: prevState.character.age,
    peakNetWorth: Math.max(netWorth, prevState.careerStats.peakNetWorth),
    highestRank: prevState.membership
      ? getOrgRankLabel(prevState.membership.rank, prevState.membership.orgId)
      : prevState.character.job?.title ?? 'Associado',
    orgName: prevOrg?.name,
    deathReason: prevState.character.deathReason || 'Causas naturais.',
    avatar: { ...prevState.character.avatar },
  };

  const rankRespectBonus = prevState.membership
    ? (MAFIA_RANKS.indexOf(prevState.membership.rank) + 1) * 4
    : 4;
  const nextStreetRespect = clamp(
    prevDynasty.streetRespect + 10 + rankRespectBonus + (netWorth >= 500000 ? 6 : 0),
    10,
    100
  );

  const newEnemies = new Set<string>(prevDynasty.inheritedEnemies || []);
  prevState.relationships
    .filter((r) => r.role === 'Rival' && r.alive)
    .slice(0, 2)
    .forEach((r) => newEnemies.add(r.name));
  if (prevOrg) {
    const hostileOrg = prevState.organizations.find(
      (o) => o.id !== prevOrg.id && (prevOrg.relations[o.id] ?? 0) < -15
    );
    if (hostileOrg) newEnemies.add(hostileOrg.name);
  }

  nextState.dynasty = {
    familyName: prevDynasty.familyName || familyLastName,
    streetRespect: nextStreetRespect,
    ancestors: [...prevDynasty.ancestors, fallenAncestor],
    inheritedEnemies: Array.from(newEnemies).slice(0, 5),
    totalAccumulatedWealth: prevDynasty.totalAccumulatedWealth + Math.max(0, netWorth),
  };

  nextState.character.age = heirAge;
  nextState.character.educationLevel = 'Ensino Médio';
  nextState.clothingUnlocked = true;
  nextState.clothingReputationBonus = 0;

  // Apply inherited street respect & organization reputation to the heir
  const repBoost = Math.round(nextStreetRespect * 0.22);
  gainReputation(nextState, repBoost);
  if (prevOrg) {
    addOrgReputation(nextState, prevOrg.id, Math.min(55, 20 + Math.round(nextStreetRespect * 0.25)));
  }

  nextState.startingOrigin = 'herdeiro';
  nextState.roundNumber = 1;
  nextState.sandbox = createDefaultSandboxState('herdeiro');

  addTimeline(
    nextState,
    'vida',
    `Legado da Dinastia ${nextState.dynasty.familyName} (Geração ${nextState.careerStats.generation})`,
    `Você assumiu o sobrenome de ${fallenAncestor.fullName} com ${formatCurrency(inherited)} em herança e ${nextStreetRespect}/100 de respeito nas ruas.`
  );

  return nextState;
}

/** Migrate v1, v2 & v3 saves cleanly into v4 (1960-2005, SP/RJ, 1-month ticks, degree careers) */
function migrateSaveState(parsed: GameState): GameState {
  if (!parsed.lifeId) {
    const safeName = `${parsed.character?.firstName || 'vida'}_${parsed.character?.lastName || 'legado'}`
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_');
    parsed.lifeId = `life_legacy_${safeName}`;
  }
  const rawAttr = parsed.character.attributes as unknown as Record<string, number>;
  if (rawAttr && (rawAttr.saude === undefined || rawAttr.reputacao === undefined || rawAttr.felicidade === undefined)) {
    const oldSaude = rawAttr.vitalidade ?? rawAttr.saude ?? 80;
    const oldRep = rawAttr.prestigio ?? rawAttr.reputacao ?? rawAttr.carisma ?? 35;
    parsed.character.attributes = {
      saude: clamp(oldSaude),
      felicidade: clamp(rawAttr.felicidade ?? 68),
      inteligencia: clamp(rawAttr.inteligencia ?? 50),
      reputacao: clamp(oldRep),
      lealdade: clamp(rawAttr.lealdade ?? 55),
    };
  }

  // Migrar cidade para New Nort
  parsed.character.country = 'New Nort';
  parsed.character.birthCity = 'New Nort';
  if (parsed.finances?.vehicles) {
    parsed.finances.vehicles.forEach((v) => {
      if (v.monthsOwned === undefined) v.monthsOwned = 0;
      if (v.rentedFromStore === undefined) v.rentedFromStore = false;
      if (v.rentedFromStore) {
        v.rentalCostPerRound = rentalCostPerRound(v.value);
      }
    });
  }
  if (parsed.finances?.properties) {
    parsed.finances.properties.forEach((prop) => {
      if (prop.rentedFromStore === undefined) prop.rentedFromStore = false;
      if (prop.rentedFromStore) {
        prop.rentalCostPerRound = rentalCostPerRound(prop.value);
      }
      const tpl = PROPERTY_CATALOG.find(
        (t) => t.variantId === prop.variantId || (prop.image && t.image === prop.image)
      );
      if (tpl) {
        prop.name = tpl.name;
        prop.type = tpl.type;
        prop.styleDesc = tpl.styleDesc;
        // Imagem sempre a do catálogo atual: saves antigos guardavam o
        // caminho da imagem anterior (ex.: casa com carro na garagem).
        prop.image = tpl.image;
      }
    });
  }

  if (!parsed.character.currentMonth) parsed.character.currentMonth = 1;
  parsed.character.currentDay = 1;
  if (!parsed.fortnightsElapsed) parsed.fortnightsElapsed = 0;
  if (!parsed.character.baseAttributes) {
    parsed.character.baseAttributes = computeAttributeBaselineFloor(parsed.character.attributes);
  } else {
    parsed.character.baseAttributes = {
      saude: Math.min(parsed.character.baseAttributes.saude, 20),
      felicidade: Math.min(parsed.character.baseAttributes.felicidade, 5),
      inteligencia: Math.min(parsed.character.baseAttributes.inteligencia, 10),
      reputacao: 0,
      lealdade: 0,
    };
  }
  if (!parsed.monthlyActivityTracker) {
    parsed.monthlyActivityTracker = createEmptyActivityTracker();
  }
  if (parsed.monthlyDevActionsUsed === undefined) parsed.monthlyDevActionsUsed = 0;
  if (!parsed.monthlyActivityCounts) parsed.monthlyActivityCounts = {};
  if (parsed.monthlyCheckupUsed === undefined) parsed.monthlyCheckupUsed = false;
  if (parsed.monthlyLeisureUsed === undefined) parsed.monthlyLeisureUsed = false;
  if (parsed.monthlyFatherLessonUsed === undefined) parsed.monthlyFatherLessonUsed = false;
  if (parsed.monthlyYouthActionUsed === undefined) parsed.monthlyYouthActionUsed = false;
  if (parsed.character.avatar) {
    parsed.character.avatar.gender = 'M';
  }
  // Tons de pele removidos na décima quarta rodada (3, 4, 5 e 8) viram o
  // tom mantido mais próximo em qualquer personagem guardado no save.
  const normalizeSavedSkinTones = (value: unknown): void => {
    if (!value || typeof value !== 'object') return;
    if (Array.isArray(value)) {
      value.forEach(normalizeSavedSkinTones);
      return;
    }
    const record = value as Record<string, unknown>;
    if (typeof record.skinTone === 'string') {
      record.skinTone = normalizeAvatarSkinTone(record.skinTone);
    }
    Object.values(record).forEach(normalizeSavedSkinTones);
  };
  normalizeSavedSkinTones(parsed);

  if (parsed.membership) {
    if (parsed.membership.monthsInOrg === undefined) {
      parsed.membership.monthsInOrg = (parsed.membership.yearsInOrg || 0) * 12;
    }
    if (parsed.membership.notoriety === undefined) {
      parsed.membership.notoriety = clamp((parsed.membership.missionsCompleted || 0) * 4, 0, 100);
    }
    if (parsed.membership.totalMafiaProfit === undefined) {
      parsed.membership.totalMafiaProfit = 0;
    }
    if (parsed.membership.totalTributePaid === undefined) {
      parsed.membership.totalTributePaid = 0;
    }
  }

  if (parsed.character.enrolledCourseId === undefined) parsed.character.enrolledCourseId = null;
  if (parsed.character.courseMonthsCompleted === undefined) parsed.character.courseMonthsCompleted = 0;
  if (parsed.character.coursePerformance === undefined) {
    parsed.character.coursePerformance = parsed.character.enrolledCourseId ? 65 : 0;
  }
  if (!Array.isArray(parsed.character.completedDegrees)) parsed.character.completedDegrees = [];
  if (
    parsed.character.educationLevel === 'Infância' ||
    parsed.character.educationLevel === 'Ensino Fundamental'
  ) {
    parsed.character.educationLevel = getSchoolStageForAge(parsed.character.age);
  }
  if (parsed.character.jobAsCover === undefined) parsed.character.jobAsCover = false;
  if (parsed.pendingMafiaChoice === undefined) parsed.pendingMafiaChoice = false;

  if (parsed.character.job) {
    const matchedJob = JOBS_CATALOG.find((j) => j.id === parsed.character.job?.id);
    if (!matchedJob) {
      parsed.character.job = null;
      parsed.character.jobAsCover = false;
    } else {
      parsed.character.job = {
        ...matchedJob,
        yearsWorked: parsed.character.job.yearsWorked ?? 0,
      };
    }
  }

  const mapLegacyOrgId = (id?: string): string | undefined => {
    if (!id) return id;
    if (id === 'ermanos' || id === 'lo_ermanos') return 'belladonna';
    if (id === 'volkov') return 'ndrangheta';
    if (id === 'mikush') return 'camorra';
    return id;
  };

  if (parsed.character) {
    parsed.character.birthCity = 'New Nort';
    parsed.character.country = 'New Nort';
    if (parsed.character.schoolGrade === undefined) {
      parsed.character.schoolGrade = 74;
    }
  }

  if (Array.isArray(parsed.organizations)) {
    parsed.organizations = parsed.organizations
      .filter((o) => o.id !== 'ermanos' && o.id !== 'lo_ermanos')
      .map((o) => {
        const mappedId = mapLegacyOrgId(o.id) || o.id;
        const baseOrg = INITIAL_ORGANIZATIONS.find((b) => b.id === mappedId);
        const cleanedRelations: Record<string, number> = {};
        for (const [k, v] of Object.entries(o.relations || {})) {
          if (k !== 'ermanos' && k !== 'lo_ermanos') {
            cleanedRelations[mapLegacyOrgId(k) || k] = v;
          }
        }
        return {
          ...o,
          id: mappedId,
          name: baseOrg && (o.id === 'volkov' || o.id === 'mikush') ? baseOrg.name : o.name,
          leader: baseOrg && (o.id === 'volkov' || o.id === 'mikush') ? baseOrg.leader : o.leader,
          specialty: baseOrg && (o.id === 'volkov' || o.id === 'mikush') ? baseOrg.specialty : o.specialty,
          relations: cleanedRelations,
          countryCode: 'IT',
          countryName: baseOrg?.countryName || 'Itália',
          leaderAvatar: o.leaderAvatar || baseOrg?.leaderAvatar || generateNpcAvatar('M'),
        };
      });
  }

  if (parsed.membership) {
    parsed.membership.orgId = mapLegacyOrgId(parsed.membership.orgId) || 'belladonna';
  }

  if (parsed.orgReputations) {
    const remapped: Record<string, number> = {};
    for (const [k, v] of Object.entries(parsed.orgReputations)) {
      const mapped = mapLegacyOrgId(k) || k;
      remapped[mapped] = Math.max(remapped[mapped] ?? 0, v);
    }
    parsed.orgReputations = remapped;
  }

  // Territórios antigos de versões anteriores viram os cinco distritos
  // atuais de New Nort, preservando o controle do jogador (o maior entre os
  // territórios que caem no mesmo distrito).
  const LEGACY_TERRITORY_DISTRICT: Record<string, string> = {
    cais_norte: 'orkle',
    centro_financeiro: 'corino',
    colina_real: 'atlantic',
    porto_velho: 'orkle',
    bairro_dourado: 'corino',
    vila_antiga: 'bronx',
    zona_industrial: 'sabar',
    distrito_sul: 'bronx',
  };
  const LEGACY_TERRITORY_NAME: Record<string, string> = {
    'Cais do Norte': 'Orkle',
    'Centro Financeiro': 'Corino',
    'Colina Real': 'Atlantic',
    'Porto Velho': 'Orkle',
    'Bairro Dourado': 'Corino',
    'Vila Antiga': 'Bronx',
    'Zona Industrial': 'Nort Dange',
    'Distrito Sul': 'Bronx',
  };
  const renameLegacyTerritory = (text: string): string => {
    let out = text;
    for (const [oldName, newName] of Object.entries(LEGACY_TERRITORY_NAME)) {
      out = out.split(oldName).join(newName);
    }
    return out;
  };
  {
    const savedTerritories = Array.isArray(parsed.territories) ? parsed.territories : [];
    parsed.territories = INITIAL_TERRITORIES.map((district) => {
      const merged = savedTerritories.filter(
        (t) => (LEGACY_TERRITORY_DISTRICT[t.id] || t.id) === district.id
      );
      if (merged.length === 0) return { ...district };
      return {
        ...district,
        playerControl: Math.max(...merged.map((t) => t.playerControl || 0)),
        disputeLevel: Math.max(...merged.map((t) => t.disputeLevel || 0)),
        influence: Math.max(district.influence, ...merged.map((t) => t.influence || 0)),
      };
    });
    if (parsed.character?.homeTerritoryId) {
      parsed.character.homeTerritoryId =
        LEGACY_TERRITORY_DISTRICT[parsed.character.homeTerritoryId] ||
        parsed.character.homeTerritoryId;
    }
    if (parsed.activeRivalConflict?.territoryId) {
      parsed.activeRivalConflict.territoryId =
        LEGACY_TERRITORY_DISTRICT[parsed.activeRivalConflict.territoryId] ||
        parsed.activeRivalConflict.territoryId;
      parsed.activeRivalConflict.title = renameLegacyTerritory(parsed.activeRivalConflict.title || '');
      parsed.activeRivalConflict.description = renameLegacyTerritory(
        parsed.activeRivalConflict.description || ''
      );
    }
  }

  if (Array.isArray(parsed.relationships)) {
    parsed.relationships = parsed.relationships.map((r) => {
      const rawRole = r.role as string;
      const role =
        rawRole === 'Namorado(a)'
          ? 'Namorada'
          : rawRole === 'Cônjuge'
          ? 'Esposa'
          : r.role;
      const gender: 'M' | 'F' =
        role === 'Mãe' || role === 'Esposa' || role === 'Namorada'
          ? 'F'
          : r.gender || 'M';
      let orgId = mapLegacyOrgId(r.orgId);
      let mafiaRank = r.mafiaRank;
      const orgObj = orgId
        ? (parsed.organizations || INITIAL_ORGANIZATIONS).find((o) => o.id === orgId)
        : undefined;
      const profession =
        r.profession ||
        assignNpcProfession(role, r.age || 25, gender, orgObj?.name, mafiaRank, Math.random, orgObj?.id);
      return {
        ...r,
        role,
        gender,
        orgId,
        mafiaRank,
        profession,
        avatar: (() => {
          const avatar = r.avatar || generateNpcAvatar(gender);
          return {
            ...avatar,
            gender,
            hairStyle: normalizeHairStyleForGender(gender, avatar.hairStyle),
            facialHair: gender === 'F' ? ('nenhum' as const) : avatar.facialHair,
          };
        })(),
      };
    });
  }

  // Proteções de extorsão de saves antigos viram pagadores fixos gerenciáveis:
  // valores saneados e comércio repetido consolidado em um pagador só.
  if (Array.isArray(parsed.extortionProtections)) {
    const byBusiness = new Map<string, ExtortionProtection>();
    for (const raw of parsed.extortionProtections) {
      if (!raw || typeof raw.businessName !== 'string' || !raw.businessName) continue;
      const protection: ExtortionProtection = {
        ...raw,
        id: typeof raw.id === 'string' && raw.id ? raw.id : `protecao_${byBusiness.size}`,
        businessType: typeof raw.businessType === 'string' && raw.businessType ? raw.businessType : 'Comércio',
        businessName: stripExtortionBusinessCategory(raw.businessName, raw.businessType),
        ownerName: typeof raw.ownerName === 'string' && raw.ownerName ? raw.ownerName : 'Dono do comércio',
        monthlyAmount: clampExtortionDemand(Number(raw.monthlyAmount) || 1000),
        fear: clamp(Math.round(Number(raw.fear) || 0)),
        resentment: clamp(Math.round(Number(raw.resentment) || 0)),
        wealth: clamp(Math.round(Number(raw.wealth) || 0)),
        personality: raw.personality || 'pragmatico',
        broken: Boolean(raw.broken),
        monthsPaid: Math.max(0, Math.round(Number(raw.monthsPaid) || 0)),
        overdueRounds: raw.broken ? 0 : Math.max(0, Math.round(Number(raw.overdueRounds) || 0)),
      };
      const existing = byBusiness.get(protection.businessName);
      if (!existing || (existing.broken && !protection.broken)) {
        byBusiness.set(protection.businessName, protection);
      }
    }
    parsed.extortionProtections = [...byBusiness.values()];
  } else {
    parsed.extortionProtections = [];
  }

  if (Array.isArray(parsed.businesses)) {
    parsed.businesses = parsed.businesses.map((b) => ({
      ...b,
      accountant: b.accountant ?? null,
    }));
  }

  if (parsed.finances) {
    if (!Array.isArray(parsed.finances.properties)) parsed.finances.properties = [];
    if (!Array.isArray(parsed.finances.vehicles)) parsed.finances.vehicles = [];
    if (!Array.isArray(parsed.finances.debts)) parsed.finances.debts = [];
    if (!Array.isArray(parsed.finances.investments)) parsed.finances.investments = [];
    if (!Number.isFinite(parsed.finances.cash)) parsed.finances.cash = 0;
    if (!Number.isFinite(parsed.finances.bankBalance)) parsed.finances.bankBalance = 0;
    if (Array.isArray(parsed.finances.properties)) {
      // Itens removidos do catálogo convertem para o equivalente novo mais
      // próximo, preservando valor, condição e vagas do save.
      const LEGACY_PROPERTY_VARIANT: Record<string, string> = {
        us_apto_pastilha_porto: 'casa_geminada_esquina_1968',
        us_sobrado_tijolo: 'sobrado_colonial_sacada_1954',
        us_cobertura_vista_porto: 'residencia_pedra_torreao_1978',
        us_villa_mediterranea: 'palacete_neoclassico_1992',
      };
      parsed.finances.properties = parsed.finances.properties.map((p) => {
        const fallback = [...PROPERTY_CATALOG].sort(
          (a, b) => Math.abs(a.value - (p.value || 0)) - Math.abs(b.value - (p.value || 0))
        )[0];
        const legacyId = LEGACY_PROPERTY_VARIANT[p.variantId];
        const matched =
          PROPERTY_CATALOG.find((c) => c.variantId === (legacyId || p.variantId)) || fallback;
        return {
          ...p,
          ...(legacyId ? { name: matched.name, type: matched.type } : {}),
          variantId: matched.variantId,
          agencyId: matched.agencyId,
          yearBuilt: matched.yearBuilt,
          eraMinYear: matched.eraMinYear,
          garageCapacity: p.garageCapacity ?? matched.garageCapacity,
          condition: p.condition ?? 95,
          forRent: p.forRent ?? false,
          styleDesc: matched.styleDesc,
          image: matched.image,
        };
      });
    }
    if (Array.isArray(parsed.finances.vehicles)) {
      const firstPropId = parsed.finances.properties[0]?.id || '';
      const LEGACY_VEHICLE_VARIANT: Record<string, string> = {
        fusca_1968: 'perua_rural_1969',
        kombi_furgao_1972: 'del_rey_guia_1985',
        furgao_entrega_1982: 'del_rey_guia_1985',
        picape_1961: 'cupe_gran_turismo_1991',
        corolla_2006: 'cupe_gran_turismo_1991',
        belair_1955: 'conversivel_riviera_1962',
      };
      parsed.finances.vehicles = parsed.finances.vehicles.map((v) => {
        const fallback = [...VEHICLE_CATALOG].sort(
          (a, b) => Math.abs(a.value - (v.value || 0)) - Math.abs(b.value - (v.value || 0))
        )[0];
        const legacyId = LEGACY_VEHICLE_VARIANT[v.variantId];
        const matched =
          VEHICLE_CATALOG.find((c) => c.variantId === (legacyId || v.variantId)) || fallback;
        return {
          ...v,
          ...(legacyId ? { name: matched.name, category: matched.category } : {}),
          variantId: matched.variantId,
          dealerId: matched.dealerId,
          vehicleKind: v.vehicleKind ?? matched.vehicleKind,
          garagePropertyId: v.garagePropertyId || firstPropId,
          yearBuilt: matched.yearBuilt,
          eraMinYear: matched.eraMinYear,
          condition: v.condition ?? 95,
          irreparable: v.irreparable ?? false,
          image: matched.image,
        };
      });
    }
  }

  if (parsed.police) {
    const rawPolice = parsed.police as unknown as Record<string, unknown>;
    if (parsed.police.fugitive === undefined) parsed.police.fugitive = false;
    if (parsed.police.fugitiveDaysOwed === undefined) parsed.police.fugitiveDaysOwed = 0;
    if (parsed.police.lawyerChangedThisMonth === undefined) parsed.police.lawyerChangedThisMonth = false;
    parsed.police.lawyerTier = migrateLawyerTier(parsed.police.lawyerTier as string | undefined);
    // Save antigo sem registro de encerramento: nenhum advogado bloqueado.
    if (parsed.police.lawyerRescindedTier === undefined) parsed.police.lawyerRescindedTier = null;
    if (parsed.police.lawyerRescindedStep === undefined) parsed.police.lawyerRescindedStep = -99;
    if (parsed.police.lawyerRescindedTier) {
      parsed.police.lawyerRescindedTier = migrateLawyerTier(
        parsed.police.lawyerRescindedTier as string
      );
    }
    if (parsed.police.prisonDaysLeft === undefined) {
      const oldYears = (rawPolice.prisonYearsLeft as number) ?? 0;
      parsed.police.prisonDaysLeft = oldYears * 360;
    }
    if (parsed.police.prisonSentenceTotalDays === undefined) {
      parsed.police.prisonSentenceTotalDays = parsed.police.imprisoned
        ? Math.max(parsed.police.prisonDaysLeft || 360, 360)
        : 0;
    }
    if (parsed.police.prisonTotalDaysServed === undefined) {
      const oldServed = (rawPolice.prisonTotalYearsServed as number) ?? 0;
      parsed.police.prisonTotalDaysServed = oldServed * 360;
    }
    if (parsed.police.prisonGoodBehavior === undefined) parsed.police.prisonGoodBehavior = 20;
    if (parsed.police.prisonParoleBonus === undefined) parsed.police.prisonParoleBonus = 0;
    if (parsed.police.paroleRequiredPct === undefined) parsed.police.paroleRequiredPct = PAROLE_BASE_REQUIRED_PCT;
    // Save antigo sem condicional ativa ganha os campos zerados; save com
    // condicional mantém o restante sincronizado entre dias e rodadas.
    if (parsed.police.paroleActive === undefined) parsed.police.paroleActive = false;
    if (parsed.police.paroleRevokedNoParole === undefined) parsed.police.paroleRevokedNoParole = false;
    if (parsed.police.paroleDaysLeft === undefined) {
      parsed.police.paroleDaysLeft = parsed.police.paroleActive
        ? Math.max(0, parsed.police.prisonDaysLeft || 0)
        : 0;
    }
    if (parsed.police.imprisoned || (parsed.police.paroleDaysLeft || 0) <= 0) {
      parsed.police.paroleActive = false;
      parsed.police.paroleDaysLeft = 0;
      parsed.police.paroleRoundsLeft = 0;
      parsed.police.paroleSentenceTotalDays = 0;
    } else {
      parsed.police.prisonDaysLeft = parsed.police.paroleDaysLeft;
      parsed.police.paroleRoundsLeft = Math.ceil((parsed.police.paroleDaysLeft || 0) / 30);
      if (parsed.police.paroleSentenceTotalDays === undefined) {
        parsed.police.paroleSentenceTotalDays = Math.max(
          parsed.police.paroleDaysLeft || 0,
          parsed.police.prisonSentenceTotalDays || 0
        );
      }
    }
    // Cena de audiência salva no meio não reaparece ao recarregar.
    parsed.police.paroleOutcome = null;
    if (!Array.isArray(parsed.police.prisonActivitiesDoneThisMonth)) {
      parsed.police.prisonActivitiesDoneThisMonth = [];
    }
    if (parsed.police.prisonCrimeSeverity === undefined) parsed.police.prisonCrimeSeverity = 2;
    if (parsed.police.prisonConfiscated === undefined) parsed.police.prisonConfiscated = false;
    if (parsed.police.lastParoleAttemptStep === undefined) parsed.police.lastParoleAttemptStep = -99;
    if (parsed.police.lastBehaviorActionStep === undefined) parsed.police.lastBehaviorActionStep = -99;
    if (!Array.isArray(parsed.police.politicalContacts) || parsed.police.politicalContacts.length !== 3) {
      parsed.police.politicalContacts = createInitialPoliticalContacts();
    }
    if (parsed.police.politicalBusinessShieldMonths === undefined) {
      parsed.police.politicalBusinessShieldMonths = 0;
    }
    if (parsed.police.lastRaidEscapeTick === undefined) {
      parsed.police.lastRaidEscapeTick = -99;
    }
    if (parsed.police.activeCase) {
      const ac = parsed.police.activeCase as unknown as Record<string, unknown>;
      if (ac.fortnightsPending === undefined) ac.fortnightsPending = ((ac.yearsPending as number) || 0) * 12;
      if (ac.isOrganizedCrime === undefined) ac.isOrganizedCrime = Boolean(parsed.membership);
      // Save antigo: acusação única vira lista, fiança já concedida ganha duas
      // rodadas a partir de agora e ninguém é detido retroativamente.
      normalizeLegalCase(parsed.police.activeCase);
    }
  }

  if (Array.isArray(parsed.timeline)) {
    parsed.timeline = parsed.timeline.map((t) => ({
      ...t,
      title: renameLegacyTerritory(t.title || ''),
      description: renameLegacyTerritory(t.description || ''),
      day: 1,
      month: t.month || 1,
      year: Math.min(MAX_GAME_YEAR, Math.max(GAME_START_YEAR, t.year || GAME_START_YEAR)),
    }));
  }

  if (!parsed.attributeInactivityMonths) {
    parsed.attributeInactivityMonths = createEmptyInactivityTracker();
  }
  if (parsed.clothingUnlocked === undefined) {
    parsed.clothingUnlocked = (parsed.character?.age ?? 1) >= 17;
  }
  if (!Array.isArray(parsed.ownedOutfits) || parsed.ownedOutfits.length === 0) {
    parsed.ownedOutfits = [parsed.character?.avatar?.outfit || 'terno'];
  }
  parsed.clothingReputationBonus = 0;
  if (parsed.character && parsed.character.strengthScore === undefined) {
    parsed.character.strengthScore = 0;
  }
  if (parsed.activeRivalConflict === undefined) parsed.activeRivalConflict = null;
  if (!Array.isArray(parsed.rivalActivityLog)) parsed.rivalActivityLog = [];
  if (parsed.activeStoryArc === undefined) parsed.activeStoryArc = null;
  if (!Array.isArray(parsed.completedStoryArcIds)) parsed.completedStoryArcIds = [];
  if (!parsed.dynasty) {
    parsed.dynasty = createInitialDynasty(parsed.character?.lastName || 'Bellini');
  }

  if (!parsed.lifestylePlans) {
    parsed.lifestylePlans = createDefaultLifestylePlans();
  }
  if (!parsed.health) {
    parsed.health = { activeIllness: null };
  }
  ensureOrgReputations(parsed);
  ensureSandboxState(parsed);
  // Save de versão em que o jogador surgia sem família ganha a família de sangue.
  ensureBloodFamily(parsed);
  // Sistema de repercussões removido: saves antigos têm o campo limpo.
  delete (parsed as unknown as Record<string, unknown>).consequences;
  delete (parsed as unknown as Record<string, unknown>).consequencesResolved;
  // Cena de julgamento salva no meio não reaparece ao recarregar; o veredito
  // já foi aplicado, então o campo não fica preso no save.
  delete (parsed as unknown as Record<string, unknown>).pendingTrialCutscene;
  clampAllGameStateBounds(parsed);
  parsed.version = 11;
  return parsed;
}

const TEST_SAVE_STORAGE_KEY = 'mafia_life_test_mode_save_v1';

export function createTestLife(rng: () => number = Math.random): GameState {
  const randomAvatar = generateNpcAvatar('M', rng);
  const base = createNewLife(
    {
      firstName: MALE_NAMES[Math.floor(rng() * MALE_NAMES.length)],
      lastName: LAST_NAMES[Math.floor(rng() * LAST_NAMES.length)],
      birthCity: 'New Nort',
      country: 'New Nort',
      avatar: randomAvatar,
      startingOrigin: 'associado',
      associadoFamilyMode: 'solteiro',
      startingDistrict: 'corino',
      startingAge: 24,
    },
    rng
  );
  base.isTestMode = true;
  base.finances.cash = 250000;
  base.finances.bankBalance = 100000;
  base.timeline.unshift({
    id: `tl_test_${Date.now()}`,
    age: base.character.age,
    day: 1,
    month: base.character.currentMonth,
    year: getCurrentYear(base.character),
    category: 'vida',
    title: 'Modo Teste Sandbox ativado',
    description:
      'Personagem adulto iniciado com sua família de sangue e atributos 100 (Reputação 0), $250.000 em caixa e $100.000 no banco. Use Configurações para editar rodada, notoriedade, força, distrito, dinheiro, máfia, prisão ou relacionamentos.',
    impact: 'Sandbox',
  });
  clampAllGameStateBounds(base);
  return base;
}

function isValidParsedSave(parsed: unknown): parsed is GameState {
  if (!parsed || typeof parsed !== 'object') return false;
  const p = parsed as Partial<GameState>;
  return Boolean(p.character && p.finances && Array.isArray(p.organizations));
}

export function loadAllSavedGames(): GameState[] {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    const rawList = window.localStorage.getItem(SAVES_LIST_STORAGE_KEY);
    if (rawList) {
      const parsedList = JSON.parse(rawList);
      if (Array.isArray(parsedList)) {
        const valid: GameState[] = [];
        for (const item of parsedList.filter(isValidParsedSave)) {
          try {
            valid.push(migrateSaveState(item));
          } catch {
            // Um save inválido não derruba os demais.
          }
        }
        if (valid.length > 0) return valid;
      }
    }
    // Auto-migrate legacy single save if present
    const legacyRaw = window.localStorage.getItem(SAVE_STORAGE_KEY);
    if (legacyRaw) {
      const parsed = JSON.parse(legacyRaw);
      if (isValidParsedSave(parsed)) {
        const migrated = migrateSaveState(parsed);
        window.localStorage.setItem(SAVES_LIST_STORAGE_KEY, JSON.stringify([migrated]));
        if (migrated.lifeId) {
          window.localStorage.setItem(ACTIVE_SAVE_ID_KEY, migrated.lifeId);
        }
        return [migrated];
      }
    }
  } catch {
    return [];
  }
  return [];
}

export function saveGame(state: GameState): void {
  try {
    clampAllGameStateBounds(state);
    if (typeof window !== 'undefined' && window.localStorage) {
      if (state.isTestMode) {
        window.localStorage.setItem(TEST_SAVE_STORAGE_KEY, JSON.stringify(state));
        return;
      }
      if (!state.lifeId) {
        state.lifeId = uid('life');
      }
      const existing = loadAllSavedGames();
      const filtered = existing.filter((s) => s.lifeId !== state.lifeId);
      const updatedList = [state, ...filtered].slice(0, 12);
      window.localStorage.setItem(SAVES_LIST_STORAGE_KEY, JSON.stringify(updatedList));
      window.localStorage.setItem(ACTIVE_SAVE_ID_KEY, state.lifeId);
      window.localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(state));
    }
  } catch {
    // Ignore storage errors
  }
}

export function loadGame(): GameState | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const all = loadAllSavedGames();
      if (all.length > 0) {
        const activeId = window.localStorage.getItem(ACTIVE_SAVE_ID_KEY);
        if (activeId) {
          const found = all.find((s) => s.lifeId === activeId);
          if (found) return found;
        }
        return all[0];
      }
      const raw = window.localStorage.getItem(SAVE_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (isValidParsedSave(parsed)) {
        return migrateSaveState(parsed);
      }
    }
  } catch {
    return null;
  }
  return null;
}

export function selectSavedGame(lifeId: string): GameState | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const all = loadAllSavedGames();
    const found = all.find((s) => s.lifeId === lifeId);
    if (!found) return null;
    window.localStorage.setItem(ACTIVE_SAVE_ID_KEY, found.lifeId || lifeId);
    window.localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(found));
    return found;
  } catch {
    return null;
  }
}

export function deleteSavedGame(lifeId: string): GameState[] {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    const remaining = loadAllSavedGames().filter((s) => s.lifeId !== lifeId);
    window.localStorage.setItem(SAVES_LIST_STORAGE_KEY, JSON.stringify(remaining));
    const activeId = window.localStorage.getItem(ACTIVE_SAVE_ID_KEY);
    if (remaining.length === 0) {
      window.localStorage.removeItem(ACTIVE_SAVE_ID_KEY);
      window.localStorage.removeItem(SAVE_STORAGE_KEY);
    } else if (!activeId || activeId === lifeId) {
      const nextActive = remaining[0];
      if (nextActive.lifeId) {
        window.localStorage.setItem(ACTIVE_SAVE_ID_KEY, nextActive.lifeId);
      }
      window.localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(nextActive));
    }
    return remaining;
  } catch {
    return [];
  }
}

export function loadTestGame(): GameState | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = window.localStorage.getItem(TEST_SAVE_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as GameState;
      if (parsed && parsed.character && parsed.finances && Array.isArray(parsed.organizations)) {
        const migrated = migrateSaveState(parsed);
        migrated.isTestMode = true;
        return migrated;
      }
    }
  } catch {
    return null;
  }
  return null;
}

export function exportGameJson(state: GameState): string {
  return JSON.stringify(state, null, 2);
}

export function importGameJson(rawJson: string): GameState | null {
  try {
    const parsed = JSON.parse(rawJson) as GameState;
    if (
      parsed &&
      typeof parsed.version === 'number' &&
      parsed.character &&
      typeof parsed.character.firstName === 'string' &&
      parsed.finances &&
      Array.isArray(parsed.organizations) &&
      Array.isArray(parsed.territories)
    ) {
      return migrateSaveState(parsed);
    }
    return null;
  } catch {
    return null;
  }
}
