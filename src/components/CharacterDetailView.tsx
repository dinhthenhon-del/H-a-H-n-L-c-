import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Heart,
  Sword,
  Shield,
  Zap,
  Flame,
  Droplets,
  Sparkles,
  Check,
  X,
  ArrowUpRight,
  ZoomIn,
  ZoomOut,
  Move,
  SlidersHorizontal,
  Upload,
  Trash2,
  Minimize2,
  Video,
  Save,
} from 'lucide-react';
import { Retainer, ExpPill, Skill } from '../types/game';
import { calculateRetainerStats } from '../data/mockData';
import {
  CharacterSprite,
  ELEMENT_BADGE_CONFIG,
  getAllCustomVideoBlobsFromDB,
  getCharacterAsset,
  getCustomVideoConfig,
  removeCustomCharacterVideo,
  saveCustomCharacterVideo,
  TransparentVideoLoop,
  updateCustomVideoMetadata,
  VideoKeyMode,
} from './CharacterSprite';
import { SkillIconBadge } from './SkillIconBadge';
import savedLayoutsData from '../data/savedLayouts.json';

interface CharacterDetailViewProps {
  retainer: Retainer;
  allRetainers: Retainer[];
  expPills: ExpPill[];
  initialMode: 'codex' | 'upgrade';
  onBack: () => void;
  onSelectRetainer: (id: string) => void;
  onSynthesizeRetainer: (id: string) => void;
  onUpgradeLevel: (
    id: string,
    pillId?: string,
    fastUpgrade?: boolean
  ) => { levelsGained: number; powerDelta: number };
  onActivateOrUpgradeBond: (retainerId: string, bondId: string) => { powerDelta: number };
  onNavigateScreen: (screen: 'explore' | 'combat' | 'codex') => void;
  onGrantFreeFragments: (retainerId: string) => void;
  onOpenFictionalStudio?: (tab?: 'prompts' | 'create') => void;
}

const PILL_IMAGES = [
  '/assets/cropped/pill_1.png',
  '/assets/cropped/pill_2.png',
  '/assets/cropped/pill_3.png',
  '/assets/cropped/pill_4.png',
];

export const CharacterDetailView: React.FC<CharacterDetailViewProps> = ({
  retainer,
  allRetainers,
  expPills,
  initialMode,
  onBack,
  onSelectRetainer,
  onSynthesizeRetainer,
  onUpgradeLevel,
  onActivateOrUpgradeBond,
  onNavigateScreen,
  onGrantFreeFragments,
  onOpenFictionalStudio,
}) => {
  const [viewMode, setViewMode] = useState<'codex' | 'upgrade'>(initialMode);
  const [activeTab, setActiveTab] = useState<'info' | 'bonds'>('info');
  const [stageRenderMode, setStageRenderMode] = useState<'video' | '2k-cutout'>('video');
  const [selectedPillId, setSelectedPillId] = useState<string>(expPills[0]?.id || 'pill-small');
  const [selectedSkill, setSelectedSkill] = useState<Skill | null>(null);
  const [zeroPillPopup, setZeroPillPopup] = useState<ExpPill | null>(null);

  // Interactive Character Stage Transform (Drag X/Y + Zoom Scale + Halo Toggle + Edge Blend + Render Mode + Key Mode) persisted per retainer
  interface StageTransform {
    x: number;
    y: number;
    scale: number;
    showHalo: boolean;
    edgeBlend?: number;
    renderMode?: 'video' | '2k-cutout';
    keyMode?: VideoKeyMode;
    skipStartSeconds?: number;
    lockedVideo?: boolean;
  }
  const STORAGE_KEY = 'cung_dinh_stage_transforms_v1';
  const [stageTransforms, setStageTransforms] = useState<Record<string, StageTransform>>(() => {
    const diskDefaults = ((savedLayoutsData as { transforms?: Record<string, StageTransform> }).transforms ||
      {}) as Record<string, StageTransform>;
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      const localParsed = saved ? JSON.parse(saved) : {};
      return { ...diskDefaults, ...localParsed };
    } catch {
      return diskDefaults;
    }
  });
  const [showTransformPanel, setShowTransformPanel] = useState<boolean>(false);
  const [isDraggingChar, setIsDraggingChar] = useState<boolean>(false);
  const [saveToastVisible, setSaveToastVisible] = useState<boolean>(false);
  const [, setCustomVideoRevision] = useState<number>(0);
  const [uploadKeyMode, setUploadKeyMode] = useState<VideoKeyMode>('white');
  const [uploadSkipSeconds, setUploadSkipSeconds] = useState<number>(0.2);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const dragStartRef = useRef<{
    mouseX: number;
    mouseY: number;
    startX: number;
    startY: number;
  } | null>(null);

  const computed = calculateRetainerStats(retainer);
  const asset = getCharacterAsset(retainer.id);
  const customVideo = getCustomVideoConfig(retainer.id);

  useEffect(() => {
    const onVideoChange = () => setCustomVideoRevision((r) => r + 1);
    window.addEventListener('cung-dinh-custom-video-change', onVideoChange);
    return () => window.removeEventListener('cung-dinh-custom-video-change', onVideoChange);
  }, []);

  useEffect(() => {
    // Always re-read latest saved transforms from localStorage when switching characters or when custom video finishes loading from IndexedDB
    let latestSaved: StageTransform | undefined = stageTransforms[retainer.id];
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed[retainer.id]) {
          latestSaved = parsed[retainer.id];
          setStageTransforms(parsed);
        }
      }
    } catch {
      // ignore
    }

    const savedKeyMode = latestSaved?.keyMode;
    if (customVideo) {
      setUploadKeyMode(savedKeyMode || customVideo.keyMode);
      setUploadSkipSeconds(
        typeof latestSaved?.skipStartSeconds === 'number'
          ? latestSaved.skipStartSeconds
          : customVideo.skipStartSeconds ?? 0.2
      );
    } else {
      setUploadKeyMode(savedKeyMode || asset.videoKeyMode || 'white');
      setUploadSkipSeconds(
        typeof latestSaved?.skipStartSeconds === 'number' ? latestSaved.skipStartSeconds : 0.2
      );
    }

    // If user has saved/locked this character's layout OR character has a video, ALWAYS default to 'video' mode
    if (latestSaved?.lockedVideo || asset.videoLoop || customVideo) {
      setStageRenderMode('video');
    } else if (latestSaved?.renderMode) {
      setStageRenderMode(latestSaved.renderMode);
    } else {
      setStageRenderMode('video');
    }
  }, [retainer.id, customVideo?.fileName, customVideo?.videoUrl]);

  const handleVideoFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    // Default to 'green' for fictional characters or when user toggled "Tách Nền Xanh", otherwise 'white' (or 'black' for Đinh Bộ Lĩnh)
    const cutSec = typeof uploadSkipSeconds === 'number' ? uploadSkipSeconds : 0.2;
    const chosenKey: VideoKeyMode =
      uploadKeyMode === 'green' || retainer.isFictional || asset.videoKeyMode === 'green'
        ? 'green'
        : retainer.id === 'dinh-bo-linh'
        ? 'black'
        : 'white';
    setUploadKeyMode(chosenKey);
    await saveCustomCharacterVideo(retainer.id, file, chosenKey, cutSec);
    setStageRenderMode('video');
    updateCurrentTransform({ renderMode: 'video', keyMode: chosenKey });
    e.target.value = '';
  };

  const [levelUpEffect, setLevelUpEffect] = useState<{ active: boolean; powerDelta: number }>({
    active: false,
    powerDelta: 0,
  });
  const [displayedPower, setDisplayedPower] = useState<number>(0);

  const defaultShowHalo = !(
    retainer.id === 'bui-thi-xuan' ||
    retainer.id === 'ly-cong-uan' ||
    retainer.id === 'dinh-bo-linh' ||
    retainer.id === 'nguyen-du'
  );

  const currentTransform: StageTransform = stageTransforms[retainer.id] || {
    x: 0,
    y: 0,
    scale: 1,
    showHalo: defaultShowHalo,
    edgeBlend: 1.15,
  };

  const updateCurrentTransform = (patch: Partial<StageTransform>) => {
    setStageTransforms((prev) => {
      const existing = prev[retainer.id] || {
        x: 0,
        y: 0,
        scale: 1,
        showHalo: defaultShowHalo,
        edgeBlend: 1.15,
      };
      const updated = {
        ...prev,
        [retainer.id]: { ...existing, ...patch },
      };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      } catch {
        // ignore storage quota errors
      }
      return updated;
    });
  };

  const resetCurrentTransform = () => {
    setStageTransforms((prev) => {
      const next = { ...prev };
      delete next[retainer.id];
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const syncAllSavedLayoutsToDisk = async (transformsToSave: Record<string, StageTransform>) => {
    try {
      await fetch('/api/save-layouts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transforms: transformsToSave }),
      });
      const dbVideos = await getAllCustomVideoBlobsFromDB();
      for (const item of dbVideos) {
        const ext = (item.fileName?.split('.').pop() || 'mp4').toLowerCase();
        const tOverride = transformsToSave[item.retainerId];
        const keyMode = tOverride?.keyMode || item.keyMode || 'white';
        const skipSec = tOverride?.skipStartSeconds ?? item.skipStartSeconds ?? 0.2;
        await fetch(
          `/api/save-custom-video?retainerId=${encodeURIComponent(item.retainerId)}&keyMode=${encodeURIComponent(
            keyMode
          )}&skipStartSeconds=${encodeURIComponent(String(skipSec))}&ext=${encodeURIComponent(ext)}`,
          {
            method: 'POST',
            body: item.blob,
          }
        );
      }
    } catch {
      // ignore if offline or production preview
    }
  };

  const handleSaveLayoutConfig = () => {
    // Always lock the saved interface to 'video' mode permanently across character switches & restarts
    const activeMode: 'video' | '2k-cutout' = 'video';
    setStageRenderMode(activeMode);
    const savedRecord: Record<string, StageTransform> = {
      ...stageTransforms,
      [retainer.id]: {
        ...currentTransform,
        renderMode: 'video',
        keyMode: uploadKeyMode,
        skipStartSeconds: uploadSkipSeconds,
        lockedVideo: true,
      },
    };
    setStageTransforms(savedRecord);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(savedRecord));
    } catch {
      // ignore
    }
    if (customVideo) {
      updateCustomVideoMetadata(retainer.id, {
        keyMode: uploadKeyMode,
        skipStartSeconds: uploadSkipSeconds,
      });
    }
    // Also persist permanently into src/data/savedLayouts.json & public/video/custom/
    syncAllSavedLayoutsToDisk(savedRecord);
    setShowTransformPanel(false);
    setSaveToastVisible(true);
    setTimeout(() => {
      setSaveToastVisible(false);
    }, 2400);
  };

  useEffect(() => {
    if (!isDraggingChar) return;
    const handleMouseMove = (e: MouseEvent) => {
      if (!dragStartRef.current) return;
      const dx = e.clientX - dragStartRef.current.mouseX;
      const dy = e.clientY - dragStartRef.current.mouseY;
      updateCurrentTransform({
        x: Math.round(dragStartRef.current.startX + dx),
        y: Math.round(dragStartRef.current.startY + dy),
      });
    };
    const handleMouseUp = () => {
      setIsDraggingChar(false);
      dragStartRef.current = null;
    };
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDraggingChar, retainer.id]);

  useEffect(() => {
    setViewMode(initialMode);
  }, [initialMode, retainer.id]);

  // Animate real-time power counter
  useEffect(() => {
    const start = displayedPower || computed.power;
    const end = computed.power;
    if (start === end) {
      setDisplayedPower(end);
      return;
    }
    const diff = end - start;
    const steps = 18;
    let currentStep = 0;
    const timer = setInterval(() => {
      currentStep++;
      if (currentStep >= steps) {
        setDisplayedPower(end);
        clearInterval(timer);
      } else {
        setDisplayedPower(Math.round(start + (diff * currentStep) / steps));
      }
    }, 28);
    return () => clearInterval(timer);
  }, [computed.power]);

  const navigableList =
    viewMode === 'upgrade' ? allRetainers.filter((r) => r.owned) : allRetainers;
  const currentIndex = navigableList.findIndex((r) => r.id === retainer.id);

  const handlePrevCharacter = () => {
    if (navigableList.length <= 1) return;
    const prevIdx = (currentIndex - 1 + navigableList.length) % navigableList.length;
    onSelectRetainer(navigableList[prevIdx].id);
  };

  const handleNextCharacter = () => {
    if (navigableList.length <= 1) return;
    const nextIdx = (currentIndex + 1) % navigableList.length;
    onSelectRetainer(navigableList[nextIdx].id);
  };

  const triggerLevelUpVfx = (powerDelta: number) => {
    setLevelUpEffect({ active: true, powerDelta });
    setTimeout(() => {
      setLevelUpEffect({ active: false, powerDelta: 0 });
    }, 1900);
  };

  const handleSingleUpgrade = () => {
    const chosenPill = expPills.find((p) => p.id === selectedPillId);
    if (chosenPill && chosenPill.count === 0) {
      setZeroPillPopup(chosenPill);
      return;
    }
    const res = onUpgradeLevel(retainer.id, selectedPillId, false);
    if (res.powerDelta > 0) {
      triggerLevelUpVfx(res.powerDelta);
    }
  };

  const handleFastUpgrade = () => {
    const totalAvailablePills = expPills.reduce((acc, p) => acc + p.count, 0);
    if (totalAvailablePills === 0) {
      setZeroPillPopup(expPills[3] || expPills[0]);
      return;
    }
    const res = onUpgradeLevel(retainer.id, undefined, true);
    if (res.powerDelta > 0) {
      triggerLevelUpVfx(res.powerDelta);
    }
  };

  const handlePillClick = (pill: ExpPill) => {
    setSelectedPillId(pill.id);
    if (pill.count === 0) {
      setZeroPillPopup(pill);
    }
  };

  const elemStyle = ELEMENT_BADGE_CONFIG[retainer.element];
  const expPercent = Math.min(100, Math.round((retainer.exp / retainer.maxExp) * 100));
  const fragPercent = Math.min(
    100,
    Math.round((retainer.fragments / retainer.maxFragments) * 100)
  );

  // Exact Stone Pedestal Top Surface Coordinates (relative to Left 55% Stage Column)
  // so the character's feet stand squarely ON TOP of the circular stone pedestal
  const pedestalCoords = asset.cleanStageBg.includes('bg_temple')
    ? { left: '47%', bottom: '21%' }
    : asset.cleanStageBg.includes('bg_scholar')
    ? { left: '41%', bottom: '15.5%' }
    : asset.cleanStageBg.includes('bg_palace')
    ? { left: '45%', bottom: '16.5%' }
    : { left: '42%', bottom: '23%' }; // bg_camp.webp

  return (
    <div className="relative w-full h-full flex overflow-hidden bg-stone-950 select-none">
      {/* Ambient Blurred Backdrop for the Right 45% Panel Area */}
      <img
        src={asset.cleanStageBg}
        alt=""
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-cover object-right blur-md brightness-75 pointer-events-none"
        draggable={false}
      />

      {/* Clean Empty Stage Background at True 4:3 Proportion (w-[75%] h-full) so the Stone Pedestal is never over-stretched */}
      <img
        src={asset.cleanStageBg}
        alt={retainer.name}
        className="absolute left-0 top-0 w-[75%] h-full object-cover object-center pointer-events-none hd-crisp-bg transition-all duration-500"
        draggable={false}
      />

      {/* Falling Flower Petals Effect */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-10">
        {Array.from({ length: 14 }).map((_, i) => (
          <div
            key={i}
            className="absolute w-3.5 h-2.5 rounded-full bg-gradient-to-br from-pink-200 via-rose-300 to-pink-400 opacity-80 shadow-sm"
            style={{
              left: `${(i * 7.5) % 95}%`,
              top: `-5%`,
              animation: `petalFall ${6 + (i % 5) * 1.5}s linear infinite`,
              animationDelay: `${i * 0.45}s`,
            }}
          />
        ))}
      </div>

      {/* Top-Right Circular Curved Arrow Back Button (matching reference image) */}
      <button
        onClick={onBack}
        className="absolute top-3 right-5 z-40 w-14 h-14 rounded-full bg-gradient-to-b from-[#9c2b23] via-[#701610] to-[#470a06] border-4 border-[#e0b354] text-[#fce79c] flex items-center justify-center shadow-[0_6px_20px_rgba(0,0,0,0.85)] hover:scale-110 transition-transform"
        title="Quay lại"
      >
        <RotateCcw className="w-7 h-7 stroke-[2.8]" />
      </button>

      {/* ================= LEFT COLUMN (55% - Authentic Character Stage) ================= */}
      <div className="w-[55%] h-full relative flex flex-col justify-between p-6 z-20">
        {/* Top-Left Hanging Wooden Plaques (matching "Chi Tiết / Danh Tướng / Triều Đình" in reference) */}
        <div className="flex items-start gap-3 pt-2">
          <div className="flex flex-col items-center">
            <div className="w-1 h-4 bg-red-800" />
            <button
              onClick={() => setViewMode('codex')}
              className={`w-16 py-3 rounded-xl border-2 font-serif font-extrabold text-sm shadow-xl transition-all flex flex-col items-center leading-tight ${
                viewMode === 'codex'
                  ? 'bg-gradient-to-b from-[#f3dfb6] to-[#d9b87c] border-[#5c2c16] text-[#3b1a08] scale-105'
                  : 'bg-gradient-to-b from-[#69361a] to-[#45210e] border-[#a87b4c] text-[#f3dfb6] hover:brightness-110'
              }`}
            >
              <span>Chi</span>
              <span>Tiết</span>
            </button>
            <div className="w-1 h-3 bg-red-800" />
            <button
              onClick={() => setViewMode('upgrade')}
              className={`w-16 py-3 rounded-xl border-2 font-serif font-extrabold text-sm shadow-xl transition-all flex flex-col items-center leading-tight ${
                viewMode === 'upgrade'
                  ? 'bg-gradient-to-b from-[#f3dfb6] to-[#d9b87c] border-[#5c2c16] text-[#3b1a08] scale-105'
                  : 'bg-gradient-to-b from-[#69361a] to-[#45210e] border-[#a87b4c] text-[#f3dfb6] hover:brightness-110'
              }`}
            >
              <span>Bồi</span>
              <span>Dưỡng</span>
            </button>
            {/* Red tassel */}
            <div className="w-2 h-8 bg-red-700 rounded-b-full border border-amber-400/50 shadow" />
          </div>

          {/* Compact & Collapsible Stage Controls + Custom Video Uploader */}
          <div className="flex flex-col gap-1.5 mt-1 z-40">
            {/* Hidden File Input for Uploading Custom Character Video */}
            <input
              ref={fileInputRef}
              type="file"
              accept="video/mp4,video/webm,video/quicktime,video/*"
              onChange={handleVideoFileUpload}
              className="hidden"
            />

            {/* Top Compact Bar: Always small so user can view overall composition */}
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setShowTransformPanel((v) => !v)}
                className={`px-2.5 py-1.5 rounded-xl border text-xs font-bold shadow-lg transition-all flex items-center gap-1.5 ${
                  showTransformPanel
                    ? 'bg-amber-700/95 border-yellow-300 text-white'
                    : 'bg-black/65 hover:bg-amber-950/90 border-amber-400/75 text-amber-100'
                }`}
                title="Thu gọn hoặc mở bảng chỉnh tỉ lệ & tải video"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-yellow-300" />
                <span>
                  {showTransformPanel
                    ? 'Thu Nhỏ Bảng Công Cụ'
                    : `Chỉnh Tỉ Lệ (${Math.round(currentTransform.scale * 100)}%) & Tải Video`}
                </span>
              </button>

              <button
                onClick={() => fileInputRef.current?.click()}
                className="px-2.5 py-1.5 rounded-xl bg-gradient-to-r from-red-800/90 to-amber-700/90 hover:brightness-110 border border-yellow-300/80 text-yellow-100 text-xs font-bold shadow-lg flex items-center gap-1"
                title="Tải video chuyển động (.mp4/.webm) cho nhân vật này (tự nhận diện & xóa phông trắng/xanh/đen, cắt 0.2s đầu)"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Tải Video Lên</span>
              </button>

              <button
                onClick={() => {
                  const nextKey: VideoKeyMode = uploadKeyMode === 'green' ? 'white' : 'green';
                  setUploadKeyMode(nextKey);
                  updateCurrentTransform({ keyMode: nextKey });
                  if (customVideo) {
                    updateCustomVideoMetadata(retainer.id, { keyMode: nextKey });
                  }
                }}
                className={`px-2.5 py-1.5 rounded-xl border text-xs font-bold shadow-lg flex items-center gap-1 transition-all ${
                  uploadKeyMode === 'green'
                    ? 'bg-gradient-to-r from-lime-600 to-green-700 border-lime-200 text-white ring-2 ring-lime-300/60'
                    : 'bg-black/65 hover:bg-green-950/90 border-lime-400/75 text-lime-200'
                }`}
                title="Bật/Tắt chế độ Tách Nền Xanh Lá (Chroma Key Green Screen) cho video nhân vật"
              >
                <span>🟢 {uploadKeyMode === 'green' ? 'Đang Tách Nền Xanh' : 'Tách Nền Xanh'}</span>
              </button>

              <button
                onClick={handleSaveLayoutConfig}
                className="px-2.5 py-1.5 rounded-xl bg-gradient-to-r from-emerald-800/95 to-teal-700/95 hover:brightness-110 border border-emerald-300/90 text-emerald-50 text-xs font-bold shadow-lg flex items-center gap-1 transition-transform active:scale-95"
                title="Lưu cấu hình giao diện nhân vật này và chốt vĩnh viễn vào mã nguồn dự án"
              >
                <Save className="w-3.5 h-3.5 text-emerald-200" />
                <span>Lưu Giao Diện</span>
              </button>

              <button
                onClick={async () => {
                  await syncAllSavedLayoutsToDisk(stageTransforms);
                  setSaveToastVisible(true);
                  setTimeout(() => setSaveToastVisible(false), 2400);
                }}
                className="px-2.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-700 to-yellow-700 hover:brightness-110 border border-yellow-300 text-yellow-100 text-xs font-bold shadow-lg flex items-center gap-1 transition-transform active:scale-95"
                title="Xuất & lưu toàn bộ vị trí, tỉ lệ và video đã tải của TẤT CẢ tùy tùng vào file code gốc (savedLayouts.json) để không bao giờ mất"
              >
                <span>📥 Chốt Tất Cả Vào Code</span>
              </button>

              {onOpenFictionalStudio && (
                <button
                  onClick={() => onOpenFictionalStudio('prompts')}
                  className="px-2.5 py-1.5 rounded-xl bg-gradient-to-r from-purple-800/95 to-indigo-800/95 hover:brightness-110 border border-yellow-300/85 text-yellow-100 text-xs font-bold shadow-lg flex items-center gap-1"
                  title="Lấy Prompt Gemini tạo video phông xanh #00FF00 cho nhân vật này hoặc tạo thêm Tùy Tùng Giả Tưởng mới"
                >
                  <Sparkles className="w-3.5 h-3.5 text-yellow-300" />
                  <span>Prompt Gemini &amp; Tướng Giả Tưởng</span>
                </button>
              )}

              {asset.videoLoop && (
                <button
                  onClick={() => {
                    const nextMode = stageRenderMode === 'video' ? '2k-cutout' : 'video';
                    setStageRenderMode(nextMode);
                    updateCurrentTransform({ renderMode: nextMode });
                  }}
                  className="px-2.5 py-1.5 rounded-xl bg-black/65 hover:bg-amber-950/90 border border-amber-400/75 text-amber-200 text-xs font-bold shadow-lg transition-all flex items-center gap-1"
                  title="Đổi giữa Video chuyển động và Ảnh 2K Tách Nền"
                >
                  <Video className="w-3.5 h-3.5 text-amber-300" />
                  <span>{stageRenderMode === 'video' ? 'Video' : 'Ảnh 2K'}</span>
                </button>
              )}
            </div>

            {/* Expandable Compact Popover (Can be collapsed anytime to see full stage layout) */}
            <AnimatePresence>
              {showTransformPanel && (
                <motion.div
                  initial={{ opacity: 0, y: -6, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6, scale: 0.96 }}
                  transition={{ duration: 0.15 }}
                  className="bg-black/80 backdrop-blur-md border-2 border-[#e5b85c] rounded-2xl p-3 text-amber-100 shadow-2xl w-[310px] space-y-2.5"
                >
                  {/* Header with Collapse [-] Button */}
                  <div className="flex items-center justify-between border-b border-amber-500/30 pb-1.5">
                    <span className="text-[11px] font-extrabold text-yellow-300 flex items-center gap-1">
                      <Move className="w-3.5 h-3.5" /> Kéo nhân vật hoặc lăn chuột để chỉnh
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={resetCurrentTransform}
                        className="px-2 py-0.5 rounded bg-stone-800 hover:bg-red-800 text-[10px] font-bold text-amber-200 border border-amber-400/40"
                        title="Đặt lại vị trí & tỉ lệ mặc định"
                      >
                        Đặt lại
                      </button>
                      <button
                        onClick={() => setShowTransformPanel(false)}
                        className="px-2 py-0.5 rounded bg-amber-700 hover:bg-amber-600 text-[10px] font-black text-white border border-yellow-300 flex items-center gap-0.5"
                        title="Thu nhỏ bảng này lại để xem toàn cảnh"
                      >
                        <Minimize2 className="w-3 h-3" />
                        <span>Thu nhỏ</span>
                      </button>
                    </div>
                  </div>

                  {/* Section 1: Scale / Position Sliders */}
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] font-bold w-16 text-amber-200">
                        Tỉ lệ ({Math.round(currentTransform.scale * 100)}%):
                      </span>
                      <button
                        onClick={() =>
                          updateCurrentTransform({
                            scale: Math.max(0.35, +(currentTransform.scale - 0.05).toFixed(2)),
                          })
                        }
                        className="w-6 h-6 rounded bg-stone-800 hover:bg-amber-800 border border-amber-400/60 flex items-center justify-center"
                      >
                        <ZoomOut className="w-3 h-3" />
                      </button>
                      <input
                        type="range"
                        min={0.35}
                        max={2.5}
                        step={0.02}
                        value={currentTransform.scale}
                        onChange={(e) =>
                          updateCurrentTransform({ scale: parseFloat(e.target.value) })
                        }
                        className="flex-1 accent-amber-400 cursor-pointer h-1.5"
                      />
                      <button
                        onClick={() =>
                          updateCurrentTransform({
                            scale: Math.min(2.5, +(currentTransform.scale + 0.05).toFixed(2)),
                          })
                        }
                        className="w-6 h-6 rounded bg-stone-800 hover:bg-amber-800 border border-amber-400/60 flex items-center justify-center"
                      >
                        <ZoomIn className="w-3 h-3" />
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[10px]">
                      <div className="flex items-center gap-1">
                        <span className="font-bold text-amber-200 whitespace-nowrap">
                          X ({currentTransform.x}):
                        </span>
                        <input
                          type="range"
                          min={-350}
                          max={350}
                          step={1}
                          value={currentTransform.x}
                          onChange={(e) =>
                            updateCurrentTransform({ x: parseInt(e.target.value, 10) })
                          }
                          className="w-full accent-amber-400 cursor-pointer h-1"
                        />
                      </div>
                      <div className="flex items-center gap-1">
                        <span className="font-bold text-amber-200 whitespace-nowrap">
                          Y ({currentTransform.y}):
                        </span>
                        <input
                          type="range"
                          min={-350}
                          max={350}
                          step={1}
                          value={currentTransform.y}
                          onChange={(e) =>
                            updateCurrentTransform({ y: parseInt(e.target.value, 10) })
                          }
                          className="w-full accent-amber-400 cursor-pointer h-1"
                        />
                      </div>
                    </div>

                    {/* Edge Blend / Color Decontamination Slider */}
                    <div className="flex items-center justify-between gap-2 text-[10px] pt-0.5">
                      <span className="text-amber-200 font-bold whitespace-nowrap">
                        🪄 Độ tiệp viền (Khử viền sót):{' '}
                        <strong className="text-yellow-300">
                          {Math.round((currentTransform.edgeBlend ?? 1.15) * 100)}%
                        </strong>
                      </span>
                      <input
                        type="range"
                        min={0.2}
                        max={2.0}
                        step={0.05}
                        value={currentTransform.edgeBlend ?? 1.15}
                        onChange={(e) =>
                          updateCurrentTransform({ edgeBlend: parseFloat(e.target.value) })
                        }
                        className="w-24 accent-amber-400 cursor-pointer h-1"
                      />
                    </div>

                    <div className="flex items-center justify-between pt-0.5">
                      <span className="text-[10px] text-amber-200/80">Vòng hào quang sau lưng:</span>
                      <button
                        onClick={() =>
                          updateCurrentTransform({ showHalo: !currentTransform.showHalo })
                        }
                        className={`px-2 py-0.5 rounded border text-[10px] font-bold ${
                          currentTransform.showHalo
                            ? 'bg-amber-600/80 border-yellow-300 text-white'
                            : 'bg-stone-800 border-stone-600 text-stone-300'
                        }`}
                      >
                        {currentTransform.showHalo ? '🌕 Đang Bật' : '🌑 Đang Tắt'}
                      </button>
                    </div>
                  </div>

                  {/* Section 2: Custom Video Uploader & 0.2s Start Cut Settings */}
                  <div className="border-t border-amber-500/30 pt-2 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-extrabold text-amber-300">
                        📤 Tải Video Riêng ({retainer.name})
                      </span>
                      <span className="text-[10px] text-emerald-300 font-bold">
                        Mặc định cắt 0.2s đầu
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => fileInputRef.current?.click()}
                        className="flex-1 py-1.5 px-2.5 rounded-lg bg-gradient-to-r from-red-700 to-amber-600 hover:brightness-110 text-white font-bold text-xs border border-yellow-300 flex items-center justify-center gap-1.5 shadow"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>
                          {customVideo ? 'Đổi File Video Khác...' : 'Chọn File Video (.mp4)...'}
                        </span>
                      </button>

                      {customVideo && (
                        <button
                          onClick={() => removeCustomCharacterVideo(retainer.id)}
                          className="p-1.5 rounded-lg bg-rose-900/90 hover:bg-rose-700 border border-rose-400 text-rose-100"
                          title="Xóa video đã tải lên, quay về mặc định"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    {customVideo && (
                      <div className="text-[10px] text-emerald-200 bg-emerald-950/60 border border-emerald-500/40 rounded px-2 py-1 truncate">
                        ✅ Đang dùng: <strong>{customVideo.fileName}</strong>
                      </div>
                    )}

                    {/* Key Mode Selector (White / Black / Green / None) */}
                    <div className="grid grid-cols-4 gap-1 text-[10px]">
                      {(
                        [
                          { key: 'white', label: 'Tách Trắng' },
                          { key: 'black', label: 'Tách Đen' },
                          { key: 'green', label: 'Phông Xanh' },
                          { key: 'none', label: 'Giữ Nguyên' },
                        ] as { key: VideoKeyMode; label: string }[]
                      ).map((opt) => (
                        <button
                          key={opt.key}
                          onClick={() => {
                            setUploadKeyMode(opt.key);
                            updateCurrentTransform({ keyMode: opt.key });
                            if (customVideo) {
                              updateCustomVideoMetadata(retainer.id, { keyMode: opt.key });
                            }
                          }}
                          className={`py-1 rounded border font-bold transition-all ${
                            uploadKeyMode === opt.key
                              ? 'bg-amber-600 border-yellow-200 text-white'
                              : 'bg-stone-800/90 border-stone-600 text-stone-300 hover:text-white'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>

                    {/* Start Cut Seconds (Default 0.2s) */}
                    <div className="flex items-center justify-between gap-2 text-[10px]">
                      <span className="text-amber-200 font-bold whitespace-nowrap">
                        ✂️ Cắt đầu video: <strong className="text-yellow-300">{uploadSkipSeconds.toFixed(2)}s</strong>
                      </span>
                      <input
                        type="range"
                        min={0}
                        max={1.2}
                        step={0.05}
                        value={uploadSkipSeconds}
                        onChange={(e) => {
                          const val = parseFloat(e.target.value);
                          setUploadSkipSeconds(val);
                          if (customVideo) {
                            updateCustomVideoMetadata(retainer.id, { skipStartSeconds: val });
                          }
                        }}
                        className="w-28 accent-amber-400 cursor-pointer h-1"
                      />
                    </div>

                    {/* Save Layout & Video Button inside Panel */}
                    <button
                      onClick={handleSaveLayoutConfig}
                      className="w-full py-1.5 px-3 rounded-lg bg-gradient-to-r from-emerald-700 via-teal-600 to-emerald-700 hover:brightness-110 text-white font-extrabold text-xs border border-emerald-300 flex items-center justify-center gap-1.5 shadow-lg transition-transform active:scale-95"
                    >
                      <Save className="w-3.5 h-3.5 text-yellow-200" />
                      <span>Lưu Lại Giao Diện Này</span>
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Save Confirmation Toast */}
            <AnimatePresence>
              {saveToastVisible && (
                <motion.div
                  initial={{ opacity: 0, y: -6, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6, scale: 0.95 }}
                  className="px-3 py-1.5 rounded-xl bg-emerald-900/95 border-2 border-emerald-300 text-emerald-100 text-xs font-extrabold shadow-2xl flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4 text-emerald-300" />
                  <span>Đã lưu bố cục, tỉ lệ & cấu hình xóa nền trắng cho {retainer.name}!</span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Center Character Stage Interactive Overlay (Left/Right Switch Arrows + Character on Empty Stone Pedestal + Level-Up VFX) */}
        <div className="relative flex-1 flex items-center justify-between px-2">
          {/* Left Quick Switch Arrow */}
          <button
            onClick={handlePrevCharacter}
            className="z-30 w-12 h-16 rounded-2xl bg-black/55 hover:bg-red-900/90 border-2 border-amber-400/80 text-amber-200 flex items-center justify-center shadow-xl hover:scale-110 transition-all"
            title="Tùy tùng trước"
          >
            <ChevronLeft className="w-7 h-7" />
          </button>

          {/* Vertical Imperial Name Plaque + Stars Column (positioned to the left of the stone pedestal matching reference art) */}
          <div className="absolute left-16 bottom-24 z-30 flex items-end gap-2 pointer-events-none">
            <div className="flex flex-col items-center">
              {/* Blue Diamond Level Badge */}
              <div className="w-11 h-11 rotate-45 bg-gradient-to-br from-[#2b3a78] to-[#141d42] border-2 border-[#e5b85c] flex items-center justify-center shadow-lg z-10 -mb-3">
                <span className="-rotate-45 font-serif font-black text-base text-[#fce79c]">
                  {retainer.level}
                </span>
              </div>
              {/* Crimson Vertical Name Banner */}
              <div className="w-12 pt-5 pb-4 px-1.5 rounded-b-2xl bg-gradient-to-b from-[#8f1812] via-[#6e100c] to-[#4a0806] border-2 border-[#e5b85c] shadow-[0_10px_25px_rgba(0,0,0,0.85)] flex flex-col items-center">
                <span className="font-serif font-black text-base text-[#fce79c] leading-tight text-center tracking-wide">
                  {retainer.name.split(' ').map((word, i) => (
                    <span key={i} className="block">
                      {word}
                    </span>
                  ))}
                </span>
              </div>
            </div>

            {/* Vertical Golden Stars Column (3 to 6 stars) */}
            <div className="flex flex-col gap-1 pb-2">
              {Array.from({ length: retainer.stars }).map((_, sIdx) => (
                <span
                  key={sIdx}
                  className="text-xl leading-none drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]"
                >
                  ⭐
                </span>
              ))}
            </div>
          </div>

          {/* Center Character Standing Directly ON TOP of the Empty Stone Pedestal (Interactive Drag & Zoom) */}
          <div className="relative flex-1 h-full pointer-events-none">
            <div
              onMouseDown={(e) => {
                if (e.button !== 0) return;
                e.preventDefault();
                e.stopPropagation();
                setIsDraggingChar(true);
                dragStartRef.current = {
                  mouseX: e.clientX,
                  mouseY: e.clientY,
                  startX: currentTransform.x,
                  startY: currentTransform.y,
                };
              }}
              onWheel={(e) => {
                e.stopPropagation();
                const delta = e.deltaY < 0 ? 0.06 : -0.06;
                const nextScale = Math.min(
                  2.5,
                  Math.max(0.35, +(currentTransform.scale + delta).toFixed(2))
                );
                updateCurrentTransform({ scale: nextScale });
              }}
              title="Giữ chuột trái kéo để đặt vị trí nhân vật • Lăn chuột để Phóng to / Thu nhỏ"
              className={`absolute flex flex-col items-center justify-end pointer-events-auto z-20 select-none ${
                isDraggingChar ? 'cursor-grabbing' : 'cursor-grab'
              }`}
              style={{
                left: `calc(${pedestalCoords.left} + ${currentTransform.x}px)`,
                bottom: `calc(${pedestalCoords.bottom} - ${currentTransform.y}px)`,
                transform: `translateX(-50%) scale(${currentTransform.scale})`,
                transformOrigin: 'bottom center',
              }}
            >
              {/* Optional Imperial Moon Halo Circle behind the character's upper body */}
              {currentTransform.showHalo && (
                <div
                  className="absolute bottom-28 w-[300px] h-[300px] rounded-full pointer-events-none opacity-80"
                  style={{
                    background:
                      'radial-gradient(circle, rgba(254, 243, 199, 0.72) 0%, rgba(253, 224, 138, 0.42) 62%, rgba(217, 119, 6, 0.1) 85%, transparent 100%)',
                    border: '2.5px solid rgba(120, 75, 25, 0.6)',
                    boxShadow: '0 0 40px rgba(251, 191, 36, 0.3)',
                  }}
                />
              )}

              {/* Ground Shadow on the Stone Pedestal Surface under Character's Feet */}
              <div className="absolute -bottom-2 w-40 h-7 rounded-[100%] bg-black/55 blur-[4px] pointer-events-none z-10" />

              {/* Character Layer: Feet anchored at bottom=0 of this box, wide enough so full dragon/spirit beasts never clip */}
              <div className="relative w-[460px] h-[560px] flex items-end justify-center z-20 pointer-events-none">
                {/* Soft Elemental Aura Glow Behind Character (always visible in Video mode before & after saving) */}
                {stageRenderMode === 'video' && (
                  <div
                    className="absolute inset-x-10 bottom-6 top-12 rounded-full blur-3xl opacity-45 pointer-events-none transition-opacity"
                    style={{
                      background: `radial-gradient(circle, ${retainer.accentColor} 0%, ${retainer.themeColor} 58%, transparent 100%)`,
                    }}
                  />
                )}
                {stageRenderMode === 'video' && asset.videoLoop && asset.videoKeyMode ? (
                  <TransparentVideoLoop
                    key={`${retainer.id}-${asset.videoLoop}`}
                    retainerId={retainer.id}
                    videoSrc={asset.videoLoop}
                    keyMode={currentTransform.keyMode || uploadKeyMode || asset.videoKeyMode}
                    skipStartSeconds={
                      currentTransform.skipStartSeconds ??
                      asset.skipStartSeconds ??
                      uploadSkipSeconds ??
                      0.2
                    }
                    edgeBlendStrength={currentTransform.edgeBlend ?? 1.15}
                    fallbackImg={asset.cutout}
                    className="origin-bottom"
                  />
                ) : (
                  <CharacterSprite
                    id={retainer.id}
                    name={retainer.name}
                    element={retainer.element}
                    themeColor={retainer.themeColor}
                    accentColor={retainer.accentColor}
                    size="stage"
                    variant="cutout"
                    disableCardFrame
                    className="w-[440px] h-[550px]"
                  />
                )}
              </div>

              <AnimatePresence>
                {levelUpEffect.active && (
                  <>
                    <motion.div
                      initial={{ scale: 0.6, opacity: 1 }}
                      animate={{ scale: 1.75, opacity: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 1.1, ease: 'easeOut' }}
                      className="absolute -bottom-4 w-72 h-20 rounded-[100%] border-8 border-yellow-300 shadow-[0_0_60px_#facc15] pointer-events-none z-30"
                    />
                    <motion.div
                      initial={{ y: 0, opacity: 0, scale: 0.7 }}
                      animate={{ y: -200, opacity: 1, scale: 1.15 }}
                      exit={{ y: -260, opacity: 0 }}
                      transition={{ duration: 1.3, ease: 'easeOut' }}
                      className="absolute bottom-20 z-50 flex flex-col items-center pointer-events-none whitespace-nowrap"
                    >
                      <span className="font-serif font-black text-4xl text-yellow-300 drop-shadow-[0_4px_10px_rgba(0,0,0,0.95)] tracking-wider">
                        ✨ LEVEL UP! ✨
                      </span>
                      <span className="mt-1 px-4 py-1 rounded-full bg-emerald-700/95 border-2 border-emerald-300 text-emerald-100 font-extrabold text-lg shadow-xl">
                        Lực Chiến +{levelUpEffect.powerDelta.toLocaleString()}
                      </span>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Right Quick Switch Arrow */}
          <button
            onClick={handleNextCharacter}
            className="z-30 w-12 h-16 rounded-2xl bg-black/55 hover:bg-red-900/90 border-2 border-amber-400/80 text-amber-200 flex items-center justify-center shadow-xl hover:scale-110 transition-all"
            title="Tùy tùng tiếp theo"
          >
            <ChevronRight className="w-7 h-7" />
          </button>
        </div>

        {/* Bottom Foot Plaque matching reference: Element Orb + Diamond Level + Name + Real-Time Combat Power */}
        <div className="flex flex-col items-center justify-center z-30 pb-1">
          <div className="flex items-center gap-3 bg-gradient-to-r from-[#4a0e0e] via-[#7c1919] to-[#4a0e0e] border-2 border-[#e5b85c] px-6 py-2 rounded-full shadow-[0_10px_25px_rgba(0,0,0,0.9)]">
            <span
              className={`w-9 h-9 rounded-full border-2 ${elemStyle.bg} ${elemStyle.border} flex items-center justify-center text-base shadow`}
            >
              {elemStyle.icon}
            </span>
            {/* Blue Diamond Level Badge matching reference */}
            <div className="w-8 h-8 rotate-45 bg-[#1e295b] border-2 border-[#e5b85c] flex items-center justify-center shadow">
              <span className="-rotate-45 font-serif font-black text-sm text-[#fce79c]">
                {retainer.level}
              </span>
            </div>
            <span className="font-serif font-extrabold text-2xl text-[#fce79c] tracking-wide px-1">
              {retainer.name}
            </span>
            <div className="h-6 w-0.5 bg-amber-400/50 mx-1" />
            <div className="flex items-center gap-1.5">
              <span className="text-xs uppercase font-bold text-amber-200">Lực Chiến:</span>
              <span className="font-black text-xl text-yellow-300 drop-shadow">
                ⚔️ {displayedPower.toLocaleString()}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ================= RIGHT COLUMN (45% - Authentic Dragon-Carved Wood & Parchment Panel) ================= */}
      <div className="w-[45%] h-full p-5 pt-7 flex flex-col z-20">
        {/* Top Tabs Header: "Thông Tin" & "Duyên Phận" with Golden Dragon Finials */}
        <div className="flex items-end justify-center gap-3 px-6 z-30 -mb-2">
          <button
            onClick={() => setActiveTab('info')}
            className={`px-9 py-2.5 rounded-t-2xl font-serif font-extrabold text-xl border-2 transition-all shadow-lg ${
              activeTab === 'info'
                ? 'bg-gradient-to-b from-[#9c2418] via-[#7c1810] to-[#560f09] border-[#f0c76e] text-[#fff2bd] scale-105'
                : 'bg-gradient-to-b from-[#5c3018] to-[#3d1e0d] border-[#9e7442] text-[#d6b98c] hover:text-white'
            }`}
          >
            Thông Tin
          </button>
          <button
            onClick={() => setActiveTab('bonds')}
            className={`px-9 py-2.5 rounded-t-2xl font-serif font-extrabold text-xl border-2 transition-all shadow-lg flex items-center gap-2 ${
              activeTab === 'bonds'
                ? 'bg-gradient-to-b from-[#9c2418] via-[#7c1810] to-[#560f09] border-[#f0c76e] text-[#fff2bd] scale-105'
                : 'bg-gradient-to-b from-[#5c3018] to-[#3d1e0d] border-[#9e7442] text-[#d6b98c] hover:text-white'
            }`}
          >
            <span>Duyên Phận</span>
            <span className="px-2 py-0.5 text-xs rounded-full bg-[#f0c76e] text-[#560f09] font-black">
              {retainer.bonds.length}
            </span>
          </button>
        </div>

        {/* Outer Carved Rosewood Frame & Inner Aged Parchment */}
        <div className="flex-1 bg-gradient-to-b from-[#4a2210] via-[#38180a] to-[#291005] p-3 rounded-3xl border-4 border-[#c99b4e] shadow-[0_20px_50px_rgba(0,0,0,0.95)] flex flex-col relative">
          {/* Jade Ring Tassels on Left & Right Frame Edges (matching reference image) */}
          <div className="absolute -left-3.5 top-16 flex flex-col items-center pointer-events-none z-30">
            <div className="w-6 h-6 rounded-full border-4 border-[#45b899] bg-[#1e4d3b] shadow-md" />
            <div className="w-3 h-14 bg-gradient-to-b from-red-600 to-red-900 rounded-b-full shadow" />
          </div>
          <div className="absolute -right-3.5 top-16 flex flex-col items-center pointer-events-none z-30">
            <div className="w-6 h-6 rounded-full border-4 border-[#45b899] bg-[#1e4d3b] shadow-md" />
            <div className="w-3 h-14 bg-gradient-to-b from-red-600 to-red-900 rounded-b-full shadow" />
          </div>

          {/* Inner Semi-Transparent Aged Parchment Sheet matching nen.html (.follower-ui-panel) */}
          <div
            className="flex-1 rounded-2xl p-5 overflow-y-auto text-[#4a2e1b] relative backdrop-blur-[3px]"
            style={{
              background:
                'linear-gradient(135deg, rgba(253, 245, 230, 0.86), rgba(235, 205, 155, 0.91))',
              border: '3px solid #6b4423',
              boxShadow: '0 10px 30px rgba(0,0,0,0.6), inset 0 0 0 2px #d4af37',
            }}
          >
            {/* Subtle corner fretwork borders */}
            <div className="inset-2 border border-[#c49a58]/60 pointer-events-none absolute rounded-xl" />

            {activeTab === 'info' ? (
              <div className="space-y-4 relative z-10">
                {/* Character Calligraphy Header or Level + EXP Bar */}
                {viewMode === 'codex' ? (
                  <div className="text-center border-b-2 border-[#c8a368] pb-2.5 flex items-center justify-between px-2">
                    <div className="text-left">
                      <span className="px-2.5 py-0.5 rounded bg-[#7c1810] text-[#fce79c] text-xs font-black">
                        {retainer.rarity} • Hệ {retainer.element}
                      </span>
                    </div>
                    <h2 className="font-serif font-black text-4xl text-[#6e100c] tracking-wide drop-shadow-[0_1px_1px_rgba(255,255,255,0.8)]">
                      {retainer.name}
                    </h2>
                    <button
                      onClick={() => setViewMode('upgrade')}
                      className="px-3 py-1 rounded-lg bg-[#6e100c] hover:bg-[#8c1812] text-[#fce79c] text-xs font-bold border border-[#e5b85c] shadow"
                    >
                      Bồi Dưỡng &gt;&gt;
                    </button>
                  </div>
                ) : (
                  /* Upgrade Mode Top Bar matching 14e1d5f2...png: "Lv.2 [==== Kinh nghiệm: 20/80 ====]" */
                  <div className="flex items-center gap-4 border-b-2 border-[#c8a368] pb-3">
                    <div className="font-serif font-black text-3xl text-[#3b1908]">
                      Lv.{retainer.level}
                    </div>
                    <div className="flex-1 h-7 bg-[#153b3a] rounded-full border-2 border-[#b8894c] overflow-hidden relative shadow-inner">
                      <div
                        className="h-full bg-gradient-to-r from-[#d4942a] via-[#f5cf60] to-[#fae18c] transition-all duration-500"
                        style={{ width: `${expPercent}%` }}
                      />
                      <span className="absolute inset-0 flex items-center justify-center text-sm font-serif font-extrabold text-[#fff7d6] drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                        Kinh nghiệm: {retainer.exp}/{retainer.maxExp}
                      </span>
                    </div>
                    <button
                      onClick={() => setViewMode('codex')}
                      className="px-3 py-1 rounded-lg bg-[#5c3018] hover:bg-[#784122] text-[#fce79c] text-xs font-bold border border-[#e5b85c]"
                    >
                      Đồ Giám
                    </button>
                  </div>
                )}

                {/* Shard Progress Bar + "Ghép" (Synthesize) Button when in Codex Mode or Unowned */}
                {(viewMode === 'codex' || !retainer.owned) && (
                  <div className="bg-[#e3c590] border-2 border-[#b08346] rounded-xl px-4 py-2.5 flex items-center justify-between gap-4 shadow-inner">
                    <div className="flex-1">
                      <div className="flex justify-between text-xs font-extrabold text-[#4d240e] mb-1">
                        <span>Tiến độ mảnh tướng ({retainer.rarity})</span>
                        <span>
                          Mảnh: {retainer.fragments}/{retainer.maxFragments}
                        </span>
                      </div>
                      <div className="h-3.5 bg-[#381908]/85 rounded-full overflow-hidden border border-[#c99b4e] relative">
                        <div
                          className="h-full bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-200 transition-all duration-500"
                          style={{ width: `${fragPercent}%` }}
                        />
                      </div>
                    </div>

                    {retainer.owned ? (
                      <div className="px-3.5 py-1.5 rounded-xl bg-emerald-800 text-emerald-100 font-extrabold text-xs border border-emerald-400 flex items-center gap-1">
                        <Check className="w-3.5 h-3.5" /> Đã Sở Hữu
                      </div>
                    ) : retainer.fragments >= retainer.maxFragments ? (
                      <button
                        onClick={() => onSynthesizeRetainer(retainer.id)}
                        className="px-4 py-1.5 rounded-xl bg-gradient-to-r from-red-700 via-amber-600 to-red-700 text-white font-black text-xs border-2 border-yellow-300 shadow-lg hover:scale-105 transition-transform animate-pulse"
                      >
                        ✨ Ghép (Hợp Thành)
                      </button>
                    ) : (
                      <button
                        onClick={() => onGrantFreeFragments(retainer.id)}
                        className="px-3.5 py-1.5 rounded-xl bg-gradient-to-b from-amber-600 to-amber-800 text-amber-100 font-extrabold text-xs border border-amber-300 hover:brightness-110 transition-all"
                      >
                        + Nhận Đủ Mảnh &amp; Ghép
                      </button>
                    )}
                  </div>
                )}

                {/* 2-Column Grid of 7 Attributes matching reference typography & icons */}
                <div className="grid grid-cols-2 gap-x-8 gap-y-2.5 px-2 py-1">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 font-serif font-extrabold text-lg text-[#3b1908]">
                      <span className="w-7 h-7 rounded-md bg-gradient-to-b from-[#d9483b] to-[#9c1d13] border border-[#f5c558] text-white flex items-center justify-center shadow-xs">
                        <Sword className="w-4 h-4" />
                      </span>
                      Công Kích
                    </span>
                    <span className="font-serif font-black text-xl text-[#6e100c]">
                      {computed.atk}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 font-serif font-extrabold text-lg text-[#3b1908]">
                      <span className="w-7 h-7 rounded-md bg-gradient-to-b from-[#e09f3e] to-[#9e6314] border border-[#f5c558] text-white flex items-center justify-center shadow-xs">
                        <Shield className="w-4 h-4" />
                      </span>
                      Phòng Ngự
                    </span>
                    <span className="font-serif font-black text-xl text-[#6e100c]">
                      {computed.def}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 font-serif font-extrabold text-lg text-[#3b1908]">
                      <span className="w-7 h-7 rounded-md bg-gradient-to-b from-[#e0534c] to-[#a1231b] border border-[#f5c558] text-white flex items-center justify-center shadow-xs">
                        <Heart className="w-4 h-4" />
                      </span>
                      Sinh Mệnh
                    </span>
                    <span className="font-serif font-black text-xl text-[#6e100c]">
                      {computed.hp}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 font-serif font-extrabold text-lg text-[#3b1908]">
                      <span className="w-7 h-7 rounded-md bg-gradient-to-b from-[#45b879] to-[#1e7848] border border-[#f5c558] text-white flex items-center justify-center shadow-xs">
                        <Zap className="w-4 h-4" />
                      </span>
                      Nhanh Nhẹn
                    </span>
                    <span className="font-serif font-black text-xl text-[#6e100c]">
                      {computed.spd}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 font-serif font-extrabold text-lg text-[#3b1908]">
                      <span className="w-7 h-7 rounded-md bg-gradient-to-b from-[#e86f2c] to-[#a83808] border border-[#f5c558] text-white flex items-center justify-center shadow-xs">
                        <Flame className="w-4 h-4" />
                      </span>
                      Hội Tâm
                    </span>
                    <span className="font-serif font-black text-xl text-[#6e100c]">
                      {computed.crit}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 font-serif font-extrabold text-lg text-[#3b1908]">
                      <span className="w-7 h-7 rounded-md bg-gradient-to-b from-[#d99b26] to-[#8f5e0a] border border-[#f5c558] text-white flex items-center justify-center shadow-xs">
                        <Sparkles className="w-4 h-4" />
                      </span>
                      Căn Tính
                    </span>
                    <span className="font-serif font-black text-xl text-[#6e100c]">
                      {computed.critRes}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 font-serif font-extrabold text-lg text-[#3b1908]">
                      <span className="w-7 h-7 rounded-md bg-gradient-to-b from-[#3b96d9] to-[#16588f] border border-[#f5c558] text-white flex items-center justify-center shadow-xs">
                        <Droplets className="w-4 h-4" />
                      </span>
                      Tinh Khí
                    </span>
                    <span className="font-serif font-black text-xl text-[#6e100c]">
                      {computed.mp}
                    </span>
                  </div>
                </div>

                {/* CONDITIONAL: Mode Codex shows 4 Circular Skill Medallions matching nen.html (.ui-skills-section); Mode Upgrade shows EXP Pills & Upgrade Buttons */}
                {viewMode === 'codex' ? (
                  <div className="pt-2">
                    <div className="text-center font-serif font-black text-xl text-[#8b1e1e] uppercase tracking-wider mb-3 flex items-center justify-center gap-2">
                      <span className="text-[#d4af37]">❧</span>
                      <span>KỸ NĂNG {retainer.name.toUpperCase()}</span>
                      <span className="text-[#d4af37]">❧</span>
                    </div>
                    <div className="grid grid-cols-4 gap-2.5">
                      {retainer.skills.map((skill) => (
                        <button
                          key={skill.id}
                          onClick={() => setSelectedSkill(skill)}
                          className="group flex flex-col items-center text-center p-1.5 rounded-2xl hover:bg-[#dfbe84]/60 transition-all"
                        >
                          <div
                            className="relative w-20 h-20 rounded-full overflow-hidden group-hover:scale-105 transition-transform"
                            style={{
                              border: '3px solid #d4af37',
                              boxShadow: '0 4px 10px rgba(0,0,0,0.35)',
                            }}
                          >
                            <SkillIconBadge skill={skill} element={retainer.element} />
                            <span
                              className="absolute bottom-0.5 inset-x-3 rounded-full text-[11px] font-bold text-white shadow"
                              style={{
                                background: 'linear-gradient(to bottom, #d32f2f, #9a0000)',
                                border: '1px solid #ffd700',
                              }}
                            >
                              Lv.{skill.level}
                            </span>
                          </div>
                          <span className="mt-2 text-xs font-serif font-bold text-[#7c1810]">
                            {skill.type}
                          </span>
                          <span className="font-serif font-black text-sm text-[#5c2c16] leading-tight mt-0.5">
                            {skill.name}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  /* UPGRADE MODE matching 14e1d5f2...png: Crimson Ribbon "CHỌN ĐAN DƯỢC", 4 Authentic Pill Bottles, "CƯỜNG HÓA" & "CƯỜNG HÓA NHANH / TĂNG TẤN" */
                  <div className="space-y-3 pt-1">
                    <div>
                      {/* Crimson Ribbon Header */}
                      <div className="bg-gradient-to-r from-[#6e100c] via-[#9c1d16] to-[#6e100c] text-[#fce79c] font-serif font-extrabold text-base uppercase tracking-wider py-1.5 px-5 rounded-t-xl border-b-2 border-[#e5b85c] flex items-center justify-between shadow">
                        <span>CHỌN ĐAN DƯỢC</span>
                        <span className="text-[11px] text-amber-200 font-sans font-normal">
                          (Chạm bình = 0 mở Cách Nhận)
                        </span>
                      </div>

                      {/* Wooden Tray with 4 Authentic Pill Bottles */}
                      <div className="bg-gradient-to-b from-[#693a1c] to-[#4a2610] p-3 rounded-b-2xl border-4 border-[#8c5428] grid grid-cols-4 gap-3 shadow-inner">
                        {expPills.map((pill, idx) => {
                          const isSelected = selectedPillId === pill.id;
                          return (
                            <button
                              key={pill.id}
                              onClick={() => handlePillClick(pill)}
                              className={`relative rounded-xl p-1.5 transition-all flex flex-col items-center ${
                                isSelected
                                  ? 'ring-3 ring-yellow-300 scale-105 shadow-[0_0_16px_rgba(250,204,21,0.75)]'
                                  : 'opacity-90 hover:opacity-100'
                              }`}
                            >
                              <div className="relative w-18 h-18 rounded-xl overflow-hidden shadow-md">
                                <img
                                  src={PILL_IMAGES[idx % 4]}
                                  alt={pill.name}
                                  className="w-full h-full object-cover"
                                  draggable={false}
                                />
                              </div>
                              <div className="mt-1 flex items-center justify-between w-full px-1">
                                <span className="text-[10px] font-bold text-amber-200">
                                  +{pill.expValue}
                                </span>
                                <span
                                  className={`px-1.5 py-0.2 rounded text-[10px] font-black ${
                                    pill.count === 0
                                      ? 'bg-red-600 text-white animate-pulse'
                                      : 'bg-black/65 text-yellow-300'
                                  }`}
                                >
                                  SL:{pill.count}
                                </span>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* 2 Authentic Action Buttons: Silver "CƯỜNG HÓA" & Gold "CƯỜNG HÓA NHANH (TĂNG TẤN)" */}
                    <div className="grid grid-cols-2 gap-5 pt-1 px-2">
                      <button
                        onClick={handleSingleUpgrade}
                        className="py-2.5 px-4 rounded-xl bg-gradient-to-b from-[#e8ecef] via-[#b8c2cc] to-[#8c98a4] hover:brightness-105 border-2 border-[#5a6570] text-[#222930] font-serif font-black text-lg shadow-lg active:scale-95 transition-all"
                      >
                        CƯỜNG HÓA
                      </button>

                      <button
                        onClick={handleFastUpgrade}
                        className="py-2.5 px-4 rounded-xl bg-gradient-to-b from-[#f7d87c] via-[#dead3c] to-[#b57c16] hover:brightness-105 border-2 border-[#784b08] text-[#3b1c04] font-serif font-black text-lg shadow-lg active:scale-95 transition-all"
                      >
                        CƯỜNG HÓA NHANH
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              /* ================= TAB 2: DUYÊN PHẬN (BOND SYSTEM) ================= */
              <div className="space-y-3.5 relative z-10">
                <div className="bg-[#e3c590] border border-[#b08346] rounded-xl p-3 text-xs font-semibold text-[#4d240e]">
                  💡 Khi sở hữu đủ các Danh Tướng liên quan trong thẻ Duyên Phận, đại nhân có thể bấm{' '}
                  <span className="font-black text-[#7c1810]">Kích Hoạt</span> hoặc{' '}
                  <span className="font-black text-[#7c1810]">Tăng Cấp</span> để cộng thẳng chỉ số vào Tổng Lực Chiến!
                </div>

                {retainer.bonds.map((bond) => {
                  const partners = bond.partnerIds
                    .map((pid) => allRetainers.find((r) => r.id === pid))
                    .filter(Boolean) as Retainer[];

                  const allPartnersOwned = retainer.owned && partners.every((p) => p.owned);
                  const currentBonus = bond.statBonus * bond.level;

                  return (
                    <div
                      key={bond.id}
                      className="bg-[#f7e7c4] border-2 border-[#b8894c] rounded-2xl p-4 shadow-md flex flex-col gap-2.5"
                    >
                      <div className="flex items-center justify-between border-b border-[#d6b67c] pb-2">
                        <div className="flex items-center gap-2">
                          <span className="font-serif font-black text-lg text-[#6e100c]">
                            {bond.name}
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full bg-[#6e3818] text-[#fce79c] text-xs font-black">
                            Lv.{bond.level}/{bond.maxLevel}
                          </span>
                          {bond.activated && (
                            <span className="px-2 py-0.5 rounded bg-emerald-700 text-white text-[10px] font-bold">
                              Đã kích hoạt
                            </span>
                          )}
                        </div>

                        <div className="text-sm font-black text-emerald-900 bg-emerald-100 px-3 py-0.5 rounded-lg border border-emerald-500">
                          {bond.statLabel} +{currentBonus.toLocaleString()}
                        </div>
                      </div>

                      <p className="text-xs text-[#5c3018] italic">{bond.description}</p>

                      <div className="flex items-center justify-between pt-1">
                        {/* Related Retainer Circular Avatars using Real Cropped Heads */}
                        <div className="flex items-center gap-3">
                          {[retainer, ...partners].map((partner) => {
                            const partnerAsset = getCharacterAsset(partner.id);
                            return (
                              <div
                                key={partner.id}
                                onClick={() => onSelectRetainer(partner.id)}
                                className="flex flex-col items-center cursor-pointer group"
                                title={`${partner.name} (${
                                  partner.owned ? 'Đã sở hữu' : 'Chưa sở hữu'
                                })`}
                              >
                                <div
                                  className={`w-13 h-13 rounded-full border-2 overflow-hidden shadow transition-transform group-hover:scale-110 ${
                                    partner.owned
                                      ? 'border-[#8c1812] ring-2 ring-amber-400'
                                      : 'border-stone-600 grayscale opacity-50'
                                  }`}
                                >
                                  <img
                                    src={partnerAsset.head}
                                    alt={partner.name}
                                    className="w-full h-full object-cover"
                                    draggable={false}
                                  />
                                </div>
                                <span
                                  className={`text-[10px] font-bold mt-1 ${
                                    partner.owned ? 'text-[#3b1908]' : 'text-stone-500'
                                  }`}
                                >
                                  {partner.name}
                                </span>
                              </div>
                            );
                          })}
                        </div>

                        {/* Activate / Upgrade Bond Button */}
                        <div>
                          {!allPartnersOwned ? (
                            <span className="px-3 py-2 rounded-xl bg-stone-300 border border-stone-400 text-stone-600 text-xs font-bold">
                              Chưa đủ tướng sở hữu
                            </span>
                          ) : bond.level >= bond.maxLevel && bond.activated ? (
                            <span className="px-4 py-2 rounded-xl bg-amber-200 border border-amber-500 text-amber-900 text-xs font-black">
                              Đã Đạt Cấp Tối Đa
                            </span>
                          ) : (
                            <button
                              onClick={() => {
                                const res = onActivateOrUpgradeBond(retainer.id, bond.id);
                                if (res.powerDelta > 0) {
                                  triggerLevelUpVfx(res.powerDelta);
                                }
                              }}
                              className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#8c1812] via-[#b86b1b] to-[#8c1812] hover:brightness-110 text-[#fce79c] font-black text-xs border-2 border-[#f0c76e] shadow-lg active:scale-95 transition-all"
                            >
                              {bond.activated ? '⬆️ Tăng Cấp' : '✨ Kích Hoạt'}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ================= SKILL DETAIL POPUP ================= */}
      <AnimatePresence>
        {selectedSkill && (
          <div
            onClick={() => setSelectedSkill(null)}
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md bg-gradient-to-b from-[#f7e7c4] to-[#e4c792] border-4 border-[#5c2c16] rounded-3xl p-6 text-[#3d1e0d] shadow-2xl relative"
            >
              <button
                onClick={() => setSelectedSkill(null)}
                className="absolute top-4 right-4 w-8 h-8 rounded-full bg-red-800 text-amber-100 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-3 mb-4">
                <div className="w-16 h-16 rounded-full border-2 border-amber-400 shadow overflow-hidden shrink-0">
                  <SkillIconBadge skill={selectedSkill} element={retainer.element} />
                </div>
                <div>
                  <span className="px-2 py-0.5 rounded bg-red-900 text-amber-200 text-[10px] font-bold uppercase">
                    {selectedSkill.type} • Lv.{selectedSkill.level}
                  </span>
                  <h3 className="font-serif font-black text-2xl text-[#7f1717]">
                    {selectedSkill.name}
                  </h3>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 mb-4 text-xs font-bold bg-[#ebd2a4] p-3 rounded-xl border border-[#b8894c]">
                <div>
                  Tiêu hao Nộ:{' '}
                  <span className="text-red-800">
                    {selectedSkill.rageCost ? `${selectedSkill.rageCost} Nộ` : '0 Nộ'}
                  </span>
                </div>
                <div>
                  Hồi chiêu:{' '}
                  <span className="text-red-800">
                    {selectedSkill.cooldown > 0 ? `${selectedSkill.cooldown} Lượt` : 'Đánh thường'}
                  </span>
                </div>
                <div>
                  Hệ số hiệu quả:{' '}
                  <span className="text-red-800">{Math.round(selectedSkill.multiplier * 100)}%</span>
                </div>
                <div>
                  Hiệu ứng:{' '}
                  <span className="text-red-800">{selectedSkill.effectLabel || 'Sát thương'}</span>
                </div>
              </div>

              <p className="text-sm leading-relaxed font-medium text-[#3d1e0d]">
                {selectedSkill.description}
              </p>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ================= ZERO EXP PILL -> CÁCH NHẬN VẬT PHẨM POPUP ================= */}
      <AnimatePresence>
        {zeroPillPopup && (
          <div
            onClick={() => setZeroPillPopup(null)}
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
                  <h3 className="font-serif font-black text-xl">Cách Nhận Vật Phẩm</h3>
                  <p className="text-xs text-amber-200/90">
                    {zeroPillPopup.name} hiện có số lượng = 0
                  </p>
                </div>
                <button
                  onClick={() => setZeroPillPopup(null)}
                  className="w-8 h-8 rounded-full bg-black/40 border border-amber-300 flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-6 space-y-3">
                {zeroPillPopup.sources.map((src, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between bg-[#f4dec0] border-2 border-[#b8894c] rounded-2xl p-3.5 shadow-sm"
                  >
                    <div>
                      <div className="font-extrabold text-sm text-[#7f1717]">{src.stage}</div>
                      <div className="text-xs text-[#6e4720]">{src.desc}</div>
                    </div>
                    <button
                      onClick={() => {
                        setZeroPillPopup(null);
                        onNavigateScreen(src.screenTarget);
                      }}
                      className="px-4 py-2 rounded-xl bg-gradient-to-r from-red-800 to-amber-700 hover:from-red-700 hover:to-amber-600 text-amber-100 font-black text-xs border border-amber-300 flex items-center gap-1 shadow"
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
    </div>
  );
};
