import React, { useState, useEffect, useRef, useCallback, Suspense, lazy } from 'react';
import {
  BoardPoint,
  PlayerColor,
  GameMode,
  AIDifficulty,
  GamePhase,
  Move,
  TurnState,
  GameStats,
  MatchScore,
  WinType,
} from './types/nardi';
import {
  getInitialBoard,
  getLegalMovesForChecker,
  getAllLegalMoves,
  applyMove,
  checkVictory,
  explainIllegalCheckerClick,
  explainIllegalDestination,
  BEAR_OFF_POINT,
} from './utils/rules';
import { getAIMoveSequence } from './utils/ai';
import { soundManager, toggleChansonMusic, nextChansonTrack } from './utils/audio';
import { Header } from './components/Header';
import { Board, BotFlyingMove } from './components/Board';
import { GameControls } from './components/GameControls';
import { rollFairDie } from './components/PhysicsDiceBoard';
import type { BossVictoryReward } from './components/VictoryModal';
import type { DailyMission, AchievementItem } from './components/MissionsModal';
import { ThemeId, THEMES, DiceSkinId, DICE_SKINS } from './types/themes';
import { UserProfile, OnlineRoom, GameInvite } from './types/online';
import { STORY_BOSSES, StoryBoss, StoryProgress } from './types/story';
import { InGameStoryPanel, BossSpecialAction } from './components/InGameStoryPanel';
import { auth } from './firebase/config';
import { onAuthStateChanged } from 'firebase/auth';

// Lazy-load secondary modals so the game board boots instantaneously
const RulesModal = lazy(() => import('./components/RulesModal').then(m => ({ default: m.RulesModal })));
const StatsModal = lazy(() => import('./components/StatsModal').then(m => ({ default: m.StatsModal })));
const VictoryModal = lazy(() =>
  import('./components/VictoryModal').then(m => ({ default: m.VictoryModal }))
);
const ThemeSelectorModal = lazy(() =>
  import('./components/ThemeSelectorModal').then(m => ({ default: m.ThemeSelectorModal }))
);
const AuthModal = lazy(() => import('./components/AuthModal').then(m => ({ default: m.AuthModal })));
const FriendsModal = lazy(() =>
  import('./components/FriendsModal').then(m => ({ default: m.FriendsModal }))
);
const ChatModal = lazy(() => import('./components/ChatModal').then(m => ({ default: m.ChatModal })));
const LobbyModal = lazy(() => import('./components/LobbyModal').then(m => ({ default: m.LobbyModal })));
const IncomingInviteModal = lazy(() =>
  import('./components/IncomingInviteModal').then(m => ({ default: m.IncomingInviteModal }))
);
const MainMenuModal = lazy(() =>
  import('./components/MainMenuModal').then(m => ({ default: m.MainMenuModal }))
);
const NewGameModal = lazy(() =>
  import('./components/NewGameModal').then(m => ({ default: m.NewGameModal }))
);
const SettingsModal = lazy(() =>
  import('./components/SettingsModal').then(m => ({ default: m.SettingsModal }))
);
const PauseModal = lazy(() => import('./components/PauseModal').then(m => ({ default: m.PauseModal })));
const TutorialOverlay = lazy(() =>
  import('./components/TutorialOverlay').then(m => ({ default: m.TutorialOverlay }))
);
const MissionsModal = lazy(() =>
  import('./components/MissionsModal').then(m => ({ default: m.MissionsModal }))
);
const StoryModal = lazy(() => import('./components/StoryModal').then(m => ({ default: m.StoryModal })));
import {
  getUserProfile,
  createGameRoom,
  sendGameInvite,
  listenToIncomingInvites,
  respondToInvite,
  listenToRoom,
  updateRoomState,
  updateLiveDrag,
  finishOnlineGame,
  joinGameRoomByCode,
  quickRandomMatch,
  leaveOrAbandonRoom,
} from './services/onlineService';

const STATS_STORAGE_KEY = 'nardi_long_stats_v1';
const STORY_PROGRESS_KEY = 'nardi_zon_story_progress_v2';
const SETTINGS_STORAGE_KEY = 'nardi_settings_v1';
const SAVED_MATCH_KEY = 'nardi_saved_match_v1';
const HAS_ROLLED_KEY = 'nardi_has_rolled_once_v1';
const DAILY_STATE_KEY = 'nardi_daily_v1';
const ACHIEVEMENTS_KEY = 'nardi_achievements_v1';

interface SavedMatchState {
  board: BoardPoint[];
  offCount: { white: number; black: number };
  currentTurnPlayer: PlayerColor;
  phase: GamePhase;
  gameMode: GameMode;
  aiDifficulty: AIDifficulty;
  playerSideChoice: 'white' | 'black' | 'random';
  resolvedPlayerColor: PlayerColor;
  dice: number[];
  remainingDice: number[];
  whiteFirstTurn: boolean;
  blackFirstTurn: boolean;
  headMovesCount: number;
  activeStoryBossId: string | null;
  elapsedSeconds: number;
}

interface DailyProgressState {
  date: string;
  bonusClaimed: boolean;
  missions: DailyMission[];
}

const getTodayKey = (): string => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const createFreshMissions = (): DailyMission[] => [
  { id: 'play_2', title: 'Зіграти 2 партії', target: 2, progress: 0, rewardTea: 2, claimed: false },
  { id: 'win_1', title: 'Здобути 1 перемогу', target: 1, progress: 0, rewardTea: 3, claimed: false },
  { id: 'bear_15', title: 'Вивести 15 шашок у лоток', target: 15, progress: 0, rewardTea: 2, claimed: false },
];

const INITIAL_ACHIEVEMENTS: AchievementItem[] = [
  { id: 'first_win', title: 'Перший фарт', desc: 'Здобути першу перемогу в партії', unlocked: false },
  { id: 'streak_3', title: 'Холодний розрахунок', desc: 'Виграти 3 партії поспіль', unlocked: false },
  { id: 'mars_win', title: 'Чистий Марс', desc: 'Перемогти суперника з Марсом (+2/+3)', unlocked: false },
  { id: 'boss_3', title: 'Гроза промзони', desc: 'Перемогти 3 авторитетів у сюжеті', unlocked: false },
  { id: 'boss_7', title: 'Смотрящий Катрану', desc: 'Повністю пройти сюжетну кампанію', unlocked: false },
  { id: 'collector_3', title: 'Колекціонер дошок', desc: 'Відкрити щонайменше 3 дошки', unlocked: false },
];

const defaultStats: GameStats = {
  gamesPlayed: 0,
  whiteWins: 0,
  blackWins: 0,
  marsWins: 0,
  currentStreak: 0,
  bestStreak: 0,
  totalPlaySeconds: 0,
  averageGameSeconds: 0,
};

const defaultStoryProgress: StoryProgress = {
  currentLevel: 1,
  unlockedLevels: [1],
  completedLevels: [],
  debtTotal: 100000,
  debtPaid: 0,
  inventory: {
    tea: 6,
    cigarettes: 5,
    condensedMilk: 1,
    reputation: 20,
    hasPhone: false,
    hasFreedomLetter: false,
    hasVipPass: false,
    hasBoneDice: false,
    activePerks: {
      chifirFocus: false,
      luckyRerollUsed: false,
      eboniteBeads: false,
    },
  },
};

const loadInitialSettings = () => {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        soundEnabled: parsed.soundEnabled !== false,
        ambientEnabled: parsed.ambientEnabled !== false,
        volume: typeof parsed.volume === 'number' ? parsed.volume : 80,
        hapticsEnabled: parsed.hapticsEnabled !== false,
        showMoveHints: parsed.showMoveHints !== false,
      };
    }
  } catch {}
  return {
    soundEnabled: true,
    ambientEnabled: true,
    volume: 80,
    hapticsEnabled: true,
    showMoveHints: true,
  };
};

export default function App() {
  const initialSettings = useRef(loadInitialSettings()).current;

  // Game Setup
  const [board, setBoard] = useState<BoardPoint[]>(getInitialBoard());
  const [offCount, setOffCount] = useState<{ white: number; black: number }>({ white: 0, black: 0 });
  const [currentTurnPlayer, setCurrentTurnPlayer] = useState<PlayerColor>('white');
  const [phase, setPhase] = useState<GamePhase>('rolling');
  const [gameMode, setGameMode] = useState<GameMode>('vs_ai');
  const [aiDifficulty, setAiDifficulty] = useState<AIDifficulty>('medium');
  const [isAIThinking, setIsAIThinking] = useState<boolean>(false);
  const [isRolling, setIsRolling] = useState<boolean>(false);

  // Turn Execution
  const [dice, setDice] = useState<number[]>([]);
  const [remainingDice, setRemainingDice] = useState<number[]>([]);
  const [selectedPoint, setSelectedPoint] = useState<number | null>(null);
  const [legalMovesForSelected, setLegalMovesForSelected] = useState<Move[]>([]);
  const [selectablePoints, setSelectablePoints] = useState<number[]>([]);

  // First turn tracking & head moves
  const [whiteFirstTurn, setWhiteFirstTurn] = useState<boolean>(true);
  const [blackFirstTurn, setBlackFirstTurn] = useState<boolean>(true);
  const [headMovesCount, setHeadMovesCount] = useState<number>(0);

  // Bot Animation & Highlighting
  const [botFlyingMove, setBotFlyingMove] = useState<BotFlyingMove | null>(null);
  const [lastBotMove, setLastBotMove] = useState<{ from: number; to: number } | null>(null);
  const lastBotHighlightTimerRef = useRef<number | null>(null);

  // AI & Story Boss Turn Orchestration Refs
  const aiTurnActiveRef = useRef<boolean>(false);
  const aiTimeoutsRef = useRef<number[]>([]);
  const bossDistractedTurnsRef = useRef<number>(0);
  const [bossDistractedTurns, setBossDistractedTurns] = useState<number>(0);
  const [bossSpecialUsedInMatch, setBossSpecialUsedInMatch] = useState<boolean>(false);
  const [magnitSuspiciousRoll, setMagnitSuspiciousRoll] = useState<boolean>(false);
  const [bossStatusLabel, setBossStatusLabel] = useState<string | null>(null);
  const magnitFairTurnsRef = useRef<number>(0);
  const kumBribedRef = useRef<boolean>(false);
  const kumRerollUsedRef = useRef<boolean>(false);
  const storyTurnCounterRef = useRef<number>(0);

  const clearAllAiTimeouts = useCallback(() => {
    aiTimeoutsRef.current.forEach(id => clearTimeout(id));
    aiTimeoutsRef.current = [];
  }, []);

  // Match Timer
  const matchStartTimeRef = useRef<number>(Date.now());
  const accumulatedSecondsRef = useRef<number>(0);

  // Undo support during active turn (local games only)
  const [turnSnapshot, setTurnSnapshot] = useState<{
    board: BoardPoint[];
    offCount: { white: number; black: number };
    dice: number[];
  } | null>(null);

  // Victory & Match
  const [victoryData, setVictoryData] = useState<{
    winner: PlayerColor;
    winType: WinType;
    points: number;
    isPlayerWinner: boolean;
    bossReward?: BossVictoryReward | null;
    durationSeconds?: number;
    eloDelta?: { white: number; black: number } | null;
  } | null>(null);

  const [matchScore, setMatchScore] = useState<MatchScore>({
    targetPoints: 5,
    white: 0,
    black: 0,
  });

  // Player side choice in vs_ai
  const [playerSideChoice, setPlayerSideChoice] = useState<'white' | 'black' | 'random'>('white');
  const [resolvedPlayerColor, setResolvedPlayerColor] = useState<PlayerColor>('white');

  // Settings & Modals
  const [soundEnabled, setSoundEnabled] = useState<boolean>(initialSettings.soundEnabled);
  const [ambientEnabled, setAmbientEnabled] = useState<boolean>(initialSettings.ambientEnabled);
  const [volume, setVolume] = useState<number>(initialSettings.volume);
  const [hapticsEnabled, setHapticsEnabled] = useState<boolean>(initialSettings.hapticsEnabled);
  const [showMoveHints, setShowMoveHints] = useState<boolean>(initialSettings.showMoveHints);
  const [musicEnabled, setMusicEnabled] = useState<boolean>(false);

  const [hasRolledOnce, setHasRolledOnce] = useState<boolean>(() => {
    try {
      return localStorage.getItem(HAS_ROLLED_KEY) === '1';
    } catch {
      return false;
    }
  });

  const [isRulesOpen, setIsRulesOpen] = useState<boolean>(false);
  const [isStatsOpen, setIsStatsOpen] = useState<boolean>(false);
  const [isThemesOpen, setIsThemesOpen] = useState<boolean>(false);
  const [isMainMenuOpen, setIsMainMenuOpen] = useState<boolean>(false);
  const [isNewGameOpen, setIsNewGameOpen] = useState<boolean>(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [isPauseOpen, setIsPauseOpen] = useState<boolean>(false);
  const [isTutorialOpen, setIsTutorialOpen] = useState<boolean>(false);
  const [isMissionsOpen, setIsMissionsOpen] = useState<boolean>(false);

  // Autosave indicator
  const [hasSavedMatch, setHasSavedMatch] = useState<boolean>(() => {
    try {
      return Boolean(localStorage.getItem(SAVED_MATCH_KEY));
    } catch {
      return false;
    }
  });

  // Floating Toast (Zero layout shift!)
  const [toast, setToast] = useState<{ text: string; type: 'info' | 'error' | 'success' } | null>(
    null
  );
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback(
    (text: string, type: 'info' | 'error' | 'success' = 'info') => {
      if (!text) return;
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      setToast({ text, type });
      toastTimerRef.current = window.setTimeout(() => {
        setToast(null);
      }, 3200);
    },
    []
  );

  // Online Multiplayer States
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [activeOnlineRoom, setActiveOnlineRoom] = useState<OnlineRoom | null>(null);
  const prevRoomBoardRef = useRef<BoardPoint[] | null>(null);
  const prevRoomOffRef = useRef<{ white: number; black: number }>({ white: 0, black: 0 });
  const prevRoomTurnRef = useRef<PlayerColor>('white');
  const prevRoomStatusRef = useRef<OnlineRoom['status'] | null>(null);
  const prevRoomPhaseRef = useRef<GamePhase>('rolling');
  const autoEndingTurnRef = useRef<boolean>(false);
  const [isAuthOpen, setIsAuthOpen] = useState<boolean>(false);
  const [isFriendsOpen, setIsFriendsOpen] = useState<boolean>(false);
  const [isLobbyOpen, setIsLobbyOpen] = useState<boolean>(false);
  const [activeChatFriend, setActiveChatFriend] = useState<UserProfile | null>(null);
  const [incomingInvite, setIncomingInvite] = useState<GameInvite | null>(null);

  // Board Theme & Dice Skins
  const [themeId, setThemeId] = useState<ThemeId>(() => {
    try {
      return (localStorage.getItem('nardi_theme_v1') as ThemeId) || 'classic_wood';
    } catch {
      return 'classic_wood';
    }
  });

  const [diceSkinId, setDiceSkinId] = useState<DiceSkinId>(() => {
    try {
      return (localStorage.getItem('nardi_dice_skin_v1') as DiceSkinId) || 'classic_bone';
    } catch {
      return 'classic_bone';
    }
  });

  const [unlockedThemes, setUnlockedThemes] = useState<ThemeId[]>(() => {
    try {
      const saved = localStorage.getItem('nardi_unlocked_themes_v1');
      return saved ? JSON.parse(saved) : ['classic_wood'];
    } catch {
      return ['classic_wood'];
    }
  });

  const [unlockedDiceSkins, setUnlockedDiceSkins] = useState<DiceSkinId[]>(() => {
    try {
      const saved = localStorage.getItem('nardi_unlocked_skins_v1');
      return saved ? JSON.parse(saved) : ['classic_bone'];
    } catch {
      return ['classic_bone'];
    }
  });

  const [stats, setStats] = useState<GameStats>(() => {
    try {
      const saved = localStorage.getItem(STATS_STORAGE_KEY);
      return saved ? { ...defaultStats, ...JSON.parse(saved) } : defaultStats;
    } catch {
      return defaultStats;
    }
  });

  // Story Campaign
  const [storyProgress, setStoryProgress] = useState<StoryProgress>(() => {
    try {
      const saved = localStorage.getItem(STORY_PROGRESS_KEY);
      return saved ? JSON.parse(saved) : defaultStoryProgress;
    } catch {
      return defaultStoryProgress;
    }
  });
  const [isStoryModalOpen, setIsStoryModalOpen] = useState<boolean>(false);
  const [activeStoryBoss, setActiveStoryBoss] = useState<StoryBoss | null>(null);
  const [bossSpeech, setBossSpeech] = useState<string>('');

  // Daily Bonus & Missions & Achievements
  const [dailyState, setDailyState] = useState<DailyProgressState>(() => {
    const today = getTodayKey();
    try {
      const raw = localStorage.getItem(DAILY_STATE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as DailyProgressState;
        if (parsed.date === today) return parsed;
      }
    } catch {}
    return { date: today, bonusClaimed: false, missions: createFreshMissions() };
  });

  const [achievements, setAchievements] = useState<AchievementItem[]>(() => {
    try {
      const raw = localStorage.getItem(ACHIEVEMENTS_KEY);
      if (raw) {
        const savedIds = JSON.parse(raw) as string[];
        return INITIAL_ACHIEVEMENTS.map(a => ({
          ...a,
          unlocked: savedIds.includes(a.id),
        }));
      }
    } catch {}
    return INITIAL_ACHIEVEMENTS;
  });

  // Sync Audio & Settings to soundManager + localStorage
  useEffect(() => {
    soundManager.enabled = soundEnabled;
    soundManager.ambientEnabled = ambientEnabled;
    soundManager.volume = volume / 100;
    soundManager.hapticsEnabled = hapticsEnabled;
    soundManager.syncAudioSettings();
    try {
      localStorage.setItem(
        SETTINGS_STORAGE_KEY,
        JSON.stringify({ soundEnabled, ambientEnabled, volume, hapticsEnabled, showMoveHints })
      );
    } catch {}
  }, [soundEnabled, ambientEnabled, volume, hapticsEnabled, showMoveHints]);

  // Save story progress
  useEffect(() => {
    try {
      localStorage.setItem(STORY_PROGRESS_KEY, JSON.stringify(storyProgress));
    } catch {}
  }, [storyProgress]);

  // Save daily & achievements
  useEffect(() => {
    try {
      localStorage.setItem(DAILY_STATE_KEY, JSON.stringify(dailyState));
    } catch {}
  }, [dailyState]);

  useEffect(() => {
    try {
      const ids = achievements.filter(a => a.unlocked).map(a => a.id);
      localStorage.setItem(ACHIEVEMENTS_KEY, JSON.stringify(ids));
    } catch {}
  }, [achievements]);

  // Debounced autosave for active local match (avoids sync storage blocking during drags)
  useEffect(() => {
    if (activeOnlineRoom || phase === 'game_over') return;
    const hasProgressed =
      dice.length > 0 ||
      offCount.white > 0 ||
      offCount.black > 0 ||
      !whiteFirstTurn ||
      !blackFirstTurn;

    if (!hasProgressed) return;

    const saveTimer = window.setTimeout(() => {
      const elapsedSeconds =
        accumulatedSecondsRef.current + Math.round((Date.now() - matchStartTimeRef.current) / 1000);

      const payload: SavedMatchState = {
        board,
        offCount,
        currentTurnPlayer,
        phase,
        gameMode,
        aiDifficulty,
        playerSideChoice,
        resolvedPlayerColor,
        dice,
        remainingDice,
        whiteFirstTurn,
        blackFirstTurn,
        headMovesCount,
        activeStoryBossId: activeStoryBoss?.id || null,
        elapsedSeconds,
      };

      try {
        localStorage.setItem(SAVED_MATCH_KEY, JSON.stringify(payload));
        setHasSavedMatch(true);
      } catch {}
    }, 180);

    return () => clearTimeout(saveTimer);
  }, [
    activeOnlineRoom,
    phase,
    board,
    offCount,
    currentTurnPlayer,
    gameMode,
    aiDifficulty,
    playerSideChoice,
    resolvedPlayerColor,
    dice,
    remainingDice,
    whiteFirstTurn,
    blackFirstTurn,
    headMovesCount,
    activeStoryBoss,
  ]);

  const clearSavedMatch = useCallback(() => {
    try {
      localStorage.removeItem(SAVED_MATCH_KEY);
    } catch {}
    setHasSavedMatch(false);
  }, []);

  const handleContinueSavedMatch = useCallback(() => {
    try {
      const raw = localStorage.getItem(SAVED_MATCH_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw) as SavedMatchState;
      clearAllAiTimeouts();
      aiTurnActiveRef.current = false;
      setActiveOnlineRoom(null);
      setBoard(saved.board);
      setOffCount(saved.offCount);
      setCurrentTurnPlayer(saved.currentTurnPlayer);
      setPhase(saved.phase === 'game_over' ? 'rolling' : saved.phase);
      setGameMode(saved.gameMode);
      setAiDifficulty(saved.aiDifficulty);
      setPlayerSideChoice(saved.playerSideChoice);
      setResolvedPlayerColor(saved.resolvedPlayerColor);
      setDice(saved.dice || []);
      setRemainingDice(saved.remainingDice || []);
      setWhiteFirstTurn(saved.whiteFirstTurn);
      setBlackFirstTurn(saved.blackFirstTurn);
      setHeadMovesCount(saved.headMovesCount || 0);
      setIsAIThinking(false);
      setIsRolling(false);
      setVictoryData(null);
      setTurnSnapshot(null);

      if (saved.activeStoryBossId) {
        const boss = STORY_BOSSES.find(b => b.id === saved.activeStoryBossId) || null;
        setActiveStoryBoss(boss);
        if (boss) setBossSpeech(boss.quoteIntro);
      } else {
        setActiveStoryBoss(null);
      }

      accumulatedSecondsRef.current = saved.elapsedSeconds || 0;
      matchStartTimeRef.current = Date.now();
      showToast('Незавершену партію відновлено!', 'success');
    } catch {
      showToast('Не вдалося відновити збережену партію.', 'error');
    }
  }, [clearAllAiTimeouts, showToast]);

  // Restore & Sync Firebase User Profile (preserves custom Login/Password or Guest selection)
  useEffect(() => {
    let savedUid: string | null = null;
    try {
      const savedUserStr = localStorage.getItem('nardi_user_profile');
      if (savedUserStr) {
        const savedUser = JSON.parse(savedUserStr) as UserProfile;
        if (savedUser && savedUser.uid) {
          savedUid = savedUser.uid;
          setCurrentUser(savedUser);
          getUserProfile(savedUser.uid)
            .then(refreshed => {
              if (refreshed) {
                setCurrentUser(refreshed);
                localStorage.setItem('nardi_user_profile', JSON.stringify(refreshed));
              }
            })
            .catch(() => {});
        }
      }
    } catch {}

    const unsub = onAuthStateChanged(auth, async fbUser => {
      if (fbUser) {
        // Do not overwrite an explicit custom Login/Password or Guest account
        if (savedUid && savedUid !== fbUser.uid && (savedUid.startsWith('usr_') || savedUid.startsWith('guest_'))) {
          return;
        }
        try {
          const profile = await getUserProfile(fbUser.uid);
          if (profile) {
            setCurrentUser(profile);
            localStorage.setItem('nardi_user_profile', JSON.stringify(profile));
          }
        } catch (e) {
          console.error('Error fetching user profile:', e);
        }
      }
    });
    return () => unsub();
  }, []);

  const handleLogout = async () => {
    try {
      await auth.signOut();
    } catch {}
    localStorage.removeItem('nardi_user_profile');
    setCurrentUser(null);
    showToast('Ви вийшли з облікового запису.', 'info');
  };

  // Listen to Incoming Game Invites
  useEffect(() => {
    if (!currentUser) return;
    const unsub = listenToIncomingInvites(currentUser.uid, invite => {
      setIncomingInvite(invite);
      if (invite) {
        soundManager.triggerHaptic('medium');
      }
    });
    return () => unsub();
  }, [currentUser]);

  // Save theme & stats
  useEffect(() => {
    try {
      localStorage.setItem('nardi_theme_v1', themeId);
    } catch {}
  }, [themeId]);

  useEffect(() => {
    try {
      localStorage.setItem(STATS_STORAGE_KEY, JSON.stringify(stats));
    } catch {}
  }, [stats]);

  // Daily Missions & Achievements Helpers
  const bumpDailyMission = useCallback((missionId: 'play_2' | 'win_1' | 'bear_15', delta = 1) => {
    const today = getTodayKey();
    setDailyState(prev => {
      const base =
        prev.date === today ? prev : { date: today, bonusClaimed: false, missions: createFreshMissions() };
      return {
        ...base,
        missions: base.missions.map(m =>
          m.id === missionId ? { ...m, progress: Math.min(m.target, m.progress + delta) } : m
        ),
      };
    });
  }, []);

  const unlockAchievements = useCallback((idsToUnlock: string[]) => {
    if (idsToUnlock.length === 0) return;
    setAchievements(prev =>
      prev.map(a => (idsToUnlock.includes(a.id) ? { ...a, unlocked: true } : a))
    );
  }, []);

  const handleClaimDailyBonus = () => {
    if (dailyState.bonusClaimed) return;
    setDailyState(prev => ({ ...prev, bonusClaimed: true }));
    setStoryProgress(prev => ({
      ...prev,
      inventory: { ...prev.inventory, tea: prev.inventory.tea + 3 },
    }));
    soundManager.playVictory();
    soundManager.triggerHaptic('success');
    showToast('Отримано щоденний бонус: +3 пачки чаю ☕!', 'success');
  };

  const handleClaimMission = (missionId: string) => {
    const mission = dailyState.missions.find(m => m.id === missionId);
    if (!mission || mission.claimed || mission.progress < mission.target) return;
    setDailyState(prev => ({
      ...prev,
      missions: prev.missions.map(m => (m.id === missionId ? { ...m, claimed: true } : m)),
    }));
    setStoryProgress(prev => ({
      ...prev,
      inventory: { ...prev.inventory, tea: prev.inventory.tea + mission.rewardTea },
    }));
    soundManager.playVictory();
    soundManager.triggerHaptic('success');
    showToast(`Місію виконано! Нагорода: +${mission.rewardTea} ☕`, 'success');
  };

  // Online Role
  const myOnlineColor: PlayerColor | null =
    activeOnlineRoom && currentUser
      ? activeOnlineRoom.hostId === currentUser.uid
        ? 'white'
        : activeOnlineRoom.guestId === currentUser.uid
        ? 'black'
        : null
      : null;

  const isMyTurnOnline = Boolean(
    activeOnlineRoom && myOnlineColor && currentTurnPlayer === myOnlineColor
  );

  // Helper to cleanly enter an online room
  const enterOnlineRoom = useCallback(
    (room: OnlineRoom) => {
      clearAllAiTimeouts();
      aiTurnActiveRef.current = false;
      autoEndingTurnRef.current = false;
      setIsAIThinking(false);
      setIsRolling(false);
      setActiveStoryBoss(null);
      setVictoryData(null);
      setTurnSnapshot(null);
      setSelectedPoint(null);
      setLegalMovesForSelected([]);
      setBotFlyingMove(null);
      setLastBotMove(null);
      setGameMode('pass_and_play');

      prevRoomStatusRef.current = room.status;
      prevRoomPhaseRef.current = room.phase;
      prevRoomBoardRef.current = room.board;
      prevRoomOffRef.current = room.offCount;
      prevRoomTurnRef.current = room.turn;

      setBoard(room.board);
      setOffCount(room.offCount);
      setCurrentTurnPlayer(room.turn);
      setPhase(room.phase);
      setDice(room.dice || []);
      setRemainingDice(room.remainingDice || []);
      setHeadMovesCount(room.headMovesCount || 0);
      setWhiteFirstTurn(room.whiteFirstTurn);
      setBlackFirstTurn(room.blackFirstTurn);
      accumulatedSecondsRef.current = 0;
      matchStartTimeRef.current = Date.now();

      setActiveOnlineRoom(room);
    },
    [clearAllAiTimeouts]
  );

  // Listen to Active Online Room
  useEffect(() => {
    if (!activeOnlineRoom?.id) return;

    const unsub = listenToRoom(activeOnlineRoom.id, updatedRoom => {
      const prevStatus = prevRoomStatusRef.current;
      const prevPhase = prevRoomPhaseRef.current;

      setActiveOnlineRoom(updatedRoom);

      if (updatedRoom.status === 'abandoned') {
        setActiveOnlineRoom(null);
        prevRoomStatusRef.current = null;
        setIsLobbyOpen(false);
        showToast('Онлайн-партію скасовано або суперник вийшов.', 'info');
        return;
      }

      if (updatedRoom.status === 'playing' && prevStatus === 'waiting') {
        setIsLobbyOpen(false);
        setIsFriendsOpen(false);
        setIsNewGameOpen(false);
        setVictoryData(null);
        showToast(
          `Гравець ${updatedRoom.guestName || 'Суперник'} приєднався! Партія почалася.`,
          'success'
        );
        soundManager.playVictory();
        soundManager.triggerHaptic('success');
      }

      if (updatedRoom.status === 'playing' || updatedRoom.status === 'finished') {
        const prevB = prevRoomBoardRef.current;
        const prevOff = prevRoomOffRef.current;
        const prevTurn = prevRoomTurnRef.current;

        const isOpponentAction =
          Boolean(myOnlineColor) &&
          (updatedRoom.turn !== myOnlineColor ||
            (updatedRoom.turn === myOnlineColor && prevTurn !== myOnlineColor));

        if (isOpponentAction) {
          if (prevPhase === 'rolling' && updatedRoom.phase === 'moving') {
            soundManager.playDiceRoll();
          } else if (prevB) {
            if (
              updatedRoom.offCount.white > prevOff.white ||
              updatedRoom.offCount.black > prevOff.black
            ) {
              soundManager.playBearingOff();
            } else if (JSON.stringify(updatedRoom.board) !== JSON.stringify(prevB)) {
              soundManager.playCheckerClack();
            }
          }
        }

        prevRoomBoardRef.current = updatedRoom.board;
        prevRoomOffRef.current = updatedRoom.offCount;
        prevRoomTurnRef.current = updatedRoom.turn;
        prevRoomPhaseRef.current = updatedRoom.phase;

        setBoard(updatedRoom.board);
        setOffCount(updatedRoom.offCount);
        setCurrentTurnPlayer(updatedRoom.turn);
        setPhase(updatedRoom.status === 'finished' ? 'game_over' : updatedRoom.phase);
        setDice(updatedRoom.dice || []);
        setRemainingDice(updatedRoom.remainingDice || []);
        setHeadMovesCount(updatedRoom.headMovesCount || 0);
        setWhiteFirstTurn(updatedRoom.whiteFirstTurn);
        setBlackFirstTurn(updatedRoom.blackFirstTurn);

        if (updatedRoom.status === 'finished' && updatedRoom.winner && prevStatus !== 'finished') {
          const humanWon = myOnlineColor ? updatedRoom.winner === myOnlineColor : true;
          if (humanWon) soundManager.playVictory();
          else soundManager.playDefeat();
          setVictoryData({
            winner: updatedRoom.winner,
            winType: updatedRoom.winType || 'oin',
            points:
              updatedRoom.winType === 'home_mars' ? 3 : updatedRoom.winType === 'mars' ? 2 : 1,
            isPlayerWinner: humanWon,
            eloDelta: updatedRoom.eloDelta,
          });
        }
      }

      prevRoomStatusRef.current = updatedRoom.status;
    });

    return () => unsub();
  }, [activeOnlineRoom?.id, myOnlineColor, showToast]);

  const handleLiveDrag = useCallback(
    (fromPoint: number | null) => {
      if (!activeOnlineRoom || !myOnlineColor) return;
      updateLiveDrag(
        activeOnlineRoom.id,
        fromPoint !== null ? { player: myOnlineColor, fromPoint } : null
      );
    },
    [activeOnlineRoom, myOnlineColor]
  );

  const getTurnState = useCallback((): TurnState => {
    return {
      player: currentTurnPlayer,
      dice,
      remainingDice,
      movesMade: [],
      headMovesCount,
      isFirstTurnOfGame: currentTurnPlayer === 'white' ? whiteFirstTurn : blackFirstTurn,
    };
  }, [currentTurnPlayer, dice, remainingDice, headMovesCount, whiteFirstTurn, blackFirstTurn]);

  const aiColor: PlayerColor =
    gameMode === 'vs_ai' ? (resolvedPlayerColor === 'white' ? 'black' : 'white') : 'black';

  useEffect(() => {
    if (phase !== 'moving' || remainingDice.length === 0 || autoEndingTurnRef.current) {
      setSelectablePoints([]);
      setSelectedPoint(null);
      setLegalMovesForSelected([]);
      return;
    }

    if (!activeOnlineRoom && gameMode === 'vs_ai' && currentTurnPlayer === aiColor) {
      setSelectablePoints([]);
      setSelectedPoint(null);
      setLegalMovesForSelected([]);
      return;
    }

    if (activeOnlineRoom && (!isMyTurnOnline || activeOnlineRoom.status !== 'playing')) {
      setSelectablePoints([]);
      setSelectedPoint(null);
      setLegalMovesForSelected([]);
      return;
    }

    const turnState = getTurnState();
    const legalSources = getAllLegalMoves(board, turnState, offCount);
    const movablePointIndices = legalSources.map(s => s.from);
    setSelectablePoints(movablePointIndices);

    if (selectedPoint !== null) {
      if (!movablePointIndices.includes(selectedPoint)) {
        setSelectedPoint(null);
        setLegalMovesForSelected([]);
      } else {
        const moves = getLegalMovesForChecker(board, selectedPoint, turnState, offCount);
        setLegalMovesForSelected(moves);
      }
    }
  }, [
    board,
    remainingDice,
    phase,
    getTurnState,
    offCount,
    selectedPoint,
    activeOnlineRoom,
    isMyTurnOnline,
    gameMode,
    currentTurnPlayer,
    aiColor,
  ]);

  // End Turn
  const endTurn = useCallback(() => {
    clearAllAiTimeouts();
    aiTurnActiveRef.current = false;
    autoEndingTurnRef.current = false;
    setIsAIThinking(false);
    setSelectedPoint(null);
    setLegalMovesForSelected([]);
    setSelectablePoints([]);
    setDice([]);
    setRemainingDice([]);
    setTurnSnapshot(null);
    setHeadMovesCount(0);

    const nextPlayer: PlayerColor = currentTurnPlayer === 'white' ? 'black' : 'white';
    setCurrentTurnPlayer(nextPlayer);
    setPhase('rolling');

    if (activeOnlineRoom) {
      updateRoomState(activeOnlineRoom.id, {
        turn: nextPlayer,
        phase: 'rolling',
        dice: [],
        remainingDice: [],
        headMovesCount: 0,
        whiteFirstTurn: currentTurnPlayer === 'white' ? false : whiteFirstTurn,
        blackFirstTurn: currentTurnPlayer === 'black' ? false : blackFirstTurn,
      }).catch(console.error);
    }
  }, [currentTurnPlayer, activeOnlineRoom, whiteFirstTurn, blackFirstTurn, clearAllAiTimeouts]);

  // Handle Game Victory / Defeat
  const handleVictory = useCallback(
    async (winner: PlayerColor, winType: WinType, points: number) => {
      clearAllAiTimeouts();
      aiTurnActiveRef.current = false;
      setIsAIThinking(false);
      setPhase('game_over');
      clearSavedMatch();

      const durationSeconds = Math.max(
        1,
        accumulatedSecondsRef.current + Math.round((Date.now() - matchStartTimeRef.current) / 1000)
      );

      const isPlayerWinner =
        activeOnlineRoom && myOnlineColor
          ? winner === myOnlineColor
          : gameMode === 'vs_ai'
          ? winner === resolvedPlayerColor
          : true;

      if (isPlayerWinner) {
        soundManager.playVictory();
        soundManager.triggerHaptic('success');
      } else {
        soundManager.playDefeat();
        soundManager.triggerHaptic('warning');
      }

      let eloDeltaResult = null;
      if (activeOnlineRoom) {
        try {
          eloDeltaResult = await finishOnlineGame(activeOnlineRoom, winner, winType);
          if (currentUser) {
            const fresh = await getUserProfile(currentUser.uid);
            if (fresh) setCurrentUser(fresh);
          }
        } catch (e) {
          console.error('Failed to finish online game:', e);
        }
      }

      // Compute stats + avg match duration
      let nextStreak = 0;
      setStats(prev => {
        const isWhiteWin = winner === 'white';
        const newGames = prev.gamesPlayed + 1;
        const newTotalSec = (prev.totalPlaySeconds || 0) + durationSeconds;
        nextStreak = isPlayerWinner ? prev.currentStreak + 1 : 0;
        return {
          ...prev,
          gamesPlayed: newGames,
          whiteWins: isWhiteWin ? prev.whiteWins + 1 : prev.whiteWins,
          blackWins: !isWhiteWin ? prev.blackWins + 1 : prev.blackWins,
          marsWins: winType !== 'oin' ? prev.marsWins + 1 : prev.marsWins,
          currentStreak: nextStreak,
          bestStreak: Math.max(prev.bestStreak, nextStreak),
          totalPlaySeconds: newTotalSec,
          averageGameSeconds: Math.round(newTotalSec / newGames),
        };
      });

      // Missions & Achievements updates
      bumpDailyMission('play_2', 1);
      if (isPlayerWinner) {
        bumpDailyMission('win_1', 1);
      }

      const newlyUnlocked: string[] = [];
      if (isPlayerWinner) newlyUnlocked.push('first_win');
      if (isPlayerWinner && nextStreak >= 3) newlyUnlocked.push('streak_3');
      if (isPlayerWinner && winType !== 'oin') newlyUnlocked.push('mars_win');

      // Story Mode Progression & Rewards
      let bossRewardData: BossVictoryReward | null = null;
      if (activeStoryBoss) {
        if (isPlayerWinner) {
          const reward = activeStoryBoss.itemReward;
          const repBonus = storyProgress.inventory.activePerks.eboniteBeads ? 1.5 : 1.0;
          const earnedRep = Math.round(reward.reputation * repBonus);
          const debtDeduction = 15000;

          setBossSpeech(activeStoryBoss.quoteDefeated);

          const bossBoard = activeStoryBoss.boardThemeId;
          const bossDice = activeStoryBoss.diceSkinId;

          setUnlockedThemes(prev => {
            const updated = Array.from(new Set([...prev, bossBoard]));
            if (updated.length >= 3) newlyUnlocked.push('collector_3');
            try {
              localStorage.setItem('nardi_unlocked_themes_v1', JSON.stringify(updated));
            } catch {}
            return updated;
          });

          setUnlockedDiceSkins(prev => {
            const updated = Array.from(new Set([...prev, bossDice]));
            try {
              localStorage.setItem('nardi_unlocked_skins_v1', JSON.stringify(updated));
            } catch {}
            return updated;
          });

          const completedAfter = Array.from(
            new Set([...storyProgress.completedLevels, activeStoryBoss.level])
          );
          if (completedAfter.length >= 3) newlyUnlocked.push('boss_3');
          if (completedAfter.length >= 7) newlyUnlocked.push('boss_7');

          setStoryProgress(prev => {
            const nextLevel = Math.min(7, activeStoryBoss.level + 1);
            const unlocked = Array.from(new Set([...prev.unlockedLevels, nextLevel]));
            const completed = Array.from(new Set([...prev.completedLevels, activeStoryBoss.level]));
            return {
              ...prev,
              currentLevel: nextLevel,
              unlockedLevels: unlocked,
              completedLevels: completed,
              debtPaid: prev.debtPaid + debtDeduction,
              inventory: {
                ...prev.inventory,
                tea: prev.inventory.tea + reward.tea,
                cigarettes: prev.inventory.cigarettes + reward.cigarettes,
                condensedMilk: prev.inventory.condensedMilk + reward.condensedMilk,
                reputation: prev.inventory.reputation + earnedRep,
                hasPhone: reward.specialItem === 'Мобільний телефон' ? true : prev.inventory.hasPhone,
                hasFreedomLetter:
                  reward.specialItem === 'Лист на волю' ? true : prev.inventory.hasFreedomLetter,
                hasVipPass: reward.specialItem === 'VIP-пропуск' ? true : prev.inventory.hasVipPass,
                hasBoneDice:
                  reward.specialItem === 'Кістяні Костяшки' || reward.specialItem === 'Кістяні Зарики'
                    ? true
                    : prev.inventory.hasBoneDice,
              },
            };
          });

          let unlockMsg = `Відкрито дошку «${THEMES[bossBoard]?.name || 'Тематична дошка'}»!`;
          if (activeStoryBoss.id === 'mahorka') {
            unlockMsg = `Дід віддав радянську дошку «ГОСТ» + виграно костяшки зі слонової кістки!`;
          } else if (activeStoryBoss.id === 'kum') {
            unlockMsg = `Виграно «Генеральські блатні» костяшки та «Кабінетну» дошку Кума!`;
          } else if (activeStoryBoss.id === 'grosmeister') {
            unlockMsg = `Виграно «Зонівський шедевр» та «Козирні зонівські» костяшки!`;
          }

          bossRewardData = {
            bossName: activeStoryBoss.nickname,
            tea: reward.tea,
            cigarettes: reward.cigarettes,
            condensedMilk: reward.condensedMilk,
            reputation: earnedRep,
            trophyText: unlockMsg,
          };

          showToast(`Перемога над «${activeStoryBoss.nickname}»! +${earnedRep} ⭐`, 'success');
        } else {
          setBossSpeech('Що, Студент, не по зубах тобі зона? Повертайся, коли навчишся!');
          showToast(`Поразка від «${activeStoryBoss.nickname}». Спробуйте ще раз!`, 'error');
        }
      }

      unlockAchievements(newlyUnlocked);

      setMatchScore(prev => ({
        ...prev,
        [winner]: prev[winner] + points,
      }));

      setVictoryData({
        winner,
        winType,
        points,
        isPlayerWinner,
        bossReward: bossRewardData,
        durationSeconds,
        eloDelta: eloDeltaResult,
      });
    },
    [
      clearAllAiTimeouts,
      clearSavedMatch,
      activeOnlineRoom,
      myOnlineColor,
      gameMode,
      resolvedPlayerColor,
      currentUser,
      bumpDailyMission,
      activeStoryBoss,
      storyProgress,
      showToast,
      unlockAchievements,
    ]
  );

  // Dice Settled Callback (with boss special roll events)
  const handlePhysicsDiceSettled = useCallback(
    (d1: number, d2: number) => {
      let finalD1 = d1;
      let finalD2 = d2;

      // Story Boss Mechanic: Майор «Кум» ("На ребро стало!" forced reroll on weak roll once per match)
      if (
        activeStoryBoss &&
        activeStoryBoss.specialTrait === 'corrupt_warden' &&
        currentTurnPlayer === aiColor &&
        !kumBribedRef.current &&
        !kumRerollUsedRef.current &&
        finalD1 !== finalD2 &&
        finalD1 + finalD2 <= 5
      ) {
        kumRerollUsedRef.current = true;
        finalD1 = 5;
        finalD2 = Math.random() < 0.5 ? 6 : 5;
        soundManager.playBossSignatureSound('corrupt_warden');
        setBossSpeech('Костяшка на ребро стала! Перекидаю за наказом начальника!');
        setBossStatusLabel('«На ребро!» використано');
        showToast('Майор Кум скасував слабкий кидок наказом «На ребро»!', 'error');
      }

      setIsRolling(false);

      if (!hasRolledOnce) {
        setHasRolledOnce(true);
        try {
          localStorage.setItem(HAS_ROLLED_KEY, '1');
        } catch {}
      }

      const rolledDice =
        finalD1 === finalD2 ? [finalD1, finalD1, finalD1, finalD1] : [finalD1, finalD2];
      setDice(rolledDice);
      setRemainingDice([...rolledDice]);

      if (!activeOnlineRoom) {
        setTurnSnapshot({
          board: board.map(p => ({ ...p })),
          offCount: { ...offCount },
          dice: [...rolledDice],
        });
      }

      if (activeOnlineRoom) {
        updateRoomState(activeOnlineRoom.id, {
          dice: rolledDice,
          remainingDice: [...rolledDice],
          phase: 'moving',
        }).catch(console.error);
      }

      const prospectiveTurn: TurnState = {
        player: currentTurnPlayer,
        dice: rolledDice,
        remainingDice: [...rolledDice],
        movesMade: [],
        headMovesCount: 0,
        isFirstTurnOfGame: currentTurnPlayer === 'white' ? whiteFirstTurn : blackFirstTurn,
      };

      const legalSources = getAllLegalMoves(board, prospectiveTurn, offCount);

      if (legalSources.length === 0) {
        autoEndingTurnRef.current = true;
        setPhase('moving');
        const isHuman = gameMode !== 'vs_ai' || currentTurnPlayer === resolvedPlayerColor;
        showToast(
          isHuman
            ? 'Немає можливих ходів! Хід переходить супернику.'
            : 'У бота немає можливих ходів! Ваш хід.',
          'info'
        );
        soundManager.triggerHaptic('warning');
        window.setTimeout(() => {
          if (currentTurnPlayer === 'white') setWhiteFirstTurn(false);
          else setBlackFirstTurn(false);
          endTurn();
        }, 1250);
      } else {
        // Contextual Story Boss reactions per personality
        if (activeStoryBoss) {
          storyTurnCounterRef.current += 1;

          if (currentTurnPlayer === aiColor) {
            if (activeStoryBoss.specialTrait === 'loaded_dice') {
              const isSuspicious = finalD1 === finalD2 || finalD1 === 6 || finalD2 === 6;
              setMagnitSuspiciousRoll(isSuspicious && magnitFairTurnsRef.current === 0);
            } else {
              setMagnitSuspiciousRoll(false);
            }

            if (activeStoryBoss.specialTrait === 'talkative' && storyTurnCounterRef.current % 3 === 0) {
              soundManager.playBossSignatureSound('talkative');
            }

            if (finalD1 === finalD2) {
              const q = activeStoryBoss.quoteDoubles;
              setBossSpeech(q[Math.floor(Math.random() * q.length)]);
              if (activeStoryBoss.specialTrait === 'grandmaster') {
                soundManager.playBossSignatureSound('grandmaster');
              }
            } else if (Math.random() > 0.45) {
              const q = activeStoryBoss.quoteTaunts;
              setBossSpeech(q[Math.floor(Math.random() * q.length)]);
            }
          } else {
            // Player rolled
            setMagnitSuspiciousRoll(false);
            if (finalD1 === finalD2) {
              if (activeStoryBoss.specialTrait === 'nervous') {
                bossDistractedTurnsRef.current = Math.max(bossDistractedTurnsRef.current, 1);
                setBossDistractedTurns(bossDistractedTurnsRef.current);
                soundManager.playBossSignatureSound('nervous');
                setBossSpeech('Ой-ой, куш?! Тільки б вертухай не зайшов зараз...');
              } else if (activeStoryBoss.specialTrait === 'grandmaster') {
                soundManager.playBossSignatureSound('grandmaster');
                setBossSpeech('Гідний кидок, Студент. Покажи, на що здатен.');
              } else if (activeStoryBoss.quoteLosing.length > 0) {
                setBossSpeech('Ого, куш викинув! Ну-ну, подивимось куди поставиш...');
              }
            }
          }
        }
        setPhase('moving');
      }
    },
    [
      hasRolledOnce,
      board,
      offCount,
      currentTurnPlayer,
      whiteFirstTurn,
      blackFirstTurn,
      endTurn,
      activeOnlineRoom,
      activeStoryBoss,
      gameMode,
      resolvedPlayerColor,
      aiColor,
      showToast,
    ]
  );

  // AI Roll Watchdog
  useEffect(() => {
    if (activeOnlineRoom || gameMode !== 'vs_ai' || currentTurnPlayer !== aiColor || !isRolling)
      return;
    const watchdog = window.setTimeout(() => {
      if (isRolling && currentTurnPlayer === aiColor) {
        const d1 = Math.floor(Math.random() * 6) + 1;
        const d2 = Math.floor(Math.random() * 6) + 1;
        handlePhysicsDiceSettled(d1, d2);
      }
    }, 2400);
    return () => clearTimeout(watchdog);
  }, [activeOnlineRoom, gameMode, currentTurnPlayer, aiColor, isRolling, handlePhysicsDiceSettled]);

  const triggerRoll = useCallback(
    (isBot = false) => {
      if (phase !== 'rolling' || isRolling || autoEndingTurnRef.current) return;
      if (!isBot && isAIThinking) return;
      if (activeOnlineRoom && (!isMyTurnOnline || activeOnlineRoom.status !== 'playing')) return;
      setIsRolling(true);
    },
    [phase, isRolling, isAIThinking, activeOnlineRoom, isMyTurnOnline]
  );

  const handleRollDice = useCallback(() => {
    triggerRoll(false);
  }, [triggerRoll]);

  // AI Turn Execution with Realistic Difficulty Delays & Arc Flight (<=400ms) + 1.5s Highlight
  useEffect(() => {
    if (activeOnlineRoom) return;
    if (gameMode !== 'vs_ai') return;
    if (currentTurnPlayer !== aiColor) return;
    if (victoryData) return;

    // Stage 1: AI Rolling
    if (phase === 'rolling' && !isRolling && !aiTurnActiveRef.current) {
      setIsAIThinking(true);
      const rollDelay =
        aiDifficulty === 'easy'
          ? 550 + Math.random() * 250
          : aiDifficulty === 'medium'
          ? 700 + Math.random() * 350
          : 850 + Math.random() * 450;

      const rollTimer = window.setTimeout(() => {
        triggerRoll(true);
      }, rollDelay);
      aiTimeoutsRef.current.push(rollTimer);
      return () => clearTimeout(rollTimer);
    }

    // Stage 2: AI Moving
    if (phase === 'moving' && !isRolling && remainingDice.length > 0 && !aiTurnActiveRef.current) {
      aiTurnActiveRef.current = true;
      setIsAIThinking(true);

      const isAiFirstTurn = aiColor === 'white' ? whiteFirstTurn : blackFirstTurn;
      const turnState: TurnState = {
        player: aiColor,
        dice: dice.length > 0 ? dice : remainingDice,
        remainingDice: [...remainingDice],
        movesMade: [],
        headMovesCount,
        isFirstTurnOfGame: isAiFirstTurn,
      };

      const wasDistracted = bossDistractedTurnsRef.current > 0;
      const moveSequence = getAIMoveSequence(
        board,
        turnState,
        offCount,
        aiDifficulty,
        wasDistracted,
        activeStoryBoss?.specialTrait
      );

      if (wasDistracted) {
        bossDistractedTurnsRef.current = Math.max(0, bossDistractedTurnsRef.current - 1);
        setBossDistractedTurns(bossDistractedTurnsRef.current);
      }
      if (magnitFairTurnsRef.current > 0) {
        magnitFairTurnsRef.current = Math.max(0, magnitFairTurnsRef.current - 1);
        if (magnitFairTurnsRef.current === 0 && activeStoryBoss?.id === 'magnit') {
          setBossStatusLabel(null);
        } else if (activeStoryBoss?.id === 'magnit') {
          setBossStatusLabel(`Чесна гра (${magnitFairTurnsRef.current})`);
        }
      }

      if (moveSequence.length === 0) {
        showToast('У бота немає можливих ходів.', 'info');
        const noMoveTimer = window.setTimeout(() => {
          if (aiColor === 'white') setWhiteFirstTurn(false);
          else setBlackFirstTurn(false);
          setIsAIThinking(false);
          aiTurnActiveRef.current = false;
          endTurn();
        }, 1000);
        aiTimeoutsRef.current.push(noMoveTimer);
        return () => clearTimeout(noMoveTimer);
      }

      let stepIndex = 0;
      let currentB = board;
      let currentOff = offCount;
      let curRemaining = [...remainingDice];
      let curHeadCount = headMovesCount;

      const stepPauseMs =
        aiDifficulty === 'easy'
          ? 600 + Math.random() * 250
          : aiDifficulty === 'medium'
          ? 750 + Math.random() * 350
          : 900 + Math.random() * 450;

      const executeNextMove = () => {
        if (stepIndex >= moveSequence.length) {
          const finishTimer = window.setTimeout(() => {
            if (aiColor === 'white') setWhiteFirstTurn(false);
            else setBlackFirstTurn(false);
            setIsAIThinking(false);
            aiTurnActiveRef.current = false;
            endTurn();
          }, 420);
          aiTimeoutsRef.current.push(finishTimer);
          return;
        }

        const move = moveSequence[stepIndex];

        // Trigger smooth <= 340ms parabolic arc flight animation BEFORE committing checker
        setBotFlyingMove({
          from: move.from,
          to: move.to,
          player: aiColor,
          key: Date.now() + stepIndex,
        });

        const commitTimer = window.setTimeout(() => {
          setBotFlyingMove(null);

          const res = applyMove(currentB, move, aiColor, currentOff);
          currentB = res.newBoard;
          currentOff = res.newOffCount;

          const diceToDeduct = move.usedDice || [move.dieValue];
          for (const d of diceToDeduct) {
            const dieIdx = curRemaining.indexOf(d);
            if (dieIdx !== -1) curRemaining.splice(dieIdx, 1);
          }
          if (move.fromHead) curHeadCount++;

          setBoard(currentB);
          setOffCount(currentOff);
          setRemainingDice([...curRemaining]);
          setHeadMovesCount(curHeadCount);

          // Highlight start & destination points for 1.5s
          setLastBotMove({ from: move.from, to: move.to });
          if (lastBotHighlightTimerRef.current) clearTimeout(lastBotHighlightTimerRef.current);
          lastBotHighlightTimerRef.current = window.setTimeout(() => {
            setLastBotMove(null);
          }, 1500);

          if (move.to === BEAR_OFF_POINT) {
            soundManager.playBearingOff();
          } else {
            soundManager.playCheckerClack();
          }

          const victory = checkVictory(currentOff, currentB);
          if (victory) {
            aiTurnActiveRef.current = false;
            setIsAIThinking(false);
            handleVictory(victory.winner, victory.winType, victory.points);
            return;
          }

          stepIndex++;
          const nextStepTimer = window.setTimeout(executeNextMove, Math.round(stepPauseMs * 0.55));
          aiTimeoutsRef.current.push(nextStepTimer);
        }, 340);

        aiTimeoutsRef.current.push(commitTimer);
      };

      const initialThinkDelay =
        aiDifficulty === 'easy'
          ? 600 + Math.random() * 250
          : aiDifficulty === 'medium'
          ? 800 + Math.random() * 400
          : 1000 + Math.random() * 500;

      const initialTimer = window.setTimeout(executeNextMove, initialThinkDelay);
      aiTimeoutsRef.current.push(initialTimer);
      return () => clearTimeout(initialTimer);
    }
  }, [
    activeOnlineRoom,
    gameMode,
    currentTurnPlayer,
    aiColor,
    phase,
    isRolling,
    remainingDice,
    board,
    offCount,
    aiDifficulty,
    victoryData,
    dice,
    headMovesCount,
    whiteFirstTurn,
    blackFirstTurn,
    triggerRoll,
    endTurn,
    handleVictory,
    showToast,
  ]);

  // Point Selection
  const handleSelectPoint = (pointIndex: number, forceSelect: boolean = false) => {
    if (phase !== 'moving' || isAIThinking || autoEndingTurnRef.current) return;
    if (!activeOnlineRoom && gameMode === 'vs_ai' && currentTurnPlayer === aiColor) return;
    if (activeOnlineRoom && (!isMyTurnOnline || activeOnlineRoom.status !== 'playing')) return;

    if (selectedPoint === pointIndex && !forceSelect) {
      setSelectedPoint(null);
      setLegalMovesForSelected([]);
      return;
    }

    const turnState = getTurnState();
    const legalMoves = getLegalMovesForChecker(board, pointIndex, turnState, offCount);
    if (legalMoves.length > 0) {
      setSelectedPoint(pointIndex);
      setLegalMovesForSelected(legalMoves);
      soundManager.triggerHaptic('light');
    }
  };

  // Blocked Move / Invalid Click Explanation
  const handleInvalidPointAction = useCallback(
    (pointIndex: number | 'bear-off', selectedFrom: number | null) => {
      if (phase !== 'moving' || isAIThinking || autoEndingTurnRef.current) return;
      if (!activeOnlineRoom && gameMode === 'vs_ai' && currentTurnPlayer === aiColor) return;
      if (activeOnlineRoom && (!isMyTurnOnline || activeOnlineRoom.status !== 'playing')) return;

      const turnState = getTurnState();
      let reason = '';
      if (selectedFrom !== null) {
        const destIdx = pointIndex === 'bear-off' ? BEAR_OFF_POINT : pointIndex;
        reason = explainIllegalDestination(board, selectedFrom, destIdx, turnState, offCount);
      } else if (typeof pointIndex === 'number') {
        reason = explainIllegalCheckerClick(board, pointIndex, turnState, offCount);
      }

      if (reason) {
        soundManager.playError();
        soundManager.triggerHaptic('warning');
        showToast(reason, 'error');
      }
    },
    [
      phase,
      isAIThinking,
      activeOnlineRoom,
      gameMode,
      currentTurnPlayer,
      aiColor,
      isMyTurnOnline,
      getTurnState,
      board,
      offCount,
      showToast,
    ]
  );

  // Move Execution
  const handleMakeMove = (move: Move) => {
    if (phase !== 'moving' || isAIThinking || autoEndingTurnRef.current) return;
    if (activeOnlineRoom && (!isMyTurnOnline || activeOnlineRoom.status !== 'playing')) return;

    const { newBoard, newOffCount } = applyMove(board, move, currentTurnPlayer, offCount);
    setBoard(newBoard);
    setOffCount(newOffCount);

    if (move.to === BEAR_OFF_POINT) {
      soundManager.playBearingOff();
      soundManager.triggerHaptic('medium');
      bumpDailyMission('bear_15', 1);

      if (activeStoryBoss && activeStoryBoss.quoteLosing.length > 0 && Math.random() > 0.45) {
        const q = activeStoryBoss.quoteLosing;
        setBossSpeech(q[Math.floor(Math.random() * q.length)]);
      }
    } else {
      soundManager.playCheckerClack();
      soundManager.triggerHaptic('light');

      // Contextual boss reaction when player forms a strong block
      if (activeStoryBoss && Math.random() > 0.72) {
        let streak = 0;
        let has4Block = false;
        for (let i = 0; i < 24; i++) {
          if (newBoard[i].player === currentTurnPlayer && newBoard[i].count > 0) {
            streak++;
            if (streak >= 4) has4Block = true;
          } else {
            streak = 0;
          }
        }
        if (has4Block && activeStoryBoss.quoteLosing.length > 0) {
          setBossSpeech('Ого, паркан будуєш? Ну нічого, я ще перестрибну!');
        }
      }
    }

    const nextRemainingDice = [...remainingDice];
    const diceToDeduct = move.usedDice || [move.dieValue];
    for (const d of diceToDeduct) {
      const dieIdx = nextRemainingDice.indexOf(d);
      if (dieIdx !== -1) {
        nextRemainingDice.splice(dieIdx, 1);
      }
    }
    setRemainingDice(nextRemainingDice);

    const nextHeadMovesCount = move.fromHead ? headMovesCount + 1 : headMovesCount;
    setHeadMovesCount(nextHeadMovesCount);

    const victory = checkVictory(newOffCount, newBoard);
    if (victory) {
      if (activeOnlineRoom) {
        updateRoomState(activeOnlineRoom.id, {
          board: newBoard,
          offCount: newOffCount,
          remainingDice: [],
        }).catch(console.error);
      }
      handleVictory(victory.winner, victory.winType, victory.points);
      return;
    }

    let isTurnBlockedAfterMove = false;
    if (nextRemainingDice.length === 0) {
      if (currentTurnPlayer === 'white') setWhiteFirstTurn(false);
      else setBlackFirstTurn(false);
      endTurn();
    } else {
      const nextTurnState: TurnState = {
        player: currentTurnPlayer,
        dice,
        remainingDice: nextRemainingDice,
        movesMade: [],
        headMovesCount: nextHeadMovesCount,
        isFirstTurnOfGame: currentTurnPlayer === 'white' ? whiteFirstTurn : blackFirstTurn,
      };

      const remainingLegalMoves = getAllLegalMoves(newBoard, nextTurnState, newOffCount);
      if (remainingLegalMoves.length === 0) {
        isTurnBlockedAfterMove = true;
        autoEndingTurnRef.current = true;
        setSelectedPoint(null);
        setLegalMovesForSelected([]);
        setSelectablePoints([]);
        showToast('Більше немає доступних ходів. Хід переходить супернику.', 'info');
        soundManager.triggerHaptic('warning');
        window.setTimeout(() => {
          if (currentTurnPlayer === 'white') setWhiteFirstTurn(false);
          else setBlackFirstTurn(false);
          endTurn();
        }, 1250);
      } else {
        setSelectedPoint(null);
        setLegalMovesForSelected([]);
      }
    }

    if (activeOnlineRoom) {
      const isFinishedTurn = nextRemainingDice.length === 0;
      const nextPlayer = isFinishedTurn
        ? currentTurnPlayer === 'white'
          ? 'black'
          : 'white'
        : currentTurnPlayer;

      updateRoomState(activeOnlineRoom.id, {
        board: newBoard,
        offCount: newOffCount,
        remainingDice: isTurnBlockedAfterMove ? [] : nextRemainingDice,
        headMovesCount: isFinishedTurn ? 0 : nextHeadMovesCount,
        turn: nextPlayer,
        phase: isFinishedTurn ? 'rolling' : 'moving',
        dice: isFinishedTurn ? [] : dice,
        whiteFirstTurn: currentTurnPlayer === 'white' && isFinishedTurn ? false : whiteFirstTurn,
        blackFirstTurn: currentTurnPlayer === 'black' && isFinishedTurn ? false : blackFirstTurn,
      }).catch(console.error);
    }
  };

  // Undo (local only)
  const handleUndoMove = () => {
    if (!turnSnapshot || isAIThinking || activeOnlineRoom) return;
    setBoard(turnSnapshot.board.map(p => ({ ...p })));
    setOffCount({ ...turnSnapshot.offCount });
    setRemainingDice([...turnSnapshot.dice]);
    setHeadMovesCount(0);
    setSelectedPoint(null);
    setLegalMovesForSelected([]);
    soundManager.triggerHaptic('light');
    showToast('Хід скасовано', 'info');
  };

  // Reset / Start Game
  const handleStartNewGame = useCallback(
    (explicitSide?: PlayerColor, overrideMode?: GameMode, keepStory = false) => {
      clearAllAiTimeouts();
      aiTurnActiveRef.current = false;
      autoEndingTurnRef.current = false;
      prevRoomStatusRef.current = null;
      setActiveOnlineRoom(null);
      if (!keepStory) setActiveStoryBoss(null);
      setBoard(getInitialBoard());
      setOffCount({ white: 0, black: 0 });
      setCurrentTurnPlayer('white');
      setPhase('rolling');
      setDice([]);
      setRemainingDice([]);
      setSelectedPoint(null);
      setLegalMovesForSelected([]);
      setSelectablePoints([]);
      setWhiteFirstTurn(true);
      setBlackFirstTurn(true);
      setHeadMovesCount(0);
      setTurnSnapshot(null);
      setIsAIThinking(false);
      setIsRolling(false);
      setVictoryData(null);
      setBotFlyingMove(null);
      setLastBotMove(null);
      bossDistractedTurnsRef.current = 0;
      setBossDistractedTurns(0);
      setBossSpecialUsedInMatch(false);
      setMagnitSuspiciousRoll(false);
      setBossStatusLabel(null);
      magnitFairTurnsRef.current = 0;
      kumBribedRef.current = false;
      kumRerollUsedRef.current = false;
      storyTurnCounterRef.current = 0;
      accumulatedSecondsRef.current = 0;
      matchStartTimeRef.current = Date.now();
      clearSavedMatch();

      nextChansonTrack();

      const targetMode = overrideMode || gameMode;
      if (targetMode === 'vs_ai') {
        const side =
          explicitSide ||
          (playerSideChoice === 'random'
            ? Math.random() < 0.5
              ? 'white'
              : 'black'
            : playerSideChoice);
        setResolvedPlayerColor(side);
      }
    },
    [clearAllAiTimeouts, clearSavedMatch, gameMode, playerSideChoice]
  );

  // Story Level Start
  const handleStartStoryLevel = (boss: StoryBoss) => {
    setActiveStoryBoss(boss);
    setBossSpeech(boss.quoteIntro);
    setAiDifficulty(boss.difficulty);
    setGameMode('vs_ai');
    setPlayerSideChoice('white');
    setResolvedPlayerColor('white');
    setIsStoryModalOpen(false);

    setThemeId(boss.boardThemeId);
    setDiceSkinId(boss.diceSkinId);
    try {
      localStorage.setItem('nardi_theme_v1', boss.boardThemeId);
      localStorage.setItem('nardi_dice_skin_v1', boss.diceSkinId);
    } catch {}

    if (!soundManager.isChansonPlaying) {
      soundManager.startChansonMusic();
      setMusicEnabled(true);
    }

    handleStartNewGame('white', 'vs_ai', true);
    soundManager.playBossSignatureSound(boss.specialTrait);
    showToast(`Партія проти: ${boss.name} «${boss.nickname}» (${boss.mechanicTitle})`, 'info');
  };

  // Story Taunts with Boss-Specific Personality Reactions
  const handleStoryTaunt = (action: 'cough' | 'table_knock' | 'phrase') => {
    if (!activeStoryBoss) return;
    const trait = activeStoryBoss.specialTrait;

    if (action === 'phrase') {
      const reactions = activeStoryBoss.quoteTaunts;
      setBossSpeech(reactions[Math.floor(Math.random() * reactions.length)]);
      return;
    }

    // Grandmaster is immune to cheap provocations
    if (trait === 'grandmaster') {
      setBossSpeech('Пустий шум, Студент. Тут говорять шашки на дошці.');
      showToast('Льончик не піддається на дешеві провокації!', 'info');
      return;
    }

    // Academic (Дід Махорка) ignores coughing, only respects firm table knocks
    if (trait === 'academic' && action === 'cough') {
      setBossSpeech('Мене кашлем не візьмеш, синку. Я й не таке в санчастині чув.');
      showToast('Дід Махорка не реагує на кашель — спробуй стук по столу (✊)!', 'info');
      return;
    }

    // Nervous (Сєня Шпрот) panics for 2 turns!
    const turns = trait === 'nervous' ? 2 : 1;
    bossDistractedTurnsRef.current = Math.max(bossDistractedTurnsRef.current, turns);
    setBossDistractedTurns(bossDistractedTurnsRef.current);

    if (action === 'cough') {
      const reactions =
        trait === 'nervous'
          ? ['Ой! Тихіше, вертухай почує! Все, збився я...']
          : [
              'Чого кашляєш? Збив мені думку, грай давай!',
              'Кашляй у рукав, Студент, не заважай рахувати!',
              'Ох і шумний ти... зараз подумаю.',
            ];
      setBossSpeech(reactions[Math.floor(Math.random() * reactions.length)]);
      showToast(`Кашель збив фокус боса на ${turns} ${turns === 2 ? 'ходи' : 'хід'}!`, 'success');
    } else {
      const reactions =
        trait === 'nervous'
          ? ['Не гримай по столу! Зараз шмон налетить!']
          : [
              'Не стукай по столу! Рука аж здригнулася...',
              'Та не гони, зараз походжу!',
              'Ой, ти мене з панталику збив своїм стукотом!',
            ];
      setBossSpeech(reactions[Math.floor(Math.random() * reactions.length)]);
      showToast(`Стукіт збив концентрацію боса на ${turns} ${turns === 2 ? 'ходи' : 'хід'}!`, 'success');
    }
  };

  // Unique Special Actions per Story Boss
  const handleBossSpecialAction = (action: BossSpecialAction) => {
    if (!activeStoryBoss) return;

    if (action === 'shush_svistok') {
      setBossSpecialUsedInMatch(true);
      bossDistractedTurnsRef.current = Math.max(bossDistractedTurnsRef.current, 1);
      setBossDistractedTurns(bossDistractedTurnsRef.current);
      setBossSpeech('Тю, та чого ти зразу цитькаєш?! Мовчу вже...');
      setStoryProgress(prev => ({
        ...prev,
        inventory: { ...prev.inventory, reputation: prev.inventory.reputation + 5 },
      }));
      showToast('Вася замовк! +5 авторитету та фокус збито.', 'success');
    } else if (action === 'saw_parkan') {
      setBossSpecialUsedInMatch(true);
      bossDistractedTurnsRef.current = Math.max(bossDistractedTurnsRef.current, 2);
      setBossDistractedTurns(bossDistractedTurnsRef.current);
      setBossSpeech('Ти що, мої плани з пилорами поцупив?! Де моя стіна...');
      setBossStatusLabel('Стіну підпиляно');
      showToast('Ритм Гріші збито на 2 ходи!', 'success');
    } else if (action === 'accuse_magnit') {
      const isDouble = dice.length === 4;
      const hasSix = dice.includes(6);
      if (magnitSuspiciousRoll || isDouble || hasSix) {
        setMagnitSuspiciousRoll(false);
        magnitFairTurnsRef.current = 3;
        bossDistractedTurnsRef.current = Math.max(bossDistractedTurnsRef.current, 1);
        setBossDistractedTurns(bossDistractedTurnsRef.current);
        setBossStatusLabel('Чесна гра (3)');
        setBossSpeech('Ти що, під зап’ястя підглядав?! Твоя взяла, граю чисто...');
        setStoryProgress(prev => ({
          ...prev,
          inventory: { ...prev.inventory, reputation: prev.inventory.reputation + 40 },
        }));
        showToast('Вдала пред’ява! +40 ⭐, Русік грає без магніту 3 ходи!', 'success');
      } else {
        setBossSpeech('Ти на кого бочку котиш?! Костяшки чисті, фільтруй базар!');
        setStoryProgress(prev => ({
          ...prev,
          inventory: {
            ...prev.inventory,
            reputation: Math.max(0, prev.inventory.reputation - 15),
          },
        }));
        showToast('Помилкова пред’ява: -15 ⭐ авторитету', 'error');
      }
    } else if (action === 'bribe_kum') {
      if (storyProgress.inventory.cigarettes < 2) {
        showToast('Не вистачає цигарок для хабаря (потрібно 2 🚬)!', 'error');
        return;
      }
      setBossSpecialUsedInMatch(true);
      kumBribedRef.current = true;
      bossDistractedTurnsRef.current = Math.max(bossDistractedTurnsRef.current, 2);
      setBossDistractedTurns(bossDistractedTurnsRef.current);
      setBossStatusLabel('Без бєспрєдєлу');
      setBossSpeech('Ну ладно, Студент, нормальний підхід. Без «ребра» сьогодні.');
      setStoryProgress(prev => ({
        ...prev,
        inventory: { ...prev.inventory, cigarettes: prev.inventory.cigarettes - 2 },
      }));
      showToast('Хабар прийнято (-2 🚬): Кум не перекидатиме костяшки й збився на 2 ходи!', 'success');
    } else if (action === 'beads_grosmeister') {
      setBossSpecialUsedInMatch(true);
      const bonus = storyProgress.inventory.activePerks.eboniteBeads ? 25 : 15;
      setBossSpeech('Красиво крутиш, Студент. Бачу, школу пройшов гідну.');
      setBossStatusLabel('Повага Смотрящого');
      setStoryProgress(prev => ({
        ...prev,
        inventory: { ...prev.inventory, reputation: prev.inventory.reputation + bonus },
      }));
      showToast(`Льончик оцінив повагу: +${bonus} ⭐ авторитету!`, 'success');
    }
  };

  // Story Boss Loaded-Dice Roll Hook (Magnit only, when uncaught)
  const getStoryBossOverrideRoll = useCallback((): [number, number] | null => {
    if (
      activeStoryBoss?.specialTrait === 'loaded_dice' &&
      currentTurnPlayer === aiColor &&
      magnitFairTurnsRef.current === 0 &&
      Math.random() < 0.28
    ) {
      const d1 = Math.random() < 0.5 ? 6 : rollFairDie();
      const d2 = Math.random() < 0.45 ? d1 : 6;
      soundManager.playBossSignatureSound('loaded_dice');
      return [d1, d2];
    }
    return null;
  }, [activeStoryBoss, currentTurnPlayer, aiColor]);

  // Lucky Die Reroll Perk (Story mode, once per perk purchase)
  const handleLuckyReroll = useCallback(() => {
    if (
      !activeStoryBoss ||
      storyProgress.inventory.activePerks.luckyRerollUsed ||
      phase !== 'moving' ||
      remainingDice.length !== dice.length ||
      isRolling ||
      isAIThinking
    ) {
      return;
    }

    setStoryProgress(prev => ({
      ...prev,
      inventory: {
        ...prev.inventory,
        activePerks: { ...prev.inventory.activePerks, luckyRerollUsed: true },
      },
    }));
    setDice([]);
    setRemainingDice([]);
    setTurnSnapshot(null);
    setSelectedPoint(null);
    setLegalMovesForSelected([]);
    setPhase('rolling');
    showToast('Фартова костяшка активована — кидайте знову!', 'success');
    window.setTimeout(() => {
      setIsRolling(true);
    }, 60);
  }, [activeStoryBoss, storyProgress.inventory.activePerks.luckyRerollUsed, phase, remainingDice.length, dice.length, isRolling, isAIThinking, showToast]);

  const handleBuyStoryItem = (itemType: 'chifir' | 'lucky_die' | 'ebonite_beads') => {
    setStoryProgress(prev => {
      const inv = { ...prev.inventory };
      const perks = { ...inv.activePerks };
      if (itemType === 'chifir' && inv.tea >= 4) {
        inv.tea -= 4;
        perks.chifirFocus = true;
        soundManager.playVictory();
        showToast('Чифір заварено! Концентрація активована.', 'success');
      } else if (itemType === 'lucky_die' && inv.cigarettes >= 6) {
        inv.cigarettes -= 6;
        perks.luckyRerollUsed = false;
        soundManager.playDiceRoll();
        showToast('Фартову костяшку куплено!', 'success');
      } else if (itemType === 'ebonite_beads' && inv.cigarettes >= 10) {
        inv.cigarettes -= 10;
        perks.eboniteBeads = true;
        soundManager.playCheckerClack();
        showToast('Ебонітові чотки одягнено (+50% авторитету)!', 'success');
      }
      return { ...prev, inventory: { ...inv, activePerks: perks } };
    });
  };

  const handleResign = () => {
    if (phase === 'game_over') return;
    const loserColor: PlayerColor =
      activeOnlineRoom && myOnlineColor
        ? myOnlineColor
        : gameMode === 'vs_ai'
        ? resolvedPlayerColor
        : currentTurnPlayer;
    const winnerColor: PlayerColor = loserColor === 'white' ? 'black' : 'white';
    handleVictory(winnerColor, 'oin', 1);
  };

  const handleLeaveOnlineRoom = useCallback(async () => {
    const roomToLeave = activeOnlineRoom;
    if (roomToLeave && roomToLeave.status !== 'finished') {
      await leaveOrAbandonRoom(roomToLeave.id);
    }
    setIsLobbyOpen(false);
    handleStartNewGame();
  }, [activeOnlineRoom, handleStartNewGame]);

  const handleQuickOnlineMatch = async () => {
    if (!currentUser) {
      setIsAuthOpen(true);
      showToast('Для онлайн-гри увійдіть або створіть профіль.', 'info');
      return;
    }
    showToast('Шукаємо опонента онлайн...', 'info');
    try {
      const room = await quickRandomMatch(currentUser, true);
      enterOnlineRoom(room);
      if (room.status === 'waiting') {
        setIsLobbyOpen(true);
        showToast(`Створено кімнату: ${room.code}. Очікуємо суперника...`, 'success');
      } else {
        showToast(`Суперника знайдено! Гра проти ${room.hostName}.`, 'success');
      }
    } catch (err) {
      console.error('Quick match error:', err);
      showToast('Помилка пошуку. Спробуйте через меню друзів або код.', 'error');
    }
  };

  const handleToggleMusic = () => {
    const next = toggleChansonMusic();
    setMusicEnabled(next);
  };

  const handleSelectTheme = (tId: ThemeId) => {
    setThemeId(tId);
    try {
      localStorage.setItem('nardi_theme_v1', tId);
    } catch {}
  };

  const handleSelectDiceSkin = (sId: DiceSkinId) => {
    setDiceSkinId(sId);
    try {
      localStorage.setItem('nardi_dice_skin_v1', sId);
    } catch {}
  };

  const handleUnlockThemeWithTea = (tId: ThemeId, cost: number) => {
    if (storyProgress.inventory.tea < cost) {
      showToast('Недостатньо чаю для цієї дошки!', 'error');
      return;
    }
    setStoryProgress(prev => ({
      ...prev,
      inventory: { ...prev.inventory, tea: prev.inventory.tea - cost },
    }));
    setUnlockedThemes(prev => {
      const next = Array.from(new Set([...prev, tId]));
      if (next.length >= 3) unlockAchievements(['collector_3']);
      try {
        localStorage.setItem('nardi_unlocked_themes_v1', JSON.stringify(next));
      } catch {}
      return next;
    });
    setThemeId(tId);
    try {
      localStorage.setItem('nardi_theme_v1', tId);
    } catch {}
    soundManager.playVictory();
    showToast(`Дошку «${THEMES[tId].name}» придбано!`, 'success');
  };

  const handleUnlockDiceSkinWithTea = (sId: DiceSkinId, cost: number) => {
    if (storyProgress.inventory.tea < cost) {
      showToast('Недостатньо чаю для цих костяшок!', 'error');
      return;
    }
    setStoryProgress(prev => ({
      ...prev,
      inventory: { ...prev.inventory, tea: prev.inventory.tea - cost },
    }));
    setUnlockedDiceSkins(prev => {
      const next = Array.from(new Set([...prev, sId]));
      try {
        localStorage.setItem('nardi_unlocked_skins_v1', JSON.stringify(next));
      } catch {}
      return next;
    });
    setDiceSkinId(sId);
    try {
      localStorage.setItem('nardi_dice_skin_v1', sId);
    } catch {}
    soundManager.playVictory();
    showToast(`Костяшки «${DICE_SKINS[sId].name}» придбано!`, 'success');
  };

  const handleResetStats = () => {
    setStats(defaultStats);
    try {
      localStorage.removeItem(STATS_STORAGE_KEY);
    } catch {}
    showToast('Статистику скинуто', 'info');
  };

  // Friend actions
  const handleInviteFriend = async (friend: UserProfile) => {
    if (!currentUser) return;
    try {
      const room = await createGameRoom(currentUser, true);
      await sendGameInvite(currentUser, friend, room.id, room.code);
      enterOnlineRoom(room);
      setIsFriendsOpen(false);
      showToast(`Запрошення надіслано ${friend.displayName || friend.nickname}`, 'success');
      setIsLobbyOpen(true);
    } catch (err) {
      console.error(err);
      showToast('Не вдалося надіслати запрошення.', 'error');
    }
  };

  const handleOnlineRematch = async () => {
    if (!currentUser || !activeOnlineRoom) {
      handleStartNewGame(
        gameMode === 'vs_ai' ? resolvedPlayerColor : undefined,
        gameMode,
        Boolean(activeStoryBoss)
      );
      return;
    }

    const opponentUid =
      activeOnlineRoom.hostId === currentUser.uid
        ? activeOnlineRoom.guestId
        : activeOnlineRoom.hostId;

    try {
      const room = await createGameRoom(currentUser, activeOnlineRoom.isRanked);
      enterOnlineRoom(room);
      if (opponentUid) {
        const oppProfile = await getUserProfile(opponentUid);
        if (oppProfile) {
          await sendGameInvite(currentUser, oppProfile, room.id, room.code);
          showToast(`Нову кімнату ${room.code} створено! Запрошення надіслано супернику.`, 'success');
        }
      }
      setIsLobbyOpen(true);
    } catch (err) {
      console.error('Rematch error:', err);
      showToast('Не вдалося створити реванш. Спробуйте через Друзів.', 'error');
    }
  };

  const handleAcceptInvite = async (invite: GameInvite) => {
    if (!currentUser) return;
    try {
      const room = await joinGameRoomByCode(invite.gameCode, currentUser);
      await respondToInvite(invite.id, true);
      enterOnlineRoom(room);
      setIncomingInvite(null);
      setIsFriendsOpen(false);
      setIsLobbyOpen(false);
      setIsNewGameOpen(false);
      setIsMainMenuOpen(false);
      showToast(`Ви приєдналися до гри проти ${invite.fromName}!`, 'success');
    } catch (err) {
      console.error('Failed to accept invite:', err);
      await respondToInvite(invite.id, false).catch(() => {});
      showToast('Кімнату вже зайнято або термін запрошення вичерпано.', 'error');
      setIncomingInvite(null);
    }
  };

  const handleDeclineInvite = async (invite: GameInvite) => {
    try {
      await respondToInvite(invite.id, false);
    } catch {}
    setIncomingInvite(null);
  };

  return (
    <div className="min-h-[100dvh] w-full max-w-full overflow-x-hidden bg-stone-950 text-stone-100 flex flex-col justify-between py-1 px-1 sm:px-3 relative">
      {/* Floating Auto-Dismiss Toast (Never shifts board) */}
      {toast && (
        <div
          className={`fixed top-14 left-1/2 -translate-x-1/2 z-[60] pointer-events-none w-[92%] max-w-md px-3.5 py-2.5 rounded-xl border shadow-2xl backdrop-blur-md text-xs sm:text-sm font-semibold text-center animate-fade-in ${
            toast.type === 'error'
              ? 'bg-red-950/95 border-red-500/70 text-red-100'
              : toast.type === 'success'
              ? 'bg-emerald-950/95 border-emerald-500/70 text-emerald-100'
              : 'bg-stone-900/95 border-amber-500/60 text-amber-100'
          }`}
        >
          {toast.text}
        </div>
      )}

      {/* Top Header */}
      <Header
        soundEnabled={soundEnabled}
        musicEnabled={musicEnabled}
        onToggleSound={() => setSoundEnabled(prev => !prev)}
        onToggleMusic={handleToggleMusic}
        onNewGameSheet={() => setIsNewGameOpen(true)}
        onOpenStory={() => setIsStoryModalOpen(true)}
        onOpenMainMenu={() => setIsMainMenuOpen(true)}
        onOpenPause={() => setIsPauseOpen(true)}
        activeOnlineRoomCode={activeOnlineRoom?.code}
      />

      {/* Main Playing Area: Maximum Room for Board */}
      <main className="w-full max-w-4xl mx-auto flex-1 flex flex-col justify-center items-center py-0.5 sm:py-1.5 gap-1.5 overflow-x-hidden">
        {/* Compact Story Opponent Strip */}
        {activeStoryBoss && (
          <InGameStoryPanel
            boss={activeStoryBoss}
            inventory={storyProgress.inventory}
            onTaunt={handleStoryTaunt}
            onBossSpecialAction={handleBossSpecialAction}
            bossSpeech={bossSpeech}
            isAIThinking={isAIThinking}
            distractedTurns={bossDistractedTurns}
            bossStatusLabel={bossStatusLabel}
            highlightMagnitCatch={magnitSuspiciousRoll}
            specialUsedInMatch={bossSpecialUsedInMatch}
          />
        )}

        {/* Compact Online Room Strip */}
        {activeOnlineRoom && (
          <div className="w-full flex items-center justify-between px-3 py-1.5 rounded-xl bg-stone-900/90 border border-amber-600/40 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                  activeOnlineRoom.status === 'waiting'
                    ? 'bg-amber-400 animate-pulse'
                    : 'bg-emerald-400 animate-ping'
                }`}
              />
              <span className="font-semibold text-amber-100 truncate">
                {activeOnlineRoom.hostName} (Білі) vs{' '}
                {activeOnlineRoom.guestName || 'Очікування...'} (Чорні)
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {activeOnlineRoom.status === 'waiting' && (
                <button
                  type="button"
                  onClick={() => setIsLobbyOpen(true)}
                  className="min-h-[32px] px-2.5 rounded-lg bg-amber-600/30 hover:bg-amber-600/50 border border-amber-500/40 text-amber-200 font-mono font-bold cursor-pointer"
                >
                  {activeOnlineRoom.code}
                </button>
              )}
              {activeOnlineRoom.status !== 'waiting' && (
                <span className="font-mono text-amber-300 font-bold">{activeOnlineRoom.code}</span>
              )}
              <button
                type="button"
                onClick={handleLeaveOnlineRoom}
                className="min-h-[32px] px-2.5 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs font-bold transition-colors cursor-pointer"
              >
                Вийти
              </button>
            </div>
          </div>
        )}

        {/* Long Backgammon Board */}
        <Board
          board={board}
          currentTurnPlayer={currentTurnPlayer}
          phase={phase}
          dice={dice}
          remainingDice={remainingDice}
          isRolling={isRolling}
          isAIThinking={isAIThinking}
          canHumanRoll={
            activeOnlineRoom
              ? isMyTurnOnline && activeOnlineRoom.status === 'playing' && !autoEndingTurnRef.current
              : (gameMode !== 'vs_ai' || currentTurnPlayer !== aiColor) && !autoEndingTurnRef.current
          }
          selectedPoint={selectedPoint}
          legalMovesForSelected={legalMovesForSelected}
          selectablePoints={selectablePoints}
          offCount={offCount}
          theme={THEMES[themeId]}
          diceSkin={DICE_SKINS[diceSkinId]}
          showMoveHints={showMoveHints}
          lastBotMove={lastBotMove}
          botFlyingMove={botFlyingMove}
          liveOpponentDrag={activeOnlineRoom?.liveDrag}
          overrideRoll={getStoryBossOverrideRoll}
          onLiveDrag={handleLiveDrag}
          onSelectPoint={handleSelectPoint}
          onMakeMove={handleMakeMove}
          onInvalidPointAction={handleInvalidPointAction}
          onRollStart={() => setIsRolling(true)}
          onPhysicsRoll={handlePhysicsDiceSettled}
          onDieClick={() => {}}
        />

        {/* Minimal In-Match HUD + Fixed Dice Tray */}
        <GameControls
          currentTurnPlayer={currentTurnPlayer}
          phase={phase}
          gameMode={activeOnlineRoom ? 'pass_and_play' : gameMode}
          isOnline={Boolean(activeOnlineRoom)}
          isMyTurnOnline={isMyTurnOnline}
          isWaitingOnlineGuest={Boolean(activeOnlineRoom && activeOnlineRoom.status === 'waiting')}
          isAIThinking={isAIThinking}
          isRolling={isRolling}
          dice={dice}
          remainingDice={remainingDice}
          diceSkin={DICE_SKINS[diceSkinId]}
          canUndo={Boolean(!activeOnlineRoom && turnSnapshot && remainingDice.length < dice.length)}
          canLuckyReroll={Boolean(
            activeStoryBoss &&
              !storyProgress.inventory.activePerks.luckyRerollUsed &&
              dice.length > 0 &&
              remainingDice.length === dice.length
          )}
          playerSideChoice={playerSideChoice}
          resolvedPlayerColor={resolvedPlayerColor}
          hasRolledOnce={hasRolledOnce}
          onRollDice={handleRollDice}
          onUndoMove={handleUndoMove}
          onLuckyReroll={handleLuckyReroll}
          onOpenMainMenu={() => setIsMainMenuOpen(true)}
        />
      </main>

      {/* Lazy-loaded Modals & Sheets */}
      <Suspense fallback={null}>
        {isMainMenuOpen && (
          <MainMenuModal
            isOpen={isMainMenuOpen}
            onClose={() => setIsMainMenuOpen(false)}
            hasSavedMatch={hasSavedMatch}
            onContinueGame={handleContinueSavedMatch}
            onOpenNewGame={() => setIsNewGameOpen(true)}
            currentUser={currentUser}
            onOpenAuth={() => setIsAuthOpen(true)}
            onLogout={handleLogout}
            onOpenStory={() => setIsStoryModalOpen(true)}
            onOpenWardrobe={() => setIsThemesOpen(true)}
            onOpenFriends={() => {
              if (!currentUser) setIsAuthOpen(true);
              else setIsFriendsOpen(true);
            }}
            onOpenStats={() => setIsStatsOpen(true)}
            onOpenRules={() => setIsRulesOpen(true)}
            onOpenSettings={() => setIsSettingsOpen(true)}
            onStartTutorial={() => setIsTutorialOpen(true)}
            onOpenMissions={() => setIsMissionsOpen(true)}
            dailyBonusAvailable={!dailyState.bonusClaimed}
            onQuickOnlineMatch={handleQuickOnlineMatch}
          />
        )}

        {isNewGameOpen && (
          <NewGameModal
            isOpen={isNewGameOpen}
            onClose={() => setIsNewGameOpen(false)}
            gameMode={gameMode}
            aiDifficulty={aiDifficulty}
            playerSideChoice={playerSideChoice}
            onStartLocalGame={(mode, diff, side) => {
              setGameMode(mode);
              setAiDifficulty(diff);
              setPlayerSideChoice(side);
              const resolved =
                side === 'random' ? (Math.random() < 0.5 ? 'white' : 'black') : side;
              handleStartNewGame(resolved, mode, false);
              showToast(
                mode === 'pass_and_play'
                  ? 'Розпочато гру удвох на одному екрані'
                  : `Нова партія проти Бота (${resolved === 'white' ? 'Білі' : 'Чорні'})`,
                'info'
              );
            }}
            onQuickOnlineMatch={handleQuickOnlineMatch}
            onOpenFriends={() => {
              if (!currentUser) setIsAuthOpen(true);
              else setIsFriendsOpen(true);
            }}
          />
        )}

        {isSettingsOpen && (
          <SettingsModal
            isOpen={isSettingsOpen}
            onClose={() => setIsSettingsOpen(false)}
            soundEnabled={soundEnabled}
            onToggleSound={() => setSoundEnabled(prev => !prev)}
            ambientEnabled={ambientEnabled}
            onToggleAmbient={() => setAmbientEnabled(prev => !prev)}
            volume={volume}
            onChangeVolume={setVolume}
            hapticsEnabled={hapticsEnabled}
            onToggleHaptics={() => setHapticsEnabled(prev => !prev)}
            showMoveHints={showMoveHints}
            onToggleMoveHints={() => setShowMoveHints(prev => !prev)}
            musicEnabled={musicEnabled}
            onToggleMusic={handleToggleMusic}
          />
        )}

        {isPauseOpen && (
          <PauseModal
            isOpen={isPauseOpen}
            onClose={() => setIsPauseOpen(false)}
            onOpenSettings={() => setIsSettingsOpen(true)}
            onOpenRules={() => setIsRulesOpen(true)}
            onStartTutorial={() => setIsTutorialOpen(true)}
            onResign={handleResign}
            onGoToMenu={() => setIsMainMenuOpen(true)}
            canResign={phase !== 'game_over'}
          />
        )}

        {isTutorialOpen && (
          <TutorialOverlay
            isOpen={isTutorialOpen}
            onClose={() => setIsTutorialOpen(false)}
          />
        )}

        {isMissionsOpen && (
          <MissionsModal
            isOpen={isMissionsOpen}
            onClose={() => setIsMissionsOpen(false)}
            dailyBonusAvailable={!dailyState.bonusClaimed}
            onClaimDailyBonus={handleClaimDailyBonus}
            missions={dailyState.missions}
            onClaimMission={handleClaimMission}
            achievements={achievements}
            inventoryTea={storyProgress.inventory.tea}
          />
        )}

        {isStoryModalOpen && (
          <StoryModal
            isOpen={isStoryModalOpen}
            onClose={() => setIsStoryModalOpen(false)}
            progress={storyProgress}
            onStartLevel={handleStartStoryLevel}
            onBuyItem={handleBuyStoryItem}
          />
        )}

        {isThemesOpen && (
          <ThemeSelectorModal
            isOpen={isThemesOpen}
            activeThemeId={themeId}
            activeDiceSkinId={diceSkinId}
            unlockedThemes={unlockedThemes}
            unlockedDiceSkins={unlockedDiceSkins}
            inventoryTea={storyProgress.inventory.tea}
            currentStoryLevel={storyProgress.currentLevel}
            onSelectTheme={handleSelectTheme}
            onSelectDiceSkin={handleSelectDiceSkin}
            onUnlockThemeWithTea={handleUnlockThemeWithTea}
            onUnlockDiceSkinWithTea={handleUnlockDiceSkinWithTea}
            onClose={() => setIsThemesOpen(false)}
          />
        )}

        {isRulesOpen && (
          <RulesModal
            isOpen={isRulesOpen}
            onClose={() => setIsRulesOpen(false)}
            onStartTutorial={() => setIsTutorialOpen(true)}
          />
        )}

        {isStatsOpen && (
          <StatsModal
            isOpen={isStatsOpen}
            stats={stats}
            onResetStats={handleResetStats}
            onClose={() => setIsStatsOpen(false)}
          />
        )}

        {isAuthOpen && (
          <AuthModal
            isOpen={isAuthOpen}
            onClose={() => setIsAuthOpen(false)}
            onAuthenticated={profile => {
              setCurrentUser(profile);
            }}
          />
        )}

        {currentUser && isFriendsOpen && (
          <FriendsModal
            isOpen={isFriendsOpen}
            onClose={() => setIsFriendsOpen(false)}
            currentUser={currentUser}
            onUserUpdated={updated => {
              setCurrentUser(updated);
              try {
                localStorage.setItem('nardi_user_profile', JSON.stringify(updated));
              } catch {}
            }}
            onInviteFriend={handleInviteFriend}
            onOpenChat={friend => {
              setIsFriendsOpen(false);
              setActiveChatFriend(friend);
            }}
          />
        )}

        {currentUser && activeChatFriend && (
          <ChatModal
            isOpen={Boolean(activeChatFriend)}
            onClose={() => setActiveChatFriend(null)}
            currentUser={currentUser}
            friend={activeChatFriend}
          />
        )}

        {currentUser && isLobbyOpen && (
          <LobbyModal
            isOpen={isLobbyOpen}
            onClose={() => setIsLobbyOpen(false)}
            currentUser={currentUser}
            activeRoom={activeOnlineRoom}
            onCancelWaitingRoom={handleLeaveOnlineRoom}
            onJoinRoom={room => {
              enterOnlineRoom(room);
              if (room.status === 'playing') {
                setIsLobbyOpen(false);
              }
              showToast(
                room.status === 'waiting'
                  ? `Кімнату створено! Код: ${room.code}`
                  : `Ви приєдналися до кімнати ${room.code}!`,
                'success'
              );
            }}
          />
        )}

        {incomingInvite && (
          <IncomingInviteModal
            invite={incomingInvite}
            onAccept={handleAcceptInvite}
            onDecline={handleDeclineInvite}
          />
        )}

        {victoryData && (
          <VictoryModal
            isOpen={Boolean(victoryData)}
            winner={victoryData.winner}
            winType={victoryData.winType}
            points={victoryData.points}
            matchScore={matchScore}
            gameMode={activeOnlineRoom ? 'pass_and_play' : gameMode}
            isPlayerWinner={victoryData.isPlayerWinner}
            bossReward={victoryData.bossReward}
            durationSeconds={victoryData.durationSeconds}
            onPlayAgain={handleOnlineRematch}
            onMainMenu={() => setIsMainMenuOpen(true)}
            onClose={() => setVictoryData(null)}
          />
        )}
      </Suspense>
    </div>
  );
}
