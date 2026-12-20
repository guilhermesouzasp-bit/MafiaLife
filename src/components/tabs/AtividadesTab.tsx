import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Biohazard,
  BookOpen,
  Brain,
  Briefcase,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Crosshair,
  Crown,
  Dices,
  Dumbbell,
  Flame,
  Gamepad2,
  GraduationCap,
  Hammer,
  Heart,
  HeartPulse,
  Lock,
  LogOut,
  MessageCircle,
  Music,
  ShieldAlert,
  ShieldCheck,
  ShieldOff,
  Skull,
  Smile,
  Sparkles,
  Stethoscope,
  Swords,
  Target,
  UserPlus,
  Users,
  UtensilsCrossed,
  Wind,
  X,
  XCircle,
} from 'lucide-react';
import {
  DOCTOR_PROFILES,
  JOBS_CATALOG,
  MAFIA_MISSIONS_BY_RANK,
  PSYCHOLOGIST_PROFILES,
  RANK_OPERATION_PROFILE,
  UNIVERSITY_COURSES,
  getHealthPlan,
  getMedicalSpecialist,
  getOrgRankLabel,
} from '../../game/constants';
import {
  MIN_ORG_JOIN_REPUTATION,
  ensureHealthState,
  ensureLifestylePlans,
  formatCurrency,
  formatPrisonRemaining,
  getActivityMonthlyCount,
  getDoctorConsultationCost,
  getFatherOrgId,
  getOrgReputation,
  getParoleEligibility,
  getPsychologistConsultationCost,
  getSchoolClassForView,
} from '../../game/engine';
import { getSchoolPeriodInfo } from '../../game/grammar';
import {
  MAX_STRENGTH_SCORE,
  getGymStrengthInfo,
  isReadingUnlockedForAge,
} from '../../game/minigames';
import { playUiClick } from '../../game/sound';
import {
  GameState,
  HabitId,
  KillMethodId,
  MafiaMissionMinigameType,
  MafiaRank,
  MedicalSpecialtyId,
  NpcInteractionFeedback,
  PrisonContrabandId,
  PrisonFactionId,
  RelationshipPerson,
  SecurityTierId,
} from '../../game/types';
import { AvatarPortrait } from '../AvatarPortrait';
import { SelectedCharacterTarget } from '../CharacterSheetModal';
import { BookReadingModal } from '../minigames/BookReadingModal';
import { BoxingMinigameModal } from '../minigames/BoxingMinigameModal';
import { CargoNegotiationModal } from '../minigames/CargoNegotiationModal';
import { DiceBetModal } from '../minigames/DiceBetModal';
import { DocumentFraudModal } from '../minigames/DocumentFraudModal';
import { GymBenchModal } from '../minigames/GymBenchModal';
import { PickpocketMinigameModal } from '../minigames/PickpocketMinigameModal';
import { PrisonCafeteriaModal } from '../minigames/PrisonCafeteriaModal';
import { PrisonWorkshopModal } from '../minigames/PrisonWorkshopModal';
import { RankOperationModal } from '../minigames/RankOperationModal';
import { SafeCrackModal } from '../minigames/SafeCrackModal';
import { OrgFlag } from '../OrgFlag';
import { PrisonExtraPanel, SecurityHabitsPanel } from '../sandbox/SandboxLifestylePanels';
import { RelacionamentosTab, RelActionPayload } from './RelacionamentosTab';

export type ActivityCategoryId =
  | 'desenvolvimento'
  | 'educacao'
  | 'bem_estar'
  | 'relacionamentos'
  | 'carreira'
  | 'crimes'
  | 'cassino';

interface AtividadesTabProps {
  state: GameState;
  initialCategory?: ActivityCategoryId;
  onCategoryChange?: (cat: ActivityCategoryId) => void;
  onSelectPerson: (person: RelationshipPerson) => void;
  onSelectSpecialist?: (target: Extract<SelectedCharacterTarget, { kind: 'specialist' }>) => void;
  onRelAction: (
    action: RelActionPayload
  ) => { success: boolean; message: string; feedback?: NpcInteractionFeedback };
  onAction: (
    action:
      | { type: 'study_intel'; bookId?: string }
      | {
          type: 'train_vitality';
          minigameGain?: number;
          repsCompleted?: number;
          perfectReps?: number;
          ratingLabel?: string;
        }
      | { type: 'practice_prestige' }
      | { type: 'relax_happiness' }
      | { type: 'dev_hobby' }
      | { type: 'dev_music' }
      | { type: 'dev_meditate' }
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
        }
      | { type: 'ask_parents_doctor' }
      | { type: 'ask_parents_psychologist' }
      | { type: 'baby_play_blocks' }
      | { type: 'baby_storytime' }
      | { type: 'baby_nap_care' }
      | { type: 'school_daycare_play' }
      | { type: 'school_class_focus' }
      | { type: 'school_group_project' }
      | { type: 'school_extra_tutoring' }
      | { type: 'school_recess_friends' }
      | { type: 'school_pe_sports' }
      | { type: 'school_talk_teacher' }
      | { type: 'school_interact_student'; studentId: string; interaction: 'talk' | 'study' | 'hangout' }
      | { type: 'school_befriend_student'; studentId: string }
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
          crimeType: 'furto' | 'fraude' | 'contrabando' | 'assalto';
          targetOrgId?: string;
          minigameMultiplier?: number;
          suspicionMultiplier?: number;
          caughtByPolice?: boolean;
          minigameSucceeded?: boolean;
        }
      | { type: 'gamble'; stake: number; chosenNumber?: number; rolledNumber?: number }
      | { type: 'abandon_crime' }
  ) => void;
  onOrgAction: (
    action:
      | { type: 'join'; orgId: string }
      | { type: 'mission'; missionId: string; minigameMultiplier?: number; suspicionMultiplier?: number }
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
        }
  ) => void;
  onPoliceAction?: (
    action:
      | { type: 'prison_work_program'; stonesBroken?: number; perfectStrikes?: number }
      | { type: 'prison_serve_food'; servedPlates?: number; targetPlates?: number; spills?: number }
  ) => void;
  onSecurityAction?: (tierId: SecurityTierId) => void;
  onHabitAction?: (action: { type: 'indulge_habit' | 'rehab_habit'; habitId: HabitId }) => void;
  onPrisonExtraAction?: (
    action:
      | { type: 'join_prison_faction'; factionId: PrisonFactionId }
      | { type: 'buy_contraband'; itemId: PrisonContrabandId }
      | { type: 'prison_family_visit' }
      | { type: 'prison_order_hit' }
  ) => void;
}

const CASINO_STAKE_PRESETS = [500, 1000, 5000, 25000];

export const AtividadesTab: React.FC<AtividadesTabProps> = ({
  state,
  initialCategory,
  onCategoryChange,
  onAction,
  onOrgAction,
  onPoliceAction,
  onRelAction,
  onSelectPerson,
  onSelectSpecialist,
  onSecurityAction,
  onHabitAction,
  onPrisonExtraAction,
}) => {
  const [activeCategory, setActiveCategoryState] = useState<ActivityCategoryId>(
    initialCategory || 'desenvolvimento'
  );
  const setActiveCategory = (cat: ActivityCategoryId) => {
    setActiveCategoryState(cat);
    onCategoryChange?.(cat);
  };
  useEffect(() => {
    if (initialCategory && initialCategory !== activeCategory) {
      setActiveCategoryState(initialCategory);
    }
  }, [initialCategory]);
  const [categoryMenuOpen, setCategoryMenuOpen] = useState(false);
  const categoryMenuRef = useRef<HTMLDivElement | null>(null);
  const [wellnessSubTab, setWellnessSubTab] = useState<'medicos' | 'psicologos'>('medicos');
  const [betStake, setBetStake] = useState(1000);
  const [confirmDropCourse, setConfirmDropCourse] = useState(false);
  const [showBookModal, setShowBookModal] = useState(false);
  const [showGymModal, setShowGymModal] = useState(false);
  const [showBoxingModal, setShowBoxingModal] = useState(false);
  const [showDiceModal, setShowDiceModal] = useState(false);
  const [showSafeCrackModal, setShowSafeCrackModal] = useState(false);
  const [showPickpocketModal, setShowPickpocketModal] = useState(false);
  const [showDocumentFraudModal, setShowDocumentFraudModal] = useState(false);
  const [showCargoModal, setShowCargoModal] = useState(false);
  const [showWorkshopModal, setShowWorkshopModal] = useState(false);
  const [showCafeteriaModal, setShowCafeteriaModal] = useState(false);
  const [activeMissionMinigame, setActiveMissionMinigame] = useState<{
    kind: MafiaMissionMinigameType;
    missionId: string;
    title: string;
    description: string;
  } | null>(null);

  const { character, police, membership, organizations, finances } = state;
  const isAdult = character.age >= 18;
  const isReadingUnlocked = isReadingUnlockedForAge(character.age);
  const isGymVisible = character.age >= 12;
  const isBoxingVisible = character.age >= 12;
  const showCrimesCategory = character.age >= 12;
  const hasActivePartner = state.relationships.some(
    (r) => r.alive && (r.role === 'Namorada' || r.role === 'Esposa')
  );
  const isDoneThisMonth = (key: string) => getActivityMonthlyCount(state, key) >= 1;
  const currentOrg = membership ? organizations.find((o) => o.id === membership.orgId) || null : null;
  const currentRankLabel = membership ? getOrgRankLabel(membership.rank, membership.orgId) : '';
  const rankMissions = membership ? MAFIA_MISSIONS_BY_RANK[membership.rank] : [];
  const strengthInfo = getGymStrengthInfo(character.strengthScore || 0);
  const attr = character.attributes;
  const healthState = ensureHealthState(state);
  const activeIllness = healthState.activeIllness;
  const lifestylePlans = ensureLifestylePlans(state);
  const activeHealthPlan = getHealthPlan(lifestylePlans.healthPlanId);
  const idealDoctor = activeIllness ? getMedicalSpecialist(activeIllness.specialty) : null;
  const schoolPeriod = getSchoolPeriodInfo(character.age);
  const schoolGrade = Math.max(0, Math.min(100, Math.round(character.schoolGrade ?? 72)));
  const schoolGradeTextColor =
    schoolGrade >= 80
      ? 'text-emerald-400'
      : schoolGrade >= 60
      ? 'text-amber-300'
      : 'text-red-400';
  const schoolClass =
    character.age >= 4 && character.age <= 17 ? getSchoolClassForView(state) : null;

  // Reputação em crimes: se o pai pertence a uma família, bloqueia exclusivamente para a família do pai
  const fatherOrgId = getFatherOrgId(state);
  const fatherOrg = fatherOrgId ? organizations.find((o) => o.id === fatherOrgId) || null : null;
  const defaultCrimeOrgId = fatherOrg?.id || organizations[0]?.id || 'belladonna';
  const [selectedCrimeOrgId, setSelectedCrimeOrgId] = useState<string>(defaultCrimeOrgId);

  useEffect(() => {
    if (fatherOrgId && selectedCrimeOrgId !== fatherOrgId) {
      setSelectedCrimeOrgId(fatherOrgId);
    }
  }, [fatherOrgId, selectedCrimeOrgId]);

  const effectiveCrimeOrgId = fatherOrgId || selectedCrimeOrgId;
  const activeCrimeOrg =
    organizations.find((o) => o.id === effectiveCrimeOrgId) || organizations[0];

  const activeCourse = character.enrolledCourseId
    ? UNIVERSITY_COURSES.find((c) => c.id === character.enrolledCourseId)
    : null;
  const courseProgressPct = activeCourse
    ? Math.min(100, Math.round((character.courseMonthsCompleted / activeCourse.durationMonths) * 100))
    : 0;

  const availableCategories: Array<{
    id: ActivityCategoryId;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'desenvolvimento', label: 'Atividades', icon: Sparkles },
    { id: 'educacao', label: 'Educação', icon: GraduationCap },
    { id: 'bem_estar', label: 'Bem-estar', icon: HeartPulse },
    { id: 'relacionamentos', label: 'Relacionamentos', icon: Heart },
    ...(isAdult ? [{ id: 'carreira' as const, label: 'Carreira', icon: Briefcase }] : []),
    ...(showCrimesCategory ? [{ id: 'crimes' as const, label: 'Crimes', icon: Skull }] : []),
    ...(isAdult ? [{ id: 'cassino' as const, label: 'Cassino', icon: Dices }] : []),
  ];

  // Auto-fallback if category becomes unavailable (e.g. joined mafia while on 'crimes')
  useEffect(() => {
    const valid = availableCategories.some((c) => c.id === activeCategory);
    if (!valid) {
      setActiveCategory('desenvolvimento');
    }
  }, [activeCategory, isAdult, showCrimesCategory]);

  // Close category dropdown when clicking outside
  useEffect(() => {
    if (!categoryMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (categoryMenuRef.current && !categoryMenuRef.current.contains(e.target as Node)) {
        setCategoryMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [categoryMenuOpen]);

  const renderCategorySelector = (imprisonedMode: boolean) => {
    const effectiveId: ActivityCategoryId = imprisonedMode
      ? activeCategory === 'relacionamentos'
        ? 'relacionamentos'
        : 'desenvolvimento'
      : activeCategory;
    const currentCat =
      availableCategories.find((c) => c.id === effectiveId) || availableCategories[0];
    const CurrentIcon = currentCat.icon;

    return (
      <div ref={categoryMenuRef} className="relative" data-testid="atividades-category-tabs">
        <button
          type="button"
          data-testid="atividades-category-dropdown-trigger"
          aria-haspopup="listbox"
          aria-expanded={categoryMenuOpen}
          onClick={() => {
            playUiClick();
            setCategoryMenuOpen((prev) => !prev);
          }}
          className={`w-full flex items-center justify-between gap-2.5 px-3.5 py-3 rounded-xl border text-sm font-semibold transition-colors cursor-pointer ${
            effectiveId === 'crimes'
              ? 'border-red-700/60 bg-[#231215] text-[#F4F1EA]'
              : 'border-[#D4AF37]/45 bg-[#141419] text-[#F4F1EA] hover:border-[#D4AF37]/75'
          }`}
        >
          <span className="inline-flex items-center gap-2 min-w-0">
            <CurrentIcon
              className={`w-4 h-4 shrink-0 ${
                effectiveId === 'crimes' ? 'text-red-400' : 'text-[#D4AF37]'
              }`}
            />
            <span className="break-words">{currentCat.label}</span>
          </span>
          <ChevronDown
            className={`w-4 h-4 text-[#D4AF37] shrink-0 transition-transform duration-200 ${
              categoryMenuOpen ? 'rotate-180' : ''
            }`}
          />
        </button>

        {categoryMenuOpen && (
          <div
            role="listbox"
            data-testid="atividades-category-dropdown-menu"
            className="absolute left-0 right-0 top-full mt-1.5 z-40 rounded-xl border border-[#D4AF37]/35 bg-[#121218] shadow-2xl overflow-hidden py-1"
          >
            {availableCategories.map((cat) => {
              const Icon = cat.icon;
              const isAllowed =
                !imprisonedMode || cat.id === 'desenvolvimento' || cat.id === 'relacionamentos';
              const isActive = effectiveId === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="option"
                  aria-selected={isActive}
                  data-testid={`atividades-cat-${cat.id}`}
                  disabled={!isAllowed}
                  onClick={() => {
                    if (!isAllowed) return;
                    playUiClick();
                    setActiveCategory(cat.id);
                    setCategoryMenuOpen(false);
                    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
                  }}
                  className={`w-full flex items-center justify-between gap-2.5 px-3.5 py-2.5 text-sm font-medium transition-colors text-left ${
                    !isAllowed
                      ? 'text-[#6E6A63] opacity-50 cursor-not-allowed'
                      : isActive
                      ? cat.id === 'crimes'
                        ? 'bg-[#991B1B]/35 text-[#F4F1EA] cursor-pointer'
                        : 'bg-[#D4AF37]/20 text-[#F5D77A] cursor-pointer'
                      : 'text-[#D8D3CA] hover:bg-white/5 hover:text-[#F4F1EA] cursor-pointer'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5 min-w-0">
                    {!isAllowed ? (
                      <Lock className="w-4 h-4 shrink-0" />
                    ) : (
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          cat.id === 'crimes'
                            ? 'text-red-400'
                            : isActive
                            ? 'text-[#D4AF37]'
                            : 'text-[#9C978E]'
                        }`}
                      />
                    )}
                    <span className="break-words">{cat.label}</span>
                  </span>
                  {isActive && <Check className="w-4 h-4 text-[#D4AF37] shrink-0" />}
                </button>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  if (police.imprisoned) {
    const doneActivities = police.prisonActivitiesDoneThisMonth || [];
    const nearRelease = !police.isLifeSentence && police.prisonDaysLeft <= 30;
    const workshopDone = doneActivities.includes('prison_work_program');
    const cafeteriaDone = doneActivities.includes('prison_serve_food');
    const paroleElig = getParoleEligibility(state);
    const activePrisonCat = activeCategory === 'relacionamentos' ? 'relacionamentos' : 'desenvolvimento';

    return (
      <div className="space-y-4" data-testid="prison-activities-panel">
        {/* Dropdown selector keeping all categories visible (disabled when locked) */}
        {renderCategorySelector(true)}

        {activePrisonCat === 'relacionamentos' ? (
          <RelacionamentosTab
            state={state}
            onRelAction={onRelAction}
            onSelectPerson={onSelectPerson}
          />
        ) : (
          <>
          <section className="rounded-xl border border-amber-700/45 bg-[#171410] p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Lock className="w-4 h-4 text-amber-400 shrink-0" />
                <h2 className="font-display text-sm sm:text-base font-bold text-[#F4F1EA]">
                  Atividades no Presídio
                </h2>
              </div>
              <span className="font-mono-num text-xs font-semibold text-amber-300">
                {police.isLifeSentence
                  ? 'Prisão Perpétua'
                  : `Restam ${formatPrisonRemaining(police.prisonDaysLeft, police.isLifeSentence)}`}
              </span>
            </div>

            <p className="text-xs text-[#C5C0B8] leading-relaxed">
              {police.isLifeSentence
                ? 'Você cumpre Prisão Perpétua. Ainda assim, pode trabalhar internamente e manter contato com sua família e relacionamentos.'
                : nearRelease
                ? 'Falta apenas um mês para o fim da sua pena. As atividades internas estão encerradas enquanto aguarda a liberação.'
                : 'Enquanto cumpre pena, suas atividades externas ficam suspensas. Trabalhe na oficina e no refeitório para melhorar sua conduta e reduzir a sentença.'}
            </p>

            <div className="grid grid-cols-3 gap-2 text-[11px]">
              <div className="rounded-lg border border-white/10 bg-[#141418] p-2.5">
                <div className="text-[#9C978E]">Pena Cumprida</div>
                <div className="font-mono-num font-bold text-[#F4F1EA] mt-0.5">
                  {police.isLifeSentence ? 'Perpétua' : `${paroleElig.servedPct}%/${paroleElig.requiredPct}%`}
                </div>
              </div>
              <div className="rounded-lg border border-white/10 bg-[#141418] p-2.5">
                <div className="text-[#9C978E]">Boa Conduta</div>
                <div className="font-mono-num font-bold text-emerald-400 mt-0.5">
                  {paroleElig.goodBehavior}%/{paroleElig.minGoodBehavior}%
                </div>
              </div>
              <div className="rounded-lg border border-white/10 bg-[#141418] p-2.5">
                <div className="text-[#9C978E]">Respeito</div>
                <div className="font-mono-num font-bold text-[#D4AF37] mt-0.5">
                  {police.prisonRespect}/100
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                data-testid="open-prison-workshop-btn"
                disabled={workshopDone || nearRelease}
                onClick={() => {
                  playUiClick();
                  setShowWorkshopModal(true);
                }}
                className="btn-tactile text-left p-4 rounded-xl border border-emerald-700/45 bg-[#111D17] hover:bg-[#17281F] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-sm font-bold text-emerald-300">
                    {workshopDone ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                    ) : (
                      <Hammer className="w-4 h-4 shrink-0" />
                    )}
                    <span>Oficina da Penitenciária</span>
                  </span>
                </div>
              </button>

              <button
                type="button"
                data-testid="open-prison-cafeteria-btn"
                disabled={cafeteriaDone || nearRelease}
                onClick={() => {
                  playUiClick();
                  setShowCafeteriaModal(true);
                }}
                className="btn-tactile text-left p-4 rounded-xl border border-emerald-700/45 bg-[#111D17] hover:bg-[#17281F] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-sm font-bold text-emerald-300">
                    {cafeteriaDone ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                    ) : (
                      <UtensilsCrossed className="w-4 h-4 shrink-0" />
                    )}
                    <span>Refeitório do Presídio</span>
                  </span>
                </div>
              </button>
            </div>
          </section>
          <PrisonExtraPanel
            state={state}
            onJoinFaction={(factionId) =>
              onPrisonExtraAction?.({ type: 'join_prison_faction', factionId })
            }
            onBuyContraband={(itemId) =>
              onPrisonExtraAction?.({ type: 'buy_contraband', itemId })
            }
            onFamilyVisit={() => onPrisonExtraAction?.({ type: 'prison_family_visit' })}
            onOrderHit={() => onPrisonExtraAction?.({ type: 'prison_order_hit' })}
          />
          </>
        )}

        {showWorkshopModal && (
          <PrisonWorkshopModal
            onCancel={() => setShowWorkshopModal(false)}
            onComplete={({ stonesBroken, perfectStrikes }) => {
              setShowWorkshopModal(false);
              onPoliceAction?.({ type: 'prison_work_program', stonesBroken, perfectStrikes });
            }}
          />
        )}

        {showCafeteriaModal && (
          <PrisonCafeteriaModal
            onCancel={() => setShowCafeteriaModal(false)}
            onComplete={({ servedPlates, targetPlates, spills }) => {
              setShowCafeteriaModal(false);
              onPoliceAction?.({
                type: 'prison_serve_food',
                servedPlates,
                targetPlates,
                spills,
              });
            }}
          />
        )}
      </div>
    );
  }

  return (
    <div className="space-y-3.5 sm:space-y-5">
      {/* Category Dropdown Selector */}
      {renderCategorySelector(false)}

      {/* ==================== CATEGORIA: DESENVOLVIMENTO ==================== */}
      {activeCategory === 'desenvolvimento' && (
        <div className="space-y-3.5 sm:space-y-5">
          <section className="rounded-xl border border-white/10 bg-[#121216] p-3.5 sm:p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Sparkles className="w-4 h-4 text-[#D4AF37] shrink-0" />
                <h2 className="font-display text-sm sm:text-base font-bold text-[#F4F1EA]">
                  Atividades
                </h2>
              </div>
            </div>

            {character.age <= 3 ? (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <button
                  type="button"
                  data-testid="baby-play-blocks-btn"
                  disabled={isDoneThisMonth('baby_play_blocks')}
                  onClick={() => onAction({ type: 'baby_play_blocks' })}
                  className="text-left p-3.5 rounded-lg border border-white/10 bg-[#17171D] hover:border-[#D4AF37]/50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                >
                  <span className="text-xs sm:text-sm font-semibold text-[#F4F1EA] inline-flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#D4AF37] shrink-0" />
                    <span>Brincar com Blocos</span>
                  </span>
                </button>

                <button
                  type="button"
                  data-testid="baby-storytime-btn"
                  disabled={isDoneThisMonth('baby_storytime')}
                  onClick={() => onAction({ type: 'baby_storytime' })}
                  className="text-left p-3.5 rounded-lg border border-white/10 bg-[#17171D] hover:border-[#D4AF37]/50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                >
                  <span className="text-xs sm:text-sm font-semibold text-[#F4F1EA] inline-flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-sky-400 shrink-0" />
                    <span>Ouvir Histórias</span>
                  </span>
                </button>

                <button
                  type="button"
                  data-testid="baby-nap-care-btn"
                  disabled={isDoneThisMonth('baby_nap_care')}
                  onClick={() => onAction({ type: 'baby_nap_care' })}
                  className="text-left p-3.5 rounded-lg border border-white/10 bg-[#17171D] hover:border-[#D4AF37]/50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                >
                  <span className="text-xs sm:text-sm font-semibold text-[#F4F1EA] inline-flex items-center gap-2">
                    <Smile className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Tirar Soneca</span>
                  </span>
                </button>
              </div>
            ) : isAdult ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                <button
                  type="button"
                  data-testid="open-book-minigame-btn"
                  disabled={isDoneThisMonth('study_intel')}
                  onClick={() => setShowBookModal(true)}
                  className="text-left p-3.5 rounded-lg border border-[#D4AF37]/35 bg-[#1B1811] hover:border-[#D4AF37] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                >
                  <span className="text-xs sm:text-sm font-semibold text-[#F4F1EA] inline-flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-[#D4AF37] shrink-0" />
                    <span>Ler Livro</span>
                  </span>
                </button>

                <button
                  type="button"
                  data-testid="dev-make-friend-btn"
                  disabled={police.imprisoned || isDoneThisMonth('make_friend')}
                  onClick={() => onRelAction({ type: 'make_friend' })}
                  className="text-left p-3.5 rounded-lg border border-white/10 bg-[#17171D] hover:border-[#D4AF37]/50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                >
                  <span className="text-xs sm:text-sm font-semibold text-[#F4F1EA] inline-flex items-center gap-2">
                    <UserPlus className="w-4 h-4 text-sky-400 shrink-0" />
                    <span>Fazer Amizade</span>
                  </span>
                </button>

                <button
                  type="button"
                  data-testid="dev-date-new-btn"
                  disabled={police.imprisoned || hasActivePartner || isDoneThisMonth('date_new')}
                  onClick={() => onRelAction({ type: 'date_new' })}
                  className="text-left p-3.5 rounded-lg border border-rose-500/30 bg-[#1C1418] hover:border-rose-400/60 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                >
                  <span className="text-xs sm:text-sm font-semibold text-[#F4F1EA] inline-flex items-center gap-2">
                    <Heart className="w-4 h-4 text-rose-400 shrink-0" />
                    <span>Procurar Romance</span>
                  </span>
                </button>

                <button
                  type="button"
                  data-testid="practice-prestige-btn"
                  disabled={isDoneThisMonth('practice_prestige')}
                  onClick={() => onAction({ type: 'practice_prestige' })}
                  className="text-left p-3.5 rounded-lg border border-white/10 bg-[#17171D] hover:border-[#D4AF37]/50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                >
                  <span className="text-xs sm:text-sm font-semibold text-[#F4F1EA] inline-flex items-center gap-2">
                    <Users className="w-4 h-4 text-sky-400 shrink-0" />
                    <span>Círculos Sociais</span>
                  </span>
                </button>

                <button
                  type="button"
                  data-testid="relax-happiness-btn"
                  disabled={isDoneThisMonth('relax_happiness')}
                  onClick={() => onAction({ type: 'relax_happiness' })}
                  className="text-left p-3.5 rounded-lg border border-white/10 bg-[#17171D] hover:border-[#D4AF37]/50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                >
                  <span className="text-xs sm:text-sm font-semibold text-[#F4F1EA] inline-flex items-center gap-2">
                    <Smile className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Lazer &amp; Descanso</span>
                  </span>
                </button>

                <button
                  type="button"
                  data-testid="dev-music-btn"
                  disabled={isDoneThisMonth('dev_music')}
                  onClick={() => onAction({ type: 'dev_music' })}
                  className="text-left p-3.5 rounded-lg border border-white/10 bg-[#17171D] hover:border-[#D4AF37]/50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                >
                  <span className="text-xs sm:text-sm font-semibold text-[#F4F1EA] inline-flex items-center gap-2">
                    <Music className="w-4 h-4 text-sky-400 shrink-0" />
                    <span>Ouvir Música</span>
                  </span>
                </button>

                <button
                  type="button"
                  data-testid="dev-meditate-btn"
                  disabled={isDoneThisMonth('dev_meditate')}
                  onClick={() => onAction({ type: 'dev_meditate' })}
                  className="text-left p-3.5 rounded-lg border border-white/10 bg-[#17171D] hover:border-[#D4AF37]/50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                >
                  <span className="text-xs sm:text-sm font-semibold text-[#F4F1EA] inline-flex items-center gap-2">
                    <Wind className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Caminhar e Meditar</span>
                  </span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5" data-testid="youth-dynamics-section">
                <button
                  type="button"
                  data-testid="open-book-minigame-btn"
                  disabled={!isReadingUnlocked || isDoneThisMonth('study_intel')}
                  onClick={() => {
                    if (isReadingUnlocked) setShowBookModal(true);
                  }}
                  className="text-left p-3.5 rounded-lg border border-[#D4AF37]/30 bg-[#1B1811] hover:border-[#D4AF37] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                >
                  <span className="text-xs sm:text-sm font-semibold text-[#F4F1EA] inline-flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-[#D4AF37] shrink-0" />
                    <span>{character.age < 12 ? 'Ler Livros Infantis' : 'Ler Livro'}</span>
                  </span>
                </button>

                <button
                  type="button"
                  data-testid="dev-make-friend-btn"
                  disabled={police.imprisoned || isDoneThisMonth('make_friend')}
                  onClick={() => onRelAction({ type: 'make_friend' })}
                  className="text-left p-3.5 rounded-lg border border-white/10 bg-[#17171D] hover:border-[#D4AF37]/50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                >
                  <span className="text-xs sm:text-sm font-semibold text-[#F4F1EA] inline-flex items-center gap-2">
                    <UserPlus className="w-4 h-4 text-sky-400 shrink-0" />
                    <span>Fazer Amizade</span>
                  </span>
                </button>

                {character.age >= 16 && (
                  <button
                    type="button"
                    data-testid="dev-date-new-btn"
                    disabled={police.imprisoned || hasActivePartner || isDoneThisMonth('date_new')}
                    onClick={() => onRelAction({ type: 'date_new' })}
                    className="text-left p-3.5 rounded-lg border border-rose-500/30 bg-[#1C1418] hover:border-rose-400/60 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                  >
                    <span className="text-xs sm:text-sm font-semibold text-[#F4F1EA] inline-flex items-center gap-2">
                      <Heart className="w-4 h-4 text-rose-400 shrink-0" />
                      <span>Procurar Romance</span>
                    </span>
                  </button>
                )}

                {character.age >= 4 && character.age <= 11 && (
                  <button
                    type="button"
                    data-testid="youth-street-play-btn"
                    disabled={isDoneThisMonth('youth_street_play')}
                    onClick={() => onAction({ type: 'youth_street_play' })}
                    className="text-left p-3.5 rounded-lg border border-white/10 bg-[#17171D] hover:border-[#D4AF37]/50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                  >
                    <span className="text-xs sm:text-sm font-semibold text-[#F4F1EA] inline-flex items-center gap-2">
                      <Smile className="w-4 h-4 text-sky-400 shrink-0" />
                      <span>Brincar na Rua / Bola</span>
                    </span>
                  </button>
                )}

                {character.age >= 8 && character.age <= 13 && (
                  <button
                    type="button"
                    data-testid="youth-errands-btn"
                    disabled={isDoneThisMonth('youth_errands')}
                    onClick={() => onAction({ type: 'youth_errands' })}
                    className="text-left p-3.5 rounded-lg border border-white/10 bg-[#17171D] hover:border-[#D4AF37]/50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                  >
                    <span className="text-xs sm:text-sm font-semibold text-[#F4F1EA] inline-flex items-center gap-2">
                      <Users className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span>Recados no Comércio</span>
                    </span>
                  </button>
                )}

                {character.age >= 13 && character.age <= 17 && (
                  <button
                    type="button"
                    data-testid="youth-apprentice-btn"
                    disabled={isDoneThisMonth('youth_apprentice')}
                    onClick={() => onAction({ type: 'youth_apprentice' })}
                    className="text-left p-3.5 rounded-lg border border-white/10 bg-[#17171D] hover:border-[#D4AF37]/50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                  >
                    <span className="text-xs sm:text-sm font-semibold text-[#F4F1EA] inline-flex items-center gap-2">
                      <Briefcase className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span>Trabalho de Aprendiz</span>
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  data-testid="dev-music-btn"
                  disabled={isDoneThisMonth('dev_music')}
                  onClick={() => onAction({ type: 'dev_music' })}
                  className="text-left p-3.5 rounded-lg border border-white/10 bg-[#17171D] hover:border-[#D4AF37]/50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                >
                  <span className="text-xs sm:text-sm font-semibold text-[#F4F1EA] inline-flex items-center gap-2">
                    <Music className="w-4 h-4 text-sky-400 shrink-0" />
                    <span>Ouvir Música</span>
                  </span>
                </button>

                <button
                  type="button"
                  data-testid="dev-meditate-btn"
                  disabled={isDoneThisMonth('dev_meditate')}
                  onClick={() => onAction({ type: 'dev_meditate' })}
                  className="text-left p-3.5 rounded-lg border border-white/10 bg-[#17171D] hover:border-[#D4AF37]/50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                >
                  <span className="text-xs sm:text-sm font-semibold text-[#F4F1EA] inline-flex items-center gap-2">
                    <Wind className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Caminhar e Meditar</span>
                  </span>
                </button>

                <button
                  type="button"
                  data-testid="youth-relax-btn"
                  disabled={isDoneThisMonth('relax_happiness')}
                  onClick={() => onAction({ type: 'relax_happiness' })}
                  className="text-left p-3.5 rounded-lg border border-white/10 bg-[#17171D] hover:border-[#D4AF37]/50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                >
                  <span className="text-xs sm:text-sm font-semibold text-[#F4F1EA] inline-flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#D4AF37] shrink-0" />
                    <span>Tempo Livre em Casa</span>
                  </span>
                </button>
              </div>
            )}

            {isAdult && membership && !police.imprisoned && (
              <div className="pt-2 border-t border-white/8 flex justify-end">
                <button
                  type="button"
                  data-testid="abandon-family-btn"
                  onClick={() => onAction({ type: 'abandon_crime' })}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-red-800/60 bg-red-950/30 hover:bg-red-900/40 text-xs font-medium text-red-200 cursor-pointer"
                >
                  <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                  Abandonar Família
                </button>
              </div>
            )}
          </section>
        </div>
      )}

      {/* ==================== CATEGORIA: EDUCAÇÃO ==================== */}
      {activeCategory === 'educacao' && (
        <div className="space-y-3.5 sm:space-y-5">
          <section
            data-testid="educacao-panel"
            className="rounded-xl border border-[#D4AF37]/25 bg-[#121216] p-3.5 sm:p-5 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <GraduationCap className="w-4 h-4 text-[#D4AF37] shrink-0" />
                <h2 className="font-display text-sm sm:text-base font-bold text-[#F4F1EA]">
                  Educação
                </h2>
              </div>
            </div>

              <div className="space-y-4">

                {/* Faculdade (transferida para Educação) */}
                <section
                  data-testid="faculdade-section"
                  className="rounded-xl border border-white/10 bg-[#15151B] p-3.5 sm:p-4 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <GraduationCap className="w-4 h-4 text-[#D4AF37] shrink-0" />
                      <h3 className="font-display text-sm sm:text-base font-bold text-[#F4F1EA]">
                        Faculdade
                      </h3>
                    </div>
                    <span className="font-mono-num text-xs text-[#D4AF37] whitespace-nowrap shrink-0">
                      {character.completedDegrees.length}/{UNIVERSITY_COURSES.length} diplomas
                    </span>
                  </div>

                  {police.fugitive && (
                    <div className="flex items-start gap-2 rounded-lg border border-red-700/60 bg-[#231014] p-3 text-xs text-red-200">
                      <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                      <span>
                        <strong>Direitos Civis Suspensos (Foragido):</strong> Você não pode cursar faculdade enquanto for procurado pela polícia.
                      </span>
                    </div>
                  )}

                  {police.imprisoned ? (
                    <p className="text-xs text-[#9C978E]">A matrícula universitária fica suspensa durante o cumprimento de pena.</p>
                  ) : police.fugitive ? null : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5" data-testid="university-courses-grid">
                      {UNIVERSITY_COURSES.map((course) => {
                        const completed = character.completedDegrees.includes(course.id);
                        const enrolled = character.enrolledCourseId === course.id;
                        const lockedOther = Boolean(character.enrolledCourseId && !enrolled);
                        const meetsIntel = attr.inteligencia >= course.minIntelligence;

                        if (enrolled && activeCourse) {
                          const perf = Math.max(0, Math.min(100, character.coursePerformance ?? 60));
                          const perfBarColor =
                            perf >= 75 ? 'bg-emerald-500' : perf >= 50 ? 'bg-amber-500' : 'bg-red-500';
                          const perfStatus =
                            perf >= 85
                              ? 'Destaque'
                              : perf >= 70
                              ? 'Bom'
                              : perf >= 50
                              ? 'Regular'
                              : 'Em risco';
                          const perfStatusColor =
                            perf >= 70 ? 'text-emerald-400' : perf >= 50 ? 'text-amber-300' : 'text-red-400';

                          return (
                            <div
                              key={course.id}
                              data-testid="enrolled-course-card"
                              className="p-3.5 rounded-lg border border-[#D4AF37] bg-[#1E1A10] flex flex-col justify-between gap-2.5"
                            >
                              <div className="space-y-2">
                                <div className="flex items-center justify-between gap-2 text-[11px]">
                                  <span className="font-semibold text-[#D4AF37] inline-flex items-center gap-1">
                                    <Clock className="w-3 h-3 shrink-0" />
                                    <span>Cursando</span>
                                  </span>
                                  <span className="font-mono-num text-[#F4F1EA]">
                                    {character.courseMonthsCompleted}/{activeCourse.durationMonths} meses ({courseProgressPct}%)
                                  </span>
                                </div>

                                <div>
                                  <div className="text-sm font-bold text-[#F4F1EA]">{course.name}</div>
                                  <div className="text-[11px] font-mono-num text-red-400 mt-0.5">
                                    -{formatCurrency(course.tuition)}/mês
                                  </div>
                                </div>

                                <div className="space-y-1">
                                  <div className="flex items-center justify-between text-[11px] text-[#C5C0B8]">
                                    <span>Progresso</span>
                                    <span className="font-mono-num text-[#D4AF37]">{courseProgressPct}%</span>
                                  </div>
                                  <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                                    <div
                                      className="h-full rounded-full bg-[#D4AF37] transition-all"
                                      style={{ width: `${courseProgressPct}%` }}
                                    />
                                  </div>
                                </div>

                                <div className="space-y-1">
                                  <div className="flex items-center justify-between gap-1 text-[11px]">
                                    <span className="text-[#E4E0D8]">Desempenho</span>
                                    <span className={`font-mono-num font-bold ${perfStatusColor}`}>
                                      {perf}/100 · {perfStatus}
                                    </span>
                                  </div>
                                  <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                                    <div
                                      className={`h-full rounded-full transition-all ${perfBarColor}`}
                                      style={{ width: `${perf}%` }}
                                    />
                                  </div>
                                </div>
                              </div>

                              <div className="grid grid-cols-2 gap-2 pt-1">
                                <button
                                  type="button"
                                  disabled={perf >= 100 || isDoneThisMonth('study_course')}
                                  onClick={() => onAction({ type: 'study_course' })}
                                  className="inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-lg bg-[#D4AF37] hover:bg-[#E2BE48] disabled:opacity-45 disabled:cursor-not-allowed text-[#09090B] text-[11px] font-semibold cursor-pointer transition-colors"
                                >
                                  <BookOpen className="w-3.5 h-3.5 shrink-0" />
                                  <span>{perf >= 100 ? 'Máximo' : 'Estudar mais!'}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDropCourse(true)}
                                  className="inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-lg border border-red-800/60 bg-red-950/35 hover:bg-red-900/45 text-red-200 text-[11px] font-semibold cursor-pointer transition-colors"
                                >
                                  <XCircle className="w-3.5 h-3.5 shrink-0" />
                                  <span>Desistir</span>
                                </button>
                              </div>
                            </div>
                          );
                        }

                        return (
                          <div
                            key={course.id}
                            className={`p-3.5 rounded-lg border flex flex-col justify-between gap-2.5 ${
                              completed
                                ? 'border-emerald-600/50 bg-[#121D17]'
                                : 'border-white/10 bg-[#17171D]'
                            }`}
                          >
                            <div className="space-y-1">
                              <div className="flex items-center justify-between gap-2 text-[11px]">
                                <span className="text-[#9C978E]">{course.area}</span>
                                <span className="font-mono-num text-[#D4AF37]">{course.durationMonths} meses</span>
                              </div>
                              <div className="text-sm font-bold text-[#F4F1EA] flex items-center gap-1.5">
                                {completed && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
                                <span>{course.name}</span>
                              </div>
                              <p className="text-[11px] text-[#A6A199] leading-snug">{course.description}</p>
                              <div className="text-[11px] font-mono-num text-[#C5C0B8] pt-0.5">
                                <span className="text-red-400 font-semibold">
                                  {formatCurrency(course.tuition)}/mês
                                </span>{' '}
                                · Requisito: Inteligência {course.minIntelligence}
                              </div>
                            </div>

                            <button
                              type="button"
                              disabled={completed || lockedOther}
                              onClick={() => onAction({ type: 'enroll_course', courseId: course.id })}
                              className={`w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
                                completed
                                  ? 'bg-emerald-950/60 text-emerald-300 cursor-default'
                                  : lockedOther
                                  ? 'bg-[#22222A] text-[#9C978E] cursor-not-allowed'
                                  : meetsIntel
                                  ? 'bg-[#991B1B] hover:bg-[#B91C1C] text-[#F4F1EA] cursor-pointer'
                                  : 'bg-[#1D1D24] text-[#A6A199] hover:text-[#F4F1EA] cursor-pointer'
                              }`}
                            >
                              {completed ? (
                                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                              ) : lockedOther ? (
                                <Lock className="w-3.5 h-3.5 shrink-0" />
                              ) : (
                                <GraduationCap className="w-3.5 h-3.5 shrink-0" />
                              )}
                              <span>
                                {completed
                                  ? 'Diploma Conquistado'
                                  : lockedOther
                                  ? 'Conclua o curso atual'
                                  : `Matricular (${formatCurrency(course.tuition)}/mês)`}
                              </span>
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>
              </div>
          </section>
        </div>
      )}

      {/* ==================== CATEGORIA: BEM-ESTAR (COMPACTO + ESPECIALISTAS COM PERFIL) ==================== */}
      {activeCategory === 'bem_estar' && (
        <div className="space-y-3" data-testid="bem-estar-panel">
          {/* Faixa compacta: Treino & Condicionamento (12+ anos) */}
          {(isGymVisible || isBoxingVisible) && (
            <section className="rounded-xl border border-white/10 bg-[#121216] p-3 sm:p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <Dumbbell className="w-4 h-4 text-emerald-400 shrink-0" />
                  <h2 className="font-display text-xs sm:text-sm font-bold text-[#F4F1EA] whitespace-nowrap">
                    Treino &amp; Condicionamento
                  </h2>
                </div>
                <span className="font-mono-num text-[10px] sm:text-[11px] text-[#A6A199] text-right leading-tight ml-auto shrink-0 flex flex-col items-end sm:flex-row sm:items-center sm:gap-1">
                  <span>Força Nível {strengthInfo.level}</span>
                  <span>({strengthInfo.score}/{MAX_STRENGTH_SCORE})</span>
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {isGymVisible && (
                  <button
                    type="button"
                    data-testid="open-gym-minigame-btn"
                    disabled={police.imprisoned || isDoneThisMonth('train_vitality')}
                    onClick={() => setShowGymModal(true)}
                    className="flex items-center justify-between gap-2 text-left px-3 py-3 rounded-lg border border-white/10 bg-[#17171D] hover:border-emerald-400/50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                  >
                    <div className="text-xs font-semibold text-[#F4F1EA] inline-flex items-center gap-1.5">
                      <Dumbbell className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span>Academia (Supino)</span>
                    </div>
                    <span className="text-[11px] font-semibold text-emerald-400 shrink-0">Treinar</span>
                  </button>
                )}

                {isBoxingVisible && (
                  <button
                    type="button"
                    data-testid="open-boxing-minigame-btn"
                    disabled={police.imprisoned || isDoneThisMonth('boxing_match')}
                    onClick={() => setShowBoxingModal(true)}
                    className="flex items-center justify-between gap-2 text-left px-3 py-3 rounded-lg border border-[#991B1B]/45 bg-[#1B1316] hover:border-[#D4AF37]/60 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                  >
                    <div className="text-xs font-semibold text-[#F4F1EA] inline-flex items-center gap-1.5">
                      <Swords className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                      <span>Luta de Boxe</span>
                    </div>
                    <span className="text-[11px] font-semibold text-[#D4AF37] shrink-0">Lutar</span>
                  </button>
                )}
              </div>
            </section>
          )}

          {/* Bloco compacto unificado: Especialistas de Saúde (Médicos / Psicólogos) */}
          <section className="rounded-xl border border-white/10 bg-[#121216] p-3 sm:p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Stethoscope className="w-4 h-4 text-[#D4AF37] shrink-0" />
                <h2 className="font-display text-xs sm:text-sm font-bold text-[#F4F1EA]">
                  Especialistas de Saúde
                </h2>
                {isAdult && (
                  <span className="text-[10px] text-[#9C978E]">
                    · Plano {activeHealthPlan.name}
                  </span>
                )}
              </div>

              {isAdult && (
                <div className="inline-flex rounded-lg border border-white/10 bg-[#0D0D12] p-0.5">
                  <button
                    type="button"
                    data-testid="bem-estar-subtab-medicos"
                    onClick={() => {
                      playUiClick();
                      setWellnessSubTab('medicos');
                    }}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer inline-flex items-center gap-1 ${
                      wellnessSubTab === 'medicos'
                        ? 'bg-[#D4AF37] text-[#09090B]'
                        : 'text-[#B5B0A8] hover:text-[#F4F1EA]'
                    }`}
                  >
                    <Stethoscope className="w-3 h-3 shrink-0" />
                    <span>Médicos ({DOCTOR_PROFILES.length})</span>
                  </button>
                  <button
                    type="button"
                    data-testid="bem-estar-subtab-psicologos"
                    onClick={() => {
                      playUiClick();
                      setWellnessSubTab('psicologos');
                    }}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer inline-flex items-center gap-1 ${
                      wellnessSubTab === 'psicologos'
                        ? 'bg-sky-500 text-[#09090B]'
                        : 'text-[#B5B0A8] hover:text-[#F4F1EA]'
                    }`}
                  >
                    <Brain className="w-3 h-3 shrink-0" />
                    <span>Psicólogos ({PSYCHOLOGIST_PROFILES.length})</span>
                  </button>
                </div>
              )}
            </div>

            {activeIllness && (
              <div className="rounded-lg border border-lime-500/45 bg-[#132014] px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 text-lime-200 font-semibold">
                  <Biohazard className="w-3.5 h-3.5 text-lime-400 shrink-0" />
                  <span>Condição ativa: {activeIllness.name}</span>
                </span>
                {idealDoctor && isAdult && (
                  <span className="text-[11px] text-lime-300">
                    Indicado: {idealDoctor.name}
                  </span>
                )}
              </div>
            )}

              <>
                {/* Sub-aba Médicos */}
                {wellnessSubTab === 'medicos' && (
                  <div
                    data-testid="doctors-list"
                    className="grid grid-cols-1 md:grid-cols-2 gap-2"
                  >
                    {DOCTOR_PROFILES.map((doc) => {
                      const cost = getDoctorConsultationCost(state, doc.specialtyId, doc.id);
                      const isRecommended =
                        Boolean(activeIllness) && activeIllness!.specialty === doc.specialtyId;
                      const canAfford = finances.cash >= cost;
                      const doctorDone = isDoneThisMonth('medical_checkup');
                      return (
                        <div
                          key={doc.id}
                          className={`flex items-center gap-2.5 p-2.5 rounded-lg border transition-colors ${
                            isRecommended
                              ? 'border-lime-500/60 bg-[#142116]'
                              : 'border-white/10 bg-[#17171D]'
                          }`}
                        >
                          <button
                            type="button"
                            data-testid={`specialist-profile-btn-${doc.id}`}
                            title={`Ver ficha de ${doc.name}`}
                            onClick={() =>
                              onSelectSpecialist?.({
                                kind: 'specialist',
                                role: 'medico',
                                profile: doc,
                              })
                            }
                            className="shrink-0 rounded-lg border border-white/12 hover:border-[#D4AF37] overflow-hidden cursor-pointer transition-colors"
                          >
                            <AvatarPortrait avatar={doc.avatar} age={doc.age} size={44} />
                          </button>

                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex items-start justify-between gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  onSelectSpecialist?.({
                                    kind: 'specialist',
                                    role: 'medico',
                                    profile: doc,
                                  })
                                }
                                className="text-xs font-semibold text-[#F4F1EA] hover:text-[#D4AF37] text-left leading-snug break-words cursor-pointer"
                              >
                                {doc.name}
                              </button>
                              <span className="font-mono-num text-[11px] font-bold text-emerald-400 shrink-0">
                                {cost === 0 ? '$0' : formatCurrency(cost)}
                              </span>
                            </div>
                            <div className="flex flex-wrap items-center justify-between gap-1 text-[10px]">
                              <span className="text-[#D4AF37] font-medium leading-snug break-words">
                                {doc.specialtyLabel}
                                {isRecommended ? ' · Ideal' : ''}
                              </span>
                              <span className="font-mono-num text-[#A6A199] shrink-0">
                                {doc.efficacy}%
                              </span>
                            </div>
                            <div className="h-1 rounded-full bg-white/8 overflow-hidden">
                              <div
                                className={`h-full rounded-full ${
                                  doc.efficacy >= 90
                                    ? 'bg-emerald-500'
                                    : doc.efficacy >= 80
                                    ? 'bg-[#D4AF37]'
                                    : 'bg-amber-500'
                                }`}
                                style={{ width: `${doc.efficacy}%` }}
                              />
                            </div>
                          </div>

                          <button
                            type="button"
                            data-testid={`doctor-card-${doc.id}`}
                            disabled={police.imprisoned || !canAfford || doctorDone}
                            onClick={() =>
                              onAction({
                                type: 'medical_checkup',
                                specialtyId: doc.specialtyId,
                                doctorId: doc.id,
                              })
                            }
                            className={`shrink-0 px-2.5 py-1.5 rounded-md text-[11px] font-semibold transition-colors ${
                              police.imprisoned || !canAfford || doctorDone
                                ? 'bg-white/5 text-[#7A766E] cursor-not-allowed opacity-50'
                                : isRecommended
                                ? 'bg-lime-500 hover:bg-lime-400 text-[#09090B] cursor-pointer'
                                : 'bg-[#D4AF37] hover:bg-[#E2BE48] text-[#09090B] cursor-pointer'
                            }`}
                          >
                            Consultar
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Sub-aba Psicólogos (Adultos) */}
                {wellnessSubTab === 'psicologos' && (
                  <div
                    data-testid="psychologists-list"
                    className="grid grid-cols-1 md:grid-cols-2 gap-2"
                  >
                    {PSYCHOLOGIST_PROFILES.map((psy) => {
                      const cost = getPsychologistConsultationCost(state, psy.id);
                      const canAfford = finances.cash >= cost;
                      const psyDone = isDoneThisMonth('psychologist_visit');
                      return (
                        <div
                          key={psy.id}
                          className="flex items-center gap-2.5 p-2.5 rounded-lg border border-white/10 bg-[#17171D]"
                        >
                          <button
                            type="button"
                            data-testid={`specialist-profile-btn-${psy.id}`}
                            title={`Ver ficha de ${psy.name}`}
                            onClick={() =>
                              onSelectSpecialist?.({
                                kind: 'specialist',
                                role: 'psicologo',
                                profile: psy,
                              })
                            }
                            className="shrink-0 rounded-lg border border-white/12 hover:border-sky-400 overflow-hidden cursor-pointer transition-colors"
                          >
                            <AvatarPortrait avatar={psy.avatar} age={psy.age} size={44} />
                          </button>

                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex items-start justify-between gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  onSelectSpecialist?.({
                                    kind: 'specialist',
                                    role: 'psicologo',
                                    profile: psy,
                                  })
                                }
                                className="text-xs font-semibold text-[#F4F1EA] hover:text-sky-300 text-left leading-snug break-words cursor-pointer"
                              >
                                {psy.name}
                              </button>
                              <span className="font-mono-num text-[11px] font-bold text-[#D4AF37] shrink-0">
                                {cost === 0 ? '$0' : formatCurrency(cost)}
                              </span>
                            </div>
                            <div className="flex flex-wrap items-center justify-between gap-1 text-[10px]">
                              <span className="text-sky-300 font-medium leading-snug break-words">
                                {psy.approach}
                              </span>
                              <span className="font-mono-num text-[#A6A199] shrink-0">
                                {psy.efficacy}%
                              </span>
                            </div>
                            <div className="h-1 rounded-full bg-white/8 overflow-hidden">
                              <div
                                className="h-full rounded-full bg-sky-400"
                                style={{ width: `${psy.efficacy}%` }}
                              />
                            </div>
                          </div>

                          <button
                            type="button"
                            data-testid={`psychologist-card-${psy.id}`}
                            disabled={police.imprisoned || !canAfford || psyDone}
                            onClick={() =>
                              onAction({
                                type: 'psychologist_visit',
                                psychologistId: psy.id,
                              })
                            }
                            className={`shrink-0 px-2.5 py-1.5 rounded-md text-[11px] font-semibold transition-colors ${
                              police.imprisoned || !canAfford || psyDone
                                ? 'bg-white/5 text-[#7A766E] cursor-not-allowed opacity-50'
                                : 'bg-sky-500 hover:bg-sky-400 text-[#09090B] cursor-pointer'
                            }`}
                          >
                            Sessão
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
          </section>

          <SecurityHabitsPanel
            state={state}
            onSelectSecurity={(tierId) => onSecurityAction?.(tierId)}
            onIndulgeHabit={(habitId) => onHabitAction?.({ type: 'indulge_habit', habitId })}
            onRehabHabit={(habitId) => onHabitAction?.({ type: 'rehab_habit', habitId })}
          />
        </div>
      )}

      {/* ==================== CATEGORIA: RELACIONAMENTOS ==================== */}
      {activeCategory === 'relacionamentos' && (
        <RelacionamentosTab
          state={state}
          onRelAction={onRelAction}
          onSelectPerson={onSelectPerson}
        />
      )}

      {/* ==================== CATEGORIA: CARREIRA (EMPREGOS) ==================== */}
      {activeCategory === 'carreira' && isAdult && (
        <div className="space-y-3.5 sm:space-y-5">
          {/* Carreira Profissional */}
          <section className="rounded-xl border border-white/10 bg-[#121216] p-3.5 sm:p-5 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Briefcase className="w-4 h-4 text-[#D4AF37] shrink-0" />
                <h2 className="font-display text-sm sm:text-base font-bold text-[#F4F1EA]">
                  Carreira Profissional
                </h2>
              </div>
              {character.job && !police.imprisoned && !police.fugitive && (
                <button
                  type="button"
                  onClick={() => onAction({ type: 'quit_job' })}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-900/60 bg-red-950/30 hover:bg-red-900/40 text-xs text-red-200 cursor-pointer whitespace-nowrap"
                >
                  <LogOut className="w-3.5 h-3.5 shrink-0" />
                  <span>Demissão</span>
                </button>
              )}
            </div>

            {police.fugitive && (
              <div className="flex items-start gap-2 rounded-lg border border-red-700/60 bg-[#231014] p-3 text-xs text-red-200">
                <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                <span>
                  <strong>Carreira Bloqueada (Foragido):</strong> Profissões formais ficam suspensas até regularizar sua situação.
                </span>
              </div>
            )}

            {character.job && !police.imprisoned && !police.fugitive && (
              <div
                className={`rounded-lg border p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${
                  character.jobAsCover
                    ? 'border-emerald-500/50 bg-[#101F18]'
                    : 'border-[#D4AF37]/35 bg-[#191711]'
                }`}
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#D4AF37]">
                    <ShieldCheck className={`w-4 h-4 shrink-0 ${character.jobAsCover ? 'text-emerald-400' : 'text-[#D4AF37]'}`} />
                    <span>
                      {character.job.title} ({formatCurrency(character.job.salary)}/ano)
                    </span>
                  </div>
                  <p className="text-[11px] text-[#C5C0B8] leading-snug">
                    {character.jobAsCover
                      ? `Fachada policial ATIVA (-${character.job.coverPower} suspeita/mês).`
                      : `Use como fachada para reduzir -${character.job.coverPower} suspeita/mês.`}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onAction({ type: 'toggle_job_cover' })}
                  className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                    character.jobAsCover
                      ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                      : 'bg-[#D4AF37] hover:bg-[#E2BE48] text-[#09090B]'
                  }`}
                >
                  {character.jobAsCover ? (
                    <ShieldOff className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span>{character.jobAsCover ? 'Desativar Fachada' : 'Usar como Fachada'}</span>
                </button>
              </div>
            )}

            {police.imprisoned ? (
              <p className="text-xs text-[#9C978E]">Empregos civis ficam suspensos durante o cumprimento de pena.</p>
            ) : police.fugitive ? null : (
              <div className="space-y-5">
                {/* Carreira Profissional (sem formação) */}
                <div className="space-y-2.5" data-testid="career-no-degree-section">
                  <div className="flex items-center gap-2">
                    <h3 className="text-xs sm:text-sm font-bold text-[#F4F1EA]">
                      Carreira Profissional (sem formação)
                    </h3>
                    <div className="h-px flex-1 bg-white/10" />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {JOBS_CATALOG.filter(
                      (job) => job.requiresDegree === false || !job.requiredDegreeId
                    ).map((job) => {
                      const isCurrent = character.job?.id === job.id;
                      const meetsStats =
                        attr.inteligencia >= job.minIntelligence &&
                        attr.reputacao >= job.minReputacao;
                      return (
                        <button
                          key={job.id}
                          type="button"
                          data-testid={`job-card-${job.id}`}
                          disabled={isCurrent}
                          onClick={() => onAction({ type: 'apply_job', jobId: job.id })}
                          className={`text-left p-3.5 rounded-lg border transition-colors ${
                            isCurrent
                              ? 'border-[#D4AF37] bg-[#1D1A12] cursor-default'
                              : meetsStats
                              ? 'border-white/12 bg-[#17171D] hover:border-[#D4AF37]/50 cursor-pointer'
                              : 'border-white/5 bg-[#141418] opacity-70 cursor-pointer'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-xs sm:text-sm font-semibold text-[#F4F1EA] inline-flex items-start gap-1.5 leading-snug">
                              <Briefcase className="w-3.5 h-3.5 text-[#D4AF37] shrink-0 mt-0.5" />
                              <span className="break-words">{job.title}</span>
                            </span>
                            {isCurrent && (
                              <span className="text-[10px] font-bold text-[#D4AF37] uppercase shrink-0">Atual</span>
                            )}
                          </div>
                          <div className="text-[11px] text-[#A6A199] leading-snug">{job.sector}</div>
                          <div className="font-mono-num text-xs text-[#D4AF37] mt-1.5 font-semibold leading-snug">
                            {formatCurrency(job.salary)} por ano · -{job.coverPower} suspeita por mês
                          </div>
                          <div className="text-[11px] mt-1 text-emerald-400 font-medium">
                            Sem formação exigida
                          </div>
                          {(job.minIntelligence > 0 || job.minReputacao > 0) && (
                            <div className="text-[10px] text-[#8E8A82] mt-0.5 leading-snug">
                              Requisito: Inteligência {job.minIntelligence} · Reputação {job.minReputacao}
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Carreira Profissional (superior) */}
                <div className="space-y-2.5" data-testid="career-degree-section">
                  <div className="flex items-center gap-2">
                    <h3 className="text-xs sm:text-sm font-bold text-[#F4F1EA]">
                      Carreira Profissional (superior)
                    </h3>
                    <div className="h-px flex-1 bg-white/10" />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {JOBS_CATALOG.filter(
                      (job) => job.requiresDegree !== false && Boolean(job.requiredDegreeId)
                    ).map((job) => {
                      const isCurrent = character.job?.id === job.id;
                      const hasDegree = character.completedDegrees.includes(job.requiredDegreeId);
                      const meetsStats =
                        attr.inteligencia >= job.minIntelligence &&
                        attr.reputacao >= job.minReputacao;
                      const ready = hasDegree && meetsStats;
                      return (
                        <button
                          key={job.id}
                          type="button"
                          data-testid={`job-card-${job.id}`}
                          disabled={isCurrent}
                          onClick={() => onAction({ type: 'apply_job', jobId: job.id })}
                          className={`text-left p-3.5 rounded-lg border transition-colors ${
                            isCurrent
                              ? 'border-[#D4AF37] bg-[#1D1A12] cursor-default'
                              : ready
                              ? 'border-white/12 bg-[#17171D] hover:border-[#D4AF37]/50 cursor-pointer'
                              : 'border-white/5 bg-[#141418] opacity-70 cursor-pointer'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-xs sm:text-sm font-semibold text-[#F4F1EA] inline-flex items-start gap-1.5 leading-snug">
                              <Briefcase className="w-3.5 h-3.5 text-[#D4AF37] shrink-0 mt-0.5" />
                              <span className="break-words">{job.title}</span>
                            </span>
                            {isCurrent && (
                              <span className="text-[10px] font-bold text-[#D4AF37] uppercase shrink-0">Atual</span>
                            )}
                          </div>
                          <div className="text-[11px] text-[#A6A199] leading-snug">{job.sector}</div>
                          <div className="font-mono-num text-xs text-[#D4AF37] mt-1.5 font-semibold leading-snug">
                            {formatCurrency(job.salary)} por ano · -{job.coverPower} suspeita por mês
                          </div>
                          <div className="text-[11px] mt-1">
                            <span className={hasDegree ? 'text-emerald-400 font-medium' : 'text-amber-400'}>
                              {hasDegree ? '✓' : '•'} {job.requiredDegreeName}
                            </span>
                          </div>
                          <div className="text-[10px] text-[#8E8A82] mt-0.5 leading-snug">
                            Requisito: Inteligência {job.minIntelligence} · Reputação {job.minReputacao}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </section>
        </div>
      )}

      {/* ==================== CATEGORIA: CRIMES (RENOMEADA DE ILÍCITAS) ==================== */}
      {activeCategory === 'crimes' && showCrimesCategory && (
        <section
          data-testid="atividades-crimes-section"
          className="rounded-xl border border-white/10 bg-[#121216] p-3.5 sm:p-5 space-y-3.5"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Skull className="w-4 h-4 text-[#B91C1C] shrink-0" />
              <h2 className="font-display text-sm sm:text-base font-bold text-[#F4F1EA]">
                Crimes
              </h2>
            </div>
            <span className="text-[11px] text-[#A6A199] shrink-0">
              Meta: {MIN_ORG_JOIN_REPUTATION}% Reputação
            </span>
          </div>

          {police.imprisoned ? (
            <p className="text-xs text-[#9C978E]">Você está preso. Utilize a aba Jurídico para ações internas.</p>
          ) : (
            <div className="space-y-4">
              {/* Operações Criminosas da Família (movidas do menu Famílias para Crimes) */}
              {membership && currentOrg && (
                <div
                  data-testid="family-crimes-section"
                  className="rounded-xl border border-[#D4AF37]/30 bg-[#171510] p-3.5 sm:p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#D4AF37]">
                        <OrgFlag orgId={currentOrg.id} countryCode={currentOrg.countryCode} size="xs" />
                        <span>{currentOrg.name} · Operações da Família</span>
                      </div>
                      <h3 className="font-display text-sm sm:text-base font-bold text-[#F4F1EA] mt-0.5">
                        Operações de {currentRankLabel} · {RANK_OPERATION_PROFILE[membership.rank].modeTitle}
                      </h3>
                      <p className="text-[11px] text-[#9C978E] mt-0.5">
                        {RANK_OPERATION_PROFILE[membership.rank].modeSummary}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                    {rankMissions.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        data-testid={`org-mission-btn-${m.id}`}
                        data-minigame-type={m.minigameType}
                        onClick={() => {
                          playUiClick();
                          setActiveMissionMinigame({
                            kind: m.minigameType,
                            missionId: m.id,
                            title: m.title,
                            description: m.description,
                          });
                        }}
                        className="btn-tactile text-left p-3.5 rounded-lg border border-white/10 bg-[#18181F] hover:border-[#D4AF37]/60 transition-colors cursor-pointer flex flex-col justify-between gap-2"
                      >
                        <div>
                          <div className="flex items-start gap-1.5 text-xs sm:text-sm font-semibold text-[#F4F1EA]">
                            <Target className="w-3.5 h-3.5 text-[#D4AF37] shrink-0 mt-0.5" />
                            <span>{m.title}</span>
                          </div>
                          <div className="text-[11px] text-[#A6A199] mt-1 leading-snug">{m.description}</div>
                        </div>
                        <div className="text-[11px] font-mono-num pt-1.5 border-t border-white/5 flex items-center justify-between gap-2">
                          <span className="text-emerald-400 font-semibold">+{formatCurrency(m.baseCash)}</span>
                          <span className="inline-flex items-center gap-1 text-[#F7DC7F] font-semibold">
                            <Gamepad2 className="w-3 h-3 shrink-0" />
                            <span>{m.minigameLabel}</span>
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Organization Target Selector (para quem ainda não pertence a uma família) */}
              {!membership && (
                <div className="rounded-lg border border-white/10 bg-[#17161C] p-3 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-1.5 text-xs">
                    <span className="font-semibold text-[#E4E0D8] inline-flex items-center gap-1.5">
                      <Crown className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                      <span>
                        {fatherOrg
                          ? 'Família do seu Pai (Reputação Exclusiva)'
                          : 'Família Alvo'}
                      </span>
                    </span>
                    {activeCrimeOrg && (
                      <span className="font-mono-num font-bold text-[#D4AF37]">
                        {activeCrimeOrg.name}: {getOrgReputation(state, activeCrimeOrg.id)}% / {MIN_ORG_JOIN_REPUTATION}%
                      </span>
                    )}
                  </div>

                  {fatherOrg && (
                    <p className="text-[11px] text-[#D4AF37]/90">
                      Por laço de sangue com seu pai, você só pode conquistar reputação junto à <strong>{fatherOrg.name}</strong>.
                    </p>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {organizations.map((org) => {
                      const rep = getOrgReputation(state, org.id);
                      const isSelected = activeCrimeOrg?.id === org.id;
                      const ready = rep >= MIN_ORG_JOIN_REPUTATION;
                      const isFatherOrg = fatherOrg?.id === org.id;
                      const lockedOut = Boolean(fatherOrg && !isFatherOrg);
                      return (
                        <button
                          key={org.id}
                          type="button"
                          data-testid={`select-crime-org-${org.id}`}
                          disabled={lockedOut}
                          onClick={() => {
                            if (!lockedOut) setSelectedCrimeOrgId(org.id);
                          }}
                          className={`text-left p-2.5 rounded-lg border transition-colors ${
                            lockedOut
                              ? 'border-white/5 bg-[#111116] opacity-40 cursor-not-allowed'
                              : isSelected
                              ? 'border-[#D4AF37] bg-[#221E15] cursor-pointer'
                              : 'border-white/10 bg-[#121217] hover:border-white/25 cursor-pointer'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="inline-flex items-center gap-1.5 min-w-0 text-[11px] font-semibold text-[#F4F1EA]">
                              <OrgFlag orgId={org.id} countryCode={org.countryCode} size="xs" />
                              <span className="break-words leading-snug">{org.name}</span>
                            </span>
                            <span
                              className={`text-[11px] font-mono-num font-bold shrink-0 ${
                                ready ? 'text-emerald-400' : 'text-[#D4AF37]'
                              }`}
                            >
                              {lockedOut ? <Lock className="w-3 h-3 text-[#8E8A82]" /> : `${rep}%`}
                            </span>
                          </div>
                          <div className="h-1.5 rounded-full bg-black/50 overflow-hidden mt-1.5">
                            <div
                              className={`h-full ${ready ? 'bg-emerald-500' : 'bg-[#D4AF37]'}`}
                              style={{ width: `${Math.min(100, rep)}%` }}
                            />
                          </div>
                          {isFatherOrg && (
                            <div className="text-[10px] text-[#D4AF37] mt-1 font-medium">
                              Família do Pai
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Crimes de Rua & Invasão */}
              <div className="space-y-2">
                {membership && (
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#A6A199]">
                    Ações de Rua &amp; Assaltos Independentes
                  </h3>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  {[
                    {
                      id: 'furto' as const,
                      title: 'Batedor de Carteiras',
                      reward: '$320',
                      risk: 'Risco Baixo',
                      repGain: '+10% Reputação',
                    },
                    {
                      id: 'fraude' as const,
                      title: 'Fraude Documental',
                      reward: '$2.100',
                      risk: 'Risco Moderado',
                      repGain: '+14% Reputação',
                    },
                    {
                      id: 'contrabando' as const,
                      title: 'Desvio de Carga',
                      reward: '$4.800',
                      risk: 'Risco Alto',
                      repGain: '+18% Reputação',
                    },
                    {
                      id: 'assalto' as const,
                      title: 'Invasão a Cofre Privado',
                      reward: '$11.500',
                      risk: 'Risco Extremo',
                      repGain: '+22% Reputação',
                    },
                  ].map((op) => {
                    const crimeDone = isDoneThisMonth(`petty_crime:${op.id}`);
                    return (
                      <button
                        key={op.id}
                        type="button"
                        data-testid={`petty-crime-btn-${op.id}`}
                        disabled={crimeDone}
                        onClick={() => {
                          if (op.id === 'furto') {
                            setShowPickpocketModal(true);
                            return;
                          }
                          if (op.id === 'fraude') {
                            setShowDocumentFraudModal(true);
                            return;
                          }
                          if (op.id === 'assalto') {
                            setShowSafeCrackModal(true);
                            return;
                          }
                          setShowCargoModal(true);
                        }}
                        className="text-left p-3.5 rounded-lg border border-white/10 bg-[#181417] hover:border-[#991B1B] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                      >
                        <div className="text-xs sm:text-sm font-semibold text-[#F4F1EA] flex items-center gap-1.5">
                          <Crosshair className="w-3.5 h-3.5 text-[#B91C1C] shrink-0" />
                          <span>{op.title}</span>
                        </div>
                        <div className="text-[11px] text-[#A6A199] mt-1">
                          {op.risk} · <span className="font-mono-num text-[#D4AF37]">{op.reward}</span>
                        </div>
                        <div className="text-[11px] font-semibold text-emerald-400 mt-1">
                          {op.repGain} ({currentOrg?.name || activeCrimeOrg?.name})
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </section>
      )}

      {/* ==================== CATEGORIA: CASSINO ==================== */}
      {activeCategory === 'cassino' && isAdult && (
        <section
          data-testid="cassino-section"
          className="rounded-xl border border-[#D4AF37]/30 bg-gradient-to-b from-[#17140E] to-[#121216] p-4 sm:p-5 space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Dices className="w-5 h-5 text-[#D4AF37] shrink-0" />
              <div className="min-w-0">
                <h2 className="font-display text-sm sm:text-base font-bold text-[#F4F1EA]">
                  Cassino Clandestino
                </h2>
                <p className="text-[11px] text-[#A6A199]">
                  Acerte o número do dado (1 a 6) e receba o dobro da sua aposta.
                </p>
              </div>
            </div>
            <div className="text-right shrink-0">
              <div className="text-[10px] text-[#9C978E]">Em Mãos</div>
              <div className="font-mono-num text-xs sm:text-sm font-bold text-[#D4AF37]">
                {formatCurrency(finances.cash)}
              </div>
            </div>
          </div>

          {police.imprisoned ? (
            <p className="text-xs text-[#9C978E]">
              O acesso ao cassino fica bloqueado enquanto você estiver preso.
            </p>
          ) : (
            <div className="rounded-xl border border-white/10 bg-[#101015] p-3.5 sm:p-4 space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#E4E0D8]">
                  Mesa de Dados · Prêmio em Dobro
                </span>
                <span className="font-mono-num text-xs font-bold text-emerald-400">
                  Retorno: {formatCurrency(betStake * 2)}
                </span>
              </div>

              <div className="space-y-1.5">
                <div className="text-[11px] text-[#9C978E]">Escolha o valor da aposta:</div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {CASINO_STAKE_PRESETS.map((val) => {
                    const selected = betStake === val;
                    return (
                      <button
                        key={val}
                        type="button"
                        onClick={() => {
                          playUiClick();
                          setBetStake(val);
                        }}
                        className={`py-2 px-3 rounded-lg border font-mono-num text-xs font-bold transition-colors cursor-pointer ${
                          selected
                            ? 'border-[#D4AF37] bg-[#262012] text-[#F5D061]'
                            : 'border-white/10 bg-[#17171E] text-[#C5C0B8] hover:border-white/25'
                        }`}
                      >
                        {formatCurrency(val)}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                data-testid="open-dice-bet-btn"
                onClick={() => setShowDiceModal(true)}
                className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-lg bg-[#D4AF37] hover:bg-[#E2BE48] text-xs sm:text-sm font-bold text-[#09090B] cursor-pointer transition-colors"
              >
                <Dices className="w-4 h-4 shrink-0" />
                <span>Jogar Dados ({formatCurrency(betStake)} → {formatCurrency(betStake * 2)})</span>
              </button>
            </div>
          )}
        </section>
      )}

      {/* Modal de confirmação para desistir da faculdade */}
      {confirmDropCourse && activeCourse && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="drop-course-dialog-title"
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md rounded-xl border border-red-700/50 bg-[#141418] p-4 sm:p-5 shadow-2xl space-y-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h3
                  id="drop-course-dialog-title"
                  className="font-display text-base font-bold text-[#F4F1EA]"
                >
                  Confirmar desistência da faculdade?
                </h3>
                <p className="text-xs text-[#C5C0B8] leading-relaxed">
                  Você deseja desistir de <strong className="text-[#D4AF37]">{activeCourse.name}</strong>? O progresso atual ({character.courseMonthsCompleted}/{activeCourse.durationMonths} meses) será perdido.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => setConfirmDropCourse(false)}
                className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-lg border border-white/15 bg-[#1B1B22] hover:bg-[#24242D] text-xs font-semibold text-[#F4F1EA] cursor-pointer"
              >
                <X className="w-3.5 h-3.5 shrink-0" />
                <span>Cancelar</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmDropCourse(false);
                  onAction({ type: 'drop_course' });
                }}
                className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-lg bg-[#991B1B] hover:bg-[#B91C1C] text-xs font-semibold text-[#F4F1EA] cursor-pointer"
              >
                <XCircle className="w-3.5 h-3.5 shrink-0" />
                <span>Confirmar</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mini-game de Leitura (4+ anos) */}
      {showBookModal && isReadingUnlocked && (
        <BookReadingModal
          characterAge={character.age}
          onClose={() => setShowBookModal(false)}
          onComplete={(book) => {
            setShowBookModal(false);
            onAction({ type: 'study_intel', bookId: book.id });
          }}
        />
      )}

      {/* Mini-game de Academia (12+ anos) */}
      {showGymModal && isGymVisible && (
        <GymBenchModal
          avatar={character.avatar}
          age={character.age}
          gender={character.avatar.gender}
          characterName={`${character.firstName} ${character.lastName}`}
          strengthScore={character.strengthScore || 0}
          onClose={() => setShowGymModal(false)}
          onComplete={({ gain, reps, perfectReps, rating }) => {
            setShowGymModal(false);
            onAction({
              type: 'train_vitality',
              minigameGain: gain,
              repsCompleted: reps,
              perfectReps,
              ratingLabel: rating,
            });
          }}
        />
      )}

      {/* Mini-game de Luta de Boxe (12+ anos) */}
      {showBoxingModal && isBoxingVisible && (
        <BoxingMinigameModal
          playerName={`${character.firstName} ${character.lastName}`}
          playerAvatar={character.avatar}
          playerAge={character.age}
          playerStrengthLevel={strengthInfo.level}
          isAdult={isAdult}
          onClose={() => setShowBoxingModal(false)}
          onComplete={(outcome) => {
            setShowBoxingModal(false);
            onAction({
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
            });
          }}
        />
      )}

      {/* Mini-game de Dados do Cassino */}
      {showDiceModal && isAdult && !police.imprisoned && (
        <DiceBetModal
          cash={state.finances.cash}
          initialStake={betStake}
          onClose={() => setShowDiceModal(false)}
          onResolveBet={(stake, chosenNumber, rolledNumber) => {
            setBetStake(stake);
            onAction({ type: 'gamble', stake, chosenNumber, rolledNumber });
          }}
        />
      )}

      {/* Mini-game de Fraude Documental (Falsificação & Selo de Cartório) */}
      {showDocumentFraudModal && !police.imprisoned && (
        <DocumentFraudModal
          orgName={currentOrg?.name || activeCrimeOrg?.name}
          onCancel={() => setShowDocumentFraudModal(false)}
          onComplete={(outcome) => {
            setShowDocumentFraudModal(false);
            onAction({
              type: 'petty_crime',
              crimeType: 'fraude',
              targetOrgId: currentOrg?.id || activeCrimeOrg?.id,
              minigameMultiplier: outcome.payoutMultiplier,
              suspicionMultiplier: outcome.suspicionMultiplier,
              caughtByPolice: outcome.caughtByPolice,
              minigameSucceeded: outcome.success,
            });
          }}
        />
      )}

      {/* Mini-game de Batedor de Carteiras (1ª Pessoa) */}
      {showPickpocketModal && !police.imprisoned && (
        <PickpocketMinigameModal
          playerAvatar={character.avatar}
          targetOrgName={currentOrg?.name || activeCrimeOrg?.name}
          onClose={() => setShowPickpocketModal(false)}
          onComplete={(outcome) => {
            setShowPickpocketModal(false);
            if (!outcome.success && !outcome.caughtByPolice) {
              return;
            }
            onAction({
              type: 'petty_crime',
              crimeType: 'furto',
              targetOrgId: currentOrg?.id || activeCrimeOrg?.id,
              minigameMultiplier: outcome.payoutMultiplier,
              suspicionMultiplier: outcome.suspicionMultiplier,
              caughtByPolice: outcome.caughtByPolice,
              minigameSucceeded: outcome.success,
            });
          }}
        />
      )}

      {/* Mini-game de Cofre Giratório (Invasão a Cofre Privado · 6 segundos) */}
      {showSafeCrackModal && !police.imprisoned && (
        <SafeCrackModal
          title="Invasão a Cofre Privado"
          subtitle={`Gire o disco e trave os 3 códigos antes da polícia chegar (${currentOrg?.name || activeCrimeOrg?.name || 'Ruas'}).`}
          onClose={() => setShowSafeCrackModal(false)}
          onComplete={(summary) => {
            setShowSafeCrackModal(false);
            onAction({
              type: 'petty_crime',
              crimeType: 'assalto',
              targetOrgId: currentOrg?.id || activeCrimeOrg?.id,
              minigameMultiplier: summary.payoutMultiplier,
              suspicionMultiplier: summary.suspicionMultiplier,
              caughtByPolice: Boolean(summary.caughtByPolice),
              minigameSucceeded: !summary.caughtByPolice && summary.pinsUnlocked >= summary.totalPins,
            });
          }}
        />
      )}

      {/* Mini-game de Negociação no Cais (Desvio de Carga) */}
      {showCargoModal && !police.imprisoned && (
        <CargoNegotiationModal
          title="Desvio de Carga no Cais"
          subtitle={`Negocie o lote clandestino para multiplicar o pagamento (${currentOrg?.name || activeCrimeOrg?.name || 'Ruas'}).`}
          onClose={() => setShowCargoModal(false)}
          onComplete={({ payoutMultiplier, suspicionMultiplier }) => {
            setShowCargoModal(false);
            onAction({
              type: 'petty_crime',
              crimeType: 'contrabando',
              targetOrgId: currentOrg?.id || activeCrimeOrg?.id,
              minigameMultiplier: payoutMultiplier,
              suspicionMultiplier,
              minigameSucceeded: true,
            });
          }}
        />
      )}

      {/* Mini-games de Operações Criminosas da Família */}
      {activeMissionMinigame?.kind === 'safe_crack' && (
        <SafeCrackModal
          title={activeMissionMinigame.title}
          subtitle={activeMissionMinigame.description}
          onComplete={(summary) => {
            const missionId = activeMissionMinigame.missionId;
            setActiveMissionMinigame(null);
            if (summary.caughtByPolice) {
              onAction({
                type: 'petty_crime',
                crimeType: 'assalto',
                targetOrgId: currentOrg?.id,
                caughtByPolice: true,
              });
              return;
            }
            onOrgAction({
              type: 'mission',
              missionId,
              minigameMultiplier: summary.payoutMultiplier,
              suspicionMultiplier: summary.suspicionMultiplier,
            });
          }}
          onClose={() => setActiveMissionMinigame(null)}
        />
      )}

      {activeMissionMinigame?.kind === 'cargo_negotiation' && (
        <CargoNegotiationModal
          title={activeMissionMinigame.title}
          subtitle={activeMissionMinigame.description}
          onComplete={({ payoutMultiplier, suspicionMultiplier }) => {
            const missionId = activeMissionMinigame.missionId;
            setActiveMissionMinigame(null);
            onOrgAction({
              type: 'mission',
              missionId,
              minigameMultiplier: payoutMultiplier,
              suspicionMultiplier,
            });
          }}
          onClose={() => setActiveMissionMinigame(null)}
        />
      )}

      {activeMissionMinigame &&
        activeMissionMinigame.kind !== 'safe_crack' &&
        activeMissionMinigame.kind !== 'cargo_negotiation' && (
          <RankOperationModal
            kind={activeMissionMinigame.kind}
            rankLabel={currentRankLabel}
            title={activeMissionMinigame.title}
            subtitle={activeMissionMinigame.description}
            onComplete={(outcome) => {
              const missionId = activeMissionMinigame.missionId;
              setActiveMissionMinigame(null);
              onOrgAction({
                type: 'mission',
                missionId,
                minigameMultiplier: outcome.payoutMultiplier,
                suspicionMultiplier: outcome.suspicionMultiplier,
              });
            }}
            onClose={() => setActiveMissionMinigame(null)}
          />
        )}
    </div>
  );
};
