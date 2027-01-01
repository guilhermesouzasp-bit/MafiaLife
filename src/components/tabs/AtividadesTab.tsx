import React, { useEffect, useRef, useState } from 'react';
import {
  Biohazard,
  BookOpen,
  Brain,
  Briefcase,
  Car,
  Check,
  ChevronDown,
  Crosshair,
  Dices,
  Dumbbell,
  Heart,
  Hammer,
  HeartPulse,
  Lock,
  Music,
  Skull,
  Smile,
  Sparkles,
  Stethoscope,
  Swords,
  UserPlus,
  UtensilsCrossed,
  Users,
  Wind,
  X,
} from 'lucide-react';
import {
  DOCTOR_PROFILES,
  FEMALE_NAMES,
  LAST_NAMES,
  MALE_NAMES,
  PERSONALITIES,
  PSYCHOLOGIST_PROFILES,
  getHealthPlan,
  getMedicalSpecialist,
  generateNpcAvatar,
  getOrgRankLabel,
} from '../../game/constants';
import { assignNpcProfession } from '../../game/interactions';
import {
  ensureHealthState,
  ensureLifestylePlans,
  formatCurrency,
  getActivityMonthlyCount,
  getDoctorConsultationCost,
  getPsychologistConsultationCost,
  getSchoolClassForView,
  canPerformPettyCrime,
} from '../../game/engine';
import { getSchoolPeriodInfo } from '../../game/grammar';
import {
  CAR_THEFT_TARGETS,
  FAMILY_CRIME_TRIBUTE_RATE,
  MAX_STRENGTH_SCORE,
  PETTY_CRIME_CONFIGS,
  PettyCrimeId,
  SAFE_LOOT_MAX_MULTIPLIER,
  SAFE_LOOT_MIN_MULTIPLIER,
  computeCrimePayout,
  getGymStrengthInfo,
  isReadingUnlockedForAge,
} from '../../game/minigames';
import { playUiClick } from '../../game/sound';
import { EXTORTION_MAX_DEMAND, EXTORTION_MIN_DEMAND } from '../../game/extortion';
import {
  ExtortionProtection,
  GameState,
  KillMethodId,
  MafiaRank,
  MedicalSpecialtyId,
  NpcInteractionFeedback,
  PrisonContrabandId,
  PrisonFactionId,
  RelationshipPerson,
} from '../../game/types';
import { AvatarPortrait } from '../AvatarPortrait';
import { ConversationModal, ConversationPersonView } from '../ConversationModal';
import { SelectedCharacterTarget } from '../CharacterSheetModal';
import { BookReadingModal } from '../minigames/BookReadingModal';
import { BoxingMinigameModal } from '../minigames/BoxingMinigameModal';
import { CargoNegotiationModal } from '../minigames/CargoNegotiationModal';
import { CarTheftModal } from '../minigames/CarTheftModal';
import { ChessMinigameModal } from '../minigames/ChessMinigameModal';
import { DiceBetModal } from '../minigames/DiceBetModal';
import { DocumentFraudModal } from '../minigames/DocumentFraudModal';
import { GymBenchModal } from '../minigames/GymBenchModal';
import { ExtortionMinigameModal } from '../minigames/ExtortionMinigameModal';
import { SafeCrackModal } from '../minigames/SafeCrackModal';
import { OrgFlag } from '../OrgFlag';
import { PrisonCafeteriaModal } from '../minigames/PrisonCafeteriaModal';
import { PrisonWorkshopModal } from '../minigames/PrisonWorkshopModal';
import { RouletteBetModal } from '../minigames/RouletteBetModal';
import { SlotMachineBetModal } from '../minigames/SlotMachineBetModal';
import { RouletteBet, SLOT_SYMBOLS, SlotSymbolId } from '../../game/casinoGames';
import { RelacionamentosTab, RelActionPayload } from './RelacionamentosTab';

export type ActivityCategoryId =
  | 'desenvolvimento'
  | 'bem_estar'
  | 'relacionamentos'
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
          crimeType: 'furto' | 'fraude' | 'roubo_carro' | 'contrabando' | 'assalto';
          targetOrgId?: string;
          minigameMultiplier?: number;
          suspicionMultiplier?: number;
          caughtByPolice?: boolean;
          policeOutcome?: 'flagrante' | 'processo';
          minigameSucceeded?: boolean;
          baseRewardOverride?: number;
          crimeLabelOverride?: string;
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
      | { type: 'flee_crime'; crimeType: 'furto' | 'fraude' | 'roubo_carro' | 'contrabando' | 'assalto' }
      | {
          type: 'manage_extortion';
          protectionId: string;
          operation: 'increase' | 'decrease' | 'end' | 'threaten' | 'assault';
        }
  ) => void;
  onOrgAction: (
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
        }
  ) => void;
  onPoliceAction?: (
    action:
      | { type: 'prison_work_program'; stonesBroken?: number; perfectStrikes?: number }
      | { type: 'prison_serve_food'; servedPlates?: number; targetPlates?: number; spills?: number }
  ) => void;
  onPrisonExtraAction?: (
    action:
      | { type: 'join_prison_faction'; factionId: PrisonFactionId }
      | { type: 'buy_contraband'; itemId: PrisonContrabandId }
      | { type: 'prison_family_visit' }
      | { type: 'prison_order_hit' }
  ) => void;
}


export const AtividadesTab: React.FC<AtividadesTabProps> = ({
  state,
  initialCategory,
  onCategoryChange,
  onAction,
  onOrgAction,
  onRelAction,
  onSelectPerson,
  onSelectSpecialist,
  onPoliceAction,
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
  const [showBookModal, setShowBookModal] = useState(false);
  const [showChessModal, setShowChessModal] = useState(false);
  const [showGymModal, setShowGymModal] = useState(false);
  const [showBoxingModal, setShowBoxingModal] = useState(false);
  const [showDiceModal, setShowDiceModal] = useState(false);
  const [showRouletteModal, setShowRouletteModal] = useState(false);
  const [showSlotMachineModal, setShowSlotMachineModal] = useState(false);
  const [showSafeCrackModal, setShowSafeCrackModal] = useState(false);
  const [showExtortionModal, setShowExtortionModal] = useState(false);
  const [showDocumentFraudModal, setShowDocumentFraudModal] = useState(false);
  const [showCarTheftModal, setShowCarTheftModal] = useState(false);
  const [showCargoModal, setShowCargoModal] = useState(false);
  const [showPrisonWorkshopModal, setShowPrisonWorkshopModal] = useState(false);
  const [showPrisonCafeteriaModal, setShowPrisonCafeteriaModal] = useState(false);
  const [casinoHowToPlay, setCasinoHowToPlay] = useState<'dados' | 'roleta' | 'caca_niquel' | null>(null);
  const [pendingConversation, setPendingConversation] = useState<{
    kind: 'date_new' | 'make_friend';
    person: ConversationPersonView;
    candidate: {
      name: string;
      gender: 'M' | 'F';
      age: number;
      personality: string;
      profession: string;
      avatar: ConversationPersonView['avatar'];
    };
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
  const pickName = (names: string[]) => names[Math.floor(Math.random() * names.length)];
  const startRomanceConversation = () => {
    const age = Math.max(18, character.age + Math.floor(Math.random() * 5 - 3));
    const candidate = {
      name: `${pickName(FEMALE_NAMES)} ${pickName(LAST_NAMES)}`,
      gender: 'F' as const,
      age,
      personality: pickName(PERSONALITIES),
      profession: assignNpcProfession('Namorada', age, 'F'),
      avatar: generateNpcAvatar('F'),
    };
    setPendingConversation({
      kind: 'date_new',
      candidate,
      person: { ...candidate, role: 'Aliado', subtitle: candidate.profession },
    });
  };
  const startFriendshipConversation = () => {
    const gender: 'M' | 'F' = Math.random() > 0.5 ? 'F' : 'M';
    const age = Math.max(5, character.age + Math.floor(Math.random() * 6 - 3));
    const candidate = {
      name: `${pickName(gender === 'F' ? FEMALE_NAMES : MALE_NAMES)} ${pickName(LAST_NAMES)}`,
      gender,
      age,
      personality: pickName(PERSONALITIES),
      profession: assignNpcProfession('Amigo(a)', age, gender),
      avatar: generateNpcAvatar(gender),
    };
    setPendingConversation({
      kind: 'make_friend',
      candidate,
      person: { ...candidate, role: 'Aliado', subtitle: candidate.profession },
    });
  };
  const currentOrg = membership ? organizations.find((o) => o.id === membership.orgId) || null : null;
  const currentRankLabel = membership ? getOrgRankLabel(membership.rank, membership.orgId) : '';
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

  const availableCategories: Array<{
    id: ActivityCategoryId;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'desenvolvimento', label: 'Atividades', icon: Sparkles },
    { id: 'bem_estar', label: 'Bem-estar', icon: HeartPulse },
    { id: 'relacionamentos', label: 'Relacionamentos', icon: Heart },
    ...(showCrimesCategory ? [{ id: 'crimes' as const, label: 'Crimes', icon: Skull }] : []),
    ...(isAdult ? [{ id: 'cassino' as const, label: 'Cassino', icon: Dices }] : []),
  ];

  // Auto-fallback if category becomes unavailable (e.g. released from prison or joined mafia)
  useEffect(() => {
    const valid = availableCategories.some((c) => c.id === activeCategory);
    if (!valid) {
      setActiveCategory('desenvolvimento');
    }
  }, [activeCategory, isAdult, showCrimesCategory, police.imprisoned]);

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
        ? activeCategory
        : 'desenvolvimento'
      : activeCategory;
    const currentCat =
      availableCategories.find((c) => c.id === effectiveId) || availableCategories[0];
    const CurrentIcon = currentCat.icon;

    return (
      <div
        ref={categoryMenuRef}
        className="relative"
        data-testid="atividades-category-tabs"
      >
        <button
          type="button"
          data-testid="atividades-category-dropdown"
          aria-expanded={categoryMenuOpen}
          aria-haspopup="listbox"
          onClick={() => {
            playUiClick();
            setCategoryMenuOpen((open) => !open);
          }}
          className="btn-tactile w-full flex items-center justify-between gap-2.5 rounded-xl border border-[#D4AF37]/40 bg-[#14141B] hover:border-[#D4AF37]/75 px-3.5 py-2.5 text-left cursor-pointer shadow-sm"
        >
          <span className="inline-flex items-center gap-2 min-w-0">
            <CurrentIcon
              className={`w-4 h-4 shrink-0 ${
                currentCat.id === 'crimes' ? 'text-red-400' : 'text-[#D4AF37]'
              }`}
            />
            <span className="font-display text-sm font-bold text-[#F4F1EA] break-words">
              {currentCat.label}
            </span>
          </span>
          <ChevronDown
            className={`w-4 h-4 text-[#D4AF37] shrink-0 transition-transform duration-150 ${
              categoryMenuOpen ? 'rotate-180' : ''
            }`}
          />
        </button>

        {categoryMenuOpen && (
          <div
            role="listbox"
            aria-label="Categorias de atividades"
            className="animate-modal-pop absolute left-0 right-0 top-full mt-1.5 z-40 rounded-xl border border-[#D4AF37]/35 bg-[#121218] shadow-2xl overflow-hidden py-1"
          >
            {availableCategories.map((cat) => {
              const Icon = cat.icon;
              const isAllowed =
                !imprisonedMode ||
                cat.id === 'desenvolvimento' || cat.id === 'relacionamentos';
              const isActive = effectiveId === cat.id;
              const isCrime = cat.id === 'crimes';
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
                  className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs sm:text-sm font-semibold transition-colors ${
                    !isAllowed
                      ? 'text-[#6E6A63] opacity-45 cursor-not-allowed'
                      : isActive
                      ? isCrime
                        ? 'bg-[#2B1216] text-[#F4F1EA] cursor-pointer'
                        : 'bg-[#241E11] text-[#F5D77A] cursor-pointer'
                      : 'text-[#D6D2CA] hover:bg-white/5 hover:text-[#F4F1EA] cursor-pointer'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5 min-w-0">
                    {!isAllowed ? (
                      <Lock className="w-4 h-4 shrink-0" />
                    ) : (
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          isCrime
                            ? 'text-red-400'
                            : isActive
                            ? 'text-[#D4AF37]'
                            : 'text-[#A6A199]'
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

  const effectiveCategory: ActivityCategoryId = police.imprisoned
    ? activeCategory === 'relacionamentos'
      ? activeCategory
      : 'desenvolvimento'
    : activeCategory;

  return (
    <div className="space-y-3.5 sm:space-y-5">
      {/* Category Dropdown Selector */}
      {renderCategorySelector(police.imprisoned)}

      {/* ==================== CATEGORIA: DESENVOLVIMENTO ==================== */}
      {effectiveCategory === 'desenvolvimento' && (
        <div className="space-y-3.5 sm:space-y-5">
          <section className="rounded-xl border border-white/10 bg-[#121216] p-3.5 sm:p-5 space-y-3">
            {police.imprisoned && police.prisonDaysLeft > 0 && (
              <section data-testid="atividades-prison-work" className="space-y-2.5">
                <div className="flex items-center gap-2.5 pt-0.5">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#D4AF37] shrink-0 whitespace-nowrap">
                    <Hammer className="w-3.5 h-3.5 text-[#D4AF37]" />
                    <span>Trabalho no Presídio</span>
                  </span>
                  <div className="h-px flex-1 bg-white/10" />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    data-testid="open-prison-workshop-btn"
                    disabled={(police.prisonActivitiesDoneThisMonth || []).includes('prison_work_program') || police.prisonDaysLeft <= 30}
                    onClick={() => { playUiClick(); setShowPrisonWorkshopModal(true); }}
                    className="text-left p-3.5 rounded-lg border border-white/10 bg-[#17171D] hover:border-[#D4AF37]/50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                  >
                    <span className="text-xs sm:text-sm font-semibold text-[#F4F1EA] inline-flex items-center gap-2 whitespace-nowrap">
                      <Hammer className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span>Oficina da Penitenciária</span>
                    </span>
                  </button>
                  <button
                    type="button"
                    data-testid="open-prison-cafeteria-btn"
                    disabled={(police.prisonActivitiesDoneThisMonth || []).includes('prison_serve_food') || police.prisonDaysLeft <= 30}
                    onClick={() => { playUiClick(); setShowPrisonCafeteriaModal(true); }}
                    className="text-left p-3.5 rounded-lg border border-white/10 bg-[#17171D] hover:border-[#D4AF37]/50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                  >
                    <span className="text-xs sm:text-sm font-semibold text-[#F4F1EA] inline-flex items-center gap-2 whitespace-nowrap">
                      <UtensilsCrossed className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span>Refeitório do Presídio</span>
                    </span>
                  </button>
                </div>
                {police.prisonDaysLeft <= 30 && !police.isLifeSentence && (
                  <p className="text-[11px] text-[#9C978E] leading-snug">
                    Falta apenas uma rodada para o fim da sua pena. As atividades internas estão encerradas enquanto você aguarda a liberação.
                  </p>
                )}
              </section>
            )}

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
              <div className="space-y-4">
                {/* Divisória: SOCIAL (invisível enquanto estiver preso) */}
                {!police.imprisoned && (
                  <section
                    data-testid="atividades-group-social"
                    className="space-y-2.5"
                  >
                    <div className="flex items-center gap-2.5 pt-0.5">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#D4AF37] shrink-0">
                        <Users className="w-3.5 h-3.5 text-[#D4AF37]" />
                        <span>Social</span>
                      </span>
                      <div className="h-px flex-1 bg-white/10" />
                      <span className="font-mono-num text-[11px] text-[#9C978E] shrink-0">
                        {'2'}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                      <button
                        type="button"
                        data-testid="dev-date-new-btn"
                        disabled={hasActivePartner || isDoneThisMonth('date_new')}
                        onClick={startRomanceConversation}
                        className="text-left p-3.5 rounded-lg border border-rose-500/30 bg-[#1C1418] hover:border-rose-400/60 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                      >
                        <span className="text-xs sm:text-sm font-semibold text-[#F4F1EA] inline-flex items-center gap-2">
                          <Heart className="w-4 h-4 text-rose-400 shrink-0" />
                          <span>Procurar Romance</span>
                        </span>
                      </button>

                      <button
                        type="button"
                        data-testid="dev-make-friend-btn"
                        disabled={isDoneThisMonth('make_friend')}
                        onClick={startFriendshipConversation}
                        className="text-left p-3.5 rounded-lg border border-white/10 bg-[#17171D] hover:border-[#D4AF37]/50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                      >
                        <span className="text-xs sm:text-sm font-semibold text-[#F4F1EA] inline-flex items-center gap-2">
                          <UserPlus className="w-4 h-4 text-sky-400 shrink-0" />
                          <span>Fazer Amizade</span>
                        </span>
                      </button>

                    </div>
                  </section>
                )}

                {/* Divisória: LAZER & MENTE */}
                <section data-testid="atividades-group-lazer" className="space-y-2.5">
                  <div className="flex items-center gap-2.5 pt-0.5">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#D4AF37] shrink-0">
                      <BookOpen className="w-3.5 h-3.5 text-[#D4AF37]" />
                      <span>Lazer e Mente</span>
                    </span>
                    <div className="h-px flex-1 bg-white/10" />
                    <span className="font-mono-num text-[11px] text-[#9C978E] shrink-0">
                      {'5'}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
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
                      data-testid="open-chess-minigame-btn"
                      disabled={isDoneThisMonth('play_chess')}
                      onClick={() => setShowChessModal(true)}
                      className="text-left p-3.5 rounded-lg border border-[#D4AF37]/35 bg-[#18161E] hover:border-[#D4AF37] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                    >
                      <span className="text-xs sm:text-sm font-semibold text-[#F4F1EA] inline-flex items-center gap-2">
                        <Brain className="w-4 h-4 text-[#D4AF37] shrink-0" />
                        <span>Jogar Xadrez</span>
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

                    {!police.imprisoned && (
                      <button
                        type="button"
                        data-testid="dev-meditate-btn"
                        disabled={isDoneThisMonth('dev_meditate')}
                        onClick={() => onAction({ type: 'dev_meditate' })}
                        className="text-left p-3.5 rounded-lg border border-white/10 bg-[#17171D] hover:border-[#D4AF37]/50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                      >
                        <span className="text-xs sm:text-sm font-semibold text-[#F4F1EA] inline-flex items-center gap-2">
                          <Wind className="w-4 h-4 text-emerald-400 shrink-0" />
                          <span>Meditar</span>
                        </span>
                      </button>
                    )}

                    <button
                      type="button"
                      data-testid="relax-happiness-btn"
                      disabled={isDoneThisMonth('relax_happiness')}
                      onClick={() => onAction({ type: 'relax_happiness' })}
                      className="text-left p-3.5 rounded-lg border border-white/10 bg-[#17171D] hover:border-[#D4AF37]/50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                    >
                      <span className="text-xs sm:text-sm font-semibold text-[#F4F1EA] inline-flex items-center gap-2">
                        <Smile className="w-4 h-4 text-emerald-400 shrink-0" />
                        <span>Dormir</span>
                      </span>
                    </button>

                    {police.imprisoned && (
                      <button
                        type="button"
                        data-testid="prison-lecture-btn"
                        disabled={isDoneThisMonth('prison_lecture') || (police.prisonDaysLeft <= 30 && !police.isLifeSentence)}
                        onClick={() => onAction({ type: 'prison_lecture' })}
                        className="text-left p-3.5 rounded-lg border border-white/10 bg-[#17171D] hover:border-[#D4AF37]/50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                      >
                        <span className="text-xs sm:text-sm font-semibold text-[#F4F1EA] inline-flex items-center gap-2">
                          <Users className="w-4 h-4 text-emerald-400 shrink-0" />
                          <span>Ir à Palestra</span>
                        </span>
                      </button>
                    )}
                  </div>
                </section>

                {/* Divisória: CORPO & COMBATE (Academia & Luta de Boxe movidos de Bem-estar) */}
                {(isGymVisible || isBoxingVisible) && (
                  <section data-testid="atividades-group-corpo" className="space-y-2.5">
                    <div className="flex items-center gap-2.5 pt-0.5">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#D4AF37] shrink-0">
                        <Dumbbell className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Corpo &amp; Combate</span>
                      </span>
                      <div className="h-px flex-1 bg-white/10" />
                      <span className="font-mono-num text-[10px] text-[#9C978E] shrink-0">
                        Força Nível {strengthInfo.level} ({strengthInfo.score}/{MAX_STRENGTH_SCORE})
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {isGymVisible && (
                        <button
                          type="button"
                          data-testid="open-gym-minigame-btn"
                          disabled={isDoneThisMonth('train_vitality')}
                          onClick={() => setShowGymModal(true)}
                          className="flex items-center justify-between gap-2 text-left px-3.5 py-3.5 rounded-lg border border-white/10 bg-[#17171D] hover:border-emerald-400/50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                        >
                          <div className="text-xs sm:text-sm font-semibold text-[#F4F1EA] inline-flex items-center gap-2">
                            <Dumbbell className="w-4 h-4 text-emerald-400 shrink-0" />
                            <span>Academia (Supino)</span>
                          </div>
                          <span className="text-[11px] font-semibold text-emerald-400 shrink-0">Treinar</span>
                        </button>
                      )}

                      {isBoxingVisible && (
                        <button
                          type="button"
                          data-testid="open-boxing-minigame-btn"
                          disabled={isDoneThisMonth('boxing_match')}
                          onClick={() => setShowBoxingModal(true)}
                          className="flex items-center justify-between gap-2 text-left px-3.5 py-3.5 rounded-lg border border-[#991B1B]/45 bg-[#1B1316] hover:border-[#D4AF37]/60 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                        >
                          <div className="text-xs sm:text-sm font-semibold text-[#F4F1EA] inline-flex items-center gap-2">
                            <Swords className="w-4 h-4 text-[#D4AF37] shrink-0" />
                            <span>Luta de Boxe</span>
                          </div>
                          <span className="text-[11px] font-semibold text-[#D4AF37] shrink-0">Lutar</span>
                        </button>
                      )}
                    </div>
                  </section>
                )}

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

                {character.age >= 8 && (
                  <button
                    type="button"
                    data-testid="open-chess-minigame-btn"
                    disabled={isDoneThisMonth('play_chess')}
                    onClick={() => setShowChessModal(true)}
                    className="text-left p-3.5 rounded-lg border border-[#D4AF37]/30 bg-[#18161E] hover:border-[#D4AF37] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                  >
                    <span className="text-xs sm:text-sm font-semibold text-[#F4F1EA] inline-flex items-center gap-2">
                      <Brain className="w-4 h-4 text-[#D4AF37] shrink-0" />
                      <span>Jogar Xadrez</span>
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  data-testid="dev-make-friend-btn"
                  disabled={police.imprisoned || isDoneThisMonth('make_friend')}
                  onClick={startFriendshipConversation}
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
                    onClick={startRomanceConversation}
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
                    <span>Meditar</span>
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
          </section>
        </div>
      )}


      {/* ==================== CATEGORIA: BEM-ESTAR (COMPACTO + ESPECIALISTAS COM PERFIL) ==================== */}
      {effectiveCategory === 'bem_estar' && (
        <div className="space-y-3" data-testid="bem-estar-panel">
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
                            disabled={police.imprisoned || !canAfford}
                            onClick={() =>
                              onAction({
                                type: 'medical_checkup',
                                specialtyId: doc.specialtyId,
                                doctorId: doc.id,
                              })
                            }
                            className={`shrink-0 px-2.5 py-1.5 rounded-md text-[11px] font-semibold transition-colors ${
                              police.imprisoned || !canAfford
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
                              <span className="font-mono-num text-[11px] font-bold text-emerald-400 shrink-0">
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

        </div>
      )}

      {/* ==================== CATEGORIA: RELACIONAMENTOS ==================== */}
      {effectiveCategory === 'relacionamentos' && (
        <RelacionamentosTab
          state={state}
          onRelAction={onRelAction}
          onSelectPerson={onSelectPerson}
        />
      )}

      {/* ==================== CATEGORIA: CRIMES (RENOMEADA DE ILÍCITAS) ==================== */}
      {effectiveCategory === 'crimes' && showCrimesCategory && (
        <section
          data-testid="atividades-crimes-section"
          className="rounded-xl border border-white/10 bg-[#121216] overflow-hidden"
        >
          {police.imprisoned ? (
            <p className="p-4 text-xs text-[#9C978E]">
              Você está preso. Utilize a aba Jurídico para ações internas.
            </p>
          ) : (() => {
            const tributeRate = membership && currentOrg ? FAMILY_CRIME_TRIBUTE_RATE : 0;
            const crimeItems = (['furto', 'fraude', 'roubo_carro', 'contrabando', 'assalto'] as PettyCrimeId[])
              .map((id) => {
                const cfg = PETTY_CRIME_CONFIGS[id];
                // Extorsão: o valor exibido é a faixa exigível por rodada.
                const minBase = id === 'furto'
                  ? EXTORTION_MIN_DEMAND
                  : id === 'roubo_carro'
                  ? Math.min(...CAR_THEFT_TARGETS.map((c) => c.baseReward))
                  : id === 'assalto'
                  ? Math.round(cfg.reward * SAFE_LOOT_MIN_MULTIPLIER)
                  : cfg.reward;
                const maxBase = id === 'furto'
                  ? EXTORTION_MAX_DEMAND
                  : id === 'roubo_carro'
                  ? Math.max(...CAR_THEFT_TARGETS.map((c) => c.baseReward))
                  : id === 'assalto'
                  ? Math.round(cfg.reward * SAFE_LOOT_MAX_MULTIPLIER)
                  : cfg.reward;
                const minNet = computeCrimePayout(
                  minBase,
                  id === 'furto' ? 1 : cfg.minMult,
                  tributeRate
                ).netProfit;
                const maxNet = computeCrimePayout(
                  maxBase,
                  id === 'furto' ? 1 : cfg.maxMult,
                  tributeRate
                ).netProfit;
                const repPoints = Math.max(cfg.orgRepGain, cfg.personalRepGain);
                return {
                  id,
                  title: cfg.label,
                  profitValue: cfg.reward,
                  reward: `${formatCurrency(minNet)} – ${formatCurrency(maxNet)}`,
                  risk: cfg.riskLabel,
                  repPoints,
                };
              })
              .sort((a, b) => a.profitValue - b.profitValue);

            const handleOpenCrime = (id: PettyCrimeId) => {
              if (id === 'furto') {
                setShowExtortionModal(true);
                return;
              }
              if (id === 'fraude') {
                setShowDocumentFraudModal(true);
                return;
              }
              if (id === 'roubo_carro') {
                setShowCarTheftModal(true);
                return;
              }
              if (id === 'assalto') {
                setShowSafeCrackModal(true);
                return;
              }
              setShowCargoModal(true);
            };

            return (
              <div data-testid={membership && currentOrg ? 'family-crimes-section' : 'street-crimes-section'}>
                <div className="px-4 py-3 border-b border-white/8 bg-[#15151C] flex items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-2 min-w-0 text-xs font-bold text-[#F4F1EA] whitespace-nowrap break-words">
                    {membership && currentOrg ? (
                      <>
                        <OrgFlag orgId={currentOrg.id} countryCode={currentOrg.countryCode} size="xs" />
                        <span className="break-words">{currentOrg.name}</span>
                      </>
                    ) : (
                      <>
                        <Crosshair className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                        <span className="break-words">Crimes de Rua</span>
                      </>
                    )}
                  </div>
                  <span className="text-[11px] font-mono-num text-[#9C978E] whitespace-nowrap shrink-0">
                    {tributeRate > 0 ? `-${Math.round(tributeRate * 100)}% tributo` : 'Sem tributo'}
                  </span>
                </div>

                <div className="divide-y divide-white/6">
                  {crimeItems.map((op) => {
                    // Extorsão fica ativa mesmo depois de usada, para gerenciar
                    // as proteções ativas; extorquir comércio novo só na próxima
                    // rodada (botões dos comércios novos ficam inativos no modal).
                    const crimeDone =
                      op.id !== 'furto' && isDoneThisMonth(`petty_crime:${op.id}`);
                    // Extorsão já usada na rodada: o cartão continua ativo
                    // para gerenciar (título, risco e ícone vermelhos
                    // ligados); valor dourado e reputação verde ficam
                    // inativos, mas mantêm as cores nativas.
                    const extortionUsed =
                      op.id === 'furto' && isDoneThisMonth('petty_crime:furto');
                    const rankLocked = !canPerformPettyCrime(state, op.id);
                    const hasProtections = (state.extortionProtections ?? []).some((p) => !p.broken);
                    const manageOnly = rankLocked && op.id === 'furto' && hasProtections;
                    const locked = rankLocked && !manageOnly;
                    return (
                      <button
                        key={op.id}
                        type="button"
                        data-testid={`petty-crime-btn-${op.id}`}
                        disabled={crimeDone || locked}
                        onClick={() => handleOpenCrime(op.id)}
                        className="w-full px-4 py-3 bg-[#121216] hover:bg-white/[0.04] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer text-left space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2 whitespace-nowrap">
                          <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#F4F1EA] min-w-0 break-words">
                            {op.id === 'roubo_carro' ? (
                              <Car className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                            ) : (
                              <Crosshair className="w-3.5 h-3.5 text-[#B91C1C] shrink-0" />
                            )}
                            <span className="break-words">{op.title}</span>
                          </span>
                          <span
                            data-testid={extortionUsed ? 'extortion-card-reward-inactive' : undefined}
                            className={`font-mono-num text-[11px] font-bold shrink-0 ${
                              extortionUsed ? 'text-[#D4AF37] opacity-45' : 'text-[#D4AF37]'
                            }`}
                          >
                            {op.reward}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2 text-[11px] whitespace-nowrap">
                          <span className="text-[#9C978E] break-words">{locked ? 'A partir de Soldado' : manageOnly ? 'Gerenciar proteções ativas' : op.risk}</span>
                          <span
                            data-testid={extortionUsed ? 'extortion-card-reputation-inactive' : undefined}
                            className={`font-semibold shrink-0 ${
                              extortionUsed ? 'text-emerald-400 opacity-45' : 'text-emerald-400'
                            }`}
                          >
                            +{op.repPoints} Reputação
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })()}
        </section>
      )}

      {/* ==================== CATEGORIA: CASSINO ==================== */}
      {effectiveCategory === 'cassino' && isAdult && (
        <section
          data-testid="cassino-section"
          className="rounded-xl border border-[#D4AF37]/30 bg-gradient-to-b from-[#17140E] to-[#121216] p-4 sm:p-5 space-y-4"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <Dices className="w-5 h-5 text-[#D4AF37] shrink-0" />
              <h2 className="font-display text-sm sm:text-base font-bold text-[#F4F1EA] whitespace-nowrap">
                Cassino Clandestino
              </h2>
            </div>
            <div className="text-right shrink-0">
              <div className="text-[10px] text-[#9C978E] whitespace-nowrap">Em Mãos</div>
              <div className="font-mono-num text-xs sm:text-sm font-bold text-[#D4AF37] whitespace-nowrap">
                {formatCurrency(finances.cash)}
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-[#D4AF37]/25 bg-[#141109] px-3.5 py-3 space-y-1.5">
            <p className="text-xs font-semibold text-[#F5D77A] whitespace-nowrap">Mesas da Casa</p>
            <p className="text-[11px] leading-relaxed text-[#C8C3BA]">
              Dados, Roleta Europeia e Caça-Níquel, com regras e prêmios exibidos em cada mesa.
            </p>
          </div>

          {police.imprisoned ? (
            <p className="text-xs text-[#9C978E]">
              O acesso ao cassino fica bloqueado enquanto você estiver preso.
            </p>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-3">
                <div className="rounded-xl border border-white/10 bg-[#101015] p-3.5 sm:p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#E4E0D8] whitespace-nowrap">Mesa de Dados</span>
                    <span className="font-mono-num text-xs font-bold text-[#D4AF37] whitespace-nowrap" data-testid="casino-dice-prize-label">
                      Prêmio em Dobro
                    </span>
                  </div>
                  <button
                    type="button"
                    data-testid="open-dice-bet-btn"
                    onClick={() => setCasinoHowToPlay('dados')}
                    className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-lg bg-[#D4AF37] hover:bg-[#E2BE48] text-xs sm:text-sm font-bold text-[#09090B] cursor-pointer transition-colors whitespace-nowrap"
                  >
                    <Dices className="w-4 h-4 shrink-0" />
                    <span>Jogar Dados</span>
                  </button>
                </div>

                <div className="rounded-xl border border-white/10 bg-[#101015] p-3.5 sm:p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#E4E0D8] whitespace-nowrap">Roleta Europeia</span>
                    <span className="font-mono-num text-xs font-bold text-[#EF4444] whitespace-nowrap" data-testid="casino-roulette-prize-label">
                      Retorno em Dobro
                    </span>
                  </div>
                  <button
                    type="button"
                    data-testid="open-roulette-bet-btn"
                    onClick={() => setCasinoHowToPlay('roleta')}
                    className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-lg bg-[#991B1B] hover:bg-[#B91C1C] text-xs sm:text-sm font-bold text-[#F4F1EA] cursor-pointer transition-colors whitespace-nowrap"
                  >
                    <Dices className="w-4 h-4 shrink-0" />
                    <span>Jogar Roleta</span>
                  </button>
                </div>

                <div className="rounded-xl border border-white/10 bg-[#101015] p-3.5 sm:p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#E4E0D8] whitespace-nowrap">Caça-Níquel</span>
                    <span className="font-mono-num text-xs font-bold text-[#14B8A6] whitespace-nowrap" data-testid="casino-slot-prize-label">
                      Trinca Premiada
                    </span>
                  </div>
                  <button
                    type="button"
                    data-testid="open-slot-machine-bet-btn"
                    onClick={() => setCasinoHowToPlay('caca_niquel')}
                    className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-lg bg-[#0F766E] hover:bg-[#14B8A6] text-xs sm:text-sm font-bold text-[#F4F1EA] cursor-pointer transition-colors whitespace-nowrap"
                  >
                    <Dices className="w-4 h-4 shrink-0" />
                    <span>Jogar Caça-Níquel</span>
                  </button>
                </div>
              </div>
            </>
          )}
        </section>
      )}

      {casinoHowToPlay && isAdult && !police.imprisoned && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="casino-how-to-play-title"
          data-testid="casino-how-to-play"
          className="fixed inset-0 z-[80] bg-black/90 flex items-center justify-center p-3"
        >
          <div className="animate-modal-pop w-full max-w-[min(96vw,450px)] max-h-[calc(100dvh-1.5rem)] overflow-y-auto overscroll-contain rounded-2xl border border-[#D4AF37]/45 noir-surface p-4 shadow-2xl space-y-3.5">
            <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2.5">
              <h3
                id="casino-how-to-play-title"
                className="font-display text-sm sm:text-base font-bold text-[#F4F1EA] whitespace-nowrap"
              >
                Como jogar
              </h3>
              <button
                type="button"
                data-testid="casino-how-to-play-close"
                aria-label="Fechar como jogar"
                onClick={() => setCasinoHowToPlay(null)}
                className="p-1.5 rounded-lg text-[#A6A199] hover:text-[#F4F1EA] hover:bg-white/10 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {(() => {
              const howTo = {
                dados: {
                  name: 'Mesa de Dados',
                  accent: '#D4AF37',
                  intro: 'Escolha um número de um a seis e lance o dado.',
                  steps: [
                    'Escolha o valor da aposta dentro da mesa.',
                    'Escolha um número de um a seis.',
                    'Lance o dado e torça pelo seu número.',
                  ],
                  prizes: [
                    { label: 'Número exato', value: 'Prêmio em Dobro' },
                    { label: 'Outro número', value: 'Perde a Aposta' },
                  ],
                  note: 'Se cair exatamente o número escolhido, a mesa paga o prêmio em dobro. Se cair outro número, você perde o valor apostado.',
                },
                roleta: {
                  name: 'Roleta Europeia',
                  accent: '#B91C1C',
                  intro: 'Aposte em vermelho, preto, par, ímpar ou em um número exato de zero a trinta e seis.',
                  steps: [
                    'Escolha o valor da aposta dentro da mesa.',
                    'Escolha onde apostar: cor, paridade ou número exato.',
                    'Gire a roleta e acompanhe a bolinha.',
                  ],
                  prizes: [
                    { label: 'Vermelho ou Preto', value: 'Duas Vezes' },
                    { label: 'Par ou Ímpar', value: 'Duas Vezes' },
                    { label: 'Número exato', value: 'Trinta e Seis Vezes' },
                    { label: 'Zero verde', value: 'Cor e Paridade Perdem' },
                  ],
                  note: 'Cor e paridade retornam duas vezes a aposta. Número exato retorna trinta e seis vezes. O zero verde faz cor e paridade perderem.',
                },
                caca_niquel: {
                  name: 'Caça-Níquel',
                  accent: '#14B8A6',
                  intro: 'Três cilindros giram e param nos símbolos da linha central.',
                  steps: [
                    'Escolha o valor da aposta dentro da máquina.',
                    'Acione os três cilindros.',
                    'Confira os símbolos parados na linha central.',
                  ],
                  prizes: SLOT_SYMBOLS.map((symbol) => ({
                    label: `Trinca de ${symbol.label}`,
                    value: `${symbol.tripleMultiplier} vezes`,
                  })),
                  note: 'Três símbolos iguais na linha central retornam o valor da tabela. Qualquer par devolve exatamente o valor apostado. Três símbolos diferentes perdem a aposta.',
                },
              }[casinoHowToPlay];
              return (
                <div className="space-y-4" data-testid="casino-how-to-play-body">
                  <div
                    className="rounded-xl border px-4 py-3.5 text-center space-y-1.5"
                    style={{ borderColor: `${howTo.accent}66`, background: `linear-gradient(180deg, ${howTo.accent}1F, rgba(16,16,21,0.9))` }}
                  >
                    <p className="font-display text-base font-bold text-[#F4F1EA] whitespace-nowrap">{howTo.name}</p>
                    <p className="text-xs leading-relaxed text-[#C8C3BA]">{howTo.intro}</p>
                  </div>

                  <div className="space-y-2">
                    <p className="text-[11px] font-bold uppercase tracking-[0.18em] whitespace-nowrap" style={{ color: howTo.accent }}>
                      Como Funciona
                    </p>
                    <div className="rounded-xl border border-white/10 bg-[#121218] divide-y divide-white/6 overflow-hidden">
                      {howTo.steps.map((step, index) => (
                        <div key={step} className="flex items-center gap-3 px-3.5 py-2.5">
                          <span
                            className="w-6 h-6 rounded-full border flex items-center justify-center font-mono-num text-[11px] font-bold shrink-0"
                            style={{ borderColor: `${howTo.accent}88`, color: howTo.accent }}
                          >
                            {index + 1}
                          </span>
                          <span className="text-xs leading-relaxed text-[#E4E0D8]">{step}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <p className="text-[11px] font-bold uppercase tracking-[0.18em] whitespace-nowrap" style={{ color: howTo.accent }}>
                      {casinoHowToPlay === 'caca_niquel' ? 'Tabela de Prêmios da Trinca' : 'Prêmios'}
                    </p>
                    <div className="grid grid-cols-2 gap-1.5" data-testid="casino-how-to-play-paytable">
                      {howTo.prizes.map((prize) => (
                        <div key={prize.label} className="rounded-lg border border-white/10 bg-[#15151C] px-2.5 py-2 space-y-0.5">
                          <p className="text-[11px] font-semibold text-[#E4E0D8] leading-tight">{prize.label}</p>
                          <p className="font-mono-num text-[11px] font-bold whitespace-nowrap" style={{ color: howTo.accent }}>
                            {prize.value}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <p className="rounded-xl border border-white/8 bg-[#101015] px-3.5 py-3 text-xs leading-relaxed text-[#C8C3BA]">
                    {howTo.note}
                  </p>
                </div>
              );
            })()}

            <button
              type="button"
              data-testid="casino-how-to-play-start"
              onClick={() => {
                const game = casinoHowToPlay;
                setCasinoHowToPlay(null);
                if (game === 'dados') setShowDiceModal(true);
                if (game === 'roleta') setShowRouletteModal(true);
                if (game === 'caca_niquel') setShowSlotMachineModal(true);
              }}
              className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-lg bg-[#D4AF37] hover:bg-[#E2BE48] text-xs sm:text-sm font-bold text-[#09090B] cursor-pointer transition-colors whitespace-nowrap"
            >
              <Dices className="w-4 h-4 shrink-0" />
              <span>Começar</span>
            </button>
          </div>
        </div>
      )}

      {/* Mini-game de Leitura 3D (4+ anos) */}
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

      {/* Mini-game de Xadrez (8+ anos) */}
      {showChessModal && (
        <ChessMinigameModal
          onClose={() => setShowChessModal(false)}
          onComplete={(res) => {
            setShowChessModal(false);
            onAction({
              type: 'play_chess',
              difficulty: res.difficulty,
              outcome: res.outcome,
              playerMoves: res.playerMoves,
              intelGain: res.intelGain,
            });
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
          prisonUniform={police.imprisoned}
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
          playerStrengthScore={character.strengthScore || 0}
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
          onClose={() => setShowDiceModal(false)}
          onResolveBet={(stake, chosenNumber, rolledNumber) => {
            onAction({ type: 'gamble', stake, chosenNumber, rolledNumber });
          }}
        />
      )}

      {showRouletteModal && isAdult && !police.imprisoned && (
        <RouletteBetModal
          cash={state.finances.cash}
          onClose={() => setShowRouletteModal(false)}
          onResolveBet={(stake, result) => {
            onAction({
              type: 'gamble',
              stake,
              casinoGame: 'roleta',
              rouletteBet: result.bet,
              rouletteDrawnNumber: result.drawnNumber,
            });
          }}
        />
      )}

      {showSlotMachineModal && isAdult && !police.imprisoned && (
        <SlotMachineBetModal
          cash={state.finances.cash}
          onClose={() => setShowSlotMachineModal(false)}
          onResolveBet={(stake, result) => {
            onAction({
              type: 'gamble',
              stake,
              casinoGame: 'caca_niquel',
              slotSymbols: result.symbols,
            });
          }}
        />
      )}

      {/* Mini-game de Fraude Documental (Falsificação & Selo de Cartório) */}
      {showDocumentFraudModal && !police.imprisoned && (
        <DocumentFraudModal
          orgName={currentOrg?.name}
          baseReward={PETTY_CRIME_CONFIGS.fraude.reward}
          tributeRate={currentOrg ? FAMILY_CRIME_TRIBUTE_RATE : 0}
          onCancel={() => {
            setShowDocumentFraudModal(false);
            onAction({ type: 'flee_crime', crimeType: 'fraude' });
          }}
          onComplete={(outcome) => {
            setShowDocumentFraudModal(false);
            onAction({
              type: 'petty_crime',
              crimeType: 'fraude',
              targetOrgId: currentOrg?.id,
              minigameMultiplier: outcome.payoutMultiplier,
              suspicionMultiplier: outcome.suspicionMultiplier,
              caughtByPolice: outcome.caughtByPolice,
              minigameSucceeded: outcome.success,
            });
          }}
        />
      )}

      {/* Mini-game de Roubo de Carros (Escolha com imagem + Ligação Direta) */}
      {showCarTheftModal && !police.imprisoned && (
        <CarTheftModal
          orgName={currentOrg?.name}
          tributeRate={currentOrg ? FAMILY_CRIME_TRIBUTE_RATE : 0}
          onCloseWithoutStarting={() => setShowCarTheftModal(false)}
          onCancel={() => {
            setShowCarTheftModal(false);
            onAction({ type: 'flee_crime', crimeType: 'roubo_carro' });
          }}
          onComplete={(outcome) => {
            setShowCarTheftModal(false);
            onAction({
              type: 'petty_crime',
              crimeType: 'roubo_carro',
              targetOrgId: currentOrg?.id,
              minigameMultiplier: outcome.payoutMultiplier,
              suspicionMultiplier: outcome.suspicionMultiplier,
              caughtByPolice: outcome.caughtByPolice,
              minigameSucceeded: outcome.success,
              baseRewardOverride: outcome.baseReward,
              crimeLabelOverride: outcome.vehicleLabel,
            });
          }}
        />
      )}

      {/* Mini-game de Extorsão de comércios (proteção recorrente) */}
      {showExtortionModal && !police.imprisoned && (
        <ExtortionMinigameModal
          newExtortionBlocked={isDoneThisMonth('petty_crime:furto') || !canPerformPettyCrime(state, 'furto')}
          newExtortionBlockedReason={!canPerformPettyCrime(state, 'furto') ? 'Extorsão nova só a partir de Soldado. Gerencie as proteções ativas.' : undefined}
          orgName={currentOrg?.name}
          tributeRate={currentOrg ? FAMILY_CRIME_TRIBUTE_RATE : 0}
          protections={state.extortionProtections ?? []}
          onManageProtection={(protectionId, operation) =>
            onAction({ type: 'manage_extortion', protectionId, operation })
          }
          onClose={() => {
            // Fechar no X é só não iniciar a extorsão: sem fuga e sem consequência.
            setShowExtortionModal(false);
          }}
          onComplete={(outcome) => {
            setShowExtortionModal(false);
            if (!outcome.success && !outcome.caughtByPolice) {
              onAction({ type: 'flee_crime', crimeType: 'furto' });
              return;
            }
            onAction({
              type: 'petty_crime',
              crimeType: 'furto',
              targetOrgId: currentOrg?.id,
              minigameMultiplier: outcome.payoutMultiplier,
              suspicionMultiplier: outcome.suspicionMultiplier,
              caughtByPolice: outcome.caughtByPolice,
              minigameSucceeded: outcome.success,
              baseRewardOverride: outcome.baseReward,
              crimeLabelOverride: outcome.crimeLabel,
              extortionProtection: outcome.protection,
            });
          }}
        />
      )}

      {/* Mini-game de Cofre Giratório (Invasão a Cofre Privado) */}
      {showSafeCrackModal && !police.imprisoned && canPerformPettyCrime(state, 'assalto') && (
        <SafeCrackModal
          title="Invasão a Cofre Privado"
          subtitle={`Gire o disco e trave os 3 códigos antes da polícia chegar (${currentOrg?.name || 'Ruas'}).`}
          orgName={currentOrg?.name}
          baseReward={PETTY_CRIME_CONFIGS.assalto.reward}
          tributeRate={currentOrg ? FAMILY_CRIME_TRIBUTE_RATE : 0}
          onClose={() => {
            setShowSafeCrackModal(false);
            onAction({ type: 'flee_crime', crimeType: 'assalto' });
          }}
          onComplete={(summary) => {
            setShowSafeCrackModal(false);
            onAction({
              type: 'petty_crime',
              crimeType: 'assalto',
              targetOrgId: currentOrg?.id,
              minigameMultiplier: summary.payoutMultiplier,
              suspicionMultiplier: summary.suspicionMultiplier,
              baseRewardOverride: Math.round(
                PETTY_CRIME_CONFIGS.assalto.reward * summary.lootMultiplier
              ),
              caughtByPolice: Boolean(summary.caughtByPolice),
              policeOutcome: summary.policeOutcome,
              minigameSucceeded: !summary.caughtByPolice && summary.pinsUnlocked >= summary.totalPins,
            });
          }}
        />
      )}

      {/* Mini-game de Negociação no Cais (Desvio de Carga) */}
      {showCargoModal && !police.imprisoned && (
        <CargoNegotiationModal
          title="Desvio de Carga no Cais"
          subtitle={`Negocie o lote clandestino para multiplicar o pagamento (${currentOrg?.name || 'Ruas'}).`}
          orgName={currentOrg?.name}
          baseReward={PETTY_CRIME_CONFIGS.contrabando.reward}
          tributeRate={currentOrg ? FAMILY_CRIME_TRIBUTE_RATE : 0}
          onClose={() => {
            setShowCargoModal(false);
            onAction({ type: 'flee_crime', crimeType: 'contrabando' });
          }}
          onComplete={({ payoutMultiplier, suspicionMultiplier, caughtByPolice, policeOutcome }) => {
            setShowCargoModal(false);
            onAction({
              type: 'petty_crime',
              crimeType: 'contrabando',
              targetOrgId: currentOrg?.id,
              minigameMultiplier: payoutMultiplier,
              suspicionMultiplier,
              caughtByPolice,
              policeOutcome,
              minigameSucceeded: !caughtByPolice,
            });
          }}
        />
      )}

      {showPrisonWorkshopModal && police.imprisoned && (
        <PrisonWorkshopModal
          onCancel={() => setShowPrisonWorkshopModal(false)}
          onComplete={({ stonesBroken, perfectStrikes }) => {
            setShowPrisonWorkshopModal(false);
            onPoliceAction?.({ type: 'prison_work_program', stonesBroken, perfectStrikes });
          }}
        />
      )}
      {showPrisonCafeteriaModal && police.imprisoned && (
        <PrisonCafeteriaModal
          onCancel={() => setShowPrisonCafeteriaModal(false)}
          onComplete={({ servedPlates, targetPlates, spills }) => {
            setShowPrisonCafeteriaModal(false);
            onPoliceAction?.({ type: 'prison_serve_food', servedPlates, targetPlates, spills });
          }}
        />
      )}

      {pendingConversation && (
        <ConversationModal
          person={pendingConversation.person}
          context={pendingConversation.kind === 'date_new' ? 'romance' : 'friendship'}
          onClose={() => setPendingConversation(null)}
          onFinish={(outcome) => {
            const pending = pendingConversation;
            setPendingConversation(null);
            if (pending.kind === 'date_new') {
              onRelAction({
                type: 'date_new',
                candidate: {
                  name: pending.candidate.name,
                  age: pending.candidate.age,
                  personality: pending.candidate.personality,
                  profession: pending.candidate.profession,
                  avatar: pending.candidate.avatar,
                },
                conversation: outcome,
              });
            } else {
              onRelAction({
                type: 'make_friend',
                candidate: pending.candidate,
                conversation: outcome,
              });
            }
          }}
        />
      )}
    </div>
  );
};
