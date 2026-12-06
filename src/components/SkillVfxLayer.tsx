import React from 'react';
import { motion } from 'framer-motion';

export type SkillVfxType = 'fire' | 'water' | 'lotus' | 'slash' | 'earth';

interface SkillVfxLayerProps {
  type: SkillVfxType;
  retainerId?: string;
  isUltimate?: boolean;
}

/**
 * High-impact multi-layered 2D RPG Skill Hit VFX rendered directly over targets
 * with radial flash, expanding shockwave rings, dynamic energy arcs, and particles.
 */
const VFX_RING_ASSET: Record<SkillVfxType, string> = {
  fire: '/assets/vfx/vfx_pedestal_hoa.png',
  water: '/assets/vfx/vfx_pedestal_thuy.png',
  slash: '/assets/vfx/vfx_pedestal_kim.png',
  lotus: '/assets/vfx/vfx_pedestal_moc.png',
  earth: '/assets/vfx/vfx_pedestal_tho.png',
};

export const SkillVfxLayer: React.FC<SkillVfxLayerProps> = ({
  type,
  retainerId = '',
  isUltimate = false,
}) => {
  const isDragonEmperor =
    retainerId === 'ly-cong-uan' ||
    retainerId === 'hoang-thach-quoc-su' ||
    retainerId === 'enemy-nha-phuong';
  const isBlossomScholar =
    retainerId === 'nguyen-du' ||
    retainerId === 'ho-xuan-huong' ||
    retainerId === 'mac-huyen-tu';

  const scaleBoost = isUltimate ? 1.55 : 1.2;

  return (
    <div
      className="absolute -inset-12 pointer-events-none z-40 flex items-center justify-center overflow-visible"
      style={{ transform: `scale(${scaleBoost})` }}
    >
      {/* Blender-Rendered 2D Elemental Formation Impact Ring */}
      <motion.img
        src={VFX_RING_ASSET[type]}
        alt=""
        initial={{ scale: 0.35, opacity: 0, y: 20 }}
        animate={{ scale: isUltimate ? 1.95 : 1.5, opacity: [0, 0.95, 0], y: 12 }}
        transition={{ duration: 0.72, ease: 'easeOut' }}
        className="absolute bottom-0 w-56 h-32 object-contain pointer-events-none drop-shadow-[0_0_24px_rgba(250,204,21,0.85)]"
      />

      {/* Universal Core Impact Flash Burst */}
      <motion.div
        initial={{ scale: 0.2, opacity: 1 }}
        animate={{ scale: 1.9, opacity: 0 }}
        transition={{ duration: 0.45, ease: 'easeOut' }}
        className="absolute w-32 h-32 rounded-full bg-white/80 blur-md"
      />

      {/* 1. GOLDEN / ICE DRAGON & IMPERIAL SEAL (Lý Công Uẩn / Hoàng Thạch / Nhã Phương) */}
      {isDragonEmperor && (type === 'water' || type === 'earth') ? (
        <>
          <motion.svg
            viewBox="0 0 220 220"
            initial={{ scale: 0.2, rotate: 0, opacity: 0 }}
            animate={{ scale: 1.45, rotate: 240, opacity: [0, 1, 0] }}
            transition={{ duration: 0.85, ease: 'easeOut' }}
            className="absolute bottom-0 w-52 h-28 drop-shadow-[0_0_22px_#facc15]"
          >
            <ellipse cx="110" cy="115" rx="95" ry="44" fill="none" stroke="#fde047" strokeWidth="5" strokeDasharray="12 6" />
            <ellipse cx="110" cy="115" rx="70" ry="32" fill="rgba(250,204,21,0.35)" stroke="#f59e0b" strokeWidth="4" />
          </motion.svg>

          <motion.div
            initial={{ scaleY: 0.1, opacity: 0 }}
            animate={{ scaleY: [0.2, 1.3, 1.0], opacity: [0, 1, 0] }}
            transition={{ duration: 0.78 }}
            className={`w-32 h-64 rounded-full blur-[2px] origin-bottom ${
              retainerId === 'enemy-nha-phuong'
                ? 'bg-gradient-to-t from-sky-500 via-cyan-200 to-white shadow-[0_0_50px_#38bdf8]'
                : 'bg-gradient-to-t from-amber-500 via-yellow-200 to-white shadow-[0_0_50px_#facc15]'
            }`}
          />

          <motion.svg
            viewBox="0 0 200 240"
            initial={{ pathLength: 0, opacity: 0, y: 40 }}
            animate={{ pathLength: 1, opacity: [0, 1, 0], y: -28 }}
            transition={{ duration: 0.72 }}
            className="absolute inset-0 w-full h-full drop-shadow-[0_0_16px_#fde047]"
          >
            <path
              d="M 35 205 C 165 160, 15 115, 155 60 C 175 40, 115 15, 95 10"
              fill="none"
              stroke={retainerId === 'enemy-nha-phuong' ? '#7dd3fc' : '#fde047'}
              strokeWidth="10"
              strokeLinecap="round"
            />
            <path
              d="M 165 200 C 45 155, 175 110, 45 55"
              fill="none"
              stroke="#ffffff"
              strokeWidth="5"
              strokeLinecap="round"
            />
          </motion.svg>
        </>
      ) : type === 'slash' ? (
        /* 2. RAZOR TRIPLE X-SLASH & METALLIC SHOCKWAVE (Bùi Thị Xuân / Vân Dạ Hành / Dương Tam Kha) */
        <>
          <motion.svg
            viewBox="0 0 220 220"
            className="w-56 h-56 overflow-visible drop-shadow-[0_0_22px_#fde047]"
          >
            <motion.path
              d="M 15 25 Q 110 100 205 195 Q 115 120 15 25 Z"
              fill="url(#slashGrad1)"
              initial={{ scale: 0.15, opacity: 0 }}
              animate={{ scale: [0.4, 1.45, 1.55], opacity: [0, 1, 0] }}
              transition={{ duration: 0.48 }}
            />
            <motion.path
              d="M 205 25 Q 110 100 15 195 Q 105 120 205 25 Z"
              fill="#ffffff"
              initial={{ scale: 0.15, opacity: 0 }}
              animate={{ scale: [0.4, 1.45, 1.55], opacity: [0, 1, 0] }}
              transition={{ duration: 0.48, delay: 0.07 }}
            />
            <motion.path
              d="M 10 110 Q 110 95 210 110 Q 110 125 10 110 Z"
              fill="#fde047"
              initial={{ scaleX: 0.2, opacity: 0 }}
              animate={{ scaleX: [0.3, 1.5], opacity: [0, 1, 0] }}
              transition={{ duration: 0.42, delay: 0.12 }}
            />
            <defs>
              <linearGradient id="slashGrad1" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#fef08a" />
                <stop offset="50%" stopColor="#ffffff" />
                <stop offset="100%" stopColor="#f43f5e" />
              </linearGradient>
            </defs>
          </motion.svg>
          <motion.div
            initial={{ scale: 0.25, opacity: 1 }}
            animate={{ scale: 1.9, opacity: 0 }}
            transition={{ duration: 0.55 }}
            className="absolute w-36 h-36 rounded-full border-4 border-amber-300 shadow-[0_0_32px_#fbbf24]"
          />
        </>
      ) : type === 'fire' ? (
        /* 3. PHOENIX BLAZE TORNADO & RISING EMBERS (Nhân Vật Chính / Bà Triệu / Linh Lung / Viêm Lân) */
        <>
          <motion.div
            initial={{ scaleY: 0.15, opacity: 0 }}
            animate={{ scaleY: [0.3, 1.4, 1.0], opacity: [0.3, 1, 0] }}
            transition={{ duration: 0.72 }}
            className="w-36 h-64 rounded-full origin-bottom bg-gradient-to-t from-red-600 via-orange-400 to-yellow-100 blur-[2px] shadow-[0_0_55px_#f97316]"
          />
          <motion.div
            initial={{ scale: 0.25, opacity: 1, rotate: 0 }}
            animate={{ scale: 2.0, opacity: 0, rotate: 140 }}
            transition={{ duration: 0.65 }}
            className="absolute bottom-2 w-44 h-24 rounded-[100%] border-4 border-yellow-300 bg-red-600/45 shadow-[0_0_38px_#ef4444]"
          />
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <motion.span
              key={i}
              initial={{ y: 40, x: (i - 3) * 16, scale: 1.2, opacity: 1 }}
              animate={{ y: -115 - (i % 3) * 20, x: (i - 3) * 30, scale: 0.2, opacity: 0 }}
              transition={{ duration: 0.7, delay: i * 0.03 }}
              className="absolute w-3.5 h-3.5 rounded-full bg-yellow-200 shadow-[0_0_12px_#f97316]"
            />
          ))}
        </>
      ) : type === 'water' ? (
        /* 4. SAPPHIRE WATER VORTEX & BLOSSOMS (Nguyễn Du / Mặc Huyền Tử / Hồ Xuân Hương) */
        <>
          <motion.svg
            viewBox="0 0 220 220"
            initial={{ scale: 0.3, rotate: 0, opacity: 0 }}
            animate={{ scale: 1.55, rotate: -270, opacity: [0, 1, 0] }}
            transition={{ duration: 0.75 }}
            className="w-56 h-56 drop-shadow-[0_0_24px_#38bdf8]"
          >
            <circle cx="110" cy="110" r="82" fill="none" stroke="#38bdf8" strokeWidth="10" strokeDasharray="65 25" />
            <circle cx="110" cy="110" r="54" fill="rgba(56,189,248,0.28)" stroke="#e0f2fe" strokeWidth="6" strokeDasharray="40 20" />
          </motion.svg>
          {isBlossomScholar &&
            [0, 1, 2, 3, 4, 5, 6].map((i) => (
              <motion.span
                key={i}
                initial={{ y: -50, x: (i - 3) * 20, rotate: 0, opacity: 1 }}
                animate={{ y: 70, x: (i - 3) * 34, rotate: 240, opacity: 0 }}
                transition={{ duration: 0.8, delay: i * 0.04 }}
                className="absolute w-4 h-3 rounded-full bg-gradient-to-br from-pink-100 to-rose-400 shadow-[0_0_8px_#fb7185]"
              />
            ))}
        </>
      ) : type === 'lotus' ? (
        /* 5. RADIANT BLOOMING GOLDEN LOTUS MANDALA (Trần Nhân Tông / Lãn Ông / Thanh Mộc) */
        <>
          <motion.div
            initial={{ scaleY: 0.2, opacity: 0 }}
            animate={{ scaleY: 1.25, opacity: [0, 0.95, 0] }}
            transition={{ duration: 0.8 }}
            className="w-36 h-64 rounded-full origin-bottom bg-gradient-to-t from-emerald-400 via-yellow-200 to-transparent blur-[2px]"
          />
          <motion.svg
            viewBox="0 0 220 140"
            initial={{ scale: 0.25, opacity: 0 }}
            animate={{ scale: 1.45, opacity: [0, 1, 0] }}
            transition={{ duration: 0.8 }}
            className="absolute bottom-0 w-52 h-32 drop-shadow-[0_0_22px_#fde047]"
          >
            <path d="M 110 15 Q 145 60 110 110 Q 75 60 110 15 Z" fill="#fef08a" opacity="0.98" />
            <path d="M 65 38 Q 108 65 110 110 Q 58 90 65 38 Z" fill="#f9a8d4" opacity="0.95" />
            <path d="M 155 38 Q 112 65 110 110 Q 162 90 155 38 Z" fill="#f9a8d4" opacity="0.95" />
            <path d="M 30 68 Q 80 82 110 110 Q 48 115 30 68 Z" fill="#fde047" opacity="0.9" />
            <path d="M 190 68 Q 140 82 110 110 Q 172 115 190 68 Z" fill="#fde047" opacity="0.9" />
          </motion.svg>
        </>
      ) : (
        /* 6. EARTH SEISMIC SHOCKWAVE & GOLDEN IMPERIAL SEAL IMPACT (Đinh Bộ Lĩnh) */
        <>
          <motion.div
            initial={{ scale: 0.25, opacity: 1 }}
            animate={{ scale: 2.0, opacity: 0 }}
            transition={{ duration: 0.7 }}
            className="absolute bottom-1 w-48 h-24 rounded-[100%] border-4 border-yellow-300 bg-amber-600/45 shadow-[0_0_38px_#f59e0b]"
          />
          <motion.div
            initial={{ y: -80, scale: 1.45, opacity: 0 }}
            animate={{ y: 12, scale: 0.95, opacity: [0, 1, 0] }}
            transition={{ duration: 0.52 }}
            className="w-28 h-28 rounded-2xl rotate-45 border-4 border-yellow-200 bg-gradient-to-br from-amber-400 to-stone-900 shadow-[0_0_36px_#f59e0b]"
          />
        </>
      )}
    </div>
  );
};
