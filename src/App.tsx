import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Activity,
  AlertCircle,
  BarChart3,
  Biohazard,
  CheckCircle2,
  Crown,
  Lock,
  MapPin,
  Menu,
  Plus,
  Settings,
  ShieldAlert,
  Store,
  User,
  Wallet,
  X,
} from 'lucide-react';
import { LAWYER_OPTIONS, migrateLawyerTier } from './game/constants';
import { getNewNortDistrictById } from './game/newNortMapData';
import {
  advanceOneMonth,
  chooseStartingMafia,
  CreateCharacterInput,
  ensureHealthState,
  exportGameJson,
  formatCurrency,
  formatPrisonRemaining,
  getCharacterCargoLabel,
  getRecidivismInfo,
  performActivity,
  performBusinessAction,
  performFinanceAction,
  performOrgAction,
  performPoliceAction,
  performRelationshipAction,
  performTerritoryAction,
  resolveBoxingEventChallenge,
  resolveEventChoice,
} from './game/engine';
import { BoxingMatchOutcome, getGymStrengthInfo, isNavTabVisibleForAge } from './game/minigames';
import { performPrisonExtraAction, travelToNewNortDistrict } from './game/sandbox';
import {
  clearAuthToken,
  createOnlineGame,
  deleteOnlineGame,
  getAuthToken,
  getCurrentUser,
  listOnlineGames,
  loadOnlineGame,
  loginAccount,
  logoutAccount,
  registerAccount,
  submitGameCommand,
  type AuthUser,
} from './game/onlineApi';
import {
  isSoundMuted,
  LISTENING_MUSIC_DURATION_MS,
  playActivitySound,
  playAdvanceMonth,
  playBirthdayFanfare,
  playCalendarFlip,
  playCashGain,
  playCashSpend,
  playCrimeAction,
  playDeathSound,
  playDrawerToggle,
  playError,
  playEventPopup,
  playHeartChime,
  playModalOpen,
  playPoliceSiren,
  playPrisonCellDoor,
  playPromotionFanfare,
  playPurchaseChime,
  playSuccess,
  playTabSwitch,
  playUiClick,
  stopPoliceSiren,
  toggleSoundMuted,
} from './game/sound';
import { AttributeDeltaMap, computeStateDeltas, FloatingDelta } from './game/uiDeltas';
import { AvatarConfig, GameState, KillMethodId, NavTab, ScreenPhase } from './game/types';
import { AvatarPortrait } from './components/AvatarPortrait';
import { AccountGate } from './components/AccountGate';
import { CalendarAdvanceOverlay, CalendarTransitionState } from './components/CalendarAdvanceOverlay';
import { CharacterCreator } from './components/CharacterCreator';
import { CharacterSheetModal, SelectedCharacterTarget } from './components/CharacterSheetModal';
import { CourtroomCutsceneModal, CourtroomTrialCutsceneData } from './components/CourtroomCutsceneModal';
import { EventModal } from './components/EventModal';
import { FloatingDeltas } from './components/FloatingDeltas';
import { GameOverModal } from './components/GameOverModal';
import { KillMethodModal } from './components/KillMethodModal';
import { BoxingMinigameModal } from './components/minigames/BoxingMinigameModal';
import { MafiaChoiceModal } from './components/MafiaChoiceModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { FullscreenButton } from './components/FullscreenButton';
import { ProfileModal } from './components/ProfileModal';
import { SaveModal } from './components/SaveModal';
import { TitleScreen } from './components/TitleScreen';
import { TutorialOverlay } from './components/TutorialOverlay';
import { VirtualKeyboardProvider } from './components/VirtualKeyboard';
import { ActivityCategoryId, AtividadesTab } from './components/tabs/AtividadesTab';
import { EstatisticasTab } from './components/tabs/EstatisticasTab';
import { FinancasSubTab, FinancasTab } from './components/tabs/FinancasTab';
import { LojaTab } from './components/tabs/LojaTab';
import { OrganizacaoTab } from './components/tabs/OrganizacaoTab';
import { PoliciaTab } from './components/tabs/PoliciaTab';
import { TerritoriosTab } from './components/tabs/TerritoriosTab';
import { VidaTab } from './components/tabs/VidaTab';
import { splitValueText, VALUE_TONE_CLASS } from './game/timelineFormat';

const NAV_ITEMS: Array<{ id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'vida', label: 'Vida', icon: User },
  { id: 'financas', label: 'Finanças', icon: Wallet },
  { id: 'loja', label: 'Loja', icon: Store },
  { id: 'territorios', label: 'Mapa', icon: MapPin },
  { id: 'policia', label: 'Jurídico', icon: ShieldAlert },
  { id: 'estatisticas', label: 'Estatísticas', icon: BarChart3 },
];


function renderFeedbackText(text: string): React.ReactNode {
  return splitValueText(text).map((part, idx) =>
    part.tone ? (
      <span key={idx} className={`font-bold ${VALUE_TONE_CLASS[part.tone]}`}>{part.text}</span>
    ) : (
      <React.Fragment key={idx}>{part.text}</React.Fragment>
    )
  );
}

/** Última frase da conversa com relação/confiança, para o card temporário padrão. */
function buildConversationNoticeText(
  closingLine: string | undefined,
  relationDelta: number,
  trustDelta: number,
  prefix?: string
): string {
  const deltas: string[] = [];
  if (relationDelta !== 0) {
    deltas.push(`${relationDelta > 0 ? '+' : ''}${relationDelta} Relação`);
  }
  if (trustDelta !== 0) {
    deltas.push(`${trustDelta > 0 ? '+' : ''}${trustDelta} Confiança`);
  }
  const deltaText = deltas.length > 0 ? deltas.join(' · ') : 'Relação e confiança sem mudança';
  // Procurar romance e fazer amizade: a última frase do personagem não
  // entra na notificação; só o resultado e relação/confiança.
  return `${prefix ? `${prefix} ` : ''}${closingLine ? `“${closingLine}” ` : ''}${deltaText}`;
}

const PRISON_LOCKED_TABS: ReadonlySet<NavTab> = new Set([
  'financas',
  'loja',
  'patrimonio',
  'negocios',
]);

const TUTORIAL_DONE_KEY = 'mafia_life_tutorial_done_v1';

interface NoticeActor {
  name: string;
  avatar: AvatarConfig;
  gender?: 'M' | 'F';
  age?: number;
  alive?: boolean;
  killed?: boolean;
}

export default function App() {
  const [savedGames, setSavedGames] = useState<GameState[]>([]);
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [screenPhase, setScreenPhase] = useState<ScreenPhase>('title');
  const [activeTab, setActiveTab] = useState<NavTab>('vida');
  const [atividadesCategory, setAtividadesCategory] = useState<ActivityCategoryId>('desenvolvimento');
  const [financasSubTab, setFinancasSubTab] = useState<FinancasSubTab>('resumo');
  const [pendingEventKillChoice, setPendingEventKillChoice] = useState<{
    choiceIdx: number;
    targetName: string;
    subtitle: string;
    targetAvatar?: AvatarConfig;
    targetGender?: 'M' | 'F';
    targetAge?: number;
  } | null>(null);
  const [pendingEventBoxingChoice, setPendingEventBoxingChoice] = useState<{
    choiceIdx: number;
  } | null>(null);
  const [feedback, setFeedback] = useState<{
    id: number;
    text: string;
    ok: boolean;
    actor?: NoticeActor;
    aboveModal?: boolean;
  } | null>(null);
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showTutorial, setShowTutorial] = useState(false);
  const [tutorialRunId, setTutorialRunId] = useState(0);
  const [selectedCharacter, setSelectedCharacter] = useState<SelectedCharacterTarget | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [muted, setMuted] = useState<boolean>(() => isSoundMuted());
  const [floatingDeltas, setFloatingDeltas] = useState<FloatingDelta[]>([]);
  const [recentAttrDeltas, setRecentAttrDeltas] = useState<AttributeDeltaMap>({});
  const [cashPulse, setCashPulse] = useState<{ key: number; dir: 'up' | 'down' } | null>(null);
  const [plusBurstKey, setPlusBurstKey] = useState<number>(0);
  const [calendarTransition, setCalendarTransition] = useState<CalendarTransitionState | null>(null);
  const [activityClock, setActivityClock] = useState<{
    active: boolean;
    label?: string;
    variant?: 'clock' | 'vinyl';
  } | null>(null);
  const [pendingTrial, setPendingTrial] = useState<{
    data: CourtroomTrialCutsceneData;
    nextState: GameState;
    message: string;
    success: boolean;
  } | null>(null);

  const prevAliveStateRef = useRef<{ id: string; alive: boolean } | null>(null);
  const prevImprisonedRef = useRef<{ id: string; imprisoned: boolean; prisonDays: number; detained: boolean } | null>(null);
  const attrDeltaTimerRef = useRef<number | null>(null);
  const cashPulseTimerRef = useRef<number | null>(null);
  const activityClockTimerRef = useRef<number | null>(null);
  const deltaCounterRef = useRef<number>(0);
  const noticeDragRef = useRef<{ pointerId: number; startX: number } | null>(null);
  const [noticeDragX, setNoticeDragX] = useState(0);
  const gameRevisionRef = useRef(0);
  const activeGameIdRef = useRef<string | null>(null);
  const commandQueueRef = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    let active = true;
    if (!getAuthToken()) {
      setAuthLoading(false);
      return;
    }

    void Promise.all([getCurrentUser(), listOnlineGames()])
      .then(([user, games]) => {
        if (!active) return;
        setAuthUser(user);
        setSavedGames(games.map((game) => game.state));
      })
      .catch((error: unknown) => {
        if (!active) return;
        console.error('Não foi possível restaurar a sessão online.', error);
        clearAuthToken();
      })
      .finally(() => {
        if (active) setAuthLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  // Trigger death sound immediately when the active character transitions from alive -> dead
  // Trigger attached police siren MP3 strictly when the player is arrested (false -> true)
  useEffect(() => {
    if (!gameState) {
      prevAliveStateRef.current = null;
      prevImprisonedRef.current = null;
      stopPoliceSiren();
      return;
    }
    const charKey = `${gameState.character.firstName}:${gameState.character.lastName}:${gameState.careerStats.generation}`;
    const prevAlive = prevAliveStateRef.current;
    if (prevAlive && prevAlive.id === charKey && prevAlive.alive && !gameState.character.alive) {
      playDeathSound();
    }
    prevAliveStateRef.current = { id: charKey, alive: gameState.character.alive };

    const isImprisoned = Boolean(gameState.police?.imprisoned);
    const prisonDays = gameState.police?.prisonDaysLeft || 0;
    const prevImp = prevImprisonedRef.current;
    const activeCase = gameState.police?.activeCase;
    const arrestedCommittingCrime = Boolean(
      activeCase?.detainedAwaitingTrial || activeCase?.mandatoryTrial || activeCase?.caughtInTheAct,
    );
    if (
      prevImp && prevImp.id === charKey && arrestedCommittingCrime &&
      !prevImp.detained && (isImprisoned || activeCase?.detainedAwaitingTrial)
    ) {
      // Preso cometendo crime (flagrante ou fiança revogada): sirene real.
      playPoliceSiren();
    } else if (prevImp && prevImp.id === charKey && !prevImp.imprisoned && isImprisoned) {
      // Condenado/cumprindo pena: porta de cela.
      playPrisonCellDoor();
    } else if (
      prevImp && prevImp.id === charKey && prevImp.imprisoned && isImprisoned &&
      prevImp.prisonDays <= 0 && prisonDays > 0
    ) {
      // Detido aguardando julgamento foi condenado no Jurídico.
      playPrisonCellDoor();
    } else if (!isImprisoned && prevImp?.imprisoned) {
      stopPoliceSiren();
    }
    prevImprisonedRef.current = { id: charKey, imprisoned: isImprisoned, prisonDays, detained: arrestedCommittingCrime };
  }, [gameState]);

  // Sync body dataset.state for game state visibility
  useEffect(() => {
    if (screenPhase !== 'playing' || !gameState) {
      document.body.dataset.state = 'title';
    } else if (!gameState.character.alive) {
      document.body.dataset.state = 'gameover';
    } else {
      document.body.dataset.state = 'playing';
    }
  }, [screenPhase, gameState]);

  // Redirect away from hidden/removed/minor-locked/prison-locked tabs
  useEffect(() => {
    if (!gameState) return;
    if (
      activeTab !== 'territorios' &&
      (!isNavTabVisibleForAge(activeTab, gameState.character.age) ||
        (gameState.character.age < 18 &&
          (activeTab === 'financas' || activeTab === 'patrimonio' || activeTab === 'negocios')))
    ) {
      setActiveTab('vida');
    } else if (gameState.police.activeCase?.mandatoryTrial && activeTab !== 'policia') {
      setActiveTab('policia');
    } else if (gameState.police.imprisoned && PRISON_LOCKED_TABS.has(activeTab)) {
      setActiveTab('policia');
    }
  }, [activeTab, gameState]);

  // Always scroll back to the top whenever a menu or screen changes
  const scrollPageToTop = useCallback(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }, []);

  useEffect(() => {
    scrollPageToTop();
  }, [activeTab, screenPhase, scrollPageToTop]);

  // Auto-dismiss centered notification after 4.5 seconds
  useEffect(() => {
    setNoticeDragX(0);
    noticeDragRef.current = null;
    if (!feedback) return;
    const timer = window.setTimeout(() => {
      setFeedback(null);
    }, 4500);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  // Immediately finalize/dismiss any active notification when an event modal or death screen appears
  useEffect(() => {
    if (
      gameState?.pendingEvent ||
      gameState?.pendingMafiaChoice ||
      !gameState?.character.alive ||
      pendingEventKillChoice ||
      pendingEventBoxingChoice
    ) {
      setFeedback(null);
    }
  }, [
    gameState?.pendingEvent,
    gameState?.pendingMafiaChoice,
    gameState?.character.alive,
    pendingEventKillChoice,
    pendingEventBoxingChoice,
  ]);

  const showNotice = useCallback(
    (text: string, ok = true, actor?: NoticeActor, aboveModal = false) => {
      setFeedback({ id: Date.now(), text, ok, actor, aboveModal });
    },
    []
  );

  const refreshSavedGames = useCallback(async () => {
    const games = await listOnlineGames();
    setSavedGames(games.map((game) => game.state));
    return games;
  }, []);

  const handleLogin = useCallback(
    async (email: string, password: string) => {
      const user = await loginAccount(email, password);
      const games = await listOnlineGames();
      setAuthUser(user);
      setSavedGames(games.map((game) => game.state));
    },
    []
  );

  const handleRegister = useCallback(
    async (email: string, password: string) => {
      const user = await registerAccount(email, password);
      setAuthUser(user);
      setSavedGames([]);
    },
    []
  );

  const handleLogout = useCallback(async () => {
    try {
      await logoutAccount();
    } catch (error) {
      console.error('A sessão não pôde ser encerrada no servidor.', error);
    } finally {
      clearAuthToken();
      activeGameIdRef.current = null;
      gameRevisionRef.current = 0;
      setAuthUser(null);
      setSavedGames([]);
      setGameState(null);
      setScreenPhase('title');
    }
  }, []);

  const runServerCommand = useCallback(
    async <TOutcome extends { nextState: GameState },>(
      command: { type: string; [key: string]: unknown }
    ): Promise<TOutcome | null> => {
      const gameId = activeGameIdRef.current;
      if (!gameId) {
        showNotice('Escolha uma vida online antes de jogar.', false);
        return null;
      }

      const pending = commandQueueRef.current.then(async () => {
        const response = await submitGameCommand<Omit<TOutcome, 'nextState'>>(
          gameId,
          gameRevisionRef.current,
          command
        );
        gameRevisionRef.current = response.revision;
        setGameState(response.state);
        setSavedGames((current) => {
          const found = current.some((game) => game.lifeId === response.state.lifeId);
          return found
            ? current.map((game) => (game.lifeId === response.state.lifeId ? response.state : game))
            : [...current, response.state];
        });
        return { ...response.outcome, nextState: response.state } as TOutcome;
      });
      commandQueueRef.current = pending.then(
        () => undefined,
        () => undefined
      );

      try {
        return await pending;
      } catch (error) {
        const message =
          error instanceof Error ? error.message : 'A ação não foi concluída no servidor.';
        showNotice(message, false);
        if (error instanceof Error && 'statusCode' in error && error.statusCode === 409) {
          const games = await refreshSavedGames();
          const latest = games.find((game) => game.id === gameId);
          if (latest) {
            gameRevisionRef.current = latest.revision;
            setGameState(latest.state);
          }
        }
        return null;
      }
    },
    [refreshSavedGames, showNotice]
  );

  const notifyForResult = useCallback(
    (nextState: GameState, text: string, ok = true, actor?: NoticeActor, aboveModal = false) => {
      if (!nextState.character.alive || nextState.pendingEvent) {
        setFeedback(null);
        return;
      }
      showNotice(text, ok, actor, aboveModal);
    },
    [showNotice]
  );

  const triggerDeltaEffects = useCallback((prev: GameState, next: GameState) => {
    const diff = computeStateDeltas(prev, next);

    if (diff.floatingItems.length > 0) {
      const batch = diff.floatingItems.map((item) => {
        deltaCounterRef.current += 1;
        return {
          ...item,
          id: `delta-${deltaCounterRef.current}`,
        };
      });
      setFloatingDeltas((curr) => [...curr.slice(-4), ...batch]);
      const ids = new Set(batch.map((b) => b.id));
      window.setTimeout(() => {
        setFloatingDeltas((curr) => curr.filter((item) => !ids.has(item.id)));
      }, 1500);
    }

    if (Object.keys(diff.attrDeltas).length > 0) {
      setRecentAttrDeltas(diff.attrDeltas);
      if (attrDeltaTimerRef.current) {
        window.clearTimeout(attrDeltaTimerRef.current);
      }
      attrDeltaTimerRef.current = window.setTimeout(() => {
        setRecentAttrDeltas({});
      }, 2400);
    }

    if (diff.cashDelta !== 0) {
      setCashPulse({ key: Date.now(), dir: diff.cashDelta > 0 ? 'up' : 'down' });
      if (cashPulseTimerRef.current) {
        window.clearTimeout(cashPulseTimerRef.current);
      }
      cashPulseTimerRef.current = window.setTimeout(() => {
        setCashPulse(null);
      }, 750);
    }

    return diff;
  }, []);

  const handleToggleMute = useCallback(() => {
    const nextMuted = toggleSoundMuted();
    setMuted(nextMuted);
  }, []);

  const handleSelectTab = useCallback(
    (tab: NavTab) => {
      if (gameState?.police.activeCase?.mandatoryTrial && tab !== 'policia') {
        return;
      }
      if (gameState?.police.imprisoned && PRISON_LOCKED_TABS.has(tab)) {
        return;
      }
      if (
        gameState &&
        gameState.character.age < 18 &&
        (tab === 'financas' || tab === 'patrimonio' || tab === 'negocios')
      ) {
        return;
      }
      playTabSwitch();
      if (tab === 'patrimonio') {
        setFinancasSubTab('patrimonio');
        setActiveTab('financas');
      } else if (tab === 'negocios') {
        setFinancasSubTab('negocios');
        setActiveTab('financas');
      } else {
        setActiveTab(tab);
      }
      setMobileMenuOpen(false);
      scrollPageToTop();
    },
    [gameState, scrollPageToTop]
  );

  const handleStartNewLife = useCallback(async (input: CreateCharacterInput) => {
    try {
      const created = await createOnlineGame(input);
      activeGameIdRef.current = created.id;
      gameRevisionRef.current = created.revision;
      setSavedGames((current) => [...current, created.state]);
      setGameState(created.state);
      setActiveTab('vida');
      setScreenPhase('playing');
      setFeedback(null);
      try {
        localStorage.removeItem(TUTORIAL_DONE_KEY);
      } catch {
        console.error('Não foi possível limpar o progresso local do tutorial.');
      }
      setTutorialRunId((n) => n + 1);
      setShowTutorial(true);
      playSuccess();
    } catch (error) {
      throw new Error(
        error instanceof Error ? error.message : 'Não foi possível criar uma vida no servidor.'
      );
    }
  }, []);

  const handleContinueLife = useCallback(async (lifeId: string) => {
    try {
      const loaded = await loadOnlineGame(lifeId);
      activeGameIdRef.current = loaded.id;
      gameRevisionRef.current = loaded.revision;
      playUiClick();
      setGameState(loaded.state);
      setActiveTab('vida');
      setScreenPhase('playing');
      setFeedback(null);
    } catch (error) {
      showNotice(error instanceof Error ? error.message : 'Não foi possível carregar essa vida.', false);
    }
  }, [showNotice]);

  const handleDeleteLife = useCallback(async (lifeId: string) => {
    try {
      await deleteOnlineGame(lifeId);
      playUiClick();
      setSavedGames((current) => current.filter((game) => game.lifeId !== lifeId));
    } catch (error) {
      showNotice(error instanceof Error ? error.message : 'Não foi possível excluir essa vida.', false);
    }
  }, [showNotice]);

  const handleExportJson = useCallback(() => {
    if (!gameState) return;
    playUiClick();
    const json = exportGameJson(gameState);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mafia-life-${gameState.character.firstName.toLowerCase()}-r${gameState.roundNumber ?? 1}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [gameState]);

  const handleAdvanceTime = useCallback(async () => {
    if (
      !gameState ||
      gameState.pendingEvent ||
      gameState.pendingMafiaChoice ||
      !gameState.character.alive ||
      gameState.police.activeCase?.mandatoryTrial
    ) {
      return;
    }
    setFeedback(null);
    setPlusBurstKey((k) => k + 1);
    const fromRound = gameState.roundNumber ?? gameState.sandbox?.roundNumber ?? Math.max(1, (gameState.fortnightsElapsed || 0) + 1);
    const result = await runServerCommand<ReturnType<typeof advanceOneMonth>>({
      type: 'advance_month',
    });
    if (!result) return;
    const { nextState } = result;
    const toRound = nextState.roundNumber ?? nextState.sandbox?.roundNumber ?? fromRound + 1;
    setCalendarTransition({
      key: Date.now(),
      fromRound,
      toRound,
    });
    playCalendarFlip();
    // Julgamento automático de processo vencido: cena do juiz falando a sentença.
    if (nextState.pendingTrialCutscene) {
      const cutscene = nextState.pendingTrialCutscene;
      const judgeContact = nextState.police.politicalContacts?.find((contact) => contact.id === 'juiz');
      setPendingTrial({
        data: {
          judgeName: judgeContact?.name || 'Arthur Nóbrega',
          charge: cutscene.charge,
          charges: cutscene.charges,
          lawyerName: cutscene.lawyerName,
          acquitted: cutscene.acquitted,
          sentencedLife: cutscene.sentencedLife,
          assetsConfiscated: cutscene.assetsConfiscated,
          verdictMessage: cutscene.verdictMessage,
          penaltyLabel: cutscene.penaltyLabel,
          bailGranted: cutscene.bailGranted,
          bailAmount: cutscene.bailAmount,
          recidivistSameCrime: cutscene.recidivistSameCrime ?? null,
          organizedCrime: Boolean(cutscene.organizedCrime),
        },
        nextState: { ...nextState, pendingTrialCutscene: null },
        message: cutscene.verdictMessage,
        success: cutscene.acquitted,
      });
    }
    setActiveTab('vida');
    setMobileMenuOpen(false);
    const diff = triggerDeltaEffects(gameState, nextState);

    if (nextState.pendingMafiaChoice || nextState.pendingEvent || !nextState.character.alive) {
      setFeedback(null);
      if (nextState.pendingMafiaChoice || nextState.pendingEvent) {
        playEventPopup();
      }
    } else {
      // Comércio que não pagou a proteção: sem notificação temporária.
      // O atraso vira status permanente acima dos atributos na Vida
      // enquanto durar (VidaTab), além do registro na linha do tempo.
      if (diff.agedUp) {
        playBirthdayFanfare();
      } else {
        playAdvanceMonth();
      }
    }
  }, [gameState, runServerCommand, showNotice, triggerDeltaEffects]);


  const handleChooseMafia = useCallback(
    async (orgId: string) => {
      if (!gameState) return;
      const res = await runServerCommand<ReturnType<typeof chooseStartingMafia>>({
        type: 'choose_starting_mafia',
        orgId,
      });
      if (!res) return;
      triggerDeltaEffects(gameState, res.nextState);
      if (res.success) playPromotionFanfare();
      else playError();
      notifyForResult(res.nextState, res.message, res.success);
    },
    [gameState, notifyForResult, runServerCommand, triggerDeltaEffects]
  );

  const finalizeEventChoice = useCallback(
    async (choiceIdx: number, killMethod?: KillMethodId) => {
      if (!gameState) return;
      const ev = gameState.pendingEvent;
      const wasBirthday17 = ev?.id === 'aniversario_17_loja_roupas';
      const prevCash = gameState.finances.cash;
      const result = await runServerCommand<ReturnType<typeof resolveEventChoice>>({
        type: 'event_choice',
        choiceIndex: choiceIdx,
        ...(killMethod ? { killMethod } : {}),
      });
      if (!result) return;
      const { nextState, outcomeText } = result;
      triggerDeltaEffects(gameState, nextState);

      if (wasBirthday17) {
        setActiveTab('loja');
      }

      if (killMethod) {
        playCrimeAction();
      } else if (nextState.finances.cash > prevCash) {
        playCashGain();
      } else {
        playUiClick();
      }

      if (outcomeText) {
        const chosen = ev?.choices[choiceIdx];
        const targetAvatar = chosen?.killTargetAvatar || ev?.targetAvatar;
        const actor = targetAvatar
          ? {
              name: chosen?.killTargetName || ev?.targetName || 'Alvo',
              avatar: targetAvatar,
              gender: chosen?.killTargetGender ?? ev?.targetGender ?? 'M',
              age: chosen?.killTargetAge ?? ev?.targetAge ?? 38,
              alive: killMethod ? false : true,
              killed: Boolean(killMethod),
            }
          : undefined;
        notifyForResult(nextState, outcomeText, true, actor);
      } else if (!nextState.character.alive || nextState.pendingEvent) {
        setFeedback(null);
      }
    },
    [gameState, notifyForResult, runServerCommand, triggerDeltaEffects]
  );

  const handleResolveEvent = useCallback(
    async (choiceIdx: number) => {
      if (!gameState) return;
      const ev = gameState.pendingEvent;
      const chosen = ev?.choices[choiceIdx];
      if (chosen?.requiresKillMethod) {
        playModalOpen();
        setPendingEventKillChoice({
          choiceIdx,
          targetName: chosen.killTargetName || ev?.targetName || 'o alvo da ordem',
          subtitle: ev?.title || 'Ordem Direta de Execução',
          targetAvatar: chosen.killTargetAvatar || ev?.targetAvatar,
          targetGender: chosen.killTargetGender || ev?.targetGender || 'M',
          targetAge: chosen.killTargetAge || ev?.targetAge || 38,
        });
        return;
      }
      if (
        chosen?.requiresBoxingMatch ||
        (ev?.title === 'Desafio no Clube de Boxe' && chosen?.id === 'subir_no_ringue')
      ) {
        playModalOpen();
        setPendingEventBoxingChoice({ choiceIdx });
        return;
      }
      await finalizeEventChoice(choiceIdx);
    },
    [finalizeEventChoice, gameState]
  );

  const renderScreen = () => {
    if (screenPhase === 'title') {
      return (
        <TitleScreen
          savedGames={savedGames}
          onStartNew={() => {
            playUiClick();
            setScreenPhase('create');
          }}
          onContinueLife={handleContinueLife}
          onDeleteLife={handleDeleteLife}
        />
      );
    }

    if (screenPhase === 'create') {
      return (
        <CharacterCreator
          onConfirm={handleStartNewLife}
          onBack={() => {
            playUiClick();
            setScreenPhase('title');
          }}
        />
      );
    }

    if (!gameState) return null;

    const { character, finances, police } = gameState;
    const activeIllness = ensureHealthState(gameState).activeIllness;
    const isAdult = character.age >= 18;
    const cargoLabel = getCharacterCargoLabel(gameState);
    const currentDistrict = getNewNortDistrictById(gameState.sandbox?.currentDistrict);
    const currentRound =
      gameState.roundNumber ??
      gameState.sandbox?.roundNumber ??
      Math.max(1, (gameState.fortnightsElapsed || 0) + 1);
    const visibleNavItems = NAV_ITEMS.filter((item) => isNavTabVisibleForAge(item.id, character.age));

    const activitiesUnlocked = isNavTabVisibleForAge('atividades', character.age);

    // Symmetric vertical portrait bottom bar shortcuts flanking the center "+" button
    const leftShortcuts: Array<{ id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
      { id: 'vida', label: 'Vida', icon: User },
      { id: 'atividades', label: 'Atividades', icon: Activity },
    ];

    const rightShortcuts: Array<{ id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }> = isAdult
      ? [
          { id: 'organizacao', label: 'Família', icon: Crown },
        ]
      : [
          { id: 'territorios', label: 'Mapa', icon: MapPin },
        ];

    return (
      <div className="min-h-dvh bg-[#050507] text-[#F4F1EA] flex flex-col items-center">
        <div className="relative w-full max-w-[520px] min-h-dvh bg-[#09090B] flex flex-col shadow-[0_0_60px_rgba(0,0,0,0.8)]">
        {/* Discreet Slow Orbiting Perimeter Police Siren Effect active only at 200% Fugitive */}
        {!police.imprisoned && (Boolean(police.fugitive) || police.suspicion >= 200) && (
          <div
            data-testid="police-siren-overlay"
            data-siren-mode="fugitive"
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-40 overflow-hidden siren-perimeter-mask opacity-45"
          >
            {/* Primary slow orbiting red/blue police lightbar beam sweeping gently around edges */}
            <div
              className="absolute left-1/2 top-1/2 w-[175vmax] h-[175vmax] blur-3xl siren-orbit-beam-fugitive"
              style={{
                background:
                  'conic-gradient(from 0deg, rgba(239,68,68,0.38) 0deg, rgba(220,38,38,0.18) 44deg, transparent 88deg, transparent 174deg, rgba(59,130,246,0.38) 180deg, rgba(37,99,235,0.18) 224deg, transparent 268deg, transparent 354deg, rgba(239,68,68,0.38) 360deg)',
              }}
            />
            {/* Secondary discreet trailing glow halo */}
            <div
              className="siren-edge-pulse absolute inset-0"
              style={{
                boxShadow:
                  'inset 0 0 28px 4px rgba(220,38,38,0.16), inset 0 0 54px 6px rgba(37,99,235,0.12)',
              }}
            />
          </div>
        )}

        {/* Floating Animated Delta Feedback HUD */}
        <FloatingDeltas items={floatingDeltas} />

        {/* Top Character Status Header (Vertical Portrait Glassmorphic Aligned) */}
        <header data-testid="character-header" className="sticky top-0 z-30 noir-glass border-b border-white/10 px-2 min-h-[66px] pt-[calc(env(safe-area-inset-top,0px)+10px)] pb-2.5 flex items-center">
          <div className="w-full flex items-center justify-between gap-1.5 min-w-0">
            {/* Clickable Portrait + Name / Cargo·Family / District */}
            <div className="flex items-center gap-1.5 min-w-0 flex-1">
              <button
                type="button"
                onClick={() => {
                  playModalOpen();
                  setShowProfileModal(true);
                }}
                aria-label="Expandir perfil completo do personagem"
                title="Clique para expandir o perfil completo"
                className="btn-tactile shrink-0 rounded-full cursor-pointer group"
              >
                <AvatarPortrait
                  avatar={character.avatar}
                  age={character.age}
                  imprisoned={police.imprisoned}
                  alive={character.alive}
                  happiness={character.attributes.felicidade}
                  health={character.attributes.saude}
                  isSick={Boolean(activeIllness)}
                  size={36}
                  className="shrink-0 ring-1 ring-[#D4AF37]/45 group-hover:ring-[#D4AF37] transition-all"
                />
              </button>
              <div className="min-w-0 flex-1 h-[36px] flex flex-col justify-center gap-0.5">
                <button
                  type="button"
                  onClick={() => {
                    playModalOpen();
                    setShowProfileModal(true);
                  }}
                  className="font-display font-bold text-[13px] text-[#F4F1EA] leading-none text-left hover:text-[#F7DC7F] transition-colors cursor-pointer whitespace-nowrap break-words"
                >
                  {character.firstName} {character.lastName}
                </button>
                <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0 leading-none">
                  <span
                    data-testid="topbar-cargo-label"
                    className="text-[10px] text-[#D4AF37] font-medium leading-none whitespace-nowrap"
                  >
                    {cargoLabel}
                  </span>
                  <span
                    data-testid="topbar-district-label"
                    className="inline-flex items-center gap-0.5 text-[10px] text-[#A6A199] font-medium leading-none whitespace-nowrap"
                  >
                    <MapPin className="w-2.5 h-2.5 text-[#D4AF37]/80 shrink-0" />
                    <span>{currentDistrict.name}</span>
                  </span>
                </div>
              </div>
            </div>

            {/* Cash in Hand + Round Underneath + Sick Indicator */}
            <div className="flex items-center gap-1.5 shrink-0">
              {activeIllness && (
                <button
                  type="button"
                  data-testid="topbar-sick-indicator"
                  onClick={() => {
                    setAtividadesCategory('bem_estar');
                    handleSelectTab('atividades');
                  }}
                  title={`Doente: ${activeIllness.name} — Clique para ir a Bem-estar`}
                  aria-label={`Doente: ${activeIllness.name}`}
                  className="btn-tactile inline-flex items-center justify-center w-8 h-8 rounded-xl border border-lime-500/50 bg-lime-950/45 hover:bg-lime-900/55 text-lime-400 cursor-pointer shrink-0"
                >
                  <Biohazard className="w-4 h-4 shrink-0" />
                </button>
              )}

              <div className="h-[36px] flex flex-col items-end justify-center gap-0.5 text-right" data-testid="topbar-cash-date">
                <div
                  key={cashPulse?.key ?? 'static'}
                  className={`font-mono-num text-[13px] font-bold whitespace-nowrap leading-none ${
                    cashPulse
                      ? `animate-cash-pop ${cashPulse.dir === 'up' ? 'text-emerald-300' : 'text-red-300'}`
                      : 'text-[#D4AF37]'
                  }`}
                >
                  {formatCurrency(finances.cash)}
                </div>
                <div className="font-mono-num text-[10px] text-[#9C978E] whitespace-nowrap leading-none">
                  Rodada {currentRound}
                </div>
              </div>
            </div>
          </div>
          <div className="pointer-events-none absolute bottom-0 inset-x-0 h-px noir-gold-hairline opacity-35" />
        </header>

        {/* Main Vertical Portrait Workspace */}
        <div className="flex-1 w-full flex flex-col">
          {/* Active Tab Viewport */}
          <main
            className={
              activeTab === 'territorios'
                ? 'flex-1 min-w-0 p-0 pb-16 flex flex-col overflow-hidden relative'
                : 'flex-1 min-w-0 p-3 pb-24'
            }
          >
            <div
              key={activeTab}
              className={
                activeTab === 'territorios'
                  ? 'animate-tab-enter flex-1 flex flex-col min-h-0'
                  : 'animate-tab-enter space-y-3.5'
              }
            >
            {activeTab === 'vida' && (
              <VidaTab
                state={gameState}
                recentAttrDeltas={recentAttrDeltas}
                onNavigateTab={handleSelectTab}
                onOpenWellness={() => {
                  setAtividadesCategory('bem_estar');
                  handleSelectTab('atividades');
                }}
              />
            )}

            {activeTab === 'atividades' && activitiesUnlocked && (
              <AtividadesTab
                state={gameState}
                initialCategory={atividadesCategory}
                onCategoryChange={setAtividadesCategory}
                onAction={async (act) => {
                  const prevState = gameState;
                  const res = await runServerCommand<ReturnType<typeof performActivity>>(
                    act.type === 'extortion_attempt'
                      ? {
                          type: 'extortion_attempt',
                          targetId: act.targetId,
                          amount: act.amount,
                          pressureLevels: act.pressureLevels,
                          gaveUp: act.gaveUp,
                        }
                      : { type: 'activity', action: act }
                  );
                  if (!res) return;
                  if (!res.success) {
                    playError();
                  } else if (!gameState.pendingEvent && res.nextState.pendingEvent) {
                    playEventPopup();
                  } else if (act.type === 'petty_crime' || act.type === 'extortion_attempt') {
                    if (!res.nextState.police.imprisoned) {
                      playCrimeAction();
                    }
                  }
                  const musicStyleLabel =
                    res.success && act.type === 'dev_music'
                      ? playActivitySound(act.type)
                      : undefined;
                  if (res.success && act.type !== 'petty_crime' && act.type !== 'dev_music' && !(!gameState.pendingEvent && res.nextState.pendingEvent)) {
                    playActivitySound(act.type);
                  }

                  // Skip clock transition for interactive mini-games, body & combat actions, failed actions, events, or death
                  const isBodyOrCombatAction =
                    act.type === 'train_vitality' ||
                    act.type === 'boxing_match' ||
                    act.type === 'play_chess' ||
                    act.type === 'youth_boxing' ||
                    act.type === 'manage_extortion' ||
                    act.type === 'school_pe_sports';
                  const hasPendingEvent = Boolean(res.nextState.pendingEvent);
                  const isDead = !res.nextState.character.alive;

                  const openedNewCase =
                    (act.type === 'petty_crime' || act.type === 'extortion_attempt') &&
                    !prevState.police.activeCase &&
                    Boolean(res.nextState.police.activeCase);

                  if (openedNewCase) {
                    setActiveTab('policia');
                    triggerDeltaEffects(prevState, res.nextState);
                    notifyForResult(res.nextState, res.message, res.success);
                  } else if (
                    act.type === 'manage_extortion' &&
                    act.operation === 'end' &&
                    res.success
                  ) {
                    // Comércio que não paga mais: só a notificação e de
                    // volta para a Vida, sem tela de resultado. Trocar de
                    // aba desmonta Atividades e fecha o modal de extorsão.
                    setActiveTab('vida');
                    triggerDeltaEffects(prevState, res.nextState);
                    notifyForResult(res.nextState, res.message, res.success);
                  } else if (res.success && !isBodyOrCombatAction && !hasPendingEvent && !isDead) {
                    if (activityClockTimerRef.current) {
                      window.clearTimeout(activityClockTimerRef.current);
                    }
                    setActivityClock({
                      active: true,
                      variant: act.type === 'dev_music' ? 'vinyl' : 'clock',
                      label:
                        act.type === 'dev_music'
                          ? `Ouvindo Música${musicStyleLabel ? ` · ${musicStyleLabel}` : ''}`
                          : undefined,
                    });
                    const savedNextState = res.nextState;
                    const savedMessage = res.message;
                    activityClockTimerRef.current = window.setTimeout(() => {
                      setActivityClock(null);
                      setActiveTab('vida');
                      triggerDeltaEffects(prevState, savedNextState);
                      notifyForResult(savedNextState, savedMessage, true);
                      activityClockTimerRef.current = null;
                    }, act.type === 'dev_music' ? LISTENING_MUSIC_DURATION_MS : 2000);
                  } else {
                    triggerDeltaEffects(prevState, res.nextState);
                    notifyForResult(res.nextState, res.message, res.success);
                  }
                }}
                onRelAction={async (act) => {
                  const res = await runServerCommand<ReturnType<typeof performRelationshipAction>>({
                    type: 'relationship',
                    action: act,
                  });
                  if (!res) return { success: false, message: 'Ação não concluída.' };
                  triggerDeltaEffects(gameState, res.nextState);
                  if (!res.success) {
                    playError();
                  } else if (
                    act.type === 'intimidate' ||
                    act.type === 'fight' ||
                    act.type === 'kill'
                  ) {
                    if (!res.nextState.police.imprisoned) {
                      playCrimeAction();
                    }
                  } else if (act.type === 'ask_money' && (res.feedback?.cashGain ?? 0) > 0) {
                    playCashGain();
                  } else if (act.type === 'give_money') {
                    playCashSpend();
                  } else {
                    playHeartChime();
                  }
                  let actor: NoticeActor | undefined;
                  if ('personId' in act && act.personId) {
                    const rel =
                      res.nextState.relationships.find((r) => r.id === act.personId) ||
                      gameState.relationships.find((r) => r.id === act.personId);
                    if (rel) {
                      actor = {
                        name: rel.name,
                        avatar: rel.avatar,
                        gender: rel.gender,
                        age: rel.age,
                        alive: rel.alive,
                      };
                    }
                  } else if (act.type === 'make_friend' || act.type === 'date_new') {
                    const prevIds = new Set(gameState.relationships.map((r) => r.id));
                    const added = res.nextState.relationships.find((r) => !prevIds.has(r.id));
                    if (added) {
                      actor = {
                        name: added.name,
                        avatar: added.avatar,
                        gender: added.gender,
                        age: added.age,
                        alive: added.alive,
                      };
                    }
                  }
                  const conversation =
                    'conversation' in act ? act.conversation : undefined;
                  if (conversation && res.success) {
                    // Fim de conversa de romance/amizade: sem a última frase
                    // na notificação, só resultado e relação/confiança.
                    const prefix =
                      act.type === 'date_new' && actor
                        ? `Você começou a namorar ${actor.name}.`
                        : act.type === 'make_friend' && actor
                          ? `Você fez amizade com ${actor.name}.`
                          : undefined;
                    notifyForResult(
                      res.nextState,
                      buildConversationNoticeText(
                        undefined,
                        res.feedback?.relationDelta ?? conversation.relationDelta,
                        res.feedback?.trustDelta ?? conversation.trustDelta,
                        prefix
                      ),
                      conversation.relationDelta + conversation.trustDelta >= 0,
                      actor,
                      true
                    );
                  } else {
                    notifyForResult(res.nextState, res.message, res.success, actor);
                  }
                  return {
                    success: res.success,
                    message: res.message,
                    feedback: res.feedback,
                  };
                }}
                onSelectPerson={(person) => {
                  playModalOpen();
                  const orgName = person.orgId
                    ? gameState.organizations.find((o) => o.id === person.orgId)?.name
                    : undefined;
                  setSelectedCharacter({ kind: 'npc', person, orgName });
                }}
                onSelectSpecialist={(target) => {
                  playModalOpen();
                  setSelectedCharacter(target);
                }}
                onOrgAction={async (act) => {
                  const res = await runServerCommand<ReturnType<typeof performOrgAction>>({
                    type: 'organization',
                    action: act,
                  });
                  if (!res) return;
                  triggerDeltaEffects(gameState, res.nextState);
                  if (!res.success) {
                    playError();
                  } else if (act.type === 'request_promotion' || act.type === 'join') {
                    playPromotionFanfare();
                  } else if (act.type === 'rename_org') {
                    playSuccess();
                  } else {
                    playCrimeAction();
                  }
                  notifyForResult(res.nextState, res.message, res.success);
                }}
                onPoliceAction={async (act) => {
                  const res = await runServerCommand<ReturnType<typeof performPoliceAction>>({
                    type: 'police',
                    action: act,
                  });
                  if (!res) return;
                  triggerDeltaEffects(gameState, res.nextState);
                  if (!res.success && !res.nextState.police.imprisoned) {
                    playError();
                  } else if (res.success) {
                    playSuccess();
                  }
                  notifyForResult(res.nextState, res.message, res.success);
                }}
                onPrisonExtraAction={async (act) => {
                  const res = await runServerCommand<ReturnType<typeof performPrisonExtraAction>>({
                    type: 'prison_extra',
                    action: act,
                  });
                  if (!res) return;
                  triggerDeltaEffects(gameState, res.nextState);
                  if (!res.success) playError();
                  else playSuccess();
                  notifyForResult(res.nextState, res.message, res.success);
                }}
              />
            )}

            {activeTab === 'organizacao' && isAdult && (
              <OrganizacaoTab
                state={gameState}
                onOrgAction={async (act) => {
                  const res = await runServerCommand<ReturnType<typeof performOrgAction>>({
                    type: 'organization',
                    action: act,
                  });
                  if (!res) return;
                  triggerDeltaEffects(gameState, res.nextState);
                  if (!res.success) {
                    playError();
                  } else if (act.type === 'request_promotion' || act.type === 'join') {
                    playPromotionFanfare();
                  } else if (act.type === 'rename_org') {
                    playSuccess();
                  } else {
                    playCrimeAction();
                  }
                  let actor: NoticeActor | undefined;
                  if (act.type === 'eliminate_member' && res.success) {
                    const rel = gameState.relationships.find(
                      (r) => r.id === act.relationshipId || r.name === act.memberName
                    );
                    const org = gameState.organizations.find(
                      (o) => o.id === gameState.membership?.orgId
                    );
                    const avatar = rel?.avatar || (act.isLeader ? org?.leaderAvatar : undefined);
                    if (avatar) {
                      actor = {
                        name: act.memberName,
                        avatar,
                        gender: rel?.gender ?? 'M',
                        age: rel?.age ?? 45,
                        alive: false,
                        killed: true,
                      };
                    }
                  }
                  notifyForResult(res.nextState, res.message, res.success, actor);
                }}
                onSelectLeader={(org, playerOrgRelation) => {
                  playModalOpen();
                  setSelectedCharacter({ kind: 'leader', org, playerOrgRelation });
                }}
                onSelectMember={(person, orgName) => {
                  playModalOpen();
                  setSelectedCharacter({ kind: 'npc', person, orgName });
                }}
                onOpenPlayerProfile={() => {
                  playModalOpen();
                  setShowProfileModal(true);
                }}
                onInteractMember={async (act) => {
                  const res = await runServerCommand<ReturnType<typeof performRelationshipAction>>({
                    type: 'relationship',
                    action: act,
                  });
                  if (!res) return { success: false, message: 'Ação não concluída.' };
                  triggerDeltaEffects(gameState, res.nextState);
                  if (!res.success) {
                    playError();
                  } else if (act.type === 'intimidate' || act.type === 'fight' || act.type === 'kill') {
                    if (!res.nextState.police.imprisoned) playCrimeAction();
                  } else if (act.type === 'ask_money' && (res.feedback?.cashGain ?? 0) > 0) {
                    playCashGain();
                  } else if (act.type === 'give_money') {
                    playCashSpend();
                  } else {
                    playHeartChime();
                  }
                  const rel =
                    res.nextState.relationships.find((relationship) => relationship.id === act.personId) ||
                    act.personSnapshot;
                  const actor = rel
                    ? { name: rel.name, avatar: rel.avatar, gender: rel.gender, age: rel.age, alive: rel.alive }
                    : undefined;
                  if (act.conversation && res.success) {
                    notifyForResult(
                      res.nextState,
                      buildConversationNoticeText(
                        act.conversation.closingLine,
                        res.feedback?.relationDelta ?? act.conversation.relationDelta,
                        res.feedback?.trustDelta ?? act.conversation.trustDelta
                      ),
                      act.conversation.relationDelta + act.conversation.trustDelta >= 0,
                      actor,
                      true
                    );
                  } else {
                    notifyForResult(res.nextState, res.message, res.success, actor);
                  }
                  return { success: res.success, message: res.message, feedback: res.feedback };
                }}
              />
            )}

            {activeTab === 'financas' && (
              <FinancasTab
                state={gameState}
                initialSubTab={financasSubTab}
                onSubTabChange={setFinancasSubTab}
                onGoToLoja={() => handleSelectTab('loja')}
                onFinanceAction={async (act) => {
                  const res = await runServerCommand<ReturnType<typeof performFinanceAction>>({
                    type: 'finance',
                    action: act,
                  });
                  if (!res) return;
                  triggerDeltaEffects(gameState, res.nextState);
                  if (!res.success) playError();
                  else if (res.nextState.finances.cash > gameState.finances.cash) playCashGain();
                  else playPurchaseChime();
                  notifyForResult(res.nextState, res.message, res.success);
                }}
                onBusinessAction={async (act) => {
                  const res = await runServerCommand<ReturnType<typeof performBusinessAction>>({
                    type: 'business',
                    action: act,
                  });
                  if (!res) return;
                  triggerDeltaEffects(gameState, res.nextState);
                  if (!res.success) playError();
                  else if (res.nextState.finances.cash > gameState.finances.cash) playCashGain();
                  else if (res.nextState.finances.cash < gameState.finances.cash) playPurchaseChime();
                  else playSuccess();
                  notifyForResult(res.nextState, res.message, res.success);
                }}
              />
            )}

            {activeTab === 'loja' && character.age >= 17 && !police.imprisoned && (
              <LojaTab
                state={gameState}
                onGoToPatrimonio={() => handleSelectTab('patrimonio')}
                onFinanceAction={async (act) => {
                  const res = await runServerCommand<ReturnType<typeof performFinanceAction>>({
                    type: 'finance',
                    action: act,
                  });
                  if (!res) return;
                  triggerDeltaEffects(gameState, res.nextState);
                  if (!res.success) {
                    playError();
                  } else {
                    playPurchaseChime();
                    if (act.type === 'buy_vehicle' || act.type === 'buy_property') {
                      handleSelectTab('patrimonio');
                    }
                  }
                  notifyForResult(res.nextState, res.message, res.success);
                }}
              />
            )}

            {activeTab === 'policia' && character.age >= 14 && (
              <PoliciaTab
                state={gameState}
                onSelectPoliticalContact={(contact) => {
                  playModalOpen();
                  setSelectedCharacter({ kind: 'political', contact });
                }}
                onPoliceAction={async (act) => {
                  const activeCase = gameState.police.activeCase;
                  const res = await runServerCommand<ReturnType<typeof performPoliceAction>>({
                    type: 'police',
                    action: act,
                  });
                  if (!res) return;
                  if (act.type === 'prison_parole') {
                    // Só abre a cena do juiz quando o pedido foi de fato
                    // julgado: concedido (saiu da prisão) ou negado pelo
                    // juiz. Pedido ainda indisponível ou em espera entre
                    // pedidos segue direto para a notificação com o motivo.
                    const paroleOutcome = (
                      res.nextState.police as {
                        paroleOutcome?: { granted: boolean } | null;
                      }
                    ).paroleOutcome;
                    const paroleGranted = Boolean(
                      paroleOutcome?.granted ??
                        (res.success && !res.nextState.police.imprisoned)
                    );
                    const paroleDenied = Boolean(
                      paroleOutcome
                        ? !paroleOutcome.granted
                        : !res.success &&
                            res.nextState.police.imprisoned &&
                            /negou a condicional/i.test(res.message)
                    );
                    if (paroleGranted || paroleDenied) {
                      const judgeContact = gameState.police.politicalContacts?.find(
                        (contact) => contact.id === 'juiz'
                      );
                      setFeedback(null);
                      setPendingTrial({
                        data: {
                          judgeName: judgeContact?.name || 'Arthur Nóbrega',
                          charge: activeCase?.charge || 'Liberdade condicional',
                          lawyerName:
                            LAWYER_OPTIONS[migrateLawyerTier(gameState.police.lawyerTier)]
                              .name,
                          acquitted: false,
                          sentencedLife: Boolean(gameState.police.isLifeSentence),
                          assetsConfiscated: false,
                          verdictMessage: res.message,
                          penaltyLabel: paroleGranted
                            ? 'Liberdade Condicional'
                            : 'Condicional Negada',
                          parole: { granted: paroleGranted },
                        },
                        nextState: res.nextState,
                        message: res.message,
                        success: res.success,
                      });
                      return;
                    }
                  }
                  if (act.type === 'face_trial' && activeCase) {
                    const acquitted = res.success;
                    const bailGranted = Boolean(!acquitted && res.nextState.police.activeCase?.bailGrantedByJudge);
                    const sentencedLife = Boolean(
                      bailGranted
                        ? res.nextState.police.activeCase?.sentencedLife
                        : res.nextState.police.isLifeSentence
                    );
                    const totalDays = bailGranted
                      ? res.nextState.police.activeCase?.sentencedDays || 0
                      : res.nextState.police.prisonDaysLeft || 0;
                    const judgeContact = gameState.police.politicalContacts?.find((p) => p.id === 'juiz');
                    setFeedback(null);
                    setPendingTrial({
                      data: {
                        judgeName: judgeContact?.name || 'Arthur Nóbrega',
                        charge: activeCase.charge,
                        charges:
                          activeCase.charges && activeCase.charges.length > 0
                            ? activeCase.charges.map((item) => item.charge)
                            : [activeCase.charge],
                        lawyerName: LAWYER_OPTIONS[migrateLawyerTier(gameState.police.lawyerTier)].name,
                        acquitted,
                        sentencedLife,
                        assetsConfiscated: Boolean(!acquitted && !bailGranted && activeCase.isOrganizedCrime),
                        verdictMessage: res.message,
                        plea: act.plea,
                        penaltyLabel: acquitted
                          ? 'Absolvido'
                          : sentencedLife
                          ? 'Prisão Perpétua'
                          : formatPrisonRemaining(totalDays, false),
                        bailGranted,
                        bailAmount: bailGranted ? res.nextState.police.activeCase?.bailAmount : undefined,
                        recidivistSameCrime: getRecidivismInfo(
                          gameState.police.criminalRecord,
                          activeCase.charges && activeCase.charges.length > 0
                            ? activeCase.charges.map((item) => item.charge)
                            : [activeCase.charge]
                        ).sameCrime,
                        organizedCrime: Boolean(activeCase.isOrganizedCrime),
                      },
                      nextState: res.nextState,
                      message: res.message,
                      success: res.success,
                    });
                    return;
                  }
                  triggerDeltaEffects(gameState, res.nextState);
                  if (!res.success && !res.nextState.police.imprisoned) {
                    playError();
                  } else if (res.success) {
                    playSuccess();
                  }
                  notifyForResult(res.nextState, res.message, res.success);
                }}
              />
            )}

            {activeTab === 'territorios' && (
              <TerritoriosTab
                state={gameState}
                onTravelDistrict={async (district) => {
                  const prevState = gameState;
                  const res = await runServerCommand<ReturnType<typeof travelToNewNortDistrict>>({
                    type: 'travel_district',
                    districtId: district.id,
                    districtName: district.name,
                  });
                  if (!res) return;
                  if (res.success) {
                    playSuccess();
                    if (activityClockTimerRef.current) {
                      window.clearTimeout(activityClockTimerRef.current);
                    }
                    setActivityClock({ active: true, label: `Viajando para ${district.name}` });
                    const savedNextState = res.nextState;
                    const savedMessage = res.message;
                    activityClockTimerRef.current = window.setTimeout(() => {
                      setActivityClock(null);
                      triggerDeltaEffects(prevState, savedNextState);
                      notifyForResult(savedNextState, savedMessage, true);
                      activityClockTimerRef.current = null;
                    }, 2000);
                  } else {
                    playError();
                    notifyForResult(res.nextState, res.message, false);
                  }
                }}
                onDistrictAction={async (action, district) => {
                  const normName = district.name.toLowerCase();
                  const matchedTerritory = gameState.territories.find(
                    (t) => t.id === district.id || t.name.toLowerCase() === normName
                  );
                  if (!matchedTerritory) {
                    playError();
                    showNotice('Distrito indisponível para esta operação.', false);
                    return;
                  }
                  const territoryAction = {
                    type: action === 'invest' ? 'expand' : 'fortify',
                    territoryId: matchedTerritory.id,
                  } as const;
                  const res = await runServerCommand<ReturnType<typeof performTerritoryAction>>({
                    type: 'territory',
                    action: territoryAction,
                  });
                  if (!res) return;
                  triggerDeltaEffects(gameState, res.nextState);
                  if (res.success) playSuccess();
                  else playError();
                  notifyForResult(res.nextState, res.message, res.success);
                }}
              />
            )}

            {activeTab === 'estatisticas' && (
              <EstatisticasTab
                state={gameState}
                onManualSave={() => {
                  void refreshSavedGames()
                    .then(() => {
                      playSuccess();
                      showNotice('Progresso sincronizado com o servidor.', true);
                    })
                    .catch((error: unknown) => {
                      showNotice(error instanceof Error ? error.message : 'Falha ao sincronizar com o servidor.', false);
                    });
                }}
                onExportJson={handleExportJson}
              />
            )}
            </div>
          </main>
        </div>

        {/* Top Notification Card directly BELOW character header bar */}
        {feedback &&
          !gameState?.pendingEvent &&
          !gameState?.pendingMafiaChoice &&
          !pendingEventKillChoice &&
          !pendingEventBoxingChoice &&
          Boolean(gameState?.character.alive) && (
          <div className={`pointer-events-none fixed top-[calc(env(safe-area-inset-top,0px)+72px)] left-1/2 -translate-x-1/2 w-full max-w-[520px] px-3 pt-1 flex justify-center ${feedback.aboveModal ? 'z-[120]' : 'z-[70]'}`}>
            <div
              key={feedback.id}
              role={feedback.ok ? 'status' : 'alert'}
              data-testid="centered-notification"
              data-swipe-dismiss="true"
              style={{ transform: `translateX(${noticeDragX}px)`, opacity: Math.max(0.25, 1 - Math.abs(noticeDragX) / 220), touchAction: 'pan-y' }}
              onPointerDown={(event) => {
                noticeDragRef.current = { pointerId: event.pointerId, startX: event.clientX };
                event.currentTarget.setPointerCapture?.(event.pointerId);
              }}
              onPointerMove={(event) => {
                const drag = noticeDragRef.current;
                if (!drag || drag.pointerId !== event.pointerId) return;
                setNoticeDragX(event.clientX - drag.startX);
              }}
              onPointerUp={(event) => {
                const drag = noticeDragRef.current;
                noticeDragRef.current = null;
                if (drag && Math.abs(event.clientX - drag.startX) >= 80) {
                  setFeedback(null);
                } else {
                  setNoticeDragX(0);
                }
              }}
              onPointerCancel={() => {
                noticeDragRef.current = null;
                setNoticeDragX(0);
              }}
              className={`pointer-events-auto animate-modal-pop w-full overflow-hidden rounded-2xl border shadow-[0_14px_40px_rgba(0,0,0,0.8)] ${
                feedback.ok
                  ? 'border-[#D4AF37]/60 bg-[#14120E]/98 text-[#F4F1EA]'
                  : 'border-[#B91C1C]/85 bg-[#211014]/98 text-[#F4F1EA]'
              }`}
            >
              <div className="h-px w-full noir-gold-hairline opacity-60" />
              <div className="flex items-start gap-3 p-3.5">
                {feedback.actor ? (
                  <div
                    className={`relative rounded-full p-[1.5px] shrink-0 ${
                      feedback.actor.killed
                        ? 'bg-gradient-to-b from-red-500 to-red-900 shadow-[0_0_20px_rgba(220,38,38,0.55)]'
                        : 'bg-gradient-to-b from-[#D4AF37] to-[#7A5E14]'
                    }`}
                  >
                    <AvatarPortrait
                      avatar={feedback.actor.avatar}
                      age={feedback.actor.age ?? 35}
                      gender={feedback.actor.gender ?? 'M'}
                      alive={feedback.actor.killed ? false : feedback.actor.alive ?? true}
                      size={feedback.actor.killed ? 58 : 46}
                      className={`rounded-full ${feedback.actor.killed ? 'grayscale brightness-75' : ''}`}
                    />
                    {feedback.actor.killed && (
                      <>
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 rounded-full border-2 border-red-500 animate-red-x-ring"
                        />
                        <svg
                          viewBox="0 0 64 64"
                          aria-label="Alvo eliminado"
                          data-testid="killed-red-x-animation"
                          className="pointer-events-none absolute inset-0 w-full h-full animate-red-x-wrap drop-shadow-[0_0_8px_rgba(239,68,68,0.95)]"
                        >
                          <line
                            x1="12"
                            y1="12"
                            x2="52"
                            y2="52"
                            stroke="#EF4444"
                            strokeWidth="7.5"
                            strokeLinecap="round"
                            className="animate-red-x-stroke-1"
                          />
                          <line
                            x1="52"
                            y1="12"
                            x2="12"
                            y2="52"
                            stroke="#EF4444"
                            strokeWidth="7.5"
                            strokeLinecap="round"
                            className="animate-red-x-stroke-2"
                          />
                        </svg>
                      </>
                    )}
                  </div>
                ) : feedback.ok ? (
                  <CheckCircle2 className="w-5 h-5 text-[#D4AF37] shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
                )}
                <div className="min-w-0 flex-1 space-y-0.5">
                  {feedback.actor && (
                    <div
                      data-testid="notice-actor-name"
                      className="font-display text-xs font-bold text-[#F4F1EA] leading-tight"
                    >
                      {feedback.actor.name}
                    </div>
                  )}
                  <p className="text-xs sm:text-[13px] leading-relaxed break-words">
                    {renderFeedbackText(feedback.text)}
                  </p>
                </div>
                <button
                  type="button"
                  data-testid="notice-close-btn"
                  onClick={() => setFeedback(null)}
                  aria-label="Fechar aviso"
                  className="p-1.5 -m-1 rounded-lg text-[#A6A199] hover:text-[#F4F1EA] hover:bg-white/10 cursor-pointer shrink-0 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="h-1 w-full bg-white/10 overflow-hidden">
                <div
                  className={`h-full w-full animate-toast-bar ${
                    feedback.ok ? 'bg-[#D4AF37]' : 'bg-red-400'
                  }`}
                />
              </div>
            </div>
          </div>
        )}

        {/* Vertical Portrait Bottom Bar (Always Visible) */}
        <nav
          aria-label="Barra principal"
          data-testid="bottom-nav-bar"
          className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[520px] z-30 noir-glass border-t border-white/10 px-2 h-16 flex items-center justify-around"
        >
          {/* Left flanking shortcuts */}
          <div className="flex items-center gap-1 flex-1 justify-around">
            {leftShortcuts.map((t) => {
              const isPrisonLocked = (police.imprisoned && PRISON_LOCKED_TABS.has(t.id)) || (Boolean(police.activeCase?.mandatoryTrial) && t.id !== 'policia');
              const Icon = isPrisonLocked ? Lock : t.icon;
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  data-testid={`nav-${t.id}`}
                  disabled={isPrisonLocked}
                  title={isPrisonLocked ? 'Indisponível enquanto cumpre pena' : undefined}
                  onClick={() => handleSelectTab(t.id)}
                  className={`btn-tactile relative flex flex-col items-center justify-center gap-0.5 px-2.5 py-1.5 rounded-xl text-[11px] font-medium whitespace-nowrap ${
                    isPrisonLocked
                      ? 'text-[#5C5852] opacity-40 cursor-not-allowed'
                      : active
                      ? 'text-[#D4AF37] bg-[#D4AF37]/10 cursor-pointer'
                      : 'text-[#A6A199] hover:text-[#F4F1EA] cursor-pointer'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          {/* Prominent Centered + Button with Strict Circular Halo & Effects (advances 1 month) */}
          <div className="shrink-0 flex items-center justify-center px-2 -mt-4">
            <div className="relative w-14 h-14 flex items-center justify-center">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -inset-1.5 rounded-full plus-ambient-halo"
              />
              {plusBurstKey > 0 && (
                <>
                  <span
                    key={`burst-a-${plusBurstKey}`}
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 rounded-full border-2 border-[#F5D77A] animate-plus-burst"
                  />
                  <span
                    key={`burst-b-${plusBurstKey}`}
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 rounded-full border border-[#DC2626] animate-plus-burst-delayed"
                  />
                </>
              )}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -inset-[2px] rounded-full plus-orbit-rim opacity-85"
              />
              <button
                type="button"
                data-testid="advance-month-btn"
                onClick={handleAdvanceTime}
                disabled={!character.alive || Boolean(gameState.pendingMafiaChoice) || Boolean(police.activeCase?.mandatoryTrial)}
                aria-label="Avançar 1 rodada"
                title="Avançar 1 rodada"
                className="btn-tactile group relative w-14 h-14 rounded-full overflow-hidden bg-gradient-to-b from-[#C42525] via-[#9E1A1A] to-[#6E1010] hover:from-[#D62B2B] hover:to-[#871414] disabled:opacity-50 border-2 border-[#E5C158] shadow-[0_0_24px_rgba(212,175,55,0.28),0_8px_22px_rgba(153,27,27,0.65)] flex items-center justify-center text-[#F4F1EA] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#D4AF37]"
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 plus-gloss-sweep"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-2 top-0.5 h-3.5 rounded-full bg-gradient-to-b from-white/25 to-transparent"
                />
                <svg
                  aria-hidden="true"
                  data-testid="advance-month-ocean-waves"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-7 w-full"
                  viewBox="0 0 112 28"
                  preserveAspectRatio="none"
                >
                  <g className="plus-ocean-wave plus-ocean-wave-back">
                    <path
                      d="M-56 12 Q-42 4 -28 12 T0 12 T28 12 T56 12 T84 12 T112 12 T140 12 T168 12 V28 H-56 Z"
                      fill="rgba(20,184,166,0.34)"
                    />
                  </g>
                  <g className="plus-ocean-wave plus-ocean-wave-front">
                    <path
                      d="M-56 18 Q-42 11 -28 18 T0 18 T28 18 T56 18 T84 18 T112 18 T140 18 T168 18 V28 H-56 Z"
                      fill="rgba(8,145,178,0.42)"
                    />
                    <path
                      d="M-56 18 Q-42 11 -28 18 T0 18 T28 18 T56 18 T84 18 T112 18 T140 18 T168 18"
                      fill="none"
                      stroke="rgba(245,215,122,0.75)"
                      strokeWidth="1.4"
                    />
                  </g>
                  <circle cx="20" cy="23" r="1.6" fill="rgba(255,248,230,0.55)" className="plus-ocean-bubble" />
                  <circle cx="38" cy="25" r="1.1" fill="rgba(255,248,230,0.45)" className="plus-ocean-bubble plus-ocean-bubble-late" />
                  <circle cx="86" cy="24" r="1.4" fill="rgba(255,248,230,0.5)" className="plus-ocean-bubble" />
                </svg>
                <Plus
                  key={`icon-${plusBurstKey}`}
                  className={`relative z-10 w-8 h-8 text-[#FFF8E6] stroke-[2.85] drop-shadow-[0_1px_3px_rgba(0,0,0,0.55)] transition-transform duration-200 group-hover:scale-110 group-hover:rotate-90 ${
                    plusBurstKey > 0 ? 'animate-plus-icon-pop' : ''
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Right flanking shortcuts */}
          <div className="flex items-center gap-1 flex-1 justify-around">
            {rightShortcuts.map((t) => {
              const isPrisonLocked = (police.imprisoned && PRISON_LOCKED_TABS.has(t.id)) || (Boolean(police.activeCase?.mandatoryTrial) && t.id !== 'policia');
              const isFinanceLocked = t.id === 'financas' && !isAdult;
              const isLocked = isPrisonLocked || isFinanceLocked;
              const Icon = isLocked ? Lock : t.icon;
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  data-testid={`nav-${t.id}`}
                  disabled={isLocked}
                  title={isPrisonLocked ? 'Indisponível enquanto cumpre pena' : undefined}
                  onClick={() => handleSelectTab(t.id)}
                  className={`btn-tactile relative flex flex-col items-center justify-center gap-0.5 px-2.5 py-1.5 rounded-xl text-[11px] font-medium whitespace-nowrap ${
                    isLocked
                      ? 'text-[#5C5852] opacity-40 cursor-not-allowed'
                      : active
                      ? 'text-[#D4AF37] bg-[#D4AF37]/10 cursor-pointer'
                      : 'text-[#A6A199] hover:text-[#F4F1EA] cursor-pointer'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{t.label}</span>
                </button>
              );
            })}

            <button
              type="button"
              data-testid="mobile-menus-btn"
              onClick={() => {
                const nextOpen = !mobileMenuOpen;
                playDrawerToggle(nextOpen);
                setMobileMenuOpen(nextOpen);
              }}
              className={`btn-tactile flex flex-col items-center justify-center gap-0.5 px-2.5 py-1.5 rounded-xl text-[11px] font-medium cursor-pointer whitespace-nowrap ${
                mobileMenuOpen ? 'text-[#D4AF37] bg-[#D4AF37]/10' : 'text-[#A6A199] hover:text-[#F4F1EA]'
              }`}
            >
              <Menu className="w-4 h-4 shrink-0" />
              <span>Menus</span>
            </button>
          </div>
        </nav>

        {/* Vertical Bottom Sheet Drawer (All Viewports) */}
        {mobileMenuOpen && (
          <div
            data-testid="mobile-bottom-sheet"
            data-blocking-overlay="true"
            onClick={(e) => e.stopPropagation()}
            onPointerDown={(e) => e.stopPropagation()}
            className="fixed inset-0 z-[80] flex flex-col justify-end items-center"
          >
            <button
              type="button"
              aria-label="Fechar menu de navegação"
              onClick={() => {
                playDrawerToggle(false);
                setMobileMenuOpen(false);
              }}
              className="animate-backdrop-in absolute inset-0 bg-black/65 backdrop-blur-xs cursor-default"
            />
            <div className="animate-sheet-up relative z-10 w-full max-w-[520px] rounded-t-2xl border-t border-[#D4AF37]/30 noir-surface px-4 pt-2.5 pb-6 shadow-2xl">
              <div className="w-10 h-1 rounded-full bg-white/20 mx-auto mb-3" />
              <div className="flex items-center justify-between gap-2 mb-3 px-0.5">
                <span className="font-display text-sm font-bold text-[#F4F1EA] tracking-wide">
                  Navegação
                </span>
                <button
                  type="button"
                  onClick={() => {
                    playDrawerToggle(false);
                    setMobileMenuOpen(false);
                  }}
                  aria-label="Fechar"
                  className="p-1.5 rounded-lg text-[#9C978E] hover:text-[#F4F1EA] hover:bg-white/5 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {visibleNavItems.map((item) => {
                  const isFinanceLocked = item.id === 'financas' && !isAdult;
                  const isPrisonLocked = (police.imprisoned && PRISON_LOCKED_TABS.has(item.id)) || (Boolean(police.activeCase?.mandatoryTrial) && item.id !== 'policia');
                  const Icon = isFinanceLocked || isPrisonLocked ? Lock : item.icon;
                  const active = activeTab === item.id;
                  const hasAlert =
                    item.id === 'policia' &&
                    (police.imprisoned || police.fugitive || Boolean(police.activeCase));

                  return (
                    <button
                      key={item.id}
                      type="button"
                      disabled={isPrisonLocked || isFinanceLocked}
                      title={
                        isPrisonLocked
                          ? 'Indisponível enquanto cumpre pena'
                          : isFinanceLocked
                          ? 'Disponível na maioridade'
                          : undefined
                      }
                      onClick={() => handleSelectTab(item.id)}
                      className={`btn-tactile flex items-center justify-between gap-2 px-3 py-3 rounded-xl border text-xs font-semibold ${
                        active
                          ? 'bg-gradient-to-r from-[#991B1B] to-[#7D1515] border-[#D4AF37]/50 text-[#F4F1EA] cursor-pointer'
                          : isPrisonLocked || isFinanceLocked
                          ? 'bg-[#121217] border-white/5 text-[#5E5A54] opacity-45 cursor-not-allowed'
                          : 'bg-[#181820] border-white/10 hover:border-[#D4AF37]/35 text-[#D8D3CA] cursor-pointer'
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <Icon
                          className={`w-4 h-4 shrink-0 ${
                            active
                              ? 'text-[#F3D878]'
                              : isFinanceLocked || isPrisonLocked
                              ? 'text-[#77736B]'
                              : 'text-[#D4AF37]'
                          }`}
                        />
                        <span className="leading-tight break-words">{item.label}</span>
                      </span>
                      {isFinanceLocked && !isPrisonLocked && (
                        <span className="text-[10px] font-mono-num text-[#8E8A82] shrink-0">Maioridade</span>
                      )}
                      {!isFinanceLocked && !isPrisonLocked && hasAlert && (
                        <span className="text-[10px] font-mono-num font-bold text-[#F3D878] shrink-0">!</span>
                      )}
                    </button>
                  );
                })}
                <button
                  type="button"
                  data-testid="open-settings-btn"
                  onClick={() => {
                    playModalOpen();
                    setMobileMenuOpen(false);
                    setShowSaveModal(true);
                  }}
                  aria-label="Abrir configurações do jogo"
                  className={`btn-tactile flex items-center gap-2 px-3 py-3 rounded-xl border border-white/10 bg-[#181820] hover:border-[#D4AF37]/35 text-xs font-semibold text-[#D8D3CA] cursor-pointer ${
                    visibleNavItems.length % 2 === 0 ? 'col-span-2 justify-center' : 'justify-between'
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <Settings className="w-4 h-4 shrink-0 text-[#D4AF37]" />
                    <span className="leading-tight break-words">Configurações</span>
                  </span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Expanded Character Profile Modal */}
        {showProfileModal && (
          <ProfileModal state={gameState} onClose={() => setShowProfileModal(false)} />
        )}

        {/* Modo Teste / Editor Completo (acessível pelo ícone nas Configurações) */}
        {/* Any Character Full Dossier Modal */}
        {selectedCharacter && (
          <CharacterSheetModal
            target={selectedCharacter}
            onClose={() => setSelectedCharacter(null)}
          />
        )}

        {/* Mandatory Mafia Choice Modal upon Turning 18 */}
        {gameState.pendingMafiaChoice && character.alive && (
          <MafiaChoiceModal
            organizations={gameState.organizations}
            orgReputations={gameState.orgReputations}
            fatherOrgId={gameState.relationships.find((r) => r.role === 'Pai')?.orgId}
            onChoose={handleChooseMafia}
          />
        )}

        {/* Narrative Event Decision Modal */}
        {gameState.pendingEvent &&
          !gameState.pendingMafiaChoice &&
          character.alive &&
          !pendingEventKillChoice &&
          !pendingEventBoxingChoice && (
          <EventModal
            event={gameState.pendingEvent}
            age={character.age}
            onChoose={handleResolveEvent}
          />
        )}

        {/* Kill Method Picker triggered upon accepting a Mafia Hit Order */}
        {pendingEventKillChoice && gameState.pendingEvent && character.alive && (
          <KillMethodModal
            targetName={pendingEventKillChoice.targetName}
            targetSubtitle={pendingEventKillChoice.subtitle}
            targetAvatar={pendingEventKillChoice.targetAvatar}
            targetGender={pendingEventKillChoice.targetGender}
            targetAge={pendingEventKillChoice.targetAge}
            isFamilyMember={false}
            availableFunds={finances.cash + finances.bankBalance}
            onClose={() => setPendingEventKillChoice(null)}
            onConfirm={(killMethod) => {
              const idx = pendingEventKillChoice.choiceIdx;
              setPendingEventKillChoice(null);
              finalizeEventChoice(idx, killMethod);
            }}
          />
        )}

        {/* Boxing Fighter Selection & Ring triggered upon accepting Desafio no Clube de Boxe */}
        {pendingEventBoxingChoice && gameState.pendingEvent && character.alive && (
          <BoxingMinigameModal
            playerName={`${character.firstName} ${character.lastName}`}
            playerAvatar={character.avatar}
            playerAge={character.age}
            playerStrengthLevel={getGymStrengthInfo(character.strengthScore || 0).level}
            playerStrengthScore={character.strengthScore || 0}
            isAdult={isAdult}
            onClose={() => setPendingEventBoxingChoice(null)}
            onComplete={async (outcome: BoxingMatchOutcome) => {
              const idx = pendingEventBoxingChoice.choiceIdx;
              setPendingEventBoxingChoice(null);
              const res = await runServerCommand<ReturnType<typeof resolveBoxingEventChallenge>>({
                type: 'boxing_event',
                choiceIndex: idx,
                opponentId: outcome.opponentId,
              });
              if (!res) return;
              triggerDeltaEffects(gameState, res.nextState);
              playActivitySound('boxing_match');
              if (res.outcomeText) {
                notifyForResult(res.nextState, res.outcomeText, true);
              }
            }}
          />
        )}

        {/* Courtroom Trial Cutscene Modal */}
        {pendingTrial && (
          <CourtroomCutsceneModal
            data={pendingTrial.data}
            onFinish={async () => {
              const finished = pendingTrial;
              setPendingTrial(null);
              const res = await runServerCommand<{
                nextState: GameState;
                success: boolean;
                message: string;
              }>({ type: 'acknowledge_trial' });
              if (!res) return;
              const nextState = res.nextState;
              triggerDeltaEffects(gameState, nextState);
              if (finished.success) {
                playSuccess();
              } else if (!nextState.police.imprisoned) {
                playError();
              }
              notifyForResult(nextState, finished.message, finished.success);
            }}
          />
        )}

        {/* End-of-Life Legacy Modal */}
        {!character.alive && (
          <GameOverModal
            state={gameState}
            onContinueHeir={async (chosenHeirId) => {
              const result = await runServerCommand<{
                nextState: GameState;
                success: boolean;
                message: string;
              }>({
                type: 'continue_heir',
                ...(chosenHeirId ? { chosenHeirId } : {}),
              });
              const heir = result?.success ? result.nextState : null;
              if (heir) {
                playSuccess();
                setActiveTab('vida');
                showNotice(`Você assumiu o legado como ${heir.character.firstName} ${heir.character.lastName}!`, true);
              }
            }}
            onNewLife={() => {
              playUiClick();
              setScreenPhase('create');
            }}
          />
        )}

        {/* Configurações Modal */}
        {showSaveModal && (
          <SaveModal
            onClose={() => setShowSaveModal(false)}
            muted={muted}
            onToggleMute={handleToggleMute}
            onOpenTutorial={() => {
              playUiClick();
              setShowTutorial(true);
            }}
            onManualSave={() => {
              void refreshSavedGames()
                .then(() => {
                  playSuccess();
                })
                .catch((error: unknown) => {
                  showNotice(error instanceof Error ? error.message : 'Falha ao sincronizar com o servidor.', false);
                });
            }}
            onExportJson={handleExportJson}
            accountEmail={authUser?.email ?? ''}
            onLogout={() => {
              void handleLogout();
              setShowSaveModal(false);
            }}
            onNewGame={() => {
              playUiClick();
              setShowSaveModal(false);
              setScreenPhase('create');
            }}
            onReturnTitle={() => {
              playUiClick();
              setShowSaveModal(false);
              setScreenPhase('title');
            }}
          />
        )}

        {/* Complete Interactive Spotlight Tutorial */}
        {showTutorial && character.alive && (
          <TutorialOverlay
            key={tutorialRunId}
            onAdvanceRound={handleAdvanceTime}
            onClose={() => {
              setShowTutorial(false);
              try {
                localStorage.setItem(TUTORIAL_DONE_KEY, '1');
              } catch {
                console.error('Não foi possível salvar o estado local do tutorial.');
              }
            }}
          />
        )}
        </div>
      </div>
    );
  };

  if (authLoading) {
    return (
      <main className="min-h-dvh bg-[#050507] text-[#D4AF37] flex items-center justify-center">
        <p role="status">Conectando à conta...</p>
      </main>
    );
  }
  if (!authUser) {
    return <AccountGate onLogin={handleLogin} onRegister={handleRegister} />;
  }

  return (
    <VirtualKeyboardProvider>
      <div data-app-shell="true">{renderScreen()}</div>
      <CalendarAdvanceOverlay
        transition={calendarTransition}
        onComplete={() => setCalendarTransition(null)}
      />
      {activityClock?.active && (
        <div
          data-testid="activity-clock-overlay"
          data-blocking-overlay="true"
          className="animate-backdrop-in fixed inset-0 z-[98] bg-black/35 backdrop-blur-md flex flex-col items-center justify-center gap-3 p-4"
        >
          {activityClock.variant === 'vinyl' ? (
            <div
              data-testid="music-vinyl-turntable"
              className="animate-modal-pop relative w-52 max-w-[78vw] aspect-[4/3] flex items-center justify-center"
              role="img"
              aria-label="Disco de vinil girando na vitrola"
            >
              <svg viewBox="0 0 220 165" className="w-full h-full drop-shadow-[0_18px_28px_rgba(0,0,0,0.72)]">
                <defs>
                  <linearGradient id="vinyl-wood" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#5A3420" />
                    <stop offset="48%" stopColor="#38200F" />
                    <stop offset="100%" stopColor="#211207" />
                  </linearGradient>
                  <radialGradient id="vinyl-disc" cx="38%" cy="32%" r="72%">
                    <stop offset="0%" stopColor="#3A3A40" />
                    <stop offset="42%" stopColor="#111114" />
                    <stop offset="78%" stopColor="#050506" />
                    <stop offset="100%" stopColor="#1B1B20" />
                  </radialGradient>
                  <radialGradient id="vinyl-label" cx="38%" cy="30%" r="75%">
                    <stop offset="0%" stopColor="#F3D878" />
                    <stop offset="58%" stopColor="#C49A2C" />
                    <stop offset="100%" stopColor="#7A5510" />
                  </radialGradient>
                </defs>
                <rect x="8" y="18" width="204" height="132" rx="14" fill="url(#vinyl-wood)" stroke="#D4AF37" strokeOpacity="0.45" strokeWidth="2" />
                <rect x="17" y="27" width="186" height="114" rx="10" fill="none" stroke="#000000" strokeOpacity="0.38" />
                <path d="M18 48 C62 40, 118 54, 202 43" fill="none" stroke="#8A5A33" strokeOpacity="0.28" strokeWidth="3" />
                <path d="M18 126 C70 118, 132 132, 202 121" fill="none" stroke="#8A5A33" strokeOpacity="0.22" strokeWidth="3" />
                <g className="animate-vinyl-spin">
                  <circle cx="92" cy="84" r="57" fill="url(#vinyl-disc)" stroke="#000000" strokeWidth="2" />
                  {[51, 45, 39, 33].map((radius) => (
                    <circle
                      key={radius}
                      cx="92"
                      cy="84"
                      r={radius}
                      fill="none"
                      stroke="#FFFFFF"
                      strokeOpacity={radius === 45 ? 0.16 : 0.09}
                      strokeWidth="1.2"
                    />
                  ))}
                  <path d="M52 55 A49 49 0 0 1 96 35" fill="none" stroke="#FFFFFF" strokeOpacity="0.34" strokeWidth="4" strokeLinecap="round" />
                  <path d="M132 113 A49 49 0 0 1 90 133" fill="none" stroke="#D4AF37" strokeOpacity="0.2" strokeWidth="3" strokeLinecap="round" />
                  <circle cx="92" cy="84" r="20" fill="url(#vinyl-label)" stroke="#5C3D08" strokeWidth="1.5" />
                  <circle cx="92" cy="84" r="14.5" fill="none" stroke="#5C3D08" strokeOpacity="0.45" />
                  <circle cx="104" cy="74" r="2.4" fill="#3A2115" opacity="0.72" />
                </g>
                <circle cx="92" cy="84" r="3.2" fill="#F4F1EA" stroke="#7A5510" strokeWidth="1" />
                <circle cx="184" cy="43" r="13" fill="#17171E" stroke="#D4AF37" strokeOpacity="0.65" strokeWidth="2" />
                <circle cx="184" cy="43" r="5" fill="#D4AF37" />
                <path d="M184 43 L139 94" stroke="#E7D8A8" strokeWidth="5" strokeLinecap="round" />
                <path d="M184 43 L139 94" stroke="#6B5320" strokeWidth="1.6" strokeLinecap="round" />
                <path d="M139 94 L128 104" stroke="#F4F1EA" strokeWidth="6" strokeLinecap="round" />
                <circle cx="34" cy="136" r="4" fill="#D4AF37" opacity="0.85" />
                <rect x="168" y="126" width="28" height="8" rx="4" fill="#17171E" stroke="#D4AF37" strokeOpacity="0.45" />
              </svg>
            </div>
          ) : (
          <div className="animate-modal-pop relative w-28 h-28 flex items-center justify-center">
            <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-[0_0_24px_rgba(0,0,0,0.65)]">
              <circle
                cx="50"
                cy="50"
                r="44"
                fill="none"
                stroke="#D4AF37"
                strokeOpacity="0.3"
                strokeWidth="3"
              />
              <circle
                cx="50"
                cy="50"
                r="44"
                fill="none"
                stroke="#D4AF37"
                strokeWidth="3.5"
                strokeDasharray="68 210"
                strokeLinecap="round"
                className="animate-clock-ring"
              />
              {/* Hour ticks */}
              {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
                <line
                  key={deg}
                  x1="50"
                  y1="11"
                  x2="50"
                  y2={deg % 90 === 0 ? '18' : '14.5'}
                  stroke="#D4AF37"
                  strokeOpacity={deg % 90 === 0 ? 0.95 : 0.55}
                  strokeWidth={deg % 90 === 0 ? 2.6 : 1.6}
                  strokeLinecap="round"
                  transform={`rotate(${deg} 50 50)`}
                />
              ))}
              {/* Hour hand */}
              <line
                x1="50"
                y1="50"
                x2="50"
                y2="29"
                stroke="#F4F1EA"
                strokeWidth="3.6"
                strokeLinecap="round"
                className="animate-clock-hour"
              />
              {/* Minute hand */}
              <line
                x1="50"
                y1="50"
                x2="50"
                y2="19"
                stroke="#D4AF37"
                strokeWidth="2.5"
                strokeLinecap="round"
                className="animate-clock-minute"
              />
              <circle cx="50" cy="50" r="4" fill="#D4AF37" />
            </svg>
          </div>
          )}
          {activityClock.label && (
            <p
              data-testid="activity-clock-label"
              className="text-xs sm:text-sm font-display font-semibold text-[#F4F1EA] tracking-wide drop-shadow-[0_2px_8px_rgba(0,0,0,0.85)] text-center"
            >
              {activityClock.label}
            </p>
          )}
        </div>
      )}
      <OfflineIndicator />
      <FullscreenButton />
    </VirtualKeyboardProvider>
  );
}
