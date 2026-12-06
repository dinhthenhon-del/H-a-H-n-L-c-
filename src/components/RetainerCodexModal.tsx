import React, { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, Search, X, Filter, Sparkles, CheckCircle2 } from 'lucide-react';
import { Retainer, RarityType, ElementType, RoleClass } from '../types/game';
import {
  ELEMENT_BADGE_CONFIG,
  getCharacterAsset,
  TransparentVideoLoop,
} from './CharacterSprite';

interface RetainerCodexModalProps {
  retainers: Retainer[];
  onClose: () => void;
  onSelectRetainer: (retainerId: string, mode: 'codex' | 'upgrade') => void;
  onOpenObtainPopup: (retainer: Retainer) => void;
  onOpenFictionalStudio?: (tab?: 'prompts' | 'create') => void;
}

const ELEMENT_FILTERS: ('Tất cả' | ElementType)[] = ['Tất cả', 'Kim', 'Mộc', 'Thủy', 'Hỏa', 'Thổ'];
const ROLE_TABS: { key: 'Tất cả' | RoleClass; label: string; sub?: string }[] = [
  { key: 'Tất cả', label: 'TẤT CẢ' },
  { key: 'Hộ Vệ', label: 'HỘ VỆ' },
  { key: 'Học Sĩ', label: 'HỌC SĨ' },
  { key: 'Y Sư', label: 'Y SƯ', sub: '薬師' },
  { key: 'Thự Quan', label: 'THỰ QUAN', sub: '尚食' },
];

export const RetainerCodexModal: React.FC<RetainerCodexModalProps> = ({
  retainers,
  onClose,
  onSelectRetainer,
  onOpenObtainPopup,
  onOpenFictionalStudio,
}) => {
  const [rarityFilter, setRarityFilter] = useState<'Tất cả' | RarityType>('Tất cả');
  const [elementFilter, setElementFilter] = useState<'Tất cả' | ElementType>('Tất cả');
  const [roleFilter, setRoleFilter] = useState<'Tất cả' | RoleClass>('Tất cả');
  const [onlyOwned, setOnlyOwned] = useState(false);
  const [onlyFictional, setOnlyFictional] = useState(false);
  const [page, setPage] = useState(0);
  const [, setVideoTick] = useState(0);

  useEffect(() => {
    const onVideoChange = () => setVideoTick((t) => t + 1);
    window.addEventListener('cung-dinh-custom-video-change', onVideoChange);
    return () => window.removeEventListener('cung-dinh-custom-video-change', onVideoChange);
  }, []);

  const filteredRetainers = useMemo(() => {
    return retainers.filter((r) => {
      if (r.isMainCharacter) return false;
      if (rarityFilter !== 'Tất cả' && r.rarity !== rarityFilter) return false;
      if (elementFilter !== 'Tất cả' && r.element !== elementFilter) return false;
      if (roleFilter !== 'Tất cả' && r.roleClass !== roleFilter) return false;
      if (onlyOwned && !r.owned) return false;
      if (onlyFictional && !r.isFictional) return false;
      return true;
    });
  }, [retainers, rarityFilter, elementFilter, roleFilter, onlyOwned, onlyFictional]);

  const cardsPerPage = 3;
  const totalPages = Math.max(1, Math.ceil(filteredRetainers.length / cardsPerPage));
  const currentPage = Math.min(page, totalPages - 1);
  const visibleCards = filteredRetainers.slice(
    currentPage * cardsPerPage,
    currentPage * cardsPerPage + cardsPerPage
  );

  const handleFilterChange = (updater: () => void) => {
    updater();
    setPage(0);
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 backdrop-blur-xs p-4 select-none">
      {/* Imperial Palace Sunset Lotus Pond Backdrop behind Modal */}
      <div
        className="absolute inset-0 bg-cover bg-center opacity-40 pointer-events-none"
        style={{ backgroundImage: `url('/assets/0b9263f0-83cf-40c7-8b14-8e0159b873c2.png')`, filter: 'blur(8px)' }}
      />

      <motion.div
        initial={{ scale: 0.94, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.94, opacity: 0 }}
        className="relative w-full max-w-[1480px] h-[850px] flex items-stretch z-10"
      >
        {/* Left Imperial Scroll Pillar ("TRANG PHỤC / DANH TƯỚNG" matching reference image) */}
        <div className="w-32 bg-gradient-to-r from-[#8b5a2b] via-[#f7e7c4] to-[#a6733e] rounded-l-3xl border-4 border-[#5a2d12] shadow-[0_0_35px_rgba(0,0,0,0.95)] flex flex-col items-center py-5 relative z-20">
          {/* Top Golden Finial & Red Silk Cord */}
          <div className="w-24 h-7 rounded-t-full bg-gradient-to-r from-amber-600 via-yellow-300 to-amber-700 border-2 border-[#4a2109] -mt-7 mb-1 shadow-md" />
          <div className="w-28 h-5 bg-gradient-to-r from-red-900 via-red-600 to-red-900 border-y border-amber-300 mb-3 shadow" />

          {/* Circular "TRANG PHỤC" Medallion */}
          <div className="w-24 h-24 rounded-full bg-gradient-to-br from-[#a1231b] via-[#7c1610] to-[#470a06] border-4 border-[#f5c558] shadow-[0_0_18px_rgba(245,197,88,0.6)] flex flex-col items-center justify-center text-center p-1 mb-2">
            <span className="text-sm font-serif font-extrabold text-[#fce79c] tracking-wider leading-tight">
              TRANG
            </span>
            <span className="text-sm font-serif font-extrabold text-[#fce79c] tracking-wider leading-tight">
              PHỤC
            </span>
          </div>

          {/* Red Lucky Knot Tassel */}
          <div className="flex flex-col items-center mb-2">
            <div className="w-6 h-6 rotate-45 bg-red-600 border-2 border-amber-300 shadow flex items-center justify-center">
              <div className="w-2 h-2 rounded-full bg-emerald-400" />
            </div>
            <div className="w-1.5 h-6 bg-red-600" />
          </div>

          {/* Vertical Calligraphy Title "DANH TƯỚNG" */}
          <div className="flex-1 flex items-center justify-center py-2">
            <div className="vertical-text font-serif font-black text-3xl tracking-[0.28em] text-[#8c1812] drop-shadow-[0_1px_1px_rgba(255,255,255,0.85)]">
              DANH TƯỚNG
            </div>
          </div>

          {/* Bottom Red Silk Wrap & Owned Counter */}
          <div className="w-28 h-5 bg-gradient-to-r from-red-900 via-red-600 to-red-900 border-y border-amber-300 mt-2 mb-1 shadow" />
          <div className="text-[11px] font-bold text-[#4a2109] bg-[#f8e3a8] px-2.5 py-0.5 rounded-full border border-[#8b5a2b] shadow">
            {retainers.filter((r) => !r.isMainCharacter && r.owned).length}/
            {retainers.filter((r) => !r.isMainCharacter).length} Sở hữu
          </div>
        </div>

        {/* Center Main Scroll Frame */}
        <div className="flex-1 bg-gradient-to-b from-[#eedbb8] via-[#e5cca0] to-[#d5b580] border-y-[10px] border-r-[10px] border-[#5c2c16] shadow-2xl flex flex-col relative overflow-hidden">
          {/* Top Bar matching reference: "Hiếm: Tất cả [funnel]" on left, Element pills in center, "Chạm vào Danh Tướng để xem chi tiết" on right */}
          <div className="h-16 px-7 bg-gradient-to-b from-[#e8d5b5] to-[#dac196] border-b-2 border-[#b5925d] flex items-center justify-between text-[#421f0c]">
            {/* Left: Rarity Dropdown + Element Filter Pills */}
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <span className="text-lg font-serif font-extrabold text-[#381908]">Hiếm:</span>
                <div className="relative flex items-center bg-[#d2b382] hover:bg-[#c8a670] px-4 py-1.5 rounded-lg border-2 border-[#9e7442] shadow-inner">
                  <select
                    value={rarityFilter}
                    onChange={(e) =>
                      handleFilterChange(() => setRarityFilter(e.target.value as 'Tất cả' | RarityType))
                    }
                    className="bg-transparent text-[#381908] font-bold text-base focus:outline-none cursor-pointer pr-6"
                  >
                    <option value="Tất cả">Tất cả</option>
                    <option value="UR">UR - Thần Tướng</option>
                    <option value="SSR">SSR - Danh Tướng</option>
                    <option value="SR">SR - Lương Tướng</option>
                  </select>
                  <Filter className="w-4 h-4 text-[#78491d] pointer-events-none -ml-4" />
                </div>
              </div>

              {/* 5 Elements Filter Pills (Kim, Mộc, Thủy, Hỏa, Thổ) */}
              <div className="flex items-center gap-1.5 bg-[#ceb080]/80 p-1 rounded-xl border border-[#9e7442]">
                {ELEMENT_FILTERS.map((elem) => {
                  const active = elementFilter === elem;
                  const badge = elem !== 'Tất cả' ? ELEMENT_BADGE_CONFIG[elem] : null;
                  return (
                    <button
                      key={elem}
                      onClick={() => handleFilterChange(() => setElementFilter(elem))}
                      className={`px-2.5 py-1 rounded-lg text-xs font-extrabold transition-all flex items-center gap-1 ${
                        active
                          ? 'bg-gradient-to-b from-[#9c2418] to-[#68130b] text-[#fde69e] border border-[#f5c558] shadow'
                          : 'text-[#4e260e] hover:bg-[#bfa06e]'
                      }`}
                    >
                      {badge && <span>{badge.icon}</span>}
                      <span>{elem === 'Tất cả' ? 'Ngũ Hành' : elem}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right: Fictional Filter & Gemini Prompt Studio Button */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => handleFilterChange(() => setOnlyFictional((v) => !v))}
                className={`px-3 py-1.5 rounded-lg border-2 text-xs font-serif font-extrabold transition-all flex items-center gap-1 shadow-sm ${
                  onlyFictional
                    ? 'bg-gradient-to-r from-lime-700 to-emerald-800 border-lime-200 text-white scale-105'
                    : 'bg-[#f3e5c8] border-[#b7935b] text-[#381908] hover:bg-[#e5d2ab]'
                }`}
                title="Chỉ hiển thị các Tùy Tùng Giả Tưởng Độc Quyền (Không bản quyền lịch sử)"
              >
                <span>✨ {onlyFictional ? 'Đang Lọc: Tướng Giả Tưởng' : 'Lọc Tướng Giả Tưởng'}</span>
              </button>

              {onOpenFictionalStudio && (
                <button
                  onClick={() => onOpenFictionalStudio('prompts')}
                  className="px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-[#8c1812] via-[#b02218] to-[#8c1812] hover:brightness-110 border-2 border-[#f5c558] text-[#fff2bd] text-xs font-serif font-extrabold shadow-md flex items-center gap-1.5"
                >
                  <span>🎬 Prompt Gemini Phông Xanh &amp; Tạo Tướng Mới</span>
                </button>
              )}
            </div>
          </div>

          {/* Carousel Body: 3 Vertical Hanging Scroll Cards */}
          <div className="flex-1 relative flex items-center justify-center px-12 py-4">
            {/* Left Page Arrow */}
            <button
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              disabled={currentPage === 0}
              className={`absolute left-2.5 z-30 w-11 h-20 rounded-2xl border-2 flex items-center justify-center transition-all shadow-xl ${
                currentPage === 0
                  ? 'bg-stone-800/30 border-stone-600/30 text-stone-500 cursor-not-allowed'
                  : 'bg-gradient-to-b from-[#9c2418] to-[#561009] border-[#f5c558] text-[#fde69e] hover:scale-105 hover:brightness-110'
              }`}
              title="Trang trước"
            >
              <ChevronLeft className="w-7 h-7" />
            </button>

            {visibleCards.length === 0 ? (
              <div className="text-center py-20 text-[#5c2c16]">
                <p className="text-2xl font-serif font-bold mb-2">
                  Không tìm thấy Danh Tướng phù hợp bộ lọc
                </p>
                <button
                  onClick={() => {
                    setRarityFilter('Tất cả');
                    setElementFilter('Tất cả');
                    setRoleFilter('Tất cả');
                    setOnlyOwned(false);
                    setPage(0);
                  }}
                  className="mt-3 px-5 py-2 rounded-xl bg-red-800 text-amber-100 font-bold border border-amber-400"
                >
                  Đặt lại bộ lọc
                </button>
              </div>
            ) : (
              <div className="w-full h-full grid grid-cols-3 gap-7 items-stretch">
                <AnimatePresence mode="popLayout">
                  {visibleCards.map((retainer, idx) => {
                    const elemStyle = ELEMENT_BADGE_CONFIG[retainer.element];
                    const asset = getCharacterAsset(retainer.id);
                    const roleLines = retainer.roleTag.split('•').map((s) => s.trim());
                    const fragPercent = Math.min(
                      100,
                      Math.round((retainer.fragments / retainer.maxFragments) * 100)
                    );

                    return (
                      <motion.div
                        key={retainer.id}
                        initial={{ opacity: 0, y: 18 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -18 }}
                        transition={{ delay: idx * 0.05 }}
                        onClick={() => onSelectRetainer(retainer.id, 'codex')}
                        className="group relative flex flex-col cursor-pointer transition-transform duration-300 hover:-translate-y-1.5"
                      >
                        {/* Top Wooden Hanging Scroll Rod with End Caps */}
                        <div className="relative h-5 mx-1 bg-gradient-to-b from-[#e0bc85] via-[#b8894f] to-[#785124] rounded-full border-2 border-[#4d2f12] shadow-md z-20 flex items-center justify-between">
                          <div className="w-3.5 h-6 -ml-2 rounded-sm bg-gradient-to-b from-[#8c4319] to-[#4d2109] border border-[#f5c558]" />
                          <div className="w-3.5 h-6 -mr-2 rounded-sm bg-gradient-to-b from-[#8c4319] to-[#4d2109] border border-[#f5c558]" />
                        </div>

                        {/* Main Scroll Artwork Body */}
                        <div className="flex-1 mx-2.5 -mt-1 relative overflow-hidden border-x-4 border-[#9e7442] bg-[#e8cfa1] shadow-[0_12px_25px_rgba(48,24,10,0.45)] group-hover:border-[#f5c558] transition-colors">
                          {/* Authentic Scroll Card Artwork from assets/cropped/ + Chroma-Keyed Live Video Loop Overlay */}
                          <div
                            className="w-full h-full relative overflow-hidden"
                            style={{ animationDelay: `${idx * 0.65}s` }}
                          >
                            <img
                              src={asset.card}
                              alt={retainer.name}
                              className={`w-full h-full object-cover object-top hd-crisp-art group-hover:scale-[1.03] transition-transform duration-500 ${
                                asset.videoLoop ? 'opacity-35 blur-[1px]' : 'animate-spine-breathe'
                              }`}
                              draggable={false}
                            />
                            {asset.videoLoop && asset.videoKeyMode ? (
                              <div className="absolute inset-0 flex items-end justify-center pt-4 pb-6 z-10 pointer-events-none">
                                <TransparentVideoLoop
                                  videoSrc={asset.videoLoop}
                                  keyMode={asset.videoKeyMode}
                                  skipStartSeconds={asset.skipStartSeconds ?? 0.2}
                                  fallbackImg={asset.cutout}
                                />
                              </div>
                            ) : (
                              /* Secondary 2.5D Silk & Hair Wind Sway Layer for static cards */
                              <img
                                src={asset.card}
                                alt=""
                                aria-hidden="true"
                                className="absolute inset-0 w-full h-full object-cover object-top hd-crisp-art animate-spine-cloth pointer-events-none"
                                style={{
                                  clipPath: 'polygon(8% 18%, 92% 18%, 92% 82%, 8% 82%)',
                                  animationDelay: `${idx * 0.65}s`,
                                }}
                                draggable={false}
                              />
                            )}
                            {/* Periodic Metallic Weapon / Gold Thread Sheen */}
                            <div
                              className="absolute inset-y-0 -left-1/2 w-1/2 bg-gradient-to-r from-transparent via-amber-100/30 to-transparent pointer-events-none animate-weapon-sheen z-10"
                              style={{ animationDelay: `${idx * 0.9}s` }}
                            />
                          </div>

                          {/* Top-Right Badges: Element, Rarity & Magnifying Glass Inspect */}
                          <div className="absolute top-3 right-3 z-20 flex items-center gap-1.5">
                            <span
                              className={`px-2 py-0.5 rounded-md text-[11px] font-black border shadow ${
                                retainer.rarity === 'UR'
                                  ? 'bg-gradient-to-r from-red-700 to-amber-600 text-yellow-100 border-yellow-300'
                                  : retainer.rarity === 'SSR'
                                  ? 'bg-gradient-to-r from-amber-500 to-yellow-600 text-amber-950 border-yellow-200'
                                  : 'bg-gradient-to-r from-purple-700 to-indigo-800 text-purple-100 border-purple-300'
                              }`}
                            >
                              {retainer.rarity}
                            </span>
                            <div
                              className={`w-7 h-7 rounded-full border ${elemStyle.bg} ${elemStyle.border} flex items-center justify-center text-xs shadow`}
                              title={`Hệ ${retainer.element} • ${retainer.roleClass}`}
                            >
                              {elemStyle.icon}
                            </div>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                onSelectRetainer(retainer.id, 'codex');
                              }}
                              className="w-8 h-8 rounded-full bg-[#3b1c0a]/85 border border-amber-300 text-amber-200 flex items-center justify-center hover:scale-110 hover:bg-red-900 transition-transform shadow-lg"
                              title="Xem chi tiết Tùy Tùng"
                            >
                              <Search className="w-4 h-4" />
                            </button>
                          </div>

                          {/* Fallback Calligraphy Name for cards whose source image didn't have baked calligraphy (including all new Fictional Retainers) */}
                          {(retainer.isFictional ||
                            retainer.id === 'nguyen-du' ||
                            retainer.id === 'ho-xuan-huong' ||
                            retainer.id === 'lan-ong') && (
                            <div className="absolute top-4 left-3 z-20 flex flex-col items-center gap-1">
                              <div className="bg-[#f7ebd2]/92 border-2 border-[#8c5828] rounded-xl px-2 py-2 shadow-md">
                                <div className="vertical-text font-serif font-black text-lg text-[#2b1205] tracking-widest">
                                  {retainer.name}
                                </div>
                              </div>
                              {retainer.isFictional && (
                                <span className="px-1.5 py-0.5 rounded bg-lime-700/95 border border-lime-200 text-[9px] font-black text-white shadow">
                                  ✨ GIẢ TƯỞNG
                                </span>
                              )}
                            </div>
                          )}

                          {/* Bottom Green HP Bar Strip (matching reference cards) */}
                          <div className="absolute bottom-2 inset-x-4 z-20 flex items-center gap-2 bg-black/45 backdrop-blur-[2px] px-2.5 py-1 rounded-full border border-amber-300/50">
                            <span className="text-xs font-black text-[#fce79c] drop-shadow">HP</span>
                            <div className="flex-1 h-2.5 bg-[#2a170b] rounded-full border border-[#a87b4c] overflow-hidden">
                              <div className="h-full w-full bg-gradient-to-r from-[#38a128] via-[#68d345] to-[#48b832] rounded-full" />
                            </div>
                          </div>
                        </div>

                        {/* Bottom Crimson Brocade Banner (matching reference image: Role lines, 5 Golden Stars, Ownership / Shards & Cách nhận >>) */}
                        <div className="mx-1.5 -mt-0.5 bg-gradient-to-b from-[#821512] via-[#680e0c] to-[#4a0806] border-x-4 border-b-4 border-[#b58442] rounded-b-2xl px-4 pt-2.5 pb-3 text-center relative z-20 shadow-[0_10px_20px_rgba(0,0,0,0.65)]">
                          {/* Gold inner hairline */}
                          <div className=" inset-1 border border-amber-400/25 rounded-b-xl pointer-events-none absolute" />

                          {/* 2-line Role Title in Gold */}
                          <div className="font-serif font-extrabold text-sm leading-tight uppercase tracking-wider text-[#f8d778] drop-shadow mb-1">
                            <div>{roleLines[0] || retainer.roleClass}</div>
                            <div className="text-xs text-[#f5c453]">
                              {roleLines[1] || `HỆ ${retainer.element}`}
                            </div>
                          </div>

                          {/* 5 Golden Stars Row */}
                          <div className="flex items-center justify-center gap-1 my-1">
                            {Array.from({ length: retainer.stars }).map((_, sIdx) => (
                              <span
                                key={sIdx}
                                className="text-base leading-none drop-shadow-[0_2px_3px_rgba(0,0,0,0.9)]"
                              >
                                ⭐
                              </span>
                            ))}
                          </div>

                          {/* Shard Progress Bar + Status Pill */}
                          <div className="flex items-center gap-2 my-1.5 relative z-10">
                            <div className="flex-1 h-4 bg-black/65 rounded-full border border-[#d6a85a] overflow-hidden relative">
                              <div
                                className="h-full bg-gradient-to-r from-amber-600 via-yellow-400 to-amber-300 transition-all duration-500"
                                style={{ width: `${fragPercent}%` }}
                              />
                              <span className="absolute inset-0 flex items-center justify-center text-[10px] font-extrabold text-white drop-shadow">
                                Mảnh: {retainer.fragments}/{retainer.maxFragments}
                              </span>
                            </div>

                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                onOpenObtainPopup(retainer);
                              }}
                              className="px-2.5 py-0.5 rounded-full bg-gradient-to-r from-[#8f6329] to-[#634116] hover:from-amber-500 hover:to-yellow-500 hover:text-amber-950 text-[#fce79c] font-bold text-[10px] border border-[#e3b96b] shadow transition-all"
                            >
                              Cách nhận &gt;&gt;
                            </button>
                          </div>

                          {/* Authentic Plaque Button ("ĐÃ SỞ HỮU • BỒI DƯỠNG" or "CHƯA SỞ HỮU") */}
                          <div className="mt-1 flex justify-center relative z-10">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                onSelectRetainer(retainer.id, retainer.owned ? 'upgrade' : 'codex');
                              }}
                              className={`px-5 py-1 rounded-lg border-2 font-serif font-extrabold text-xs tracking-wider uppercase shadow-md transition-all flex items-center gap-1.5 ${
                                retainer.owned
                                  ? 'bg-gradient-to-b from-[#6e4f23] to-[#463012] border-[#f0c76e] text-[#fff1b8] hover:brightness-110'
                                  : 'bg-gradient-to-b from-[#5e3d1e] to-[#3b2410] border-[#c49a52] text-[#e8d1a0] hover:brightness-110'
                              }`}
                            >
                              {retainer.owned ? (
                                <>
                                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300" />
                                  <span>ĐÃ SỞ HỮU • BỒI DƯỠNG</span>
                                </>
                              ) : (
                                <>
                                  <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                                  <span>CHƯA SỞ HỮU</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>
            )}

            {/* Right Page Arrow */}
            <button
              onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
              disabled={currentPage >= totalPages - 1}
              className={`absolute right-2.5 z-30 w-11 h-20 rounded-2xl border-2 flex items-center justify-center transition-all shadow-xl ${
                currentPage >= totalPages - 1
                  ? 'bg-stone-800/30 border-stone-600/30 text-stone-500 cursor-not-allowed'
                  : 'bg-gradient-to-b from-[#9c2418] to-[#561009] border-[#f5c558] text-[#fde69e] hover:scale-105 hover:brightness-110'
              }`}
              title="Trang sau"
            >
              <ChevronRight className="w-7 h-7" />
            </button>
          </div>

          {/* Bottom Page Bar */}
          <div className="h-10 bg-[#46210e] border-t-2 border-[#a87b4c] flex items-center justify-between px-8 text-xs text-amber-200">
            <div>
              Đang hiển thị <span className="font-bold text-amber-300">{visibleCards.length}</span> /{' '}
              <span className="font-bold text-amber-300">{filteredRetainers.length}</span> Danh Tướng
            </div>
            <div className="flex items-center gap-2">
              {Array.from({ length: totalPages }).map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => setPage(idx)}
                  className={`h-2 rounded-full transition-all ${
                    currentPage === idx ? 'w-8 bg-amber-400' : 'w-2 bg-amber-800 hover:bg-amber-600'
                  }`}
                />
              ))}
            </div>
            <div>
              Trang {currentPage + 1} / {totalPages}
            </div>
          </div>
        </div>

        {/* Right Edge Wooden Bookmark Tabs matching reference: Close X on top, SỞ HỮU, TẤT CẢ, HỘ VỆ, HỌC SĨ, Y SƯ, THỰ QUAN */}
        <div className="w-28 flex flex-col justify-between py-2 pl-0.5 relative z-20">
          {/* Close Red-Gold Circle Button */}
          <div className="flex justify-center -mt-3 mb-2">
            <button
              onClick={onClose}
              className="w-16 h-16 rounded-full bg-gradient-to-b from-[#c73224] via-[#9c1d13] to-[#690e07] border-4 border-[#f5c558] text-[#fce79c] flex items-center justify-center shadow-[0_6px_20px_rgba(0,0,0,0.85)] hover:scale-110 transition-transform"
              title="Đóng Đồ Giám"
            >
              <X className="w-9 h-9 stroke-[3.5]" />
            </button>
          </div>

          {/* Vertical Wooden Bookmark Tabs */}
          <div className="flex-1 flex flex-col gap-2 justify-center pr-1">
            {/* SỞ HỮU Toggle Tab */}
            <button
              onClick={() => handleFilterChange(() => setOnlyOwned((v) => !v))}
              className={`relative py-3.5 px-2 rounded-r-2xl border-y-2 border-r-2 font-serif font-extrabold text-sm tracking-wider transition-all shadow-lg flex flex-col items-center justify-center leading-tight ${
                onlyOwned
                  ? 'bg-gradient-to-r from-[#a12a19] via-[#c74227] to-[#8f1f11] border-[#f5c558] text-[#fff2bd] translate-x-1.5 scale-105'
                  : 'bg-gradient-to-r from-[#4f2814] to-[#63341b] border-[#8c5832] text-[#e6cba5] hover:text-white'
              }`}
            >
              <span>SỞ</span>
              <span>HỮU</span>
              {onlyOwned && (
                <span className="absolute -top-1.5 -right-1.5 text-sm drop-shadow">🌸</span>
              )}
            </button>

            {/* Role Tabs: TẤT CẢ, HỘ VỆ, HỌC SĨ, Y SƯ, THỰ QUAN */}
            {ROLE_TABS.map((tab) => {
              const active = roleFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  onClick={() => handleFilterChange(() => setRoleFilter(tab.key))}
                  className={`relative py-3.5 px-2 rounded-r-2xl border-y-2 border-r-2 font-serif font-extrabold text-sm tracking-wider transition-all shadow-lg flex flex-col items-center justify-center leading-tight ${
                    active
                      ? 'bg-gradient-to-r from-[#a12a19] via-[#c74227] to-[#8f1f11] border-[#f5c558] text-[#fff2bd] translate-x-1.5 scale-105'
                      : 'bg-gradient-to-r from-[#4f2814] to-[#63341b] border-[#8c5832] text-[#e6cba5] hover:text-white'
                  }`}
                >
                  {tab.label.split(' ').map((word, wIdx) => (
                    <span key={wIdx}>{word}</span>
                  ))}
                  {tab.sub && (
                    <span className="text-[11px] opacity-80 font-normal mt-0.5">{tab.sub}</span>
                  )}
                  {active && (
                    <span className="absolute -top-1.5 -right-1.5 text-sm drop-shadow">🌸</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </motion.div>
    </div>
  );
};
