import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  BookOpen,
  Users,
  Sword,
  Gift,
  FileWarning,
  Navigation,
  MessageSquare,
  FastForward,
  X,
  CheckCircle2,
  Sparkles,
  Megaphone,
  Award,
} from 'lucide-react';
import {
  Retainer,
  MapNPC,
  RumorType,
  LevelUpRewardTier,
} from '../types/game';
import { RUMOR_TYPES } from '../data/mockData';
import { CharacterSprite, getCharacterAsset } from './CharacterSprite';

interface ExplorationMapViewProps {
  retainers: Retainer[];
  npcs: MapNPC[];
  rumorTickets: number;
  levelRewards: LevelUpRewardTier[];
  playerGold: number;
  playerSilver: number;
  onOpenCodex: () => void;
  onOpenSquad: () => void;
  onStartCombat: () => void;
  onSpreadRumor: (npcId: string, rumor: RumorType) => boolean;
  onClaimLevelReward: (rewardId: string) => void;
}

export const ExplorationMapView: React.FC<ExplorationMapViewProps> = ({
  retainers,
  npcs,
  rumorTickets,
  levelRewards,
  playerGold,
  playerSilver,
  onOpenCodex,
  onOpenSquad,
  onStartCombat,
  onSpreadRumor,
  onClaimLevelReward,
}) => {
  // Player 2.5D coordinates (percentage on map)
  const [playerPos, setPlayerPos] = useState<{ x: number; y: number }>({ x: 42, y: 62 });
  const [targetMarker, setTargetMarker] = useState<{ x: number; y: number } | null>(null);
  const [isMoving, setIsMoving] = useState<boolean>(false);
  const [facingLeft, setFacingLeft] = useState<boolean>(false);

  // Active Visual Novel Dialogue state
  const [activeNpcDialogue, setActiveNpcDialogue] = useState<{
    npc: MapNPC;
    lineIndex: number;
  } | null>(null);
  const [dialogueTimer, setDialogueTimer] = useState<number>(10);

  // Sub-modals: Rumor Bulletin Board & Level-up Rewards
  const [isRumorBoardOpen, setIsRumorBoardOpen] = useState<boolean>(false);
  const [selectedRumorNpcId, setSelectedRumorNpcId] = useState<string>(npcs[0]?.id || '');
  const [selectedRumorId, setSelectedRumorId] = useState<string>(RUMOR_TYPES[0].id);
  const [gossipCutscene, setGossipCutscene] = useState<{
    npcName: string;
    rumorName: string;
    penalty: number;
    quotes: string[];
  } | null>(null);

  const [isRewardsModalOpen, setIsRewardsModalOpen] = useState<boolean>(false);
  const [rewardsSideTab, setRewardsSideTab] = useState<'level' | 'daily' | 'nobility'>('level');

  const moveTimeoutRef = useRef<number | null>(null);

  const mainChar = retainers.find((r) => r.isMainCharacter) || retainers[0];

  // Move player to destination (either ground click or auto-pathfinding to NPC)
  const movePlayerTo = (destX: number, destY: number, onArrive?: () => void) => {
    if (moveTimeoutRef.current) {
      window.clearTimeout(moveTimeoutRef.current);
    }
    const clampedX = Math.max(12, Math.min(88, destX));
    const clampedY = Math.max(34, Math.min(82, destY));

    setFacingLeft(clampedX < playerPos.x);
    setTargetMarker({ x: clampedX, y: clampedY });
    setIsMoving(true);
    setPlayerPos({ x: clampedX, y: clampedY });

    moveTimeoutRef.current = window.setTimeout(() => {
      setIsMoving(false);
      setTargetMarker(null);
      if (onArrive) onArrive();
    }, 1050);
  };

  const handleGroundClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (activeNpcDialogue || isRumorBoardOpen || isRewardsModalOpen) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = ((e.clientX - rect.left) / rect.width) * 100;
    const clickY = ((e.clientY - rect.top) / rect.height) * 100;
    movePlayerTo(clickX, clickY);
  };

  const handleQuestOrNpcClick = (npc: MapNPC, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    movePlayerTo(npc.x - 5, npc.y + 4, () => {
      setDialogueTimer(10);
      setActiveNpcDialogue({ npc, lineIndex: 0 });
    });
  };

  // Visual Novel 10s Auto-Advance Countdown
  useEffect(() => {
    if (!activeNpcDialogue) return;

    const timer = setInterval(() => {
      setDialogueTimer((prev) => {
        if (prev <= 1) {
          // Advance to next line or close
          setActiveNpcDialogue((curr) => {
            if (!curr) return null;
            if (curr.lineIndex + 1 < curr.npc.dialogues.length) {
              return { ...curr, lineIndex: curr.lineIndex + 1 };
            }
            return null;
          });
          return 10;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [activeNpcDialogue]);

  const handleNextDialogueLine = () => {
    if (!activeNpcDialogue) return;
    setDialogueTimer(10);
    if (activeNpcDialogue.lineIndex + 1 < activeNpcDialogue.npc.dialogues.length) {
      setActiveNpcDialogue({
        ...activeNpcDialogue,
        lineIndex: activeNpcDialogue.lineIndex + 1,
      });
    } else {
      setActiveNpcDialogue(null);
    }
  };

  const handleTriggerRumor = () => {
    const npc = npcs.find((n) => n.id === selectedRumorNpcId);
    const rumor = RUMOR_TYPES.find((r) => r.id === selectedRumorId);
    if (!npc || !rumor) return;

    const ok = onSpreadRumor(npc.id, rumor);
    if (ok) {
      setGossipCutscene({
        npcName: npc.name,
        rumorName: rumor.name,
        penalty: rumor.reputationPenalty,
        quotes: rumor.gossipQuotes,
      });
    }
  };

  const unclaimedRewardsCount = levelRewards.filter((r) => !r.claimed).length;

  return (
    <div
      onClick={handleGroundClick}
      className="relative w-full h-full overflow-hidden select-none cursor-pointer bg-gradient-to-b from-[#d97706] via-[#4d7c0f] to-[#1e293b]"
    >
      {/* ================= 2.5D IMPERIAL CITADEL SCENERY BACKDROP ================= */}
      <div className="absolute inset-0 pointer-events-none">
        {/* Authentic Imperial Citadel & Lotus Lake Backdrop from assets */}
        <img
          src="/assets/28b929f3-edd3-4a5c-874b-386248badaf2.png"
          alt="Hoàng Thành Thăng Long"
          className="absolute inset-0 w-full h-full object-cover object-top"
          draggable={false}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/15 via-transparent to-black/45" />

        {/* Left Pavilion Label: Quốc Tử Giám */}
        <div className="absolute left-[18%] top-[36%] bg-[#2e1509]/85 border-2 border-amber-400 px-4 py-1.5 rounded-xl shadow-xl flex flex-col items-center">
          <span className="font-serif font-black text-xs text-amber-200">
            VĂN MIẾU QUỐC TỬ GIÁM
          </span>
        </div>

        {/* Right Palace Label: Điện Thái Hòa */}
        <div className="absolute right-[22%] top-[24%] bg-[#5c1212]/90 border-2 border-amber-400 px-5 py-1.5 rounded-xl shadow-xl flex flex-col items-center">
          <span className="font-serif font-black text-xs text-amber-200 tracking-wider">
            ĐIỆN THÁI HÒA • NỘI CÁC
          </span>
        </div>
      </div>

      {/* ================= TOP HUD: Player Profile, Currencies & Hint ================= */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative z-30 flex items-center justify-between px-8 pt-4"
      >
        {/* Top-Left Player Info */}
        <div className="flex items-center gap-4 bg-gradient-to-r from-[#2e1509] via-[#4a2210] to-[#2e1509] border-2 border-amber-400 rounded-2xl px-5 py-2 shadow-2xl">
          <div className="w-12 h-12 rounded-full border-2 border-yellow-300 overflow-hidden bg-stone-900 shadow">
            <img
              src={getCharacterAsset(mainChar.id).head}
              alt={mainChar.name}
              className="w-full h-full object-cover"
            />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-serif font-black text-lg text-amber-100">
                {mainChar.name}
              </span>
              <span className="px-2 py-0.5 rounded bg-red-800 border border-amber-300 text-xs font-black text-yellow-200">
                Lv.{mainChar.level}
              </span>
            </div>
            <div className="text-xs text-amber-300">{mainChar.title}</div>
          </div>
        </div>

        {/* Center Instruction Pill */}
        <div className="bg-black/65 backdrop-blur-xs border border-amber-400/60 px-5 py-2 rounded-full text-xs font-bold text-amber-200 flex items-center gap-2 shadow-lg">
          <Navigation className="w-4 h-4 text-amber-400" />
          <span>
            Click chuột trên mặt đất hoặc chọn Nhiệm vụ bên phải để nhân vật tự động chạy (Auto-pathfinding) đến NPC!
          </span>
        </div>

        {/* Top-Right Currencies & Rumor Tickets */}
        <div className="flex items-center gap-3">
          <div className="px-4 py-2 rounded-xl bg-[#2e1509]/95 border border-amber-400/80 text-xs font-black text-yellow-300 shadow">
            🪙 Vàng: {playerGold.toLocaleString()}
          </div>
          <div className="px-4 py-2 rounded-xl bg-[#2e1509]/95 border border-amber-400/80 text-xs font-black text-slate-200 shadow">
            🥈 Bạc: {playerSilver.toLocaleString()}
          </div>
          <div className="px-4 py-2 rounded-xl bg-[#2e1509]/95 border border-amber-400/80 text-xs font-black text-rose-300 shadow">
            📜 Thẻ Tin Đồn: {rumorTickets}/1
          </div>
        </div>
      </div>

      {/* ================= WALKABLE 2.5D MAP ENTITIES (NPCS + PLAYER + CLICK MARKER) ================= */}
      {/* Click Destination Ripple Marker */}
      <AnimatePresence>
        {targetMarker && (
          <motion.div
            initial={{ scale: 0.3, opacity: 1 }}
            animate={{ scale: 1.6, opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.9, repeat: Infinity }}
            style={{ left: `${targetMarker.x}%`, top: `${targetMarker.y}%` }}
            className="absolute w-14 h-7 -ml-7 -mt-3.5 rounded-[100%] border-4 border-emerald-300 bg-emerald-400/30 pointer-events-none z-20"
          />
        )}
      </AnimatePresence>

      {/* NPCs on Map */}
      {npcs.map((npc) => (
        <div
          key={npc.id}
          onClick={(e) => handleQuestOrNpcClick(npc, e)}
          style={{ left: `${npc.x}%`, top: `${npc.y}%` }}
          className="absolute -translate-x-1/2 -translate-y-full z-20 flex flex-col items-center group cursor-pointer"
        >
          {/* Floating Speech Bubble Icon */}
          <div className="mb-1 px-2.5 py-0.5 rounded-full bg-amber-400 text-amber-950 font-black text-[10px] flex items-center gap-1 shadow-lg animate-bounce">
            <MessageSquare className="w-3 h-3" /> Đối Thoại
          </div>

          {/* NPC Name & Reputation Bar */}
          <div className="mb-1 bg-black/80 border border-amber-400 px-3 py-1 rounded-xl text-center shadow-lg">
            <div className="text-[10px] font-bold text-amber-300">{npc.title}</div>
            <div className="font-serif font-extrabold text-xs text-white">{npc.name}</div>
            <div className="text-[9px] text-emerald-300 font-bold">
              Danh vọng: {npc.reputation}/{npc.maxReputation}
            </div>
          </div>

          <CharacterSprite
            id={npc.id}
            name={npc.name}
            element="Thủy"
            themeColor={npc.avatarColor}
            accentColor="#fbbf24"
            size="sm"
          />

          <div className="w-24 h-6 -mt-2 rounded-[100%] bg-amber-500/35 border border-amber-300 group-hover:scale-110 transition-transform" />
        </div>
      ))}

      {/* Player Avatar with Smooth Auto-Pathfinding Transition */}
      <motion.div
        animate={{ left: `${playerPos.x}%`, top: `${playerPos.y}%` }}
        transition={{ duration: 1.0, ease: 'easeInOut' }}
        className="absolute -translate-x-1/2 -translate-y-full z-30 flex flex-col items-center pointer-events-none"
      >
        <div className="mb-1 px-3 py-0.5 rounded-full bg-gradient-to-r from-red-800 to-amber-700 border border-yellow-300 text-amber-100 font-black text-xs shadow-lg">
          {isMoving ? '🏃 Đang di chuyển...' : `👑 ${mainChar.name}`}
        </div>
        <CharacterSprite
          id={mainChar.id}
          name={mainChar.name}
          element={mainChar.element}
          themeColor={mainChar.themeColor}
          accentColor={mainChar.accentColor}
          size="md"
          facingLeft={facingLeft}
        />
        <div className="w-28 h-7 -mt-3 rounded-[100%] bg-yellow-400/45 border-2 border-yellow-200 shadow-[0_0_20px_#facc15]" />
      </motion.div>

      {/* ================= RIGHT SIDEBAR: QUEST TRACKER (CLICK TO AUTO-PATHFIND TO NPC) ================= */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="absolute right-6 top-24 z-30 w-80 bg-gradient-to-b from-[#2e1509]/95 to-[#1a0b05]/95 border-2 border-amber-400 rounded-3xl p-4 shadow-2xl space-y-3"
      >
        <div className="flex items-center justify-between border-b border-amber-500/40 pb-2">
          <span className="font-serif font-black text-base text-amber-300 flex items-center gap-2">
            <Navigation className="w-4 h-4" /> Bảng Nhiệm Vụ Chính Tuyến
          </span>
          <span className="text-[10px] font-bold text-emerald-300 bg-emerald-950 px-2 py-0.5 rounded border border-emerald-500/50">
            Auto-Path
          </span>
        </div>

        {npcs.map((npc, idx) => (
          <button
            key={npc.id}
            onClick={() => handleQuestOrNpcClick(npc)}
            className="w-full text-left p-3 rounded-2xl bg-[#432010]/90 hover:bg-[#5c2c16] border border-amber-500/50 transition-all group"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-extrabold text-amber-300">
                [Chính Tuyến {idx + 1}] {npc.faction}
              </span>
              <span className="text-[10px] font-bold text-yellow-200 group-hover:translate-x-1 transition-transform">
                Tìm đến &gt;&gt;
              </span>
            </div>
            <div className="font-bold text-sm text-white mt-0.5">
              Gặp {npc.name}
            </div>
            <div className="text-xs text-amber-200/75 mt-0.5 truncate">
              Click để tự động chạy đến vị trí NPC và mở hội thoại
            </div>
          </button>
        ))}

        {/* Quick Combat Quest */}
        <button
          onClick={onStartCombat}
          className="w-full text-left p-3 rounded-2xl bg-gradient-to-r from-red-900/90 to-amber-900/90 hover:brightness-110 border-2 border-yellow-400 transition-all"
        >
          <div className="text-[11px] font-black text-yellow-300 uppercase">
            ⚔️ [Khiêu Chiến Khẩn Cấp]
          </div>
          <div className="font-serif font-black text-sm text-white">
            Duyệt Binh Tại Điện Thái Hòa
          </div>
          <div className="text-xs text-amber-100/85">
            Bước vào trận chiến theo lượt bán tự động ngay!
          </div>
        </button>
      </div>

      {/* ================= BOTTOM HUD DOCK: NAVIGATION & SUB-SYSTEM MODALS ================= */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="absolute bottom-5 inset-x-8 z-30 flex items-center justify-between bg-gradient-to-r from-[#2e1509]/95 via-[#4a2210]/95 to-[#2e1509]/95 border-2 border-amber-400 rounded-3xl px-8 py-3 shadow-2xl"
      >
        <div className="flex items-center gap-4">
          <button
            onClick={onOpenCodex}
            className="flex items-center gap-2.5 px-5 py-2.5 rounded-2xl bg-gradient-to-b from-amber-600 to-amber-900 border-2 border-yellow-300 text-amber-100 font-serif font-black text-base shadow-lg hover:scale-105 transition-transform"
          >
            <BookOpen className="w-5 h-5 text-yellow-300" />
            <span>Đồ Giám Tùy Tùng</span>
          </button>

          <button
            onClick={onOpenSquad}
            className="flex items-center gap-2.5 px-5 py-2.5 rounded-2xl bg-gradient-to-b from-purple-700 to-indigo-950 border-2 border-purple-300 text-purple-100 font-serif font-black text-base shadow-lg hover:scale-105 transition-transform"
          >
            <Users className="w-5 h-5 text-purple-200" />
            <span>Đội Hình &amp; Bồi Dưỡng</span>
          </button>

          <button
            onClick={() => setIsRumorBoardOpen(true)}
            className="flex items-center gap-2.5 px-5 py-2.5 rounded-2xl bg-gradient-to-b from-stone-700 to-stone-900 border-2 border-amber-400 text-amber-100 font-serif font-black text-base shadow-lg hover:scale-105 transition-transform"
          >
            <FileWarning className="w-5 h-5 text-amber-300" />
            <span>Bảng Tin Thị Trường (Tin Đồn)</span>
          </button>

          <button
            onClick={() => setIsRewardsModalOpen(true)}
            className="relative flex items-center gap-2.5 px-5 py-2.5 rounded-2xl bg-gradient-to-b from-emerald-700 to-teal-950 border-2 border-emerald-300 text-emerald-100 font-serif font-black text-base shadow-lg hover:scale-105 transition-transform"
          >
            <Gift className="w-5 h-5 text-emerald-200" />
            <span>Phúc Lợi Tăng Cấp</span>
            {unclaimedRewardsCount > 0 && (
              <span className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-red-600 border-2 border-white text-white text-xs font-black flex items-center justify-center animate-bounce">
                {unclaimedRewardsCount}
              </span>
            )}
          </button>
        </div>

        <button
          onClick={onStartCombat}
          className="flex items-center gap-2.5 px-7 py-2.5 rounded-2xl bg-gradient-to-r from-red-700 via-amber-600 to-red-700 border-2 border-yellow-200 text-white font-serif font-black text-lg shadow-xl hover:scale-105 transition-transform"
        >
          <Sword className="w-5 h-5" />
          <span>Khai Chiến Ngay</span>
        </button>
      </div>

      {/* ================= VISUAL NOVEL STORY DIALOGUE OVERLAY ================= */}
      <AnimatePresence>
        {activeNpcDialogue && (
          <div
            onClick={(e) => {
              e.stopPropagation();
              handleNextDialogueLine();
            }}
            className="fixed inset-0 z-40 bg-black/55 backdrop-blur-xs flex flex-col justify-end"
          >
            {/* Top-Right Skip ("Bỏ qua") & 10s Auto-Advance Counter */}
            <div className="absolute top-8 right-10 flex items-center gap-4">
              <div className="px-4 py-2 rounded-full bg-black/75 border border-amber-400 text-amber-200 text-xs font-bold">
                Tự động qua câu: <strong className="text-yellow-300">{dialogueTimer}s</strong>
              </div>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveNpcDialogue(null);
                }}
                className="px-5 py-2 rounded-full bg-red-800 hover:bg-red-700 border-2 border-amber-300 text-amber-100 font-black text-sm flex items-center gap-1.5 shadow-xl"
              >
                <span>Bỏ qua (Skip)</span>
                <FastForward className="w-4 h-4" />
              </button>
            </div>

            {/* Half-Body Bust Portraits Left & Right */}
            <div className="relative w-full max-w-[1440px] mx-auto px-16 flex items-end justify-between pointer-events-none -mb-6 z-10">
              {/* Left Bust: Main Character */}
              <div
                className={`transition-all duration-300 ${
                  activeNpcDialogue.npc.dialogues[activeNpcDialogue.lineIndex].side === 'left'
                    ? 'scale-105 brightness-110'
                    : 'scale-95 brightness-50'
                }`}
              >
                <CharacterSprite
                  id={mainChar.id}
                  name={mainChar.name}
                  element={mainChar.element}
                  themeColor={mainChar.themeColor}
                  accentColor={mainChar.accentColor}
                  size="lg"
                />
              </div>

              {/* Right Bust: NPC */}
              <div
                className={`transition-all duration-300 ${
                  activeNpcDialogue.npc.dialogues[activeNpcDialogue.lineIndex].side === 'right'
                    ? 'scale-105 brightness-110'
                    : 'scale-95 brightness-50'
                }`}
              >
                <CharacterSprite
                  id={activeNpcDialogue.npc.id}
                  name={activeNpcDialogue.npc.name}
                  element="Thủy"
                  themeColor={activeNpcDialogue.npc.avatarColor}
                  accentColor="#fbbf24"
                  size="lg"
                  facingLeft
                />
              </div>
            </div>

            {/* Bottom Dialogue Box */}
            <motion.div
              initial={{ y: 60, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 60, opacity: 0 }}
              className="relative z-20 w-full bg-gradient-to-b from-[#2e1509]/95 to-[#140803]/98 border-t-4 border-amber-400 px-20 py-8 shadow-2xl"
            >
              <div className="max-w-[1360px] mx-auto">
                <div className="inline-flex items-center gap-3 px-5 py-1.5 rounded-t-2xl bg-gradient-to-r from-red-800 to-amber-800 border-2 border-amber-300 -mt-12 mb-3 shadow-lg">
                  <span className="font-serif font-black text-lg text-amber-100">
                    {activeNpcDialogue.npc.dialogues[activeNpcDialogue.lineIndex].speaker}
                  </span>
                  <span className="text-xs font-bold text-amber-300">
                    ({activeNpcDialogue.npc.dialogues[activeNpcDialogue.lineIndex].title})
                  </span>
                </div>

                <p className="text-xl text-amber-50 font-medium leading-relaxed">
                  “{activeNpcDialogue.npc.dialogues[activeNpcDialogue.lineIndex].text}”
                </p>

                <div className="mt-4 flex justify-between items-center text-xs text-amber-300/80">
                  <span>
                    Câu thoại {activeNpcDialogue.lineIndex + 1} /{' '}
                    {activeNpcDialogue.npc.dialogues.length}
                  </span>
                  <span className="animate-pulse font-bold text-yellow-300">
                    ▼ Click bất kỳ để tiếp tục ({dialogueTimer}s)
                  </span>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ================= RUMORS / BULLETIN BOARD MODAL ("BẢNG TIN THỊ TRƯỜNG") ================= */}
      <AnimatePresence>
        {isRumorBoardOpen && (
          <div
            onClick={(e) => {
              e.stopPropagation();
              setIsRumorBoardOpen(false);
            }}
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-6"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[1160px] bg-gradient-to-b from-[#6b3a1e] via-[#542b14] to-[#3d1e0d] border-8 border-[#8c5828] rounded-3xl shadow-2xl overflow-hidden text-amber-100"
            >
              {/* Wooden Board Header */}
              <div className="bg-[#2e1509] px-8 py-4 border-b-4 border-amber-500 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Megaphone className="w-7 h-7 text-amber-400" />
                  <div>
                    <h2 className="font-serif font-black text-2xl text-amber-200">
                      Bảng Tin Thị Trường (Tung Tin Đồn Cung Đình)
                    </h2>
                    <p className="text-xs text-amber-300/80">
                      Chọn đối thủ mục tiêu và dán cáo thị tin đồn để làm giảm danh vọng của chúng
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="px-4 py-1.5 rounded-xl bg-red-950 border border-amber-400 text-sm font-black text-amber-200">
                    📜 Thẻ Tin Đồn: <span className="text-yellow-300">{rumorTickets}/1</span>
                  </div>
                  <button
                    onClick={() => setIsRumorBoardOpen(false)}
                    className="w-10 h-10 rounded-full bg-red-800 border-2 border-amber-300 flex items-center justify-center"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Wooden Board Pinned Paper Notices */}
              <div className="p-8 grid grid-cols-12 gap-6">
                {/* Left 5 Cols: Choose Target NPC */}
                <div className="col-span-5 space-y-3">
                  <h3 className="font-serif font-black text-lg text-amber-300">
                    1. Chọn Quan Viên / Đối Thủ Mục Tiêu
                  </h3>
                  {npcs.map((npc) => {
                    const selected = selectedRumorNpcId === npc.id;
                    return (
                      <div
                        key={npc.id}
                        onClick={() => setSelectedRumorNpcId(npc.id)}
                        className={`p-4 rounded-2xl border-2 cursor-pointer transition-all ${
                          selected
                            ? 'bg-[#f7e6c4] text-[#3d1e0d] border-red-700 shadow-xl scale-[1.02]'
                            : 'bg-[#452210] text-amber-100 border-amber-600/50 hover:border-amber-400'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-serif font-black text-base">{npc.name}</span>
                          <span className="text-xs font-bold px-2 py-0.5 rounded bg-red-900 text-amber-100">
                            {npc.faction}
                          </span>
                        </div>
                        <div className="text-xs opacity-80 mt-0.5">{npc.title}</div>
                        <div className="mt-2">
                          <div className="flex justify-between text-xs font-extrabold mb-1">
                            <span>Danh vọng hiện tại:</span>
                            <span>
                              {npc.reputation}/{npc.maxReputation}
                            </span>
                          </div>
                          <div className="h-2.5 bg-black/50 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-emerald-500 to-amber-400 transition-all duration-500"
                              style={{ width: `${(npc.reputation / npc.maxReputation) * 100}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Right 7 Cols: Pinned Paper Rumor Notices */}
                <div className="col-span-7 flex flex-col justify-between">
                  <div>
                    <h3 className="font-serif font-black text-lg text-amber-300 mb-3">
                      2. Chọn Tờ Cáo Thị Tin Đồn Để Dán Lên Bảng Gỗ
                    </h3>
                    <div className="grid grid-cols-1 gap-3">
                      {RUMOR_TYPES.map((rumor) => {
                        const selected = selectedRumorId === rumor.id;
                        return (
                          <div
                            key={rumor.id}
                            onClick={() => setSelectedRumorId(rumor.id)}
                            className={`relative p-4 rounded-xl border-2 cursor-pointer transition-all bg-[#f9ecd2] text-[#3d1e0d] shadow-md ${
                              selected
                                ? 'border-red-700 ring-4 ring-amber-400/60'
                                : 'border-[#b8894c] opacity-85 hover:opacity-100'
                            }`}
                          >
                            {/* Red Tack Pin at top center */}
                            <div className="absolute -top-2 left-1/2 -translate-x-1/2 w-4 h-4 rounded-full bg-red-700 border border-amber-200 shadow" />
                            <div className="flex items-center justify-between">
                              <span className="font-serif font-black text-lg text-[#7f1717]">
                                📌 {rumor.name}
                              </span>
                              <span className="px-2.5 py-0.5 rounded-full bg-red-800 text-amber-100 text-xs font-black">
                                Danh vọng -{rumor.reputationPenalty}
                              </span>
                            </div>
                            <p className="text-xs text-[#5c2c16] mt-1 font-medium">
                              {rumor.desc}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Action Footer */}
                  <div className="mt-6 pt-4 border-t border-amber-500/40 flex items-center justify-between">
                    <div className="text-xs text-amber-200">
                      Tiêu hao vật phẩm:{' '}
                      <strong className="text-yellow-300">
                        Thẻ Tin Đồn ({rumorTickets}/1)
                      </strong>
                    </div>
                    <button
                      onClick={handleTriggerRumor}
                      disabled={rumorTickets < 1}
                      className={`px-8 py-3 rounded-2xl font-serif font-black text-lg border-2 shadow-xl transition-all ${
                        rumorTickets < 1
                          ? 'bg-stone-700 border-stone-500 text-stone-400 cursor-not-allowed'
                          : 'bg-gradient-to-r from-red-700 via-amber-600 to-red-700 border-yellow-300 text-white hover:scale-105'
                      }`}
                    >
                      🔥 Tung Tin Đồn Ngay (-1 Thẻ)
                    </button>
                  </div>
                </div>
              </div>

              {/* Short Cutscene Overlay When Rumor is Spread */}
              <AnimatePresence>
                {gossipCutscene && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 z-30 bg-black/90 flex flex-col items-center justify-center p-8 text-center"
                  >
                    <div className="text-xs font-black uppercase tracking-widest text-amber-400 mb-2">
                      🎬 Cắt Cảnh Thị Trường Xôn Xao Bàn Tán
                    </div>
                    <h3 className="font-serif font-black text-3xl text-yellow-300 mb-6">
                      Lời Đồn Về {gossipCutscene.npcName} Lan Truyền Khắp Kinh Thành!
                    </h3>

                    <div className="max-w-2xl space-y-3 mb-6">
                      {gossipCutscene.quotes.map((q, idx) => (
                        <motion.div
                          key={idx}
                          initial={{ x: idx % 2 === 0 ? -40 : 40, opacity: 0 }}
                          animate={{ x: 0, opacity: 1 }}
                          transition={{ delay: idx * 0.35 }}
                          className="p-3.5 rounded-2xl bg-[#f7e6c4] text-[#3d1e0d] border-2 border-amber-500 font-medium text-sm shadow-lg"
                        >
                          🗣️ <strong>Bá tánh &amp; Quan viên bàn tán:</strong> “{q}”
                        </motion.div>
                      ))}
                    </div>

                    <div className="px-6 py-2 rounded-full bg-red-800 border-2 border-yellow-300 text-white font-black text-lg mb-6 shadow-xl">
                      📉 Danh vọng của {gossipCutscene.npcName} giảm -{gossipCutscene.penalty}!
                    </div>

                    <button
                      onClick={() => setGossipCutscene(null)}
                      className="px-8 py-2.5 rounded-xl bg-amber-500 text-amber-950 font-black text-sm hover:bg-yellow-400"
                    >
                      Đóng Cắt Cảnh
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ================= LEVEL-UP REWARDS MODAL ("PHÚC LỢI TĂNG CẤP") ================= */}
      <AnimatePresence>
        {isRewardsModalOpen && (
          <div
            onClick={(e) => {
              e.stopPropagation();
              setIsRewardsModalOpen(false);
            }}
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-6"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[1120px] h-[680px] bg-gradient-to-b from-[#f9ebd0] to-[#e4c690] border-8 border-[#5c2c16] rounded-3xl shadow-2xl flex flex-col overflow-hidden text-[#3d1e0d]"
            >
              {/* Header */}
              <div className="h-18 bg-gradient-to-r from-red-900 via-red-800 to-red-900 px-8 py-4 border-b-4 border-amber-400 flex items-center justify-between text-amber-100">
                <div className="flex items-center gap-3">
                  <Award className="w-7 h-7 text-yellow-300" />
                  <h2 className="font-serif font-black text-2xl">
                    Phúc Lợi Tăng Cấp &amp; Ban Thưởng Triều Đình
                  </h2>
                </div>
                <button
                  onClick={() => setIsRewardsModalOpen(false)}
                  className="w-10 h-10 rounded-full bg-black/40 border-2 border-amber-300 flex items-center justify-center"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Body: Left Tabs + Right Level Milestones (Lv.10, Lv.14, Lv.25) */}
              <div className="flex-1 flex overflow-hidden">
                {/* Left Vertical Tabs */}
                <div className="w-64 bg-[#5c2c16] p-4 space-y-2 border-r-4 border-amber-500/60">
                  <button
                    onClick={() => setRewardsSideTab('level')}
                    className={`w-full text-left px-4 py-3.5 rounded-2xl font-serif font-black text-base transition-all flex items-center justify-between ${
                      rewardsSideTab === 'level'
                        ? 'bg-gradient-to-r from-amber-400 to-yellow-500 text-amber-950 shadow-lg'
                        : 'text-amber-100/80 hover:bg-white/10'
                    }`}
                  >
                    <span>🎁 Quà Tăng Cấp</span>
                    {unclaimedRewardsCount > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-red-700 text-white text-xs">
                        {unclaimedRewardsCount}
                      </span>
                    )}
                  </button>

                  <button
                    onClick={() => setRewardsSideTab('daily')}
                    className={`w-full text-left px-4 py-3.5 rounded-2xl font-serif font-black text-base transition-all ${
                      rewardsSideTab === 'daily'
                        ? 'bg-gradient-to-r from-amber-400 to-yellow-500 text-amber-950 shadow-lg'
                        : 'text-amber-100/80 hover:bg-white/10'
                    }`}
                  >
                    📅 Điểm Danh Tháng
                  </button>

                  <button
                    onClick={() => setRewardsSideTab('nobility')}
                    className={`w-full text-left px-4 py-3.5 rounded-2xl font-serif font-black text-base transition-all ${
                      rewardsSideTab === 'nobility'
                        ? 'bg-gradient-to-r from-amber-400 to-yellow-500 text-amber-950 shadow-lg'
                        : 'text-amber-100/80 hover:bg-white/10'
                    }`}
                  >
                    👑 Lộc Vị Quan Phẩm
                  </button>
                </div>

                {/* Right Milestones List */}
                <div className="flex-1 p-6 overflow-y-auto space-y-4">
                  {levelRewards.map((tier) => (
                    <div
                      key={tier.id}
                      className="bg-[#fbf0d9] border-2 border-[#b8894c] rounded-2xl p-5 shadow-md flex items-center justify-between gap-6"
                    >
                      <div className="space-y-3 flex-1">
                        <div className="flex items-center gap-3">
                          <span className="px-3 py-1 rounded-xl bg-red-800 text-amber-200 font-black text-sm">
                            Mốc Lv.{tier.levelReq}
                          </span>
                          <h3 className="font-serif font-black text-xl text-[#7f1717]">
                            {tier.title}
                          </h3>
                        </div>

                        {/* Reward Icons Row */}
                        <div className="grid grid-cols-4 gap-3">
                          {tier.rewards.map((rw, rIdx) => (
                            <div
                              key={rIdx}
                              className="bg-[#eed6a7] border border-[#b8894c] rounded-xl p-2.5 flex items-center gap-2.5"
                            >
                              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-amber-700 to-stone-900 border border-amber-300 flex items-center justify-center text-lg shrink-0">
                                {rw.type === 'gold'
                                  ? '🪙'
                                  : rw.type === 'silver'
                                  ? '🥈'
                                  : rw.type === 'exp'
                                  ? '🏺'
                                  : rw.type === 'shard'
                                  ? '🧩'
                                  : '🧶'}
                              </div>
                              <div>
                                <div className="text-xs font-black text-[#3d1e0d] leading-tight">
                                  {rw.name}
                                </div>
                                <div className="text-[11px] font-bold text-red-800">
                                  {rw.amount}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Claim Button */}
                      <div>
                        {tier.claimed ? (
                          <div className="px-6 py-3 rounded-2xl bg-emerald-800/90 text-emerald-100 font-black text-sm border border-emerald-400 flex items-center gap-1.5">
                            <CheckCircle2 className="w-5 h-5" />
                            <span>Đã Nhận</span>
                          </div>
                        ) : (
                          <button
                            onClick={() => onClaimLevelReward(tier.id)}
                            className="px-8 py-3.5 rounded-2xl bg-gradient-to-r from-red-700 via-amber-600 to-red-700 hover:scale-105 text-white font-serif font-black text-lg border-2 border-yellow-300 shadow-xl transition-transform"
                          >
                            Nhận Thưởng
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

