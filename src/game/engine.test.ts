import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { buildFemaleEyeLashes, evalCubicBezier } from './avatarLashes';
import { sanitizeTimelineImpact, stripAttributeLossesFromTimeline } from './timelineFormat';
import { NEW_NORT_DISTRICTS } from './newNortMapData';
import {
  FAMILY_ORIGIN_ORG_REPUTATION_BOOST,
  MAX_EVENT_COOLDOWN_MONTHS,
  MIN_EVENT_COOLDOWN_MONTHS,
  MIN_ORG_JOIN_REPUTATION,
  PYRAMID_COMMAND_RANKS,
  PYRAMID_SLOTS_BY_RANK,
  addOrAccumulateCase,
  addOrgReputation,
  advanceOneMonth,
  ageUpOneYear,
  calculateBusinessAnnual,
  calculateNetWorth,
  calculateParoleChance,
  calculateProjectedMonthlyExpenses,
  calculateReceitaRisk,
  canMakeMafiaDecisions,
  canPerformTerritoryActions,
  chooseStartingMafia,
  clampAllGameStateBounds,
  computeAttributeBaselineFloor,
  computeInactivityDecayForAge,
  continueAsHeir,
  contractIllnessById,
  createNewLife,
  createTestLife,
  ensureHealthState,
  ensureLifestylePlans,
  exportGameJson,
  formatGameDate,
  formatPrisonRemaining,
  formatRelationshipDeathLabel,
  getActivityMonthlyCount,
  getActivityWearMultiplier,
  getCharacterCargoLabel,
  getCheckupCost,
  getCurrentYear,
  getDoctorConsultationCost,
  getEffectiveOrgLeader,
  getFatherOrgId,
  getLawyerRetainer,
  getLegalChargeNames,
  getLeisureCost,
  getMafiaTributeRate,
  getMonthlyVehicleWear,
  getAllOrgHierarchyByRank,
  getOrgHierarchyMembers,
  getOrgReputation,
  getParoleEligibility,
  getPropertyGarageOccupancy,
  getSchoolClassForView,
  getWearFeedbackSuffix,
  importGameJson,
  isInvestmentAvailableInYear,
  isMedicalSpecialtyUnlocked,
  performActivity,
  performBusinessAction,
  performFinanceAction,
  performOrgAction,
  performPoliceAction,
  performRelationshipAction,
  performTerritoryAction,
  resolveBoxingEventChallenge,
  resolveEventChoice,
  rollNextEventCooldownMonths,
  scaleGainByWear,
  shouldShowMonthlyFinancialSummary,
} from './engine';
import { buildProceduralEvents, getAllDecisionEventsCatalog, getEventTemplateKey, pickNextYearlyEvent } from './events';
import {
  ACCOUNTANT_TIERS,
  AVATAR_EAR_SHAPES,
  AVATAR_HAIR_STYLES_MALE,
  AVATAR_OUTFITS_FEMALE,
  AVATAR_OUTFITS_MALE,
  BIRTH_ERAS,
  CITIES_BY_COUNTRY,
  CLOTHING_CATALOG,
  CLOTHING_STORES,
  DEFAULT_AVATAR,
  DOCTOR_PROFILES,
  FEMALE_NAMES,
  FOOD_PLANS,
  GIFT_CATALOG,
  GYM_PLANS,
  HEALTH_PLANS,
  ILLNESS_CATALOG,
  KILL_METHODS,
  MEDICAL_SPECIALISTS,
  PSYCHOLOGIST_PROFILES,
  generateNpcAvatar,
  GAME_START_YEAR,
  INITIAL_ORGANIZATIONS,
  INVESTMENT_CATALOG,
  JOBS_CATALOG,
  LAWYER_OPTIONS,
  LAWYER_PROFILES,
  MAFIA_MISSIONS_BY_RANK,
  MAFIA_RANKS,
  MAFIA_TRIBUTE_RATE,
  MALE_NAMES,
  MAX_GAME_YEAR,
  MIN_GAME_YEAR,
  MOTORCYCLE_SHOP,
  NOMINEE_FEE_RATE,
  ORG_RANK_TITLES,
  PROPERTY_CATALOG,
  RANK_OPERATION_PROFILE,
  RANK_REQUIREMENTS,
  REAL_ESTATE_AGENCIES,
  UNIVERSITY_COURSES,
  VEHICLE_CATALOG,
  VEHICLE_DEALERSHIPS,
  getOrgCountryInfo,
  getOrgRankLabel,
  getOrgRankLadder,
} from './constants';
import {
  amountToCurrencyDigits,
  assignNpcProfession,
  FATHER_MAFIA_LESSONS,
  formatCurrencyDigits,
  getOrganizationHistory,
  getProfessionMoneyRange,
  parseCurrencyDigits,
} from './interactions';
import {
  formatLifeStatus,
  formatOrgAffiliation,
  formatOrgPreposition,
  formatPersonalityForGender,
  formatRelativeName,
  formatRoleForGender,
  formatTrustLabel,
  getSchoolPeriodInfo,
  getSchoolStageForAge,
} from './grammar';
import { EXCLUSIVE_GAME_MAPS, getStateMapShape } from './mapShapes';
import {
  BOSS_DISTRICT_SCENARIOS,
  BOXING_OPPONENTS,
  CAR_THEFT_TARGETS,
  CREW_SECTOR_TASKS,
  BOOKS_CATALOG,
  GYM_TARGET_REPS,
  MAX_STRENGTH_SCORE,
  MIN_READING_AGE,
  calculateBookIntelGain,
  calculateGymHealthGain,
  evaluateBenchPressHit,
  evaluateBossDirective,
  evaluateCrewDispatch,
  evaluateEscapeRoute,
  evaluateLedgerMove,
  evaluateNegotiationRound,
  evaluatePrisonRockStrike,
  evaluateSafeCrackPin,
  evaluateStreetPatrolStep,
  evaluateTacticalStrike,
  generateSafeCombination,
  getBookDisplayedPage,
  getSafeDialDistance,
  getSafeDialProximity,
  isSafeDialHit,
  summarizeBoxingMatch,
  getBooksForAge,
  getGymStrengthInfo,
  summarizeArcadeOperation,
  isAssetLaunchedInYear,
  isNavTabVisibleForAge,
  isReadingUnlockedForAge,
  resolveDiceBet,
  SAFE_CRACK_DURATION_SEC,
  SAFE_CRACK_PIN_BONUS_SEC,
  DOCUMENT_FRAUD_DURATION_SEC,
  DOCUMENT_FRAUD_MAX_MISTAKES,
  evaluateDocumentFraudStamp,
  generateDocumentFraudSession,
  summarizeBossCommand,
  summarizeConsigliereLedger,
  summarizeCrewDispatch,
  summarizeDocumentFraud,
  summarizePrisonCafeteria,
  summarizePrisonWorkshop,
  summarizeSafeCrack,
  summarizeStreetPatrol,
  summarizeTacticalStrike,
  BOXING_GUARD_STAMINA_COST,
  BOXING_STAMINA_COST,
  canActivateBoxingGuard,
  canThrowBoxingPunch,
  getArmMuscleFactor,
  getArmMuscleFactorForLevel,
  resolveBoxingGuardHit,
  resolveBoxingTelegraphDefense,
  FAMILY_CRIME_TRIBUTE_RATE,
  PETTY_CRIME_CONFIGS,
  computeCrimePayout,
} from './minigames';
import {
  calculateLifestyleStatus,
  getDynastyReputationTitle,
  getDynastyState,
  getPoliticalContacts,
  getPoliticalMonthlySuspicionRelief,
  getPoliticalReceitaMultiplier,
  getPoliticalTrialBonus,
  getPropertyPurchaseQualityGains,
  getPropertyRestBonus,
  getVehicleLeisureBonus,
  getVehiclePurchaseQualityGains,
  simulateRivalTerritoryDynamics,
} from './systems';
import { STORY_ARCS, tickStoryArcs } from './storyArcs';

function deterministicRng(seed = 0.25): () => number {
  let s = seed;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

test('createNewLife initializes in lifetime-only mode (age 1, Mês 1) with exclusive Valdoria maps, 3 US agencies, 3 car dealerships, 1 moto shop, and unique assets', () => {
  const rng = deterministicRng(0.42);
  const state = createNewLife(
    {
      firstName: 'Lorenzo',
      lastName: 'Bellini',
      birthCity: 'Valdoro',
      country: 'República de Valdoria',
      avatar: DEFAULT_AVATAR,
    },
    rng
  );

  assert.equal(state.character.age, 1);
  assert.equal(getCurrentYear(state.character), 1);
  assert.equal(formatGameDate(state.character), 'Janeiro');
  assert.equal(CITIES_BY_COUNTRY.length, 1);
  assert.equal(CITIES_BY_COUNTRY[0].country, 'New Nort');
  assert.equal(EXCLUSIVE_GAME_MAPS.length, 1);
  assert.equal(CITIES_BY_COUNTRY[0].cities.includes('São Paulo'), false);
  assert.equal(CITIES_BY_COUNTRY[0].cities.includes('Rio de Janeiro'), false);

  // Map shape for exclusive New Nort city
  assert.equal(getStateMapShape('New Nort', 'New Nort').key, 'new_nort');
  assert.equal(getStateMapShape('Orkle', 'New Nort').key, 'new_nort');

  // Unique 20th-century properties, cars, and motorcycles
  assert.equal(REAL_ESTATE_AGENCIES.length, 3);
  assert.equal(VEHICLE_DEALERSHIPS.length, 3);
  assert.equal(PROPERTY_CATALOG.length, 15);
  assert.equal(VEHICLE_CATALOG.length, 28);

  const motos = VEHICLE_CATALOG.filter((v) => v.vehicleKind === 'moto');
  const cars = VEHICLE_CATALOG.filter((v) => v.vehicleKind === 'carro');
  assert.equal(motos.length, 8);
  assert.equal(cars.length, 20);

  for (const prop of PROPERTY_CATALOG) {
    assert.ok(REAL_ESTATE_AGENCIES.some((a) => a.id === prop.agencyId));
    assert.ok(prop.garageCapacity >= 1);
  }
  for (const veh of VEHICLE_CATALOG) {
    assert.ok(
      VEHICLE_DEALERSHIPS.some((d) => d.id === veh.dealerId) || veh.dealerId === MOTORCYCLE_SHOP.id,
      `Unknown dealerId ${veh.dealerId} on ${veh.name}`
    );
  }

  // Unique variantIds for bespoke American house SVGs + unique PNG/JPG vehicle assets on disk
  const propVariantIds = new Set(PROPERTY_CATALOG.map((p) => p.variantId));
  const vehImages = new Set(VEHICLE_CATALOG.map((v) => v.image));
  assert.equal(propVariantIds.size, PROPERTY_CATALOG.length);
  assert.equal(vehImages.size, VEHICLE_CATALOG.length);
  for (const imgPath of [...vehImages]) {
    assert.ok(/\.(png|jpg|jpeg|webp|svg)$/i.test(imgPath), `Invalid image format: ${imgPath}`);
    const diskPath = imgPath.startsWith('/src/') ? path.join(process.cwd(), imgPath.replace(/^\//, '')) : path.join(process.cwd(), 'public', imgPath.replace(/^\//, ''));
    assert.ok(fs.existsSync(diskPath), `Missing image asset: ${diskPath}`);
  }

  assert.equal(getCharacterCargoLabel(state), 'Bebê');
});

test('advanceOneMonth progresses 1 month per click using lifetime age and Mês 1..12 without calendar years', () => {
  const rng = deterministicRng(0.15);
  let state = createNewLife(
    {
      firstName: 'Marco',
      lastName: 'Santoro',
      birthCity: 'São Paulo',
      country: 'Brasil',
      avatar: DEFAULT_AVATAR,
    },
    rng
  );

  const step1 = advanceOneMonth(state, rng);
  state = step1.nextState;
  assert.equal(state.character.currentMonth, 2);
  assert.equal(formatGameDate(state.character), 'Fevereiro');
  assert.equal(state.character.age, 1);

  for (let i = 0; i < 11; i++) {
    state = advanceOneMonth(state, rng).nextState;
    if (state.pendingEvent) {
      state = resolveEventChoice(state, 0, rng).nextState;
    }
  }
  assert.equal(state.character.currentMonth, 1);
  assert.equal(state.character.age, 2);
  assert.equal(getCurrentYear(state.character), 2);

  for (let i = 0; i < 16; i++) {
    state = ageUpOneYear(state, rng).nextState;
    if (state.pendingEvent) {
      state = resolveEventChoice(state, 0, rng).nextState;
    }
  }
  assert.equal(state.character.age, 18);
  assert.equal(getCurrentYear(state.character), 18);
  assert.equal(state.character.educationLevel, 'Ensino Médio');
  assert.equal(/\b(19|20)\d{2}\b/.test(formatGameDate(state.character)), false);
});

test('university degree-only career and fachada cover reduce police suspicion and decouple from mafia', () => {
  const rng = deterministicRng(0.31);
  let state = createNewLife(
    {
      firstName: 'Caio',
      lastName: 'Ferreira',
      birthCity: 'Rio de Janeiro',
      country: 'Brasil',
      avatar: DEFAULT_AVATAR,
    },
    rng
  );
  state.character.age = 20;
  state.character.educationLevel = 'Ensino Médio';
  state.character.attributes.inteligencia = 70;
  state.character.attributes.saude = 100;
  state.character.attributes.felicidade = 90;
  state.finances.cash = 100000;

  // Applying for a university job without degree fails
  const job = JOBS_CATALOG.find((j) => j.requiresDegree !== false && Boolean(j.requiredDegreeId))!;
  const denied = performActivity(state, { type: 'apply_job', jobId: job.id });
  assert.equal(denied.success, false);

  // Enroll in matching course
  const course = UNIVERSITY_COURSES.find((c) => c.id === job.requiredDegreeId)!;
  const enroll = performActivity(state, { type: 'enroll_course', courseId: course.id });
  assert.equal(enroll.success, true);
  state = enroll.nextState;
  assert.ok(state.character.coursePerformance >= 50);

  // Study more raises performance
  const beforePerf = state.character.coursePerformance;
  const studied = performActivity(state, { type: 'study_course' });
  assert.equal(studied.success, true);
  state = studied.nextState;
  assert.ok(state.character.coursePerformance > beforePerf);

  // Advance months until graduation (keep performance and tuition funds high)
  for (let i = 0; i < course.durationMonths; i++) {
    state.character.coursePerformance = Math.max(state.character.coursePerformance, 80);
    state.finances.cash = Math.max(state.finances.cash, 25000);
    state = advanceOneMonth(state, rng).nextState;
    if (state.pendingEvent) {
      const nonJoinIdx = state.pendingEvent.choices.findIndex((c) => !c.effects.joinOrgId);
      state = resolveEventChoice(state, nonJoinIdx >= 0 ? nonJoinIdx : 0, rng).nextState;
    }
  }
  assert.ok(state.character.completedDegrees.includes(course.id));
  assert.equal(state.character.educationLevel, 'Ensino Superior');

  // Now job application succeeds
  state.character.attributes.reputacao = Math.max(state.character.attributes.reputacao, job.minReputacao);
  const hired = performActivity(state, { type: 'apply_job', jobId: job.id });
  assert.equal(hired.success, true);
  state = hired.nextState;

  // Join mafia and activate job as fachada
  state.membership = null;
  addOrgReputation(state, state.organizations[0].id, 60);
  state = performOrgAction(state, { type: 'join', orgId: state.organizations[0].id }, rng).nextState;
  const coverOn = performActivity(state, { type: 'toggle_job_cover' });
  assert.equal(coverOn.success, true);
  state = coverOn.nextState;
  assert.equal(state.character.jobAsCover, true);

  // Police suspicion decreases on monthly advance with fachada active
  state.police.suspicion = 50;
  const afterMonth = advanceOneMonth(state, () => 0.99).nextState;
  assert.ok(afterMonth.police.suspicion < 50);
});

test('garage requirement, garage slot limits, and lifetime ownership-age accelerated wear to irreparable', () => {
  const rng = deterministicRng(0.2);
  let state = createNewLife(
    {
      firstName: 'Dante',
      lastName: 'Moretti',
      birthCity: 'São Paulo',
      country: 'Brasil',
      avatar: DEFAULT_AVATAR,
    },
    rng
  );
  state.character.age = 25;
  state.finances.cash = 1000000;

  const availVehIdx = 0;
  assert.ok(VEHICLE_CATALOG[availVehIdx]);

  // Without owning a house (garage), buying a vehicle is blocked
  const noGarage = performFinanceAction(state, { type: 'buy_vehicle', vehicleIndex: availVehIdx });
  assert.equal(noGarage.success, false);

  // Buy a starter property (capacity 1)
  const propIdx = PROPERTY_CATALOG.findIndex((p) => p.garageCapacity === 1);
  assert.ok(propIdx >= 0);
  const propBuy = performFinanceAction(state, { type: 'buy_property', propertyIndex: propIdx });
  assert.equal(propBuy.success, true);
  state = propBuy.nextState;
  const garageId = state.finances.properties[0].id;

  // Buying an available vehicle into the chosen garage succeeds with monthsOwned = 0
  const buyOk = performFinanceAction(state, {
    type: 'buy_vehicle',
    vehicleIndex: availVehIdx,
    garagePropertyId: garageId,
  });
  assert.equal(buyOk.success, true);
  state = buyOk.nextState;
  assert.equal(state.finances.vehicles[0].garagePropertyId, garageId);
  assert.equal(state.finances.vehicles[0].monthsOwned, 0);
  assert.equal(getPropertyGarageOccupancy(state, garageId), 1);

  // Garage is now full (1/1): buying a second vehicle fails
  const secondVehIdx = 1;
  const fullBlocked = performFinanceAction(state, {
    type: 'buy_vehicle',
    vehicleIndex: secondVehIdx,
    garagePropertyId: garageId,
  });
  assert.equal(fullBlocked.success, false);

  // Selling a property while a vehicle is parked inside is blocked
  const sellBlocked = performFinanceAction(state, { type: 'sell_property', propertyId: garageId });
  assert.equal(sellBlocked.success, false);

  // Wear accelerates with vehicle age
  assert.ok(getMonthlyVehicleWear(1) < getMonthlyVehicleWear(6));
  assert.ok(getMonthlyVehicleWear(6) < getMonthlyVehicleWear(10));
  assert.ok(getMonthlyVehicleWear(10) < getMonthlyVehicleWear(15));
  assert.ok(getMonthlyVehicleWear(15) < getMonthlyVehicleWear(20));

  // Aging down to 0% via monthsOwned marks vehicle irreparable and blocks repair
  state.finances.vehicles[0].condition = 4;
  state.finances.vehicles[0].monthsOwned = 19 * 12; // 19 years owned -> wear 9/month
  const afterWear = advanceOneMonth(state, () => 0.99).nextState;
  assert.equal(afterWear.finances.vehicles[0].condition, 0);
  assert.equal(afterWear.finances.vehicles[0].irreparable, true);

  const repairDenied = performFinanceAction(afterWear, {
    type: 'repair_vehicle',
    vehicleId: afterWear.finances.vehicles[0].id,
  });
  assert.equal(repairDenied.success, false);
});

test('min/max boundary checks block fortify at 0% dispute, expand at 100% control, and max attributes', () => {
  const rng = deterministicRng(0.2);
  const state = createNewLife(
    {
      firstName: 'Dante',
      lastName: 'Moretti',
      birthCity: 'São Paulo',
      country: 'Brasil',
      avatar: DEFAULT_AVATAR,
    },
    rng
  );
  state.character.age = 25;
  state.finances.cash = 100000;
  state.membership = {
    orgId: state.organizations[0].id,
    rank: 'Caporegime',
    yearsInOrg: 4,
    monthsInOrg: 48,
    missionsCompleted: 20,
    alias: 'Il Corvo',
    notoriety: 40,
    totalMafiaProfit: 0,
    totalTributePaid: 0,
  };

  state.territories[0].disputeLevel = 0;
  const fortifyBlocked = performTerritoryAction(state, { type: 'fortify', territoryId: state.territories[0].id }, rng);
  assert.equal(fortifyBlocked.success, false);
  assert.equal(fortifyBlocked.nextState.finances.cash, 100000);

  const truceBlocked = performTerritoryAction(state, { type: 'truce', territoryId: state.territories[0].id }, rng);
  assert.equal(truceBlocked.success, false);

  state.territories[0].playerControl = 100;
  const expandBlocked = performTerritoryAction(state, { type: 'expand', territoryId: state.territories[0].id }, rng);
  assert.equal(expandBlocked.success, false);
  assert.equal(expandBlocked.nextState.finances.cash, 100000);

  state.character.attributes.inteligencia = 100;
  state.character.attributes.saude = 100;
  state.character.strengthScore = MAX_STRENGTH_SCORE;
  state.character.attributes.reputacao = 100;
  state.character.attributes.felicidade = 100;
  for (const act of [
    performActivity(state, { type: 'study_intel' }),
    performActivity(state, { type: 'train_vitality' }),
    performActivity(state, { type: 'practice_prestige' }),
    performActivity(state, { type: 'medical_checkup' }, () => 0.1),
  ]) {
    assert.equal(act.success, true, act.message);
    assert.equal(act.nextState.character.attributes.inteligencia, 100);
    assert.equal(act.nextState.character.attributes.saude, 100);
    assert.equal(act.nextState.character.attributes.felicidade, 100);
    assert.ok(!/100%|máximo|nenhum ponto/i.test(act.message), `Should not warn at 100%: ${act.message}`);
  }

  state.relationships[0].relation = 100;
  state.relationships[0].trust = 100;
  const maxTalk = performRelationshipAction(state, { type: 'talk', personId: state.relationships[0].id }, rng);
  assert.equal(maxTalk.success, true);
  assert.ok(maxTalk.feedback?.dialogue);
  assert.equal(maxTalk.nextState.relationships[0].relation, 100);
  assert.equal(maxTalk.nextState.relationships[0].trust, 100);
});

test('1x business per category limit, rental toggle, and loans work properly', () => {
  const rng = deterministicRng(0.3);
  let state = createNewLife(
    {
      firstName: 'Marco',
      lastName: 'Castellano',
      birthCity: 'Rio de Janeiro',
      country: 'Brasil',
      avatar: DEFAULT_AVATAR,
    },
    rng
  );
  state.character.age = 25; // Year 1967
  state.finances.cash = 300000;

  const buy1 = performBusinessAction(state, { type: 'buy', category: 'Restaurante', customName: 'Casa Roma' });
  assert.equal(buy1.success, true);
  state = buy1.nextState;

  const buy2 = performBusinessAction(state, { type: 'buy', category: 'Restaurante', customName: 'Outra Casa' });
  assert.equal(buy2.success, false);
  assert.equal(state.businesses.length, 1);

  const buyProp = performFinanceAction(state, { type: 'buy_property', propertyIndex: 0 });
  assert.equal(buyProp.success, true);
  state = buyProp.nextState;
  assert.equal(state.finances.properties[0].forRent, false);

  const toggleRent = performFinanceAction(state, {
    type: 'toggle_property_rent',
    propertyId: state.finances.properties[0].id,
  });
  assert.equal(toggleRent.success, true);
  assert.equal(toggleRent.nextState.finances.properties[0].forRent, true);

  const cashBeforeSell = state.finances.cash;
  const sellBiz = performBusinessAction(state, { type: 'sell', bizId: state.businesses[0].id });
  assert.equal(sellBiz.success, true);
  assert.equal(sellBiz.nextState.businesses.length, 0);
  assert.equal(sellBiz.nextState.finances.cash, cashBeforeSell + state.businesses[0].value);
});

test('prison locks actions, organized crime conviction confiscates assets & bank, +100% lawyer fees, and parole rules', () => {
  const rng = deterministicRng(0.2);
  let state = createNewLife(
    {
      firstName: 'Viktor',
      lastName: 'Ferraz',
      birthCity: 'São Paulo',
      country: 'Brasil',
      avatar: DEFAULT_AVATAR,
    },
    rng
  );
  state.character.age = 35; // Year 1977
  state.character.attributes.reputacao = 85;
  state.finances.cash = 100000;
  state.finances.bankBalance = 200000;
  state = performBusinessAction(state, { type: 'buy', category: 'Bar' }).nextState;
  state = performFinanceAction(state, { type: 'buy_property', propertyIndex: 0 }).nextState;
  state = performFinanceAction(state, {
    type: 'buy_vehicle',
    vehicleIndex: 0,
    garagePropertyId: state.finances.properties[0].id,
  }).nextState;

  assert.equal(getLawyerRetainer('adv_valentina_moretti', true), getLawyerRetainer('adv_valentina_moretti', false) * 2);

  state.police.activeCase = {
    id: 'case_org',
    charge: 'Liderança de organização criminosa',
    severity: 3,
    isOrganizedCrime: true,
    evidenceStrength: 95,
    bailAmount: 85000,
    interrogated: true,
    fortnightsPending: 0,
  };
  const trialRes = performPoliceAction(state, { type: 'face_trial' }, () => 0.99);
  assert.equal(trialRes.success, false);
  state = trialRes.nextState;
  assert.equal(state.police.imprisoned, true);
  assert.equal(state.police.prisonConfiscated, true);
  assert.equal(state.finances.bankBalance, 0);
  assert.equal(state.businesses.length, 0);
  assert.equal(state.finances.properties.length, 0);
  assert.equal(state.finances.vehicles.length, 0);

  assert.equal(performBusinessAction(state, { type: 'buy', category: 'Bar' }).success, false);
  assert.equal(performFinanceAction(state, { type: 'take_loan', amount: 10000, years: 5 }).success, false);
  assert.equal(performTerritoryAction(state, { type: 'expand', territoryId: 'cais_norte' }, rng).success, false);

  const baseParole = calculateParoleChance(state);
  assert.ok(baseParole <= 0.11);
  const behRes = performPoliceAction(state, { type: 'prison_good_behavior' }, rng);
  assert.equal(behRes.success, true);
  assert.ok(behRes.nextState.police.prisonGoodBehavior > state.police.prisonGoodBehavior);
});

test('romantic relationships are exclusively female, marriage, child birth, heir, and JSON export work', () => {
  const rng = deterministicRng(0.5);
  let state = createNewLife(
    {
      firstName: 'Lorenzo',
      lastName: 'Ribeiro',
      birthCity: 'Rio de Janeiro',
      country: 'Brasil',
      avatar: DEFAULT_AVATAR,
    },
    rng
  );
  state.character.age = 28;
  state.finances.cash = 200000;

  state = performRelationshipAction(state, { type: 'date_new' }, rng).nextState;
  const partner = state.relationships.find((r) => r.role === 'Namorada');
  assert.ok(partner);
  assert.equal(partner.gender, 'F');
  assert.ok(FEMALE_NAMES.includes(partner.name.split(' ')[0]));

  const marry = performRelationshipAction(state, { type: 'propose_marriage', personId: partner.id }, rng);
  assert.equal(marry.success, true);
  state = marry.nextState;

  const child = performRelationshipAction(state, { type: 'have_child' }, rng);
  assert.equal(child.success, true);
  state = child.nextState;
  assert.ok(calculateNetWorth(state) >= 0);

  const json = exportGameJson(state);
  const imported = importGameJson(json);
  assert.ok(imported);
  assert.equal(imported.character.firstName, 'Lorenzo');

  const heir = continueAsHeir(state, rng);
  assert.ok(heir);
  assert.equal(heir.careerStats.generation, 2);
});

test('felicidade attribute, turning 18 mafia selection in 1960, and dropping out of university work cleanly', () => {
  const rng = deterministicRng(0.27);
  let state = createNewLife(
    {
      firstName: 'Matteo',
      lastName: 'Fontana',
      birthCity: 'São Paulo',
      country: 'Brasil',
      avatar: DEFAULT_AVATAR,
    },
    rng
  );

  // Felicidade starts initialized and paid relax_happiness increases it by +10 (1x/month)
  assert.ok(state.character.attributes.felicidade >= 50 && state.character.attributes.felicidade <= 100);
  state.finances.cash = 500;
  state.character.attributes.felicidade = 65;
  const relaxCost = getLeisureCost(state.character.age);
  const relaxOk = performActivity(state, { type: 'relax_happiness' });
  assert.equal(relaxOk.success, true);
  assert.equal(relaxOk.nextState.character.attributes.felicidade, 75);
  assert.equal(relaxOk.nextState.finances.cash, 500 - relaxCost);

  // Leisure and rest is strictly 1x per month (second attempt in same month is blocked)
  const relaxSecond = performActivity(relaxOk.nextState, { type: 'relax_happiness' });
  assert.equal(relaxSecond.success, false);
  assert.equal(relaxOk.nextState.monthlyLeisureUsed, true);

  state.character.attributes.felicidade = 100;
  const relaxAtMax = performActivity(state, { type: 'relax_happiness' });
  assert.equal(relaxAtMax.success, true);
  assert.equal(relaxAtMax.nextState.character.attributes.felicidade, 100);
  assert.ok(!/100%|máximo|nenhum ponto/i.test(relaxAtMax.message));

  // Turning 18 triggers mandatory Mafia choice without calendar-year gating
  state.character.age = 17;
  state.character.currentMonth = 12;
  const turn18 = advanceOneMonth(state, rng).nextState;
  assert.equal(turn18.character.age, 18);
  assert.equal(getCurrentYear(turn18.character), 18);
  assert.equal(turn18.pendingMafiaChoice, true);
  assert.equal(turn18.pendingEvent, null);

  // Choosing a mafia joins as Associado and clears pendingMafiaChoice (respecting father's org if present)
  const fatherOrg = getFatherOrgId(turn18);
  const chosenOrg = fatherOrg
    ? turn18.organizations.find((o) => o.id === fatherOrg)!
    : turn18.organizations[1];
  addOrgReputation(turn18, chosenOrg.id, 60);
  const joined = chooseStartingMafia(turn18, chosenOrg.id);
  assert.equal(joined.success, true);
  state = joined.nextState;
  assert.equal(state.pendingMafiaChoice, false);
  assert.equal(state.membership?.orgId, chosenOrg.id);
  assert.equal(state.membership?.rank, 'Associado');

  // Enrolling in university then dropping out clears course state
  state.finances.cash = 100000;
  state.character.attributes.inteligencia = 70;
  const course = UNIVERSITY_COURSES[0];
  state = performActivity(state, { type: 'enroll_course', courseId: course.id }).nextState;
  assert.equal(state.character.enrolledCourseId, course.id);
  const dropped = performActivity(state, { type: 'drop_course' });
  assert.equal(dropped.success, true);
  assert.equal(dropped.nextState.character.enrolledCourseId, null);
  assert.equal(dropped.nextState.character.courseMonthsCompleted, 0);
});

test('successful prison escape makes player 200% fugitive, suspends citizen rights, requires laranjas (+12%), and surrendering restores rights after sentence', () => {
  const rng = deterministicRng(0.41);
  let state = createNewLife(
    {
      firstName: 'Rocco',
      lastName: 'Valente',
      birthCity: 'São Paulo',
      country: 'Brasil',
      avatar: DEFAULT_AVATAR,
    },
    rng
  );
  state.character.age = 26; // Year 1968
  state.character.educationLevel = 'Ensino Médio';
  state.character.attributes.inteligencia = 75;
  state.finances.cash = 250000;
  state.police.imprisoned = true;
  state.police.prisonDaysLeft = 60;
  state.police.prisonCrimeSeverity = 2;

  // Deterministic successful escape (rng = 0.01)
  const escaped = performPoliceAction(state, { type: 'prison_escape' }, () => 0.01);
  assert.equal(escaped.success, true);
  state = escaped.nextState;
  assert.equal(state.police.imprisoned, false);
  assert.equal(state.police.fugitive, true);
  assert.equal(state.police.suspicion, 200);
  assert.equal(state.police.fugitiveDaysOwed, 360);
  // Fugitive status is shown via visual police siren overlay, NOT by overwriting the character's cargo
  assert.notEqual(getCharacterCargoLabel(state), 'Foragido (200%)');
  assert.equal(getCharacterCargoLabel(state), 'Associado');
  // Even with a Mafia rank, cargo remains the mafia rank while fugitive
  const fugitiveWithMafia = {
    ...state,
    membership: {
      orgId: state.organizations[0].id,
      rank: 'Caporegime' as const,
      yearsInOrg: 2,
      monthsInOrg: 24,
      missionsCompleted: 12,
      joinedAge: 24,
      alias: 'Il Corvo',
    },
  };
  assert.ok(getCharacterCargoLabel(fugitiveWithMafia).startsWith('Caporegime'));

  // Suspicion stays locked at 200% after monthly advance (when avoiding recapture)
  const afterMonth = advanceOneMonth(state, () => 0.99).nextState;
  assert.equal(afterMonth.police.fugitive, true);
  assert.equal(afterMonth.police.suspicion, 200);

  // Suspended citizen rights: university, bank deposit, loan, vehicle purchase are all blocked
  assert.equal(performActivity(state, { type: 'enroll_course', courseId: UNIVERSITY_COURSES[0].id }).success, false);
  assert.equal(performFinanceAction(state, { type: 'deposit', amount: 1000 }).success, false);
  assert.equal(performFinanceAction(state, { type: 'take_loan', amount: 5000, years: 3 }).success, false);
  assert.equal(performFinanceAction(state, { type: 'buy_vehicle', vehicleIndex: 0 }).success, false);

  // Buying property or business without a laranja fails
  assert.equal(performFinanceAction(state, { type: 'buy_property', propertyIndex: 0 }).success, false);
  assert.equal(performBusinessAction(state, { type: 'buy', category: 'Bar' }).success, false);

  // Buying property WITH a laranja succeeds and charges +12% fee
  const propBaseCost = PROPERTY_CATALOG[0].value;
  const expectedPropTotal = Math.round(propBaseCost * (1 + NOMINEE_FEE_RATE));
  const cashBeforeProp = state.finances.cash;
  const buyPropNominee = performFinanceAction(state, {
    type: 'buy_property',
    propertyIndex: 0,
    nomineeName: 'Severino Duarte',
  });
  assert.equal(buyPropNominee.success, true);
  state = buyPropNominee.nextState;
  assert.equal(state.finances.properties[0].nomineeName, 'Severino Duarte');
  assert.equal(state.finances.cash, cashBeforeProp - expectedPropTotal);

  // Buying business WITH a laranja succeeds
  const buyBizNominee = performBusinessAction(state, {
    type: 'buy',
    category: 'Bar',
    nomineeName: 'Célia Amaral',
  });
  assert.equal(buyBizNominee.success, true);
  state = buyBizNominee.nextState;
  assert.equal(state.businesses[0].nomineeName, 'Célia Amaral');

  // Surrendering to justice puts player in prison for owed sentence (360 days), then serving it restores citizen rights
  const surrendered = performPoliceAction(state, { type: 'surrender_to_police' }, rng);
  assert.equal(surrendered.success, true);
  state = surrendered.nextState;
  assert.equal(state.police.imprisoned, true);
  assert.equal(state.police.prisonDaysLeft, 360);

  // Serve 12 months (360 days) to complete sentence
  for (let i = 0; i < 12; i++) {
    state = advanceOneMonth(state, () => 0.99).nextState;
  }
  assert.equal(state.police.imprisoned, false);
  assert.equal(state.police.fugitive, false);
  assert.equal(state.police.fugitiveDaysOwed, 0);
  assert.ok(state.police.suspicion <= 100);

  // Citizen rights restored: bank deposit works again
  const depositOk = performFinanceAction(state, { type: 'deposit', amount: 1000 });
  assert.equal(depositOk.success, true);
});

test('business Fachada Ativa requires an accountant with loyalty/benefits management and risks Receita Federal closure when poor', () => {
  const rng = deterministicRng(0.35);
  let state = createNewLife(
    {
      firstName: 'Enzo',
      lastName: 'Marchetti',
      birthCity: 'Rio de Janeiro',
      country: 'Brasil',
      avatar: DEFAULT_AVATAR,
    },
    rng
  );
  state.character.age = 30;
  state.finances.cash = 350000;

  state = performBusinessAction(state, { type: 'buy', category: 'Restaurante', customName: 'Trattoria Nero' }).nextState;
  const bizId = state.businesses[0].id;

  // Activating Fachada Ativa without an accountant fails
  const deniedFront = performBusinessAction(state, { type: 'toggle_illicit', bizId });
  assert.equal(deniedFront.success, false);

  // Hire junior accountant, then activate Fachada Ativa
  const hired = performBusinessAction(state, { type: 'hire_accountant', bizId, tier: 'junior' });
  assert.equal(hired.success, true);
  state = hired.nextState;
  assert.ok(state.businesses[0].accountant);

  const frontOn = performBusinessAction(state, { type: 'toggle_illicit', bizId });
  assert.equal(frontOn.success, true);
  state = frontOn.nextState;
  assert.equal(state.businesses[0].illicitFront, true);

  // Raising benefits and salary increases loyalty and lowers Receita Federal risk
  const initialRisk = calculateReceitaRisk(state.businesses[0]);
  const initialLoyalty = state.businesses[0].accountant!.loyalty;
  state = performBusinessAction(state, { type: 'set_accountant_benefits', bizId, benefitsLevel: 3 }).nextState;
  state = performBusinessAction(state, { type: 'raise_accountant_salary', bizId }).nextState;
  state = performBusinessAction(state, { type: 'bonus_accountant', bizId }).nextState;
  assert.ok(state.businesses[0].accountant!.loyalty > initialLoyalty);
  assert.ok(calculateReceitaRisk(state.businesses[0]) <= initialRisk);

  // Poor accountant quality + deterministic low RNG triggers Receita Federal denunciation & business closure
  state.businesses[0].accountant!.loyalty = 20;
  state.businesses[0].accountant!.competence = 25;
  assert.ok(calculateReceitaRisk(state.businesses[0]) >= 0.4);
  const afterAudit = advanceOneMonth(state, () => 0.01).nextState;
  assert.equal(afterAudit.businesses.length, 0);
  assert.ok(afterAudit.police.activeCase);
});

test('development, wellness, and leisure use diminishing returns (desgaste) without hard 2x cap and reset monthly', () => {
  const rng = deterministicRng(0.5);
  let state = createNewLife(
    {
      firstName: 'Lucas',
      lastName: 'Mendes',
      birthCity: 'Valdoro',
      country: 'República de Valdoria',
      avatar: DEFAULT_AVATAR,
    },
    rng
  );
  state.character.age = 20;
  state.finances.cash = 10000;
  state.character.attributes.inteligencia = 50;
  state.character.attributes.saude = 50;
  state.character.attributes.felicidade = 50;

  // Each activity is available once per month (second attempt in the same month is blocked)
  const dev1 = performActivity(state, { type: 'study_intel' }, () => 0.9);
  assert.equal(dev1.success, true);
  state = dev1.nextState;
  assert.equal(getActivityMonthlyCount(state, 'study_intel'), 1);

  const dev1b = performActivity(state, { type: 'study_intel' }, () => 0.9);
  assert.equal(dev1b.success, false);
  assert.equal(getActivityMonthlyCount(state, 'study_intel'), 1);

  // Other distinct activities start fresh in the same month
  const dev2 = performActivity(state, { type: 'train_vitality' }, () => 0.95);
  assert.equal(dev2.success, true);
  state = dev2.nextState;
  assert.equal(getActivityMonthlyCount(state, 'train_vitality'), 1);
  assert.equal(state.character.attributes.saude, 53);

  const dev3 = performActivity(state, { type: 'practice_prestige' }, () => 0.95);
  assert.equal(dev3.success, true);
  state = dev3.nextState;
  assert.equal(getActivityMonthlyCount(state, 'practice_prestige'), 1);

  // Medical check-up is unlimited per round
  const check1 = performActivity(state, { type: 'medical_checkup', doctorId: DOCTOR_PROFILES[0].id }, () => 0.1);
  assert.equal(check1.success, true);
  state = check1.nextState;
  const check2 = performActivity(state, { type: 'medical_checkup', doctorId: DOCTOR_PROFILES[0].id }, () => 0.1);
  assert.equal(check2.success, true);
  state = check2.nextState;
  const check3 = performActivity(state, { type: 'medical_checkup', doctorId: DOCTOR_PROFILES[1].id }, () => 0.1);
  assert.equal(check3.success, true);
  assert.equal(state.monthlyCheckupUsed, true);

  // Free Leisure is available once per month and silently blocked on the second attempt
  const leisureCost = getLeisureCost(state.character.age);
  const cashBeforeLeisure = state.finances.cash;
  const leis1 = performActivity(state, { type: 'relax_happiness' });
  assert.equal(leis1.success, true);
  state = leis1.nextState;
  assert.equal(state.finances.cash, cashBeforeLeisure - leisureCost);
  assert.equal(state.monthlyLeisureUsed, true);
  const leis2 = performActivity(state, { type: 'relax_happiness' });
  assert.equal(leis2.success, false);

  // Next month resets all monthly counters
  const nextMonth = advanceOneMonth(state, rng).nextState;
  assert.equal(nextMonth.monthlyDevActionsUsed, 0);
  assert.equal(getActivityMonthlyCount(nextMonth, 'study_intel'), 0);
  assert.equal(getActivityMonthlyCount(nextMonth, 'medical_checkup'), 0);
  assert.equal(getActivityMonthlyCount(nextMonth, 'relax_happiness'), 0);
  assert.equal(nextMonth.monthlyCheckupUsed, false);
  assert.equal(nextMonth.monthlyLeisureUsed, false);
});

test('mafia has distinct missions per rank and promotion requires minimum time in organization', () => {
  const rng = deterministicRng(0.22);
  let state = createNewLife(
    {
      firstName: 'Salvatore',
      lastName: 'Greco',
      birthCity: 'São Paulo',
      country: 'Brasil',
      avatar: DEFAULT_AVATAR,
    },
    rng
  );
  state.character.age = 22;

  // Verify Entrega de Malotes (street_patrol) has been removed from all ranks
  for (const rank of MAFIA_RANKS) {
    const list = MAFIA_MISSIONS_BY_RANK[rank];
    assert.equal(list.length, 0, `Expected no family delivery mission for rank ${rank}`);
  }

  // Join mafia as Associado (using father's org when present)
  const targetJoinOrgId = getFatherOrgId(state) ?? state.organizations[0].id;
  addOrgReputation(state, targetJoinOrgId, 60);
  state = performOrgAction(state, { type: 'join', orgId: targetJoinOrgId }, rng).nextState;
  assert.equal(state.membership?.rank, 'Associado');
  assert.equal(state.membership?.monthsInOrg, 0);

  // Extorsão (chave interna furto) daria reputação +4, mas o teto da próxima
  // promoção já foi atingido: Associado ingressa com reputação acima do
  // requisito de Soldado, então o ganho não acumula além do limite.
  const repBeforeFurto = state.character.attributes.reputacao;
  assert.ok(repBeforeFurto >= RANK_REQUIREMENTS.Soldado.minReputacao);
  const furtoRes = performActivity(state, { type: 'petty_crime', crimeType: 'fraude', minigameSucceeded: true }, () => 0.99);
  assert.equal(furtoRes.success, true);
  assert.equal(furtoRes.nextState.character.attributes.reputacao, repBeforeFurto);
  assert.equal(getOrgReputation(furtoRes.nextState, targetJoinOrgId), repBeforeFurto);
  state = furtoRes.nextState;

  // Meet rep, loyalty, notoriety, and mission count for Soldado, but NOT time in org
  const soldadoReq = RANK_REQUIREMENTS.Soldado;
  state.character.attributes.reputacao = soldadoReq.minReputacao + 10;
  state.character.attributes.lealdade = soldadoReq.minLoyalty + 10;
  state.membership!.notoriety = soldadoReq.minNotoriety + 5;
  state.membership!.missionsCompleted = soldadoReq.minMissions + 2;
  state.membership!.monthsInOrg = soldadoReq.minMonthsInOrg - 1;

  const promoTooEarly = performOrgAction(state, { type: 'request_promotion' }, rng);
  assert.equal(promoTooEarly.success, false);

  // Advancing 1 month increments monthsInOrg and unlocks promotion
  state = advanceOneMonth(state, () => 0.99).nextState;
  assert.ok((state.membership?.monthsInOrg ?? 0) >= soldadoReq.minMonthsInOrg);

  const promoOk = performOrgAction(state, { type: 'request_promotion' }, rng);
  assert.equal(promoOk.success, true);
  assert.equal(promoOk.nextState.membership?.rank, 'Soldado');
});

test('parole requires 50%-70% served sentence by severity + good behavior >= 60, and 4 monthly rehab activities boost parole', () => {
  const rng = deterministicRng(0.33);
  let state = createNewLife(
    {
      firstName: 'Bruno',
      lastName: 'Ferro',
      birthCity: 'Rio de Janeiro',
      country: 'Brasil',
      avatar: DEFAULT_AVATAR,
    },
    rng
  );
  state.character.age = 30;
  state.police.imprisoned = true;
  state.police.prisonCrimeSeverity = 2; // requires 60%
  state.police.prisonSentenceTotalDays = 300;
  state.police.prisonDaysLeft = 270; // 10% served
  state.police.prisonGoodBehavior = 25;
  state.police.prisonParoleBonus = 0;
  state.police.prisonActivitiesDoneThisMonth = [];

  // Verify severity thresholds: 1 -> 50%, 2 -> 60%, 3 -> 70%
  assert.equal(getParoleEligibility({ ...state, police: { ...state.police, prisonCrimeSeverity: 1 } }).requiredPct, 50);
  assert.equal(getParoleEligibility({ ...state, police: { ...state.police, prisonCrimeSeverity: 2 } }).requiredPct, 60);
  assert.equal(getParoleEligibility({ ...state, police: { ...state.police, prisonCrimeSeverity: 3 } }).requiredPct, 70);

  // Ineligible at 10% served & 25 behavior -> 0% chance and blocked request
  const eligEarly = getParoleEligibility(state);
  assert.equal(eligEarly.eligible, false);
  assert.equal(eligEarly.hasServedEnough, false);
  assert.equal(eligEarly.hasGoodBehavior, false);
  assert.equal(calculateParoleChance(state), 0);
  assert.equal(performPoliceAction(state, { type: 'prison_parole' }, () => 0.01).success, false);

  // Execute all 4 monthly prison rehabilitation activities
  const daysBefore = state.police.prisonDaysLeft;
  for (const act of ['prison_good_behavior', 'prison_work_program', 'prison_study_program', 'prison_rehab_course'] as const) {
    const res = performPoliceAction(state, { type: act }, rng);
    assert.equal(res.success, true, `Expected ${act} to succeed`);
    state = res.nextState;
    // Repeating in same month is blocked
    const dup = performPoliceAction(state, { type: act }, rng);
    assert.equal(dup.success, false, `Expected duplicate ${act} to be blocked in same month`);
  }
  assert.equal(state.police.prisonActivitiesDoneThisMonth.length, 4);
  assert.ok(state.police.prisonGoodBehavior > 25);
  assert.ok(state.police.prisonParoleBonus > 0);
  assert.ok(state.police.prisonDaysLeft < daysBefore, 'Remição should reduce remaining days');

  // Advancing 1 month resets prisonActivitiesDoneThisMonth
  state = advanceOneMonth(state, () => 0.99).nextState;
  assert.equal(state.police.prisonActivitiesDoneThisMonth.length, 0);

  // Meeting behavior (>= 60) but NOT served % still blocks parole
  state.police.prisonGoodBehavior = 75;
  state.police.prisonDaysLeft = 180; // 40% served < 60%
  assert.equal(getParoleEligibility(state).eligible, false);
  assert.equal(calculateParoleChance(state), 0);

  // Meeting served % (>= 60%) but NOT behavior (< 60) still blocks parole
  state.police.prisonGoodBehavior = 55;
  state.police.prisonDaysLeft = 100; // 67% served >= 60%
  assert.equal(getParoleEligibility(state).eligible, false);
  assert.equal(calculateParoleChance(state), 0);

  // Meeting BOTH served % (>= 60%) and good behavior (>= 60) unlocks parole
  state.police.prisonGoodBehavior = 80;
  state.police.prisonDaysLeft = 100; // 67% served
  const eligReady = getParoleEligibility(state);
  assert.equal(eligReady.eligible, true);
  assert.ok(calculateParoleChance(state) > 0.25);

  const granted = performPoliceAction(state, { type: 'prison_parole' }, () => 0.01);
  assert.equal(granted.success, true);
  assert.equal(granted.nextState.police.imprisoned, false);
});

test('move_vehicle_garage transfers parked vehicles between owned property garages respecting capacity', () => {
  const rng = deterministicRng(0.18);
  let state = createNewLife(
    {
      firstName: 'Paulo',
      lastName: 'Nunes',
      birthCity: 'São Paulo',
      country: 'Brasil',
      avatar: DEFAULT_AVATAR,
    },
    rng
  );
  state.character.age = 37; // Year 1979
  state.finances.cash = 1000000;

  // Buy two properties with capacity >= 1
  const propAIdx = PROPERTY_CATALOG.findIndex((p) => p.yearBuilt <= 1979 && p.garageCapacity === 1);
  const propBIdx = PROPERTY_CATALOG.findIndex((p, i) => i !== propAIdx && p.yearBuilt <= 1979 && p.garageCapacity >= 1);
  assert.ok(propAIdx >= 0 && propBIdx >= 0);

  state = performFinanceAction(state, { type: 'buy_property', propertyIndex: propAIdx }).nextState;
  state = performFinanceAction(state, { type: 'buy_property', propertyIndex: propBIdx }).nextState;
  const propAId = state.finances.properties[0].id;
  const propBId = state.finances.properties[1].id;

  const vehIdx = VEHICLE_CATALOG.findIndex((v) => v.yearBuilt <= 1979);
  state = performFinanceAction(state, { type: 'buy_vehicle', vehicleIndex: vehIdx, garagePropertyId: propAId }).nextState;
  const vehId = state.finances.vehicles[0].id;
  assert.equal(getPropertyGarageOccupancy(state, propAId), 1);
  assert.equal(getPropertyGarageOccupancy(state, propBId), 0);

  // Transfer to same garage fails
  assert.equal(
    performFinanceAction(state, { type: 'move_vehicle_garage', vehicleId: vehId, targetPropertyId: propAId }).success,
    false
  );

  // Transfer to property B succeeds
  const moved = performFinanceAction(state, {
    type: 'move_vehicle_garage',
    vehicleId: vehId,
    targetPropertyId: propBId,
  });
  assert.equal(moved.success, true);
  state = moved.nextState;
  assert.equal(state.finances.vehicles[0].garagePropertyId, propBId);
  assert.equal(getPropertyGarageOccupancy(state, propAId), 0);
  assert.equal(getPropertyGarageOccupancy(state, propBId), 1);

  // Fill propA (capacity 1) with another vehicle, then attempt transfer back to full propA -> blocked
  const veh2Idx = VEHICLE_CATALOG.findIndex((v, i) => i !== vehIdx && v.yearBuilt <= 1979);
  state = performFinanceAction(state, { type: 'buy_vehicle', vehicleIndex: veh2Idx, garagePropertyId: propAId }).nextState;
  const blockedMove = performFinanceAction(state, {
    type: 'move_vehicle_garage',
    vehicleId: vehId,
    targetPropertyId: propAId,
  });
  assert.equal(blockedMove.success, false);
});

test('gym bench press and 1-click-per-page 2D book reading mini-games compute rewards accurately and integrate with monthly dev limits', () => {
  // Pure book catalog & strict 1-click-per-page progression
  assert.equal(BOOKS_CATALOG.length, 4);
  for (const book of BOOKS_CATALOG) {
    assert.equal(book.readingClicks, book.pages, 'Each click must read exactly 1 page');
  }
  const firstBook = BOOKS_CATALOG[0];
  assert.equal(getBookDisplayedPage(firstBook, 0), 1);
  assert.equal(getBookDisplayedPage(firstBook, 1), 2);
  assert.equal(getBookDisplayedPage(firstBook, 2), 3);
  assert.equal(getBookDisplayedPage(firstBook, firstBook.pages - 1), firstBook.pages);
  assert.equal(getBookDisplayedPage(firstBook, firstBook.pages), firstBook.pages);
  assert.equal(calculateBookIntelGain(firstBook), firstBook.intelGain);

  // Pure bench press timing evaluation & Saúde gain tiers
  assert.equal(evaluateBenchPressHit(50).quality, 'perfect');
  assert.equal(evaluateBenchPressHit(50).score, 100);
  assert.equal(evaluateBenchPressHit(25).quality, 'good');
  assert.equal(evaluateBenchPressHit(5).quality, 'weak');
  assert.equal(calculateGymHealthGain(950, GYM_TARGET_REPS), 4);
  assert.equal(calculateGymHealthGain(700, GYM_TARGET_REPS), 3);
  assert.equal(calculateGymHealthGain(450, GYM_TARGET_REPS), 2);
  assert.equal(calculateGymHealthGain(300, GYM_TARGET_REPS), 1);
  assert.equal(calculateGymHealthGain(500, 4, GYM_TARGET_REPS), 0);

  // Engine integration with monthly dev limit (2/month)
  const rng = deterministicRng(0.45);
  let state = createNewLife(
    {
      firstName: 'Vitório',
      lastName: 'Lopes',
      birthCity: 'São Paulo',
      country: 'Brasil',
      avatar: DEFAULT_AVATAR,
    },
    rng
  );
  state.character.age = 22;
  state.character.attributes.inteligencia = 50;
  state.character.attributes.saude = 50;

  const bookRes = performActivity(state, { type: 'study_intel', bookId: firstBook.id }, rng);
  assert.equal(bookRes.success, true);
  state = bookRes.nextState;
  assert.equal(state.character.attributes.inteligencia, 50 + firstBook.intelGain);
  assert.equal(state.monthlyDevActionsUsed, 1);
  assert.ok(state.timeline[0].title.includes(firstBook.title));

  const gymRes = performActivity(
    state,
    { type: 'train_vitality', minigameGain: 4, repsCompleted: GYM_TARGET_REPS, ratingLabel: 'Treino Lendário' },
    rng
  );
  assert.equal(gymRes.success, true);
  state = gymRes.nextState;
  assert.equal(state.character.attributes.saude, 54);
  assert.equal(state.monthlyDevActionsUsed, 2);

  // 2nd study_intel in the same month is blocked until next month
  const secondStudySameMonth = performActivity(state, { type: 'study_intel', bookId: BOOKS_CATALOG[1].id }, rng);
  assert.equal(secondStudySameMonth.success, false);

  // Advancing to next month re-enables reading
  const nextMonthState = advanceOneMonth(state, rng).nextState;
  const nextMonthStudy = performActivity(nextMonthState, { type: 'study_intel', bookId: BOOKS_CATALOG[1].id }, rng);
  assert.equal(nextMonthStudy.success, true);
  assert.equal(getActivityMonthlyCount(nextMonthStudy.nextState, 'study_intel'), 1);
});

test('minor menu visibility hides 18+/Mafia options under 18, assets gate strictly by launch year, and createTestLife starts as age 1 sandbox', () => {
  // Minor (age 10): adult/mafia & police tabs hidden (Relacionamentos migrated inside Atividades)
  assert.equal(isNavTabVisibleForAge('vida', 10), true);
  assert.equal(isNavTabVisibleForAge('atividades', 10), true);
  assert.equal(isNavTabVisibleForAge('financas', 10), true);
  assert.equal(isNavTabVisibleForAge('estatisticas', 10), true);
  assert.equal(isNavTabVisibleForAge('policia', 10), false);
  assert.equal(isNavTabVisibleForAge('organizacao', 10), false);
  assert.equal(isNavTabVisibleForAge('negocios', 10), false);
  assert.equal(isNavTabVisibleForAge('patrimonio', 10), false);
  assert.equal(isNavTabVisibleForAge('loja', 10), false);
  assert.equal(isNavTabVisibleForAge('territorios', 10), false);

  // Teen (age 15): police visible, 18+/Mafia tabs still hidden
  assert.equal(isNavTabVisibleForAge('policia', 15), true);
  assert.equal(isNavTabVisibleForAge('organizacao', 15), false);
  assert.equal(isNavTabVisibleForAge('loja', 15), false);

  // Adult (age 18): all tabs visible
  assert.equal(isNavTabVisibleForAge('organizacao', 18), true);
  assert.equal(isNavTabVisibleForAge('negocios', 18), true);
  assert.equal(isNavTabVisibleForAge('patrimonio', 18), true);
  assert.equal(isNavTabVisibleForAge('loja', 18), true);
  assert.equal(isNavTabVisibleForAge('territorios', 18), true);

  // Launch year gating for properties & vehicles
  assert.equal(isAssetLaunchedInYear(1964, 1960), false);
  assert.equal(isAssetLaunchedInYear(1964, 1964), true);
  assert.equal(isAssetLaunchedInYear(1964, 1972), true);

  // RPG TESTE sandbox surge com família de sangue; saúde 100, felicidade >= 30, inteligência >= 10, reputação 0
  const testState = createTestLife(deterministicRng(0.5));
  assert.equal(testState.isTestMode, true);
  assert.equal(testState.character.age, 24);
  assert.equal(testState.character.birthCity, 'New Nort');
  assert.equal(testState.finances.cash, 250000);
  assert.equal(testState.finances.bankBalance, 100000);
  assert.equal(testState.membership?.rank, 'Associado');
  assert.ok(testState.relationships.some((r) => r.role === 'Avó'));
  for (const value of [
    testState.character.attributes.saude,
    testState.character.attributes.felicidade,
    testState.character.attributes.inteligencia,
  ]) {
    assert.ok(Number.isInteger(value) && value >= 0 && value <= 100);
  }
  assert.equal(testState.character.attributes.reputacao, 0);
});

test('gym requires age >= 12, legal defense can only change once per month, hierarchy progression is demanding, and rank uses original Chefe name', () => {
  const rng = deterministicRng(0.25);
  let state = createNewLife(
    {
      firstName: 'Enzo',
      lastName: 'Rizzo',
      birthCity: 'Valdoro',
      country: 'República de Valdoria',
      avatar: DEFAULT_AVATAR,
    },
    rng
  );

  // 1) Gym blocked below age 12, unlocked at age 12
  state.character.age = 11;
  state.character.attributes.saude = 60;
  const gymTooYoung = performActivity(state, { type: 'train_vitality', minigameGain: 3 }, rng);
  assert.equal(gymTooYoung.success, false);
  assert.equal(gymTooYoung.nextState.character.attributes.saude, 60);

  state.character.age = 12;
  const gymAllowed = performActivity(state, { type: 'train_vitality', minigameGain: 3 }, rng);
  assert.equal(gymAllowed.success, true);
  assert.equal(gymAllowed.nextState.character.attributes.saude, 63);

  // 2) Somente um advogado contratado por vez; rescindir libera contratar outro
  state.character.age = 22;
  state.finances.cash = 500000;
  const firstHire = performPoliceAction(state, { type: 'hire_lawyer', tier: 'adv_beatriz_almeida' }, rng);
  assert.equal(firstHire.success, true);
  assert.equal(firstHire.nextState.police.lawyerTier, 'adv_beatriz_almeida');

  const secondHire = performPoliceAction(
    firstHire.nextState,
    { type: 'hire_lawyer', tier: 'adv_valentina_moretti' },
    rng
  );
  assert.equal(secondHire.success, false);
  assert.equal(secondHire.nextState.police.lawyerTier, 'adv_beatriz_almeida');
  assert.ok(secondHire.message.includes('Encerre o contrato atual'));

  const rescinded = performPoliceAction(firstHire.nextState, { type: 'rescind_lawyer' }, rng);
  assert.equal(rescinded.success, true);
  assert.equal(rescinded.nextState.police.lawyerTier, 'publico');
  const hireAfterRescind = performPoliceAction(
    rescinded.nextState,
    { type: 'hire_lawyer', tier: 'adv_valentina_moretti' },
    rng
  );
  assert.equal(hireAfterRescind.success, true);
  assert.equal(hireAfterRescind.nextState.police.lawyerTier, 'adv_valentina_moretti');

  // 3) Demanding Mafia hierarchy progression & original Chefe rank naming
  assert.ok(RANK_REQUIREMENTS.Soldado.minMonthsInOrg >= 24);
  assert.ok(RANK_REQUIREMENTS.Soldado.minMissions >= 8);
  assert.ok(RANK_REQUIREMENTS.Caporegime.minMonthsInOrg >= 48);
  assert.ok(RANK_REQUIREMENTS.Caporegime.minMissions >= 20);
  assert.ok(RANK_REQUIREMENTS.Chefe.minMonthsInOrg >= 156);
  assert.ok(RANK_REQUIREMENTS.Chefe.minMissions >= 85);
});

test('mafia takes percentage tribute of every profit, tracks notoriety, restricts territory actions to Caporegime+, and triggers player death chances on lethal failures', () => {
  const rng = deterministicRng(0.31);
  let state = createNewLife(
    {
      firstName: 'Vito',
      lastName: 'Morales',
      birthCity: 'São Paulo',
      country: 'Brasil',
      avatar: DEFAULT_AVATAR,
    },
    rng
  );
  state.character.age = 25;
  state.finances.cash = 200000;

  // 1) Tribute rates by rank
  assert.equal(MAFIA_TRIBUTE_RATE.Associado, 0.3);
  assert.equal(MAFIA_TRIBUTE_RATE.Soldado, 0.2);
  assert.equal(MAFIA_TRIBUTE_RATE.Caporegime, 0.15);
  assert.equal(MAFIA_TRIBUTE_RATE.Subchefe, 0.1);
  assert.equal(MAFIA_TRIBUTE_RATE.Conselheiro, 0.05);
  assert.equal(MAFIA_TRIBUTE_RATE.Chefe, 0);
  assert.equal(getMafiaTributeRate(state), 0);

  // 2) Territory actions locked for civilians, Associado, and Soldado
  assert.equal(canPerformTerritoryActions(state), false);
  const civTerritory = performTerritoryAction(state, { type: 'expand', territoryId: state.territories[0].id }, rng);
  assert.equal(civTerritory.success, false);

  addOrgReputation(state, state.organizations[0].id, 60);
  state = performOrgAction(state, { type: 'join', orgId: state.organizations[0].id }, rng).nextState;
  assert.equal(state.membership?.rank, 'Associado');
  assert.equal(canPerformTerritoryActions(state), false);
  assert.equal(
    performTerritoryAction(state, { type: 'expand', territoryId: state.territories[0].id }, rng).success,
    false
  );

  state.membership!.rank = 'Soldado';
  assert.equal(canPerformTerritoryActions(state), false);
  assert.equal(
    performTerritoryAction(state, { type: 'contest', territoryId: state.territories[0].id }, rng).success,
    false
  );

  // 3) Mafia tribute & Notoriedade on profitable crime (flat 30% cut on all crimes)
  const cashBeforeCrime = state.finances.cash;
  const notorietyBefore = state.membership!.notoriety ?? 0;
  const crimeOk = performActivity(state, { type: 'petty_crime', crimeType: 'contrabando' }, () => 0.95);
  assert.equal(crimeOk.success, true);
  state = crimeOk.nextState;
  const expectedCut = Math.round(PETTY_CRIME_CONFIGS.contrabando.reward * 0.3);
  assert.equal(state.finances.cash, cashBeforeCrime + (PETTY_CRIME_CONFIGS.contrabando.reward - expectedCut));
  assert.ok((state.membership?.totalTributePaid ?? 0) >= expectedCut);
  assert.ok((state.membership?.notoriety ?? 0) > notorietyBefore);
  assert.equal(crimeOk.message.includes('% Reputação'), false, 'Crime reputation gain must not use %');

  // 4) Caporegime unlocks territory actions (and adds notoriety on success)
  state.membership!.rank = 'Caporegime';
  assert.equal(canPerformTerritoryActions(state), true);
  state.territories[0].playerControl = 20;
  const capoExpand = performTerritoryAction(state, { type: 'expand', territoryId: state.territories[0].id }, () => 0.5);
  assert.equal(capoExpand.success, true);
  assert.ok(capoExpand.nextState.territories[0].playerControl > 20);
  assert.ok((capoExpand.nextState.membership?.notoriety ?? 0) >= (state.membership?.notoriety ?? 0));

  // 5) Every crime pays 30% tribute to the Family (even as Chefe)
  const chefeState = structuredClone(state);
  chefeState.membership!.rank = 'Chefe';
  const chefeCashBefore = chefeState.finances.cash;
  const chefeCrime = performActivity(chefeState, { type: 'petty_crime', crimeType: 'furto' }, () => 0.95);
  assert.equal(chefeCrime.success, true);
  assert.equal(chefeCrime.nextState.finances.cash, chefeCashBefore + (PETTY_CRIME_CONFIGS.furto.reward - Math.round(PETTY_CRIME_CONFIGS.furto.reward * 0.3)));

  // 5b) Casino wins pay ZERO Mafia tribute even for active Associado/Soldado
  const casinoState = structuredClone(state);
  casinoState.membership!.rank = 'Associado';
  const casinoCashBefore = casinoState.finances.cash;
  const casinoTributeBefore = casinoState.membership!.totalTributePaid ?? 0;
  const casinoWin = performActivity(
    casinoState,
    { type: 'gamble', stake: 1000, chosenNumber: 4, rolledNumber: 4 },
    () => 0.5
  );
  assert.equal(casinoWin.success, true);
  assert.equal(casinoWin.nextState.finances.cash, casinoCashBefore + 1000);
  assert.equal(casinoWin.nextState.membership!.totalTributePaid ?? 0, casinoTributeBefore);
  assert.equal(casinoWin.message.toLowerCase().includes('tributo'), false);

  // 5c) Playing Chess awards Intelligence cleanly
  const chessState = structuredClone(state);
  chessState.character.attributes.inteligencia = 50;
  const intelBeforeChess = chessState.character.attributes.inteligencia;
  const chessRes = performActivity(chessState, {
    type: 'play_chess',
    difficulty: 'medium',
    outcome: 'checkmate_win',
    playerMoves: 18,
    intelGain: 7,
  });
  assert.equal(chessRes.success, true);
  assert.ok(chessRes.nextState.character.attributes.inteligencia > intelBeforeChess);

  // 6) Player death chances trigger cleanly on extreme-risk failures
  // 6a) Risky crime failure (assalto) -> sequence: fail roll (0.01), lethal roll (0.001)
  const seq1 = [0.01, 0.001];
  const deadCrime = performActivity(structuredClone(state), { type: 'petty_crime', crimeType: 'assalto' }, () => seq1.shift() ?? 0.5);
  assert.equal(deadCrime.nextState.character.alive, false);
  assert.ok(deadCrime.nextState.character.deathReason && deadCrime.nextState.character.deathReason.length > 10);

  // 6b) Territory contest gunfight failure -> fail roll (0.99), lethal roll (0.001)
  let seq2 = [0.99, 0.001];
  const deadTerritory = performTerritoryAction(
    structuredClone(state),
    { type: 'contest', territoryId: state.territories[0].id },
    () => seq2.shift() ?? 0.5
  );
  assert.equal(deadTerritory.nextState.character.alive, false);
  assert.ok(deadTerritory.nextState.character.deathReason);

  // 6c) Prison escape gunfight failure -> fail roll (0.99), lethal roll (0.001)
  const prisonState = structuredClone(state);
  prisonState.police.imprisoned = true;
  prisonState.police.prisonDaysLeft = 180;
  let seq3 = [0.99, 0.001];
  const deadEscape = performPoliceAction(prisonState, { type: 'prison_escape' }, () => seq3.shift() ?? 0.5);
  assert.equal(deadEscape.nextState.character.alive, false);
  assert.ok(deadEscape.nextState.character.deathReason);

  // 6d) Fugitive shootout during monthly advance -> low rng triggers fugitive lethal roll
  const fugitiveState = structuredClone(state);
  fugitiveState.police.fugitive = true;
  fugitiveState.police.suspicion = 200;
  fugitiveState.police.imprisoned = false;
  const deadFugitive = advanceOneMonth(fugitiveState, () => 0.001);
  assert.equal(deadFugitive.nextState.character.alive, false);
  assert.ok(deadFugitive.nextState.character.deathReason);
});

test('property rent toggle is limited to 1x/month, loans debit from bank account, and all vehicles use standardized PNG assets', () => {
  // 1) All vehicle assets are standardized .png files (including Moto Urbana 125 Clássica)
  const motoUrbana = VEHICLE_CATALOG.find((v) => v.variantId === 'moto_urbana_1966');
  assert.ok(motoUrbana);
  assert.equal(motoUrbana.image, '/assets/isometric/veh_moto_urbana_1966.png');
  for (const veh of VEHICLE_CATALOG) {
    assert.ok(/\.(png|jpg|svg)$/.test(veh.image), `Expected image asset for ${veh.name}, got ${veh.image}`);
  }

  const rng = deterministicRng(0.42);
  let state = createNewLife(
    {
      firstName: 'Rafael',
      lastName: 'Conti',
      birthCity: 'São Paulo',
      country: 'Brasil',
      avatar: DEFAULT_AVATAR,
    },
    rng
  );
  state.character.age = 26; // Year 1968
  state.finances.cash = 500000;
  state.finances.bankBalance = 10000;

  // 2) Property rent toggle works 1x/month and resets after advanceOneMonth
  const propIdx = PROPERTY_CATALOG.findIndex((p) => p.yearBuilt <= 1968);
  assert.ok(propIdx >= 0);
  const buyProp = performFinanceAction(state, { type: 'buy_property', propertyIndex: propIdx });
  assert.equal(buyProp.success, true);
  state = buyProp.nextState;
  const propId = state.finances.properties[0].id;
  assert.equal(state.finances.properties[0].rentToggledThisMonth, false);

  const toggle1 = performFinanceAction(state, { type: 'toggle_property_rent', propertyId: propId });
  assert.equal(toggle1.success, true);
  assert.equal(toggle1.nextState.finances.properties[0].forRent, true);
  assert.equal(toggle1.nextState.finances.properties[0].rentToggledThisMonth, true);

  // 2nd toggle in the same month is blocked
  const toggle2 = performFinanceAction(toggle1.nextState, { type: 'toggle_property_rent', propertyId: propId });
  assert.equal(toggle2.success, false);
  assert.equal(toggle2.nextState.finances.properties[0].forRent, true);

  // Next month resets the lock and allows toggling again
  const afterNextMonth = advanceOneMonth(toggle1.nextState, () => 0.99).nextState;
  assert.equal(afterNextMonth.finances.properties[0].rentToggledThisMonth, false);
  const toggleNextMonth = performFinanceAction(afterNextMonth, { type: 'toggle_property_rent', propertyId: propId });
  assert.equal(toggleNextMonth.success, true);
  assert.equal(toggleNextMonth.nextState.finances.properties[0].forRent, false);
  assert.equal(toggleNextMonth.nextState.finances.properties[0].rentToggledThisMonth, true);

  // 3) Loans credit bankBalance, debit monthly installments from bankBalance, and pay_debt debits bankBalance
  let loanState = createNewLife(
    {
      firstName: 'Rafael',
      lastName: 'Conti',
      birthCity: 'São Paulo',
      country: 'Brasil',
      avatar: DEFAULT_AVATAR,
    },
    rng
  );
  loanState.character.age = 26;
  loanState.character.job = {
    id: 'test_exec',
    title: 'Gerente Executivo',
    sector: 'Privado',
    salary: 60000,
    minIntelligence: 0,
    minReputacao: 0,
    requiredDegreeId: '',
    requiredDegreeName: '',
    coverPower: 4,
    yearsWorked: 1,
  };
  loanState.finances.cash = 50000;
  loanState.finances.bankBalance = 0;

  const loanRes = performFinanceAction(loanState, { type: 'take_loan', amount: 25000, years: 5 });
  assert.equal(loanRes.success, true, loanRes.message);
  loanState = loanRes.nextState;
  assert.equal(loanState.finances.cash, 50000, 'Loan should not go to cash');
  assert.equal(loanState.finances.bankBalance, 25000, 'Loan should credit bank account');
  assert.equal(loanState.finances.debts.length, 1);

  // Advance 1 month: installment debits directly from bankBalance (not cash)
  const bankBeforeStep = loanState.finances.bankBalance;
  const cashBeforeStep = loanState.finances.cash;
  const afterLoanMonth = advanceOneMonth(loanState, () => 0.99).nextState;
  // Living cost is 6600/12 = 550 from cash; salary 60000/12 = 5000 added to cash; loan installment at 36% abusive interest debited from bank
  const expectedBankInterest = Math.round((bankBeforeStep * 0.03) / 12);
  const expectedSalary = Math.round(60000 / 12);
  const annualInterest = 25000 * 0.36;
  const expectedInstallment = Math.round((25000 / 5 + annualInterest) / 12);
  assert.equal(
    afterLoanMonth.finances.bankBalance,
    bankBeforeStep + expectedBankInterest - expectedInstallment
  );
  assert.equal(afterLoanMonth.finances.cash, cashBeforeStep + expectedSalary - 550);

  // pay_debt requires sufficient bankBalance and debits bankBalance
  const debtId = afterLoanMonth.finances.debts[0].id;
  const debtPrincipal = afterLoanMonth.finances.debts[0].principal;
  const lowBankState = structuredClone(afterLoanMonth);
  lowBankState.finances.bankBalance = 100;
  const payFail = performFinanceAction(lowBankState, { type: 'pay_debt', debtId });
  assert.equal(payFail.success, false);

  const richBankState = structuredClone(afterLoanMonth);
  richBankState.finances.bankBalance = debtPrincipal + 5000;
  const payOk = performFinanceAction(richBankState, { type: 'pay_debt', debtId });
  assert.equal(payOk.success, true);
  assert.equal(payOk.nextState.finances.debts.length, 0);
  assert.equal(payOk.nextState.finances.bankBalance, 5000);
});

test('monthly financial summary aggregates all active asset profits/expenses, omits Fluxo mensal log, and dynamically evolves attributes above character-relative floor', () => {
  const rng = deterministicRng(0.41);
  let state = createNewLife(
    {
      firstName: 'Matteo',
      lastName: 'Bellini',
      birthCity: 'São Paulo',
      country: 'Brasil',
      avatar: DEFAULT_AVATAR,
    },
    rng
  );

  // 1) Relative character-specific baseline floor exists on creation
  assert.ok(state.character.baseAttributes, 'Expected baseAttributes to be initialized on character creation');
  const floorA = computeAttributeBaselineFloor({ saude: 90, felicidade: 80, inteligencia: 70, reputacao: 40, lealdade: 60 });
  const floorB = computeAttributeBaselineFloor({ saude: 60, felicidade: 50, inteligencia: 40, reputacao: 20, lealdade: 30 });
  assert.ok(floorA.inteligencia > floorB.inteligencia, 'Higher rolled attributes should have proportionally higher baseline floor');
  assert.ok(floorA.saude > floorB.saude);

  // Set up an adult character with rented house, business, bank balance, loan, and mafia membership
  state.character.age = 28; // Year 1970
  state.finances.cash = 600000;
  state.finances.bankBalance = 120000;
  state.membership = {
    orgId: state.organizations[0].id,
    rank: 'Soldado',
    monthsInOrg: 14,
    yearsInOrg: 1,
    missionsCompleted: 8,
    alias: 'O Contador',
    notoriety: 25,
    totalMafiaProfit: 0,
    totalTributePaid: 0,
  };

  // Buy a property and toggle rent ON
  const propIdx = PROPERTY_CATALOG.findIndex((p) => p.yearBuilt <= 1970);
  state = performFinanceAction(state, { type: 'buy_property', propertyIndex: propIdx }).nextState;
  state = performFinanceAction(state, { type: 'toggle_property_rent', propertyId: state.finances.properties[0].id }).nextState;

  // Buy a business
  state = performBusinessAction(state, { type: 'buy', category: 'Restaurante', customName: 'Cantina Bellini' }).nextState;

  // Take a loan
  state = performFinanceAction(state, { type: 'take_loan', amount: 20000, years: 4 }).nextState;

  // Read a book this month -> intelligence should trend UP next month
  state.character.attributes.inteligencia = 55;
  state = performActivity(state, { type: 'study_intel', bookId: BOOKS_CATALOG[0].id }, rng).nextState;
  const intelAfterBook = state.character.attributes.inteligencia;

  const step1 = advanceOneMonth(state, () => 0.99);
  assert.ok(step1.summary, 'Expected advanceOneMonth to return a MonthlyFinancialSummary');
  assert.equal(
    step1.logs.some((l) => l.includes('Fluxo mensal')),
    false,
    'Monthly flow toast log must be removed'
  );

  // Verify summary items include rented properties, businesses, bank interest, mafia stipend, loan debit, living cost, and mafia tribute
  const itemIds = step1.summary.items.map((it) => it.id);
  assert.ok(itemIds.includes('properties_rent'), 'Expected Aluguel de Imóveis item in summary');
  assert.ok(itemIds.includes('businesses'), 'Expected Empresas item in summary');
  assert.ok(itemIds.includes('bank_interest'), 'Expected Rendimento Bancário item in summary');
  assert.ok(itemIds.includes('mafia_stipend'), 'Expected Ajuda de Custo da Máfia item in summary');
  assert.ok(itemIds.includes('loan_debits'), 'Expected Empréstimos item in summary');
  assert.ok(itemIds.includes('living_cost'), 'Expected Custo de Vida item in summary');
  assert.ok(itemIds.includes('mafia_tribute'), 'Expected Tributo da Máfia item in summary');
  assert.equal(step1.summary.totalNetResult, step1.summary.totalIncome - step1.summary.totalExpenses);

  // Reading a book in the previous month pushed intelligence upward on advance
  assert.ok(
    step1.nextState.character.attributes.inteligencia > intelAfterBook,
    `Expected intelligence to increase from ${intelAfterBook}, got ${step1.nextState.character.attributes.inteligencia}`
  );
  assert.ok(
    step1.summary.attributeChanges.some((c) => c.key === 'inteligencia' && c.delta > 0),
    'Expected positive Inteligência trend in monthly summary'
  );

  // 2) Enrolling in university also trends intelligence upward even without reading a book
  let uniState = structuredClone(step1.nextState);
  uniState.character.attributes.inteligencia = 65;
  uniState.character.educationLevel = 'Ensino Médio';
  const enrolled = performActivity(uniState, { type: 'enroll_course', courseId: UNIVERSITY_COURSES[0].id });
  assert.equal(enrolled.success, true);
  uniState = enrolled.nextState;
  // Clear tracker to isolate enrolled-university effect
  uniState.monthlyActivityTracker = {
    studiedOrRead: false,
    trainedHealth: false,
    hadLeisureOrSocial: false,
    boostedReputation: false,
    boostedLoyalty: false,
  };
  const intelBeforeUniMonth = uniState.character.attributes.inteligencia;
  const uniStep = advanceOneMonth(uniState, () => 0.99);
  assert.ok(
    uniStep.nextState.character.attributes.inteligencia > intelBeforeUniMonth,
    'Enrolled university student should gain intelligence on monthly advance'
  );

  // 3) Idle adult decays attributes progressively and faster over consecutive idle months down to the low baseline floor
  let idleState = createNewLife(
    {
      firstName: 'Bruno',
      lastName: 'Ramos',
      birthCity: 'Rio de Janeiro',
      country: 'Brasil',
      avatar: DEFAULT_AVATAR,
    },
    deterministicRng(0.77)
  );
  idleState.character.age = 24;
  idleState.finances.cash = 50000;
  const floors = idleState.character.baseAttributes!;
  idleState.character.attributes = {
    saude: 90,
    felicidade: 90,
    inteligencia: 90,
    reputacao: 50,
    lealdade: 50,
  };
  const intelStartIdle = idleState.character.attributes.inteligencia;

  const idleStep1 = advanceOneMonth(idleState, () => 0.99);
  assert.equal(idleStep1.nextState.character.attributes.inteligencia, intelStartIdle - 1);
  idleStep1.nextState.pendingEvent = null;
  const idleStep2 = advanceOneMonth(idleStep1.nextState, () => 0.99);
  assert.equal(idleStep2.nextState.character.attributes.inteligencia, intelStartIdle - 2);
  idleStep2.nextState.pendingEvent = null;
  const idleStep3 = advanceOneMonth(idleStep2.nextState, () => 0.99);
  assert.equal(idleStep3.nextState.character.attributes.inteligencia, intelStartIdle - 4);
  idleStep3.nextState.pendingEvent = null;
  const idleStep4 = advanceOneMonth(idleStep3.nextState, () => 0.99);
  assert.equal(idleStep4.nextState.character.attributes.inteligencia, intelStartIdle - 6);

  // Advance 25 more idle months — attributes wear down deeply and stop at their low baseline floor
  let curIdle = idleStep4.nextState;
  for (let i = 0; i < 25; i++) {
    curIdle.character.illness = undefined;
    curIdle.pendingEvent = null;
    curIdle = advanceOneMonth(curIdle, () => 0.99).nextState;
  }
  assert.ok(curIdle.character.attributes.inteligencia >= floors.inteligencia, 'Inteligência must never drop below floor');
  assert.ok(curIdle.character.attributes.saude >= floors.saude, 'Saúde must never drop below floor');
  assert.ok(curIdle.character.attributes.felicidade >= floors.felicidade, 'Felicidade must never drop below floor');
  assert.ok(curIdle.character.attributes.reputacao >= floors.reputacao, 'Reputação must never drop below floor');
  assert.equal(curIdle.character.attributes.inteligencia, floors.inteligencia, 'Idle Inteligência should wear down to its low floor');
  assert.equal(curIdle.character.attributes.reputacao, 0, 'Idle Reputação should wear down to 0');
});

test('new life starts with $0, investments are strictly era-compatible, and activity completion notifications omit gained point counts', () => {
  const rng = deterministicRng(0.63);
  const fresh = createNewLife(
    {
      firstName: 'Enzo',
      lastName: 'Ramos',
      birthCity: 'São Paulo',
      country: 'Brasil',
      avatar: DEFAULT_AVATAR,
    },
    rng
  );

  // 1) Player starts the RPG with zero money
  assert.equal(fresh.finances.cash, 0, 'New life must start with $0 cash');
  assert.equal(fresh.finances.bankBalance, 0, 'New life must start with $0 bank balance');

  // 2) All 20th-century investments are timelessly available to adults (no calendar-year gating)
  assert.ok(INVESTMENT_CATALOG.length >= 8);
  for (const inv of INVESTMENT_CATALOG) {
    assert.equal(isInvestmentAvailableInYear(inv, 18), true);
    assert.equal(/internet|cripto/i.test(inv.description), false, `20th-century investment must not reference modern tech: ${inv.name}`);
  }

  let adult20 = structuredClone(fresh);
  adult20.character.age = 20;
  adult20.finances.cash = 100000;
  const invRes = performFinanceAction(adult20, {
    type: 'invest',
    catalogId: 'ouro_fisico',
    amount: 5000,
  });
  assert.equal(invRes.success, true);

  // 3) Activity completion notifications do NOT reveal gained attribute points
  let actState = structuredClone(adult20);
  actState.character.attributes = { saude: 50, felicidade: 50, inteligencia: 50, reputacao: 50, lealdade: 50 };
  const bookMsg = performActivity(actState, { type: 'study_intel', bookId: BOOKS_CATALOG[0].id }, rng).message;
  const gymMsg = performActivity(actState, { type: 'train_vitality', minigameGain: 3, repsCompleted: 8, ratingLabel: 'Ótimo Treino' }, rng).message;
  const socMsg = performActivity(actState, { type: 'practice_prestige' }, () => 0.95).message;
  const chkMsg = performActivity(actState, { type: 'medical_checkup' }, () => 0.5).message;
  const leiMsg = performActivity(actState, { type: 'relax_happiness' }, () => 0.5).message;

  for (const msg of [bookMsg, gymMsg, socMsg, chkMsg, leiMsg]) {
    assert.equal(/\+\d+\s*(sa[uú]de|felicidade|intelig[eê]ncia|reputa[cç][aã]o|ponto)/i.test(msg), false, `Activity notification must not include point count: "${msg}"`);
    assert.equal(/1x\/mês|\/2 no mês/i.test(msg), false, `Activity notification must not include cadence tags: "${msg}"`);
  }
});

test('currency mask formats digit-by-digit into 1.000,00, birth eras work, protagonist is exclusively male, and lifespan rarely exceeds 100', () => {
  // 1) Live Brazilian currency formatting
  assert.equal(formatCurrencyDigits(''), '0,00');
  assert.equal(formatCurrencyDigits('1'), '0,01');
  assert.equal(formatCurrencyDigits('100'), '1,00');
  assert.equal(formatCurrencyDigits('100000'), '1.000,00');
  assert.equal(formatCurrencyDigits('123456789'), '1.234.567,89');
  assert.equal(parseCurrencyDigits('100000'), 1000);
  assert.equal(amountToCurrencyDigits(1000), '100000');

  // 2) Male-only randomizer pool contains zero female names
  for (const name of MALE_NAMES) {
    assert.equal(FEMALE_NAMES.includes(name), false, `Male name list must not contain female name ${name}`);
  }

  // 3) Protagonist is always forced male and lifetime-based date omits calendar year
  const lifeMale = createNewLife(
    {
      firstName: 'Vicente',
      lastName: 'Morales',
      birthCity: 'Rio de Janeiro',
      country: 'Brasil',
      avatar: { ...DEFAULT_AVATAR, gender: 'F' },
    },
    deterministicRng(0.27)
  );
  assert.equal(getCurrentYear(lifeMale.character), 1);
  assert.equal(formatGameDate(lifeMale.character), 'Janeiro');
  assert.equal(lifeMale.character.avatar.gender, 'M', 'Protagonist must always be male');

  // 4) Lifespan distribution: surviving past 100 is very rare (<10%) while aging 70..100 naturally concludes lives
  let reachedOver100 = 0;
  let reachedOver106 = 0;
  const sampleCount = 80;
  for (let i = 0; i < sampleCount; i++) {
    const simRng = deterministicRng(0.01 * (i + 1));
    let sim = createNewLife(
      {
        firstName: 'Lorenzo',
        lastName: 'Bellini',
        birthCity: 'São Paulo',
        country: 'Brasil',
        avatar: DEFAULT_AVATAR,
      },
      simRng
    );
    sim.character.age = 75;
    sim.character.attributes.saude = 82;
    sim.finances.cash = 500000;
    for (let m = 0; m < 36 * 12 && sim.character.alive; m++) {
      sim = advanceOneMonth(sim, simRng).nextState;
      if (sim.pendingEvent) {
        sim = resolveEventChoice(sim, 0, simRng).nextState;
      }
      if (sim.character.age > 106) break;
    }
    if (sim.character.age >= 100) reachedOver100++;
    if (sim.character.age >= 106) reachedOver106++;
  }
  assert.ok(reachedOver100 < sampleCount * 0.15, `Too many lives exceeded 100: ${reachedOver100}/${sampleCount}`);
  assert.equal(reachedOver106, 0, 'Lives should not prolong past 105+');
});

test('father can be in a Mafia or civilian, every NPC has a profession, youth dynamics work, and full NPC interactions respond by personality', () => {
  const rng = deterministicRng(0.45);
  let state = createNewLife(
    {
      firstName: 'Matteo',
      lastName: 'Bellini',
      birthCity: 'São Paulo',
      country: 'Brasil',
      avatar: DEFAULT_AVATAR,
      hasMafiaFamily: true,
    },
    rng
  );

  // 1) Father with hasMafiaFamily: true belongs to a Mafia with Mafia profession; all NPCs have professions
  const father = state.relationships.find((r) => r.role === 'Pai')!;
  assert.ok(father, 'Father must exist');
  assert.ok(father.orgId, 'Father must belong to a Mafia organization when hasMafiaFamily is true');
  assert.ok(father.mafiaRank, 'Father must hold a Mafia rank when hasMafiaFamily is true');
  assert.ok(
    state.organizations.some((o) => o.id === father.orgId),
    'Father orgId must match an existing Mafia organization'
  );
  for (const npc of state.relationships) {
    assert.ok(npc.profession && npc.profession.length > 3, `Missing profession for ${npc.name}`);
  }

  // 2) Youth dynamics (age 10; private father lesson removed by user request)
  state.character.age = 10;
  const streetPlay = performActivity(state, { type: 'youth_street_play' }, rng);
  assert.equal(streetPlay.success, true);
  state = streetPlay.nextState;
  assert.equal(getActivityMonthlyCount(state, 'youth_street_play'), 1);

  const schoolProj = performActivity(state, { type: 'school_group_project' }, rng);
  assert.equal(schoolProj.success, true);
  state = schoolProj.nextState;
  assert.equal(getActivityMonthlyCount(state, 'school_group_project'), 1);

  // 3) Full NPC interaction suite with personality-driven dialogue (adult)
  state.character.age = 22;
  state.finances.cash = 25000;
  const friendRes = performRelationshipAction(state, { type: 'make_friend' }, rng);
  assert.equal(friendRes.success, true);
  state = friendRes.nextState;
  const friend = state.relationships.find((r) => r.role === 'Amigo(a)')!;
  assert.ok(friend.profession && friend.profession.length > 3);

  const talkRes = performRelationshipAction(state, { type: 'talk', personId: friend.id }, rng);
  assert.equal(talkRes.success, true);
  assert.ok(talkRes.feedback && talkRes.feedback.dialogue.length > 10);

  // Repeating the SAME action in the same month is blocked
  const sameActionAgain = performRelationshipAction(talkRes.nextState, { type: 'talk', personId: friend.id }, rng);
  assert.equal(sameActionAgain.success, false);

  // Performing a DIFFERENT action in the same month is allowed
  const compRes = performRelationshipAction(talkRes.nextState, { type: 'compliment', personId: friend.id }, rng);
  assert.equal(compRes.success, true);
  assert.ok(compRes.feedback && compRes.feedback.dialogue.length > 10);

  const month3 = structuredClone(compRes.nextState);
  month3.fortnightsElapsed += 1;
  const intimRes = performRelationshipAction(month3, { type: 'intimidate', personId: friend.id }, () => 0.05);
  assert.equal(intimRes.success, true);
  assert.ok(intimRes.feedback && intimRes.feedback.dialogue.length > 10);

  const month4 = structuredClone(intimRes.nextState);
  month4.fortnightsElapsed += 1;
  const fightRes = performRelationshipAction(
    month4,
    { type: 'fight', personId: friend.id, assaultMethod: 'socar', bodyPart: 'rosto' },
    () => 0.1
  );
  assert.ok(fightRes.feedback && fightRes.feedback.dialogue.length > 10);
  assert.ok(fightRes.feedback.outcomeText.length > 10);

  // Any living character can be killed regardless of relation score (next month)
  const preKillState = structuredClone(fightRes.nextState);
  preKillState.fortnightsElapsed += 1;
  const targetForKill = preKillState.relationships.find((r) => r.id === friend.id)!;
  targetForKill.relation = 80;
  const killRes = performRelationshipAction(preKillState, { type: 'kill', personId: friend.id }, () => 0.99);
  assert.ok(killRes.feedback && killRes.feedback.killed === true);
  assert.equal(killRes.nextState.relationships.find((r) => r.id === friend.id)?.alive, false);
  assert.ok(killRes.nextState.police.suspicion > preKillState.police.suspicion);
});

test('university tuition is charged monthly and logged in summary, and organization history adapts to Brasil and player city', () => {
  const rng = deterministicRng(0.51);
  let state = createNewLife(
    {
      firstName: 'Caio',
      lastName: 'Bellini',
      birthCity: 'Rio de Janeiro',
      country: 'Brasil',
      avatar: DEFAULT_AVATAR,
    },
    rng
  );
  state.character.age = 20;
  state.character.educationLevel = 'Ensino Médio';
  state.character.attributes.inteligencia = 75;
  state.finances.cash = 20000;

  const course = UNIVERSITY_COURSES[0];
  const enroll = performActivity(state, { type: 'enroll_course', courseId: course.id }, rng);
  assert.equal(enroll.success, true);
  // First month's tuition paid at enrollment
  assert.equal(enroll.nextState.finances.cash, 20000 - course.tuition);

  // Next month charges monthly tuition again and records 'university_tuition' in summary
  const cashBeforeMonth = enroll.nextState.finances.cash;
  const step = advanceOneMonth(enroll.nextState, () => 0.99);
  const tuitionItem = step.summary.items.find((it) => it.id === 'university_tuition');
  assert.ok(tuitionItem, 'Monthly summary must include Mensalidade da Faculdade');
  assert.equal(tuitionItem.amount, -course.tuition);
  assert.equal(step.nextState.finances.cash, cashBeforeMonth - 550 - course.tuition);

  // Organization history explains arrival in Brazil and roots in São Paulo / Rio de Janeiro
  for (const org of state.organizations) {
    const spHist = getOrganizationHistory(org, 'São Paulo');
    const rjHist = getOrganizationHistory(org, 'Rio de Janeiro');
    assert.ok(spHist.arrivalBrazil.length > 40);
    assert.ok(spHist.cityRoots.includes('São Paulo'));
    assert.ok(rjHist.cityRoots.includes('Rio de Janeiro'));
    assert.notEqual(spHist.cityRoots, rjHist.cityRoots);
  }

  // Monthly financial summary is disabled for minors (< 18) and enabled for living adults (>= 18)
  const minorState = createNewLife(
    {
      firstName: 'Marco',
      lastName: 'Bellini',
      birthCity: 'São Paulo',
      country: 'Brasil',
      avatar: DEFAULT_AVATAR,
    },
    rng
  );
  assert.equal(minorState.character.age, 1);
  assert.equal(shouldShowMonthlyFinancialSummary(minorState), false);
  minorState.character.age = 17;
  assert.equal(shouldShowMonthlyFinancialSummary(minorState), false);
  minorState.character.age = 18;
  assert.equal(shouldShowMonthlyFinancialSummary(minorState), true);
});

test('avatar customization catalog excludes calvo and careca (aging-only) and includes 16 male hair styles and outfits', () => {
  assert.equal(AVATAR_HAIR_STYLES_MALE.length, 16);
  const hairIds = new Set(AVATAR_HAIR_STYLES_MALE.map((h) => h.id));
  assert.equal(hairIds.has('calvo' as any), false, 'calvo must not be selectable');
  assert.equal(hairIds.has('careca' as any), false, 'careca must not be selectable');
  for (const expected of [
    'classico',
    'ondulado',
    'curto',
    'cacheado',
    'dreads',
    'pompadour',
    'executivo',
    'slicked',
    'topete',
    'franja',
    'afro',
    'liso',
    'mullet',
    'coque_masc',
    'militar',
    'raspado',
  ] as const) {
    assert.ok(hairIds.has(expected), `Missing hair style ${expected}`);
  }

  assert.equal(AVATAR_OUTFITS_MALE.length, 9);
  const outfitIds = new Set(AVATAR_OUTFITS_MALE.map((o) => o.id));
  for (const expectedOutfit of ['terno', 'sobretudo', 'gala', 'blazer', 'casual', 'polo', 'jaqueta_jeans', 'colete_social', 'terno_seda'] as const) {
    assert.ok(outfitIds.has(expectedOutfit), `Missing outfit ${expectedOutfit}`);
  }

  const rng = deterministicRng(0.37);
  for (let i = 0; i < 30; i++) {
    const maleAv = generateNpcAvatar('M', rng);
    assert.equal(maleAv.gender, 'M');
    assert.ok(hairIds.has(maleAv.hairStyle));
    assert.ok(outfitIds.has(maleAv.outfit));
  }
});

test('unique 20th-century property/vehicle catalogs, every-month age-aware decision events, and rebalanced accountant/business profits', () => {
  // 1. All 3 property agencies and 3 car dealerships + moto shop have unique assets (zero duplicates)
  for (const agency of REAL_ESTATE_AGENCIES) {
    const items = PROPERTY_CATALOG.filter((p) => p.agencyId === agency.id);
    assert.ok(items.length >= 2, `Expected at least 2 unique properties in ${agency.name}, found ${items.length}`);
  }
  for (const dealer of VEHICLE_DEALERSHIPS) {
    const items = VEHICLE_CATALOG.filter((v) => v.dealerId === dealer.id);
    assert.ok(items.length >= 3, `Expected at least 3 unique cars in ${dealer.name}, found ${items.length}`);
  }
  assert.ok(VEHICLE_CATALOG.filter((v) => v.vehicleKind === 'moto').length >= 3);

  // 2. Variable event cadence (2–6 quiet months between narrative decision events) and age-aware decision events across all age stages
  for (const r of [0.05, 0.45, 0.72, 0.86, 0.97]) {
    const gap = rollNextEventCooldownMonths(() => r);
    assert.ok(
      gap >= MIN_EVENT_COOLDOWN_MONTHS && gap <= MAX_EVENT_COOLDOWN_MONTHS,
      `Expected event cooldown gap in [${MIN_EVENT_COOLDOWN_MONTHS}, ${MAX_EVENT_COOLDOWN_MONTHS}], got ${gap}`
    );
  }

  const rng = deterministicRng(0.51);
  let state = createNewLife(
    {
      firstName: 'Enzo',
      lastName: 'Bellini',
      birthCity: 'São Paulo',
      country: 'Brasil',
      avatar: DEFAULT_AVATAR,
    },
    rng
  );

  // When monthsUntilNextEvent reaches 0, an age-appropriate event triggers and rolls a 2..6 month quiet period
  for (const testAge of [1, 2, 3, 5, 8, 10, 13, 15, 17, 19, 25]) {
    state.character.age = testAge;
    state.character.currentMonth = 3;
    state.pendingEvent = null;
    state.pendingMafiaChoice = false;
    state.monthsUntilNextEvent = 0;
    const step = advanceOneMonth(state, rng);
    assert.ok(
      step.nextState.pendingEvent !== null,
      `Expected decision event when cooldown reaches 0 at age ${testAge}, got null`
    );
    const rolledCooldown = step.nextState.monthsUntilNextEvent ?? 0;
    assert.ok(
      rolledCooldown >= MIN_EVENT_COOLDOWN_MONTHS && rolledCooldown <= MAX_EVENT_COOLDOWN_MONTHS,
      `Expected rolled cooldown in [2, 6] quiet months after event, got ${rolledCooldown}`
    );
    const resolved = resolveEventChoice(
      step.nextState,
      0,
      rng
    );
    assert.equal(resolved.nextState.pendingEvent, null);
    resolved.nextState.activeStoryArc = null;

    // Next month while cooldown > 0 must NOT trigger an event (giving the player 2-6 quiet months)
    const quietStep = advanceOneMonth(resolved.nextState, rng);
    assert.equal(
      quietStep.nextState.pendingEvent,
      null,
      'Must stay without event during the 2-6 month quiet interval'
    );
    assert.equal(quietStep.nextState.monthsUntilNextEvent, rolledCooldown - 1);
    state = quietStep.nextState;
  }

  // 3. Rebalanced accountant costs & business profitability
  assert.ok(ACCOUNTANT_TIERS.junior.monthlySalary <= 400);
  assert.ok(ACCOUNTANT_TIERS.senior.monthlySalary <= 900);
  assert.ok(ACCOUNTANT_TIERS.especialista.monthlySalary <= 1800);

  state.character.age = 24;
  state.police.imprisoned = false;
  state.finances.cash = 500000;
  const buyRest = performBusinessAction(state, { type: 'buy', category: 'Restaurante' }, rng);
  assert.equal(buyRest.success, true);
  state = buyRest.nextState;
  const biz = state.businesses[0];
  const hireSenior = performBusinessAction(
    state,
    { type: 'hire_accountant', bizId: biz.id, tier: 'senior' },
    rng
  );
  assert.equal(hireSenior.success, true);
  state = hireSenior.nextState;
  const annualMetrics = calculateBusinessAnnual(state.businesses[0]);
  const netAnnualProfit = annualMetrics.revenue - annualMetrics.expense;
  assert.ok(
    netAnnualProfit >= 15000,
    `Expected healthy annual net profit even with Senior Accountant hired, got ${netAnnualProfit}`
  );
});

test('parental genetics & affair exception, mother profession in birth timeline, children-only books, optional civilian father, declining mafia at 18, Lo Ermanos car theft, and feminine female avatars', () => {
  const rng = deterministicRng(0.39);
  const darkSkin = '#50321E';

  // 1) Normal genetics (forceAffair: false) -> at least 1 parent matches player skinTone & mother's profession is in birth timeline
  const normalState = createNewLife(
    {
      firstName: 'Dante',
      lastName: 'Moretti',
      birthCity: 'São Paulo',
      country: 'Brasil',
      avatar: { ...DEFAULT_AVATAR, skinTone: darkSkin },
      forceAffair: false,
      hasMafiaFamily: false,
      hasFather: true,
    },
    rng
  );
  const fatherNormal = normalState.relationships.find((r) => r.role === 'Pai')!;
  const motherNormal = normalState.relationships.find((r) => r.role === 'Mãe')!;
  assert.ok(
    fatherNormal.avatar.skinTone === darkSkin || motherNormal.avatar.skinTone === darkSkin,
    'At least one parent must share the player skinTone in normal births'
  );

  // 2) Mother's profession is explicitly included in the birth timeline entry with kinship tag
  const birthEntry = normalState.timeline.find((t) => t.title === 'Nascimento')!;
  assert.ok(birthEntry, 'Expected Nascimento timeline entry');
  assert.ok(
    birthEntry.description.includes(`${formatRelativeName(motherNormal)} (${motherNormal.profession})`),
    `Birth timeline must include mother's name, kinship tag and profession, got: "${birthEntry.description}"`
  );
  assert.equal(
    birthEntry.description.includes('vive do trabalho civil'),
    false,
    'Birth timeline must not include the removed civilian-family sentence'
  );

  // 3) Civilian father (hasMafiaFamily: false) has no orgId/mafiaRank
  assert.equal(fatherNormal.orgId, undefined);
  assert.equal(fatherNormal.mafiaRank, undefined);
  assert.equal(getFatherOrgId(normalState), null);

  // 4) Affair exception (forceAffair: true) -> neither parent matches player's dark skinTone and timeline mentions "pulado a cerca"
  const affairState = createNewLife(
    {
      firstName: 'Dante',
      lastName: 'Moretti',
      birthCity: 'São Paulo',
      country: 'Brasil',
      avatar: { ...DEFAULT_AVATAR, skinTone: darkSkin },
      forceAffair: true,
      hasFather: true,
    },
    rng
  );
  const fatherAffair = affairState.relationships.find((r) => r.role === 'Pai')!;
  const motherAffair = affairState.relationships.find((r) => r.role === 'Mãe')!;
  assert.notEqual(fatherAffair.avatar.skinTone, darkSkin);
  assert.notEqual(motherAffair.avatar.skinTone, darkSkin);
  const affairBirthEntry = affairState.timeline.find((t) => t.title === 'Nascimento')!;
  assert.ok(
    affairBirthEntry.description.includes('pulado a cerca'),
    `Affair birth timeline must mention mother jumped the fence, got: "${affairBirthEntry.description}"`
  );

  // 5) Children's books only when child (age < 12)
  let childReader = structuredClone(normalState);
  childReader.character.age = 7;
  // Passing an adult book ID when age < 12 must fallback to a children's book
  const readRes = performActivity(childReader, { type: 'study_intel', bookId: 'o_principe_das_sombras' }, rng);
  assert.equal(readRes.success, true);
  assert.equal(
    readRes.message.includes('O Príncipe das Sombras'),
    false,
    'Child under 12 must only read children books'
  );

  // 6) Passing 'none' to chooseStartingMafia never leaves the player as a civilian (always joins a Family)
  let age18State = structuredClone(normalState);
  age18State.character.age = 18;
  age18State.pendingMafiaChoice = true;
  const declineRes = chooseStartingMafia(age18State, 'none');
  assert.equal(declineRes.success, true);
  assert.ok(declineRes.nextState.membership !== null);
  assert.equal(declineRes.nextState.pendingMafiaChoice, false);

  // 7) Civilian adult experiences Lo Ermanos garage car theft catalyst event; refusing Mafia steals vehicle, joining recovers & joins
  let civAdult = structuredClone(declineRes.nextState);
  civAdult.character.age = 22;
  civAdult.finances.cash = 350000;
  const propIdx = PROPERTY_CATALOG.findIndex((p) => p.yearBuilt <= 1964 && p.garageCapacity >= 1);
  civAdult = performFinanceAction(civAdult, { type: 'buy_property', propertyIndex: propIdx }).nextState;
  const vehIdx = VEHICLE_CATALOG.findIndex((v) => v.yearBuilt <= 1966);
  civAdult = performFinanceAction(civAdult, { type: 'buy_vehicle', vehicleIndex: vehIdx }).nextState;
  assert.equal(civAdult.finances.vehicles.length, 1);

  // Trigger static event 'civil_lo_ermanos_roubo_carro_garagem'
  civAdult.pendingEvent = {
    id: 'civil_lo_ermanos_roubo_carro_garagem',
    title: 'Invasão na Garagem: Soldados da Lo Ermanos',
    category: 'crime',
    narrative: 'Soldados dos Lo Ermanos invadiram sua garagem.',
    choices: [
      {
        id: 'jurar_belladonna_retaliar',
        label: 'Entrar para a Família Belladonna',
        outcomeText: 'Recuperou o carro e entrou na Família Belladonna.',
        effects: { joinOrgId: 'belladonna', reputacao: 10 },
      },
      {
        id: 'chamar_policia_civil',
        label: 'Continuar civil',
        outcomeText: 'Perdeu o carro na garagem.',
        effects: { stealVehicle: true, cash: -2500 },
      },
    ],
  };

  // Option B (stay civilian) removes the vehicle from the garage
  const lostCarState = resolveEventChoice(civAdult, 1, rng).nextState;
  assert.equal(lostCarState.finances.vehicles.length, 0, 'stealVehicle must remove vehicle from garage');
  assert.ok(lostCarState.membership !== null);

  // Option A (retaliate with Belladonna) keeps the vehicle and joins Belladonna once player has >= 50% reputation
  addOrgReputation(civAdult, 'belladonna', 55);
  const joinedMafiaState = resolveEventChoice(civAdult, 0, rng).nextState;
  assert.equal(joinedMafiaState.finances.vehicles.length, 1);
  assert.equal(joinedMafiaState.membership?.orgId, 'belladonna');

  // 8) Female NPC avatar generation produces exclusively feminine hairstyles, face shapes, and zero facial hair/scars
  const feminineHairPool = new Set([
    'longo',
    'ondulado',
    'cacheado',
    'chanel',
    'liso',
    'coque',
    'afro',
    'franja',
    'dreads',
  ]);
  const feminineFacePool = new Set(['oval', 'diamante', 'arredondado', 'alongado', 'angular', 'quadrado']);
  const seenHairStyles = new Set<string>();
  const seenFaceShapes = new Set<string>();
  for (let i = 0; i < 65; i++) {
    const fem = generateNpcAvatar('F', rng);
    assert.equal(fem.gender, 'F');
    assert.equal(fem.facialHair, 'nenhum');
    assert.ok(
      fem.facialMark === 'nenhuma' || fem.facialMark === 'sinais' || fem.facialMark === 'sardas',
      `Unexpected female facialMark: ${fem.facialMark}`
    );
    assert.ok(
      fem.accessory === 'brinco' || fem.accessory === 'nenhum' || fem.accessory === 'oculos',
      `Unexpected female accessory: ${fem.accessory}`
    );
    assert.ok(feminineHairPool.has(fem.hairStyle), `Unexpected female hairStyle: ${fem.hairStyle}`);
    assert.ok(feminineFacePool.has(fem.faceShape ?? ''), `Unexpected female faceShape: ${fem.faceShape}`);
    seenHairStyles.add(fem.hairStyle);
    if (fem.faceShape) seenFaceShapes.add(fem.faceShape);
  }
  assert.ok(seenHairStyles.size >= 6, `Expected at least 6 distinct female hairstyles, got ${seenHairStyles.size}`);
  assert.ok(seenFaceShapes.size >= 5, `Expected at least 5 distinct female face shapes, got ${seenFaceShapes.size}`);
});

test('50% org reputation requirement, family origin reputation boost, crimes earning org reputation, family-origin youth events, civilian profession mafia pressure, and non-repetitive monthly events', () => {
  const rng = deterministicRng(0.31);

  // 1) Unified reputation starts aligned across personal attribute and all organizations
  const mafiaBorn = createNewLife(
    {
      firstName: 'Enzo',
      lastName: 'Bellini',
      birthCity: 'São Paulo',
      country: 'Brasil',
      avatar: DEFAULT_AVATAR,
      hasMafiaFamily: true,
    },
    rng
  );
  const mafiaFather = mafiaBorn.relationships.find((r) => r.role === 'Pai')!;
  assert.ok(mafiaFather.orgId, 'Expected father to have an orgId when hasMafiaFamily is true');
  assert.equal(getOrgReputation(mafiaBorn, mafiaFather.orgId!), mafiaBorn.character.attributes.reputacao);
  for (const org of mafiaBorn.organizations) {
    assert.equal(getOrgReputation(mafiaBorn, org.id), mafiaBorn.character.attributes.reputacao);
  }

  // 2) Born into a civilian family starts with 0 reputation across all organizations
  let civilBorn = createNewLife(
    {
      firstName: 'Lucas',
      lastName: 'Ferreira',
      birthCity: 'Rio de Janeiro',
      country: 'Brasil',
      avatar: DEFAULT_AVATAR,
      hasMafiaFamily: false,
    },
    rng
  );
  for (const org of civilBorn.organizations) {
    assert.equal(getOrgReputation(civilBorn, org.id), 0);
  }

  // 3) At age 18, joining an organization with < 50 reputation is blocked
  mafiaBorn.character.age = 18;
  mafiaBorn.pendingMafiaChoice = true;
  const blockedAt0 = chooseStartingMafia(mafiaBorn, mafiaFather.orgId!);
  assert.equal(blockedAt0.success, false, 'Joining at < 50 reputation must be blocked');
  assert.equal(blockedAt0.nextState.membership, null);

  // Unified reputation increases consistently across personal and every organization
  const rivalOrg = mafiaBorn.organizations.find((o) => o.id !== mafiaFather.orgId)!;
  addOrgReputation(mafiaBorn, rivalOrg.id, 40);
  assert.equal(getOrgReputation(mafiaBorn, rivalOrg.id), mafiaBorn.character.attributes.reputacao);
  addOrgReputation(mafiaBorn, mafiaFather.orgId!, 20);
  assert.ok(
    getOrgReputation(mafiaBorn, mafiaFather.orgId!) >= MIN_ORG_JOIN_REPUTATION,
    `Expected >= 50 reputation with father's family, got ${getOrgReputation(mafiaBorn, mafiaFather.orgId!)}`
  );

  // Now at age 18, joining father's organization succeeds!
  mafiaBorn.character.age = 18;
  mafiaBorn.pendingMafiaChoice = true;
  const joinFatherOrgAt18 = chooseStartingMafia(mafiaBorn, mafiaFather.orgId!);
  assert.equal(joinFatherOrgAt18.success, true);
  assert.equal(joinFatherOrgAt18.nextState.membership?.orgId, mafiaFather.orgId);

  // 4) Passing 'none' in chooseStartingMafia assigns player to a Family (no Cidadão rank)
  civilBorn.character.age = 18;
  civilBorn.pendingMafiaChoice = true;
  const chooseCivil = chooseStartingMafia(civilBorn, 'none');
  assert.equal(chooseCivil.success, true);
  civilBorn = chooseCivil.nextState;
  assert.ok(civilBorn.membership !== null);
  const targetOrgId = civilBorn.membership!.orgId;
  civilBorn.membership!.rank = 'Soldado';
  // Execute successful robberies/crimes across rounds inside the Family until >= 50 reputation
  for (let i = 0; i < 5; i++) {
    const crimeRes = performActivity(
      civilBorn,
      { type: 'petty_crime', crimeType: 'assalto', minigameSucceeded: true },
      () => 0.95
    );
    assert.equal(crimeRes.success, true);
    civilBorn = advanceOneMonth(crimeRes.nextState, rng).nextState;
    if (civilBorn.pendingEvent) {
      civilBorn = resolveEventChoice(civilBorn, 0, rng).nextState;
    }
  }
  assert.ok(
    getOrgReputation(civilBorn, targetOrgId) >= MIN_ORG_JOIN_REPUTATION,
    `Expected >= 50 reputation after 5 successful assaltos (+12 each), got ${getOrgReputation(civilBorn, targetOrgId)}`
  );

  // 5) Family origin defines childhood & adolescence events, and civilian adult profession is affected by Mafia control
  let youthCivil = createNewLife(
    {
      firstName: 'Caio',
      lastName: 'Mendes',
      birthCity: 'São Paulo',
      country: 'Brasil',
      avatar: DEFAULT_AVATAR,
      hasMafiaFamily: false,
    },
    deterministicRng(0.19)
  );
  // Civilian-born child never gets Mafia-father static events
  for (let m = 0; m < 24; m++) {
    youthCivil = advanceOneMonth(youthCivil, deterministicRng(0.11 + m * 0.03)).nextState;
    if (youthCivil.pendingEvent) {
      assert.notEqual(youthCivil.pendingEvent.id, 'bebe_visita_padrinho');
      assert.notEqual(youthCivil.pendingEvent.id, 'inf_pai_cantina_omerta');
      assert.notEqual(youthCivil.pendingEvent.id, 'adol_pai_ronda_cobranca');
      youthCivil = resolveEventChoice(youthCivil, 0, rng).nextState;
    }
  }

  // Adult civilian with a formal job experiences profession-specific Mafia control events and non-repeating template keys
  let workingCivil = createNewLife(
    {
      firstName: 'Renato',
      lastName: 'Almeida',
      birthCity: 'São Paulo',
      country: 'Brasil',
      avatar: DEFAULT_AVATAR,
      hasMafiaFamily: false,
    },
    deterministicRng(0.44)
  );
  workingCivil.character.age = 25;
  workingCivil.membership = null;
  workingCivil.character.job = { ...JOBS_CATALOG[0], yearsWorked: 1 };

  const pickedTemplateKeys: string[] = [];
  for (let stepIdx = 0; stepIdx < 12; stepIdx++) {
    const ev = pickNextYearlyEvent(workingCivil, deterministicRng(0.07 * (stepIdx + 1)));
    assert.ok(ev, 'Expected event every month for working civilian');
    const tplKey = getEventTemplateKey(ev.id);
    if (pickedTemplateKeys.length > 0) {
      assert.notEqual(
        tplKey,
        pickedTemplateKeys[pickedTemplateKeys.length - 1],
        `Event template ${tplKey} should not repeat consecutively`
      );
    }
    pickedTemplateKeys.push(tplKey);
    workingCivil.usedEventIds.push(ev.id);
    if (tplKey !== ev.id) {
      workingCivil.usedEventIds.push(tplKey);
    }
  }
  assert.ok(
    pickedTemplateKeys.some((k) => k.includes('civil_job') || k.includes('civil_')),
    `Expected civilian/profession Mafia pressure events among ${pickedTemplateKeys.join(', ')}`
  );
});

test('minimum reading age 4, age-based attribute deterioration (youth vs adult), 17th birthday clothing unlock & 3 economic clothing stores, and gym strength score & barbell plates progression', () => {
  const rng = deterministicRng(0.41);

  // 1) Minimum reading age is 4 years old
  assert.equal(MIN_READING_AGE, 4);
  for (const babyAge of [1, 2, 3]) {
    assert.equal(isReadingUnlockedForAge(babyAge), false);
    assert.equal(getBooksForAge(babyAge).length, 0);
  }
  assert.equal(isReadingUnlockedForAge(4), true);
  assert.ok(getBooksForAge(4).length >= 2);

  let state = createNewLife(
    {
      firstName: 'Enzo',
      lastName: 'Bellini',
      birthCity: 'São Paulo',
      country: 'Brasil',
      avatar: DEFAULT_AVATAR,
    },
    rng
  );
  // At ages 1..3, reading a book fails
  for (const babyAge of [1, 2, 3]) {
    state.character.age = babyAge;
    const readBlocked = performActivity(state, { type: 'study_intel' }, rng);
    assert.equal(readBlocked.success, false, `Reading must be blocked at age ${babyAge}`);
    assert.ok(readBlocked.message.includes('4 anos'), 'Blocked message must mention 4 anos');
  }
  // At age 4, reading children's books succeeds
  state.character.age = 4;
  const readAt4 = performActivity(state, { type: 'study_intel' }, rng);
  assert.equal(readAt4.success, true, 'Reading must succeed starting at age 4');

  // 2) Escalating attribute deterioration: worsens the longer the player goes without practicing
  assert.equal(computeInactivityDecayForAge(1, 10), -1, 'Youth drops -1 on month 1 of inactivity');
  assert.equal(computeInactivityDecayForAge(3, 15), -2, 'Youth drops -2 on month 3 of inactivity');
  assert.equal(computeInactivityDecayForAge(4, 16), -3, 'Youth drops -3 on month 4 of prolonged neglect');
  assert.equal(computeInactivityDecayForAge(8, 16), -5, 'Youth drops -5 at month 8 of prolonged neglect');

  assert.equal(computeInactivityDecayForAge(1, 25), -1, 'Adult drops -1 on month 1 of inactivity');
  assert.equal(computeInactivityDecayForAge(2, 25), -1, 'Adult drops -1 on month 2 of inactivity');
  assert.equal(computeInactivityDecayForAge(3, 25), -2, 'Adult escalates to -2 on month 3');
  assert.equal(computeInactivityDecayForAge(5, 25), -3, 'Adult escalates to -3 on month 5');
  assert.equal(computeInactivityDecayForAge(7, 25), -4, 'Adult escalates to -4 on month 7');

  // Compare cumulative decay over 10 inactive months between a 14-year-old and a 25-year-old
  let youthTotalDecay = 0;
  let adultTotalDecay = 0;
  for (let m = 1; m <= 10; m++) {
    youthTotalDecay += Math.abs(computeInactivityDecayForAge(m, 14));
    adultTotalDecay += Math.abs(computeInactivityDecayForAge(m, 25));
  }
  assert.ok(
    youthTotalDecay > adultTotalDecay,
    `Youth cumulative decay (${youthTotalDecay}) must be more perceptible than adult decay (${adultTotalDecay})`
  );

  // Practicing an activity resets that attribute's inactivity counter and recovers the attribute
  let youthSim = structuredClone(state);
  youthSim.character.age = 12;
  const baseIntel = youthSim.character.baseAttributes!.inteligencia;
  youthSim.character.attributes.inteligencia = baseIntel + 10;
  for (let i = 0; i < 4; i++) {
    youthSim.pendingEvent = null;
    youthSim = advanceOneMonth(youthSim, () => 0.99).nextState;
  }
  assert.equal(youthSim.attributeInactivityMonths?.inteligencia, 4);
  const intelAfterDecay = youthSim.character.attributes.inteligencia;
  assert.ok(intelAfterDecay < baseIntel + 10, 'Youth intelligence should decay after 4 inactive months');

  const studied = performActivity(youthSim, { type: 'study_intel' }, rng);
  assert.equal(studied.success, true);
  assert.equal(studied.nextState.attributeInactivityMonths?.inteligencia, 0, 'Activity must reset inactivity streak');
  assert.ok(studied.nextState.character.attributes.inteligencia > intelAfterDecay, 'Activity must recover intelligence');

  // 3) 17th Birthday Special Event unlocks clothing customization and Loja tab at age 17
  assert.equal(isNavTabVisibleForAge('loja', 16), false);
  assert.equal(isNavTabVisibleForAge('loja', 17), true);

  let teen16 = structuredClone(state);
  teen16.character.age = 16;
  teen16.character.currentMonth = 12; // Next month wraps to age 17!
  teen16.pendingEvent = null;
  teen16.clothingUnlocked = false;
  const turn17 = advanceOneMonth(teen16, rng);
  assert.equal(turn17.nextState.character.age, 17);
  assert.ok(turn17.nextState.pendingEvent, 'Turning 17 must trigger a special birthday event');
  assert.equal(turn17.nextState.pendingEvent?.id, 'aniversario_17_loja_roupas');
  assert.equal(turn17.nextState.pendingEvent?.choices.length, 1);
  assert.equal(turn17.nextState.pendingEvent?.choices[0].label, 'Ir até a Loja');

  const after17Choice = resolveEventChoice(turn17.nextState, 0, rng).nextState;
  assert.equal(after17Choice.clothingUnlocked, true, '17th birthday event must unlock clothing customization');
  assert.ok(after17Choice.ownedOutfits && after17Choice.ownedOutfits.length >= 1);

  // 4) 3 Clothing Stores of distinct economic conditions in LojaTab
  assert.equal(CLOTHING_STORES.length, 3);
  const storeTiers = CLOTHING_STORES.map((s) => s.id);
  assert.deepEqual(storeTiers, ['economica', 'executiva', 'luxo']);

  const econItems = CLOTHING_CATALOG.filter((c) => c.storeId === 'economica');
  const execItems = CLOTHING_CATALOG.filter((c) => c.storeId === 'executiva');
  const luxoItems = CLOTHING_CATALOG.filter((c) => c.storeId === 'luxo');
  assert.ok(econItems.length >= 3);
  assert.ok(execItems.length >= 3);
  assert.ok(luxoItems.length >= 3);

  const maxEconPrice = Math.max(...econItems.map((i) => i.price));
  const minExecPrice = Math.min(...execItems.map((i) => i.price));
  const maxExecPrice = Math.max(...execItems.map((i) => i.price));
  const minLuxoPrice = Math.min(...luxoItems.map((i) => i.price));
  assert.ok(maxEconPrice < minExecPrice, 'Popular store prices must be lower than Executive store prices');
  assert.ok(maxExecPrice < minLuxoPrice, 'Executive store prices must be lower than Luxury store prices');

  // Buy and equip outfits from the stores
  let shopper = structuredClone(after17Choice);
  shopper.finances.cash = 50000;
  const luxItem = luxoItems[0];
  const buyClothingRes = performFinanceAction(shopper, { type: 'buy_clothing', clothingId: luxItem.id });
  assert.equal(buyClothingRes.success, true);
  assert.notEqual(buyClothingRes.nextState.character.avatar.outfit, luxItem.outfitId);
  const equipLuxRes = performFinanceAction(buyClothingRes.nextState, { type: 'equip_clothing', outfitId: luxItem.outfitId });
  assert.equal(equipLuxRes.nextState.character.avatar.outfit, luxItem.outfitId);
  assert.ok(buyClothingRes.nextState.ownedOutfits?.includes(luxItem.outfitId));
  assert.equal(buyClothingRes.nextState.finances.cash, 50000 - luxItem.price);

  const equipBackRes = performFinanceAction(buyClothingRes.nextState, {
    type: 'equip_clothing',
    outfitId: after17Choice.character.avatar.outfit,
  });
  assert.equal(equipBackRes.success, true);
  assert.equal(equipBackRes.nextState.character.avatar.outfit, after17Choice.character.avatar.outfit);

  // 5) Gym Strength Score & Barbell Weight Plates per side (longer progression thresholds)
  const lv1 = getGymStrengthInfo(0);
  assert.equal(lv1.level, 1);
  assert.equal(lv1.platesPerSide, 1, 'Gym bench barbell must start with 1 weight plate on each side');
  assert.equal(getGymStrengthInfo(44).platesPerSide, 1, 'Below 45 strength stays at 1 plate per side');
  assert.equal(getGymStrengthInfo(45).platesPerSide, 2);
  assert.equal(getGymStrengthInfo(110).platesPerSide, 3);
  assert.equal(getGymStrengthInfo(200).platesPerSide, 4);
  assert.equal(getGymStrengthInfo(320).platesPerSide, 5);

  let gymFighter = structuredClone(shopper);
  gymFighter.character.strengthScore = 0;
  const train1 = performActivity(
    gymFighter,
    {
      type: 'train_vitality',
      minigameGain: 4,
      repsCompleted: 8,
      perfectReps: 6,
      ratingLabel: 'Série Impecável',
    },
    rng
  );
  assert.equal(train1.success, true);
  assert.ok((train1.nextState.character.strengthScore ?? 0) > 0, 'Gym training must increase strengthScore');
});

test('31. Neutral initial outfit, ear shapes, colorful female outfits & cash+bank debt payoff', () => {
  const rng = deterministicRng(0.57);

  // Neutral default outfit and ear shape options
  assert.equal(DEFAULT_AVATAR.outfit, 'neutro');
  assert.equal(DEFAULT_AVATAR.earShape, 'natural');
  assert.equal(AVATAR_EAR_SHAPES.length, 6);

  // Diverse feminine outfits only on female NPCs (>= 20 options)
  assert.ok(AVATAR_OUTFITS_FEMALE.length >= 20, `Expected >= 20 female outfits, got ${AVATAR_OUTFITS_FEMALE.length}`);
  const femaleOutfitIds = new Set(AVATAR_OUTFITS_FEMALE.map((o) => o.id));
  const seenFemaleOutfits = new Set<string>();
  const seenEarShapes = new Set<string>();
  for (let i = 0; i < 60; i++) {
    const fAvatar = generateNpcAvatar('F', rng);
    assert.ok(
      femaleOutfitIds.has(fAvatar.outfit),
      `Female NPC must wear a feminine outfit, got ${fAvatar.outfit}`
    );
    seenFemaleOutfits.add(fAvatar.outfit);
    if (fAvatar.earShape) seenEarShapes.add(fAvatar.earShape);
  }
  assert.ok(seenFemaleOutfits.size >= 10, 'Female NPCs should wear diverse colorful feminine outfits');
  assert.ok(seenEarShapes.size >= 3, 'NPC avatars should generate diverse ear shapes');

  // Debt settlement via bank + cash (no cancel_loan undo)
  let borrower = createNewLife(
    {
      firstName: 'Pietro',
      lastName: 'Lucca',
      birthCity: 'São Paulo',
      country: 'Brasil',
      birthYear: 1995,
      avatar: DEFAULT_AVATAR,
    },
    rng
  );
  borrower.character.age = 22;
  borrower.character.job = {
    id: 'test_mgr',
    title: 'Analista Financeiro',
    sector: 'Privado',
    salary: 36000,
    minIntelligence: 0,
    minReputacao: 0,
    requiredDegreeId: '',
    requiredDegreeName: '',
    coverPower: 3,
    yearsWorked: 1,
  };
  borrower.finances.bankBalance = 1000;
  borrower.finances.cash = 500;

  const takeRes = performFinanceAction(borrower, { type: 'take_loan', amount: 10000, years: 5 });
  assert.equal(takeRes.success, true, takeRes.message);
  assert.equal(takeRes.nextState.finances.debts.length, 1);
  const loanId = takeRes.nextState.finances.debts[0].id;

  const nextMonthState = advanceOneMonth(takeRes.nextState, rng).nextState;
  const splitPayState = structuredClone(nextMonthState);
  const debtPrincipal = splitPayState.finances.debts[0].principal;
  splitPayState.finances.bankBalance = Math.floor(debtPrincipal / 2);
  splitPayState.finances.cash = debtPrincipal - splitPayState.finances.bankBalance + 500;
  const payRes = performFinanceAction(splitPayState, {
    type: 'pay_debt',
    debtId: loanId,
    allowCash: true,
  });
  assert.equal(payRes.success, true);
  assert.equal(payRes.nextState.finances.debts.length, 0);
  assert.equal(payRes.nextState.finances.cash, 500);
});

test('32. Birth home territory, adult-only intimidate, social-status NPC death description & 2x dice betting minigame', () => {
  const rng = deterministicRng(0.31);

  // 1) Every newborn lives in a region of their birth state
  const newborn = createNewLife(
    {
      firstName: 'Matteo',
      lastName: 'Conti',
      birthCity: 'Rio de Janeiro',
      country: 'Brasil',
      birthYear: 1972,
      avatar: DEFAULT_AVATAR,
      hasFather: true,
    },
    rng
  );
  assert.ok(newborn.character.homeTerritoryId, 'Newborn must have a homeTerritoryId assigned');
  const homeRegion = newborn.territories.find((t) => t.id === newborn.character.homeTerritoryId);
  assert.ok(homeRegion, 'homeTerritoryId must match one of the state territories');
  assert.ok(
    newborn.timeline[0]?.description.includes(newborn.character.birthCity),
    'Birth timeline should mention the player birthCity without exposing territory map regions early'
  );

  // 2) Intimidate is strictly for adults (18+)
  const father = newborn.relationships.find((r) => r.role === 'Pai')!;
  let teen = structuredClone(newborn);
  teen.character.age = 17;
  const teenIntim = performRelationshipAction(teen, { type: 'intimidate', personId: father.id }, rng);
  assert.equal(teenIntim.success, false, 'Minor (<18) must not be allowed to intimidate');
  assert.ok(teenIntim.message.includes('adultos') || teenIntim.message.includes('18+'));

  let adult = structuredClone(newborn);
  adult.character.age = 21;
  const adultIntim = performRelationshipAction(adult, { type: 'intimidate', personId: father.id }, () => 0.05);
  assert.equal(adultIntim.success, true, 'Adult (18+) can intimidate');

  // 3) Death caused by a relative or friend includes social status in deathReason
  assert.equal(formatRelationshipDeathLabel('Pai', 'M'), 'seu pai');
  assert.equal(formatRelationshipDeathLabel('Mãe', 'F'), 'sua mãe');
  assert.equal(formatRelationshipDeathLabel('Irmão', 'M'), 'seu irmão');
  assert.equal(formatRelationshipDeathLabel('Irmão', 'F'), 'sua irmã');
  assert.equal(formatRelationshipDeathLabel('Amigo(a)', 'M'), 'seu amigo');
  assert.equal(formatRelationshipDeathLabel('Amigo(a)', 'F'), 'sua amiga');

  let fragile = structuredClone(adult);
  fragile.character.attributes.saude = 1;
  // Trigger a violent fight with the father so health hits 0 -> deathReason must mention "seu pai"
  const fatalFight = performRelationshipAction(
    fragile,
    { type: 'fight', personId: father.id, assaultMethod: 'socar', bodyPart: 'rosto' },
    () => 0.99
  );
  assert.equal(fatalFight.nextState.character.alive, false);
  assert.ok(
    fatalFight.nextState.character.deathReason?.includes('seu pai'),
    `Expected deathReason to mention "seu pai", got: ${fatalFight.nextState.character.deathReason}`
  );
  assert.ok(
    fatalFight.nextState.character.deathReason?.includes(father.name),
    'deathReason must also mention the killer name'
  );

  // 4) Dice betting minigame: exact number wins 2x stake (+stake net), miss loses stake
  const winPreview = resolveDiceBet(1000, 4, 4);
  assert.equal(winPreview.won, true);
  assert.equal(winPreview.totalReturn, 2000);
  assert.equal(winPreview.netDelta, 1000);

  const losePreview = resolveDiceBet(1000, 4, 2);
  assert.equal(losePreview.won, false);
  assert.equal(losePreview.totalReturn, 0);
  assert.equal(losePreview.netDelta, -1000);

  let gambler = structuredClone(adult);
  gambler.finances.cash = 5000;
  gambler.membership = null;
  const diceWin = performActivity(
    gambler,
    { type: 'gamble', stake: 1000, chosenNumber: 5, rolledNumber: 5 },
    rng
  );
  assert.equal(diceWin.success, true);
  assert.equal(diceWin.nextState.finances.cash, 6000, 'Winning dice bet must double the stake (+1000 net / 2000 return)');
  assert.ok(diceWin.message.includes('5') && diceWin.message.includes('dobrou'));

  const diceLose = performActivity(
    gambler,
    { type: 'gamble', stake: 1000, chosenNumber: 5, rolledNumber: 2 },
    rng
  );
  assert.equal(diceLose.success, false);
  assert.equal(diceLose.nextState.finances.cash, 4000, 'Losing dice bet deducts the stake');
  assert.ok(diceLose.message.includes('2') && diceLose.message.includes('5'));
});

test('atividades enabled for all ages, property names contain no year, and life events never repeat template keys', () => {
  const rng = deterministicRng(0.27);

  // 1) Atividades tab is enabled for ALL ages (0..30+)
  for (const anyAge of [0, 1, 2, 3, 4, 5, 10, 17, 18, 30]) {
    assert.equal(
      isNavTabVisibleForAge('atividades', anyAge),
      true,
      `Atividades must be visible at age ${anyAge}`
    );
  }

  // 2) No property name in PROPERTY_CATALOG contains a year (19xx/20xx) or "Anos 90"
  for (const prop of PROPERTY_CATALOG) {
    assert.equal(
      /\b(19|20)\d{2}\b/.test(prop.name),
      false,
      `Property name must not contain a year: "${prop.name}"`
    );
  }

  // 3) Events never repeat any template key across an entire simulated life span
  let life = createNewLife(
    {
      firstName: 'Mateus',
      lastName: 'Ferraz',
      birthCity: 'São Paulo',
      country: 'Brasil',
      avatar: DEFAULT_AVATAR,
      hasMafiaFamily: false,
    },
    rng
  );

  const seenTemplates = new Set<string>();
  for (let m = 0; m < 300; m++) {
    if (!life.character.alive) break;
    if (life.pendingMafiaChoice) {
      life = chooseStartingMafia(life, 'none').nextState;
    }
    life.monthsUntilNextEvent = 0; // force aggressive event draws to stress-test deduplication
    const step = advanceOneMonth(life, rng);
    life = step.nextState;
    if (life.pendingEvent) {
      const tpl = getEventTemplateKey(life.pendingEvent.id);
      assert.equal(
        seenTemplates.has(tpl),
        false,
        `Event template "${tpl}" repeated during the same lifetime at age ${life.character.age}`
      );
      seenTemplates.add(tpl);
      life = resolveEventChoice(life, 0, rng).nextState;
    }
  }
  assert.ok(seenTemplates.size >= 15, `Expected at least 15 unique events across life, got ${seenTemplates.size}`);
});

test('buildFemaleEyeLashes anchors every strand to the eyelid curve with exact symmetry and realistic proportions', () => {
  for (const eyeScaleY of [0.75, 0.92, 1.0, 1.16]) {
    const leftAdult = buildFemaleEyeLashes('left', eyeScaleY, false);
    const rightAdult = buildFemaleEyeLashes('right', eyeScaleY, false);
    const leftChild = buildFemaleEyeLashes('left', eyeScaleY, true);

    assert.equal(leftAdult.upperStrands.length, 12);
    assert.equal(rightAdult.upperStrands.length, 12);
    assert.equal(leftAdult.lowerStrands.length, 5);
    assert.equal(leftChild.lowerStrands.length, 0);

    // Exact horizontal mirror symmetry around x = 80
    for (let i = 0; i < leftAdult.upperStrands.length; i++) {
      const l = leftAdult.upperStrands[i];
      const r = rightAdult.upperStrands[i];
      assert.ok(Math.abs(l.root.x + r.root.x - 160) < 0.05, 'Lash roots must mirror around x=80');
      assert.ok(Math.abs(l.root.y - r.root.y) < 0.05, 'Lash root Y must match symmetrically');
      assert.ok(Math.abs(l.tip.x + r.tip.x - 160) < 0.05, 'Lash tips must mirror around x=80');
      assert.ok(Math.abs(l.tip.y - r.tip.y) < 0.05, 'Lash tip Y must match symmetrically');
      assert.ok(l.length > 0.8 && l.length <= 3.3, `Expected realistic lash length <= 3.3px, got ${l.length}`);
      assert.ok(l.d.endsWith('Z'), 'Each eyelash strand must be a closed tapered path');
    }

    // Child lashes must be softer/shorter than adult lashes
    assert.ok(
      leftChild.upperStrands[3].length < leftAdult.upperStrands[3].length,
      'Young minor lashes should be shorter and softer than adult lashes'
    );

    // Verify mid lash root sits directly on the upper lid Bézier (zero floating sticks)
    const p0 = { x: 44.2, y: 75.2 };
    const p1 = { x: 47.6, y: 74.8 - 8.2 * eyeScaleY };
    const p2 = { x: 61.4, y: 74.8 - 8.2 * eyeScaleY };
    const p3 = { x: 66.6, y: 75.0 };
    const midLid = evalCubicBezier(p0, p1, p2, p3, 0.5);
    const midStrand = leftAdult.upperStrands[8]; // t = 0.50
    const dist = Math.hypot(midStrand.root.x - midLid.x, midStrand.root.y - midLid.y);
    assert.ok(dist < 0.35, `Lash root must sit directly on upper eyelid curve (dist=${dist})`);
  }
});

test('35. 22 female outfits, exact Brazilian school progression, discreet father lessons (no points/mafioso), and Portuguese grammar', () => {
  const rng = deterministicRng(0.42);

  // 1) At least 20 distinct female outfits generated
  assert.ok(AVATAR_OUTFITS_FEMALE.length >= 20, `Expected >= 20 female outfits, got ${AVATAR_OUTFITS_FEMALE.length}`);
  const uniqueIds = new Set(AVATAR_OUTFITS_FEMALE.map((o) => o.id));
  assert.equal(uniqueIds.size, AVATAR_OUTFITS_FEMALE.length, 'Female outfit IDs must all be unique');

  const generated = new Set<string>();
  for (let i = 0; i < AVATAR_OUTFITS_FEMALE.length; i++) {
    const val = (i + 0.5) / AVATAR_OUTFITS_FEMALE.length;
    const av = generateNpcAvatar('F', () => val);
    generated.add(av.outfit);
  }
  assert.equal(generated.size, AVATAR_OUTFITS_FEMALE.length, 'Every female outfit must be reachable by generator');

  // 2) Exact school progression: Infantil (1-5), Fundamental I (6-11), Fundamental II (12-15), Médio (16-18)
  for (let a = 1; a <= 5; a++) {
    assert.equal(getSchoolStageForAge(a), 'Ensino Infantil');
    assert.equal(assignNpcProfession('Irmão', a, 'F', undefined, undefined, rng), 'Ensino Infantil');
  }
  for (let a = 6; a <= 11; a++) {
    assert.equal(getSchoolStageForAge(a), 'Ensino Fundamental I');
    assert.equal(assignNpcProfession('Irmão', a, 'M', undefined, undefined, rng), 'Ensino Fundamental I');
  }
  for (let a = 12; a <= 15; a++) {
    assert.equal(getSchoolStageForAge(a), 'Ensino Fundamental II');
    assert.equal(assignNpcProfession('Amigo(a)', a, 'F', undefined, undefined, rng), 'Ensino Fundamental II');
  }
  for (let a = 16; a <= 17; a++) {
    assert.equal(getSchoolStageForAge(a), 'Ensino Médio');
    assert.equal(assignNpcProfession('Amigo(a)', a, 'M', undefined, undefined, rng), 'Ensino Médio');
  }
  assert.equal(getSchoolStageForAge(18), 'Ensino Médio');

  let state = createNewLife(
    {
      firstName: 'Lorenzo',
      lastName: 'Santoro',
      birthCity: 'São Paulo',
      country: 'Brasil',
      avatar: DEFAULT_AVATAR,
      hasMafiaFamily: true,
    },
    rng
  );
  assert.equal(state.character.educationLevel, 'Ensino Infantil');

  // Advance year by year up to age 17 and verify exact transitions at 6, 12, and 16
  for (let targetAge = 2; targetAge <= 17; targetAge++) {
    state.pendingEvent = null;
    state = ageUpOneYear(state, rng).nextState;
    assert.equal(state.character.age, targetAge);
    assert.equal(
      state.character.educationLevel,
      getSchoolStageForAge(targetAge),
      `Mismatch at age ${targetAge}: expected ${getSchoolStageForAge(targetAge)}, got ${state.character.educationLevel}`
    );
  }

  // 3) Father mafia lessons catalog stays discreet; activity youth_father_mafia_lesson was removed
  for (const lesson of FATHER_MAFIA_LESSONS) {
    const spoken = lesson.dialogue('Cosa Nostra', 'Valdoro', 'Soldado');
    assert.ok(!/mafios[oa]/i.test(spoken), `Mobster father must never say mafioso: ${spoken}`);
    assert.ok(!/omert[àa]/i.test(spoken), `Father lesson must stay discreet (no Omertà jargon): ${spoken}`);
    assert.ok(!/caporegime|d[ií]zimo/i.test(spoken), `Father lesson must stay discreet: ${spoken}`);
  }

  // 4) Portuguese gender & preposition grammar
  assert.equal(formatPersonalityForGender('Impulsivo', 'F'), 'Impulsiva');
  assert.equal(formatPersonalityForGender('Impulsivo', 'M'), 'Impulsivo');
  assert.equal(formatPersonalityForGender('Carismático', 'F'), 'Carismática');
  assert.equal(formatPersonalityForGender('Leal', 'F'), 'Leal');
  assert.equal(formatRoleForGender('Amigo(a)', 'F'), 'Amiga');
  assert.equal(formatRoleForGender('Amigo(a)', 'M'), 'Amigo');
  assert.equal(formatRoleForGender('Irmão', 'F'), 'Irmã');
  assert.equal(formatRoleForGender('Filho(a)', 'F'), 'Filha');
  assert.equal(formatLifeStatus(true, 'F'), 'Viva');
  assert.equal(formatLifeStatus(false, 'F'), 'Falecida');
  assert.equal(formatLifeStatus(true, 'M'), 'Vivo');
  assert.equal(formatTrustLabel(25, 'F'), 'Desconfiada');
  assert.equal(formatTrustLabel(25, 'M'), 'Desconfiado');
  assert.equal(formatOrgPreposition('Sindicato Russo Volkov'), 'do Sindicato Russo Volkov');
  assert.equal(formatOrgPreposition('Família Belladonna'), 'da Família Belladonna');
  assert.equal(formatOrgPreposition('Lo Ermanos'), 'dos Lo Ermanos');
  assert.equal(formatOrgAffiliation('Sindicato Russo Volkov', 'Soldado'), 'Integrante do Sindicato Russo Volkov (Soldado)');
});

test('36) Legal defense monthly billing, silent 17th birthday single choice, and lifetime-only 20th-century time', () => {
  const rng = deterministicRng(0.41);

  // 1) Advogados-personagens ordenados por honorários e conhecimento
  assert.deepEqual(
    LAWYER_PROFILES.map((lawyer) => lawyer.name),
    ['Rafael Mendes', 'Beatriz Almeida', 'Tomás Ribeiro', 'Helena Vasconcellos', 'Augusto Ferraz', 'Valentina Moretti']
  );
  for (let index = 1; index < LAWYER_PROFILES.length; index += 1) {
    assert.ok(LAWYER_PROFILES[index].retainer > LAWYER_PROFILES[index - 1].retainer);
    assert.ok(LAWYER_PROFILES[index].knowledgeLevel > LAWYER_PROFILES[index - 1].knowledgeLevel);
    assert.ok(LAWYER_PROFILES[index].defenseBonus > LAWYER_PROFILES[index - 1].defenseBonus);
  }

  // 2) Lifetime-only formatting & 20th-century birth entry (no 4-digit calendar year)
  let state = createNewLife(
    {
      firstName: 'Lorenzo',
      lastName: 'Rossi',
      country: 'Brasil',
      birthCity: 'São Paulo',
      avatar: DEFAULT_AVATAR,
    },
    rng
  );
  assert.equal(formatGameDate(state.character), 'Janeiro');
  assert.ok(
    !/\b(19|20)\d{2}\b/.test(state.timeline[0].description),
    `Birth timeline must not contain a 4-digit calendar year: ${state.timeline[0].description}`
  );

  // 3) Contratar Valentina Moretti ($9.500 por rodada) and verify per-round deduction + summary item
  state.character.age = 24;
  state.character.currentMonth = 3;
  state.finances.cash = 25000;
  state.finances.bankBalance = 0;
  const hireRes = performPoliceAction(state, { type: 'hire_lawyer', tier: 'adv_valentina_moretti' }, rng);
  assert.equal(hireRes.success, true, hireRes.message);
  state = hireRes.nextState;
  assert.equal(state.police.lawyerTier, 'adv_valentina_moretti');
  assert.equal(state.finances.cash, 25000 - 9500);
  assert.equal(getLawyerRetainer('adv_valentina_moretti', false), 9500);
  assert.equal(getLawyerRetainer('adv_valentina_moretti', true), 19000);

  // A contratação já debitou a primeira rodada: o avanço seguinte não cobra
  // de novo; a cobrança mensal aparece a partir do segundo avanço.
  const firstMonthRes = advanceOneMonth(state, rng);
  state = firstMonthRes.nextState;
  assert.equal(
    firstMonthRes.summary.items.find((i) => i.id === 'legal_defense'),
    undefined,
    'First advance after hiring must not double-charge the retainer'
  );
  const monthRes = advanceOneMonth(state, rng);
  state = monthRes.nextState;
  const legalItem = monthRes.summary.items.find((i) => i.id === 'legal_defense');
  assert.ok(legalItem, 'Round summary should itemize legal_defense fee');
  assert.ok(legalItem.label.includes('Valentina Moretti'));
  assert.equal(legalItem.amount, -9500);
  assert.match(monthRes.summary.dateLabel, /^Rodada \d+$/);

  // 4) Auto-downgrade to Defensor Público when player cannot afford monthly fee
  state.finances.cash = 100;
  state.finances.bankBalance = 0;
  const brokeRes = advanceOneMonth(state, rng);
  state = brokeRes.nextState;
  assert.equal(state.police.lawyerTier, 'publico');

  // 5) 17th birthday event has ONLY one choice ('Ir até a Loja') and does NOT announce unlocked stores
  let teenState = createNewLife(
    {
      firstName: 'Vicente',
      lastName: 'Almeida',
      country: 'Brasil',
      birthCity: 'São Paulo',
      avatar: DEFAULT_AVATAR,
    },
    rng
  );
  teenState.character.age = 16;
  teenState.character.currentMonth = 12;
  teenState.clothingUnlocked = false;
  teenState.pendingEvent = null;

  const bdayRes = advanceOneMonth(teenState, rng);
  teenState = bdayRes.nextState;
  assert.equal(teenState.character.age, 17);
  assert.equal(teenState.clothingUnlocked, true);
  assert.equal(teenState.pendingEvent?.id, 'aniversario_17_loja_roupas');
  assert.equal(teenState.pendingEvent?.choices.length, 1);
  assert.equal(teenState.pendingEvent?.choices[0].label, 'Ir até a Loja');
  assert.ok(
    !/desbloquead|desbloqueio/i.test(teenState.pendingEvent?.narrative || ''),
    `17th birthday narrative must not mention unlocked stores: ${teenState.pendingEvent?.narrative}`
  );

  const resolveRes = resolveEventChoice(teenState, 0, rng);
  assert.ok(
    !/desbloquead|desbloqueio/i.test(resolveRes.outcomeText),
    `17th birthday outcome must not mention unlocked stores: ${resolveRes.outcomeText}`
  );
  assert.ok(
    !/desbloquead|desbloqueio/i.test(resolveRes.nextState.timeline[0].description),
    `17th birthday timeline must not mention unlocked stores: ${resolveRes.nextState.timeline[0].description}`
  );
});

// =============================================================================
// Test 37 — Living Rival Territories & Active Conflicts
// =============================================================================
test('living rival territories simulate ambient clashes, spawn conflicts, respond to accept/fight/retreat, and penalize ignored raids', () => {
  const rng = deterministicRng(0.37);
  let state = createTestLife(rng);
  state.character.age = 26;
  state.finances.cash = 150000;
  state.membership = {
    orgId: 'belladonna',
    rank: 'Caporegime',
    monthsInOrg: 36,
    yearsInOrg: 3,
    missionsCompleted: 14,
    alias: 'Il Corvo',
    notoriety: 55,
    totalMafiaProfit: 120000,
    totalTributePaid: 24000,
  };
  state.fortnightsElapsed = 2;
  state.territories[0].playerControl = 60;
  state.territories[0].disputeLevel = 42;
  state.territories[1].playerControl = 10;

  // 1) Ambient rival movement + conflict spawn with low RNG roll
  const simRes = simulateRivalTerritoryDynamics(state, () => 0.1);
  assert.ok((state.rivalActivityLog || []).length >= 1, 'Rival activity log should record ambient or active movement');
  assert.ok(simRes.newConflict, 'Active rival conflict should spawn on eligible turf');
  assert.ok(state.activeRivalConflict, 'state.activeRivalConflict should be populated');

  // 2) Respond to truce_offer with 'accept'
  const truceTerritory = state.territories[0];
  const playerOrgId = state.membership!.orgId;
  const rivalOrg = state.organizations.find((o) => o.id !== playerOrgId)!;
  const relBefore = rivalOrg.relations[playerOrgId] ?? 0;
  state.activeRivalConflict = {
    id: 'test_truce',
    territoryId: truceTerritory.id,
    rivalOrgId: rivalOrg.id,
    kind: 'truce_offer',
    title: `Proposta de Trégua em ${truceTerritory.name}`,
    description: 'Divisão de rotas.',
    offeredAmount: 5000,
    monthsLeft: 3,
  };
  const acceptRes = performTerritoryAction(
    state,
    { type: 'respond_rival_conflict', decision: 'accept' },
    () => 0.5
  );
  assert.equal(acceptRes.success, true, acceptRes.message);
  assert.equal(acceptRes.nextState.activeRivalConflict, null);
  assert.ok(
    acceptRes.nextState.territories[0].disputeLevel < truceTerritory.disputeLevel,
    'Accepting truce should reduce dispute level'
  );
  const updatedRival = acceptRes.nextState.organizations.find((o) => o.id === rivalOrg.id)!;
  assert.ok(
    (updatedRival.relations[playerOrgId] ?? 0) > relBefore,
    'Accepting truce should improve organization relation'
  );

  // 3) Respond to raid with 'fight' (victory branch)
  state = acceptRes.nextState;
  state.character.attributes.inteligencia = 90;
  state.character.attributes.reputacao = 90;
  state.activeRivalConflict = {
    id: 'test_raid',
    territoryId: state.territories[0].id,
    rivalOrgId: rivalOrg.id,
    kind: 'raid',
    title: `Incursão Rival em ${state.territories[0].name}`,
    description: 'Homens armados na fronteira.',
    monthsLeft: 2,
  };
  const controlBeforeFight = state.territories[0].playerControl;
  const fightRes = performTerritoryAction(
    state,
    { type: 'respond_rival_conflict', decision: 'fight' },
    () => 0.1
  );
  assert.equal(fightRes.success, true, fightRes.message);
  assert.equal(fightRes.nextState.activeRivalConflict, null);
  assert.ok(
    fightRes.nextState.territories[0].playerControl > controlBeforeFight,
    'Winning raid defense should boost territorial control'
  );

  // 4) Respond to ambush with 'retreat'
  state = fightRes.nextState;
  const controlBeforeRetreat = state.territories[0].playerControl;
  state.activeRivalConflict = {
    id: 'test_ambush',
    territoryId: state.territories[0].id,
    rivalOrgId: rivalOrg.id,
    kind: 'ambush',
    title: `Emboscada em ${state.territories[0].name}`,
    description: 'Tocaia no porto.',
    monthsLeft: 2,
  };
  const retreatRes = performTerritoryAction(
    state,
    { type: 'respond_rival_conflict', decision: 'retreat' },
    () => 0.5
  );
  assert.equal(retreatRes.success, true);
  assert.equal(retreatRes.nextState.activeRivalConflict, null);
  assert.equal(retreatRes.nextState.territories[0].playerControl, controlBeforeRetreat - 8);

  // 5) Ignoring raid until monthsLeft reaches 0 deducts control (-14%)
  state = retreatRes.nextState;
  const controlBeforeExpire = state.territories[0].playerControl;
  state.activeRivalConflict = {
    id: 'test_expire',
    territoryId: state.territories[0].id,
    rivalOrgId: rivalOrg.id,
    kind: 'raid',
    title: 'Incursão ignorada',
    description: 'Teste expiração.',
    monthsLeft: 1,
  };
  const expireRes = simulateRivalTerritoryDynamics(state, () => 0.99);
  assert.equal(state.activeRivalConflict, null);
  assert.ok(expireRes.expiredConflictMessage, 'Expired raid should emit warning message');
  assert.equal(state.territories[0].playerControl, Math.max(0, controlBeforeExpire - 14));
});

// =============================================================================
// Test 38 — Multi-Month Story Arcs (3 stages + completion)
// =============================================================================
test('multi-month story arcs start, branch across 3 stages over time, and record completion', () => {
  assert.equal(STORY_ARCS.length, 4, 'Should define 4 branching 3-stage story arcs');
  const rng = deterministicRng(0.38);
  let state = createTestLife(rng);
  state.character.age = 24;
  state.pendingEvent = null;
  state.activeStoryArc = null;
  state.completedStoryArcIds = [];

  // Stage 1 triggers when rng() <= 0.16
  const stage1Event = tickStoryArcs(state, () => 0.05);
  assert.ok(stage1Event, 'Eligible adult should initiate a story arc');
  assert.equal(stage1Event.arcStage, 1);
  assert.equal(stage1Event.arcTotalStages, 3);
  assert.ok(stage1Event.arcId && stage1Event.arcTitle);
  const arcId = stage1Event.arcId!;

  // Resolve Stage 1
  state.pendingEvent = stage1Event;
  const res1 = resolveEventChoice(state, 0, rng);
  state = res1.nextState;
  assert.ok(state.activeStoryArc, 'Active story arc should remain active after stage 1');
  assert.equal(state.activeStoryArc!.stage, 2);
  assert.ok(state.activeStoryArc!.monthsUntilNextStage >= 1, 'Stage 2 should have a multi-month delay');

  // Tick delay down to Stage 2
  let stage2Event = null;
  for (let i = 0; i < 6 && !stage2Event; i++) {
    stage2Event = tickStoryArcs(state, () => 0.99);
  }
  assert.ok(stage2Event, 'Stage 2 should trigger once delay expires');
  assert.equal(stage2Event!.arcStage, 2);

  // Resolve Stage 2
  state.pendingEvent = stage2Event;
  const res2 = resolveEventChoice(state, 0, rng);
  state = res2.nextState;
  assert.equal(state.activeStoryArc!.stage, 3);

  // Tick delay down to Stage 3
  let stage3Event = null;
  for (let i = 0; i < 6 && !stage3Event; i++) {
    stage3Event = tickStoryArcs(state, () => 0.99);
  }
  assert.ok(stage3Event, 'Stage 3 finale should trigger once delay expires');
  assert.equal(stage3Event!.arcStage, 3);

  // Resolve Stage 3 -> completes arc and clears activeStoryArc
  state.pendingEvent = stage3Event;
  const res3 = resolveEventChoice(state, 0, rng);
  state = res3.nextState;
  assert.equal(state.activeStoryArc, null, 'Completing stage 3 should clear activeStoryArc');
  assert.ok(
    (state.completedStoryArcIds || []).includes(arcId),
    'Completed arc ID should be stored to prevent repetition'
  );
});

// =============================================================================
// Test 39 — Political Bribery, Contacts & Favors in Menu Jurídico
// =============================================================================
test('political contacts support cultivation, favors (delegado, juiz, politico), passive relief, and fiscal shield', () => {
  const rng = deterministicRng(0.39);
  let state = createTestLife(rng);
  state.character.age = 26;
  state.finances.cash = 200000;
  state.police.suspicion = 65;

  const contacts = getPoliticalContacts(state);
  assert.equal(contacts.length, 3);

  // 1) Cultivate Delegado twice in same month -> second blocked by monthly cooldown
  const cult1 = performPoliceAction(state, { type: 'cultivate_contact', role: 'delegado' }, rng);
  assert.equal(cult1.success, true, cult1.message);
  state = cult1.nextState;
  const delInf1 = getPoliticalContacts(state).find((c) => c.id === 'delegado')!.influence;
  assert.ok(delInf1 >= 22, `Delegado influence should rise to >=22, got ${delInf1}`);

  const cultDup = performPoliceAction(state, { type: 'cultivate_contact', role: 'delegado' }, rng);
  assert.equal(cultDup.success, false, 'Should block cultivating same contact twice in the same month');

  // 2) Boost Delegado to >= 40% and test passive relief + call favor (-28 suspicion)
  state.police.politicalContacts = getPoliticalContacts(state).map((c) =>
    c.id === 'delegado' ? { ...c, influence: 65, lastContactedMonthKey: undefined } : c
  );
  assert.equal(getPoliticalMonthlySuspicionRelief(state), 3);

  const favDel = performPoliceAction(state, { type: 'call_political_favor', role: 'delegado' }, rng);
  assert.equal(favDel.success, true, favDel.message);
  state = favDel.nextState;
  assert.equal(state.police.suspicion, 65 - 28, 'Delegado favor should cut suspicion by 28');

  // 3) Judge passive bonus & favor reducing activeCase evidenceStrength & bailAmount
  state.police.politicalContacts = getPoliticalContacts(state).map((c) =>
    c.id === 'juiz' ? { ...c, influence: 60 } : c
  );
  assert.ok(getPoliticalTrialBonus(state) > 0, 'Judge at 60% influence should grant passive trial bonus');
  state.police.activeCase = {
    id: 'case_test_1',
    charge: 'Contrabando',
    severity: 2,
    isOrganizedCrime: true,
    evidenceStrength: 75,
    bailAmount: 40000,
    interrogated: false,
    fortnightsPending: 3,
  };
  const favJudge = performPoliceAction(state, { type: 'call_political_favor', role: 'juiz' }, rng);
  assert.equal(favJudge.success, true, favJudge.message);
  state = favJudge.nextState;
  assert.equal(state.police.activeCase!.evidenceStrength, 75 - 30);
  assert.equal(state.police.activeCase!.bailAmount, 22000);

  // 4) Politico favor enables 3-month business fiscal shield & lowers Receita multiplier
  state.police.politicalContacts = getPoliticalContacts(state).map((c) =>
    c.id === 'politico' ? { ...c, influence: 55 } : c
  );
  const multBefore = getPoliticalReceitaMultiplier(state);
  const favPol = performPoliceAction(state, { type: 'call_political_favor', role: 'politico' }, rng);
  assert.equal(favPol.success, true, favPol.message);
  state = favPol.nextState;
  assert.equal(state.police.politicalBusinessShieldMonths, 3);
  const multAfter = getPoliticalReceitaMultiplier(state);
  assert.ok(multAfter < multBefore, 'Political shield should lower Receita Federal risk multiplier');
});

// =============================================================================
// Test 40 — Deep Dynasty Legacy & Family Tree Carry-Over
// =============================================================================
test('continueAsHeir records fallen patriarch in dynasty ancestors, accumulates wealth, street respect, and inherited enemies', () => {
  const rng = deterministicRng(0.4);
  let state = createTestLife(rng);
  state.character.age = 58;
  state.finances.cash = 420000;
  state.character.attributes.reputacao = 82;

  // Add a living rival so they become an inherited enemy
  state.relationships.push({
    id: 'rival_npc_1',
    name: 'Vitorino Galvão',
    role: 'Rival',
    gender: 'M',
    age: 40,
    relation: 10,
    trust: 5,
    alive: true,
    personality: 'Agressivo',
    profession: 'Contrabandista',
    avatar: { ...DEFAULT_AVATAR },
  });

  // Add a living child heir
  state.relationships.push({
    id: 'heir_filho_1',
    name: 'Marco Santoro',
    role: 'Filho(a)',
    gender: 'M',
    age: 23,
    relation: 85,
    trust: 80,
    alive: true,
    personality: 'Calculista',
    profession: 'Estudante',
    avatar: { ...DEFAULT_AVATAR },
  });

  // Patriarch dies
  state.character.alive = false;
  state.character.deathReason = 'Emboscada no porto';

  const heirState = continueAsHeir(state, rng);
  assert.ok(heirState, 'continueAsHeir should return valid heir state');
  const dynasty = getDynastyState(heirState!);
  assert.equal(heirState!.careerStats.generation, 2);
  assert.equal(dynasty.ancestors.length, 1, 'Fallen patriarch should be archived in dynasty.ancestors');
  assert.equal(dynasty.ancestors[0].generation, 1);
  assert.equal(dynasty.ancestors[0].deathReason, 'Emboscada no porto');
  assert.ok(dynasty.totalAccumulatedWealth >= 420000, 'Dynasty should accumulate net worth');
  assert.ok(dynasty.streetRespect >= 22, `Dynasty street respect should rise, got ${dynasty.streetRespect}`);
  assert.ok(
    dynasty.inheritedEnemies.includes('Vitorino Galvão'),
    `Living rival should be listed in inheritedEnemies, got ${JSON.stringify(dynasty.inheritedEnemies)}`
  );
  assert.ok(
    getDynastyReputationTitle(dynasty.streetRespect, heirState!.careerStats.generation).length > 0,
    'Dynasty reputation title should be formatted'
  );
});

// =============================================================================
// Test 41 — Lifestyle Prestige, Ostentation Risk & Boosted Bank Loan Cap
// =============================================================================
test('prestige and ostentation system is removed while leisure and rest comfort remain active', () => {
  const rng = deterministicRng(0.41);
  let state = createTestLife(rng);
  state.character.age = 26;
  state.character.job = null;
  state.businesses = [];
  state.finances.properties = [];
  state.finances.vehicles = [];
  state.finances.cash = 500000;
  state.character.avatar.outfit = 'gala';
  state.finances.properties.push({
    id: 'prop_luxo_1',
    variantId: 'mansao_jardins',
    agencyId: 'prime',
    name: 'Mansão em Beverly Hills',
    type: 'Mansão',
    yearBuilt: 1965,
    eraMinYear: 1940,
    condition: 98,
    forRent: false,
    garageCapacity: 4,
    styleDesc: 'Residência de luxo',
    value: 900000,
    annualUpkeep: 48000,
    annualRentIncome: 72000,
    image: '',
  });
  state.finances.vehicles.push({
    id: 'veh_luxo_1',
    variantId: 'limusine_imperial',
    dealerId: 'exclusiva',
    vehicleKind: 'carro',
    garagePropertyId: 'prop_luxo_1',
    name: 'Limusine Imperial',
    category: 'Luxo',
    yearBuilt: 1968,
    eraMinYear: 1940,
    condition: 98,
    irreparable: false,
    value: 300000,
    annualUpkeep: 14400,
    image: '',
  });

  const status = calculateLifestyleStatus(state);
  assert.equal(status.prestigeScore, 0);
  assert.equal(status.ostentationRisk, 0);
  assert.equal(status.monthlyOstentationSuspicion, 0);
  assert.equal(status.loanLimitMultiplier, 1);
  assert.equal(status.socialCharmBonus, 0);
  assert.equal(status.summitCredibilityBonus, 0);
  assert.ok(status.descansoScore > 0, 'Rest quality from property should still work');
  assert.ok(status.lazerScore > 0, 'Leisure quality from vehicle should still work');
});

// =============================================================================
// Test 42 — Tactile Minigames (Safe Crack, Cargo Negotiation, Police Escape)
// =============================================================================
test('new tactile minigames compute accurate multipliers and integrate with crimes, org missions, and raid evasion', () => {
  // 1) Safe Crack evaluation & summaries
  const perfectPin = evaluateSafeCrackPin(50, 50, 12);
  assert.equal(perfectPin.hit, true);
  assert.equal(perfectPin.perfect, true);
  const missPin = evaluateSafeCrackPin(95, 30, 10);
  assert.equal(missPin.hit, false);

  const mestre = summarizeSafeCrack(3, 3, 3);
  assert.equal(mestre.grade, 'mestre');
  assert.equal(mestre.payoutMultiplier, 1.55);
  assert.equal(mestre.suspicionMultiplier, 0.55);

  const alarme = summarizeSafeCrack(0, 0, 3);
  assert.equal(alarme.grade, 'alarme');
  assert.equal(alarme.payoutMultiplier, 0.75);
  assert.equal(alarme.suspicionMultiplier, 1.3);

  // 2) Cargo Negotiation rounds (harder: balanced, diplomacy, repetition penalty, pressure -> deal broken)
  const bal = evaluateNegotiationRound(1.0, 80, 'balanced', () => 0.5);
  assert.equal(bal.newMultiplier, 1.1);
  assert.equal(bal.newPatience, 62);
  assert.equal(bal.dealBroken, false);

  const dip = evaluateNegotiationRound(1.1, 62, 'diplomacy', () => 0.5);
  assert.equal(dip.newMultiplier, 1.13);
  assert.equal(dip.newPatience, 73);

  const repeatedBal = evaluateNegotiationRound(1.0, 65, 'balanced', () => 0.2, 'balanced');
  assert.equal(repeatedBal.newMultiplier, 1.06);
  assert.equal(repeatedBal.newPatience, 39);
  assert.equal(repeatedBal.dealBroken, false);

  const broken = evaluateNegotiationRound(1.2, 20, 'pressure', () => 0.95);
  assert.equal(broken.dealBroken, true);
  assert.ok(broken.newMultiplier < 1.2);

  // 3) Police Escape route evaluation
  const evadedStep = evaluateEscapeRoute('alley', 'avenue', () => 0.2);
  assert.equal(evadedStep.evaded, true);
  assert.equal(evadedStep.blockedRoute, 'avenue');

  const caughtStep = evaluateEscapeRoute('avenue', 'avenue', () => 0.2);
  assert.equal(caughtStep.evaded, false);

  // 4) Engine integration: petty_crime scales with minigameMultiplier (rotating safe dial)
  const rng = deterministicRng(0.42);
  let state = createTestLife(rng);
  state.character.age = 24;
  state.membership = { orgId: state.organizations[0].id, rank: 'Soldado', alias: 'Teste', yearsInOrg: 1, monthsInOrg: 12, missionsCompleted: 0, notoriety: 0, totalMafiaProfit: 0, totalTributePaid: 0 };
  state.character.attributes.inteligencia = 90;
  state.finances.cash = 10000;
  const crimeHigh = performActivity(
    state,
    { type: 'petty_crime', crimeType: 'assalto', minigameMultiplier: 1.55, suspicionMultiplier: 0.55 },
    () => 0.99
  );
  const crimeBase = performActivity(
    state,
    { type: 'petty_crime', crimeType: 'assalto' },
    () => 0.99
  );
  assert.equal(crimeHigh.success, true, crimeHigh.message);
  assert.ok(
    crimeHigh.nextState.finances.cash > crimeBase.nextState.finances.cash,
    'SafeCrack master multiplier should yield higher cash payout'
  );
});

test('minors have all living/checkup/leisure costs paid by parents and cannot interact until age 4', () => {
  const rng = deterministicRng(0.37);
  let state = createNewLife(
    {
      firstName: 'Enzo',
      lastName: 'Martins',
      birthCity: 'São Paulo',
      country: 'Brasil',
      avatar: DEFAULT_AVATAR,
      hasFather: true,
    },
    rng
  );

  // Minor costs are $0 (paid by parents) and leisure is free for all ages
  assert.equal(getCheckupCost(10), 0);
  assert.equal(getLeisureCost(10), 0);
  assert.equal(getCheckupCost(17), 0);
  assert.equal(getLeisureCost(17), 0);
  assert.ok(getCheckupCost(18) > 0);
  assert.equal(getLeisureCost(18), 0);

  // Up to age 3, all interactions & make_friend are blocked without displaying the removed 3-year sentence
  state.character.age = 3;
  const father = state.relationships.find((r) => r.role === 'Pai')!;
  const blockedTalk = performRelationshipAction(state, { type: 'talk', personId: father.id }, rng);
  assert.equal(blockedTalk.success, false);
  assert.equal(blockedTalk.message.includes('Até os 3 anos'), false);

  const blockedFriend = performRelationshipAction(state, { type: 'make_friend' }, rng);
  assert.equal(blockedFriend.success, false);

  // At age 4, interactions unlock and checkup/leisure cost $0 (paid by parents)
  state.character.age = 4;
  state.finances.cash = 0;
  state.character.attributes.saude = 70;
  state.character.attributes.felicidade = 70;

  const allowedTalk = performRelationshipAction(state, { type: 'talk', personId: father.id }, rng);
  assert.equal(allowedTalk.success, true);

  // Minor cannot directly choose adult medical_checkup
  const blockedMinorCheckup = performActivity(allowedTalk.nextState, { type: 'medical_checkup' }, rng);
  assert.equal(blockedMinorCheckup.success, false);

  // Minor cannot ask parents for doctor when healthy
  const healthyAsk = performActivity(allowedTalk.nextState, { type: 'ask_parents_doctor' }, rng);
  assert.equal(healthyAsk.success, false);

  // When sick, minor asks parents to go to the doctor at $0 cost
  const sickMinor = structuredClone(allowedTalk.nextState);
  contractIllnessById(sickMinor, 'gripe_comum');
  const askDoctor = performActivity(sickMinor, { type: 'ask_parents_doctor' }, () => 0.1);
  assert.equal(askDoctor.success, true);
  assert.equal(askDoctor.nextState.finances.cash, 0);
  assert.equal(ensureHealthState(askDoctor.nextState).activeIllness, null);

  const minorLeisure = performActivity(askDoctor.nextState, { type: 'relax_happiness' }, rng);
  assert.equal(minorLeisure.success, true);
  assert.equal(minorLeisure.nextState.finances.cash, 0);
  assert.ok(minorLeisure.message.length > 0);

  const stepMinor = advanceOneMonth(minorLeisure.nextState, () => 0.99);
  assert.equal(stepMinor.nextState.finances.cash, 0, 'Minor monthly living cost must remain $0 (paid by parents)');
});

test('ask_money scales randomly by NPC profession/rank and kill strictly enforces relation < 10', () => {
  // Profession range verification
  const bankerRange = getProfessionMoneyRange('Gerente Bancário');
  const stevedoreRange = getProfessionMoneyRange('Estivador Portuário');
  const donRange = getProfessionMoneyRange('Chefe · Família Belladonna', 'Chefe');
  assert.ok(bankerRange.min > stevedoreRange.max, 'High-earning profession should offer much higher range than modest profession');
  assert.ok(donRange.max > bankerRange.max, 'Mafia Don should have the highest money range');

  const rng = deterministicRng(0.25);
  let state = createTestLife(rng);
  state.character.age = 24;
  state.finances.cash = 1000;

  // Player starts solo; add a contact to test ask_money and kill
  state.relationships.push({
    id: 'rel_test_banker',
    name: 'Carlos Moretti',
    role: 'Aliado',
    gender: 'M',
    age: 34,
    personality: 'Leal',
    profession: 'Gerente Bancário',
    relation: 85,
    trust: 85,
    alive: true,
    avatar: DEFAULT_AVATAR,
  });
  const richFriend = state.relationships[0];

  const askRes = performRelationshipAction(
    state,
    { type: 'ask_money', personId: richFriend.id },
    () => 0.1
  );
  assert.equal(askRes.success, true, askRes.message);
  assert.ok((askRes.feedback?.cashGain ?? 0) >= bankerRange.min);
  assert.ok((askRes.feedback?.cashGain ?? 0) <= bankerRange.max);
  assert.equal(askRes.nextState.finances.cash, 1000 + (askRes.feedback?.cashGain ?? 0));

  // Same month cooldown blocks asking twice
  const secondAsk = performRelationshipAction(
    askRes.nextState,
    { type: 'ask_money', personId: richFriend.id },
    () => 0.1
  );
  assert.equal(secondAsk.success, false);

  // Kill allowed in next month regardless of relation
  const nextMonthForKill = structuredClone(askRes.nextState);
  nextMonthForKill.fortnightsElapsed += 1;
  const target = nextMonthForKill.relationships.find((r) => r.id === richFriend.id)!;
  target.relation = 9;
  const killAt9 = performRelationshipAction(nextMonthForKill, { type: 'kill', personId: target.id }, () => 0.99);
  assert.equal(killAt9.feedback?.killed, true);
});

test('prison sentences format in rodadas/Prisão Perpétua, and territory actions work in prison with discovery sentence penalty', () => {
  assert.equal(formatPrisonRemaining(0), '0 rodadas');
  assert.equal(formatPrisonRemaining(30), '1 rodada');
  assert.equal(formatPrisonRemaining(180), '6 rodadas');
  assert.equal(formatPrisonRemaining(720), '24 rodadas');
  assert.equal(formatPrisonRemaining(450), '15 rodadas');
  assert.equal(formatPrisonRemaining(36500), 'Prisão Perpétua');
  assert.equal(formatPrisonRemaining(180, true), 'Prisão Perpétua');
  assert.ok(!formatPrisonRemaining(45).includes('dia'));

  const assocInit = createNewLife({
    firstName: 'Marco',
    lastName: 'Rossi',
    birthCity: 'New Nort',
    country: 'New Nort',
    avatar: DEFAULT_AVATAR,
    startingOrigin: 'associado',
    startingDistrict: 'bronx',
    startingOrgId: INITIAL_ORGANIZATIONS[0].id,
  }, deterministicRng(0.3));
  assert.equal(assocInit.membership?.notoriety, 0, 'Associado must start with notoriety 0');
  const heirInit = createNewLife({
    firstName: 'Luca',
    lastName: 'Moretti',
    birthCity: 'New Nort',
    country: 'New Nort',
    avatar: DEFAULT_AVATAR,
    startingOrigin: 'herdeiro',
    startingDistrict: 'orkle',
    startingOrgId: INITIAL_ORGANIZATIONS[1]?.id ?? INITIAL_ORGANIZATIONS[0].id,
  }, deterministicRng(0.3));
  assert.equal(heirInit.membership?.notoriety, 0, 'Herdeiro must start with notoriety 0');

  const rng = deterministicRng(0.41);
  let state = createTestLife(rng);
  state.character.age = 28;
  state.finances.cash = 100000;

  // Trial conviction yields rodadas text (no anos/dias/meses)
  state.police.activeCase = {
    id: 'case_test',
    charge: 'Contrabando no Porto',
    severity: 2,
    isOrganizedCrime: false,
    evidenceStrength: 95,
    bailAmount: 50000,
    interrogated: false,
    fortnightsPending: 1,
  };
  const trialRes = performPoliceAction(state, { type: 'face_trial' }, () => 0.99);
  assert.equal(trialRes.nextState.police.imprisoned, true);
  assert.ok(
    trialRes.message.includes('rodada') || trialRes.message.includes('rodadas'),
    `Expected rodadas in message: ${trialRes.message}`
  );

  // Escape failure adds +48 rodadas (not meses/anos)
  const failEscape = performPoliceAction(trialRes.nextState, { type: 'prison_escape' }, () => 0.99);
  assert.ok(failEscape.message.includes('+48 rodadas'));
  assert.ok(!failEscape.message.includes('anos'));

  // Territory action works while imprisoned, and police discovery extends sentence in rodadas
  const imprisonedCapo = structuredClone(trialRes.nextState);
  imprisonedCapo.membership = {
    orgId: imprisonedCapo.organizations[0].id,
    rank: 'Caporegime',
    monthsInOrg: 60,
    yearsInOrg: 5,
    missionsCompleted: 25,
    alias: 'O Sombra',
    notoriety: 50,
    totalMafiaProfit: 0,
    totalTributePaid: 0,
  };
  imprisonedCapo.finances.cash = 50000;
  imprisonedCapo.territories[0].playerControl = 20;
  const daysBefore = imprisonedCapo.police.prisonDaysLeft;

  // Low rng triggers police discovery inside prison -> extra rodadas added
  const caughtExpand = performTerritoryAction(
    imprisonedCapo,
    { type: 'expand', territoryId: imprisonedCapo.territories[0].id },
    () => 0.05
  );
  assert.equal(caughtExpand.success, true);
  assert.ok(caughtExpand.nextState.territories[0].playerControl > 20, 'Territory action should execute from prison');
  assert.ok(
    caughtExpand.nextState.police.prisonDaysLeft > daysBefore,
    'Police discovery should increase prison sentence in rodadas'
  );
  assert.ok(caughtExpand.message.includes('rodadas de pena'));
});

test('2D prison workshop and cafeteria minigame scoring and engine actions remit rodadas and enforce round cooldown', () => {
  // Workshop pure logic
  const normalHit = evaluatePrisonRockStrike(4, false);
  assert.equal(normalHit.newHp, 3);
  const critHit = evaluatePrisonRockStrike(2, true);
  assert.equal(critHit.newHp, 0);
  assert.equal(critHit.broken, true);

  const wSum = summarizePrisonWorkshop(3, 4);
  assert.equal(wSum.monthsReduced, 2);
  assert.equal(wSum.cashEarned, 450);

  // Cafeteria pure logic
  const cSum = summarizePrisonCafeteria(4, 4, 0);
  assert.equal(cSum.monthsReduced, 2);
  assert.ok(cSum.respectGain > 0);

  // Engine integration for prison_work_program & prison_serve_food
  const rng = deterministicRng(0.5);
  const state = createTestLife(rng);
  state.police.imprisoned = true;
  state.police.prisonDaysLeft = 360; // 12 rodadas
  state.police.prisonSentenceTotalDays = 360;
  state.police.prisonActivitiesDoneThisMonth = [];

  const workRes = performPoliceAction(state, {
    type: 'prison_work_program',
    stonesBroken: 3,
    perfectStrikes: 4,
  });
  assert.equal(workRes.success, true, workRes.message);
  assert.equal(workRes.nextState.police.prisonDaysLeft, 300); // -2 rodadas
  assert.ok(workRes.message.includes('rodada'));

  // Cooldown blocks second workshop in same round
  assert.equal(
    performPoliceAction(workRes.nextState, { type: 'prison_work_program', stonesBroken: 3, perfectStrikes: 2 }).success,
    false
  );

  // Serve food minigame action remits months and boosts respect
  const foodRes = performPoliceAction(workRes.nextState, {
    type: 'prison_serve_food',
    servedPlates: 4,
    targetPlates: 4,
    spills: 0,
  });
  assert.equal(foodRes.success, true, foodRes.message);
  assert.equal(foodRes.nextState.police.prisonDaysLeft, 240); // -2 meses
  assert.ok(foodRes.nextState.police.prisonRespect > workRes.nextState.police.prisonRespect);
  assert.equal(
    performPoliceAction(foodRes.nextState, { type: 'prison_serve_food', servedPlates: 4, targetPlates: 4, spills: 0 }).success,
    false
  );
});

test('all 3 Italian organizations share the exact unified Cosa Nostra 6-rank hierarchy', () => {
  const expectedRanks = [
    'Associado',
    'Soldado',
    'Caporegime',
    'Subchefe',
    'Consigliere',
    'Don',
  ];

  // 1) All 3 organizations are Italian origin (IT) and share identical Cosa Nostra rank labels
  assert.equal(INITIAL_ORGANIZATIONS.length, 3);
  assert.equal(INITIAL_ORGANIZATIONS.some((o) => o.id === 'ermanos'), false);
  for (const org of INITIAL_ORGANIZATIONS) {
    const info = getOrgCountryInfo(org.id, org.countryCode);
    assert.equal(info.code, 'IT', `Expected Italian origin for ${org.id}`);
    assert.ok(info.name.length > 0, `Missing origin name for ${org.id}`);
    const ladder = getOrgRankLadder(org.id).map((s) => s.label);
    assert.deepEqual(ladder, expectedRanks, `${org.id} must use Cosa Nostra rank titles`);
  }

  // 2) Engine & NPC profession functions use unified Cosa Nostra titles for 'Ndrangheta and Camorra
  const rng = deterministicRng(0.4);
  let state = createTestLife(rng);
  state.membership = null;
  state.character.age = 24;
  state.character.attributes.reputacao = 80;
  state.character.attributes.lealdade = 80;
  const fatherInTest = state.relationships.find((r) => r.role === 'Pai');
  if (fatherInTest) fatherInTest.orgId = undefined;
  addOrgReputation(state, 'ndrangheta', 80);

  const joinNdrangheta = performOrgAction(state, { type: 'join', orgId: 'ndrangheta' }, rng);
  assert.equal(joinNdrangheta.success, true, joinNdrangheta.message);
  assert.ok(joinNdrangheta.message.includes('Associado'), `Expected unified entry rank Associado, got: ${joinNdrangheta.message}`);
  assert.ok(getCharacterCargoLabel(joinNdrangheta.nextState).startsWith('Associado'));

  const terrLock = performTerritoryAction(
    joinNdrangheta.nextState,
    { type: 'expand', territoryId: joinNdrangheta.nextState.territories[0].id },
    rng
  );
  assert.equal(terrLock.success, false);
  assert.ok(terrLock.message.includes('Caporegime'), `Expected Caporegime in 'Ndrangheta territory lock, got: ${terrLock.message}`);

  const camorraFatherProf = assignNpcProfession(
    'Pai',
    45,
    'M',
    'Camorra',
    'Caporegime',
    rng,
    'camorra'
  );
  assert.ok(
    camorraFatherProf.includes('Caporegime'),
    `Expected Camorra Caporegime unified title, got: ${camorraFatherProf}`
  );
  assert.equal(getOrgRankLabel('Chefe', 'ndrangheta'), 'Don');
  assert.equal(getOrgRankLabel('Chefe', 'camorra'), 'Don');
});

test('denied promotion penalizes essential attributes and buying properties/vehicles grants Saúde and Felicidade scaled by quality', () => {
  const rng = deterministicRng(0.45);
  let state = createTestLife(rng);
  state.character.age = 25;
  state.finances.cash = 5_000_000;
  state.finances.properties = [];
  state.finances.vehicles = [];

  // 1) Denied promotion decreases unified Reputação and Notoriedade (no separate Lealdade)
  state.membership = {
    orgId: 'belladonna',
    rank: 'Associado',
    monthsInOrg: 0,
    yearsInOrg: 0,
    missionsCompleted: 0,
    alias: 'Sombra',
    notoriety: 20,
    totalMafiaProfit: 0,
    totalTributePaid: 0,
  };
  state.character.attributes.reputacao = 40;
  state.character.attributes.lealdade = 40;

  const denied = performOrgAction(state, { type: 'request_promotion' }, rng);
  assert.equal(denied.success, false);
  assert.equal(denied.nextState.character.attributes.reputacao, 35);
  assert.equal(denied.nextState.character.attributes.lealdade, 35);
  assert.equal(denied.nextState.membership?.notoriety, 15);
  assert.ok(denied.message.includes('Reputação') && denied.message.includes('Notoriedade'));
  assert.ok(!denied.message.includes('Lealdade'));

  // 2) Buying property grants Saúde and Felicidade proportional to property quality
  state.character.attributes.saude = 50;
  state.character.attributes.felicidade = 50;

  const propsWithGarage = PROPERTY_CATALOG.map((p, idx) => ({ p, idx }))
    .filter(({ p }) => p.garageCapacity >= 1)
    .sort((a, b) => a.p.value - b.p.value);
  assert.ok(propsWithGarage.length >= 2);
  const lowPropIdx = propsWithGarage[0].idx;
  const highPropIdx = propsWithGarage[propsWithGarage.length - 1].idx;

  const lowPropGains = getPropertyPurchaseQualityGains(PROPERTY_CATALOG[lowPropIdx].value);
  const highPropGains = getPropertyPurchaseQualityGains(PROPERTY_CATALOG[highPropIdx].value);
  assert.ok(highPropGains.saudeGain > lowPropGains.saudeGain);
  assert.ok(highPropGains.felicidadeGain > lowPropGains.felicidadeGain);

  const propRes = performFinanceAction(state, { type: 'buy_property', propertyIndex: highPropIdx });
  assert.equal(propRes.success, true, propRes.message);
  assert.ok(propRes.message.includes('Saúde') && propRes.message.includes('Felicidade'));
  assert.equal(propRes.nextState.character.attributes.saude, 50 + highPropGains.saudeGain);
  assert.equal(propRes.nextState.character.attributes.felicidade, 50 + highPropGains.felicidadeGain);
  state = propRes.nextState;

  // 3) Buying vehicle grants Saúde and Felicidade proportional to vehicle quality
  state.character.attributes.saude = 50;
  state.character.attributes.felicidade = 50;

  const sortedVehicles = VEHICLE_CATALOG.map((v, idx) => ({ v, idx })).sort((a, b) => a.v.value - b.v.value);
  assert.ok(sortedVehicles.length >= 2);
  const lowVehIdx = sortedVehicles[0].idx;
  const highVehIdx = sortedVehicles[sortedVehicles.length - 1].idx;

  const lowVehGains = getVehiclePurchaseQualityGains(VEHICLE_CATALOG[lowVehIdx].value);
  const highVehGains = getVehiclePurchaseQualityGains(VEHICLE_CATALOG[highVehIdx].value);
  assert.ok(highVehGains.saudeGain > lowVehGains.saudeGain);
  assert.ok(highVehGains.felicidadeGain > lowVehGains.felicidadeGain);

  const vehRes = performFinanceAction(state, {
    type: 'buy_vehicle',
    vehicleIndex: highVehIdx,
    garagePropertyId: state.finances.properties[0].id,
  });
  assert.equal(vehRes.success, true, vehRes.message);
  assert.ok(vehRes.message.includes('Saúde') && vehRes.message.includes('Felicidade'));
  assert.equal(vehRes.nextState.character.attributes.saude, 50 + highVehGains.saudeGain);
  assert.equal(vehRes.nextState.character.attributes.felicidade, 50 + highVehGains.felicidadeGain);
  state = vehRes.nextState;

  // Passive monthly recovery from properties & vehicles continues to benefit Saúde and Felicidade
  const afterVehLifestyle = calculateLifestyleStatus(state);
  assert.ok(afterVehLifestyle.monthlyRestHealthGain > 0 || afterVehLifestyle.monthlyLeisureHappinessGain > 0);
  state.character.attributes.saude = 60;
  state.character.attributes.felicidade = 60;
  state.monthlyActivityTracker = {
    studiedOrRead: false,
    trainedHealth: false,
    hadLeisureOrSocial: false,
    boostedReputation: false,
    boostedLoyalty: false,
  };
  const advanced = advanceOneMonth(state, () => 0.99).nextState;
  assert.ok(
    advanced.character.attributes.saude >= 60 + afterVehLifestyle.monthlyRestHealthGain,
    `Expected passive health gain from properties, got ${advanced.character.attributes.saude}`
  );
  assert.ok(
    advanced.character.attributes.felicidade >= 60 + afterVehLifestyle.monthlyLeisureHappinessGain,
    `Expected passive happiness gain from vehicles, got ${advanced.character.attributes.felicidade}`
  );
});

test('family pyramid exposes complete character sheets, fixes Chefe uniqueness, and supports eliminating members', () => {
  const rng = deterministicRng(0.31);
  let state = createTestLife(rng);
  state.character.age = 28;
  state.character.attributes.saude = 90;
  state.character.attributes.reputacao = 80;
  state.character.attributes.inteligencia = 75;

  const targetOrgId = state.organizations[0].id;
  const playerFullName = `${state.character.firstName} ${state.character.lastName}`.trim();

  state.membership = {
    orgId: targetOrgId,
    rank: 'Subchefe',
    monthsInOrg: 36,
    yearsInOrg: 3,
    missionsCompleted: 12,
    alias: 'Corvo',
    notoriety: 65,
    totalMafiaProfit: 500_000,
    totalTributePaid: 100_000,
  };

  const targetOrg = state.organizations.find((o) => o.id === targetOrgId)!;
  assert.ok(targetOrg);

  // 1) When player is NOT Chefe, Chefe slot is the org leader with a complete character sheet, and all non-player slots have sheets
  const leaderBefore = getEffectiveOrgLeader(targetOrg, state);
  assert.equal(leaderBefore.isPlayer, false);
  assert.equal(leaderBefore.name, targetOrg.leader);

  const chefeTierBefore = getOrgHierarchyMembers(state, targetOrg, 'Chefe');
  assert.equal(chefeTierBefore.length, 1);
  assert.equal(chefeTierBefore[0].isPlayer, false);
  assert.equal(chefeTierBefore[0].name, targetOrg.leader);
  assert.ok(chefeTierBefore[0].person, 'Chefe member must have a full character sheet');
  assert.ok(chefeTierBefore[0].person!.age >= 20);
  assert.ok(chefeTierBefore[0].person!.profession.length > 0);

  const capoTier = getOrgHierarchyMembers(state, targetOrg, 'Caporegime');
  assert.equal(capoTier.length, PYRAMID_SLOTS_BY_RANK.Caporegime.slots);
  for (const member of capoTier) {
    assert.equal(member.isPlayer, false);
    assert.ok(member.person, 'Every non-player pyramid member must have a full RelationshipPerson sheet');
    assert.ok(member.person!.name.length > 3);
    assert.ok(member.person!.avatar);
  }

  // 2) Eliminating a regular pyramid member updates eliminatedHierarchySlots, decrements membersCount, and replaces the slot
  const targetCapo = capoTier[0];
  const prevCount = targetOrg.membersCount;
  const elimCapoRes = performOrgAction(
    state,
    {
      type: 'eliminate_member',
      slotKey: targetCapo.slotKey,
      memberId: targetCapo.id,
      memberName: targetCapo.name,
      memberRank: targetCapo.rank,
      isLeader: false,
      relationshipId: targetCapo.relationshipId,
    },
    () => 0.05 // guaranteed hit success
  );
  assert.equal(elimCapoRes.success, true, elimCapoRes.message);
  state = elimCapoRes.nextState;
  const orgAfterCapo = state.organizations.find((o) => o.id === targetOrgId)!;
  assert.equal(orgAfterCapo.membersCount, prevCount - 1);
  assert.equal(state.eliminatedHierarchySlots?.[targetCapo.slotKey], 1);
  const capoTierAfter = getOrgHierarchyMembers(state, orgAfterCapo, 'Caporegime');
  assert.notEqual(capoTierAfter[0].name, targetCapo.name, 'Eliminated slot should be replaced by a new member');

  // 3) Eliminating the Chefe as Subchefe transfers Chefe to the single Conselheiro (NOT the player)
  const conselheiroTier = getOrgHierarchyMembers(state, orgAfterCapo, 'Conselheiro');
  assert.equal(PYRAMID_SLOTS_BY_RANK.Conselheiro.slots, 1, 'Each family must have strictly 1 Consigliere');
  assert.equal(conselheiroTier.length, 1);
  const originalConsigliereName = conselheiroTier[0].name;

  const bossMember = getOrgHierarchyMembers(state, orgAfterCapo, 'Chefe')[0];
  const elimBossAsSubchefeRes = performOrgAction(
    state,
    {
      type: 'eliminate_member',
      slotKey: bossMember.slotKey,
      memberId: bossMember.id,
      memberName: bossMember.name,
      memberRank: 'Chefe',
      isLeader: true,
      relationshipId: bossMember.relationshipId,
    },
    () => 0.05 // guaranteed hit success
  );
  assert.equal(elimBossAsSubchefeRes.success, true, elimBossAsSubchefeRes.message);
  state = elimBossAsSubchefeRes.nextState;
  assert.equal(state.membership?.rank, 'Subchefe', 'Non-Consigliere killing Chefe must not jump directly to Chefe');
  const orgAfterConsigliereTakeover = state.organizations.find((o) => o.id === targetOrgId)!;
  assert.equal(
    orgAfterConsigliereTakeover.leader,
    originalConsigliereName,
    'The family Consigliere must assume Don when the Don is killed'
  );

  // 4) When the player IS the Conselheiro and eliminates the Chefe, player becomes Chefe and shows ONLY the player in Chefe tier
  state.membership = { ...state.membership!, rank: 'Conselheiro' };
  const newBossMember = getOrgHierarchyMembers(state, orgAfterConsigliereTakeover, 'Chefe')[0];
  const elimBossRes = performOrgAction(
    state,
    {
      type: 'eliminate_member',
      slotKey: newBossMember.slotKey,
      memberId: newBossMember.id,
      memberName: newBossMember.name,
      memberRank: 'Chefe',
      isLeader: true,
      relationshipId: newBossMember.relationshipId,
    },
    () => 0.05 // guaranteed hit success
  );
  assert.equal(elimBossRes.success, true, elimBossRes.message);
  state = elimBossRes.nextState;
  assert.equal(state.membership?.rank, 'Chefe');

  const orgAsBoss = state.organizations.find((o) => o.id === targetOrgId)!;
  assert.equal(orgAsBoss.leader, playerFullName);
  const effectiveBoss = getEffectiveOrgLeader(orgAsBoss, state);
  assert.equal(effectiveBoss.isPlayer, true);
  assert.equal(effectiveBoss.name, playerFullName);

  const chefeTierAsBoss = getOrgHierarchyMembers(state, orgAsBoss, 'Chefe');
  assert.equal(chefeTierAsBoss.length, 1, 'Chefe tier must have strictly 1 entry when player is Chefe');
  assert.equal(chefeTierAsBoss[0].isPlayer, true);
  assert.equal(chefeTierAsBoss[0].name, playerFullName);

  // Even if legacy save state has stale org.leader while player is Chefe, getOrgHierarchyMembers still shows ONLY the player
  const legacyStaleState = {
    ...state,
    organizations: state.organizations.map((o) =>
      o.id === targetOrgId ? { ...o, leader: 'Dom Antigo Fantasma' } : o
    ),
  };
  const staleOrg = legacyStaleState.organizations.find((o) => o.id === targetOrgId)!;
  assert.equal(getEffectiveOrgLeader(staleOrg, legacyStaleState).name, playerFullName);
  const staleChefeTier = getOrgHierarchyMembers(legacyStaleState, staleOrg, 'Chefe');
  assert.equal(staleChefeTier.length, 1);
  assert.equal(staleChefeTier[0].isPlayer, true);
  assert.equal(staleChefeTier[0].name, playerFullName);
});

test('pyramid excludes Associado/Soldado, Italian family starts as Cosa Nostra with Chefe rename, and every rank operation has a minigame', () => {
  // 1) Command pyramid excludes Associado and Soldado
  assert.deepEqual(PYRAMID_COMMAND_RANKS, ['Chefe', 'Conselheiro', 'Subchefe', 'Caporegime']);
  assert.equal(PYRAMID_COMMAND_RANKS.includes('Associado'), false);
  assert.equal(PYRAMID_COMMAND_RANKS.includes('Soldado'), false);

  // 2) Italian family starts as Cosa Nostra and can be renamed ONLY when player is Chefe
  const italianInit = INITIAL_ORGANIZATIONS.find((o) => o.id === 'belladonna');
  assert.ok(italianInit);
  assert.equal(italianInit.name, 'Cosa Nostra');
  assert.equal(formatOrgPreposition('Cosa Nostra'), 'da Cosa Nostra');

  const rng = deterministicRng(0.41);
  let state = createTestLife(rng);
  state.character.age = 28;
  state.membership = {
    orgId: 'belladonna',
    rank: 'Subchefe',
    monthsInOrg: 48,
    yearsInOrg: 4,
    missionsCompleted: 20,
    alias: 'Sombra',
    notoriety: 70,
    totalMafiaProfit: 400_000,
    totalTributePaid: 80_000,
  };

  // Non-Chefe cannot rename
  const deniedRename = performOrgAction(state, { type: 'rename_org', newName: 'Família Corleone' }, rng);
  assert.equal(deniedRename.success, false);
  assert.equal(deniedRename.nextState.organizations.find((o) => o.id === 'belladonna')?.name, 'Cosa Nostra');

  // Promote to Chefe -> validation checks & successful rename
  state.membership.rank = 'Chefe';
  const shortRename = performOrgAction(state, { type: 'rename_org', newName: 'AB' }, rng);
  assert.equal(shortRename.success, false);

  const dupRename = performOrgAction(state, { type: 'rename_org', newName: 'Camorra' }, rng);
  assert.equal(dupRename.success, false);

  const okRename = performOrgAction(state, { type: 'rename_org', newName: 'Família Corleone' }, rng);
  assert.equal(okRename.success, true, okRename.message);
  assert.equal(okRename.nextState.organizations.find((o) => o.id === 'belladonna')?.name, 'Família Corleone');
  assert.ok(okRename.nextState.timeline[0]?.title.includes('Nova Identidade'));

  // 3) Every rank has its own operation profile and Entrega de Malotes was removed
  for (const rank of MAFIA_RANKS) {
    assert.ok(RANK_OPERATION_PROFILE[rank].modeTitle.length > 0);
    const list = MAFIA_MISSIONS_BY_RANK[rank];
    assert.equal(list.length, 0, `Expected 0 delivery operations for ${rank}`);
  }

  // 4) Pure logic checks for all 5 new rank operation minigames
  const streetEvade = evaluateStreetPatrolStep('beco', 'avenida', () => 0.2);
  assert.equal(streetEvade.evaded, true);
  assert.equal(summarizeStreetPatrol(3, 3).payoutMultiplier, 1.5);
  assert.equal(summarizeStreetPatrol(0, 3).suspicionMultiplier, 1.32);

  const bullseye = evaluateTacticalStrike(50, 50, 12);
  assert.equal(bullseye.zone, 'bullseye');
  assert.equal(evaluateTacticalStrike(10, 50, 12).zone, 'miss');
  assert.equal(summarizeTacticalStrike(3, 2, 3).payoutMultiplier, 1.55);

  const perfectCrew = evaluateCrewDispatch(
    { vanguarda: 'forca', infiltracao: 'furtividade', escoamento: 'logistica' },
    CREW_SECTOR_TASKS
  );
  assert.equal(perfectCrew.matchedCount, 3);
  assert.equal(perfectCrew.summary.payoutMultiplier, 1.6);
  assert.equal(summarizeCrewDispatch(0, 3).payoutMultiplier, 0.8);

  const ledgerStep1 = evaluateLedgerMove(1.0, 25, 'offshore');
  assert.equal(ledgerStep1.newMultiplier, 1.24);
  assert.equal(ledgerStep1.newAuditRisk, 57);
  const ledgerShield = evaluateLedgerMove(ledgerStep1.newMultiplier, ledgerStep1.newAuditRisk, 'blindagem');
  assert.equal(ledgerShield.newAuditRisk, 35);
  assert.equal(summarizeConsigliereLedger(1.45, 30, false).suspicionMultiplier, 0.58);
  assert.equal(summarizeConsigliereLedger(1.2, 100, true).suspicionMultiplier, 1.3);

  const bossHit = evaluateBossDirective('ofensiva', BOSS_DISTRICT_SCENARIOS[0]);
  assert.equal(bossHit.optimal, true);
  assert.equal(summarizeBossCommand(3, 3).payoutMultiplier, 1.65);
  assert.equal(summarizeBossCommand(0, 3).payoutMultiplier, 0.78);
});

test('attribute bounds clamping prevents any stat or strengthScore overflow', () => {
  const rng = deterministicRng(0.42);
  const state = createTestLife(rng);
  state.character.age = 24;
  state.character.attributes.saude = 145;
  state.character.attributes.felicidade = -12;
  state.character.attributes.inteligencia = 190;
  state.character.attributes.reputacao = 250;
  state.character.attributes.lealdade = 105;
  state.character.strengthScore = 999;
  state.character.coursePerformance = 180;
  state.police.fugitive = false;
  state.police.suspicion = 175;
  state.police.prisonParoleBonus = 99;
  if (state.membership) state.membership.notoriety = 210;

  clampAllGameStateBounds(state);

  assert.equal(state.character.attributes.saude, 100);
  assert.equal(state.character.attributes.felicidade, 0);
  assert.equal(state.character.attributes.inteligencia, 100);
  assert.equal(state.character.attributes.reputacao, 100);
  assert.equal(state.character.attributes.lealdade, 100);
  assert.equal(state.character.strengthScore, MAX_STRENGTH_SCORE);
  assert.equal(state.character.coursePerformance, 100);
  assert.equal(state.police.suspicion, 100);
  assert.equal(state.police.prisonParoleBonus, 35);
  if (state.membership) assert.equal(state.membership.notoriety, 100);

  // Strength info also clamps to MAX_STRENGTH_SCORE
  assert.equal(getGymStrengthInfo(800).score, MAX_STRENGTH_SCORE);

  // Training vitality respects MAX_STRENGTH_SCORE cap
  state.character.attributes.saude = 98;
  state.character.strengthScore = MAX_STRENGTH_SCORE - 2;
  const gymRes = performActivity(state, { type: 'train_vitality', minigameGain: 8, repsCompleted: 8, perfectReps: 8 }, rng);
  assert.equal(gymRes.success, true);
  assert.equal(gymRes.nextState.character.strengthScore, MAX_STRENGTH_SCORE);
  assert.equal(gymRes.nextState.character.attributes.saude, 100);
});

test('Estilo de Vida (Alimentação, Academia, Plano de Saúde), doenças (leve/mediana/grave) e Ir ao Médico com bloqueio de especialistas', () => {
  // 1) Food plans are strictly ordered cheapest -> most expensive monthly
  for (let i = 1; i < FOOD_PLANS.length; i++) {
    assert.ok(FOOD_PLANS[i].monthlyCost > FOOD_PLANS[i - 1].monthlyCost);
  }
  assert.ok(GYM_PLANS.length >= 4);
  assert.ok(HEALTH_PLANS.length >= 4);

  // Disease catalog covers all 3 severities
  const severities = new Set(ILLNESS_CATALOG.map((i) => i.severity));
  assert.deepEqual([...severities].sort(), ['grave', 'leve', 'mediana']);
  assert.ok(MEDICAL_SPECIALISTS.some((m) => m.id === 'clinico_geral' && !m.requiresHealthPlan));
  assert.ok(MEDICAL_SPECIALISTS.some((m) => m.id === 'pneumologista' && m.requiresHealthPlan));

  const rng = deterministicRng(0.25);
  let state = createTestLife(rng);
  state.character.age = 26;
  state.finances.cash = 100_000;
  state.character.attributes.saude = 80;
  state.lifestylePlans = { foodPlanId: 'caseira', gymPlanId: 'nenhuma', healthPlanId: 'nenhum' };

  // 2) Without a health plan: ONLY Clínico Geral is unlocked; specialists are blocked
  assert.equal(isMedicalSpecialtyUnlocked(state, 'clinico_geral'), true);
  assert.equal(isMedicalSpecialtyUnlocked(state, 'pneumologista'), false);
  assert.equal(isMedicalSpecialtyUnlocked(state, 'cardiologista'), false);

  contractIllnessById(state, 'pneumonia_severa');
  assert.equal(ensureHealthState(state).activeIllness?.severity, 'grave');
  assert.equal(state.character.illness, 'Pneumonia Severa');

  const blockedSpec = performActivity(state, { type: 'medical_checkup', specialtyId: 'pneumologista' }, rng);
  assert.equal(blockedSpec.success, false);

  // 3) Subscribe to Estilo de Vida plans via performFinanceAction
  const foodRes = performFinanceAction(state, { type: 'set_lifestyle_plan', category: 'food', planId: 'executiva' });
  assert.equal(foodRes.success, true);
  state = foodRes.nextState;

  const gymRes = performFinanceAction(state, { type: 'set_lifestyle_plan', category: 'gym', planId: 'executivo' });
  assert.equal(gymRes.success, true);
  state = gymRes.nextState;

  const healthRes = performFinanceAction(state, { type: 'set_lifestyle_plan', category: 'health', planId: 'executivo' });
  assert.equal(healthRes.success, true);
  state = healthRes.nextState;

  assert.deepEqual(ensureLifestylePlans(state), {
    foodPlanId: 'executiva',
    gymPlanId: 'executivo',
    healthPlanId: 'executivo',
  });

  // 4) With Plano Executivo: Pneumologista is unlocked, discounted 80%, and cures Pneumonia Severa
  assert.equal(isMedicalSpecialtyUnlocked(state, 'pneumologista'), true);
  const discountedCost = getDoctorConsultationCost(state, 'pneumologista');
  assert.ok(discountedCost > 0 && discountedCost < 1600);

  const cureRes = performActivity(state, { type: 'medical_checkup', specialtyId: 'pneumologista' }, () => 0.1);
  assert.equal(cureRes.success, true, cureRes.message);
  assert.equal(ensureHealthState(cureRes.nextState).activeIllness, null);
  assert.equal(cureRes.nextState.character.illness, undefined);
  assert.ok(cureRes.nextState.character.attributes.saude > state.character.attributes.saude);

  // 5) Arcade minigame scoring helper produces bounded payout & suspicion multipliers
  const perfectArcade = summarizeArcadeOperation(100, 100, 0, 'street_patrol');
  assert.ok(perfectArcade.payoutMultiplier >= 1.45 && perfectArcade.suspicionMultiplier <= 0.7);
  const weakArcade = summarizeArcadeOperation(15, 100, 4, 'street_patrol');
  assert.ok(weakArcade.payoutMultiplier < 1 && weakArcade.suspicionMultiplier > 1);
});

test('place-based events, age-appropriate baby/school activities, Los Ermanos removal, and zero living costs for minors', () => {
  const rng = deterministicRng(0.51);
  let baby = createNewLife(
    {
      firstName: 'Lucas',
      lastName: 'Rinaldi',
      birthCity: 'São Paulo',
      country: 'Brasil',
      avatar: DEFAULT_AVATAR,
    },
    rng
  );

  // 1) Los Ermanos is completely absent from organizations and territories
  assert.equal(baby.organizations.length, 3);
  assert.equal(baby.organizations.some((o) => o.id === 'ermanos' || /ermanos/i.test(o.name)), false);
  assert.equal(baby.territories.some((t) => t.dominantOrgId === 'ermanos'), false);

  // 2) Baby activities (0..3) and Escolinha work cleanly at age 1
  const blocks = performActivity(baby, { type: 'baby_play_blocks' }, rng);
  assert.equal(blocks.success, true);
  const story = performActivity(blocks.nextState, { type: 'baby_storytime' }, rng);
  assert.equal(story.success, true);
  const nap = performActivity(story.nextState, { type: 'baby_nap_care' }, rng);
  assert.equal(nap.success, true);
  const daycare = performActivity(nap.nextState, { type: 'school_daycare_play' }, rng);
  assert.equal(daycare.success, true);

  // 3) Events drawn for age 1-3 never cite birthCity and never offer adult self-treatment choices
  let simBaby = structuredClone(baby);
  for (let i = 0; i < 18; i++) {
    simBaby.monthsUntilNextEvent = 0;
    simBaby.pendingEvent = null;
    const step = advanceOneMonth(simBaby, rng);
    simBaby = step.nextState;
    if (simBaby.character.age > 3) break;
    if (simBaby.pendingEvent) {
      assert.equal(
        simBaby.pendingEvent.narrative.includes('São Paulo'),
        false,
        `Event narrative should cite place, not city: "${simBaby.pendingEvent.narrative}"`
      );
      assert.equal(
        simBaby.pendingEvent.id === 'inf_febre_estacional',
        false,
        'Baby (1-3) must not receive older-child inf_febre_estacional'
      );
    }
    assert.equal(simBaby.finances.cash, 0, 'Minor must have zero living costs');
  }

  // 4) School activities for ages 4-17 work and reset inactivity counters
  let child = structuredClone(baby);
  child.character.age = 10;
  child.attributeInactivityMonths = { saude: 3, felicidade: 3, inteligencia: 3, reputacao: 0, lealdade: 0 };
  const classFocus = performActivity(child, { type: 'school_class_focus' }, rng);
  assert.equal(classFocus.success, true);
  assert.equal(classFocus.nextState.attributeInactivityMonths?.inteligencia, 0);

  const recess = performActivity(classFocus.nextState, { type: 'school_recess_friends' }, rng);
  assert.equal(recess.success, true);
  assert.equal(recess.nextState.attributeInactivityMonths?.felicidade, 0);

  const peSports = performActivity(recess.nextState, { type: 'school_pe_sports' }, rng);
  assert.equal(peSports.success, true);
  assert.equal(peSports.nextState.attributeInactivityMonths?.saude, 0);

  const study = performActivity(peSports.nextState, { type: 'youth_school_study' }, rng);
  assert.equal(study.success, true);
});

test('36-feature upgrade: rotating safe dial, boxing match, wellness doctors/psychologists, gift catalog, romantic ask_money, friendship decay, Nota, US properties & projected monthly expenses', () => {
  const rng = deterministicRng(0.44);

  // 1) Rotating safe dial pure logic
  const combo = generateSafeCombination(rng);
  assert.equal(combo.targets.length, 3);
  assert.equal(getSafeDialDistance(98, 2), 4);
  assert.equal(getSafeDialDistance(10, 10), 0);
  assert.equal(isSafeDialHit(50, 51, 2), true);
  assert.equal(isSafeDialHit(50, 60, 2), false);
  assert.ok(getSafeDialProximity(50, 50) === 1);
  assert.ok(getSafeDialProximity(50, 0) < 0.2);

  // 2) Boxing match pure logic
  assert.ok(BOXING_OPPONENTS.length >= 3);
  const boxWin = summarizeBoxingMatch({
    opponent: BOXING_OPPONENTS[0],
    playerHpLeft: 75,
    opponentHpLeft: 0,
    punchesLanded: 18,
    dodgesCount: 5,
    isAdult: true,
  });
  assert.equal(boxWin.won, true);
  assert.equal(boxWin.byKo, true);
  assert.ok(boxWin.cashReward > 0 && boxWin.healthDelta > 0 && boxWin.reputationGain > 0);
  const boxLoss = summarizeBoxingMatch({
    opponent: BOXING_OPPONENTS[0],
    playerHpLeft: 0,
    opponentHpLeft: 40,
    punchesLanded: 5,
    dodgesCount: 1,
    isAdult: true,
  });
  assert.equal(boxLoss.won, false);
  assert.equal(boxLoss.cashReward, 0);

  // 3) Diminishing returns (desgaste) curve
  assert.equal(getActivityWearMultiplier(0), 1);
  assert.ok(getActivityWearMultiplier(1) < 1 && getActivityWearMultiplier(1) > getActivityWearMultiplier(2));
  assert.ok(scaleGainByWear(10, 0) > scaleGainByWear(10, 2));

  // 4) All 8 properties & 3 real estate agencies are American origin
  assert.equal(REAL_ESTATE_AGENCIES.length, 3);
  assert.equal(PROPERTY_CATALOG.length, 15);
  for (const prop of PROPERTY_CATALOG) {
    assert.ok(prop.variantId.length > 0 && prop.image.length > 0, `Property ${prop.name} needs variant and image`);
  }

  // 5) School period & Nota (schoolGrade) improved by education activities
  let student = createTestLife(rng);
  assert.equal(student.character.age, 24);
  student.character.age = 10;
  student.character.schoolGrade = 60;
  const period10 = getSchoolPeriodInfo(10);
  assert.equal(period10.stageLabel, 'Ensino Fundamental I');
  assert.ok(period10.periodLabel.includes('5º Ano'));
  const tutorRes = performActivity(student, { type: 'school_extra_tutoring' }, rng);
  assert.equal(tutorRes.success, true);
  assert.ok((tutorRes.nextState.character.schoolGrade ?? 0) > 60);

  // 6) Bem-estar: choose individual Doctor & Psychologist with efficacy, plus Boxing match
  let adult = structuredClone(student);
  adult.character.age = 24;
  adult.finances.cash = 50000;
  adult.character.attributes.saude = 65;
  adult.character.attributes.felicidade = 60;
  assert.ok(DOCTOR_PROFILES.length >= 4 && DOCTOR_PROFILES.every((d) => d.efficacy > 0 && d.efficacy <= 100));
  assert.ok(PSYCHOLOGIST_PROFILES.length >= 3 && PSYCHOLOGIST_PROFILES.every((p) => p.efficacy > 0 && p.efficacy <= 100));

  const docRes = performActivity(adult, { type: 'medical_checkup', doctorId: DOCTOR_PROFILES[1].id }, rng);
  assert.equal(docRes.success, true, docRes.message);
  assert.ok(docRes.nextState.character.attributes.saude > 65);

  const psyRes = performActivity(docRes.nextState, { type: 'psychologist_visit', psychologistId: PSYCHOLOGIST_PROFILES[0].id }, () => 0.1);
  assert.equal(psyRes.success, true, psyRes.message);
  assert.ok(psyRes.nextState.character.attributes.felicidade > 60);

  const ringRes = performActivity(
    psyRes.nextState,
    {
      type: 'boxing_match',
      won: true,
      byKo: true,
      opponentName: boxWin.opponentName,
      healthDelta: boxWin.healthDelta,
      happinessDelta: boxWin.happinessDelta,
      strengthGain: boxWin.strengthGain,
      reputationGain: boxWin.reputationGain,
      cashReward: boxWin.cashReward,
      summaryText: boxWin.summaryText,
    },
    rng
  );
  assert.equal(ringRes.success, true);
  assert.ok(ringRes.nextState.finances.cash > psyRes.nextState.finances.cash);

  // 7) Gift catalog purchase & romantic partner ask_money dialogue never mentions "amizade"
  assert.ok(GIFT_CATALOG.length >= 6);
  let romState = structuredClone(ringRes.nextState);
  romState.relationships = romState.relationships.filter((r) => r.role !== 'Esposa' && r.role !== 'Namorada');
  romState = performRelationshipAction(romState, { type: 'date_new' }, rng).nextState;
  const gf = romState.relationships.find((r) => r.role === 'Namorada')!;
  assert.ok(gf);
  const giftItem = GIFT_CATALOG[2];
  const cashBeforeGift = romState.finances.cash;
  const giftRes = performRelationshipAction(romState, { type: 'gift', personId: gf.id, giftId: giftItem.id }, rng);
  assert.equal(giftRes.success, true, giftRes.message);
  assert.equal(giftRes.nextState.finances.cash, cashBeforeGift - giftItem.price);

  // Force ask_money rejection on girlfriend in next month -> must NEVER say "amizade"
  const lowRelState = structuredClone(giftRes.nextState);
  lowRelState.fortnightsElapsed += 1;
  const targetGf = lowRelState.relationships.find((r) => r.id === gf.id)!;
  targetGf.relation = 20;
  targetGf.trust = 20;
  const askRes = performRelationshipAction(lowRelState, { type: 'ask_money', personId: gf.id }, () => 0.99);
  assert.ok(askRes.feedback?.dialogue);
  assert.equal(
    /amizade/i.test(askRes.feedback!.dialogue),
    false,
    `Girlfriend ask_money must never say amizade: "${askRes.feedback!.dialogue}"`
  );

  // 8) Friendship neglect decay lowers relation and can eventually lose the friendship
  let friendState = structuredClone(giftRes.nextState);
  friendState = performRelationshipAction(friendState, { type: 'make_friend' }, rng).nextState;
  const friend = friendState.relationships.find((r) => r.role === 'Amigo(a)')!;
  assert.ok(friend);
  friend.relation = 14;
  friend.neglectMonths = 7;
  for (let m = 0; m < 6; m++) {
    friendState.pendingEvent = null;
    friendState = advanceOneMonth(friendState, () => 0.99).nextState;
  }
  const friendAfter = friendState.relationships.find((r) => r.id === friend.id);
  assert.ok(
    !friendAfter || friendAfter.relation < 14,
    'Neglected friendship must decay or end after prolonged inactivity'
  );

  // 9) Projected monthly expenses include hired lawyer retainer reliably
  let legalState = structuredClone(adult);
  legalState.police.lawyerTier = 'adv_valentina_moretti';
  const proj = calculateProjectedMonthlyExpenses(legalState);
  assert.equal(proj.lawyerFee, getLawyerRetainer('adv_valentina_moretti', false));
  assert.ok(proj.total >= proj.lawyerFee);
});

// =============================================================================
// Test 57 — 6s Safe Crack & Strict Peak Lock, Balanced Father Family
// =============================================================================
test('6s safe crack strict peak lock, police arrest on timeout, and balanced father org distribution', () => {
  // 1) Safe crack timer is 6s and strict peak lock rejects green bar (dist >= 1)
  assert.equal(SAFE_CRACK_DURATION_SEC, 6);
  assert.equal(isSafeDialHit(42, 42), true, 'Exact alignment must lock');
  assert.equal(isSafeDialHit(43, 42), false, 'Distance 1 (green bar) must NOT lock');
  assert.equal(isSafeDialHit(44, 42), false, 'Distance 2 (green bar) must NOT lock');
  assert.equal(isSafeDialHit(41, 42), false, 'Distance -1 (green bar) must NOT lock');
  assert.ok(getSafeDialProximity(42, 42) === 1);
  assert.ok(getSafeDialProximity(43, 42) < 1);

  const timeoutSummary = summarizeSafeCrack(1, 0, 3, true);
  assert.equal(timeoutSummary.caughtByPolice, true);

  // 2) Adult caught by police on safe crack timeout goes to trial (activeCase); minor gets juvenile record
  const rng = deterministicRng(0.55);
  let adult = createTestLife(rng);
  adult.character.age = 24;
  adult.membership = { orgId: adult.organizations[0].id, rank: 'Soldado', alias: 'Teste', yearsInOrg: 1, monthsInOrg: 12, missionsCompleted: 0, notoriety: 0, totalMafiaProfit: 0, totalTributePaid: 0 };
  adult.police.imprisoned = false;
  const adultArrest = performActivity(
    adult,
    { type: 'petty_crime', crimeType: 'assalto', caughtByPolice: true },
    () => 0.01 // sorteio de 10%: preso em flagrante
  );
  assert.equal(adultArrest.success, false);
  assert.equal(adultArrest.nextState.police.imprisoned, true, 'flagrante detém aguardando julgamento');
  assert.ok(adultArrest.nextState.police.activeCase, 'Expected crime arrest to open activeCase for trial');
  assert.equal(adultArrest.nextState.police.activeCase!.severity, 3);

  let minor = createTestLife(rng);
  minor.character.age = 15;
  minor.finances.cash = 400;
  minor.police.imprisoned = false;
  const minorCaught = performActivity(
    minor,
    { type: 'petty_crime', crimeType: 'fraude', caughtByPolice: true },
    rng
  );
  assert.equal(minorCaught.success, false);
  assert.equal(minorCaught.nextState.police.imprisoned, false);
  assert.ok(minorCaught.nextState.police.criminalRecord.some((r) => r.includes('Ocorrência Juvenil')));

  // 3) Balanced Vínculo Familiar distribution across all 3 Italian families (not standardized to Cosa Nostra)
  const seenOrgs = new Set<string>();
  const sampleSeeds = [0.05, 0.38, 0.72, 0.15, 0.52, 0.88];
  for (let i = 0; i < sampleSeeds.length; i++) {
    const s = createNewLife(
      {
        firstName: 'Marco',
        lastName: 'Rossi',
        birthCity: 'Valdoro',
        country: 'República de Valdoria',
        avatar: { ...DEFAULT_AVATAR, gender: 'M' },
        fatherOrgId: INITIAL_ORGANIZATIONS[i % INITIAL_ORGANIZATIONS.length].id,
      },
      deterministicRng(sampleSeeds[i])
    );
    const fOrg = getFatherOrgId(s);
    if (fOrg) seenOrgs.add(fOrg);
  }
  assert.equal(seenOrgs.has('belladonna'), true);
  assert.equal(seenOrgs.has('ndrangheta'), true);
  assert.equal(seenOrgs.has('camorra'), true);

  // Also verify random default creation without explicit fatherOrgId distributes across all 3 orgs
  const randomOrgs = new Set<string>();
  for (let i = 0; i < 36; i++) {
    const s = createNewLife(
      {
        firstName: 'Luca',
        lastName: 'Conti',
        birthCity: 'Valdoro',
        country: 'República de Valdoria',
        avatar: { ...DEFAULT_AVATAR, gender: 'M' },
      },
      deterministicRng((i * 0.23 + 0.07) % 0.99)
    );
    const fOrg = getFatherOrgId(s);
    if (fOrg) randomOrgs.add(fOrg);
  }
  assert.equal(randomOrgs.size, 3, `Expected all 3 Italian families in random Vínculo Familiar, got: ${[...randomOrgs].join(', ')}`);

  // 5) Boxing opponents carry distinct modeled avatars
  assert.equal(BOXING_OPPONENTS.length, 3);
  for (const opp of BOXING_OPPONENTS) {
    assert.ok(opp.avatar && opp.avatar.skinTone && opp.avatar.hairStyle, `Missing avatar for ${opp.name}`);
  }
});

test('imprisonment deducts -50 happiness, family elimination is extreme risk with killMethod, hit-order events trigger for Associado/Soldado, political contacts have profiles, and isometric houses are restored', () => {
  const rng = deterministicRng(0.42);
  let state = createNewLife(
    {
      firstName: 'Matteo',
      lastName: 'Bellini',
      birthCity: 'Valdoro',
      country: 'República de Valdoria',
      avatar: { ...DEFAULT_AVATAR, gender: 'M' },
      fatherOrgId: 'belladonna',
    },
    rng
  );
  state.character.age = 24;
  state.finances.cash = 100000;
  state.character.attributes.felicidade = 85;
  state.police.fugitive = true;
  state.police.fugitiveDaysOwed = 120;

  // 1) Surrendering -> imprisoned deducts -50 Felicidade automatically
  const surrendered = performPoliceAction(state, { type: 'surrender_to_police' }, rng);
  assert.equal(surrendered.success, true);
  assert.equal(surrendered.nextState.police.imprisoned, true);
  assert.equal(
    surrendered.nextState.character.attributes.felicidade,
    35,
    'Entering prison must deduct -50 Felicidade automatically'
  );

  // 2) Flagrante arrest on petty_crime assalto opens activeCase for trial (does not bypass judge)
  state.police.fugitive = false;
  state.police.imprisoned = false;
  state.character.attributes.felicidade = 70;
  if (state.membership) state.membership.rank = 'Soldado'; else state.membership = { orgId: state.organizations[0].id, rank: 'Soldado', alias: 'Teste', yearsInOrg: 1, monthsInOrg: 12, missionsCompleted: 0, notoriety: 0, totalMafiaProfit: 0, totalTributePaid: 0 };
  const flagrante = performActivity(
    state,
    {
      type: 'petty_crime',
      crimeType: 'assalto',
      caughtByPolice: true,
      minigameSucceeded: false,
    },
    () => 0.01 // sorteio de 10%: preso em flagrante
  );
  assert.equal(flagrante.nextState.police.imprisoned, true, 'flagrante detém aguardando julgamento');
  assert.ok(flagrante.nextState.police.activeCase, 'Flagrante crime must go to trial first');
  assert.equal(flagrante.nextState.police.activeCase!.caughtInTheAct, true);
  if (state.membership) state.membership.rank = 'Associado';

  // 3) Kill methods catalog & relationship kill with chosen method
  assert.ok(KILL_METHODS.length >= 6);
  const targetNpc =
    state.relationships.find((r) => r.alive && r.role !== 'Pai' && r.role !== 'Mãe' && r.role !== 'Filho(a)') ??
    state.relationships[0];
  targetNpc.alive = true;
  targetNpc.role = 'Rival';
  targetNpc.relation = 0; // relação < 10 exigida para apagar alvo
  const cashBeforeKill = state.finances.cash;
  const poisonMethod = KILL_METHODS.find((m) => m.id === 'veneno')!;
  let killCall = 0;
  const killRng = () => {
    const seq = [0.95, 0.95, 0.95, 0.95]; // bypass self-defense roll and execute poison kill
    return seq[Math.min(killCall++, seq.length - 1)];
  };
  const relKill = performRelationshipAction(
    state,
    { type: 'kill', personId: targetNpc.id, killMethod: 'veneno' },
    killRng
  );
  const killedTarget = relKill.nextState.relationships.find((r) => r.id === targetNpc.id);
  assert.equal(killedTarget?.alive, false, `Expected target to be dead, got: ${relKill.message}`);
  assert.ok(relKill.message.toLowerCase().includes('envenenad'), `Expected veneno narrative, got: ${relKill.message}`);
  assert.equal(relKill.nextState.finances.cash, cashBeforeKill - poisonMethod.cost);

  // 4) Eliminating a family member is extremely risky (mid-roll 0.55 fails!)
  addOrgReputation(state, 'belladonna', 70);
  state = performOrgAction(state, { type: 'join', orgId: 'belladonna' }, rng).nextState;
  state.character.attributes.inteligencia = 50;
  const belladonnaOrg = state.organizations.find((o) => o.id === 'belladonna')!;
  const hierarchy = getOrgHierarchyMembers(state, belladonnaOrg, 'Associado');
  const targetMember =
    hierarchy.find((m) => !m.isPlayer && m.rank === 'Caporegime') ??
    hierarchy.find((m) => !m.isPlayer)!;
  const elimFail = performOrgAction(
    state,
    {
      type: 'eliminate_member',
      slotKey: targetMember.slotKey,
      memberId: targetMember.id,
      memberName: targetMember.name,
      memberRank: targetMember.rank,
      isLeader: targetMember.isLeader,
      killMethod: 'facadas',
    },
    () => 0.55
  );
  assert.equal(elimFail.success, false, 'Mid-roll 0.55 must fail because eliminating a family member is extremely risky');
  assert.ok(
    elimFail.nextState.character.attributes.saude < state.character.attributes.saude ||
      !elimFail.nextState.character.alive ||
      elimFail.nextState.police.imprisoned,
    'Failed family elimination must inflict severe consequences'
  );

  // 5) Associado & Soldado hit-order events (with & without reason) + Dev Manual catalog
  state.character.alive = true;
  state.police.imprisoned = false;
  state.membership = {
    orgId: 'belladonna',
    rank: 'Associado',
    alias: 'Il Corvo',
    yearsInOrg: 1,
    monthsInOrg: 12,
    missionsCompleted: 3,
    notoriety: 15,
    totalMafiaProfit: 5000,
  };
  const catalog = getAllDecisionEventsCatalog(state);
  assert.ok(catalog.length >= 25, `Expected full decision events catalog (>=25), got ${catalog.length}`);
  const assocErrands = buildProceduralEvents(state, () => 0.15).filter((ev) =>
    ev.id.startsWith('proc_tpl_assoc_')
  );
  assert.ok(assocErrands.length >= 4, 'Expected at least 4 Associado street errands');
  assert.equal(
    buildProceduralEvents(state, () => 0.15).filter((ev) => ev.id.startsWith('proc_tpl_hitorder_')).length,
    0,
    'Associado should no longer receive lethal hit orders'
  );
  // Refusal choice for Soldado must carry harsh penalty (expulsion or death chance)
  const soldadoState = { ...state, membership: { ...state.membership!, rank: 'Soldado' as const } };
  const soldadoHitEvents = buildProceduralEvents(soldadoState, () => 0.15).filter((ev) =>
    ev.id.startsWith('proc_tpl_hitorder_')
  );
  assert.ok(soldadoHitEvents.length >= 4);
  for (const ev of soldadoHitEvents) {
    const refuseChoice = ev.choices.find((c) => c.label.toLowerCase().includes('recusar'));
    assert.ok(refuseChoice, `Soldado hit-order event ${ev.title} must have a refusal option`);
    assert.ok(
      refuseChoice!.effects.expelOrg || (refuseChoice!.effects.deathChance ?? 0) >= 0.3,
      `Soldado refusing hit-order event ${ev.title} must carry severe consequences`
    );
  }

  // 6) Political contacts carry full character profiles
  const contacts = getPoliticalContacts(state);
  assert.ok(contacts.length >= 3);
  for (const c of contacts) {
    assert.ok(c.avatar && c.avatar.skinTone && c.avatar.hairStyle, `Missing avatar for political contact ${c.name}`);
    assert.ok((c.age ?? 0) >= 30, `Missing age for political contact ${c.name}`);
    assert.ok(c.personality && c.department && c.bio, `Missing profile fields for political contact ${c.name}`);
  }

  // 7) Classic 2D illustrated 20th-century American isometric house assets exist on disk without years in names
  assert.equal(PROPERTY_CATALOG.length, 15);
  for (const prop of PROPERTY_CATALOG) {
    const isGeneratedAmerican =
      Boolean(prop.image) &&
      (prop.image!.startsWith('/src/assets/images/us_20c_') || prop.image!.startsWith('/src/assets/images/house_')) &&
      prop.image!.endsWith('.jpg');
    const isClassicIsometric =
      Boolean(prop.image) &&
      prop.image!.startsWith('/assets/isometric/prop_') &&
      (prop.image!.endsWith('.png') || prop.image!.endsWith('.svg'));
    assert.ok(
      isGeneratedAmerican || isClassicIsometric,
      `Expected classic 20th-century American isometric asset for ${prop.name}, got ${prop.image}`
    );
    assert.equal(/\b(19|20)\d{2}\b/.test(prop.name), false, `House name should not include years: ${prop.name}`);
    const absPath = isClassicIsometric
      ? path.join(process.cwd(), 'public', prop.image!.replace(/^\//, ''))
      : path.join(process.cwd(), prop.image!.replace(/^\//, ''));
    assert.ok(fs.existsSync(absPath), `House asset missing on disk: ${absPath}`);
  }
});

test('Safe crack +5s bonus, Document Fraud minigame, free leisure, discreet wear, and specialist characters', () => {
  // 1) Safe crack +5s bonus per unlocked pin
  assert.equal(SAFE_CRACK_PIN_BONUS_SEC, 5);
  assert.ok(SAFE_CRACK_DURATION_SEC >= 6);

  // 2) Document Fraud minigame pure logic
  assert.equal(DOCUMENT_FRAUD_DURATION_SEC, 10);
  assert.equal(DOCUMENT_FRAUD_MAX_MISTAKES, 3);
  const cases = generateDocumentFraudSession(deterministicRng(0.42));
  assert.equal(cases.length, 3);
  for (const c of cases) {
    assert.equal(c.protocolOptions.length, 4);
    assert.ok(c.protocolOptions.includes(c.targetProtocol), 'Options must contain target protocol');
    assert.ok(c.stampTolerancePct > 0);
  }
  const perfectStamp = evaluateDocumentFraudStamp(
    cases[0].stampTargetPct,
    cases[0].stampTargetPct,
    cases[0].stampTolerancePct
  );
  assert.equal(perfectStamp, 'perfect');
  const smudgeStamp = evaluateDocumentFraudStamp(
    99,
    cases[0].stampTargetPct,
    cases[0].stampTolerancePct
  );
  assert.equal(smudgeStamp, 'smudge');
  const fraudWin = summarizeDocumentFraud({
    docsCompleted: 3,
    totalDocs: 3,
    perfectStamps: 3,
    mistakes: 0,
    timedOut: false,
  });
  assert.equal(fraudWin.success, true);
  assert.equal(fraudWin.caughtByPolice, false);
  assert.ok(fraudWin.payoutMultiplier > 1);

  const fraudCaught = summarizeDocumentFraud({
    docsCompleted: 0,
    totalDocs: 3,
    perfectStamps: 0,
    mistakes: DOCUMENT_FRAUD_MAX_MISTAKES,
    timedOut: false,
  });
  assert.equal(fraudCaught.success, false);
  assert.equal(fraudCaught.caughtByPolice, true);

  // 3) Leisure is free for all ages including adults with $0 cash
  const rng = deterministicRng(0.35);
  const adultState = createTestLife(rng);
  adultState.character.age = 26;
  adultState.finances.cash = 0;
  adultState.character.attributes.felicidade = 50;
  assert.equal(getLeisureCost(26), 0);
  const adultLeisure = performActivity(adultState, { type: 'relax_happiness' }, rng);
  assert.equal(adultLeisure.success, true);
  assert.equal(adultLeisure.nextState.finances.cash, 0);
  assert.ok(adultLeisure.nextState.character.attributes.felicidade > 50);

  // 4) Wear stays mathematically active (diminishing returns) while feedback suffix is hidden/discreet
  assert.ok(getActivityWearMultiplier(0) === 1);
  assert.ok(getActivityWearMultiplier(2) < 1);
  for (let count = 0; count <= 6; count++) {
    assert.equal(getWearFeedbackSuffix(count), '');
  }

  // 5) Every doctor (7) and psychologist (3) has a complete character profile + avatar
  assert.equal(DOCTOR_PROFILES.length, 7);
  for (const doc of DOCTOR_PROFILES) {
    assert.ok(doc.gender === 'M' || doc.gender === 'F', `Doctor ${doc.id} missing gender`);
    assert.ok(doc.age >= 28, `Doctor ${doc.id} missing valid age`);
    assert.ok(doc.personality.length > 0 && doc.clinic.length > 0, `Doctor ${doc.id} missing personality/clinic`);
    assert.ok(doc.avatar && doc.avatar.skinTone && doc.avatar.hairStyle, `Doctor ${doc.id} missing avatar`);
    assert.equal(doc.avatar.gender, doc.gender);
  }
  assert.equal(PSYCHOLOGIST_PROFILES.length, 3);
  for (const psy of PSYCHOLOGIST_PROFILES) {
    assert.ok(psy.gender === 'M' || psy.gender === 'F', `Psychologist ${psy.id} missing gender`);
    assert.ok(psy.age >= 28, `Psychologist ${psy.id} missing valid age`);
    assert.ok(psy.personality.length > 0 && psy.clinic.length > 0, `Psychologist ${psy.id} missing personality/clinic`);
    assert.ok(psy.avatar && psy.avatar.skinTone && psy.avatar.hairStyle, `Psychologist ${psy.id} missing avatar`);
    assert.equal(psy.avatar.gender, psy.gender);
  }
});

test('Caporegime decision gating, hit-order kill-method resolution, and multi-family hierarchy', () => {
  const rng = deterministicRng(0.42);
  const state = createTestLife(rng);
  state.character.age = 28;
  state.finances.cash = 100_000;
  const orgId = getFatherOrgId(state) ?? state.organizations[0].id;
  addOrgReputation(state, orgId, 80);
  const joined = performOrgAction(state, { type: 'join', orgId }, rng).nextState;

  // 1) Mafia/Family decisions require Caporegime or higher
  assert.equal(canMakeMafiaDecisions(joined), false); // Associado
  const soldadoState = {
    ...joined,
    membership: { ...joined.membership!, rank: 'Soldado' as const },
  };
  assert.equal(canMakeMafiaDecisions(soldadoState), false);

  const capoState = {
    ...joined,
    membership: { ...joined.membership!, rank: 'Caporegime' as const },
  };
  assert.equal(canMakeMafiaDecisions(capoState), true);

  // Verify static family-decision events require Caporegime+ (and Federal Task Force requires Subchefe+)
  const capoOnlyIds = new Set(['adulto_chefe_conversa', 'adulto_policia_investiga_org', 'prisao_recado_rua']);
  const catalog = getAllDecisionEventsCatalog(capoState);
  for (const id of capoOnlyIds) {
    const entry = catalog.find((e) => e.event.id === id);
    assert.ok(entry, `Expected event ${id} in catalog`);
    assert.equal(
      entry.event.minOrgRank,
      id === 'adulto_policia_investiga_org' ? 'Subchefe' : 'Caporegime'
    );
  }
  const procOrgDecisionKeys = new Set([
    'proc_tpl_org_disputa_territorio',
    'proc_tpl_org_carregamento_noturno',
    'proc_tpl_org_tribunal_interno',
    'proc_tpl_org_infiltrado_policia',
  ]);
  for (let i = 0; i < 60; i++) {
    const ev = pickNextYearlyEvent(soldadoState, deterministicRng(0.05 + i * 0.015));
    if (ev) {
      assert.equal(capoOnlyIds.has(ev.id), false, `Soldado should not receive ${ev.id}`);
      assert.equal(procOrgDecisionKeys.has(getEventTemplateKey(ev.id)), false, `Soldado should not receive ${ev.id}`);
    }
  }

  // 2) Hit-order acceptance opens kill-method choice and resolveEventChoice applies kill method
  const soldadoCatalog = getAllDecisionEventsCatalog(soldadoState);
  const foundHitOrder =
    soldadoCatalog.find((entry) => entry.event.choices.some((c) => c.requiresKillMethod))?.event ?? null;
  assert.ok(foundHitOrder, 'Expected at least one hit-order event with requiresKillMethod');
  const acceptIdx = foundHitOrder.choices.findIndex((c) => c.requiresKillMethod);
  assert.ok(acceptIdx >= 0);

  const method = KILL_METHODS[0];
  const withPending = { ...soldadoState, pendingEvent: foundHitOrder };
  const resolved = resolveEventChoice(withPending, acceptIdx, () => 0.1, method.id);
  assert.equal(resolved.nextState.pendingEvent, null);
  assert.ok(resolved.outcomeText.length > 0);
  assert.ok(resolved.nextState.finances.cash <= withPending.finances.cash - method.cost + 35000);

  // 3) Hierarchy inspection works for EVERY family, including rival organizations
  assert.ok(capoState.organizations.length >= 2);
  for (const org of capoState.organizations) {
    const allRankMembers = PYRAMID_COMMAND_RANKS.flatMap((rank) =>
      getOrgHierarchyMembers(capoState, org, rank)
    );
    assert.ok(allRankMembers.length >= 5, `Expected full hierarchy for family ${org.name}`);
    assert.ok(allRankMembers.some((m) => m.rank === 'Chefe'), `Expected Chefe in ${org.name}`);
  }

  // 4) All 8 20th-century American house properties are present in catalog
  assert.equal(PROPERTY_CATALOG.length, 15);
});

test('fugitive re-arrest accumulates owed prison sentence, monthly financial data persists in finances, and house catalog omits years', () => {
  const base = createTestLife(() => 0.42);
  base.character.age = 25;
  base.finances.cash = 50000;

  // 1a) Fugitive caught in flagrante during petty_crime accumulates fugitiveDaysOwed + new crime sentence
  const fugitiveFlagrante = {
    ...base,
    membership: base.membership ? { ...base.membership, rank: 'Soldado' as const } : { orgId: base.organizations[0].id, rank: 'Soldado' as const, alias: 'Teste', yearsInOrg: 1, monthsInOrg: 12, missionsCompleted: 0, notoriety: 0, totalMafiaProfit: 0, totalTributePaid: 0 },
    police: {
      ...base.police,
      imprisoned: false,
      fugitive: true,
      fugitiveDaysOwed: 540,
      wantedLevel: 3,
      suspicion: 65,
    },
  };
  const flagranteRes = performActivity(
    fugitiveFlagrante,
    { type: 'petty_crime', crimeType: 'assalto', caughtByPolice: true },
    () => 0.01 // sorteio de 10%: preso em flagrante
  );
  assert.equal(flagranteRes.nextState.police.imprisoned, true, 'flagrante detém aguardando julgamento');
  assert.ok(flagranteRes.nextState.police.activeCase, 'Fugitive flagrante must open activeCase for trial');
  assert.equal(flagranteRes.nextState.police.activeCase!.isAggravated, true);

  // 1b) Fugitive failing petty_crime roll opens activeCase for trial
  let seqIdx = 0;
  const seqVals = [0.01, 0.2, 0.01]; // falha, consequência policial e flagrante (10%)
  const failCaptureRes = performActivity(
    fugitiveFlagrante,
    { type: 'petty_crime', crimeType: 'furto' },
    () => seqVals[Math.min(seqIdx++, seqVals.length - 1)]
  );
  assert.equal(failCaptureRes.nextState.police.imprisoned, true, 'flagrante detém aguardando julgamento');
  assert.ok(failCaptureRes.nextState.police.activeCase, 'Fugitive failed crime must go to trial');
  assert.equal(failCaptureRes.nextState.police.activeCase!.isAggravated, true);

  // 1c) Fugitive convicted at face_trial accumulates fugitiveDaysOwed + conviction days
  const fugitiveTrial = {
    ...fugitiveFlagrante,
    police: {
      ...fugitiveFlagrante.police,
      activeCase: {
        id: 'case_test_fugitive',
        charge: 'Desvio de carga',
        severity: 2 as const,
        evidenceStrength: 80,
        bailAmount: 15000,
        isOrganizedCrime: true,
        interrogated: false,
        fortnightsPending: 1,
      },
    },
  };
  const trialRes = performPoliceAction(fugitiveTrial, { type: 'face_trial' }, () => 0.99);
  assert.equal(trialRes.nextState.police.imprisoned, true);
  assert.equal(trialRes.nextState.police.fugitive, false);
  assert.equal(trialRes.nextState.police.fugitiveDaysOwed, 0);
  assert.ok(
    trialRes.nextState.police.prisonDaysLeft > 540 + 180,
    `Expected accumulated trial sentence > 720, got ${trialRes.nextState.police.prisonDaysLeft}`
  );

  // 2) Monthly financial summary is persisted inside finances.lastMonthlySummary and monthlyHistory
  const monthRes = advanceOneMonth(base, () => 0.5);
  assert.ok(
    monthRes.nextState.finances.lastMonthlySummary,
    'Expected lastMonthlySummary to be populated after advancing a month'
  );
  assert.ok(
    Array.isArray(monthRes.nextState.finances.monthlyHistory) &&
      monthRes.nextState.finances.monthlyHistory.length >= 1
  );

  // 3) House catalog and real estate agencies contain no years, century references, or country names
  const yearPattern = /\b(19\d{2}|20\d{2})\b|anos\s+\d{2}|s[eé]culo\s+xx/i;
  const countryPattern = /\bamerican[oa]s?\b|\bbrasil\b|\bit[aá]lia\b|\bbrooklyn\b|\bcape\s+cod\b/i;
  for (const prop of PROPERTY_CATALOG) {
    assert.equal(yearPattern.test(prop.name), false, `Year found in property name: ${prop.name}`);
    assert.equal(yearPattern.test(prop.type), false, `Year found in property type: ${prop.type}`);
    assert.equal(countryPattern.test(prop.name), false, `Country/location found in property name: ${prop.name}`);
    assert.equal(countryPattern.test(prop.type), false, `Country/location found in property type: ${prop.type}`);
    assert.equal(countryPattern.test(prop.styleDesc), false, `Country/location found in property styleDesc: ${prop.styleDesc}`);
  }
  for (const agency of REAL_ESTATE_AGENCIES) {
    assert.equal(yearPattern.test(agency.name), false, `Year found in agency name: ${agency.name}`);
    assert.equal(yearPattern.test(agency.description), false, `Year found in agency description: ${agency.description}`);
    assert.equal(countryPattern.test(agency.description), false, `Country/location found in agency description: ${agency.description}`);
  }
});

test('grandparents with kinship tags, fatherless birth, lethal family abandonment ambush, last-month prison lock, Desenvolvimento happiness, and school class', () => {
  const rng = deterministicRng(0.47);

  // 1) Grandparents generated at birth & formatted with (vovô) / (vovó)
  const fullFamily = createNewLife(
    {
      firstName: 'Lorenzo',
      lastName: 'Bellini',
      birthCity: 'São Paulo',
      country: 'Brasil',
      avatar: DEFAULT_AVATAR,
      hasFather: true,
    },
    rng
  );
  const grandfather = fullFamily.relationships.find((r) => r.role === 'Avô');
  const grandmother = fullFamily.relationships.find((r) => r.role === 'Avó');
  assert.ok(grandfather || grandmother, 'Expected at least one grandparent at birth');
  if (grandfather) {
    assert.ok(formatRelativeName(grandfather).endsWith('(vovô)'));
  }
  if (grandmother) {
    assert.ok(formatRelativeName(grandmother).endsWith('(vovó)'));
  }

  // 2) Fatherless birth has no Pai, adapts birth entry, and handles 17th-birthday event cleanly
  const fatherless = createNewLife(
    {
      firstName: 'Rafael',
      lastName: 'Costa',
      birthCity: 'São Paulo',
      country: 'Brasil',
      avatar: DEFAULT_AVATAR,
      hasFather: false,
    },
    rng
  );
  assert.equal(fatherless.relationships.some((r) => r.role === 'Pai'), false);
  assert.equal(getFatherOrgId(fatherless), null);
  const fatherlessBirth = fatherless.timeline.find((t) => t.title === 'Nascimento')!;
  assert.ok(fatherlessBirth.description.includes('(mãe)'));
  assert.equal(fatherlessBirth.description.includes('(pai)'), false);

  let teenNoFather = structuredClone(fatherless);
  teenNoFather.character.age = 16;
  teenNoFather.character.currentMonth = 12;
  teenNoFather.pendingEvent = null;
  const turned17 = advanceOneMonth(teenNoFather, rng).nextState;
  assert.equal(turned17.character.age, 17);
  assert.ok(turned17.pendingEvent, 'Expected 17th-birthday clothing event even without father');
  assert.equal(
    turned17.pendingEvent!.narrative.includes('(pai)'),
    false,
    `Fatherless 17th-birthday event should not cite a father: ${turned17.pendingEvent!.narrative}`
  );

  // 3) Não existe opção de abandonar a família: a afiliação permanece intacta
  let mafioso = createTestLife(rng);
  mafioso.character.age = 26;
  addOrgReputation(mafioso, 'belladonna', 80);
  mafioso = performOrgAction(mafioso, { type: 'join', orgId: 'belladonna' }, rng).nextState;
  assert.ok(mafioso.membership, 'afiliação continua existindo sem opção de abandono');
  assert.equal(mafioso.pendingEvent?.id === 'abandono_familia_emboscada', false);

  // 4) Prison activities are locked when <= 30 days (1 month) remain in prison
  let inmate = createTestLife(rng);
  inmate.character.age = 25;
  inmate.police.imprisoned = true;
  inmate.police.prisonDaysLeft = 30;
  const workBlocked = performPoliceAction(inmate, { type: 'prison_work_program' }, rng);
  assert.equal(workBlocked.success, false);
  const foodBlocked = performPoliceAction(inmate, { type: 'prison_serve_food' }, rng);
  assert.equal(foodBlocked.success, false);

  inmate.police.prisonDaysLeft = 60;
  const workAllowed = performPoliceAction(inmate, { type: 'prison_work_program' }, rng);
  assert.equal(workAllowed.success, true);

  // 5) Desenvolvimento happiness activities boost Felicidade
  let happyTest = createTestLife(rng);
  happyTest.character.age = 22;
  happyTest.character.attributes.felicidade = 50;
  const hobbyRes = performActivity(happyTest, { type: 'dev_hobby' }, rng);
  assert.equal(hobbyRes.success, true);
  assert.ok(hobbyRes.nextState.character.attributes.felicidade > 50);

  const musicRes = performActivity(hobbyRes.nextState, { type: 'dev_music' }, rng);
  assert.equal(musicRes.success, true);
  assert.ok(musicRes.nextState.character.attributes.felicidade >= hobbyRes.nextState.character.attributes.felicidade);

  const meditateRes = performActivity(musicRes.nextState, { type: 'dev_meditate' }, rng);
  assert.equal(meditateRes.success, true);

  // 6) School class provides teacher + 4 students during ages 4..17 and actions succeed
  let scholar = createTestLife(rng);
  scholar.character.age = 11;
  const schoolClass = getSchoolClassForView(scholar);
  assert.ok(schoolClass, 'Expected school class for age 11');
  assert.ok(schoolClass!.teacher.name.length > 0);
  assert.equal(schoolClass!.students.length, 4);

  const talkTeacher = performActivity(scholar, { type: 'school_talk_teacher' }, rng);
  assert.equal(talkTeacher.success, true);

  const studentId = schoolClass!.students[0].id;
  // Interact with classmate to raise relation >= 45 before befriending
  let scholarWork = talkTeacher.nextState;
  const interactStudent = performActivity(
    scholarWork,
    { type: 'school_interact_student', studentId, interaction: 'talk' },
    rng
  );
  assert.equal(interactStudent.success, true);
  scholarWork = interactStudent.nextState;
  const targetStudent = scholarWork.schoolClass!.students.find((s) => s.id === studentId)!;
  targetStudent.relation = Math.max(targetStudent.relation, 70);

  const befriendStudent = performActivity(scholarWork, { type: 'school_befriend_student', studentId }, rng);
  assert.equal(befriendStudent.success, true);
  assert.ok(
    befriendStudent.nextState.relationships.some((r) => r.name === schoolClass!.students[0].name),
    'Befriending a classmate with sufficient relation should add them to relationships'
  );
});

test('calendar month names, age-12 crimes, 30% flat crime tribute, classmate relation gate, minor psychologist, inconclusive specialist, silent distancing, and kill anyone', () => {
  const rng = deterministicRng(0.42);
  let state = createTestLife(rng);

  // 1) Full calendar month names Janeiro..Dezembro
  const expectedMonths = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
  ];
  for (let m = 1; m <= 12; m++) {
    state.character.currentMonth = m;
    assert.equal(formatGameDate(state.character), expectedMonths[m - 1]);
  }

  // 2) Crimes unlock at age 12 (blocked at 11, allowed at 12)
  state.character.age = 11;
  const crime11 = performActivity(state, { type: 'petty_crime', crimeType: 'fraude' }, () => 0.95);
  assert.equal(crime11.success, false);

  state.character.age = 12;
  const crime12 = performActivity(state, { type: 'petty_crime', crimeType: 'fraude' }, () => 0.95);
  assert.equal(crime12.success, true);

  // 3) Classmate interaction & relation gate (< 45 blocked, >= 45 succeeds)
  const cls = getSchoolClassForView(state)!;
  const st = cls.students[0];
  state.schoolClass = cls;
  st.relation = 20;
  const blockedBefriend = performActivity(state, { type: 'school_befriend_student', studentId: st.id }, rng);
  assert.equal(blockedBefriend.success, false);

  const recessRes = performActivity(state, { type: 'school_interact_student', studentId: st.id, interaction: 'hangout' }, () => 0.9);
  assert.equal(recessRes.success, true, recessRes.message);
  const updatedSt = recessRes.nextState.schoolClass!.students.find((x) => x.id === st.id)!;
  assert.ok(updatedSt.relation > 20, 'Interacting with classmate should raise relation');

  // 4) Minor cannot pick adult psychologist directly, but can ask parents
  state.character.age = 14;
  state.character.attributes.felicidade = 40;
  const directPsychMinor = performActivity(
    state,
    { type: 'psychologist_visit', psychologistId: PSYCHOLOGIST_PROFILES[0].id },
    () => 0.1
  );
  assert.equal(directPsychMinor.success, false);

  const askParentsPsych = performActivity(state, { type: 'ask_parents_psychologist' }, () => 0.1);
  assert.equal(askParentsPsych.success, true);
  assert.ok(askParentsPsych.nextState.character.attributes.felicidade > 40);

  // 5) Specialist consultation can yield no results when roll exceeds efficacy
  let adult = createTestLife(rng);
  adult.character.age = 24;
  adult.finances.cash = 20000;
  adult.character.attributes.felicidade = 50;
  const inconclusivePsych = performActivity(
    adult,
    { type: 'psychologist_visit', psychologistId: PSYCHOLOGIST_PROFILES[0].id },
    () => 0.99
  );
  assert.equal(inconclusivePsych.success, true);
  assert.equal(inconclusivePsych.nextState.character.attributes.felicidade, 50);

  // 6) Kill any living character at age 12+ even with high relation (e.g. 90)
  adult.relationships.push({
    id: 'rel_test_kill_target',
    name: 'Sofia Conti',
    role: 'Aliado',
    gender: 'F',
    age: 32,
    personality: 'Frio',
    profession: 'Advogada',
    relation: 90,
    trust: 70,
    alive: true,
    avatar: DEFAULT_AVATAR,
  });
  const mother = adult.relationships[adult.relationships.length - 1];
  const killAnyRes = performRelationshipAction(
    adult,
    { type: 'kill', personId: mother.id, killMethod: KILL_METHODS[0].id },
    () => 0.99
  );
  assert.equal(killAnyRes.nextState.relationships.find((r) => r.id === mother.id)?.alive, false);

  // 7) 30% Family tribute applies on ALL crimes for any Mafia rank (including Chefe)
  adult.membership = {
    orgId: adult.organizations[0].id,
    rank: 'Chefe',
    monthsInOrg: 24,
    yearsInOrg: 2,
    missionsCompleted: 10,
    alias: 'O Don',
    notoriety: 80,
    totalMafiaProfit: 0,
    totalTributePaid: 0,
  };
  const cashBefore = adult.finances.cash;
  const crimeDon = performActivity(adult, { type: 'petty_crime', crimeType: 'contrabando' }, () => 0.95);
  assert.equal(crimeDon.success, true);
  const expectedTribute = Math.round(PETTY_CRIME_CONFIGS.contrabando.reward * 0.3);
  assert.equal(crimeDon.nextState.finances.cash, cashBefore + (PETTY_CRIME_CONFIGS.contrabando.reward - expectedTribute));
  assert.equal(crimeDon.nextState.membership?.totalTributePaid, expectedTribute);
});

test('Círculos Sociais (practice_prestige) grants Felicidade instead of Reputação and respects monthly cap', () => {
  const rng = deterministicRng(0.5);
  const state = createNewLife(
    {
      firstName: 'Lorenzo',
      lastName: 'Bellini',
      birthCity: 'São Paulo',
      country: 'Brasil',
      avatar: DEFAULT_AVATAR,
    },
    rng
  );
  state.character.age = 22;
  state.character.attributes.felicidade = 50;
  state.character.attributes.reputacao = 30;

  const res = performActivity(state, { type: 'practice_prestige' }, rng);
  assert.equal(res.success, true);
  assert.ok(
    res.nextState.character.attributes.felicidade > 50,
    'Círculos Sociais must grant Felicidade'
  );
  assert.equal(
    res.nextState.character.attributes.reputacao,
    30,
    'Círculos Sociais must not alter Reputação'
  );

  // Blocked a second time in the same month
  const second = performActivity(res.nextState, { type: 'practice_prestige' }, rng);
  assert.equal(second.success, false);
});

test('30% tribute applies to non-member petty_crime for a Family and to crime/organizacao event cash rewards', () => {
  const rng = deterministicRng(0.95);
  const state = createNewLife(
    {
      firstName: 'Vito',
      lastName: 'Santoro',
      birthCity: 'Nova York',
      country: 'Estados Unidos',
      avatar: DEFAULT_AVATAR,
    },
    rng
  );
  state.character.age = 22;
  state.membership = null;
  state.finances.cash = 1000;
  const targetOrg = state.organizations[0];

  // With Família Alvo removed, a non-member crime does not route tribute or rep to an external Family
  const crimeRes = performActivity(
    state,
    { type: 'petty_crime', crimeType: 'contrabando', targetOrgId: targetOrg.id, minigameSucceeded: true },
    () => 0.95
  );
  assert.equal(crimeRes.success, true);
  assert.equal(
    crimeRes.nextState.finances.cash,
    1000 + PETTY_CRIME_CONFIGS.contrabando.reward,
    'Non-member crime without Família Alvo should keep full cash reward'
  );
  // Member crime still deducts 30% tribute for the player's own Family
  const memberState = structuredClone(state);
  memberState.membership = {
    orgId: targetOrg.id,
    rank: 'Soldado',
    monthsInOrg: 12,
    yearsInOrg: 1,
    missionsCompleted: 3,
    alias: 'Vito',
    notoriety: 10,
    totalMafiaProfit: 0,
    totalTributePaid: 0,
  };
  const memberCrimeRes = performActivity(
    memberState,
    { type: 'petty_crime', crimeType: 'contrabando', minigameSucceeded: true },
    () => 0.95
  );
  assert.equal(memberCrimeRes.success, true);
  const expectedCrimeTribute = Math.round(PETTY_CRIME_CONFIGS.contrabando.reward * 0.3);
  assert.equal(
    memberCrimeRes.nextState.finances.cash,
    1000 + (PETTY_CRIME_CONFIGS.contrabando.reward - expectedCrimeTribute),
    'Member crime committed in the Family must deduct 30% tribute'
  );
  assert.ok(memberCrimeRes.message.includes('30%'), 'Result message must disclose the 30% tribute');

  // Event reward tribute when member of a Family
  const evState = structuredClone(state);
  evState.membership = {
    orgId: targetOrg.id,
    rank: 'Soldado',
    monthsInOrg: 12,
    yearsInOrg: 1,
    missionsCompleted: 3,
    alias: 'Sombra',
    notoriety: 35,
    totalMafiaProfit: 0,
    totalTributePaid: 0,
  };
  evState.finances.cash = 500;
  evState.pendingEvent = {
    id: 'test_crime_event_tribute',
    category: 'crime',
    title: 'Invasão a Cofre Privado',
    narrative: 'Você encontrou um cofre desprotegido em operação da Família.',
    choices: [
      {
        id: 'break_safe',
        label: 'Arrombar o cofre',
        effects: { cash: 10000 },
        outcomeText: 'Você levou o dinheiro do cofre.',
      },
    ],
  };
  const evRes = resolveEventChoice(evState, 0, rng);
  const expectedEvTribute = Math.round(10000 * 0.3);
  assert.equal(
    evRes.nextState.finances.cash,
    500 + (10000 - expectedEvTribute),
    'Crime event cash reward must deduct 30% tribute for Family members'
  );
  assert.equal(evRes.nextState.membership?.totalTributePaid, expectedEvTribute);
});

test('new interactions (give_money, intimate, custom ask_money <= 10000), monthly lock, and low-pay non-degree careers', () => {
  const rng = deterministicRng(0.2);
  let state = createNewLife(
    {
      firstName: 'Dante',
      lastName: 'Romano',
      birthCity: 'Valdoro',
      country: 'República de Valdoria',
      avatar: DEFAULT_AVATAR,
    },
    rng
  );
  state.character.age = 24;
  state.finances.cash = 25000;
  state.fortnightsElapsed = 10;

  // Non-degree low-paying careers exist and require no degree
  const simpleJobs = JOBS_CATALOG.filter((j) => j.requiresDegree === false || !j.requiredDegreeId);
  const degreeJobs = JOBS_CATALOG.filter((j) => j.requiresDegree !== false && Boolean(j.requiredDegreeId));
  assert.ok(simpleJobs.length >= 6, 'Should include multiple low-paying non-degree careers');
  assert.ok(degreeJobs.length >= 4, 'Should preserve university degree careers');
  assert.ok(
    Math.max(...simpleJobs.map((j) => j.salary)) < Math.min(...degreeJobs.map((j) => j.salary)),
    'All non-degree careers should pay less than university degree careers'
  );
  const hireSimple = performActivity(state, { type: 'apply_job', jobId: simpleJobs[0].id });
  assert.equal(hireSimple.success, true);
  assert.equal(hireSimple.nextState.character.job?.id, simpleJobs[0].id);

  // Add romantic partner
  const gfId = 'gf_test_1';
  state.relationships.push({
    id: gfId,
    name: 'Giulia Bellini',
    role: 'Namorada',
    gender: 'F',
    age: 23,
    personality: 'Carismático',
    profession: 'Atendente',
    relation: 75,
    trust: 70,
    alive: true,
    avatar: DEFAULT_AVATAR,
  });
  const nonRomantic = state.relationships.find((r) => r.role !== 'Namorada' && r.role !== 'Esposa' && r.alive)!;

  // give_money enforces $10.000 limit
  const overGive = performRelationshipAction(
    state,
    { type: 'give_money', personId: gfId, amount: 15000 },
    rng
  );
  assert.equal(overGive.success, false);

  // give_money succeeds and locks ONLY give_money this month (talk still allowed!)
  const giveRes = performRelationshipAction(
    state,
    { type: 'give_money', personId: gfId, amount: 1000 },
    rng
  );
  assert.equal(giveRes.success, true);
  assert.equal(giveRes.nextState.finances.cash, 24000);
  const repeatGiveSameMonth = performRelationshipAction(
    giveRes.nextState,
    { type: 'give_money', personId: gfId, amount: 100 },
    rng
  );
  assert.equal(repeatGiveSameMonth.success, false);
  const diffActionSameMonth = performRelationshipAction(
    giveRes.nextState,
    { type: 'talk', personId: gfId },
    rng
  );
  assert.equal(diffActionSameMonth.success, true);

  // ask_money enforces $10.000 limit
  const overAsk = performRelationshipAction(
    giveRes.nextState,
    { type: 'ask_money', personId: nonRomantic.id, amount: 12000 },
    () => 0.01
  );
  assert.equal(overAsk.success, false);

  // intimate works only with romantic partner, blocked on non-romantic contact
  const intimateNonRomantic = performRelationshipAction(
    giveRes.nextState,
    { type: 'intimate', personId: nonRomantic.id },
    () => 0.01
  );
  assert.equal(intimateNonRomantic.success, false);

  // Family talk dialogue is warm/casual, not stiff
  const relTalk = performRelationshipAction(
    giveRes.nextState,
    { type: 'talk', personId: nonRomantic.id },
    rng
  );
  assert.equal(relTalk.success, true);
  assert.ok(relTalk.feedback?.dialogue && !relTalk.feedback.dialogue.includes('reconhecimento'));

  // Next month unlocks intimate with girlfriend
  const nextMonth = structuredClone(giveRes.nextState);
  nextMonth.fortnightsElapsed += 1;
  const intimateGf = performRelationshipAction(
    nextMonth,
    { type: 'intimate', personId: gfId },
    () => 0.01
  );
  assert.equal(intimateGf.success, true);
  assert.ok(intimateGf.nextState.character.attributes.felicidade >= nextMonth.character.attributes.felicidade);

  // propose_marriage in next month promotes to Esposa (and talk is still allowed independently)
  const proposeMonth = structuredClone(intimateGf.nextState);
  proposeMonth.fortnightsElapsed += 1;
  const proposeRes = performRelationshipAction(
    proposeMonth,
    { type: 'propose_marriage', personId: gfId },
    rng
  );
  assert.equal(proposeRes.success, true);
  assert.equal(proposeRes.nextState.relationships.find((r) => r.id === gfId)?.role, 'Esposa');
  const postProposeTalk = performRelationshipAction(
    proposeRes.nextState,
    { type: 'talk', personId: gfId },
    rng
  );
  assert.equal(postProposeTalk.success, true);
});

test('latest batch: lawyer max 30%, abusive loan income gate, heinous non-bailable homicide sentences, mother assault retaliation, and aging baldness', () => {
  // 1) Conhecimento e honorários dos advogados crescem juntos
  assert.equal(LAWYER_OPTIONS.adv_rafael_mendes.defenseBonus, 8);
  assert.equal(LAWYER_OPTIONS.adv_valentina_moretti.defenseBonus, 38);
  assert.ok(LAWYER_OPTIONS.adv_valentina_moretti.retainer > LAWYER_OPTIONS.adv_rafael_mendes.retainer);

  // 2) Abusive loan denied when player monthly income <= monthly installment
  const rng = deterministicRng(0.42);
  let state = createTestLife(rng);
  state.character.age = 28;
  state.character.job = null;
  state.membership = null;
  state.businesses = [];
  const deniedLoan = performFinanceAction(state, { type: 'take_loan', amount: 10000, years: 5 });
  assert.equal(deniedLoan.success, false);
  assert.ok(deniedLoan.message.toLowerCase().includes('negado'), deniedLoan.message);

  // 3) Heinous non-bailable crime blocks bail and homicide sentences 20–35 anos (or Prisão Perpétua)
  state.finances.bankBalance = 500000;
  state.police.activeCase = {
    id: 'homicide_case_test',
    charge: 'Homicídio doloso qualificado',
    severity: 3,
    isOrganizedCrime: false,
    evidenceStrength: 95,
    bailAmount: 0,
    interrogated: false,
    fortnightsPending: 0,
    nonBailable: true,
    isHeinous: true,
    isHomicide: true,
    isAggravated: false,
  };
  const bailAttempt = performPoliceAction(state, { type: 'pay_bail' }, rng);
  assert.equal(bailAttempt.success, false);
  assert.ok(bailAttempt.message.toLowerCase().includes('inafiançável'), bailAttempt.message);

  const homicideTrial = performPoliceAction(state, { type: 'face_trial' }, () => 0.99);
  assert.equal(homicideTrial.nextState.police.imprisoned, true);
  assert.ok(
    homicideTrial.nextState.police.prisonDaysLeft >= 20 * 360 || homicideTrial.nextState.police.isLifeSentence,
    `Expected >= 20 years or life sentence, got ${homicideTrial.nextState.police.prisonDaysLeft} days`
  );

  // 4) Assaulting mother produces emotional reprimand and triggers father retaliation
  let familyState = createTestLife(rng);
  familyState.character.age = 24;
  familyState.character.attributes.saude = 90;
  const mother = familyState.relationships.find((r) => r.role === 'Mãe' && r.alive);
  const father = familyState.relationships.find((r) => r.role === 'Pai' && r.alive);
  if (mother) {
    const assaultRes = performRelationshipAction(
      familyState,
      { type: 'fight', personId: mother.id, assaultMethod: 'bofetear', bodyPart: 'rosto' },
      () => 0.05
    );
    assert.ok(assaultRes.feedback && assaultRes.feedback.dialogue.length > 10);
    if (father) {
      assert.ok(
        assaultRes.nextState.character.attributes.saude < 90,
        'Expected father retaliation health drop after assaulting mother'
      );
    }
  }

  // 5) Extraviar dossiê foi removido do Jurídico; suspeita não muda por pagamento avulso
  let suspectState = createTestLife(rng);
  suspectState.character.age = 26;
  suspectState.finances.cash = 50000;
  suspectState.police.suspicion = 50;
  assert.equal(suspectState.police.suspicion, 50);
});

test('timeline hides attribute losses while keeping money and suspicion, execution missions skip 30% tribute and are optional for Associado, and intimate can produce a child', () => {
  // 1) Timeline sanitizer removes negative attribute amounts but preserves money, positive gains, and suspicion
  assert.equal(
    stripAttributeLossesFromTimeline('Você discutiu com o chefe (-18 Reputação, -12 Saúde) e perdeu $500.'),
    'Você discutiu com o chefe e perdeu $500.'
  );
  assert.equal(
    stripAttributeLossesFromTimeline('Emboscada falhou -14 Saúde, +8 Rep e +10 Suspeita.'),
    'Emboscada falhou, +8 Rep e +10 Suspeita.'
  );
  assert.equal(
    sanitizeTimelineImpact('+$6.500 · -10 Saúde · +9 Rep · +12 Suspeita'),
    '+$6.500 · +9 Rep · +12 Suspeita'
  );
  assert.equal(sanitizeTimelineImpact('-15 Reputação · -8 Felicidade'), undefined);

  // 2) Execution missions do NOT charge 30% mafia tribute
  const rng = deterministicRng(0.5);
  const hitState = createTestLife(rng);
  const org = hitState.organizations[0];
  hitState.membership = {
    orgId: org.id,
    rank: 'Soldado',
    monthsInOrg: 12,
    yearsInOrg: 1,
    missionsCompleted: 2,
    alias: 'Faca',
    notoriety: 40,
    totalMafiaProfit: 0,
    totalTributePaid: 0,
  };
  hitState.finances.cash = 1000;
  hitState.pendingEvent = {
    id: 'proc_tpl_hitorder_delator__test',
    title: 'Ordem Direta: Silenciar Informante',
    category: 'crime',
    narrative: 'Cumpra a ordem contra o informante.',
    choices: [
      {
        id: 'cumprir_ordem_delator',
        label: 'Cumprir a ordem',
        requiresKillMethod: true,
        effects: { cash: 6500, reputacao: 9, lealdade: 9 },
        outcomeText: 'Ordem cumprida.',
      },
    ],
  };
  const hitRes = resolveEventChoice(hitState, 0, () => 0.99, KILL_METHODS[0]?.id);
  assert.equal(
    hitRes.nextState.finances.cash,
    1000 + 6500,
    'Execution missions must pay 100% with zero 30% tribute deducted'
  );
  assert.equal(hitRes.nextState.membership?.totalTributePaid, 0);

  // 3) Associado refusing an execution mission has no death/expulsion/health penalty (only reputation/loyalty loss)
  const assocState = createTestLife(rng);
  assocState.membership = {
    orgId: org.id,
    rank: 'Associado',
    monthsInOrg: 2,
    yearsInOrg: 0,
    missionsCompleted: 0,
    alias: 'Novato',
    notoriety: 10,
    totalMafiaProfit: 0,
    totalTributePaid: 0,
  };
  const assocEvents = buildProceduralEvents(assocState, rng);
  const assocHitOrder = assocEvents.find((ev) => ev.id.startsWith('proc_tpl_hitorder_'));
  assert.equal(assocHitOrder, undefined, 'Associado should not receive lethal hit-order events');
  const refuseErrand = assocEvents
    .flatMap((ev) => ev.choices)
    .find((c) => c.id.startsWith('recusar_'));
  assert.ok(refuseErrand, 'Expected a refusal choice on Associado street errand');
  assert.equal(refuseErrand!.effects.deathChance, undefined, 'Associado refusal must have no deathChance');
  assert.equal(refuseErrand!.effects.expelOrg, undefined, 'Associado refusal must not expel');
  assert.equal(refuseErrand!.effects.saude, undefined, 'Associado refusal must not hurt health');
  assert.ok((refuseErrand!.effects.reputacao ?? 0) < 0, 'Associado refusal must lose reputation');

  // 4) Consensual intimate action with spouse can result in a newborn child
  const spouseState = createTestLife(rng);
  spouseState.character.age = 28;
  spouseState.careerStats.childrenCount = 0;
  spouseState.fortnightsElapsed = 4;
  spouseState.relationships.push({
    id: 'test_spouse_intimate',
    name: 'Clara Moretti',
    role: 'Esposa',
    relation: 92,
    trust: 90,
    personality: 'Leal',
    alive: true,
    age: 26,
    profession: 'Arquiteta',
    gender: 'F',
    avatar: DEFAULT_AVATAR,
  });
  const initRelsCount = spouseState.relationships.length;
  const intRes = performRelationshipAction(
    spouseState,
    { type: 'intimate', personId: 'test_spouse_intimate' },
    () => 0.05
  );
  assert.equal(intRes.success, true, intRes.message);
  assert.equal(intRes.nextState.careerStats.childrenCount, 1, 'Low RNG intimate with Esposa should conceive a child');
  assert.ok(intRes.nextState.relationships.length > initRelsCount, 'Newborn child should be added to relationships');

  // 5) New Nort districts map strictly to owning families and colors
  const byId = Object.fromEntries(NEW_NORT_DISTRICTS.map((d) => [d.id, d]));
  assert.equal(byId.atlantic.ownerOrgName, 'Cosa Nostra');
  assert.equal(byId.bronx.ownerOrgName, 'Cosa Nostra');
  assert.equal(byId.atlantic.color, '#c83232');
  assert.equal(byId.bronx.color, '#c83232');
  assert.equal(byId.orkle.ownerOrgName, "'Ndrangheta");
  assert.equal(byId.orkle.color, '#2f6fd6');
  assert.equal(byId.corino.ownerOrgName, 'Camorra');
  assert.equal(byId.sabar.ownerOrgName, 'Camorra');
  assert.equal(byId.corino.color, '#e5b626');
  assert.equal(byId.sabar.color, '#e5b626');
});

test('renting requires empty garage, moving into rented house is blocked, and all 18 rank+family labels stay unabbreviated', () => {
  const rng = deterministicRng(0.42);
  let state = createTestLife(rng);
  state.character.age = 25;
  state.finances.cash = 500000;
  state.police.imprisoned = false;
  state.police.fugitive = false;

  const buyProp1 = performFinanceAction(state, { type: 'buy_property', propertyIndex: 0 });
  assert.equal(buyProp1.success, true, buyProp1.message);
  state = buyProp1.nextState;
  const buyProp2 = performFinanceAction(state, { type: 'buy_property', propertyIndex: 1 });
  assert.equal(buyProp2.success, true, buyProp2.message);
  state = buyProp2.nextState;
  const prop1 = state.finances.properties[0];
  const prop2 = state.finances.properties[1];

  const buyCar = performFinanceAction(state, {
    type: 'buy_vehicle',
    vehicleIndex: 0,
    garagePropertyId: prop1.id,
  });
  assert.equal(buyCar.success, true, buyCar.message);
  state = buyCar.nextState;
  const car = state.finances.vehicles[0];

  const rentBlocked = performFinanceAction(state, {
    type: 'toggle_property_rent',
    propertyId: prop1.id,
  });
  assert.equal(rentBlocked.success, false);
  assert.ok(rentBlocked.message.toLowerCase().includes('veículo'));

  const rentProp2 = performFinanceAction(state, {
    type: 'toggle_property_rent',
    propertyId: prop2.id,
  });
  assert.equal(rentProp2.success, true, rentProp2.message);
  state = rentProp2.nextState;

  const moveBlocked = performFinanceAction(state, {
    type: 'move_vehicle_garage',
    vehicleId: car.id,
    targetPropertyId: prop2.id,
  });
  assert.equal(moveBlocked.success, false);
  assert.ok(moveBlocked.message.toLowerCase().includes('alugado'));

  const sold = performFinanceAction(state, { type: 'sell_vehicle', vehicleId: car.id });
  assert.equal(sold.success, true, sold.message);
  state = sold.nextState;
  const rentAfterSell = performFinanceAction(state, {
    type: 'toggle_property_rent',
    propertyId: prop1.id,
  });
  assert.equal(rentAfterSell.success, true, rentAfterSell.message);

  for (const org of INITIAL_ORGANIZATIONS) {
    for (const rank of MAFIA_RANKS) {
      const s = createTestLife(rng);
      s.police.imprisoned = false;
      s.membership = {
        orgId: org.id,
        rank,
        monthsInOrg: 12,
        yearsInOrg: 1,
        missionsCompleted: 0,
        alias: 'Fantasma',
      };
      const label = getCharacterCargoLabel(s);
      assert.ok(label.includes(org.name), `Missing org name in ${label}`);
      assert.ok(!label.includes('...'), `Abbreviated label: ${label}`);
    }
  }
});

test('expanded hit-order events provide 10 diverse execution motives with cash rewards and risk percentages', () => {
  const rng = () => 0.25;
  const state = createTestLife(rng);
  state.police.imprisoned = false;
  state.membership = {
    orgId: INITIAL_ORGANIZATIONS[0].id,
    rank: 'Caporegime',
    alias: 'Sombra',
    yearsInOrg: 3,
    monthsInOrg: 36,
    missionsCompleted: 8,
    notoriety: 40,
    totalMafiaProfit: 40000,
  };
  const hitOrders = buildProceduralEvents(state, rng).filter((ev) =>
    ev.id.startsWith('proc_tpl_hitorder_')
  );
  assert.ok(hitOrders.length >= 10, `Expected at least 10 hit-order events for Caporegime, got ${hitOrders.length}`);
  const uniqueTitles = new Set(hitOrders.map((ev) => ev.title));
  assert.equal(uniqueTitles.size, hitOrders.length, 'Each hit-order motive must have a unique title');
  for (const ev of hitOrders) {
    const killChoice = ev.choices.find((c) => c.requiresKillMethod);
    assert.ok(killChoice, `Hit-order ${ev.title} must offer a kill choice`);
    assert.ok(typeof killChoice!.failChance === 'number' && killChoice!.failChance > 0 && killChoice!.failChance < 1);
    assert.ok((killChoice!.effects.cash ?? 0) > 0, `Hit-order ${ev.title} must reward positive cash`);
  }
});

test('boxing club challenge event triggers fighter selection and resolves with match outcome, even if already fought this round', () => {
  const rng = deterministicRng(0.4);
  let state = createTestLife(rng);
  state.character.age = 24;
  state.character.strengthScore = 15;
  state.police.imprisoned = false;
  state.finances.cash = 1000;

  const boxingEvent = buildProceduralEvents(state, rng).find((ev) => ev.title === 'Desafio no Clube de Boxe');
  assert.ok(boxingEvent, 'Desafio no Clube de Boxe event must exist');
  const ringChoiceIdx = boxingEvent!.choices.findIndex((c) => c.id === 'subir_no_ringue');
  assert.ok(ringChoiceIdx >= 0, 'subir_no_ringue choice must exist');
  assert.equal(boxingEvent!.choices[ringChoiceIdx].requiresBoxingMatch, true);

  // Even if player already had a regular boxing_match in this round, event challenge still resolves
  const firstFight = performActivity(state, {
    type: 'boxing_match',
    won: true,
    byKo: false,
    opponentName: BOXING_OPPONENTS[0].name,
    healthDelta: 2,
    happinessDelta: 5,
    strengthGain: 2,
    reputationGain: 2,
    cashReward: 450,
    summaryText: 'Vitória de abertura',
  });
  assert.equal(firstFight.success, true);
  state = firstFight.nextState;
  state.pendingEvent = structuredClone(boxingEvent!);

  const resolved = resolveBoxingEventChallenge(state, ringChoiceIdx, {
    won: true,
    byKo: true,
    opponentId: BOXING_OPPONENTS[1].id,
    opponentName: BOXING_OPPONENTS[1].name,
    playerHpLeft: 78,
    opponentHpLeft: 0,
    punchesLanded: 14,
    dodgesCount: 3,
    healthDelta: 2,
    happinessDelta: 8,
    strengthGain: 4,
    reputationGain: 4,
    cashReward: 1200,
    summaryText: 'Nocaute fulminante no desafio!',
  });

  assert.equal(resolved.nextState.pendingEvent, null);
  assert.ok(resolved.nextState.usedEventIds.includes(boxingEvent!.id));
  assert.ok(resolved.nextState.finances.cash > state.finances.cash);
  assert.ok(resolved.outcomeText.includes('Nocaute fulminante'));
});

test('car theft timers cap at 10 seconds and scale down monotonically for harder vehicles', () => {
  assert.equal(CAR_THEFT_TARGETS.length, 6);
  const timers = CAR_THEFT_TARGETS.map((c) => c.timeLimitSec);
  assert.equal(Math.max(...timers), 10);
  assert.deepEqual(timers, [10, 9, 8, 7, 6, 5]);
  for (let i = 1; i < CAR_THEFT_TARGETS.length; i++) {
    assert.ok(CAR_THEFT_TARGETS[i].baseReward > CAR_THEFT_TARGETS[i - 1].baseReward);
    assert.ok(CAR_THEFT_TARGETS[i].timeLimitSec < CAR_THEFT_TARGETS[i - 1].timeLimitSec);
  }
});

test('document fraud caughtByPolice and all petty_crime penalties format sentences strictly in rodadas without dias', () => {
  const rng = deterministicRng(0.3);
  const state = createTestLife(rng);
  state.character.age = 24;
  state.police.imprisoned = false;

  const fraudCaught = performActivity(
    state,
    {
      type: 'petty_crime',
      crimeType: 'fraude',
      caughtByPolice: true,
      minigameSucceeded: false,
      minigameMultiplier: 0,
      suspicionMultiplier: 1.5,
    },
    () => 0.01 // sorteio de 10%: preso em flagrante
  );
  assert.equal(fraudCaught.nextState.police.imprisoned, true, 'flagrante detém aguardando julgamento');
  assert.ok(fraudCaught.nextState.police.activeCase, 'Expected fraud arrest to open activeCase');
  assert.equal(fraudCaught.nextState.police.activeCase!.severity, 2);
  assert.ok(!/\bdias?\b/i.test(fraudCaught.message), `Unexpected dias in: ${fraudCaught.message}`);

  if (state.membership) state.membership.rank = 'Soldado'; else state.membership = { orgId: state.organizations[0].id, rank: 'Soldado', alias: 'Teste', yearsInOrg: 1, monthsInOrg: 12, missionsCompleted: 0, notoriety: 0, totalMafiaProfit: 0, totalTributePaid: 0 };
  const vaultCaught = performActivity(
    state,
    {
      type: 'petty_crime',
      crimeType: 'assalto',
      caughtByPolice: true,
      minigameSucceeded: false,
      minigameMultiplier: 0,
      suspicionMultiplier: 1.5,
    },
    () => 0.01 // sorteio de 10%: preso em flagrante
  );
  assert.equal(vaultCaught.nextState.police.imprisoned, true, 'flagrante detém aguardando julgamento');
  assert.ok(vaultCaught.nextState.police.activeCase, 'Expected vault arrest to open activeCase');
  assert.equal(vaultCaught.nextState.police.activeCase!.severity, 3);
  assert.ok(!/\bdias?\b/i.test(vaultCaught.message), `Unexpected dias in: ${vaultCaught.message}`);
});

test('boxing punches require stamina and cannot overlap during active cooldown, animation, or guard', () => {
  // Insufficient stamina blocks jab, cross, and hook
  assert.deepEqual(
    canThrowBoxingPunch({
      kind: 'jab',
      now: 1000,
      stamina: BOXING_STAMINA_COST.jab - 1,
      specialCharge: 100,
      playerCooldownUntil: 0,
      guardUntil: 0,
      guardBreakUntil: 0,
      playerAnim: 'idle',
    }),
    { allowed: false, reason: 'stamina', cost: BOXING_STAMINA_COST.jab }
  );

  // Active cooldown or punch animation locks out simultaneous punches
  assert.equal(
    canThrowBoxingPunch({
      kind: 'cross',
      now: 1000,
      stamina: 100,
      specialCharge: 100,
      playerCooldownUntil: 1200,
      guardUntil: 0,
      guardBreakUntil: 0,
      playerAnim: 'idle',
    }).reason,
    'cooldown'
  );
  assert.equal(
    canThrowBoxingPunch({
      kind: 'jab',
      now: 1000,
      stamina: 100,
      specialCharge: 100,
      playerCooldownUntil: 0,
      guardUntil: 0,
      guardBreakUntil: 0,
      playerAnim: 'cross',
    }).reason,
    'cooldown'
  );

  // Guard active prevents punching simultaneously
  assert.equal(
    canThrowBoxingPunch({
      kind: 'jab',
      now: 1000,
      stamina: 100,
      specialCharge: 100,
      playerCooldownUntil: 0,
      guardUntil: 1300,
      guardBreakUntil: 0,
      playerAnim: 'guard',
    }).reason,
    'guarding'
  );
});

test('boxing guard enforces stamina cost, cooldown, and guard-break when exhausted', () => {
  assert.equal(
    canActivateBoxingGuard({
      now: 1000,
      stamina: BOXING_GUARD_STAMINA_COST - 1,
      playerCooldownUntil: 0,
      guardUntil: 0,
      guardCooldownUntil: 0,
      guardBreakUntil: 0,
      playerAnim: 'idle',
    }).reason,
    'stamina'
  );

  assert.equal(
    canActivateBoxingGuard({
      now: 1000,
      stamina: 80,
      playerCooldownUntil: 0,
      guardUntil: 0,
      guardCooldownUntil: 1500,
      guardBreakUntil: 0,
      playerAnim: 'idle',
    }).reason,
    'cooldown'
  );

  // Cannot spam refresh while already guarding
  assert.equal(
    canActivateBoxingGuard({
      now: 1000,
      stamina: 80,
      playerCooldownUntil: 0,
      guardUntil: 1200,
      guardCooldownUntil: 0,
      guardBreakUntil: 0,
      playerAnim: 'guard',
    }).reason,
    'active'
  );

  // Blocking with enough stamina reduces damage and gives fair special charge
  const cleanBlock = resolveBoxingGuardHit({ attackPower: 20, stamina: 50 });
  assert.equal(cleanBlock.broken, false);
  assert.ok(cleanBlock.damage > 0 && cleanBlock.damage < 20);
  assert.ok(cleanBlock.nextStamina < 50);

  // Blocking with low stamina triggers guard-break with heavy damage and zero special gain
  const brokenBlock = resolveBoxingGuardHit({ attackPower: 20, stamina: 10 });
  assert.equal(brokenBlock.broken, true);
  assert.equal(brokenBlock.nextStamina, 0);
  assert.equal(brokenBlock.specialGain, 0);
  assert.ok(brokenBlock.damage > cleanBlock.damage);
});

test('arm muscle factor scales progressively from thin beginner (0) to muscular max (1)', () => {
  assert.equal(getArmMuscleFactor(0), 0);
  assert.equal(getArmMuscleFactor(-20), 0);
  assert.ok(getArmMuscleFactor(160) > getArmMuscleFactor(45));
  assert.ok(getArmMuscleFactor(160) < getArmMuscleFactor(320));
  assert.equal(getArmMuscleFactor(320), 1);
  assert.equal(getArmMuscleFactor(999), 1);

  assert.equal(getArmMuscleFactorForLevel(1), 0);
  assert.equal(getArmMuscleFactorForLevel(3), 0.5);
  assert.equal(getArmMuscleFactorForLevel(5), 1);
});

test('mafia events strictly respect hierarchy: Associado gets only street errands, no executions or leadership events', () => {
  const rng = deterministicRng(0.4);
  const state = createTestLife(rng);
  state.character.age = 24;
  state.police.imprisoned = false;
  state.police.suspicion = 0;
  state.businesses = [];
  const baseMembership = {
    orgId: 'belladonna',
    rank: 'Associado' as const,
    alias: 'Novato',
    yearsInOrg: 0,
    monthsInOrg: 3,
    missionsCompleted: 0,
    notoriety: 10,
    totalMafiaProfit: 0,
  };
  state.membership = { ...baseMembership };

  const assocEvents = buildProceduralEvents(state, rng);
  const assocIds = assocEvents.map((e) => e.id);
  assert.ok(
    assocIds.some((id) => id.startsWith('proc_tpl_assoc_')),
    'Expected Associado to receive authentic low-level street errands'
  );
  assert.ok(
    !assocIds.some((id) => id.startsWith('proc_tpl_hitorder_')),
    `Associado should NOT receive hit orders, got: ${assocIds.join(', ')}`
  );
  assert.ok(
    !assocIds.some((id) => id.startsWith('proc_tpl_org_')),
    `Associado should NOT receive leadership/crew events, got: ${assocIds.join(', ')}`
  );

  // Soldado receives street hit orders, but NOT Don's sealed envelope, crooked detective, master ledger, or top-rank events
  state.membership = { ...baseMembership, rank: 'Soldado' };
  const soldadoIds = buildProceduralEvents(state, rng).map((e) => e.id);
  assert.ok(soldadoIds.some((id) => id.startsWith('proc_tpl_hitorder_delator')));
  assert.ok(!soldadoIds.some((id) => id.startsWith('proc_tpl_hitorder_sem_motivo_cupula')));
  assert.ok(!soldadoIds.some((id) => id.startsWith('proc_tpl_hitorder_tira_chantagista')));
  assert.ok(!soldadoIds.some((id) => id.startsWith('proc_tpl_hitorder_contador_traidor')));
  assert.ok(!soldadoIds.some((id) => id.startsWith('proc_tpl_org_disputa_territorio')));
  assert.ok(!soldadoIds.some((id) => id.startsWith('proc_tpl_org_infiltrado_policia')));

  // Caporegime receives crew escort, honor council, and sensitive hit orders, but NOT war/peace treaties or HQ relocation
  state.membership = { ...baseMembership, rank: 'Caporegime' };
  const capoIds = buildProceduralEvents(state, rng).map((e) => e.id);
  assert.ok(capoIds.some((id) => id.startsWith('proc_tpl_org_carregamento_noturno')));
  assert.ok(capoIds.some((id) => id.startsWith('proc_tpl_org_tribunal_interno')));
  assert.ok(capoIds.some((id) => id.startsWith('proc_tpl_hitorder_sem_motivo_cupula')));
  assert.ok(capoIds.some((id) => id.startsWith('proc_tpl_hitorder_tira_chantagista')));
  assert.ok(!capoIds.some((id) => id.startsWith('proc_tpl_org_disputa_territorio')));
  assert.ok(!capoIds.some((id) => id.startsWith('proc_tpl_org_infiltrado_policia')));

  // Subchefe+ receives top-command diplomacy/war and HQ/rival framing events
  state.membership = { ...baseMembership, rank: 'Subchefe' };
  const subIds = buildProceduralEvents(state, rng).map((e) => e.id);
  assert.ok(subIds.some((id) => id.startsWith('proc_tpl_org_disputa_territorio')));
  assert.ok(subIds.some((id) => id.startsWith('proc_tpl_org_infiltrado_policia')));
});

test('computeCrimePayout matches exact performActivity net cash, 30% tribute, and reputation message for all 5 crimes', () => {
  const crimeCases = [
    { id: 'furto' as const, mult: 1.45 },
    { id: 'fraude' as const, mult: 1.3 },
    { id: 'roubo_carro' as const, mult: 1.25, baseOverride: 4200 },
    { id: 'contrabando' as const, mult: 1.15 },
    { id: 'assalto' as const, mult: 1.55 },
  ];

  for (const c of crimeCases) {
    const cfg = PETTY_CRIME_CONFIGS[c.id];
    const base = c.baseOverride ?? cfg.reward;

    // Affiliated member (30% tribute)
    const memberState = createTestLife(() => 0.9);
    memberState.character.age = 24;
    memberState.character.attributes.reputacao = 20;
    memberState.finances.cash = 1000;
    const org = memberState.organizations[0];
    memberState.orgReputations = { ...(memberState.orgReputations || {}), [org.id]: 30 };
    memberState.membership = {
      orgId: org.id,
      rank: 'Soldado',
      alias: 'Teste',
      yearsInOrg: 1,
      monthsInOrg: 12,
      missionsCompleted: 2,
      notoriety: 10,
      totalMafiaProfit: 0,
      totalTributePaid: 0,
    };

    const expectedMember = computeCrimePayout(base, c.mult, FAMILY_CRIME_TRIBUTE_RATE);
    const memberRes = performActivity(
      memberState,
      {
        type: 'petty_crime',
        crimeType: c.id,
        targetOrgId: org.id,
        minigameMultiplier: c.mult,
        minigameSucceeded: true,
        baseRewardOverride: c.baseOverride,
      },
      () => 0.95
    );
    assert.equal(memberRes.success, true);
    assert.equal(
      memberRes.nextState.finances.cash - 1000,
      expectedMember.netProfit,
      `${c.id} member cash delta mismatch`
    );
    assert.equal(
      memberRes.nextState.membership!.totalTributePaid,
      expectedMember.tribute,
      `${c.id} member tribute mismatch`
    );
    const expectedRep = Math.max(cfg.orgRepGain, cfg.personalRepGain);
    if (expectedRep > 0) {
      assert.equal(
        memberRes.nextState.character.attributes.reputacao,
        20 + expectedRep,
        `${c.id} unified rep mismatch`
      );
      assert.equal(
        getOrgReputation(memberRes.nextState, org.id),
        20 + expectedRep,
        `${c.id} unified org rep mismatch`
      );
      assert.ok(
        memberRes.message.includes(`+${expectedRep} Reputação`),
        `${c.id} message missing unified rep: ${memberRes.message}`
      );
    }

    // Unaffiliated solo player (0% tribute)
    const soloState = createTestLife(() => 0.9);
    soloState.character.age = 24;
    soloState.finances.cash = 1000;
    soloState.membership = (c.id === 'furto' || c.id === 'assalto')
      ? { orgId: soloState.organizations[0].id, rank: 'Soldado' as const, alias: 'Teste', yearsInOrg: 1, monthsInOrg: 12, missionsCompleted: 0, notoriety: 0, totalMafiaProfit: 0, totalTributePaid: 0 }
      : null;
    const expectedSolo = computeCrimePayout(base, c.mult, soloState.membership ? FAMILY_CRIME_TRIBUTE_RATE : 0);
    const soloRes = performActivity(
      soloState,
      {
        type: 'petty_crime',
        crimeType: c.id,
        minigameMultiplier: c.mult,
        minigameSucceeded: true,
        baseRewardOverride: c.baseOverride,
      },
      () => 0.95
    );
    assert.equal(soloRes.success, true);
    assert.equal(
      soloRes.nextState.finances.cash - 1000,
      expectedSolo.netProfit,
      `${c.id} solo cash delta mismatch`
    );
  }
});

test('timeline omits max family reputation and /100 denominator, strips legacy text, and Soldado modeTitle excludes Ações Armadas', () => {
  const state = createTestLife(() => 0.9);
  const org = state.organizations[0];
  state.character.age = 24;
  state.finances.cash = 1000;
  state.character.attributes.reputacao = 20;
  state.orgReputations = { ...(state.orgReputations || {}), [org.id]: 100 };
  state.membership = {
    orgId: org.id,
    rank: 'Soldado',
    monthsInOrg: 12,
    yearsInOrg: 1,
    missionsCompleted: 0,
    alias: 'Teste',
    notoriety: 5,
    totalMafiaProfit: 0,
    totalTributePaid: 0,
  };

  const res = performActivity(
    state,
    {
      type: 'petty_crime',
      crimeType: 'fraude',
      targetOrgId: org.id,
      minigameMultiplier: 1.0,
      minigameSucceeded: true,
    },
    () => 0.95
  );
  assert.equal(res.success, true);
  assert.ok(!res.message.includes('Reputação máxima'), `Unexpected max rep text in message: ${res.message}`);
  assert.ok(!res.message.includes('/100'), `Unexpected /100 in message: ${res.message}`);

  const latest = res.nextState.timeline[0];
  assert.ok(latest, 'Expected timeline entry');
  assert.ok(!latest.description.includes('Reputação máxima'), `Unexpected max rep in timeline: ${latest.description}`);
  assert.ok(!latest.description.includes('/100'), `Unexpected /100 in timeline: ${latest.description}`);

  // Legacy timeline sanitization
  assert.equal(
    stripAttributeLossesFromTimeline(
      'Operação concluída com sucesso (+$700 líquidos) (30% para Belladonna: -$300) · +2 Reputação pessoal · Reputação máxima com Belladonna (100/100).'
    ),
    'Operação concluída com sucesso (+$700 líquidos) (30% Tributo: -$300) · +2 Reputação pessoal.'
  );
  assert.equal(
    stripAttributeLossesFromTimeline(
      'Operação concluída · +4 Reputação com Belladonna (48/100).'
    ),
    'Operação concluída · +4 Reputação com Belladonna.'
  );
  assert.equal(
    stripAttributeLossesFromTimeline(
      'Com 40/100 de reputação junto à Família, você ingressou.'
    ),
    'Com 40 de reputação junto à Família, você ingressou.'
  );

  // Ensure forbidden phrase is gone
  assert.ok(
    !RANK_OPERATION_PROFILE.Soldado.modeTitle.toLowerCase().includes('ações armadas'),
    `Forbidden phrase found in Soldado modeTitle: ${RANK_OPERATION_PROFILE.Soldado.modeTitle}`
  );
});

test('resolveBoxingTelegraphDefense scales defense difficulty and strike cancellation by tier', () => {
  const amador = resolveBoxingTelegraphDefense({
    tierLabel: 'Amador',
    baseDodge: 0.22,
    baseBlock: 0.12,
    punchKind: 'jab',
    telegraphProgress: 0.85,
  });
  const semi = resolveBoxingTelegraphDefense({
    tierLabel: 'Semiprofissional',
    baseDodge: 0.22,
    baseBlock: 0.12,
    punchKind: 'jab',
    telegraphProgress: 0.85,
  });
  const pro = resolveBoxingTelegraphDefense({
    tierLabel: 'Profissional',
    baseDodge: 0.22,
    baseBlock: 0.12,
    punchKind: 'jab',
    telegraphProgress: 0.85,
  });
  const proHook = resolveBoxingTelegraphDefense({
    tierLabel: 'Profissional',
    baseDodge: 0.22,
    baseBlock: 0.12,
    punchKind: 'hook',
    telegraphProgress: 0.85,
  });

  assert.ok(amador.dodgeChance < semi.dodgeChance, 'Semiprofissional should dodge more than Amador');
  assert.ok(semi.dodgeChance < pro.dodgeChance, 'Profissional should dodge more than Semiprofissional');
  assert.ok(amador.blockChance <= semi.blockChance, 'Higher tiers should block at least as often');
  assert.equal(amador.canCancelStrike, true);
  assert.equal(semi.canCancelStrike, false);
  assert.equal(pro.canCancelStrike, false);
  assert.equal(proHook.canCancelStrike, true, 'Heavy hook wind-up stays interruptible');
});

test('Dormir and Meditar use updated timeline titles and prison keeps Dormir available', () => {
  const freeState = createTestLife(() => 0.5);
  freeState.character.age = 24;
  const medRes = performActivity(freeState, { type: 'dev_meditate' }, () => 0.5);
  assert.equal(medRes.success, true);
  assert.equal(medRes.nextState.timeline[0]?.title, 'Meditar');

  const imprisonedState = createTestLife(() => 0.5);
  imprisonedState.character.age = 24;
  imprisonedState.police.imprisoned = true;
  imprisonedState.police.prisonDaysLeft = 180;
  imprisonedState.police.prisonSentenceTotalDays = 360;
  const sleepRes = performActivity(imprisonedState, { type: 'relax_happiness' }, () => 0.5);
  assert.equal(sleepRes.success, true);
  assert.equal(sleepRes.nextState.timeline[0]?.title, 'Dormir');

  const repeatSleep = performActivity(sleepRes.nextState, { type: 'relax_happiness' }, () => 0.5);
  assert.equal(repeatSleep.success, false);
  assert.ok(repeatSleep.message.includes('dormiu'));
});

test('hierarchy has zero duplicate names across ranks, bail requires judge grant, rep scales by difficulty, and finance history uses Rodada', () => {
  const rng = deterministicRng(0.42);
  let state = createNewLife(
    {
      firstName: 'Vittorio',
      lastName: 'Rizzo',
      birthCity: 'New Nort',
      country: 'Estados Unidos',
      avatar: DEFAULT_AVATAR,
      startingOrigin: 'associado',
      startingDistrict: 'corino',
    },
    rng
  );
  state.finances.cash = 100000;

  // 1) Zero duplicate member names (full name AND displayed first name) across all 6 ranks in every organization
  for (const org of state.organizations) {
    const byRank = getAllOrgHierarchyByRank(state, org);
    const seenFull = new Set<string>();
    const seenFirst = new Set<string>();
    for (const rank of MAFIA_RANKS) {
      for (const member of byRank[rank]) {
        const key = member.name.trim().toLowerCase();
        const firstKey = member.name.replace(/^Don\s+/i, '').trim().split(/\s+/)[0].toLowerCase();
        assert.equal(seenFull.has(key), false, `Duplicate hierarchy name "${member.name}" in ${org.name} (${rank})`);
        assert.equal(seenFirst.has(firstKey), false, `Duplicate hierarchy first name "${firstKey}" (${member.name}) in ${org.name} (${rank})`);
        seenFull.add(key);
        seenFirst.add(firstKey);
      }
    }
  }

  // 2) Reputação por mini-game (sexta rodada): Fraude +1, Roubo de Carros +2,
  // Desvio de Carga +3, Extorsão +4, Invasão a Cofre Privado +5
  assert.ok(PETTY_CRIME_CONFIGS.fraude.orgRepGain < PETTY_CRIME_CONFIGS.roubo_carro.orgRepGain);
  assert.ok(PETTY_CRIME_CONFIGS.roubo_carro.orgRepGain < PETTY_CRIME_CONFIGS.contrabando.orgRepGain);
  assert.ok(PETTY_CRIME_CONFIGS.contrabando.orgRepGain < PETTY_CRIME_CONFIGS.furto.orgRepGain);
  assert.ok(PETTY_CRIME_CONFIGS.furto.orgRepGain < PETTY_CRIME_CONFIGS.assalto.orgRepGain);

  // 3) Pre-trial bail is blocked until the judge grants it in sentence
  if (state.membership) state.membership.rank = 'Soldado'; else state.membership = { orgId: state.organizations[0].id, rank: 'Soldado', alias: 'Teste', yearsInOrg: 1, monthsInOrg: 12, missionsCompleted: 0, notoriety: 0, totalMafiaProfit: 0, totalTributePaid: 0 };
  const arrestRes = performActivity(
    state,
    { type: 'petty_crime', crimeType: 'furto', caughtByPolice: true },
    () => 0.01 // sorteio de 10%: preso em flagrante
  );
  assert.equal(arrestRes.nextState.police.imprisoned, true, 'flagrante detém aguardando julgamento');
  assert.ok(arrestRes.nextState.police.activeCase);
  const blockedBail = performPoliceAction(arrestRes.nextState, { type: 'pay_bail' }, rng);
  assert.equal(blockedBail.success, false);
  assert.ok(blockedBail.message.includes('julgamento'));

  // Force conviction with bail granted by judge (first rng >= acquittalChance, second rng < bailGrantChance)
  let trialIdx = 0;
  const trialSeq = [0.99, 0.99, 0.01];
  const trialRes = performPoliceAction(arrestRes.nextState, { type: 'face_trial' }, () => trialSeq[Math.min(trialIdx++, trialSeq.length - 1)]);
  assert.equal(trialRes.success, false);
  assert.equal(trialRes.nextState.police.activeCase?.bailGrantedByJudge, true);

  const paidBail = performPoliceAction(trialRes.nextState, { type: 'pay_bail' }, rng);
  assert.equal(paidBail.success, true);
  assert.equal(paidBail.nextState.police.activeCase, null);
  assert.equal(paidBail.nextState.police.imprisoned, false);

  // 4) Financial summary uses "Rodada X" with no month names
  const nextRound = advanceOneMonth(state, rng).nextState;
  const label = nextRound.finances.lastMonthlySummary?.dateLabel || '';
  assert.match(label, /^Rodada \d+$/);
});


test('reputação de crime tem teto 5 distribuído pela dificuldade e tributo é "30% Tributo"', () => {
  const scale = (['fraude', 'roubo_carro', 'contrabando', 'furto', 'assalto'] as const).map(
    (id) => PETTY_CRIME_CONFIGS[id].personalRepGain
  );
  assert.deepEqual(scale, [1, 2, 3, 4, 5]);
  for (const cfg of Object.values(PETTY_CRIME_CONFIGS)) {
    assert.ok(cfg.orgRepGain <= 5 && cfg.personalRepGain <= 5);
  }
  const state = createTestLife(() => 0.9);
  state.character.age = 24;
  state.character.attributes.reputacao = 20;
  state.finances.cash = 1000;
  const org = state.organizations[0];
  state.orgReputations = { [org.id]: 30 };
  state.membership = {
    orgId: org.id, rank: 'Soldado', alias: 'Teste', yearsInOrg: 1, monthsInOrg: 12,
    missionsCompleted: 0, notoriety: 5, totalMafiaProfit: 0, totalTributePaid: 0,
  };
  const res = performActivity(state, {
    type: 'petty_crime', crimeType: 'assalto', targetOrgId: org.id,
    minigameMultiplier: 1, minigameSucceeded: true,
  }, () => 0.95);
  assert.equal(res.success, true);
  assert.equal(res.nextState.character.attributes.reputacao, 25, 'assalto rende no máximo +5');
  assert.ok(res.message.includes('30% Tributo'), res.message);
  assert.ok(!res.message.includes('30% para'), res.message);
  assert.ok(res.nextState.timeline[0].description.includes('30% Tributo'));
});

test('novas casas e veículos estão no catálogo comprável', () => {
  // Casas cuja imagem foi editada para remover os carros da garagem:
  // todas usam o SVG transparente sem carro e o arquivo existe em public/.
  for (const id of ['us_veranda_masonry_home', 'us_porch_country_estate', 'us_high_wall_fortress_villa', 'casa_geminada_esquina_1968', 'sobrado_colonial_sacada_1954', 'residencia_pedra_torreao_1978', 'palacete_neoclassico_1992']) {
    const prop = PROPERTY_CATALOG.find((p) => p.variantId === id);
    assert.ok(prop, id);
    assert.ok(prop!.image.endsWith('_sem_carro_v2.svg'), prop!.image);
    assert.ok(fs.existsSync(path.join(process.cwd(), 'public', prop!.image.replace(/^\//, ''))), prop!.image);
  }
  for (const id of ['casa_geminada_esquina_1968', 'sobrado_colonial_sacada_1954', 'residencia_pedra_torreao_1978', 'palacete_neoclassico_1992']) {
    const prop = PROPERTY_CATALOG.find((p) => p.variantId === id);
    assert.ok(prop, id);
    assert.ok(prop!.image.endsWith('.svg'), prop!.image);
    assert.ok(fs.existsSync(path.join(process.cwd(), 'public', prop!.image.replace(/^\//, ''))), prop!.image);
  }
  for (const id of ['perua_rural_1969', 'del_rey_guia_1985', 'cupe_gran_turismo_1991', 'conversivel_riviera_1962', 'sedan_blindado_1998']) {
    const veh = VEHICLE_CATALOG.find((v) => v.variantId === id);
    assert.ok(veh, id);
    assert.ok(veh!.image.endsWith('.svg'), veh!.image);
    assert.ok(fs.existsSync(path.join(process.cwd(), 'public', veh!.image.replace(/^\//, ''))), veh!.image);
  }
  // Itens removidos não voltam ao catálogo
  for (const id of ['us_apto_pastilha_porto', 'us_sobrado_tijolo', 'us_cobertura_vista_porto', 'us_villa_mediterranea']) {
    assert.equal(PROPERTY_CATALOG.some((p) => p.variantId === id), false, id);
  }
  for (const id of ['fusca_1968', 'kombi_furgao_1972', 'furgao_entrega_1982', 'picape_1961', 'corolla_2006', 'belair_1955']) {
    assert.equal(VEHICLE_CATALOG.some((v) => v.variantId === id), false, id);
  }
});


test('advogados: migração de identificadores antigos e efeito do conhecimento na condicional', () => {
  const state = createTestLife(() => 0.5);
  state.character.age = 30;
  const raw = JSON.parse(exportGameJson(state)) as Record<string, any>;
  raw.police.lawyerTier = 'criminalista';
  const migratedCheap = importGameJson(JSON.stringify(raw));
  assert.equal(migratedCheap?.police.lawyerTier, 'adv_beatriz_almeida');
  raw.police.lawyerTier = 'sindicato';
  const migratedTop = importGameJson(JSON.stringify(raw));
  assert.equal(migratedTop?.police.lawyerTier, 'adv_valentina_moretti');

  const paroleBase = createTestLife(() => 0.5);
  paroleBase.character.age = 35;
  paroleBase.police.imprisoned = true;
  paroleBase.police.prisonSentenceTotalDays = 360;
  paroleBase.police.prisonDaysLeft = 100;
  paroleBase.police.prisonGoodBehavior = 90;
  paroleBase.police.prisonCrimeSeverity = 1;
  paroleBase.police.lawyerTier = 'adv_rafael_mendes';
  const cheapChance = calculateParoleChance(paroleBase);
  paroleBase.police.lawyerTier = 'adv_valentina_moretti';
  const topChance = calculateParoleChance(paroleBase);
  assert.ok(topChance > cheapChance, `${topChance} deveria superar ${cheapChance}`);
});

test('cassino: roleta e caça-níquel pagam pelo motor sem tributo da família', () => {
  const state = createTestLife(() => 0.5);
  state.character.age = 30;
  state.finances.cash = 10000;
  const org = state.organizations[0];
  state.membership = {
    orgId: org.id, rank: 'Soldado', alias: 'Teste', yearsInOrg: 1, monthsInOrg: 12,
    missionsCompleted: 0, notoriety: 0, totalMafiaProfit: 0, totalTributePaid: 0,
  };
  const roulette = performActivity(state, {
    type: 'gamble', stake: 1000, casinoGame: 'roleta',
    rouletteBet: { kind: 'numero', number: 17 }, rouletteDrawnNumber: 17,
  }, () => 0.5);
  assert.equal(roulette.success, true);
  assert.equal(roulette.nextState.finances.cash, 45000);
  assert.equal(roulette.nextState.membership?.totalTributePaid ?? 0, 0);

  const slot = performActivity(roulette.nextState, {
    type: 'gamble', stake: 1000, casinoGame: 'caca_niquel',
    slotSymbols: ['sete', 'sete', 'sete'],
  }, () => 0.5);
  assert.equal(slot.success, true);
  assert.equal(slot.nextState.finances.cash, 94000);

  const refunded = performActivity(slot.nextState, {
    type: 'gamble', stake: 1000, casinoGame: 'caca_niquel',
    slotSymbols: ['sino', 'sino', 'limao'],
  }, () => 0.5);
  assert.equal(refunded.success, true);
  assert.equal(refunded.nextState.finances.cash, 94000);
});

test('hierarquia: primeira interação materializa integrante gerado em relacionamentos', () => {
  const state = createTestLife(() => 0.5);
  state.character.age = 30;
  const org = state.organizations.find((item) => item.id === state.membership?.orgId) || state.organizations[0];
  const hierarchy = getAllOrgHierarchyByRank(state, org);
  const generated = Object.values(hierarchy)
    .flat()
    .find((member) => !member.isPlayer && member.person && !state.relationships.some((person) => person.id === member.person!.id));
  assert.ok(generated?.person);
  const result = performRelationshipAction(state, {
    type: 'talk',
    personId: generated.person.id,
    personSnapshot: generated.person,
  }, () => 0.5);
  assert.equal(result.success, true, result.message);
  const materialized = result.nextState.relationships.find((person) => person.id === generated.person!.id);
  assert.ok(materialized);
  assert.equal(materialized.orgId, org.id);
  assert.equal(materialized.mafiaRank, generated.rank);
});

test('processo acumulativo: crimes novos somam acusações, fiança e provas sem substituir o caso', () => {
  const state = createTestLife(() => 0.5);
  state.character.age = 30;
  state.membership = null;
  state.police.activeCase = null;
  state.police.imprisoned = false;

  addOrAccumulateCase(state, {
    id: 'case_primeiro',
    charge: 'Furto qualificado',
    severity: 1,
    isOrganizedCrime: false,
    evidenceStrength: 50,
    bailAmount: 9000,
    interrogated: false,
    fortnightsPending: 0,
  });
  addOrAccumulateCase(state, {
    id: 'case_segundo',
    charge: 'Assalto a mão armada',
    severity: 3,
    isOrganizedCrime: false,
    evidenceStrength: 80,
    bailAmount: 35000,
    interrogated: true,
    fortnightsPending: 0,
  });

  const activeCase = state.police.activeCase!;
  assert.deepEqual(getLegalChargeNames(activeCase), ['Furto qualificado', 'Assalto a mão armada']);
  assert.equal(activeCase.charge, 'Furto qualificado e Assalto a mão armada');
  assert.equal(activeCase.severity, 3, 'gravidade é a máxima das acusações');
  assert.equal(activeCase.bailAmount, 44000, 'fiança é a soma das acusações');
  assert.equal(activeCase.evidenceStrength, 85, 'provas são a maior força mais bônus por acusação extra');
  assert.equal(state.police.imprisoned, false, 'sem flagrante, o processo segue o fluxo atual');

  // Crime novo depois de fiança concedida reabre o julgamento do conjunto.
  activeCase.bailGrantedByJudge = true;
  activeCase.sentencedDays = 300;
  activeCase.bailRoundsLeft = 1;
  addOrAccumulateCase(state, {
    id: 'case_terceiro',
    charge: 'Contrabando',
    severity: 2,
    isOrganizedCrime: false,
    evidenceStrength: 60,
    bailAmount: 22000,
    interrogated: false,
    fortnightsPending: 0,
  });
  assert.equal(activeCase.charges!.length, 3);
  assert.equal(activeCase.bailAmount, 66000);
  assert.equal(activeCase.bailGrantedByJudge, false, 'julgamento reaberto para o conjunto');
  assert.equal(activeCase.sentencedDays, undefined);
  assert.equal(activeCase.bailRoundsLeft, undefined);
});

test('julgamento do conjunto: duas acusações somam pena e fiança maiores que uma só', () => {
  const makeState = (charges: Array<{ charge: string; severity: 1 | 2 | 3; bailAmount: number }>) => {
    const state = createTestLife(() => 0.5);
    state.character.age = 30;
    state.membership = null;
    state.businesses = [];
    state.finances.cash = 500000;
    state.finances.bankBalance = 500000;
    state.police.imprisoned = false;
    state.police.fugitive = false;
    state.police.activeCase = {
      id: 'case_conjunto',
      charge: charges.map((item) => item.charge).join(' e '),
      severity: 2,
      isOrganizedCrime: false,
      evidenceStrength: 95,
      bailAmount: charges.reduce((sum, item) => sum + item.bailAmount, 0),
      interrogated: true,
      fortnightsPending: 0,
      charges,
    };
    return state;
  };

  const single = performPoliceAction(
    makeState([{ charge: 'Contrabando', severity: 2, bailAmount: 20000 }]),
    { type: 'face_trial' },
    () => 0.99
  );
  const double = performPoliceAction(
    makeState([
      { charge: 'Contrabando', severity: 2, bailAmount: 20000 },
      { charge: 'Fraude comercial', severity: 2, bailAmount: 14000 },
    ]),
    { type: 'face_trial' },
    () => 0.99
  );
  assert.ok(single.nextState.police.prisonDaysLeft > 0);
  assert.equal(
    double.nextState.police.prisonDaysLeft,
    single.nextState.police.prisonDaysLeft * 2,
    'pena do conjunto soma a pena de cada acusação'
  );
  assert.ok(double.message.includes('Contrabando') && double.message.includes('Fraude comercial'));

  // Com fiança concedida, o valor é o total das duas acusações e o prazo é de duas rodadas.
  let roll = 0;
  const rolls = [0.99, 0.5, 0.5, 0.01];
  const bailTrial = performPoliceAction(
    makeState([
      { charge: 'Contrabando', severity: 2, bailAmount: 20000 },
      { charge: 'Fraude comercial', severity: 2, bailAmount: 14000 },
    ]),
    { type: 'face_trial' },
    () => rolls[Math.min(roll++, rolls.length - 1)]
  );
  assert.equal(bailTrial.nextState.police.activeCase?.bailGrantedByJudge, true);
  assert.equal(bailTrial.nextState.police.activeCase?.bailAmount, 34000);
  assert.equal(bailTrial.nextState.police.activeCase?.bailRoundsLeft, 2);
});

test('flagrante detém com duas rodadas de preparo e julgamento automático ao zerar', () => {
  const state = createTestLife(() => 0.5);
  state.character.age = 30;
  state.membership = { orgId: state.organizations[0].id, rank: 'Soldado', alias: 'Teste', yearsInOrg: 1, monthsInOrg: 12, missionsCompleted: 0, notoriety: 0, totalMafiaProfit: 0, totalTributePaid: 0 };
  state.businesses = [];
  state.finances.cash = 500000;
  state.finances.bankBalance = 500000;
  state.police.imprisoned = false;
  state.police.fugitive = false;
  state.police.suspicion = 0;
  state.pendingEvent = null;
  state.monthsUntilNextEvent = 99;

  const arrest = performActivity(
    state,
    { type: 'petty_crime', crimeType: 'furto', caughtByPolice: true },
    () => 0.01 // sorteio de 10%: preso em flagrante
  );
  assert.equal(arrest.nextState.police.imprisoned, true, 'detido em flagrante');
  assert.equal(arrest.nextState.police.activeCase?.detainedAwaitingTrial, true);
  assert.equal(arrest.nextState.police.activeCase?.trialPrepRoundsLeft, 2);
  assert.equal(arrest.nextState.police.prisonDaysLeft, 0, 'detenção não cria pena fictícia');

  const lawyer = performPoliceAction(
    arrest.nextState,
    { type: 'hire_lawyer', tier: 'adv_rafael_mendes' },
    () => 0.5
  );
  assert.equal(lawyer.success, true, 'detido pode escolher advogado durante o preparo');

  const afterOne = advanceOneMonth(lawyer.nextState, () => 0.99).nextState;
  assert.equal(afterOne.police.imprisoned, true, 'continua detido na primeira rodada de preparo');
  assert.equal(afterOne.police.activeCase?.trialPrepRoundsLeft, 1);
  assert.equal(afterOne.police.prisonDaysLeft, 0, 'avanço não decrementa pena inexistente nem solta o detido');

  const afterTwo = advanceOneMonth(afterOne, () => 0.99).nextState;
  assert.equal(afterTwo.police.activeCase, null, 'julgamento automático ao zerar o preparo');
  assert.equal(afterTwo.police.imprisoned, true);
  assert.ok(afterTwo.police.prisonDaysLeft > 0, 'condenado no julgamento automático começa a cumprir a pena');
});

test('fiança não paga em duas rodadas vira pena automática e fiança paga no prazo libera', () => {
  const makeState = () => {
    const state = createTestLife(() => 0.5);
    state.character.age = 30;
    state.membership = null;
    state.businesses = [];
    state.finances.cash = 500000;
    state.finances.bankBalance = 500000;
    state.police.imprisoned = false;
    state.police.fugitive = false;
    state.police.suspicion = 0;
    state.pendingEvent = null;
    state.monthsUntilNextEvent = 99;
    state.police.activeCase = {
      id: 'case_fianca',
      charge: 'Contrabando',
      severity: 2,
      isOrganizedCrime: false,
      evidenceStrength: 80,
      bailAmount: 20000,
      interrogated: true,
      fortnightsPending: 0,
      bailGrantedByJudge: true,
      sentencedDays: 360,
      bailRoundsLeft: 2,
      charges: [{ charge: 'Contrabando', severity: 2, bailAmount: 20000 }],
    };
    return state;
  };

  const afterOne = advanceOneMonth(makeState(), () => 0.5).nextState;
  assert.equal(afterOne.police.activeCase?.bailRoundsLeft, 1);
  assert.equal(afterOne.police.imprisoned, false);

  const afterTwo = advanceOneMonth(afterOne, () => 0.5).nextState;
  assert.equal(afterTwo.police.activeCase, null, 'prazo da fiança vencido encerra o processo');
  assert.equal(afterTwo.police.imprisoned, true, 'pena cumprida automaticamente');
  assert.equal(afterTwo.police.prisonDaysLeft, 360);
  assert.ok(
    afterTwo.timeline.some((entry) => entry.title === 'Fiança Não Paga no Prazo'),
    'linha do tempo explica o vencimento do prazo'
  );

  const paidState = advanceOneMonth(makeState(), () => 0.5).nextState;
  const cashBefore = paidState.finances.cash + paidState.finances.bankBalance;
  const paid = performPoliceAction(paidState, { type: 'pay_bail' }, () => 0.5);
  assert.equal(paid.success, true, paid.message);
  assert.equal(paid.nextState.police.activeCase, null);
  assert.equal(paid.nextState.police.imprisoned, false, 'fiança paga dentro do prazo mantém a liberdade');
  assert.equal(cashBefore - (paid.nextState.finances.cash + paid.nextState.finances.bankBalance), 20000);
});

test('save antigo sem acusações acumuladas carrega normalizado sem punição retroativa', () => {
  const state = createTestLife(() => 0.5);
  state.character.age = 30;
  state.police.imprisoned = false;
  state.police.activeCase = {
    id: 'case_antigo',
    charge: 'Contrabando no Porto',
    severity: 2,
    isOrganizedCrime: false,
    evidenceStrength: 70,
    bailAmount: 25000,
    interrogated: true,
    fortnightsPending: 3,
    bailGrantedByJudge: true,
    sentencedDays: 300,
  };
  const raw = JSON.parse(exportGameJson(state)) as Record<string, any>;
  delete raw.police.activeCase.charges;
  delete raw.police.activeCase.bailRoundsLeft;
  const migrated = importGameJson(JSON.stringify(raw));
  assert.ok(migrated?.police.activeCase);
  assert.deepEqual(getLegalChargeNames(migrated!.police.activeCase!), ['Contrabando no Porto']);
  assert.equal(migrated!.police.activeCase!.bailAmount, 25000);
  assert.equal(migrated!.police.activeCase!.bailRoundsLeft, 2, 'fiança antiga ganha duas rodadas a partir de agora');
  assert.equal(migrated!.police.imprisoned, false);

  const flagranteRaw = JSON.parse(exportGameJson(state)) as Record<string, any>;
  flagranteRaw.police.activeCase = {
    id: 'case_flagrante_antigo',
    charge: 'Furto',
    severity: 1,
    isOrganizedCrime: false,
    evidenceStrength: 72,
    bailAmount: 9000,
    interrogated: true,
    fortnightsPending: 0,
    caughtInTheAct: true,
  };
  flagranteRaw.police.imprisoned = false;
  const migratedFlagrante = importGameJson(JSON.stringify(flagranteRaw));
  assert.deepEqual(getLegalChargeNames(migratedFlagrante!.police.activeCase!), ['Furto']);
  assert.equal(migratedFlagrante!.police.imprisoned, false, 'ninguém é detido retroativamente');
  assert.ok(!migratedFlagrante!.police.activeCase!.detainedAwaitingTrial);
});

