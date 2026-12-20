import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Activity,
  AlertCircle,
  BarChart3,
  Biohazard,
  Briefcase,
  CheckCircle2,
  Crown,
  Lock,
  Menu,
  Plus,
  Settings,
  ShieldAlert,
  Store,
  User,
  Wallet,
  X,
} from 'lucide-react';
import { DEFAULT_AVATAR, MONTH_NAMES_FULL } from './game/constants';
import { getRandomGameMap } from './game/mapShapes';
import {
  advanceOneMonth,
  chooseStartingMafia,
  continueAsHeir,
  createNewLife,
  createTestLife,
  CreateCharacterInput,
  deleteSavedGame,
  ensureHealthState,
  exportGameJson,
  formatCurrency,
  formatGameDate,
  getCharacterCargoLabel,
  importGameJson,
  loadAllSavedGames,
  loadGame,
  loadTestGame,
  performActivity,
  performBusinessAction,
  performFinanceAction,
  performOrgAction,
  performPoliceAction,
  performRelationshipAction,
  resolveEventChoice,
  saveGame,
  selectSavedGame,
} from './game/engine';
import { isNavTabVisibleForAge } from './game/minigames';
import {
  performDiplomacyAction,
  performHabitAction,
  performMoleAction,
  performPrisonExtraAction,
  performSecurityAction,
  performStreetGangAction,
  performStreetLoanAction,
} from './game/sandbox';
import {
  isSoundMuted,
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
  playPromotionFanfare,
  playPurchaseChime,
  playSuccess,
  playTabSwitch,
  playUiClick,
  toggleSoundMuted,
} from './game/sound';
import { AttributeDeltaMap, computeStateDeltas, FloatingDelta } from './game/uiDeltas';
import { GameState, KillMethodId, NavTab, ScreenPhase } from './game/types';
import { AvatarPortrait } from './components/AvatarPortrait';
import { CalendarAdvanceOverlay, CalendarTransitionState } from './components/CalendarAdvanceOverlay';
import { CharacterCreator } from './components/CharacterCreator';
import { CharacterSheetModal, SelectedCharacterTarget } from './components/CharacterSheetModal';
import { EventModal } from './components/EventModal';
import { FloatingDeltas } from './components/FloatingDeltas';
import { GameOverModal } from './components/GameOverModal';
import { KillMethodModal } from './components/KillMethodModal';
import { MafiaChoiceModal } from './components/MafiaChoiceModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { ProfileModal } from './components/ProfileModal';
import { SaveModal } from './components/SaveModal';
import { TestModeModal } from './components/TestModeModal';
import { TitleScreen } from './components/TitleScreen';
import { VirtualKeyboardProvider } from './components/VirtualKeyboard';
import { ActivityCategoryId, AtividadesTab } from './components/tabs/AtividadesTab';
import { EstatisticasTab } from './components/tabs/EstatisticasTab';
import { FinancasSubTab, FinancasTab } from './components/tabs/FinancasTab';
import { LojaTab } from './components/tabs/LojaTab';
import { OrganizacaoTab } from './components/tabs/OrganizacaoTab';
import { PoliciaTab } from './components/tabs/PoliciaTab';
import { VidaTab } from './components/tabs/VidaTab';

const NAV_ITEMS: Array<{ id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'vida', label: 'Vida', icon: User },
  { id: 'atividades', label: 'Atividades', icon: Activity },
  { id: 'organizacao', label: 'Família', icon: Crown },
  { id: 'financas', label: 'Finanças', icon: Wallet },
  { id: 'loja', label: 'Loja', icon: Store },
  { id: 'policia', label: 'Jurídico', icon: ShieldAlert },
  { id: 'estatisticas', label: 'Estatísticas', icon: BarChart3 },
];

const PRISON_LOCKED_TABS: ReadonlySet<NavTab> = new Set([
  'financas',
  'loja',
  'patrimonio',
  'negocios',
]);

export default function App() {
  const [savedGames, setSavedGames] = useState<GameState[]>(() => loadAllSavedGames());
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [screenPhase, setScreenPhase] = useState<ScreenPhase>('title');
  const [activeTab, setActiveTab] = useState<NavTab>('vida');
  const [atividadesCategory, setAtividadesCategory] = useState<ActivityCategoryId>('desenvolvimento');
  const [financasSubTab, setFinancasSubTab] = useState<FinancasSubTab>('resumo');
  const [pendingEventKillChoice, setPendingEventKillChoice] = useState<{
    choiceIdx: number;
    targetName: string;
    subtitle: string;
  } | null>(null);
  const [feedback, setFeedback] = useState<{ id: number; text: string; ok: boolean } | null>(null);
  const [toastOffsetX, setToastOffsetX] = useState(0);
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showTestEditor, setShowTestEditor] = useState(false);
  const [selectedCharacter, setSelectedCharacter] = useState<SelectedCharacterTarget | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [muted, setMuted] = useState<boolean>(() => isSoundMuted());
  const [floatingDeltas, setFloatingDeltas] = useState<FloatingDelta[]>([]);
  const [recentAttrDeltas, setRecentAttrDeltas] = useState<AttributeDeltaMap>({});
  const [cashPulse, setCashPulse] = useState<{ key: number; dir: 'up' | 'down' } | null>(null);
  const [plusBurstKey, setPlusBurstKey] = useState<number>(0);
  const [calendarTransition, setCalendarTransition] = useState<CalendarTransitionState | null>(null);

  const swipeStartXRef = useRef<number | null>(null);
  const prevAliveStateRef = useRef<{ id: string; alive: boolean } | null>(null);
  const attrDeltaTimerRef = useRef<number | null>(null);
  const cashPulseTimerRef = useRef<number | null>(null);
  const deltaCounterRef = useRef<number>(0);

  // Trigger death sound immediately when the active character transitions from alive -> dead
  useEffect(() => {
    if (!gameState) {
      prevAliveStateRef.current = null;
      return;
    }
    const charKey = `${gameState.character.firstName}:${gameState.character.lastName}:${gameState.careerStats.generation}`;
    const prev = prevAliveStateRef.current;
    if (prev && prev.id === charKey && prev.alive && !gameState.character.alive) {
      playDeathSound();
    }
    prevAliveStateRef.current = { id: charKey, alive: gameState.character.alive };
  }, [gameState]);

  // Support ?autostart=1 for immediate play entry
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      const existing = loadGame();
      if (existing && existing.character.alive) {
        setGameState(existing);
      } else {
        const fresh = createNewLife({
          firstName: 'Lorenzo',
          lastName: 'Bellini',
          birthCity: getRandomGameMap().cityName,
          country: 'República de Valdoria',
          avatar: DEFAULT_AVATAR,
          startingOrigin: 'civil',
          startingAge: 24,
        });
        setGameState(fresh);
        saveGame(fresh);
        setSavedGames(loadAllSavedGames());
      }
      setScreenPhase('playing');
    }
  }, []);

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

  // Auto-save on every game state change (test mode writes to its own isolated slot)
  useEffect(() => {
    if (gameState) {
      saveGame(gameState);
      if (!gameState.isTestMode) {
        setSavedGames(loadAllSavedGames());
      }
    }
  }, [gameState]);

  // Redirect away from hidden/removed/minor-locked/prison-locked tabs
  useEffect(() => {
    if (!gameState) return;
    if (
      activeTab === 'territorios' ||
      !isNavTabVisibleForAge(activeTab, gameState.character.age) ||
      (gameState.character.age < 18 &&
        (activeTab === 'financas' || activeTab === 'patrimonio' || activeTab === 'negocios'))
    ) {
      setActiveTab('vida');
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

  // Auto-dismiss bottom-right feedback toast after 3 seconds
  useEffect(() => {
    if (!feedback) return;
    setToastOffsetX(0);
    const timer = window.setTimeout(() => {
      setFeedback(null);
      setToastOffsetX(0);
    }, 3000);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  const showNotice = useCallback((text: string, ok = true) => {
    setToastOffsetX(0);
    setFeedback({ id: Date.now(), text, ok });
  }, []);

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
      if (tab === 'territorios') return;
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

  const handleStartNewLife = useCallback((input: CreateCharacterInput) => {
    playSuccess();
    const fresh = createNewLife(input);
    setGameState(fresh);
    setActiveTab('vida');
    setScreenPhase('playing');
    setShowTestEditor(false);
    setFeedback(null);
  }, []);

  const handleContinueLife = useCallback((lifeId: string) => {
    const loaded = selectSavedGame(lifeId) || loadGame();
    if (loaded) {
      playUiClick();
      setGameState(loaded);
      setActiveTab('vida');
      setScreenPhase('playing');
      setShowTestEditor(false);
      setFeedback(null);
    }
  }, []);

  const handleDeleteLife = useCallback((lifeId: string) => {
    playUiClick();
    const remaining = deleteSavedGame(lifeId);
    setSavedGames(remaining);
  }, []);

  const handleStartTestMode = useCallback(() => {
    playSuccess();
    const existingTest = loadTestGame();
    const testState = existingTest && existingTest.character.alive ? existingTest : createTestLife();
    setGameState(testState);
    setActiveTab('vida');
    setScreenPhase('playing');
    setShowTestEditor(false);
    setFeedback(null);
    showNotice('Modo RPG TESTE ativo! Abra Configurações no topo para acessar o Editor RPG TESTE.', true);
  }, [showNotice]);

  const handleImportJson = useCallback((rawText: string): boolean => {
    const parsed = importGameJson(rawText);
    if (!parsed) {
      playError();
      setImportError('Arquivo JSON inválido ou incompatível com Mafia Life.');
      return false;
    }
    playSuccess();
    setImportError(null);
    setGameState(parsed);
    saveGame(parsed);
    if (!parsed.isTestMode) {
      setSavedGames(loadAllSavedGames());
    }
    setActiveTab('vida');
    setScreenPhase('playing');
    setShowSaveModal(false);
    return true;
  }, []);

  const handleExportJson = useCallback(() => {
    if (!gameState) return;
    playUiClick();
    const json = exportGameJson(gameState);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mafia-life-${gameState.character.firstName.toLowerCase()}-${gameState.character.age}anos.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [gameState]);

  const handleAdvanceTime = useCallback(() => {
    if (
      !gameState ||
      gameState.pendingEvent ||
      gameState.pendingMafiaChoice ||
      !gameState.character.alive
    ) {
      return;
    }
    setPlusBurstKey((k) => k + 1);
    const prevImprisoned = gameState.police.imprisoned;
    const prevFugitive = gameState.police.fugitive;
    const fromMonthLabel =
      MONTH_NAMES_FULL[Math.max(0, Math.min(11, (gameState.character.currentMonth || 1) - 1))];
    const { nextState } = advanceOneMonth(gameState);
    const toMonthLabel =
      MONTH_NAMES_FULL[Math.max(0, Math.min(11, (nextState.character.currentMonth || 1) - 1))];
    setCalendarTransition({
      key: Date.now(),
      fromMonthLabel,
      toMonthLabel,
    });
    playCalendarFlip();
    setGameState(nextState);
    setActiveTab('vida');
    setMobileMenuOpen(false);
    const diff = triggerDeltaEffects(gameState, nextState);

    if (nextState.pendingMafiaChoice || nextState.pendingEvent) {
      playEventPopup();
    } else if ((!prevImprisoned && nextState.police.imprisoned) || (!prevFugitive && nextState.police.fugitive)) {
      playPoliceSiren();
    } else if (diff.agedUp) {
      playBirthdayFanfare();
    } else {
      playAdvanceMonth();
    }
  }, [gameState, triggerDeltaEffects]);

  const handleChooseMafia = useCallback(
    (orgId: string) => {
      if (!gameState) return;
      const res = chooseStartingMafia(gameState, orgId);
      setGameState(res.nextState);
      triggerDeltaEffects(gameState, res.nextState);
      if (res.success) playPromotionFanfare();
      else playError();
      showNotice(res.message, res.success);
    },
    [gameState, showNotice, triggerDeltaEffects]
  );

  const finalizeEventChoice = useCallback(
    (choiceIdx: number, killMethod?: KillMethodId) => {
      if (!gameState) return;
      const wasBirthday17 = gameState.pendingEvent?.id === 'aniversario_17_loja_roupas';
      const prevCash = gameState.finances.cash;
      const prevImprisoned = gameState.police.imprisoned;
      const { nextState, outcomeText } = resolveEventChoice(gameState, choiceIdx, Math.random, killMethod);
      setGameState(nextState);
      triggerDeltaEffects(gameState, nextState);

      if (wasBirthday17) {
        setActiveTab('loja');
      }

      if (!prevImprisoned && nextState.police.imprisoned) {
        playPoliceSiren();
      } else if (killMethod) {
        playCrimeAction();
      } else if (nextState.finances.cash > prevCash) {
        playCashGain();
      } else {
        playUiClick();
      }

      if (outcomeText) {
        showNotice(outcomeText, true);
      }
    },
    [gameState, showNotice, triggerDeltaEffects]
  );

  const handleResolveEvent = useCallback(
    (choiceIdx: number) => {
      if (!gameState) return;
      const ev = gameState.pendingEvent;
      const chosen = ev?.choices[choiceIdx];
      if (chosen?.requiresKillMethod) {
        playModalOpen();
        setPendingEventKillChoice({
          choiceIdx,
          targetName: chosen.killTargetName || 'o alvo da ordem',
          subtitle: ev?.title || 'Ordem Direta de Execução',
        });
        return;
      }
      finalizeEventChoice(choiceIdx);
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
          onStartTestMode={handleStartTestMode}
          onImportJson={handleImportJson}
          importError={importError}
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
    const formattedDate = formatGameDate(character);
    const visibleNavItems = NAV_ITEMS.filter((item) => isNavTabVisibleForAge(item.id, character.age));

    const activitiesUnlocked = isNavTabVisibleForAge('atividades', character.age);

    // Symmetric bottom shortcuts flanking the center "+" button (mobile-first)
    const leftShortcuts: Array<{ id: NavTab; label: string; icon: React.ComponentType<{ className?: string }>; mobile: boolean }> = isAdult
      ? [
          { id: 'vida', label: 'Vida', icon: User, mobile: true },
          { id: 'atividades', label: 'Atividades', icon: Briefcase, mobile: true },
          { id: 'loja', label: 'Loja', icon: Store, mobile: false },
        ]
      : [
          { id: 'vida', label: 'Vida', icon: User, mobile: true },
          { id: 'atividades', label: 'Atividades', icon: Briefcase, mobile: true },
        ];

    const rightShortcuts: Array<{ id: NavTab; label: string; icon: React.ComponentType<{ className?: string }>; mobile: boolean; locked?: boolean }> = isAdult
      ? [
          { id: 'organizacao', label: 'Família', icon: Crown, mobile: true },
          { id: 'financas', label: 'Finanças', icon: Wallet, mobile: false },
          { id: 'policia', label: 'Jurídico', icon: ShieldAlert, mobile: false },
        ]
      : [
          { id: 'financas', label: 'Finanças', icon: Lock, mobile: true, locked: true },
        ];

    return (
      <div className="min-h-screen bg-[#09090B] text-[#F4F1EA] flex flex-col">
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

        {/* Top Character Status Header (Mobile-First Glassmorphic Compact) */}
        <header className="landscape-compact-header sticky top-0 z-30 noir-glass border-b border-white/10 px-2.5 sm:px-5 py-1.5 sm:py-2">
          <div className="max-w-[1440px] mx-auto flex items-center justify-between gap-2 sm:gap-4">
            {/* Clickable Portrait + Name, Cargo, Age */}
            <button
              type="button"
              onClick={() => {
                playModalOpen();
                setShowProfileModal(true);
              }}
              aria-label="Expandir perfil completo do personagem"
              title="Clique para expandir o perfil completo"
              className="btn-tactile flex items-center gap-2 sm:gap-3 min-w-0 text-left rounded-xl p-1 -m-1 hover:bg-white/5 cursor-pointer group"
            >
              <AvatarPortrait
                avatar={character.avatar}
                age={character.age}
                imprisoned={police.imprisoned}
                alive={character.alive}
                happiness={character.attributes.felicidade}
                health={character.attributes.saude}
                isSick={Boolean(activeIllness)}
                size={38}
                className="shrink-0 ring-1 ring-[#D4AF37]/45 group-hover:ring-[#D4AF37] transition-all"
              />
              <div className="min-w-0 space-y-0.5">
                <div className="font-display font-bold text-xs sm:text-base text-[#F4F1EA] leading-tight break-words">
                  {character.firstName} {character.lastName}
                </div>
                <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[10px] sm:text-xs leading-tight min-w-0">
                  <span
                    data-testid="topbar-cargo-label"
                    className="text-[#D4AF37] font-medium break-words"
                  >
                    {cargoLabel}
                  </span>
                  <span className="text-white/25">·</span>
                  <span
                    data-testid="topbar-age-label"
                    className="font-mono-num text-[#A6A199] font-semibold shrink-0"
                  >
                    {character.age} {character.age === 1 ? 'ano' : 'anos'}
                  </span>
                </div>
              </div>
            </button>

            {/* Cash in Hand + Date Underneath + Sick Indicator + Configurações */}
            <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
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
                  className="btn-tactile inline-flex items-center justify-center p-2 rounded-xl border border-lime-500/50 bg-lime-950/45 hover:bg-lime-900/55 text-lime-400 cursor-pointer shrink-0"
                >
                  <Biohazard className="w-4 h-4 shrink-0" />
                </button>
              )}

              <div className="text-right" data-testid="topbar-cash-date">
                <div
                  key={cashPulse?.key ?? 'static'}
                  className={`font-mono-num text-xs sm:text-sm font-bold whitespace-nowrap leading-tight ${
                    cashPulse
                      ? `animate-cash-pop ${cashPulse.dir === 'up' ? 'text-emerald-300' : 'text-red-300'}`
                      : 'text-[#D4AF37]'
                  }`}
                >
                  {formatCurrency(finances.cash)}
                </div>
                <div className="font-mono-num text-[10px] sm:text-[11px] text-[#9C978E] mt-0.5 whitespace-nowrap leading-tight">
                  R{gameState.roundNumber ?? Math.max(1, (gameState.fortnightsElapsed || 0) + 1)} · {formattedDate}
                </div>
              </div>

              <button
                type="button"
                data-testid="open-settings-btn"
                onClick={() => {
                  playModalOpen();
                  setShowSaveModal(true);
                }}
                aria-label="Abrir configurações do jogo"
                title="Configurações"
                className="btn-tactile inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl border border-white/12 bg-[#15151C]/90 hover:bg-[#1F1F28] hover:border-[#D4AF37]/40 text-xs font-medium text-[#E4E0D8] cursor-pointer whitespace-nowrap shrink-0"
              >
                <Settings className="w-4 h-4 text-[#D4AF37] shrink-0" />
                <span className="hidden sm:inline">Configurações</span>
              </button>
            </div>
          </div>
          <div className="pointer-events-none absolute bottom-0 inset-x-0 h-px noir-gold-hairline opacity-35" />
        </header>

        {/* Main Workspace (Landscape-first left rail from 640px+) */}
        <div className="flex-1 max-w-[1440px] w-full mx-auto flex">
          {/* Landscape Sidebar Rail Navigation */}
          <aside className="landscape-compact-sidebar hidden sm:flex flex-col w-44 md:w-52 lg:w-60 shrink-0 border-r border-white/8 bg-[#0B0B0F]/95 p-3 lg:p-4 sticky top-[52px] h-[calc(100dvh-52px)]">
            <div className="landscape-hide-short px-2.5 pb-2.5 mb-1 border-b border-white/8 flex items-center justify-between gap-2 shrink-0">
              <span className="text-[11px] lg:text-xs font-display font-bold text-[#D4AF37] tracking-wider uppercase">
                Mafia Life
              </span>
              {gameState.isTestMode && (
                <span className="text-[10px] font-bold uppercase text-[#D4AF37]">
                  Teste
                </span>
              )}
            </div>
            <nav aria-label="Menu principal" data-testid="desktop-sidebar-nav" className="landscape-compact-nav flex-1 overflow-y-auto space-y-1 pt-1.5 pr-0.5">
              {visibleNavItems.map((item) => {
                const isFinanceLocked = item.id === 'financas' && !isAdult;
                const isPrisonLocked = police.imprisoned && PRISON_LOCKED_TABS.has(item.id);
                const Icon = isFinanceLocked || isPrisonLocked ? Lock : item.icon;
                const active = activeTab === item.id;
                const hasPoliceAlert =
                  item.id === 'policia' &&
                  (police.imprisoned || police.fugitive || Boolean(police.activeCase));

                return (
                  <button
                    key={item.id}
                    type="button"
                    data-testid={
                      isPrisonLocked
                        ? `nav-${item.id}-prison-locked`
                        : isFinanceLocked
                        ? 'nav-financas-locked'
                        : `nav-${item.id}`
                    }
                    disabled={isPrisonLocked || isFinanceLocked}
                    title={
                      isPrisonLocked
                        ? 'Indisponível enquanto cumpre pena'
                        : isFinanceLocked
                        ? 'Disponível a partir dos 18 anos'
                        : undefined
                    }
                    onClick={() => handleSelectTab(item.id)}
                    className={`landscape-compact-nav-btn btn-tactile relative w-full flex items-center justify-between gap-2 px-3 py-2 lg:py-2.5 rounded-xl text-xs lg:text-sm font-medium whitespace-nowrap ${
                      active
                        ? 'bg-gradient-to-r from-[#991B1B] to-[#7D1515] text-[#F4F1EA] shadow-md shadow-[#991B1B]/20 ring-1 ring-[#D4AF37]/30 cursor-pointer'
                        : isPrisonLocked || isFinanceLocked
                        ? 'text-[#635F58] opacity-45 cursor-not-allowed'
                        : 'text-[#B5B0A8] hover:bg-[#15151C] hover:text-[#F4F1EA] cursor-pointer'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 lg:gap-3">
                      <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#F3D878]' : ''}`} />
                      <span>{item.label}</span>
                    </span>
                    {!isFinanceLocked && !isPrisonLocked && hasPoliceAlert && (
                      <span className="text-[10px] font-mono-num font-bold text-[#F3D878]">!</span>
                    )}
                  </button>
                );
              })}
            </nav>

            {/* Primary Advance Round CTA anchored inside Landscape Sidebar */}
            <div className="pt-2 mt-1.5 border-t border-white/10 shrink-0">
              <button
                type="button"
                data-testid="advance-month-btn"
                onClick={handleAdvanceTime}
                disabled={!character.alive || Boolean(gameState.pendingMafiaChoice)}
                aria-label="Avançar 1 mês"
                className="landscape-compact-advance btn-tactile group relative w-full min-h-[44px] px-3 py-2.5 rounded-xl overflow-hidden bg-gradient-to-b from-[#C42525] via-[#9E1A1A] to-[#6E1010] hover:from-[#D62B2B] hover:to-[#871414] disabled:opacity-50 border border-[#E5C158]/80 shadow-[0_6px_18px_rgba(153,27,27,0.45)] flex items-center justify-center gap-2 text-[#F4F1EA] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#D4AF37]"
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 plus-gloss-sweep"
                />
                <Plus
                  key={`rail-icon-${plusBurstKey}`}
                  className={`relative z-10 w-4 h-4 text-[#FFF8E6] stroke-[2.8] shrink-0 transition-transform duration-200 group-hover:rotate-90 ${
                    plusBurstKey > 0 ? 'animate-plus-icon-pop' : ''
                  }`}
                />
                <span className="relative z-10 text-xs lg:text-sm font-bold leading-tight whitespace-nowrap">
                  Avançar Mês
                </span>
              </button>
              <div className="landscape-hide-short mt-1.5 text-center font-mono-num text-[10px] text-[#9C978E]">
                Rodada {gameState.roundNumber ?? Math.max(1, (gameState.fortnightsElapsed || 0) + 1)} → {(gameState.roundNumber ?? Math.max(1, (gameState.fortnightsElapsed || 0) + 1)) + 1}
              </div>
            </div>
          </aside>

          {/* Active Tab Viewport */}
          <main className="landscape-compact-main flex-1 min-w-0 p-2.5 sm:p-4 lg:p-6 pb-20 sm:pb-6">
            <div key={activeTab} className="animate-tab-enter space-y-3.5 sm:space-y-4">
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
                onAction={(act) => {
                  const res = performActivity(gameState, act);
                  setGameState(res.nextState);
                  triggerDeltaEffects(gameState, res.nextState);
                  if (!res.success) {
                    playError();
                  } else if (!gameState.pendingEvent && res.nextState.pendingEvent) {
                    playEventPopup();
                  } else if (act.type === 'petty_crime') {
                    if (res.nextState.police.imprisoned || res.nextState.police.activeCase) {
                      playPoliceSiren();
                    } else {
                      playCrimeAction();
                    }
                  } else {
                    playActivitySound(act.type);
                  }
                  showNotice(res.message, res.success);
                }}
                onRelAction={(act) => {
                  const res = performRelationshipAction(gameState, act);
                  setGameState(res.nextState);
                  triggerDeltaEffects(gameState, res.nextState);
                  if (!res.success) {
                    playError();
                  } else if (
                    act.type === 'intimidate' ||
                    act.type === 'fight' ||
                    act.type === 'kill'
                  ) {
                    if (res.nextState.police.imprisoned || res.nextState.police.fugitive) {
                      playPoliceSiren();
                    } else {
                      playCrimeAction();
                    }
                  } else if (act.type === 'ask_money' && (res.feedback?.cashGain ?? 0) > 0) {
                    playCashGain();
                  } else if (act.type === 'give_money') {
                    playCashSpend();
                  } else {
                    playHeartChime();
                  }
                  showNotice(res.message, res.success);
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
                onOrgAction={(act) => {
                  const res = performOrgAction(gameState, act);
                  setGameState(res.nextState);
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
                  showNotice(res.message, res.success);
                }}
                onPoliceAction={(act) => {
                  const res = performPoliceAction(gameState, act);
                  setGameState(res.nextState);
                  triggerDeltaEffects(gameState, res.nextState);
                  if (!gameState.police.imprisoned && res.nextState.police.imprisoned) {
                    playPoliceSiren();
                  } else if (!res.success) {
                    playError();
                  } else {
                    playSuccess();
                  }
                  showNotice(res.message, res.success);
                }}
                onSecurityAction={(tierId) => {
                  const res = performSecurityAction(gameState, tierId);
                  setGameState(res.nextState);
                  triggerDeltaEffects(gameState, res.nextState);
                  if (!res.success) playError();
                  else playSuccess();
                  showNotice(res.message, res.success);
                }}
                onHabitAction={(act) => {
                  const res = performHabitAction(gameState, act);
                  setGameState(res.nextState);
                  triggerDeltaEffects(gameState, res.nextState);
                  if (!res.success) playError();
                  else playSuccess();
                  showNotice(res.message, res.success);
                }}
                onPrisonExtraAction={(act) => {
                  const res = performPrisonExtraAction(gameState, act);
                  setGameState(res.nextState);
                  triggerDeltaEffects(gameState, res.nextState);
                  if (!res.success) playError();
                  else playSuccess();
                  showNotice(res.message, res.success);
                }}
              />
            )}

            {activeTab === 'organizacao' && isAdult && (
              <OrganizacaoTab
                state={gameState}
                onOrgAction={(act) => {
                  const res = performOrgAction(gameState, act);
                  setGameState(res.nextState);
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
                  showNotice(res.message, res.success);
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
                onMoleAction={(act) => {
                  const res = performMoleAction(gameState, act);
                  setGameState(res.nextState);
                  triggerDeltaEffects(gameState, res.nextState);
                  if (!res.success) playError();
                  else playSuccess();
                  showNotice(res.message, res.success);
                }}
                onDiplomacyAction={(act) => {
                  const res = performDiplomacyAction(gameState, act);
                  setGameState(res.nextState);
                  triggerDeltaEffects(gameState, res.nextState);
                  if (!res.success) playError();
                  else playSuccess();
                  showNotice(res.message, res.success);
                }}
                onGangAction={(act) => {
                  const res = performStreetGangAction(gameState, act);
                  setGameState(res.nextState);
                  triggerDeltaEffects(gameState, res.nextState);
                  if (!res.success) playError();
                  else playSuccess();
                  showNotice(res.message, res.success);
                }}
              />
            )}

            {activeTab === 'financas' && (
              <FinancasTab
                state={gameState}
                initialSubTab={financasSubTab}
                onSubTabChange={setFinancasSubTab}
                onGoToLoja={() => handleSelectTab('loja')}
                onFinanceAction={(act) => {
                  const res = performFinanceAction(gameState, act);
                  setGameState(res.nextState);
                  triggerDeltaEffects(gameState, res.nextState);
                  if (!res.success) playError();
                  else if (res.nextState.finances.cash > gameState.finances.cash) playCashGain();
                  else playPurchaseChime();
                  showNotice(res.message, res.success);
                }}
                onBusinessAction={(act) => {
                  const res = performBusinessAction(gameState, act);
                  setGameState(res.nextState);
                  triggerDeltaEffects(gameState, res.nextState);
                  if (!res.success) playError();
                  else if (res.nextState.finances.cash > gameState.finances.cash) playCashGain();
                  else if (res.nextState.finances.cash < gameState.finances.cash) playPurchaseChime();
                  else playSuccess();
                  showNotice(res.message, res.success);
                }}
                onStreetLoanBorrow={(lenderId, amount) => {
                  const res = performStreetLoanAction(gameState, {
                    type: 'borrow_street',
                    lenderId,
                    amount,
                  });
                  setGameState(res.nextState);
                  triggerDeltaEffects(gameState, res.nextState);
                  if (!res.success) playError();
                  else playCashGain();
                  showNotice(res.message, res.success);
                }}
                onStreetLoanRepay={(loanId, amount) => {
                  const res = performStreetLoanAction(gameState, {
                    type: 'repay_street',
                    loanId,
                    amount,
                  });
                  setGameState(res.nextState);
                  triggerDeltaEffects(gameState, res.nextState);
                  if (!res.success) playError();
                  else playPurchaseChime();
                  showNotice(res.message, res.success);
                }}
              />
            )}

            {activeTab === 'loja' && character.age >= 17 && !police.imprisoned && (
              <LojaTab
                state={gameState}
                onGoToPatrimonio={() => handleSelectTab('patrimonio')}
                onFinanceAction={(act) => {
                  const res = performFinanceAction(gameState, act);
                  setGameState(res.nextState);
                  triggerDeltaEffects(gameState, res.nextState);
                  if (!res.success) playError();
                  else playPurchaseChime();
                  showNotice(res.message, res.success);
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
                onPoliceAction={(act) => {
                  const res = performPoliceAction(gameState, act);
                  setGameState(res.nextState);
                  triggerDeltaEffects(gameState, res.nextState);
                  if (act.type === 'prison_escape' || (!gameState.police.imprisoned && res.nextState.police.imprisoned)) {
                    playPoliceSiren();
                  } else if (!res.success) {
                    playError();
                  } else {
                    playSuccess();
                  }
                  showNotice(res.message, res.success);
                }}
              />
            )}

            {activeTab === 'estatisticas' && (
              <EstatisticasTab
                state={gameState}
                onManualSave={() => {
                  saveGame(gameState);
                  playSuccess();
                  showNotice('Progresso salvo no navegador.', true);
                }}
                onExportJson={handleExportJson}
              />
            )}
            </div>
          </main>
        </div>

        {/* Discreet Bottom-Right Notification Toast (3s auto-dismiss + progress bar + swipe right) */}
        {feedback && (
          <div
            key={feedback.id}
            role={feedback.ok ? 'status' : 'alert'}
            onPointerDown={(e) => {
              swipeStartXRef.current = e.clientX;
            }}
            onPointerMove={(e) => {
              if (swipeStartXRef.current === null) return;
              const delta = e.clientX - swipeStartXRef.current;
              if (delta > 0) {
                setToastOffsetX(delta);
              }
            }}
            onPointerUp={() => {
              if (swipeStartXRef.current !== null && toastOffsetX > 48) {
                setFeedback(null);
              }
              swipeStartXRef.current = null;
              setToastOffsetX(0);
            }}
            onPointerCancel={() => {
              swipeStartXRef.current = null;
              setToastOffsetX(0);
            }}
            style={{
              transform: toastOffsetX > 0 ? `translateX(${toastOffsetX}px)` : undefined,
              opacity: toastOffsetX > 0 ? Math.max(0.25, 1 - toastOffsetX / 150) : 1,
            }}
            className={`animate-toast-in fixed bottom-20 sm:bottom-5 right-3 sm:right-5 z-40 max-w-xs sm:max-w-sm overflow-hidden rounded-xl border backdrop-blur-md shadow-2xl text-xs transition-transform touch-pan-y select-none cursor-grab ${
              feedback.ok
                ? 'border-[#D4AF37]/45 bg-[#15130F]/95 text-[#F4F1EA]'
                : 'border-[#991B1B]/80 bg-[#231115]/95 text-red-100'
            }`}
          >
            <div className="flex items-start gap-2.5 px-3.5 py-2.5">
              {feedback.ok ? (
                <CheckCircle2 className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              )}
              <span className="leading-snug flex-1">{feedback.text}</span>
              <button
                type="button"
                onClick={() => setFeedback(null)}
                aria-label="Fechar aviso"
                className="text-[#9C978E] hover:text-[#F4F1EA] cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div
              className={`h-0.5 w-full animate-toast-bar ${
                feedback.ok ? 'bg-[#D4AF37]/80' : 'bg-red-400/80'
              }`}
            />
          </div>
        )}

        {/* Portrait-Only Fallback Bottom Bar (hidden in landscape / sm+) */}
        <nav
          aria-label="Barra principal"
          data-testid="bottom-nav-bar"
          className="sm:hidden fixed bottom-0 inset-x-0 z-30 noir-glass border-t border-white/10 px-2 h-14 flex items-center justify-around"
        >
          {/* Left flanking shortcuts */}
          <div className="flex items-center gap-1 sm:gap-4 lg:gap-6">
            {leftShortcuts.map((t) => {
              const isPrisonLocked = police.imprisoned && PRISON_LOCKED_TABS.has(t.id);
              const Icon = isPrisonLocked ? Lock : t.icon;
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  disabled={isPrisonLocked}
                  title={isPrisonLocked ? 'Indisponível enquanto cumpre pena' : undefined}
                  onClick={() => handleSelectTab(t.id)}
                  className={`btn-tactile relative ${t.mobile ? 'flex' : 'hidden lg:flex'} flex-col lg:flex-row items-center justify-center gap-0.5 lg:gap-2 px-2.5 py-1.5 rounded-xl text-[11px] lg:text-xs font-medium whitespace-nowrap ${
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

          {/* Prominent Centered + Button with Animated Crimson-Gold Visual Effects (advances 1 month) */}
          <div className="relative -mt-4 shrink-0 flex items-center justify-center">
            {/* Ambient breathing crimson-gold halo */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -inset-1.5 rounded-full plus-ambient-halo"
            />
            {/* Double shockwave pulse on month advance */}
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
            {/* Rotating subtle metallic gold outer ring */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -inset-[2px] rounded-full plus-orbit-rim opacity-85"
            />
            <button
              type="button"
              data-testid="advance-month-btn-portrait"
              onClick={handleAdvanceTime}
              disabled={!character.alive || Boolean(gameState.pendingMafiaChoice)}
              aria-label="Avançar 1 mês"
              title="Avançar 1 mês"
              className="btn-tactile group relative w-14 h-14 rounded-full overflow-hidden bg-gradient-to-b from-[#C42525] via-[#9E1A1A] to-[#6E1010] hover:from-[#D62B2B] hover:to-[#871414] disabled:opacity-50 border-2 border-[#E5C158] shadow-[0_0_24px_rgba(212,175,55,0.28),0_8px_22px_rgba(153,27,27,0.65)] flex items-center justify-center text-[#F4F1EA] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#D4AF37]"
            >
              {/* Glossy sheen sweep */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 plus-gloss-sweep"
              />
              {/* Top specular inner highlight */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-2 top-0.5 h-3.5 rounded-full bg-gradient-to-b from-white/25 to-transparent"
              />
              <Plus
                key={`icon-${plusBurstKey}`}
                className={`relative z-10 w-8 h-8 text-[#FFF8E6] stroke-[2.85] drop-shadow-[0_1px_3px_rgba(0,0,0,0.55)] transition-transform duration-200 group-hover:scale-110 group-hover:rotate-90 ${
                  plusBurstKey > 0 ? 'animate-plus-icon-pop' : ''
                }`}
              />
            </button>
          </div>

          {/* Right flanking shortcuts */}
          <div className="flex items-center gap-1 sm:gap-4 lg:gap-6">
            {rightShortcuts.map((t) => {
              const isPrisonLocked = police.imprisoned && PRISON_LOCKED_TABS.has(t.id);
              const isFinanceLocked = t.id === 'financas' && !isAdult;
              const isLocked = isPrisonLocked || isFinanceLocked;
              const Icon = isLocked ? Lock : t.icon;
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  disabled={isLocked}
                  title={
                    isPrisonLocked
                      ? 'Indisponível enquanto cumpre pena'
                      : isFinanceLocked
                      ? 'Disponível a partir dos 18 anos'
                      : undefined
                  }
                  onClick={() => handleSelectTab(t.id)}
                  className={`btn-tactile relative ${t.mobile ? 'flex' : 'hidden lg:flex'} flex-col lg:flex-row items-center justify-center gap-0.5 lg:gap-2 px-2.5 py-1.5 rounded-xl text-[11px] lg:text-xs font-medium whitespace-nowrap ${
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
              className={`btn-tactile lg:hidden flex flex-col items-center justify-center gap-0.5 px-2.5 py-1.5 rounded-xl text-[11px] font-medium cursor-pointer whitespace-nowrap ${
                mobileMenuOpen ? 'text-[#D4AF37] bg-[#D4AF37]/10' : 'text-[#A6A199]'
              }`}
            >
              <Menu className="w-4 h-4 shrink-0" />
              <span>Menus</span>
            </button>
          </div>
        </nav>

        {/* Modern Mobile Bottom Sheet Drawer */}
        {mobileMenuOpen && (
          <div
            data-testid="mobile-bottom-sheet"
            data-blocking-overlay="true"
            onClick={(e) => e.stopPropagation()}
            onPointerDown={(e) => e.stopPropagation()}
            className="lg:hidden fixed inset-0 z-[80] flex flex-col justify-end"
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
            <div className="animate-sheet-up relative z-10 rounded-t-2xl border-t border-[#D4AF37]/30 noir-surface px-4 pt-2.5 pb-6 shadow-2xl">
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
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {visibleNavItems.map((item) => {
                  const isFinanceLocked = item.id === 'financas' && !isAdult;
                  const isPrisonLocked = police.imprisoned && PRISON_LOCKED_TABS.has(item.id);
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
                          ? 'Disponível a partir dos 18 anos'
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
                        <span className="text-[10px] font-mono-num text-[#8E8A82] shrink-0">18 anos</span>
                      )}
                      {!isFinanceLocked && !isPrisonLocked && hasAlert && (
                        <span className="text-[10px] font-mono-num font-bold text-[#F3D878] shrink-0">!</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Expanded Character Profile Modal */}
        {showProfileModal && (
          <ProfileModal state={gameState} onClose={() => setShowProfileModal(false)} />
        )}

        {/* Modo Teste / Editor Completo (acessível pelo ícone nas Configurações) */}
        {showTestEditor && (
          <TestModeModal
            state={gameState}
            onUpdateState={(next) => setGameState(next)}
            onClose={() => setShowTestEditor(false)}
          />
        )}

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
        {gameState.pendingEvent && !gameState.pendingMafiaChoice && character.alive && !pendingEventKillChoice && (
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

        {/* End-of-Life Legacy Modal */}
        {!character.alive && (
          <GameOverModal
            state={gameState}
            onContinueHeir={(chosenHeirId) => {
              const heir = continueAsHeir(gameState, Math.random, chosenHeirId);
              if (heir) {
                playSuccess();
                setGameState(heir);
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

        {/* Configurações Modal (Áudio, RPG Teste Editor, Progresso) */}
        {showSaveModal && (
          <SaveModal
            onClose={() => setShowSaveModal(false)}
            muted={muted}
            onToggleMute={handleToggleMute}
            isTestMode={Boolean(gameState.isTestMode)}
            onOpenTestEditor={() => {
              playUiClick();
              setShowTestEditor(true);
            }}
            onManualSave={() => {
              saveGame(gameState);
              playSuccess();
            }}
            onExportJson={handleExportJson}
            onImportJson={handleImportJson}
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
      </div>
    );
  };

  return (
    <VirtualKeyboardProvider>
      <div data-app-shell="true">{renderScreen()}</div>
      <CalendarAdvanceOverlay
        transition={calendarTransition}
        onComplete={() => setCalendarTransition(null)}
      />
      <OfflineIndicator />
    </VirtualKeyboardProvider>
  );
}
