import React, { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import {
  X,
  Copy,
  Check,
  Upload,
  Plus,
  Dices,
  Film,
  Image as ImageIcon,
  Wand2,
} from 'lucide-react';
import { ElementType, RarityType, Retainer, RoleClass } from '../types/game';
import {
  buildFictionalGeminiPrompt,
  CREATIVE_FICTIONAL_PRESETS,
  getGeminiPromptForRetainer,
  VIETNAMESE_MOTION_STYLE_LABELS,
  VietnameseMotionStyle,
} from '../data/geminiPrompts';
import {
  ELEMENT_BADGE_CONFIG,
  getCustomVideoConfig,
  saveCustomCharacterVideo,
} from './CharacterSprite';

interface FictionalCreatorModalProps {
  retainers: Retainer[];
  activeRetainer?: Retainer;
  initialTab?: 'prompts' | 'create';
  onClose: () => void;
  onCreateRetainer: (newRetainer: Retainer) => void;
  onSelectRetainer: (retainerId: string) => void;
  onVideoUploaded?: (retainerId: string) => void;
}

const ELEMENTS: ElementType[] = ['Kim', 'Mộc', 'Thủy', 'Hỏa', 'Thổ'];
const ROLES: RoleClass[] = ['Hộ Vệ', 'Học Sĩ', 'Y Sư', 'Thự Quan'];
const RARITIES: RarityType[] = ['UR', 'SSR', 'SR'];

export const FictionalCreatorModal: React.FC<FictionalCreatorModalProps> = ({
  retainers,
  activeRetainer,
  initialTab = 'prompts',
  onClose,
  onCreateRetainer,
  onSelectRetainer,
  onVideoUploaded,
}) => {
  const fictionalList = retainers.filter((r) => !r.isMainCharacter && r.isFictional);
  const allSelectable = retainers.filter((r) => !r.isMainCharacter);

  const [tab, setTab] = useState<'prompts' | 'create'>(initialTab);
  const [selectedPromptRetainerId, setSelectedPromptRetainerId] = useState<string>(
    activeRetainer && !activeRetainer.isMainCharacter
      ? activeRetainer.id
      : fictionalList[0]?.id || allSelectable[0]?.id || 'van-da-hanh'
  );
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [uploadSuccessMsg, setUploadSuccessMsg] = useState<string | null>(null);
  const videoInputRef = useRef<HTMLInputElement | null>(null);

  // Form state for creating a new custom fictional character
  const [presetIdx, setPresetIdx] = useState<number>(0);
  const [name, setName] = useState<string>(CREATIVE_FICTIONAL_PRESETS[0].name);
  const [title, setTitle] = useState<string>(CREATIVE_FICTIONAL_PRESETS[0].title);
  const [dynasty, setDynasty] = useState<string>(CREATIVE_FICTIONAL_PRESETS[0].dynasty);
  const [rarity, setRarity] = useState<RarityType>(CREATIVE_FICTIONAL_PRESETS[0].rarity);
  const [element, setElement] = useState<ElementType>(CREATIVE_FICTIONAL_PRESETS[0].element);
  const [roleClass, setRoleClass] = useState<RoleClass>(CREATIVE_FICTIONAL_PRESETS[0].roleClass);
  const [weaponLabel, setWeaponLabel] = useState<string>(CREATIVE_FICTIONAL_PRESETS[0].weaponLabel);
  const [spiritBeast, setSpiritBeast] = useState<string>(CREATIVE_FICTIONAL_PRESETS[0].spiritBeast);
  const [visualDesc, setVisualDesc] = useState<string>(CREATIVE_FICTIONAL_PRESETS[0].visualDesc);
  const [lore, setLore] = useState<string>(CREATIVE_FICTIONAL_PRESETS[0].lore);
  const [quote, setQuote] = useState<string>(CREATIVE_FICTIONAL_PRESETS[0].quote);
  const [motionStyle, setMotionStyle] = useState<VietnameseMotionStyle>(
    CREATIVE_FICTIONAL_PRESETS[0].motionStyle
  );
  const [genderStyle, setGenderStyle] = useState<'nam' | 'nu'>('nam');
  const [overrideMotionStyle, setOverrideMotionStyle] = useState<VietnameseMotionStyle | null>(null);

  const currentPromptTarget =
    retainers.find((r) => r.id === selectedPromptRetainerId) ||
    fictionalList[0] ||
    allSelectable[0];

  const basePromptPack = currentPromptTarget
    ? getGeminiPromptForRetainer(currentPromptTarget)
    : getGeminiPromptForRetainer({
        id: 'van-da-hanh',
        name: 'Vân Dạ Hành',
        title: 'Ảnh Nguyệt Thống Lĩnh',
        element: 'Kim',
        roleClass: 'Hộ Vệ',
        weaponLabel: 'Song Đao Hàn Nguyệt',
      });

  const activeMotionStyle: VietnameseMotionStyle =
    overrideMotionStyle || basePromptPack.motionStyle;

  const promptPack = overrideMotionStyle
    ? {
        ...basePromptPack,
        motionStyle: overrideMotionStyle,
        ...buildFictionalGeminiPrompt({
          name: currentPromptTarget?.name || basePromptPack.fictionalName,
          title: currentPromptTarget?.title || basePromptPack.fictionalTitle,
          element: currentPromptTarget?.element || basePromptPack.element,
          roleClass: currentPromptTarget?.roleClass || basePromptPack.roleClass,
          weaponLabel: currentPromptTarget?.weaponLabel || basePromptPack.weaponAndSpirit,
          visualDesc: `Nhân vật người Việt Nam mặc Việt Phục cổ truyền Đại Việt (Áo Tấc / Giao Lĩnh / Viên Lĩnh / Giáp Đại Việt) phái ${
            currentPromptTarget?.roleClass || basePromptPack.roleClass
          } Hệ ${
            currentPromptTarget?.element || basePromptPack.element
          }, gương mặt thuần Việt chân thực, nét vẽ 2D phẳng nét mực đen cổ điển`,
          spiritBeast: VIETNAMESE_MOTION_STYLE_LABELS[overrideMotionStyle].subtitle,
          motionStyle: overrideMotionStyle,
        }),
      }
    : basePromptPack;

  const livePreviewPrompts = buildFictionalGeminiPrompt({
    name: name || 'Tùy Tùng Giả Tưởng',
    title: title || 'Thần Tướng Bí Ẩn',
    element,
    roleClass,
    weaponLabel: weaponLabel || 'Thần Binh Cổ Đại',
    visualDesc: visualDesc || 'Trang phục Việt Phục cổ truyền Đại Việt, nét vẽ 2D phẳng',
    spiritBeast: spiritBeast || 'Linh thú thần thoại Việt Nam',
    motionStyle,
  });

  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2200);
  };

  const handleRandomizePreset = () => {
    const nextIdx = (presetIdx + 1) % CREATIVE_FICTIONAL_PRESETS.length;
    setPresetIdx(nextIdx);
    const p = CREATIVE_FICTIONAL_PRESETS[nextIdx];
    setName(p.name);
    setTitle(p.title);
    setDynasty(p.dynasty);
    setRarity(p.rarity);
    setElement(p.element);
    setRoleClass(p.roleClass);
    setWeaponLabel(p.weaponLabel);
    setSpiritBeast(p.spiritBeast);
    setVisualDesc(p.visualDesc);
    setLore(p.lore);
    setQuote(p.quote);
    setMotionStyle(p.motionStyle);
    setGenderStyle(
      p.visualDesc.toLowerCase().includes('nữ') || p.name.includes('Nữ') || p.name.includes('Quận')
        ? 'nu'
        : 'nam'
    );
  };

  const handleGreenVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !currentPromptTarget) return;
    await saveCustomCharacterVideo(currentPromptTarget.id, file, 'green', 0.2);
    setUploadSuccessMsg(
      `✅ Đã tải video phông xanh "${file.name}" và tự động bật Tách Nền Xanh cho [${currentPromptTarget.name}]!`
    );
    if (onVideoUploaded) {
      onVideoUploaded(currentPromptTarget.id);
    }
    e.target.value = '';
    setTimeout(() => setUploadSuccessMsg(null), 4000);
  };

  const handleCreateNewFictionalRetainer = () => {
    if (!name.trim()) return;
    const elemSlug =
      element === 'Kim'
        ? 'kim'
        : element === 'Mộc'
        ? 'moc'
        : element === 'Thủy'
        ? 'thuy'
        : element === 'Hỏa'
        ? genderStyle === 'nu'
          ? 'hoa-nu'
          : 'hoa'
        : 'tho';

    const newId = `fictional-${elemSlug}-${Date.now().toString().slice(-5)}`;
    const artByElement: Record<string, { img: string; head: string; bg: Retainer['backdropTheme']; theme: string; accent: string }> = {
      kim: {
        img: '/assets/cropped/destiny_kim_nam.png',
        head: '/assets/cropped/head_duong_tam_kha.png',
        bg: 'camp',
        theme: '#334155',
        accent: '#f8fafc',
      },
      moc: {
        img: '/assets/cropped/destiny_moc_nam.png',
        head: '/assets/cropped/head_lan_ong.png',
        bg: 'temple',
        theme: '#0f766e',
        accent: '#fde047',
      },
      thuy: {
        img: '/assets/cropped/destiny_thuy_nam.png',
        head: '/assets/cropped/head_nguyen_du.png',
        bg: 'scholar',
        theme: '#1e3a8a',
        accent: '#38bdf8',
      },
      'hoa-nu': {
        img: '/assets/cropped/destiny_hoa_nu.png',
        head: '/assets/cropped/head_ho_xuan_huong.png',
        bg: 'palace',
        theme: '#991b1b',
        accent: '#fbbf24',
      },
      hoa: {
        img: '/assets/cropped/destiny_hoa_nam.png',
        head: '/assets/cropped/head_dinh_bo_linh.png',
        bg: 'camp',
        theme: '#7f1d1d',
        accent: '#fb923c',
      },
      tho: {
        img: '/assets/cropped/destiny_tho_nam.png',
        head: '/assets/cropped/head_ly_cong_uan.png',
        bg: 'palace',
        theme: '#78350f',
        accent: '#facc15',
      },
    };

    const chosenArt = artByElement[elemSlug] || artByElement.kim;
    const isUR = rarity === 'UR';

    const created: Retainer = {
      id: newId,
      name: name.trim(),
      title: title.trim() || 'Thần Tướng Giả Tưởng',
      dynasty: `${dynasty.trim() || 'Cửu Trùng Các'} (Giả Tưởng)`,
      rarity,
      element,
      roleClass,
      roleTag: `${roleClass} • Giả Tưởng`,
      stars: isUR ? 6 : rarity === 'SSR' ? 5 : 4,
      level: 2,
      exp: 50,
      maxExp: 160,
      owned: true,
      fragments: isUR ? 50 : 30,
      maxFragments: isUR ? 50 : 30,
      isFictional: true,
      geminiPromptImage: livePreviewPrompts.imagePromptVi,
      geminiPromptVideo: livePreviewPrompts.videoPromptVi,
      baseStats: {
        atk: isUR ? 2400 : 2050,
        def: isUR ? 1950 : 1780,
        hp: isUR ? 15400 : 13800,
        spd: isUR ? 320 : 295,
        crit: isUR ? 495 : 430,
        critRes: 500,
        mp: 1450,
      },
      themeColor: chosenArt.theme,
      accentColor: chosenArt.accent,
      weaponLabel: `${weaponLabel} & ${spiritBeast}`,
      avatarEmoji: '✨',
      backdropTheme: chosenArt.bg,
      cardImage: chosenArt.img,
      stageImage: chosenArt.img,
      portraitImage: chosenArt.img,
      avatarImage: chosenArt.head,
      fullRefImage: chosenArt.img,
      lore: lore.trim() || 'Nhân vật tùy tùng giả tưởng độc bản được kiến tạo từ Xưởng Gemini Phông Xanh.',
      quote: quote.trim() || 'Vận mệnh cửu trùng, do chính tay ta khai mở!',
      obtainSources: [
        {
          name: 'Xưởng Sáng Tạo Tùy Tùng Giả Tưởng Gemini',
          location: dynasty.trim() || 'Hoàng Cung Giả Tưởng',
          dropRate: 'Độc bản 100%',
        },
      ],
      skills: [
        {
          id: `${newId}-s1`,
          name: `Tuyệt Kỹ ${name.trim()}`,
          type: 'Tuyệt Kỹ Nộ',
          rageCost: 100,
          cooldown: 3,
          description: `Triệu hồi ${spiritBeast} cùng sức mạnh ${weaponLabel} càn quét toàn bộ đội hình địch, gây 250% sát thương Hệ ${element}.`,
          multiplier: 2.5,
          targetType: 'all-enemies',
          effectType: element === 'Hỏa' ? 'burn' : element === 'Mộc' ? 'heal' : 'stun',
          effectLabel: element === 'Hỏa' ? 'Thiêu Đốt' : element === 'Mộc' ? 'Hoa Sen' : 'Khống Chế',
          effectDuration: 2,
          icon: 'flame-phoenix',
          level: 2,
        },
        {
          id: `${newId}-s2`,
          name: 'Thần Binh Phá Trận',
          type: 'Chủ Động',
          cooldown: 2,
          description: `Phát động uy năng ${weaponLabel} công kích mục tiêu chính gây 195% sát thương và trừ 30 Nộ.`,
          multiplier: 1.95,
          targetType: 'single-enemy',
          effectType: 'drain-rage',
          effectLabel: 'Trừ Nộ',
          effectDuration: 1,
          icon: 'blade-slash',
          level: 1,
        },
        {
          id: `${newId}-s3`,
          name: 'Linh Thú Hộ Thể',
          type: 'Bị Động',
          cooldown: 2,
          description: `${spiritBeast} tỏa hào quang tạo Khiên Chắn bảo vệ toàn đội trong 2 lượt.`,
          multiplier: 1.45,
          targetType: 'all-allies',
          effectType: 'shield',
          effectLabel: 'Khiên Linh',
          effectDuration: 2,
          icon: 'shield-valor',
          level: 1,
        },
        {
          id: `${newId}-s4`,
          name: 'Nguyên Tố Công Kích',
          type: 'Thiên Phú',
          cooldown: 0,
          description: `Đánh thường gây 120% sát thương Hệ ${element}.`,
          multiplier: 1.2,
          targetType: 'single-enemy',
          effectType: 'damage',
          icon: 'sword-basic',
          level: 1,
        },
      ],
      bonds: [
        {
          id: `${newId}-bond-1`,
          name: 'Huyền Thoại Giả Tưởng',
          level: 1,
          maxLevel: 5,
          statLabel: 'Công Kích',
          statKey: 'atk',
          statBonus: 420,
          partnerIds: ['main-char', 'van-da-hanh', 'linh-lung-quan-chua'],
          activated: true,
          description: 'Liên kết sức mạnh cùng Chủ Quân và các thần tướng giả tưởng.',
        },
      ],
    };

    onCreateRetainer(created);
    setSelectedPromptRetainerId(created.id);
    setTab('prompts');
    onSelectRetainer(created.id);
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 select-none"
    >
      <input
        ref={videoInputRef}
        type="file"
        accept="video/mp4,video/webm,video/quicktime,video/*"
        onChange={handleGreenVideoUpload}
        className="hidden"
      />

      <motion.div
        initial={{ scale: 0.94, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.94, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[1220px] max-h-[88vh] bg-gradient-to-b from-[#2c1409] via-[#1f0e06] to-[#140803] border-4 border-[#e5b85c] rounded-3xl shadow-[0_25px_70px_rgba(0,0,0,0.95)] flex flex-col overflow-hidden text-amber-100"
      >
        {/* Modal Header */}
        <div className="bg-gradient-to-r from-[#5c130e] via-[#851d15] to-[#5c130e] px-6 py-3.5 border-b-2 border-[#e5b85c] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-lime-500 to-emerald-700 border-2 border-yellow-200 flex items-center justify-center text-xl shadow-lg">
              🎬
            </div>
            <div>
              <h2 className="font-serif font-black text-xl text-[#fff2bd] tracking-wide">
                XƯỞNG TÙY TÙNG GIẢ TƯỞNG &amp; PROMPT GEMINI VIDEO PHÔNG XANH (#00FF00)
              </h2>
              <p className="text-xs text-amber-200/90">
                100% Nhân vật giả tưởng độc quyền (Không lo bản quyền lịch sử) • Khung toàn thân không cắt góc • Tự động tách phông xanh
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setTab('prompts')}
              className={`px-4 py-1.5 rounded-xl font-serif font-extrabold text-xs border transition-all flex items-center gap-1.5 ${
                tab === 'prompts'
                  ? 'bg-gradient-to-r from-amber-400 to-yellow-500 text-amber-950 border-white shadow-md'
                  : 'bg-black/45 text-amber-200 border-amber-500/50 hover:border-amber-300'
              }`}
            >
              <Film className="w-4 h-4" />
              <span>1. Kho Prompt Gemini &amp; Tải Video Phông Xanh ({fictionalList.length} Tướng Mới)</span>
            </button>

            <button
              onClick={() => setTab('create')}
              className={`px-4 py-1.5 rounded-xl font-serif font-extrabold text-xs border transition-all flex items-center gap-1.5 ${
                tab === 'create'
                  ? 'bg-gradient-to-r from-emerald-400 to-teal-500 text-emerald-950 border-white shadow-md'
                  : 'bg-black/45 text-emerald-200 border-emerald-500/50 hover:border-emerald-300'
              }`}
            >
              <Plus className="w-4 h-4" />
              <span>2. Sáng Tạo Thêm Tùy Tùng Giả Tưởng Mới</span>
            </button>

            <button
              onClick={onClose}
              className="ml-2 w-9 h-9 rounded-full bg-black/50 hover:bg-red-800 border-2 border-amber-300 flex items-center justify-center text-amber-100"
              title="Đóng"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body Content */}
        {tab === 'prompts' ? (
          <div className="flex-1 flex overflow-hidden">
            {/* Left Sidebar: Roster of Fictional Retainers */}
            <div className="w-[330px] border-r-2 border-amber-500/30 bg-black/35 p-4 overflow-y-auto space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold uppercase tracking-wider text-lime-300">
                  ✨ Tùy Tùng Giả Tưởng Độc Quyền
                </span>
                <button
                  onClick={() => setTab('create')}
                  className="px-2 py-0.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-[10px] font-bold text-white border border-emerald-300 flex items-center gap-1"
                >
                  <Plus className="w-3 h-3" /> Thêm Tướng
                </button>
              </div>

              <div className="space-y-2">
                {fictionalList.map((r) => {
                  const active = r.id === selectedPromptRetainerId;
                  const elemCfg = ELEMENT_BADGE_CONFIG[r.element];
                  const hasUploadedVideo = Boolean(getCustomVideoConfig(r.id));
                  return (
                    <button
                      key={r.id}
                      onClick={() => {
                        setSelectedPromptRetainerId(r.id);
                        onSelectRetainer(r.id);
                      }}
                      className={`w-full text-left p-2.5 rounded-2xl border-2 transition-all flex items-center gap-3 ${
                        active
                          ? 'bg-gradient-to-r from-amber-900/90 via-red-900/80 to-amber-900/90 border-yellow-300 shadow-lg scale-[1.01]'
                          : 'bg-stone-900/80 hover:bg-stone-800/90 border-amber-700/40'
                      }`}
                    >
                      <div className="w-11 h-11 rounded-xl bg-black/50 border border-amber-400/60 flex items-center justify-center text-xl shrink-0">
                        {r.avatarEmoji || elemCfg.icon}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-serif font-black text-sm text-[#fff2bd] truncate">
                            {r.name}
                          </span>
                          <span className="px-1.5 py-0.2 rounded bg-red-700 text-[10px] font-black text-yellow-200 border border-yellow-300/60">
                            {r.rarity}
                          </span>
                        </div>
                        <div className="text-[11px] text-amber-200/80 truncate">{r.title}</div>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span className="text-[10px] font-bold text-lime-300">
                            Hệ {r.element} • {r.roleClass}
                          </span>
                          {hasUploadedVideo && (
                            <span className="px-1.5 py-0.2 rounded bg-lime-700/90 text-[9px] font-bold text-white">
                              🟢 Đã có Video
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Other retainers section */}
              <div className="pt-2 border-t border-amber-500/20">
                <div className="text-[11px] font-bold text-amber-300/75 mb-2">
                  Chuyển đổi Tùy Tùng Cũ sang Video Giả Tưởng:
                </div>
                <div className="space-y-1.5">
                  {allSelectable
                    .filter((r) => !r.isFictional)
                    .map((r) => {
                      const active = r.id === selectedPromptRetainerId;
                      return (
                        <button
                          key={r.id}
                          onClick={() => {
                            setSelectedPromptRetainerId(r.id);
                            onSelectRetainer(r.id);
                          }}
                          className={`w-full text-left px-3 py-1.5 rounded-xl border text-xs flex items-center justify-between ${
                            active
                              ? 'bg-amber-800/80 border-yellow-300 text-white font-bold'
                              : 'bg-stone-900/60 border-stone-700 text-amber-200/80 hover:text-white'
                          }`}
                        >
                          <span className="truncate">{r.name}</span>
                          <span className="text-[10px] text-amber-300">
                            {r.rarity} • {r.element}
                          </span>
                        </button>
                      );
                    })}
                </div>
              </div>
            </div>

            {/* Right Main Panel: Prompt Copy & Direct Green-Screen Video Upload */}
            <div className="flex-1 p-6 overflow-y-auto space-y-4">
              {currentPromptTarget && (
                <>
                  {/* Selected Character Summary Banner + 1-Click Upload Button */}
                  <div className="bg-gradient-to-r from-[#3d1a0b] via-[#592510] to-[#3d1a0b] border-2 border-[#e5b85c] rounded-2xl p-4 flex items-center justify-between gap-4 shadow-lg">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-full bg-lime-600 text-white text-xs font-black border border-lime-200">
                          ✨ GIẢ TƯỞNG • PHÔNG XANH #00FF00
                        </span>
                        <span className="px-2 py-0.5 rounded bg-red-800 text-yellow-200 text-xs font-black border border-amber-300">
                          {currentPromptTarget.rarity} • Hệ {currentPromptTarget.element} •{' '}
                          {currentPromptTarget.roleClass}
                        </span>
                      </div>
                      <h3 className="font-serif font-black text-2xl text-[#fff2bd] mt-1">
                        {currentPromptTarget.name} — {currentPromptTarget.title}
                      </h3>
                      <p className="text-xs text-amber-200/90 mt-0.5">
                        Vũ khí &amp; Linh thú: <strong>{currentPromptTarget.weaponLabel}</strong> • Lưu ý màu sắc:{' '}
                        <span className="text-lime-300">{promptPack.costumePaletteNote}</span>
                      </p>
                    </div>

                    <div className="flex flex-col items-end gap-1.5 shrink-0">
                      <button
                        onClick={() => videoInputRef.current?.click()}
                        className="px-5 py-2.5 rounded-2xl bg-gradient-to-r from-lime-600 via-emerald-600 to-green-700 hover:brightness-110 border-2 border-lime-200 text-white font-serif font-black text-sm shadow-[0_0_25px_rgba(132,204,22,0.5)] flex items-center gap-2 transition-transform active:scale-95"
                      >
                        <Upload className="w-4 h-4" />
                        <span>📤 Tải Video Phông Xanh Lên [{currentPromptTarget.name}]</span>
                      </button>
                      <span className="text-[11px] text-lime-300 font-semibold">
                        Tự động bật 🟢 Tách Nền Xanh &amp; giữ nguyên khung 100% không cắt góc
                      </span>
                    </div>
                  </div>

                  {uploadSuccessMsg && (
                    <div className="p-3 rounded-xl bg-emerald-900/90 border-2 border-lime-300 text-lime-100 text-xs font-bold flex items-center justify-between">
                      <span>{uploadSuccessMsg}</span>
                      <button
                        onClick={onClose}
                        className="px-3 py-1 rounded-lg bg-lime-500 text-stone-950 font-black"
                      >
                        Xem Ngay Trên Sân Khấu &gt;&gt;
                      </button>
                    </div>
                  )}

                  {/* 5 Pure-2D Vietnamese Storytelling Motion Style Selector Pills */}
                  <div className="bg-amber-950/55 border-2 border-amber-400/50 rounded-2xl p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-serif font-extrabold text-yellow-300">
                        🎨 Chọn Kịch Bản Chuyển Động 2D Thuần Việt (Khóa nét vẽ 2D phẳng • Gương mặt &amp; Việt Phục Đại Việt • Chống 3D/Trung Quốc):
                      </span>
                      {overrideMotionStyle && (
                        <button
                          onClick={() => setOverrideMotionStyle(null)}
                          className="text-[11px] font-bold text-amber-300 underline hover:text-white"
                        >
                          Về mặc định của tướng
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-5 gap-1.5">
                      {(
                        Object.keys(VIETNAMESE_MOTION_STYLE_LABELS) as VietnameseMotionStyle[]
                      ).map((mKey) => {
                        const info = VIETNAMESE_MOTION_STYLE_LABELS[mKey];
                        const isSelected = activeMotionStyle === mKey;
                        return (
                          <button
                            key={mKey}
                            onClick={() => setOverrideMotionStyle(mKey)}
                            className={`p-2 rounded-xl border text-left transition-all flex flex-col justify-between ${
                              isSelected
                                ? 'bg-gradient-to-b from-red-800 to-amber-800 border-yellow-300 text-white shadow-md scale-[1.01]'
                                : 'bg-stone-900/80 border-stone-700 text-amber-200/85 hover:border-amber-400'
                            }`}
                          >
                            <div className="font-extrabold text-[11px] text-yellow-200 leading-tight">
                              {info.badge}
                            </div>
                            <div className="text-[10px] opacity-90 mt-1 line-clamp-2 leading-snug">
                              {info.subtitle}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Step 1: Gemini Image Prompt (Tạo ảnh gốc phông xanh toàn thân) */}
                  <div className="bg-black/55 border-2 border-amber-500/50 rounded-2xl p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <ImageIcon className="w-4 h-4 text-yellow-300" />
                        <span className="font-serif font-extrabold text-sm text-yellow-300">
                          BƯỚC 1: Prompt Gemini Tạo Ảnh Nhân Vật Gốc Phông Xanh (#00FF00 • Toàn Thân Không Cắt Góc)
                        </span>
                      </div>
                      <button
                        onClick={() =>
                          handleCopy(
                            currentPromptTarget.geminiPromptImage || promptPack.imagePromptVi,
                            'img-vi'
                          )
                        }
                        className="px-3.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs border border-yellow-200 flex items-center gap-1.5 shadow"
                      >
                        {copiedKey === 'img-vi' ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-lime-200" />
                            <span>Đã Sao Chép Prompt Ảnh!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>📋 Sao Chép Prompt Tạo Ảnh</span>
                          </>
                        )}
                      </button>
                    </div>
                    <pre className="text-xs text-amber-100/95 bg-stone-950/90 border border-amber-500/30 rounded-xl p-3 whitespace-pre-wrap font-sans leading-relaxed select-all">
                      {overrideMotionStyle
                        ? promptPack.imagePromptVi
                        : currentPromptTarget.geminiPromptImage || promptPack.imagePromptVi}
                    </pre>
                  </div>

                  {/* Step 2: Gemini / Veo Video Prompt (Tạo video chuyển động lặp phông xanh) */}
                  <div className="bg-black/55 border-2 border-lime-500/60 rounded-2xl p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Film className="w-4 h-4 text-lime-300" />
                        <span className="font-serif font-extrabold text-sm text-lime-300">
                          BƯỚC 2: Prompt Gemini / Veo Tạo Video Chuyển Động Phông Xanh (Camera Cố Định • Không Phóng To)
                        </span>
                      </div>
                      <button
                        onClick={() =>
                          handleCopy(
                            overrideMotionStyle
                              ? promptPack.videoPromptVi
                              : currentPromptTarget.geminiPromptVideo || promptPack.videoPromptVi,
                            'vid-vi'
                          )
                        }
                        className="px-3.5 py-1.5 rounded-xl bg-lime-600 hover:bg-lime-500 text-white font-bold text-xs border border-lime-200 flex items-center gap-1.5 shadow"
                      >
                        {copiedKey === 'vid-vi' ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-yellow-200" />
                            <span>Đã Sao Chép Prompt Video!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>📋 Sao Chép Prompt Tạo Video</span>
                          </>
                        )}
                      </button>
                    </div>
                    <pre className="text-xs text-lime-100/95 bg-stone-950/90 border border-lime-500/30 rounded-xl p-3 whitespace-pre-wrap font-sans leading-relaxed select-all">
                      {overrideMotionStyle
                        ? promptPack.videoPromptVi
                        : currentPromptTarget.geminiPromptVideo || promptPack.videoPromptVi}
                    </pre>
                  </div>

                  {/* Step 3: English Prompt Option (Cho Veo / Gemini bản Tiếng Anh nếu muốn độ chính xác cao nhất) */}
                  <div className="bg-black/45 border border-sky-400/50 rounded-2xl p-3.5 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-serif font-bold text-xs text-sky-300">
                        🌐 Bản Prompt Tiếng Anh Gộp (Khuyên dùng khi tạo trực tiếp bằng Gemini Veo Video Generator):
                      </span>
                      <button
                        onClick={() => handleCopy(promptPack.combinedPromptEn, 'vid-en')}
                        className="px-3 py-1 rounded-xl bg-sky-700 hover:bg-sky-600 text-white font-bold text-xs border border-sky-300 flex items-center gap-1"
                      >
                        {copiedKey === 'vid-en' ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>Đã Copy Bản Tiếng Anh!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>📋 Copy English Prompt</span>
                          </>
                        )}
                      </button>
                    </div>
                    <pre className="text-[11px] text-sky-100/90 bg-stone-950/80 border border-sky-500/20 rounded-xl p-2.5 whitespace-pre-wrap font-sans leading-relaxed select-all">
                      {promptPack.combinedPromptEn}
                    </pre>
                  </div>
                </>
              )}
            </div>
          </div>
        ) : (
          /* TAB 2: CREATE NEW CUSTOM FICTIONAL RETAINER */
          <div className="flex-1 p-6 overflow-y-auto grid grid-cols-12 gap-6">
            <div className="col-span-7 space-y-4">
              <div className="flex items-center justify-between bg-amber-950/50 border border-amber-500/40 rounded-2xl p-3.5">
                <div>
                  <h3 className="font-serif font-black text-base text-yellow-300">
                    ✨ Tự Thiết Kế Tùy Tùng Giả Tưởng Mới
                  </h3>
                  <p className="text-xs text-amber-200/80">
                    Bấm nút Gợi ý ngẫu nhiên hoặc tự nhập tên, vũ khí, linh thú để tạo nhân vật &amp; prompt phông xanh riêng
                  </p>
                </div>
                <button
                  onClick={handleRandomizePreset}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-purple-700 to-indigo-700 hover:brightness-110 border border-purple-300 text-white font-bold text-xs flex items-center gap-1.5 shadow-lg"
                >
                  <Dices className="w-4 h-4 text-yellow-300" />
                  <span>🎲 Gợi Ý Tướng Giả Tưởng Khác</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block font-bold text-amber-200 mb-1">Tên Tùy Tùng Giả Tưởng:</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-stone-900 border border-amber-500/60 text-amber-100 font-bold focus:outline-none focus:border-yellow-300"
                    placeholder="VD: Nguyệt Ảnh Tinh Quân"
                  />
                </div>
                <div>
                  <label className="block font-bold text-amber-200 mb-1">Danh Hiệu:</label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-stone-900 border border-amber-500/60 text-amber-100 font-bold focus:outline-none focus:border-yellow-300"
                    placeholder="VD: Ngân Hà Tư Mệnh"
                  />
                </div>
                <div>
                  <label className="block font-bold text-amber-200 mb-1">Thế Lực / Môn Phái Giả Tưởng:</label>
                  <input
                    type="text"
                    value={dynasty}
                    onChange={(e) => setDynasty(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-stone-900 border border-amber-500/60 text-amber-100 font-bold focus:outline-none focus:border-yellow-300"
                    placeholder="VD: Tinh Vân Các"
                  />
                </div>
                <div>
                  <label className="block font-bold text-amber-200 mb-1">Vũ Khí Cầm Tay:</label>
                  <input
                    type="text"
                    value={weaponLabel}
                    onChange={(e) => setWeaponLabel(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-stone-900 border border-amber-500/60 text-amber-100 font-bold focus:outline-none focus:border-yellow-300"
                    placeholder="VD: Quạt Ngân Hà & Ngọc Tiêu"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 text-xs">
                <div>
                  <label className="block font-bold text-amber-200 mb-1">Hệ Ngũ Hành:</label>
                  <div className="flex gap-1">
                    {ELEMENTS.map((el) => (
                      <button
                        key={el}
                        onClick={() => setElement(el)}
                        className={`flex-1 py-1.5 rounded-lg border font-bold ${
                          element === el
                            ? 'bg-amber-600 border-yellow-200 text-white'
                            : 'bg-stone-900 border-stone-700 text-stone-300'
                        }`}
                      >
                        {el}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block font-bold text-amber-200 mb-1">Chức Nghiệp (Phái):</label>
                  <div className="grid grid-cols-2 gap-1">
                    {ROLES.map((rl) => (
                      <button
                        key={rl}
                        onClick={() => setRoleClass(rl)}
                        className={`py-1 rounded-lg border font-bold text-[11px] ${
                          roleClass === rl
                            ? 'bg-red-700 border-yellow-200 text-white'
                            : 'bg-stone-900 border-stone-700 text-stone-300'
                        }`}
                      >
                        {rl}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block font-bold text-amber-200 mb-1">Độ Hiếm &amp; Hình Tượng:</label>
                  <div className="flex gap-1">
                    {RARITIES.map((ra) => (
                      <button
                        key={ra}
                        onClick={() => setRarity(ra)}
                        className={`flex-1 py-1.5 rounded-lg border font-black ${
                          rarity === ra
                            ? 'bg-amber-500 border-white text-stone-950'
                            : 'bg-stone-900 border-stone-700 text-stone-300'
                        }`}
                      >
                        {ra}
                      </button>
                    ))}
                    <button
                      onClick={() => setGenderStyle((g) => (g === 'nam' ? 'nu' : 'nam'))}
                      className="px-2.5 py-1.5 rounded-lg border border-amber-400/60 bg-stone-800 text-amber-200 font-bold"
                    >
                      {genderStyle === 'nam' ? 'Nam' : 'Nữ'}
                    </button>
                  </div>
                </div>
              </div>

              <div className="space-y-2.5 text-xs">
                <div>
                  <label className="block font-bold text-amber-200 mb-1">
                    Linh Thú / Pháp Bảo Bay Phía Sau (Nằm gọn trong khung):
                  </label>
                  <input
                    type="text"
                    value={spiritBeast}
                    onChange={(e) => setSpiritBeast(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-stone-900 border border-amber-500/60 text-amber-100 font-bold focus:outline-none focus:border-yellow-300"
                    placeholder="VD: Bạch Hồ Chín Đuôi bằng ánh trăng bạc"
                  />
                </div>
                <div>
                  <label className="block font-bold text-amber-200 mb-1">
                    Mô Tả Trang Phục &amp; Thần Thái (Tránh dùng màu xanh lá tươi trùng phông nền):
                  </label>
                  <textarea
                    rows={2}
                    value={visualDesc}
                    onChange={(e) => setVisualDesc(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-stone-900 border border-amber-500/60 text-amber-100 focus:outline-none focus:border-yellow-300"
                  />
                </div>
              </div>

              <button
                onClick={handleCreateNewFictionalRetainer}
                className="w-full py-3 rounded-2xl bg-gradient-to-r from-emerald-600 via-lime-600 to-emerald-700 hover:brightness-110 border-2 border-yellow-200 text-white font-serif font-black text-base shadow-[0_10px_25px_rgba(16,185,129,0.5)] flex items-center justify-center gap-2"
              >
                <Wand2 className="w-5 h-5" />
                <span>➕ Đẩy Nhân Vật [{name}] Vào Game &amp; Mở Khung Tải Video Phông Xanh</span>
              </button>
            </div>

            {/* Right Live Generated Gemini Prompt Preview */}
            <div className="col-span-5 bg-black/55 border-2 border-lime-500/50 rounded-2xl p-4 flex flex-col justify-between space-y-3">
              <div className="space-y-3 overflow-y-auto">
                <div className="flex items-center justify-between">
                  <span className="font-serif font-extrabold text-xs text-lime-300">
                    🎬 Prompt Gemini Phông Xanh Tự Động Sinh Cho [{name}]:
                  </span>
                  <button
                    onClick={() => handleCopy(livePreviewPrompts.videoPromptVi, 'create-vid')}
                    className="px-2.5 py-1 rounded-lg bg-lime-600 text-white font-bold text-[11px] flex items-center gap-1"
                  >
                    {copiedKey === 'create-vid' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    <span>Copy Prompt Video</span>
                  </button>
                </div>
                <pre className="text-[11px] text-amber-100/90 bg-stone-950/90 border border-amber-500/30 rounded-xl p-3 whitespace-pre-wrap font-sans leading-relaxed">
                  {livePreviewPrompts.imagePromptVi}
                </pre>
                <pre className="text-[11px] text-lime-100/90 bg-stone-950/90 border border-lime-500/30 rounded-xl p-3 whitespace-pre-wrap font-sans leading-relaxed">
                  {livePreviewPrompts.videoPromptVi}
                </pre>
              </div>
              <div className="text-[11px] text-amber-200/80 bg-amber-950/60 border border-amber-500/30 rounded-xl p-2.5">
                💡 Sau khi bấm <strong>&ldquo;Đẩy Nhân Vật Vào Game&rdquo;</strong>, nhân vật sẽ xuất hiện ngay trong{' '}
                <strong>Đồ Giám Tùy Tùng</strong>, <strong>Đội Hình</strong> và <strong>Bồi Dưỡng</strong> để bạn bấm{' '}
                <strong>Tải Video Lên</strong>!
              </div>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
};
