import React from 'react';
import { motion } from 'framer-motion';
import { BattleAnimState, FactionType } from '../types/game';
import { FACTION_CONFIG } from '../data/hoaHonLucFactions';

interface BattleCharacterPuppetProps {
  spriteSrc: string;
  name: string;
  faction: FactionType;
  animState: BattleAnimState;
  facingLeft: boolean;
  isEnemy: boolean;
  isActiveTurn: boolean;
  isSelectedTarget: boolean;
  isSummon?: boolean;
  scaleFactor?: number;
  inkGradeFilter?: string;
  animSeed?: number;
}

/**
 * HỌA HỒN LỤC — 2D HAND-DRAWN CHARACTER PUPPET (2.5D POLISHED)
 * Chuẩn hóa chiều cao cơ thể đồng nhất theo trục dọc (height: 100%, width: auto)
 * để nhân vật có cánh/dải lụa rộng (Linh Lung, Mặc Huyền Tử) không bị co nhỏ cơ thể.
 * Hỗ trợ đủ 5 trạng thái hoạt ảnh mượt: idle, attack, skill, hit, defeat.
 */
export const BattleCharacterPuppet: React.FC<BattleCharacterPuppetProps> = ({
  spriteSrc,
  name,
  faction,
  animState,
  facingLeft,
  isEnemy,
  isActiveTurn,
  isSelectedTarget,
  isSummon = false,
  scaleFactor = 1,
  inkGradeFilter = 'sepia(0.10) saturate(0.92) contrast(1.03)',
  animSeed = 0,
}) => {
  const fMeta = FACTION_CONFIG[faction];
  const delaySec = `${(animSeed % 5) * 0.48}s`;
  const isDefeated = animState === 'defeat';

  const attackX = isEnemy ? -58 : 58;
  const attackY = isEnemy ? 22 : -22;
  const hitRecoilX = isEnemy ? 14 : -14;

  const containerAnimate =
    animState === 'attack'
      ? {
        x: [0, -attackX * 0.12, attackX, attackX * 0.86, 0],
        y: [0, -attackY * 0.08, attackY, attackY * 0.8, 0],
        scale: [1, 0.97, 1.07, 1.03, 1],
      }
      : animState === 'skill'
        ? {
          y: [0, -12, -16, -4, 0],
          scale: [1, 1.05, 1.09, 1.03, 1],
        }
        : animState === 'hit'
          ? {
            x: [0, hitRecoilX, -hitRecoilX * 0.4, hitRecoilX * 0.25, 0],
            filter: [
              'brightness(1)',
              'brightness(1.28) sepia(0.32) saturate(1.3)',
              'brightness(1)',
            ],
          }
          : animState === 'defeat'
            ? {
              opacity: 0.26,
              y: 12,
              scale: 0.9,
              filter: 'grayscale(0.92) contrast(0.85)',
            }
            : {
              x: 0,
              y: 0,
              scale: 1,
              opacity: 1,
              filter: 'none',
            };

  const containerTransition =
    animState === 'attack'
      ? { duration: 0.56, times: [0, 0.2, 0.48, 0.72, 1], ease: 'easeInOut' as const }
      : animState === 'skill'
        ? { duration: 0.64, ease: 'easeInOut' as const }
        : animState === 'hit'
          ? { duration: 0.38, ease: 'easeOut' as const }
          : { duration: 0.4, ease: 'easeOut' as const };

  return (
    <motion.div
      animate={containerAnimate}
      transition={containerTransition}
      className="relative flex flex-col items-center justify-end pointer-events-none select-none overflow-visible"
      style={{
        width: '140px',
        height: isSummon ? '176px' : '194px',
      }}
    >
      {/* Skill Casting Calligraphic Halo Seal behind character */}
      {animState === 'skill' && !isDefeated && (
        <motion.div
          initial={{ scale: 0.45, opacity: 0, rotate: -16 }}
          animate={{ scale: 1.18, opacity: [0, 0.8, 0], rotate: 14 }}
          transition={{ duration: 0.62 }}
          className="absolute inset-x-0 top-4 bottom-6 flex items-center justify-center z-0"
        >
          <div
            className="w-32 h-32 rounded-full border-2 border-dashed flex items-center justify-center"
            style={{
              borderColor: fMeta.primaryColor,
              background: `radial-gradient(circle, ${fMeta.tintBg} 0%, transparent 72%)`,
            }}
          >
            <span
              className="font-serif font-black text-3xl opacity-45"
              style={{ color: fMeta.primaryColor }}
            >
              {fMeta.sealChar}
            </span>
          </div>
        </motion.div>
      )}

      {/* Ground Directional Ink Shadow & Subtle Brush Ring (Active/Selected highlight only) */}
      <div className="absolute -bottom-2.5 inset-x-0 flex items-center justify-center z-0">
        {/* Consistent directional soft ink shadow (light from top-right -> shadow slightly left) */}
        <div
          className="absolute w-28 h-6 rounded-[100%] blur-[3px] -translate-x-2"
          style={{
            background: isActiveTurn
              ? 'radial-gradient(ellipse, rgba(163,58,50,0.42) 0%, rgba(36,37,33,0.22) 60%, transparent 100%)'
              : 'radial-gradient(ellipse, rgba(36,37,33,0.38) 0%, rgba(36,37,33,0.10) 65%, transparent 100%)',
          }}
        />
        <img
          src="/assets/hoagioi/ink_brush_ring.png"
          alt=""
          className={`w-36 h-14 object-contain transition-all duration-300 ${isActiveTurn
              ? 'opacity-95 scale-110'
              : isSelectedTarget
                ? 'opacity-85 scale-105'
                : 'opacity-38'
            }`}
          style={{
            filter: isActiveTurn
              ? 'sepia(0.85) hue-rotate(-35deg) saturate(2.4) brightness(0.95)'
              : isSelectedTarget
                ? 'sepia(0.55) hue-rotate(115deg) saturate(1.3)'
                : undefined,
          }}
          draggable={false}
        />
      </div>

      {/* Height-Normalized 2D Hand-Drawn Layered Puppet (consistent body height across all aspect ratios) */}
      <div
        className={`relative h-full flex items-end justify-center z-10 overflow-visible ${!isDefeated
            ? isSummon
              ? 'animate-float-slow'
              : 'animate-spine-breathe'
            : ''
          }`}
        style={{
          animationDelay: delaySec,
          transform: `scale(${scaleFactor})`,
          transformOrigin: '50% 96%',
        }}
      >
        <div
          className="relative h-full flex items-end justify-center overflow-visible"
          style={{
            transform: facingLeft ? 'scaleX(-1)' : undefined,
          }}
        >
          {/* Base Crisp 2D Hand-Drawn Art harmonized to Mineral Ink-Wash lighting */}
          <img
            src={spriteSrc}
            alt={name}
            className="h-full w-auto max-w-none object-contain object-bottom"
            style={{
              filter: `${inkGradeFilter} drop-shadow(-3px 6px 8px rgba(36,37,33,0.34))`,
            }}
            draggable={false}
          />

          {/* Secondary 2.5D Layered Silk/Sleeve Micro-Sway */}
          {!isDefeated && !isSummon && (
            <img
              src={spriteSrc}
              alt=""
              aria-hidden="true"
              className="absolute bottom-0 h-full w-auto max-w-none object-contain object-bottom animate-spine-cloth opacity-80"
              style={{
                filter: inkGradeFilter,
                clipPath: 'polygon(0% 28%, 100% 28%, 100% 88%, 0% 88%)',
                animationDelay: delaySec,
              }}
              draggable={false}
            />
          )}
        </div>
      </div>
    </motion.div>
  );
};
