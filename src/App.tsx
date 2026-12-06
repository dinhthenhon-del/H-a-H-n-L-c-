import React, { useState, useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Compass,
  BookOpen,
  Users,
  Sword,
  Sparkles,
  X,
  ArrowUpRight,
  Volume2,
  VolumeX,
  Film,
  Database,
  Crown,
  Maximize2,
  Minimize2,
  Power,
  FolderOpen,
} from 'lucide-react';
import {
  Retainer,
  ExpPill,
  FormationSlot,
  MapNPC,
  RumorType,
  LevelUpRewardTier,
  ElementType,
  Skill,
} from './types/game';
import {
  INITIAL_RETAINERS,
  INITIAL_EXP_PILLS,
  INITIAL_FORMATION_SLOTS,
  MAP_NPCS,
  INITIAL_LEVEL_REWARDS,
  calculateRetainerStats,
} from './data/mockData';
import { ExplorationMapView } from './components/ExplorationMapView';
import { RetainerCodexModal } from './components/RetainerCodexModal';
import { CharacterDetailView } from './components/CharacterDetailView';
import { SquadFormationView } from './components/SquadFormationView';
import { SemiManualCombatView } from './components/SemiManualCombatView';
import { DestinyCreationModal } from './components/DestinyCreationModal';
import { OriginalArchiveDrawer } from './components/OriginalArchiveDrawer';
import { FictionalCreatorModal } from './components/FictionalCreatorModal';
import { soundManager } from './utils/soundManager';

type MainScreen = 'explore' | 'squad' | 'detail' | 'combat';

const CUSTOM_RETAINERS_STORAGE_KEY = 'cung_dinh_custom_fictional_retainers_v1';
const PROGRESS_STORAGE_KEY = 'hoa_hon_luc_progress_v1';

interface SavedProgressSnapshot {
  playerGold?: number;
  playerSilver?: number;
  rumorTickets?: number;
  formationSlots?: FormationSlot[];
  expPills?: ExpPill[];
  levelRewards?: LevelUpRewardTier[];
  retainersProgress?: Record<
    string,
    { owned?: boolean; level?: number; exp?: number; maxExp?: number; fragments?: number }
  >;
}

function readLocalProgress(): SavedProgressSnapshot | null {
  try {
    const raw = localStorage.getItem(PROGRESS_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as SavedProgressSnapshot) : null;
  } catch {
    return null;
  }
}

export function App() {
  const initialLocalProgress = useRef<SavedProgressSnapshot | null>(readLocalProgress()).current;
  const [currentScreen, setCurrentScreen] = useState<MainScreen>('explore');
  const [isCodexModalOpen, setIsCodexModalOpen] = useState<boolean>(false);
  const [fictionalStudioState, setFictionalStudioState] = useState<{
    open: boolean;
    tab: 'prompts' | 'create';
  }>({ open: false, tab: 'prompts' });

  // Core Game States (merge built-in INITIAL_RETAINERS + user-created fictional retainers + saved progress)
  const [retainers, setRetainers] = useState<Retainer[]>(() => {
    let baseList = INITIAL_RETAINERS;
    try {
      const saved = localStorage.getItem(CUSTOM_RETAINERS_STORAGE_KEY);
      if (saved) {
        const parsed: Retainer[] = JSON.parse(saved);
        const existingIds = new Set(INITIAL_RETAINERS.map((r) => r.id));
        const customOnly = parsed.filter((r) => r && r.id && !existingIds.has(r.id));
        baseList = [...INITIAL_RETAINERS, ...customOnly];
      }
    } catch {
      // ignore storage errors
    }
    const progressMap = initialLocalProgress?.retainersProgress;
    if (!progressMap) return baseList;
    return baseList.map((r) => {
      const p = progressMap[r.id];
      return p ? { ...r, ...p } : r;
    });
  });
  const [expPills, setExpPills] = useState<ExpPill[]>(
    () => initialLocalProgress?.expPills || INITIAL_EXP_PILLS
  );
  const [formationSlots, setFormationSlots] = useState<FormationSlot[]>(
    () => initialLocalProgress?.formationSlots || INITIAL_FORMATION_SLOTS
  );
  const [npcs, setNpcs] = useState<MapNPC[]>(MAP_NPCS);
  const [rumorTickets, setRumorTickets] = useState<number>(
    () => initialLocalProgress?.rumorTickets ?? 10
  );
  const [levelRewards, setLevelRewards] = useState<LevelUpRewardTier[]>(
    () => initialLocalProgress?.levelRewards || INITIAL_LEVEL_REWARDS
  );
  const [playerGold, setPlayerGold] = useState<number>(
    () => initialLocalProgress?.playerGold ?? 1850
  );
  const [playerSilver, setPlayerSilver] = useState<number>(
    () => initialLocalProgress?.playerSilver ?? 125000
  );

  // Selected Retainer for Detail & Upgrade Screen
  const [selectedRetainerId, setSelectedRetainerId] = useState<string>('bui-thi-xuan');
  const [detailInitialMode, setDetailInitialMode] = useState<'codex' | 'upgrade'>('codex');
  const [previousScreenBeforeDetail, setPreviousScreenBeforeDetail] = useState<'explore' | 'squad'>('squad');

  // Obtain Sources Popup (triggered from "Cách nhận >>" on Codex cards)
  const [obtainPopupRetainer, setObtainPopupRetainer] = useState<Retainer | null>(null);

  // Global Notification Toast
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Additional Modals extracted from XAPK & Reference Screenshots
  const [isDestinyModalOpen, setIsDestinyModalOpen] = useState<boolean>(false);
  const [isArchiveDrawerOpen, setIsArchiveDrawerOpen] = useState<boolean>(false);
  const [isCgVideoModalOpen, setIsCgVideoModalOpen] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const isDesktopApp = Boolean(window.hoaHonLucDesktop?.isDesktop);
  const isProgressHydratedRef = useRef<boolean>(!isDesktopApp);

  // Sync fullscreen status and hydrate saved progress from desktop disk save (%APPDATA%) if available
  useEffect(() => {
    const bridge = window.hoaHonLucDesktop;
    if (!bridge) {
      const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
      document.addEventListener('fullscreenchange', onFsChange);
      return () => document.removeEventListener('fullscreenchange', onFsChange);
    }

    bridge.getFullscreen().then(setIsFullscreen).catch(() => {});
    bridge
      .loadProgress()
      .then((diskData) => {
        const snap = diskData as SavedProgressSnapshot | null;
        if (!snap) return;
        if (typeof snap.playerGold === 'number') setPlayerGold(snap.playerGold);
        if (typeof snap.playerSilver === 'number') setPlayerSilver(snap.playerSilver);
        if (typeof snap.rumorTickets === 'number') setRumorTickets(snap.rumorTickets);
        if (Array.isArray(snap.formationSlots)) setFormationSlots(snap.formationSlots);
        if (Array.isArray(snap.expPills)) setExpPills(snap.expPills);
        if (Array.isArray(snap.levelRewards)) setLevelRewards(snap.levelRewards);
        if (snap.retainersProgress) {
          setRetainers((prev) =>
            prev.map((r) => {
              const p = snap.retainersProgress?.[r.id];
              return p ? { ...r, ...p } : r;
            })
          );
        }
      })
      .catch(() => {})
      .finally(() => {
        isProgressHydratedRef.current = true;
      });
  }, []);

  // Auto-save progress to localStorage & desktop JSON file (debounced)
  useEffect(() => {
    if (!isProgressHydratedRef.current) return;
    const timer = window.setTimeout(() => {
      const retainersProgress: SavedProgressSnapshot['retainersProgress'] = {};
      for (const r of retainers) {
        retainersProgress[r.id] = {
          owned: r.owned,
          level: r.level,
          exp: r.exp,
          maxExp: r.maxExp,
          fragments: r.fragments,
        };
      }
      const snapshot: SavedProgressSnapshot = {
        playerGold,
        playerSilver,
        rumorTickets,
        formationSlots,
        expPills,
        levelRewards,
        retainersProgress,
      };
      try {
        localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(snapshot));
      } catch {
        // ignore quota errors
      }
      window.hoaHonLucDesktop?.saveProgress(snapshot).catch(() => {});
    }, 400);
    return () => window.clearTimeout(timer);
  }, [playerGold, playerSilver, rumorTickets, formationSlots, expPills, levelRewards, retainers]);

  const handleToggleFullscreen = async () => {
    const bridge = window.hoaHonLucDesktop;
    if (bridge) {
      const next = await bridge.toggleFullscreen().catch(() => !isFullscreen);
      setIsFullscreen(next);
      return;
    }
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // ignore fullscreen errors in restricted browser contexts
    }
  };

  // Switch authentic BGM track when screen changes
  useEffect(() => {
    if (isCodexModalOpen || currentScreen === 'detail') {
      soundManager.playBgm('codex');
    } else if (currentScreen === 'combat') {
      soundManager.playBgm('combat');
    } else {
      soundManager.playBgm('explore');
    }
  }, [currentScreen, isCodexModalOpen]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 2800);
  };

  // Open Character Detail Screen
  const handleSelectRetainer = (retainerId: string, mode: 'codex' | 'upgrade') => {
    soundManager.playCharacterVoice(retainerId);
    setSelectedRetainerId(retainerId);
    setDetailInitialMode(mode);
    setIsCodexModalOpen(false);
    if (currentScreen === 'explore' || currentScreen === 'squad') {
      setPreviousScreenBeforeDetail(currentScreen);
    }
    setCurrentScreen('detail');
  };

  // Synthesize ("Ghép" / Hợp thành) Retainer from Shards
  const handleSynthesizeRetainer = (retainerId: string) => {
    soundManager.playSfx('upgrade');
    setRetainers((prev) =>
      prev.map((r) => {
        if (r.id !== retainerId) return r;
        if (r.fragments < r.maxFragments) return r;
        return {
          ...r,
          owned: true,
        };
      })
    );
    const target = retainers.find((r) => r.id === retainerId);
    if (target) {
      showToast(`🎉 Chiêu mộ thành công Danh Tướng [${target.name}]!`);
    }
  };

  // Grant enough fragments & synthesize for testing unowned UR/SSR/SR retainers
  const handleGrantFreeFragments = (retainerId: string) => {
    soundManager.playSfx('upgrade');
    setRetainers((prev) =>
      prev.map((r) => {
        if (r.id !== retainerId) return r;
        return {
          ...r,
          fragments: r.maxFragments,
          owned: true,
        };
      })
    );
    const target = retainers.find((r) => r.id === retainerId);
    if (target) {
      showToast(`✨ Đã thu thập đủ ${target.maxFragments}/${target.maxFragments} mảnh và Hợp Thành [${target.name}]!`);
    }
  };

  // Upgrade Character Level ("Cường Hóa" 1 level or "Cường Hóa Nhanh" multiple levels)
  const handleUpgradeLevel = (
    retainerId: string,
    pillId?: string,
    fastUpgrade?: boolean
  ): { levelsGained: number; powerDelta: number } => {
    const target = retainers.find((r) => r.id === retainerId);
    if (!target) return { levelsGained: 0, powerDelta: 0 };

    const oldPower = calculateRetainerStats(target).power;
    let newLevel = target.level;
    let newExp = target.exp;
    let newMaxExp = target.maxExp;

    if (!fastUpgrade) {
      // Single Upgrade ("Cường hóa" -> Tăng 1 cấp)
      const chosenPill =
        expPills.find((p) => p.id === pillId && p.count > 0) ||
        expPills.find((p) => p.count > 0);

      if (chosenPill) {
        setExpPills((prev) =>
          prev.map((p) => (p.id === chosenPill.id ? { ...p, count: Math.max(0, p.count - 1) } : p))
        );
      }

      newLevel += 1;
      newExp = 0;
      newMaxExp = Math.round(newMaxExp * 1.25);
    } else {
      // Fast Upgrade ("Cường hóa nhanh" -> Dùng hết EXP tăng nhiều cấp)
      const totalExpAvailable = expPills.reduce((sum, p) => sum + p.count * p.expValue, 0);
      if (totalExpAvailable <= 0) {
        return { levelsGained: 0, powerDelta: 0 };
      }

      // Consume all pills
      setExpPills((prev) => prev.map((p) => ({ ...p, count: 0 })));

      let pool = newExp + totalExpAvailable;
      let levelsAdded = 0;
      while (pool >= newMaxExp) {
        pool -= newMaxExp;
        newLevel += 1;
        levelsAdded += 1;
        newMaxExp = Math.round(newMaxExp * 1.25);
      }
      if (levelsAdded === 0) {
        newLevel += 1;
        pool = 0;
      }
      newExp = pool;
    }

    const updatedRetainer: Retainer = {
      ...target,
      level: newLevel,
      exp: newExp,
      maxExp: newMaxExp,
      owned: true,
    };

    const newPower = calculateRetainerStats(updatedRetainer).power;
    const powerDelta = Math.max(250, newPower - oldPower);

    setRetainers((prev) =>
      prev.map((r) => (r.id === retainerId ? updatedRetainer : r))
    );

    soundManager.playSfx('upgrade');
    return {
      levelsGained: newLevel - target.level,
      powerDelta,
    };
  };

  // Activate or Upgrade Bond ("Kích hoạt" / "Tăng cấp" Duyên phận)
  const handleActivateOrUpgradeBond = (
    retainerId: string,
    bondId: string
  ): { powerDelta: number } => {
    const target = retainers.find((r) => r.id === retainerId);
    if (!target) return { powerDelta: 0 };

    const oldPower = calculateRetainerStats(target).power;

    const updatedRetainer: Retainer = {
      ...target,
      bonds: target.bonds.map((b) => {
        if (b.id !== bondId) return b;
        if (!b.activated) {
          return { ...b, activated: true, level: 1 };
        }
        return { ...b, level: Math.min(b.maxLevel, b.level + 1) };
      }),
    };

    const newPower = calculateRetainerStats(updatedRetainer).power;
    const powerDelta = Math.max(180, newPower - oldPower);

    setRetainers((prev) =>
      prev.map((r) => (r.id === retainerId ? updatedRetainer : r))
    );

    soundManager.playSfx('upgrade');
    showToast(`✨ Đã thăng cấp Duyên Phận! Tổng Lực Chiến +${powerDelta.toLocaleString()}`);
    return { powerDelta };
  };

  // Update 3x3 Formation Slots
  const handleUpdateFormation = (newSlots: FormationSlot[]): { powerDelta: number } => {
    const calcTotal = (slots: FormationSlot[]) =>
      slots.reduce((sum, s) => {
        if (!s.retainerId) return sum;
        const r = retainers.find((item) => item.id === s.retainerId);
        return r ? sum + calculateRetainerStats(r).power : sum;
      }, 0);

    const oldTotal = calcTotal(formationSlots);
    const newTotal = calcTotal(newSlots);
    const delta = newTotal - oldTotal;

    soundManager.playSfx('equip');
    setFormationSlots(newSlots);
    return { powerDelta: delta };
  };

  // Spread Rumor on Bulletin Board
  const handleSpreadRumor = (npcId: string, rumor: RumorType): boolean => {
    if (rumorTickets < rumor.ticketCost) return false;
    soundManager.playSfx('drama_gossip');
    setRumorTickets((t) => t - rumor.ticketCost);
    setNpcs((prev) =>
      prev.map((n) =>
        n.id === npcId
          ? { ...n, reputation: Math.max(0, n.reputation - rumor.reputationPenalty) }
          : n
      )
    );
    return true;
  };

  // Claim Level-up Reward Milestone
  const handleClaimLevelReward = (rewardId: string) => {
    const tier = levelRewards.find((t) => t.id === rewardId);
    if (!tier || tier.claimed) return;

    soundManager.playSfx('upgrade');
    setLevelRewards((prev) =>
      prev.map((t) => (t.id === rewardId ? { ...t, claimed: true } : t))
    );

    setPlayerGold((g) => g + 1000);
    setPlayerSilver((s) => s + 50000);
    // Also grant Supreme EXP pills so user can test upgrading with newly claimed pills
    setExpPills((prev) =>
      prev.map((p) => (p.id === 'pill-supreme' ? { ...p, count: p.count + 3 } : p))
    );

    showToast(`🎁 Đã nhận [${tier.title}] (+1,000 Vàng, +50,000 Bạc, +3 Cửu Chuyển Tiên Đan)!`);
  };

  // Confirm Main Character Destiny (Element, Gender, Costume Style, Signature Skills)
  const handleConfirmDestiny = (config: {
    element: ElementType;
    gender: 'Nam' | 'Nữ';
    styleLabel: string;
    themeColor: string;
    accentColor: string;
    skills: Skill[];
  }) => {
    setRetainers((prev) =>
      prev.map((r) => {
        if (!r.isMainCharacter) return r;
        return {
          ...r,
          element: config.element,
          title: `Mệnh ${config.element} • ${config.styleLabel}`,
          themeColor: config.themeColor,
          accentColor: config.accentColor,
          skills: config.skills,
        };
      })
    );
    setIsDestinyModalOpen(false);
    showToast(`👑 Đã cập nhật Vận Mệnh Nhân Vật Chính: Hệ ${config.element} (${config.styleLabel})!`);
  };

  // Create & Persist a New Custom Fictional Retainer in Game
  const handleCreateCustomRetainer = (newRetainer: Retainer) => {
    soundManager.playSfx('upgrade');
    setRetainers((prev) => {
      const next = [...prev, newRetainer];
      try {
        const builtinIds = new Set(INITIAL_RETAINERS.map((r) => r.id));
        const customOnly = next.filter((r) => !builtinIds.has(r.id));
        localStorage.setItem(CUSTOM_RETAINERS_STORAGE_KEY, JSON.stringify(customOnly));
      } catch {
        // ignore storage quota
      }
      return next;
    });
    setSelectedRetainerId(newRetainer.id);
    setDetailInitialMode('codex');
    setIsCodexModalOpen(false);
    setCurrentScreen('detail');
    showToast(`✨ Đã tạo & đẩy Tùy Tùng Giả Tưởng [${newRetainer.name}] vào game! Hãy tải video phông xanh lên.`);
  };

  const selectedRetainer =
    retainers.find((r) => r.id === selectedRetainerId) || retainers[0];

  return (
    <div className="w-screen h-screen bg-[#0b0604] flex flex-col overflow-hidden select-none">
      {/* Global SVG Unsharp-Mask Convolution Filters for HD 1920x1080 Crisp Rendering */}
      <svg width="0" height="0" className="absolute pointer-events-none" aria-hidden="true">
        <defs>
          <filter id="hd-sharpen-filter" colorInterpolationFilters="sRGB">
            <feConvolveMatrix
              order="3 3"
              preserveAlpha="true"
              kernelMatrix="0 -0.45 0 -0.45 2.8 -0.45 0 -0.45 0"
              divisor="1"
            />
          </filter>
          <filter id="hd-sharpen-subtle" colorInterpolationFilters="sRGB">
            <feConvolveMatrix
              order="3 3"
              preserveAlpha="true"
              kernelMatrix="0 -0.25 0 -0.25 2.0 -0.25 0 -0.25 0"
              divisor="1"
            />
          </filter>
        </defs>
      </svg>

      {/* ================= PERSISTENT TOP NAVIGATION SWITCHER (4 MAIN SCREENS) ================= */}
      <header className="h-14 bg-gradient-to-r from-[#1f0d06] via-[#4a1e0d] to-[#1f0d06] border-b-2 border-amber-500/80 px-6 flex items-center justify-between z-40 shrink-0 shadow-lg">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-red-700 to-amber-600 border-2 border-yellow-300 flex items-center justify-center text-lg shadow">
            🐉
          </div>
          <div>
            <h1 className="font-serif font-black text-base tracking-wider text-amber-200 leading-none">
              CUNG ĐÌNH PHONG VÂN • ĐẠI VIỆT SỬ THI
            </h1>
            <span className="text-[10px] text-amber-300/80 font-semibold">
              Turn-Based Tactical RPG • Chuẩn Desktop 1920x1080 (16:9)
            </span>
          </div>
        </div>

        {/* 4 Main Screen Navigation Tabs */}
        <nav className="flex items-center gap-2.5">
          <button
            onClick={() => {
              setIsCodexModalOpen(false);
              setCurrentScreen('explore');
            }}
            className={`px-4 py-1.5 rounded-xl font-serif font-bold text-xs border transition-all flex items-center gap-1.5 ${
              currentScreen === 'explore' && !isCodexModalOpen
                ? 'bg-gradient-to-r from-amber-400 to-yellow-500 text-amber-950 border-white shadow-md scale-105'
                : 'bg-[#2e1509] text-amber-200 border-amber-600/50 hover:border-amber-400'
            }`}
          >
            <Compass className="w-4 h-4" />
            <span>1. Sảnh Khám Phá (2.5D)</span>
          </button>

          <button
            onClick={() => setIsCodexModalOpen(true)}
            className={`px-4 py-1.5 rounded-xl font-serif font-bold text-xs border transition-all flex items-center gap-1.5 ${
              isCodexModalOpen
                ? 'bg-gradient-to-r from-amber-400 to-yellow-500 text-amber-950 border-white shadow-md scale-105'
                : 'bg-[#2e1509] text-amber-200 border-amber-600/50 hover:border-amber-400'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>2. Đồ Giám Tùy Tùng</span>
          </button>

          <button
            onClick={() => {
              setIsCodexModalOpen(false);
              setCurrentScreen('squad');
            }}
            className={`px-4 py-1.5 rounded-xl font-serif font-bold text-xs border transition-all flex items-center gap-1.5 ${
              currentScreen === 'squad' && !isCodexModalOpen
                ? 'bg-gradient-to-r from-amber-400 to-yellow-500 text-amber-950 border-white shadow-md scale-105'
                : 'bg-[#2e1509] text-amber-200 border-amber-600/50 hover:border-amber-400'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>3. Đội Hình &amp; Bố Trận</span>
          </button>

          <button
            onClick={() => {
              setIsCodexModalOpen(false);
              setCurrentScreen('detail');
            }}
            className={`px-4 py-1.5 rounded-xl font-serif font-bold text-xs border transition-all flex items-center gap-1.5 ${
              currentScreen === 'detail' && !isCodexModalOpen
                ? 'bg-gradient-to-r from-amber-400 to-yellow-500 text-amber-950 border-white shadow-md scale-105'
                : 'bg-[#2e1509] text-amber-200 border-amber-600/50 hover:border-amber-400'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span>Bồi Dưỡng &amp; Duyên Phận</span>
          </button>

          <button
            onClick={() => {
              soundManager.resumeBgmIfNeeded();
              setIsCodexModalOpen(false);
              setCurrentScreen('combat');
            }}
            className={`px-3.5 py-1.5 rounded-xl font-serif font-bold text-xs border transition-all flex items-center gap-1.5 ${
              currentScreen === 'combat' && !isCodexModalOpen
                ? 'bg-gradient-to-r from-red-600 to-amber-500 text-white border-yellow-200 shadow-md scale-105'
                : 'bg-red-950/90 text-amber-200 border-red-500/60 hover:border-amber-300'
            }`}
          >
            <Sword className="w-4 h-4" />
            <span>4. Trận Đấu Theo Lượt</span>
          </button>

          <div className="h-5 w-0.5 bg-amber-500/40 mx-1" />

          {/* Gemini Green-Screen Prompt & Fictional Retainer Studio Button */}
          <button
            onClick={() => {
              soundManager.resumeBgmIfNeeded();
              setFictionalStudioState({ open: true, tab: 'prompts' });
            }}
            className="px-3.5 py-1.5 rounded-xl font-serif font-bold text-xs border bg-gradient-to-r from-lime-700 to-emerald-800 text-lime-100 border-lime-300/80 hover:border-yellow-200 flex items-center gap-1.5 shadow"
            title="Kho Prompt Gemini Tạo Video Phông Xanh & Tạo Thêm Tùy Tùng Giả Tưởng Không Bản Quyền"
          >
            <Film className="w-4 h-4 text-lime-200" />
            <span>Prompt Gemini Phông Xanh</span>
          </button>

          {/* Destiny Creation Button (from assets/13c08138...png) */}
          <button
            onClick={() => {
              soundManager.resumeBgmIfNeeded();
              setIsDestinyModalOpen(true);
            }}
            className="px-3.5 py-1.5 rounded-xl font-serif font-bold text-xs border bg-gradient-to-r from-purple-900 to-indigo-950 text-amber-200 border-purple-400/70 hover:border-yellow-300 flex items-center gap-1.5 shadow"
            title="Chọn Hệ Ngũ Hành & Trang Phục Nhân Vật Chính"
          >
            <Crown className="w-4 h-4 text-yellow-300" />
            <span>Chọn Vận Mệnh</span>
          </button>

          {/* Original XAPK & Mockup Archive Drawer */}
          <button
            onClick={() => {
              soundManager.resumeBgmIfNeeded();
              setIsArchiveDrawerOpen(true);
            }}
            className="px-3.5 py-1.5 rounded-xl font-serif font-bold text-xs border bg-[#2e1509] text-emerald-300 border-emerald-500/60 hover:border-emerald-300 flex items-center gap-1.5 shadow"
            title="Xem dữ liệu âm thanh, phim CG và cấu trúc trích xuất từ file .xapk"
          >
            <Database className="w-4 h-4" />
            <span>Kho XAPK Gốc</span>
          </button>

          {/* Audio Mute/Unmute Toggle */}
          <button
            onClick={() => {
              const muted = soundManager.toggleMute();
              setIsMuted(muted);
            }}
            className={`w-9 h-9 rounded-xl border flex items-center justify-center transition-all ${
              isMuted
                ? 'bg-stone-800 border-stone-600 text-stone-400'
                : 'bg-amber-600/30 border-amber-400 text-yellow-300'
            }`}
            title={isMuted ? 'Bật âm thanh gốc từ XAPK' : 'Tắt âm thanh'}
          >
            {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          {/* Fullscreen Toggle (F11) */}
          <button
            onClick={handleToggleFullscreen}
            className="w-9 h-9 rounded-xl border bg-[#2e1509] border-amber-500/60 text-amber-200 hover:border-yellow-300 flex items-center justify-center transition-all"
            title={isFullscreen ? 'Thoát toàn màn hình (F11)' : 'Toàn màn hình (F11)'}
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>

          {/* Desktop-only Save Folder & Quit Controls */}
          {isDesktopApp && (
            <>
              <button
                onClick={() => {
                  window.hoaHonLucDesktop?.openSavesFolder().catch(() => {});
                }}
                className="w-9 h-9 rounded-xl border bg-[#2e1509] border-emerald-500/60 text-emerald-300 hover:border-emerald-300 flex items-center justify-center transition-all"
                title="Mở thư mục lưu tiến trình game"
              >
                <FolderOpen className="w-4 h-4" />
              </button>
              <button
                onClick={() => {
                  window.hoaHonLucDesktop?.quitGame().catch(() => {});
                }}
                className="w-9 h-9 rounded-xl border bg-red-950/90 border-red-500/70 text-red-200 hover:border-red-300 flex items-center justify-center transition-all"
                title="Thoát Game"
              >
                <Power className="w-4 h-4" />
              </button>
            </>
          )}
        </nav>
      </header>

      {/* ================= MAIN STAGE VIEWPORT ================= */}
      <main className="flex-1 relative overflow-hidden">
        <AnimatePresence mode="wait">
          {currentScreen === 'explore' && (
            <motion.div
              key="screen-explore"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="w-full h-full"
            >
              <ExplorationMapView
                retainers={retainers}
                npcs={npcs}
                rumorTickets={rumorTickets}
                levelRewards={levelRewards}
                playerGold={playerGold}
                playerSilver={playerSilver}
                onOpenCodex={() => setIsCodexModalOpen(true)}
                onOpenSquad={() => setCurrentScreen('squad')}
                onStartCombat={() => setCurrentScreen('combat')}
                onSpreadRumor={handleSpreadRumor}
                onClaimLevelReward={handleClaimLevelReward}
              />
            </motion.div>
          )}

          {currentScreen === 'squad' && (
            <motion.div
              key="screen-squad"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="w-full h-full"
            >
              <SquadFormationView
                retainers={retainers}
                formationSlots={formationSlots}
                onUpdateFormation={handleUpdateFormation}
                onSelectRetainerForUpgrade={(id) => handleSelectRetainer(id, 'upgrade')}
                onOpenCodex={() => setIsCodexModalOpen(true)}
                onStartCombat={() => setCurrentScreen('combat')}
                onBackToExplore={() => setCurrentScreen('explore')}
              />
            </motion.div>
          )}

          {currentScreen === 'detail' && (
            <motion.div
              key="screen-detail"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="w-full h-full"
            >
              <CharacterDetailView
                retainer={selectedRetainer}
                allRetainers={retainers}
                expPills={expPills}
                initialMode={detailInitialMode}
                onBack={() => setCurrentScreen(previousScreenBeforeDetail)}
                onSelectRetainer={(id) => setSelectedRetainerId(id)}
                onSynthesizeRetainer={handleSynthesizeRetainer}
                onUpgradeLevel={handleUpgradeLevel}
                onActivateOrUpgradeBond={handleActivateOrUpgradeBond}
                onNavigateScreen={(target) => {
                  if (target === 'codex') {
                    setIsCodexModalOpen(true);
                  } else if (target === 'combat') {
                    setCurrentScreen('combat');
                  } else {
                    setCurrentScreen('explore');
                  }
                }}
                onGrantFreeFragments={handleGrantFreeFragments}
                onOpenFictionalStudio={(tab = 'prompts') =>
                  setFictionalStudioState({ open: true, tab })
                }
              />
            </motion.div>
          )}

          {currentScreen === 'combat' && (
            <motion.div
              key="screen-combat"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="w-full h-full"
            >
              <SemiManualCombatView
                retainers={retainers}
                formationSlots={formationSlots}
                onExitCombat={(victory) => {
                  if (victory) {
                    setExpPills((prev) =>
                      prev.map((p) =>
                        p.id === 'pill-supreme' ? { ...p, count: p.count + 2 } : p
                      )
                    );
                    setPlayerSilver((s) => s + 20000);
                    showToast('🏆 Chiến thắng Điện Thái Hòa! Nhận +2 Cửu Chuyển Tiên Đan & +20,000 Bạc!');
                  }
                  setCurrentScreen('squad');
                }}
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* ================= MODULE 1: RETAINER CODEX MODAL ================= */}
        <AnimatePresence>
          {isCodexModalOpen && (
            <RetainerCodexModal
              retainers={retainers}
              onClose={() => setIsCodexModalOpen(false)}
              onSelectRetainer={handleSelectRetainer}
              onOpenObtainPopup={(r) => setObtainPopupRetainer(r)}
              onOpenFictionalStudio={(tab = 'prompts') =>
                setFictionalStudioState({ open: true, tab })
              }
            />
          )}
        </AnimatePresence>

        {/* ================= MODULE 8: FICTIONAL RETAINER & GEMINI GREEN-SCREEN PROMPT STUDIO ================= */}
        <AnimatePresence>
          {fictionalStudioState.open && (
            <FictionalCreatorModal
              retainers={retainers}
              activeRetainer={selectedRetainer}
              initialTab={fictionalStudioState.tab}
              onClose={() => setFictionalStudioState((s) => ({ ...s, open: false }))}
              onCreateRetainer={handleCreateCustomRetainer}
              onSelectRetainer={(id) => {
                setSelectedRetainerId(id);
              }}
              onVideoUploaded={(id) => {
                setSelectedRetainerId(id);
                setIsCodexModalOpen(false);
                setCurrentScreen('detail');
                showToast('🟢 Đã cập nhật video phông xanh và tự động tách nền!');
              }}
            />
          )}
        </AnimatePresence>

        {/* ================= OBTAIN RETAINER SOURCES POPUP ("Cách nhận >>") ================= */}
        <AnimatePresence>
          {obtainPopupRetainer && (
            <div
              onClick={() => setObtainPopupRetainer(null)}
              className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
            >
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-lg bg-gradient-to-b from-[#f9ebd0] to-[#e4c690] border-4 border-[#5c2c16] rounded-3xl overflow-hidden text-[#3d1e0d] shadow-2xl"
              >
                <div className="bg-gradient-to-r from-red-900 via-red-800 to-red-900 px-6 py-4 border-b-2 border-amber-400 flex items-center justify-between text-amber-100">
                  <div>
                    <h3 className="font-serif font-black text-xl">
                      Cách Nhận Danh Tướng: {obtainPopupRetainer.name}
                    </h3>
                    <p className="text-xs text-amber-200/90">
                      Mảnh hiện tại: {obtainPopupRetainer.fragments}/{obtainPopupRetainer.maxFragments}
                    </p>
                  </div>
                  <button
                    onClick={() => setObtainPopupRetainer(null)}
                    className="w-8 h-8 rounded-full bg-black/40 border border-amber-300 flex items-center justify-center"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-6 space-y-3">
                  {obtainPopupRetainer.obtainSources.map((src, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between bg-[#f4dec0] border-2 border-[#b8894c] rounded-2xl p-3.5"
                    >
                      <div>
                        <div className="font-extrabold text-sm text-[#7f1717]">
                          {src.name}
                        </div>
                        <div className="text-xs text-[#6e4720]">
                          Khu vực: {src.location} • Tỉ lệ: {src.dropRate}
                        </div>
                      </div>
                      <button
                        onClick={() => {
                          const targetId = obtainPopupRetainer.id;
                          setObtainPopupRetainer(null);
                          handleSelectRetainer(targetId, 'codex');
                        }}
                        className="px-4 py-2 rounded-xl bg-gradient-to-r from-red-800 to-amber-700 text-amber-100 font-black text-xs border border-amber-300 flex items-center gap-1 shadow"
                      >
                        <span>Đến &gt;&gt;</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* ================= MODULE 6: DESTINY CREATION MODAL ================= */}
        <AnimatePresence>
          {isDestinyModalOpen && (
            <DestinyCreationModal
              currentElement={
                (retainers.find((r) => r.isMainCharacter)?.element as ElementType) || 'Hỏa'
              }
              onConfirmDestiny={handleConfirmDestiny}
              onClose={() => setIsDestinyModalOpen(false)}
              onOpenCgVideo={() => {
                setIsDestinyModalOpen(false);
                setIsCgVideoModalOpen(true);
              }}
            />
          )}
        </AnimatePresence>

        {/* ================= MODULE 7: ORIGINAL XAPK ARCHIVE & MOCKUP INSPECTOR ================= */}
        <AnimatePresence>
          {isArchiveDrawerOpen && (
            <OriginalArchiveDrawer
              onClose={() => setIsArchiveDrawerOpen(false)}
              onPlayCgVideo={() => {
                setIsArchiveDrawerOpen(false);
                setIsCgVideoModalOpen(true);
              }}
            />
          )}
        </AnimatePresence>

        {/* ================= ORIGINAL CG INTRO VIDEO MODAL (assets/cg.mp4) ================= */}
        <AnimatePresence>
          {isCgVideoModalOpen && (
            <div
              onClick={() => setIsCgVideoModalOpen(false)}
              className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-8"
            >
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                onClick={(e) => e.stopPropagation()}
                className="relative w-full max-w-[1280px] rounded-3xl overflow-hidden border-4 border-amber-400 bg-black shadow-2xl"
              >
                <div className="bg-gradient-to-r from-red-950 via-red-900 to-red-950 px-6 py-3 border-b-2 border-amber-400 flex items-center justify-between text-amber-100">
                  <div className="flex items-center gap-2 font-serif font-black text-lg">
                    <Film className="w-5 h-5 text-yellow-300" />
                    <span>Phim CG Cốt Truyện Gốc (Trích xuất từ 宮ノ計 1.0.7 XAPK - assets/cg.mp4)</span>
                  </div>
                  <button
                    onClick={() => setIsCgVideoModalOpen(false)}
                    className="px-4 py-1 rounded-full bg-red-800 border border-amber-300 text-xs font-black"
                  >
                    Bỏ Qua / Đóng ✕
                  </button>
                </div>
                <video
                  src="/video/cg.mp4"
                  controls
                  autoPlay
                  className="w-full max-h-[720px] object-contain bg-black"
                />
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* ================= GLOBAL TOAST NOTIFICATION ================= */}
        <AnimatePresence>
          {toastMessage && (
            <motion.div
              initial={{ y: -40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -40, opacity: 0 }}
              className="fixed top-16 left-1/2 -translate-x-1/2 z-50 px-6 py-2.5 rounded-full bg-gradient-to-r from-emerald-900 via-teal-800 to-emerald-900 border-2 border-yellow-300 text-amber-100 font-bold text-sm shadow-2xl pointer-events-none"
            >
              {toastMessage}
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
export default App;

