import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  RotateCcw,
  Sword,
  Sparkles,
  X,
  Bot,
  Gamepad2,
} from 'lucide-react';
import { Retainer, FormationSlot } from '../types/game';
import { calculateRetainerStats } from '../data/mockData';
import { CharacterSprite, ELEMENT_BADGE_CONFIG, getCharacterAsset, TransparentVideoLoop } from './CharacterSprite';

interface SquadFormationViewProps {
  retainers: Retainer[];
  formationSlots: FormationSlot[];
  onUpdateFormation: (newSlots: FormationSlot[]) => { powerDelta: number };
  onSelectRetainerForUpgrade: (retainerId: string) => void;
  onOpenCodex: () => void;
  onStartCombat: () => void;
  onBackToExplore: () => void;
}

export const SquadFormationView: React.FC<SquadFormationViewProps> = ({
  retainers,
  formationSlots,
  onUpdateFormation,
  onSelectRetainerForUpgrade,
  onOpenCodex,
  onStartCombat,
  onBackToExplore,
}) => {
  const [isFormationModalOpen, setIsFormationModalOpen] = useState(false);
  const [courtyardBgMode, setCourtyardBgMode] = useState<'courtyard' | 'bridge'>('courtyard');
  const [draggedRetainerId, setDraggedRetainerId] = useState<string | null>(null);
  const [dragSourceGridIndex, setDragSourceGridIndex] = useState<number | null>(null);
  const [selectedRosterRetainerId, setSelectedRosterRetainerId] = useState<string | null>(null);
  const [powerDeltaToast, setPowerDeltaToast] = useState<number | null>(null);

  const ownedRetainers = useMemo(() => retainers.filter((r) => r.owned), [retainers]);

  const totalSquadPower = useMemo(() => {
    return formationSlots.reduce((sum, slot) => {
      if (!slot.retainerId) return sum;
      const r = retainers.find((item) => item.id === slot.retainerId);
      if (!r) return sum;
      return sum + calculateRetainerStats(r).power;
    }, 0);
  }, [formationSlots, retainers]);

  // 6 positions on the stone bridge (2 rows x 3 columns) matching 28b929f3-edd3-4a5c-874b-386248badaf2.png
  // Top row: [4 (Main Character), 1 (Ace), 7 (Normal)]
  // Bottom row: [3 (Normal), 5 (Normal), 0 (Normal)]
  const sixBridgeSlots = useMemo(() => {
    const indices = [4, 1, 7, 3, 5, 0];
    return indices.map((gridIdx) => {
      const slot = formationSlots.find((s) => s.gridIndex === gridIdx)!;
      const retainer = slot?.retainerId
        ? retainers.find((r) => r.id === slot.retainerId) || null
        : null;
      return { slot, retainer };
    });
  }, [formationSlots, retainers]);

  const showDeltaIndicator = (delta: number) => {
    if (delta === 0) return;
    setPowerDeltaToast(delta);
    setTimeout(() => {
      setPowerDeltaToast(null);
    }, 2400);
  };

  const handleDropToGrid = (targetGridIndex: number) => {
    const incomingId = draggedRetainerId || selectedRosterRetainerId;
    if (!incomingId) return;

    const targetSlot = formationSlots.find((s) => s.gridIndex === targetGridIndex);
    if (!targetSlot) return;

    const incomingRetainer = retainers.find((r) => r.id === incomingId);
    if (!incomingRetainer) return;

    if (targetSlot.slotType === 'main' && !incomingRetainer.isMainCharacter) {
      return;
    }
    if (incomingRetainer.isMainCharacter && targetSlot.slotType !== 'main') {
      return;
    }

    const nextSlots = formationSlots.map((s) => ({ ...s }));
    const existingSlotWithIncoming = nextSlots.find((s) => s.retainerId === incomingId);
    const destSlot = nextSlots.find((s) => s.gridIndex === targetGridIndex)!;

    if (dragSourceGridIndex !== null) {
      const sourceSlot = nextSlots.find((s) => s.gridIndex === dragSourceGridIndex);
      if (sourceSlot && sourceSlot.gridIndex !== destSlot.gridIndex) {
        if (sourceSlot.slotType === 'main' || destSlot.slotType === 'main') return;
        const temp = destSlot.retainerId;
        destSlot.retainerId = sourceSlot.retainerId;
        sourceSlot.retainerId = temp;
      }
    } else {
      if (existingSlotWithIncoming && existingSlotWithIncoming.gridIndex !== targetGridIndex) {
        existingSlotWithIncoming.retainerId = destSlot.retainerId;
      }
      destSlot.retainerId = incomingId;
    }

    const res = onUpdateFormation(nextSlots);
    showDeltaIndicator(res.powerDelta);
    setDraggedRetainerId(null);
    setDragSourceGridIndex(null);
    setSelectedRosterRetainerId(null);
  };

  const handleRemoveFromSlot = (gridIndex: number, e: React.MouseEvent) => {
    e.stopPropagation();
    const slot = formationSlots.find((s) => s.gridIndex === gridIndex);
    if (!slot || slot.slotType === 'main' || !slot.retainerId) return;
    const nextSlots = formationSlots.map((s) =>
      s.gridIndex === gridIndex ? { ...s, retainerId: null } : s
    );
    const res = onUpdateFormation(nextSlots);
    showDeltaIndicator(res.powerDelta);
  };

  return (
    <div className="relative w-full h-full overflow-hidden flex flex-col justify-between bg-stone-950 select-none">
      {/* Clean Palace Courtyard Backdrop (No baked purple nameplates) or Bridge view */}
      <img
        src={
          courtyardBgMode === 'courtyard'
            ? '/assets/danh_sach_tuy_tung_clean.jpg'
            : '/assets/28b929f3-edd3-4a5c-874b-386248badaf2.png'
        }
        alt="Đội Hình Tùy Tùng Hoàng Cung"
        className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none hd-crisp-bg"
        draggable={false}
      />

      {/* ================= TOP BAR: Authentic Power Banner & Purple-Gold "Trở Về" Button ================= */}
      <div className="relative z-20 flex items-center justify-between px-6 pt-3">
        {/* Top-Left: Imperial Total Squad Power Banner + Scene Switcher */}
        <div className="flex items-center gap-3">
          <div className="bg-gradient-to-r from-[#b56c2b] via-[#e8b86d] to-[#f7dea8]/95 border-2 border-[#fff2bd] rounded-full pl-2 pr-8 py-1.5 shadow-[0_6px_20px_rgba(0,0,0,0.65)] flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#d9483b] via-[#9c1d13] to-[#560f09] border-2 border-[#fce79c] flex flex-col items-center justify-center text-[10px] font-serif font-black text-[#fce79c] leading-none shadow-md">
              <span>LỰC</span>
              <span>CHIẾN</span>
            </div>
            <div className="font-serif font-black text-4xl text-[#5c190b] tracking-wider drop-shadow-[0_1px_1px_rgba(255,255,255,0.9)]">
              {totalSquadPower.toLocaleString()}
            </div>
          </div>

          <button
            onClick={() =>
              setCourtyardBgMode((m) => (m === 'courtyard' ? 'bridge' : 'courtyard'))
            }
            className="px-3.5 py-2 rounded-xl bg-black/65 hover:bg-amber-950/90 border border-amber-400/70 text-amber-200 text-xs font-bold shadow-lg transition-all"
            title="Đổi phông nền Sân Chầu / Cầu Đá"
          >
            🏯 Đổi Cảnh: {courtyardBgMode === 'courtyard' ? 'Sân Chầu Tùy Tùng' : 'Cầu Đá Hoàng Cung'}
          </button>

          {/* Instant Green/Red Delta Floating Indicator */}
          <AnimatePresence>
            {powerDeltaToast !== null && (
              <motion.div
                initial={{ opacity: 0, x: -20, scale: 0.8 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, y: -15 }}
                className={`px-4 py-2 rounded-xl font-black text-xl border-2 shadow-xl ${powerDeltaToast >= 0
                  ? 'bg-emerald-900/95 border-emerald-400 text-emerald-300'
                  : 'bg-rose-900/95 border-rose-400 text-rose-200'
                  }`}
              >
                {powerDeltaToast >= 0
                  ? `+${powerDeltaToast.toLocaleString()}`
                  : powerDeltaToast.toLocaleString()}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Top-Right: Authentic Circular Purple-Gold "Trở Về" Button */}
        <button
          onClick={onBackToExplore}
          className="w-20 h-20 rounded-full bg-gradient-to-b from-[#7a4b8c] via-[#512b63] to-[#2e143d] border-4 border-[#e5b85c] text-[#fce79c] flex flex-col items-center justify-center shadow-[0_8px_25px_rgba(0,0,0,0.85)] hover:scale-105 transition-transform"
        >
          <RotateCcw className="w-8 h-8 text-[#fce79c] stroke-[2.8]" />
          <span className="font-serif font-black text-xs text-white drop-shadow mt-0.5">
            Trở Về
          </span>
        </button>
      </div>

      {/* ================= CENTER COURTYARD: 6 SQUAD POSITIONS (2 ROWS x 3 COLUMNS) ================= */}
      <div className="relative z-20 flex-1 flex flex-col justify-center px-16 py-1">
        <div className="grid grid-cols-3 gap-x-16 gap-y-8 max-w-[1380px] mx-auto w-full">
          {sixBridgeSlots.map(({ slot, retainer }, idx) => {
            const isAce = slot.slotType === 'ace';
            const isMain = slot.slotType === 'main';

            return (
              <div
                key={slot.gridIndex}
                className="relative flex flex-col items-center justify-end h-64 group"
              >
                {retainer ? (
                  /* Active Retainer Standing on Stone Pedestal with Cutout Transparency & Video Motion */
                  <motion.div
                    whileHover={{ y: -6 }}
                    onClick={() => onSelectRetainerForUpgrade(retainer.id)}
                    className="cursor-pointer flex flex-col items-center"
                  >
                    {/* Floating Name Bar matching Danh sách tùy tùng.png purple-gold banner */}
                    <div className="mb-1 flex items-center bg-gradient-to-r from-[#2c1654]/95 via-[#4b277a]/95 to-[#2c1654]/95 border-2 border-[#e5b85c] pr-3 rounded-full shadow-[0_4px_14px_rgba(0,0,0,0.9)]">
                      {/* Blue Diamond Level Badge */}
                      <div className="w-8 h-8 -ml-1 rotate-45 bg-[#1e295b] border-2 border-[#e5b85c] flex items-center justify-center shadow">
                        <span className="-rotate-45 font-serif font-black text-xs text-white">
                          {retainer.level}
                        </span>
                      </div>
                      <span className="font-serif font-extrabold text-sm text-[#fff2bd] px-2.5">
                        {retainer.name}
                      </span>
                      <span
                        className={`w-6 h-6 rounded-full text-xs flex items-center justify-center border ${ELEMENT_BADGE_CONFIG[retainer.element].bg
                          } ${ELEMENT_BADGE_CONFIG[retainer.element].border}`}
                      >
                        {ELEMENT_BADGE_CONFIG[retainer.element].icon}
                      </span>
                      {isMain && (
                        <span className="ml-1.5 px-1.5 py-0.5 rounded bg-red-600 text-[9px] font-black text-yellow-200 uppercase">
                          Chủ Quân
                        </span>
                      )}
                      {isAce && (
                        <span className="ml-1.5 px-1.5 py-0.5 rounded bg-purple-600 text-[9px] font-black text-purple-100 uppercase">
                          Chủ Lực
                        </span>
                      )}
                    </div>

                    {/* Squad Character Visual: Uses dedicated lightweight squadVideoLoop (Người thứ 2) if available, otherwise clean static cutout */}
                    {getCharacterAsset(retainer.id).squadVideoLoop ? (
                      <div className="relative w-44 h-56 flex items-end justify-center z-10 pointer-events-none">
                        <TransparentVideoLoop
                          retainerId={`${retainer.id}-squad`}
                          videoSrc={getCharacterAsset(retainer.id).squadVideoLoop!}
                          keyMode="green"
                          skipStartSeconds={0.1}
                          fallbackImg={getCharacterAsset(retainer.id).cutout}
                        />
                      </div>
                    ) : (
                      <CharacterSprite
                        id={retainer.id}
                        name={retainer.name}
                        element={retainer.element}
                        themeColor={retainer.themeColor}
                        accentColor={retainer.accentColor}
                        weaponLabel={retainer.weaponLabel}
                        size="md"
                        variant="cutout"
                        disableCardFrame
                        disableVideo
                        className="z-10"
                      />
                    )}

                    {/* Authentic Đông Sơn Bronze Drum Stone Pedestal + Glowing Role Aura */}
                    <div className="relative -mt-10 flex flex-col items-center justify-center pointer-events-none">
                      <img
                        src="/assets/pedestal_dong_son.png"
                        alt="Bệ Đá Trống Đồng Đông Sơn"
                        className={`w-48 h-auto object-contain select-none ${isMain
                          ? 'drop-shadow-[0_0_16px_rgba(250,204,21,0.75)]'
                          : isAce
                            ? 'drop-shadow-[0_0_16px_rgba(192,132,252,0.75)]'
                            : 'drop-shadow-[0_6px_12px_rgba(0,0,0,0.8)]'
                          }`}
                        draggable={false}
                      />
                      <span className="absolute bottom-2 text-[10px] font-bold text-amber-100 bg-black/60 px-2 py-0.5 rounded-full opacity-0 group-hover:opacity-100 transition-opacity drop-shadow">
                        Chạm để Bồi Dưỡng
                      </span>
                    </div>
                  </motion.div>
                ) : (
                  /* EMPTY POSITION: Authentic Dark-Purple Silhouette + White/Red "TRỐNG" Label on Đông Sơn Pedestal */
                  <motion.div
                    whileHover={{ scale: 1.05 }}
                    onClick={() => setIsFormationModalOpen(true)}
                    className="cursor-pointer flex flex-col items-center justify-end"
                  >
                    <div className="relative flex flex-col items-center justify-center z-10">
                      <svg
                        viewBox="0 0 140 200"
                        className="w-36 h-48 drop-shadow-[0_8px_16px_rgba(0,0,0,0.75)]"
                      >
                        <path
                          d="M 70 18 C 58 18 52 28 52 38 C 52 46 56 52 60 56 L 36 88 L 44 108 L 52 98 L 32 188 L 108 188 L 88 98 L 96 108 L 104 88 L 80 56 C 84 52 88 46 88 38 C 88 28 82 18 70 18 Z"
                          fill="#2e0927"
                          stroke="#581c4f"
                          strokeWidth="2"
                        />
                        {idx % 2 === 1 && (
                          <ellipse
                            cx="70"
                            cy="26"
                            rx="28"
                            ry="6"
                            fill="#2e0927"
                            stroke="#581c4f"
                            strokeWidth="2"
                          />
                        )}
                      </svg>

                      {/* Authentic "TRỐNG" Text Overlay with Crimson Stroke */}
                      <span
                        className="absolute top-1/2 -translate-y-1/2 font-sans font-black text-2xl tracking-wider text-white"
                        style={{
                          textShadow:
                            '-2px -2px 0 #6e100c, 2px -2px 0 #6e100c, -2px 2px 0 #6e100c, 2px 2px 0 #6e100c, 0 4px 8px rgba(0,0,0,0.9)',
                        }}
                      >
                        TRỐNG
                      </span>
                    </div>
                    <img
                      src="/assets/pedestal_dong_son.png"
                      alt="Bệ Đá Trống Đồng Đông Sơn"
                      className="w-44 h-auto -mt-10 object-contain opacity-90 drop-shadow-[0_6px_12px_rgba(0,0,0,0.8)] pointer-events-none select-none"
                      draggable={false}
                    />

                    <div className="w-32 h-6 -mt-3 rounded-[100%] bg-purple-950/80 border border-purple-400/70 flex items-center justify-center text-[10px] text-purple-200 font-bold shadow">
                      + Bấm để Bố Trận
                    </div>
                  </motion.div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* ================= BOTTOM DOCK matching 28b929f3...png: "Bố Trận" & "Tùy Tùng" icons + 6 Stone Discs + "Khai Chiến" ================= */}
      <div className="relative z-20 h-28 bg-gradient-to-t from-black/85 via-black/45 to-transparent px-12 flex items-end justify-between pb-3">
        {/* Left Authentic Dock Icons: Bố Trận & Tùy Tùng */}
        <div className="flex items-end gap-5">
          <button
            onClick={() => setIsFormationModalOpen(true)}
            className="group flex flex-col items-center hover:scale-110 transition-transform"
          >
            <img
              src="/assets/cropped/icon_bo_tran.png"
              alt="Bố Trận"
              className="w-20 h-20 rounded-2xl border-2 border-[#f0c76e] shadow-[0_6px_18px_rgba(0,0,0,0.85)] object-cover"
            />
          </button>

          <button
            onClick={onOpenCodex}
            className="group flex flex-col items-center hover:scale-110 transition-transform"
          >
            <img
              src="/assets/cropped/icon_tuy_tung.png"
              alt="Tùy Tùng"
              className="w-20 h-20 rounded-2xl border-2 border-[#f0c76e] shadow-[0_6px_18px_rgba(0,0,0,0.85)] object-cover"
            />
          </button>
        </div>

        {/* Center 6 Stone Pedestal Discs Tray (matching bottom of reference image) */}
        <div className="hidden xl:flex items-center gap-4 bg-gradient-to-b from-[#7a7d80]/90 to-[#4b4e52]/95 border-t-4 border-x-4 border-[#9e7442] px-8 py-3 rounded-t-3xl shadow-2xl">
          {sixBridgeSlots.map(({ slot, retainer }) => {
            const headAsset = retainer ? getCharacterAsset(retainer.id).head : null;
            return (
              <div
                key={slot.gridIndex}
                onClick={() =>
                  retainer
                    ? onSelectRetainerForUpgrade(retainer.id)
                    : setIsFormationModalOpen(true)
                }
                className={`w-13 h-13 rounded-full border-2 flex items-center justify-center cursor-pointer transition-transform hover:scale-110 overflow-hidden shadow-inner ${retainer
                  ? 'border-[#f5c558] ring-2 ring-red-800'
                  : 'bg-gradient-to-b from-stone-600 to-stone-800 border-stone-400 text-xs text-stone-300'
                  }`}
                title={retainer ? `${retainer.name} (Click Bồi Dưỡng)` : 'Vị trí trống (Click Bố Trận)'}
              >
                {retainer && headAsset ? (
                  <img src={headAsset} alt={retainer.name} className="w-full h-full object-cover" />
                ) : (
                  <span className="font-bold text-[10px]">TRỐNG</span>
                )}
              </div>
            );
          })}
        </div>

        {/* Right: Enter Semi-Manual Turn-Based Combat Button */}
        <button
          onClick={onStartCombat}
          className="flex items-center gap-3 px-7 py-3.5 rounded-2xl bg-gradient-to-r from-[#8c1812] via-[#c74227] to-[#8c1812] border-2 border-[#f5c558] text-[#fff2bd] font-serif font-black text-lg shadow-[0_0_25px_rgba(239,68,68,0.75)] hover:scale-105 transition-transform mb-1"
        >
          <Sword className="w-6 h-6 text-yellow-300" />
          <span>Khai Chiến (Vào Trận)</span>
        </button>
      </div>

      {/* ================= DRAG-AND-DROP 3x3 ISOMETRIC FORMATION MODAL ================= */}
      <AnimatePresence>
        {isFormationModalOpen && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-6">
            <motion.div
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.92, opacity: 0 }}
              className="w-full max-w-[1380px] h-[800px] bg-gradient-to-b from-[#f6e6c6] via-[#ecd3a2] to-[#dec089] border-8 border-[#5c2c16] rounded-3xl shadow-2xl flex flex-col overflow-hidden"
            >
              {/* Modal Header */}
              <div className="h-20 bg-gradient-to-r from-[#4a2210] via-[#7c1d1d] to-[#4a2210] border-b-4 border-amber-400 px-8 flex items-center justify-between text-amber-100">
                <div className="flex items-center gap-4">
                  <h2 className="font-serif font-black text-2xl text-amber-200">
                    Bố Trận Chiến Thuật (9 Bệ Tròn Isometric 3x3)
                  </h2>
                  <div className="flex items-center gap-3 bg-black/45 px-4 py-1.5 rounded-xl border border-amber-400/60">
                    <span className="text-xs font-bold text-amber-200">Tổng Lực Chiến:</span>
                    <span className="font-black text-xl text-yellow-300">
                      ⚔️ {totalSquadPower.toLocaleString()}
                    </span>
                    {powerDeltaToast !== null && (
                      <span
                        className={`ml-2 px-2.5 py-0.5 rounded-full text-xs font-black ${powerDeltaToast >= 0
                          ? 'bg-emerald-600 text-white'
                          : 'bg-rose-600 text-white'
                          }`}
                      >
                        {powerDeltaToast >= 0
                          ? `+${powerDeltaToast.toLocaleString()}`
                          : powerDeltaToast.toLocaleString()}
                      </span>
                    )}
                  </div>
                </div>

                <button
                  onClick={() => setIsFormationModalOpen(false)}
                  className="w-11 h-11 rounded-full bg-red-800 hover:bg-red-700 border-2 border-amber-300 flex items-center justify-center text-amber-100 shadow-lg"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              {/* Modal Body: Left Roster List (36%) + Right 3x3 Isometric Grid (64%) */}
              <div className="flex-1 flex overflow-hidden">
                {/* LEFT: Scrollable List of Owned Retainers with Real Cropped Head Avatars */}
                <div className="w-[36%] bg-[#e8cd9c] border-r-4 border-[#8c5828] p-5 flex flex-col">
                  <div className="mb-3">
                    <h3 className="font-serif font-black text-lg text-[#5c2c16]">
                      Danh Sách Tùy Tùng Đang Sở Hữu ({ownedRetainers.length})
                    </h3>
                    <p className="text-xs text-[#6e4720] font-semibold">
                      Kéo thẻ tướng thả vào bệ tròn bên phải (hoặc click chọn tướng rồi click bệ tròn)
                    </p>
                  </div>

                  <div className="flex-1 overflow-y-auto space-y-3 pr-1">
                    {ownedRetainers.map((r) => {
                      const stats = calculateRetainerStats(r);
                      const deployedSlot = formationSlots.find((s) => s.retainerId === r.id);
                      const isSelected = selectedRosterRetainerId === r.id;
                      const elemBadge = ELEMENT_BADGE_CONFIG[r.element];
                      const rAsset = getCharacterAsset(r.id);

                      return (
                        <div
                          key={r.id}
                          draggable={!r.isMainCharacter}
                          onDragStart={() => {
                            setDraggedRetainerId(r.id);
                            setDragSourceGridIndex(null);
                          }}
                          onClick={() => {
                            if (!r.isMainCharacter) {
                              setSelectedRosterRetainerId(
                                selectedRosterRetainerId === r.id ? null : r.id
                              );
                            }
                          }}
                          className={`p-3 rounded-2xl border-2 transition-all flex items-center justify-between cursor-grab active:cursor-grabbing ${isSelected
                            ? 'bg-amber-100 border-red-700 shadow-lg scale-[1.02]'
                            : deployedSlot
                              ? 'bg-[#f4e2c1] border-amber-700/70'
                              : 'bg-[#fbf0d9] border-[#c29b61] hover:border-amber-600'
                            }`}
                        >
                          <div className="flex items-center gap-3">
                            <div className="w-14 h-14 rounded-2xl border-2 border-amber-500 relative shadow overflow-hidden bg-stone-900">
                              <img
                                src={rAsset.head}
                                alt={r.name}
                                className="w-full h-full object-cover"
                                draggable={false}
                              />
                              <span
                                className={`absolute top-0 left-0 w-5 h-5 rounded-br-lg border-r border-b text-[10px] flex items-center justify-center ${elemBadge.bg}`}
                              >
                                {elemBadge.icon}
                              </span>
                            </div>

                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-serif font-black text-base text-[#3d1e0d]">
                                  {r.name}
                                </span>
                                <span className="px-1.5 py-0.5 rounded bg-red-900 text-amber-100 text-[10px] font-bold">
                                  Lv.{r.level}
                                </span>
                              </div>
                              <div className="text-xs font-bold text-[#7f1717]">
                                ⚔️ Lực chiến: {stats.power.toLocaleString()}
                              </div>
                              <div className="text-[11px] text-[#6e4720]">
                                Vai trò: {r.roleClass} • {r.roleTag}
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-col items-end gap-1">
                            {deployedSlot ? (
                              <span
                                className={`px-2.5 py-1 rounded-lg text-[10px] font-black border ${deployedSlot.slotType === 'main'
                                  ? 'bg-red-800 text-yellow-200 border-yellow-300'
                                  : deployedSlot.slotType === 'ace'
                                    ? 'bg-purple-800 text-purple-100 border-purple-300'
                                    : 'bg-amber-700 text-amber-100 border-amber-300'
                                  }`}
                              >
                                {deployedSlot.slotType === 'main'
                                  ? 'Bệ Đỏ (Chính)'
                                  : deployedSlot.slotType === 'ace'
                                    ? 'Bệ Tím (Chủ Lực)'
                                    : `Ô #${deployedSlot.gridIndex + 1} (AI)`}
                              </span>
                            ) : (
                              <span className="px-2.5 py-1 rounded-lg bg-stone-300 text-stone-700 text-[10px] font-bold">
                                Chưa xuất trận
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* RIGHT: Isometric Arena with 9 Circular Pedestals (3x3) */}
                <div className="flex-1 bg-gradient-to-br from-[#23120b] via-[#3b1d11] to-[#1a0d07] p-6 flex flex-col justify-between relative overflow-hidden">
                  {/* Legend of the 3 Pedestal Types */}
                  <div className="grid grid-cols-3 gap-3 z-20">
                    <div className="bg-red-950/85 border-2 border-yellow-400 rounded-2xl p-3 flex items-center gap-3 text-amber-100">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-red-600 to-yellow-500 border-2 border-yellow-200 flex items-center justify-center shrink-0">
                        <Gamepad2 className="w-5 h-5 text-white" />
                      </div>
                      <div>
                        <div className="text-xs font-black text-yellow-300">
                          1. Bệ Đỏ / Vàng Nhạt (Cố định)
                        </div>
                        <div className="text-[11px] text-amber-100/85">
                          Vị trí Nhân Vật Chính (Điều khiển tay trong trận)
                        </div>
                      </div>
                    </div>

                    <div className="bg-purple-950/85 border-2 border-purple-400 rounded-2xl p-3 flex items-center gap-3 text-purple-100">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-600 to-fuchsia-800 border-2 border-purple-200 flex items-center justify-center shrink-0">
                        <Sparkles className="w-5 h-5 text-white" />
                      </div>
                      <div>
                        <div className="text-xs font-black text-purple-300">
                          2. Bệ Tím (1 Ô Chủ Lực)
                        </div>
                        <div className="text-[11px] text-purple-100/85">
                          Cho phép người chơi chọn chiêu bằng tay trong trận
                        </div>
                      </div>
                    </div>

                    <div className="bg-amber-950/85 border-2 border-orange-400 rounded-2xl p-3 flex items-center gap-3 text-orange-100">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-orange-500 to-amber-800 border-2 border-orange-200 flex items-center justify-center shrink-0">
                        <Bot className="w-5 h-5 text-white" />
                      </div>
                      <div>
                        <div className="text-xs font-black text-orange-300">
                          3. Bệ Cam (Tùy Tùng Thường)
                        </div>
                        <div className="text-[11px] text-orange-100/85">
                          Các vị trí còn lại (AI tự động thi triển kỹ năng)
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 3x3 Isometric Stage Floor */}
                  <div className="flex-1 flex items-center justify-center relative my-2">
                    <div
                      className="w-[680px] h-[420px] grid grid-cols-3 grid-rows-3 gap-6 p-6 rounded-3xl border-4 border-amber-500/40 bg-gradient-to-b from-red-950/40 via-amber-900/20 to-stone-900/60 shadow-[0_25px_60px_rgba(0,0,0,0.9)]"
                      style={{
                        transform: 'perspective(900px) rotateX(18deg)',
                      }}
                    >
                      {formationSlots.map((slot) => {
                        const occupant = slot.retainerId
                          ? retainers.find((r) => r.id === slot.retainerId)
                          : null;
                        const occAsset = occupant ? getCharacterAsset(occupant.id) : null;

                        const pedestalStyle =
                          slot.slotType === 'main'
                            ? 'from-red-600 via-amber-500 to-red-900 border-yellow-300 shadow-[0_0_25px_rgba(250,204,21,0.55)]'
                            : slot.slotType === 'ace'
                              ? 'from-purple-600 via-fuchsia-700 to-indigo-950 border-purple-300 shadow-[0_0_25px_rgba(192,132,252,0.65)]'
                              : 'from-orange-500 via-amber-700 to-stone-900 border-orange-300 shadow-[0_0_15px_rgba(249,115,22,0.35)]';

                        const slotBadgeLabel =
                          slot.slotType === 'main'
                            ? 'Bệ Đỏ/Vàng • Nhân Vật Chính'
                            : slot.slotType === 'ace'
                              ? 'Bệ Tím • Chủ Lực (Điều Khiển Tay)'
                              : `Bệ Cam #${slot.gridIndex + 1} • AI Tự Đánh`;

                        return (
                          <div
                            key={slot.gridIndex}
                            onDragOver={(e) => e.preventDefault()}
                            onDrop={() => handleDropToGrid(slot.gridIndex)}
                            onClick={() => handleDropToGrid(slot.gridIndex)}
                            className="relative flex flex-col items-center justify-center group cursor-pointer select-none"
                          >
                            {/* Circular Isometric Pedestal */}
                            <div
                              className={`w-44 h-24 rounded-[100%] bg-gradient-to-b ${pedestalStyle} border-4 flex flex-col items-center justify-center relative transition-transform group-hover:scale-105`}
                            >
                              <div className="w-36 h-16 rounded-[100%] border border-white/30 flex items-center justify-center" />
                            </div>

                            {/* Occupant Card Floating Above Pedestal */}
                            {occupant && occAsset ? (
                              <div
                                draggable={!occupant.isMainCharacter}
                                onDragStart={(e) => {
                                  e.stopPropagation();
                                  setDraggedRetainerId(occupant.id);
                                  setDragSourceGridIndex(slot.gridIndex);
                                }}
                                className="absolute -top-6 flex flex-col items-center z-20"
                              >
                                <div className="relative w-16 h-16 rounded-2xl bg-stone-900 border-2 border-amber-300 flex items-center justify-center shadow-xl overflow-hidden">
                                  <img
                                    src={occAsset.head}
                                    alt={occupant.name}
                                    className="w-full h-full object-cover"
                                    draggable={false}
                                  />
                                  {!occupant.isMainCharacter && (
                                    <button
                                      onClick={(e) => handleRemoveFromSlot(slot.gridIndex, e)}
                                      className="absolute top-0 right-0 w-5 h-5 rounded-bl-lg bg-red-600 text-white text-xs font-bold flex items-center justify-center border-l border-b border-white"
                                      title="Gỡ khỏi trận"
                                    >
                                      ×
                                    </button>
                                  )}
                                </div>
                                <span className="mt-1 px-2.5 py-0.5 rounded-full bg-black/85 border border-amber-400 text-amber-100 font-bold text-xs shadow">
                                  {occupant.name}
                                </span>
                              </div>
                            ) : (
                              <span className="absolute top-6 text-xs font-extrabold text-white/80 pointer-events-none">
                                + Thả Tướng Vào Đây
                              </span>
                            )}

                            {/* Pedestal Type Label */}
                            <span className="mt-1.5 text-[11px] font-bold text-amber-200/90 bg-black/50 px-2.5 py-0.5 rounded-full border border-amber-500/30">
                              {slotBadgeLabel}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Footer Tip */}
                  <div className="flex items-center justify-between text-xs text-amber-200/90 bg-black/40 px-4 py-2.5 rounded-xl border border-amber-500/30">
                    <span>
                      💡 Mẹo: Đặt Danh Tướng mạnh nhất vào <strong>Bệ Tím (Chủ Lực)</strong> để trực tiếp chọn Tuyệt Kỹ Nộ trong trận chiến!
                    </span>
                    <button
                      onClick={() => setIsFormationModalOpen(false)}
                      className="px-5 py-1.5 rounded-lg bg-gradient-to-r from-amber-500 to-yellow-500 text-amber-950 font-black"
                    >
                      Hoàn Tất Bố Trận
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
