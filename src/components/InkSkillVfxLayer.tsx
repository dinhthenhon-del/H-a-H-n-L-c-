import React from 'react';
import { motion } from 'framer-motion';
import { FactionType } from '../types/game';

interface InkSkillVfxLayerProps {
  faction: FactionType;
  isUltimate?: boolean;
  isHealOrSupport?: boolean;
}

/**
 * HỌA HỒN LỤC — HIỆU ỨNG KỸ NĂNG THỦY MẶC MÀU KHOÁNG (POLISHED)
 * Gọn sắc, nhịp nhanh (0.48s–0.62s), không gây rối mắt hay che khuất thông tin HP.
 */
export const InkSkillVfxLayer: React.FC<InkSkillVfxLayerProps> = ({
  faction,
  isUltimate = false,
  isHealOrSupport = false,
}) => {
  const scaleBoost = isUltimate ? 1.18 : 1.0;

  return (
    <div
      className="absolute -inset-8 pointer-events-none z-40 flex items-center justify-center overflow-visible"
      style={{ transform: `scale(${scaleBoost})` }}
    >
      {/* 1. MÀI SẮC — Nét cọ mực đen xé giấy, vệt chém tím mực & cánh hoa tối */}
      {faction === 'mai-sac' && (
        <>
          <motion.div
            initial={{ scale: 0.25, opacity: 0.72 }}
            animate={{ scale: 1.35, opacity: 0 }}
            transition={{ duration: 0.42, ease: 'easeOut' }}
            className="absolute w-28 h-28 rounded-full"
            style={{
              background:
                'radial-gradient(circle, rgba(36,37,33,0.72) 0%, rgba(77,54,82,0.42) 55%, transparent 75%)',
            }}
          />

          <motion.svg viewBox="0 0 220 220" className="w-48 h-48 overflow-visible">
            <motion.path
              d="M 22 182 Q 108 106 202 36 Q 124 122 34 192 Z"
              fill="#242521"
              initial={{ scale: 0.25, opacity: 0 }}
              animate={{ scale: [0.45, 1.18, 1.24], opacity: [0, 0.92, 0] }}
              transition={{ duration: 0.42, ease: 'easeOut' }}
            />
            <motion.path
              d="M 32 175 Q 112 108 194 44"
              fill="none"
              stroke="#E9E0CC"
              strokeWidth="3.5"
              strokeLinecap="round"
              initial={{ pathLength: 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: [0, 0.95, 0] }}
              transition={{ duration: 0.38, ease: 'easeOut' }}
            />
            <motion.path
              d="M 42 46 Q 118 118 194 184 Q 112 128 32 56 Z"
              fill="#4D3652"
              initial={{ scale: 0.25, opacity: 0 }}
              animate={{ scale: [0.4, 1.14, 1.2], opacity: [0, 0.85, 0] }}
              transition={{ duration: 0.44, delay: 0.06, ease: 'easeOut' }}
            />
            {isUltimate && (
              <motion.path
                d="M 18 110 Q 110 98 202 112 Q 110 122 18 110 Z"
                fill="#A33A32"
                initial={{ scaleX: 0.15, opacity: 0 }}
                animate={{ scaleX: [0.25, 1.25], opacity: [0, 0.82, 0] }}
                transition={{ duration: 0.4, delay: 0.1 }}
              />
            )}
          </motion.svg>

          {[0, 1, 2, 3].map((i) => (
            <motion.span
              key={i}
              initial={{ x: 0, y: 0, scale: 0.95, opacity: 0.9, rotate: 0 }}
              animate={{
                x: Math.cos((i * Math.PI) / 2 + 0.5) * 68,
                y: Math.sin((i * Math.PI) / 2 + 0.5) * 56 - 12,
                scale: 0.25,
                opacity: 0,
                rotate: 140 + i * 35,
              }}
              transition={{ duration: 0.5, delay: i * 0.03 }}
              className="absolute w-3 h-1.5 rounded-full"
              style={{ backgroundColor: i % 2 === 0 ? '#242521' : '#4D3652' }}
            />
          ))}
        </>
      )}

      {/* 2. ĐIÊU KHẮC — Ấn khắc cổ lục giác, bụi đá & mảnh sứ vỡ */}
      {faction === 'dieu-khac' && (
        <>
          <motion.svg
            viewBox="0 0 220 220"
            initial={{ scale: 0.4, opacity: 0, rotate: -14 }}
            animate={{ scale: 1.22, opacity: [0, 0.9, 0], rotate: 18 }}
            transition={{ duration: 0.56, ease: 'easeOut' }}
            className="absolute w-44 h-44"
          >
            <polygon
              points="110,22 184,66 184,154 110,198 36,154 36,66"
              fill="rgba(96,125,119,0.18)"
              stroke="#607D77"
              strokeWidth="3.5"
            />
            <polygon
              points="110,44 166,76 166,144 110,176 54,144 54,76"
              fill="none"
              stroke="#B49A65"
              strokeWidth="2.4"
              strokeDasharray="9 5"
            />
          </motion.svg>

          {[0, 1, 2, 3, 4, 5].map((i) => {
            const ang = (i * Math.PI) / 3;
            return (
              <motion.span
                key={i}
                initial={{ x: 0, y: 10, scale: 0.85, opacity: 0.95, rotate: i * 45 }}
                animate={{
                  x: Math.cos(ang) * 66,
                  y: Math.sin(ang) * 48 - 18,
                  scale: 0.25,
                  opacity: 0,
                  rotate: i * 45 + 90,
                }}
                transition={{ duration: 0.54, delay: i * 0.025 }}
                className="absolute w-3 h-2 border border-[#242521]/50"
                style={{
                  backgroundColor: i % 3 === 0 ? '#E9E0CC' : i % 3 === 1 ? '#607D77' : '#B49A65',
                  clipPath: 'polygon(15% 0%, 100% 25%, 80% 100%, 0% 80%)',
                }}
              />
            );
          })}
        </>
      )}

      {/* 3. TƠ TẰM — Dải lụa trắng ngà, chỉ đỏ son & vòng liên kết */}
      {faction === 'to-tam' && (
        <motion.svg viewBox="0 0 220 220" className="w-48 h-48 overflow-visible">
          <motion.path
            d="M 22 162 C 62 72, 160 172, 200 52"
            fill="none"
            stroke="#E9E0CC"
            strokeWidth="10"
            strokeLinecap="round"
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: [0, 0.88, 0] }}
            transition={{ duration: 0.52, ease: 'easeInOut' }}
          />
          <motion.path
            d="M 28 168 C 80 54, 152 182, 194 46"
            fill="none"
            stroke="#A33A32"
            strokeWidth="3.6"
            strokeLinecap="round"
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: [0, 0.96, 0] }}
            transition={{ duration: 0.48, delay: 0.04 }}
          />
          <motion.ellipse
            cx="110"
            cy="112"
            rx="68"
            ry="28"
            fill="none"
            stroke="#A33A32"
            strokeWidth="3"
            strokeDasharray="14 7"
            initial={{ scale: 1.38, opacity: 0, rotate: -20 }}
            animate={{ scale: 0.88, opacity: [0, 0.9, 0], rotate: 28 }}
            transition={{ duration: 0.55 }}
          />
        </motion.svg>
      )}

      {/* 4. THẢO MỘC — Mực xanh khoáng loang nhẹ, lá trúc & cánh hoa */}
      {faction === 'thao-moc' && (
        <>
          <motion.div
            initial={{ scale: 0.35, opacity: 0 }}
            animate={{ scale: 1.32, opacity: [0, 0.48, 0] }}
            transition={{ duration: 0.58, ease: 'easeOut' }}
            className="absolute w-36 h-36 rounded-full"
            style={{
              background: isHealOrSupport
                ? 'radial-gradient(circle, rgba(96,125,119,0.48) 0%, rgba(233,224,204,0.3) 55%, transparent 78%)'
                : 'radial-gradient(circle, rgba(77,112,96,0.5) 0%, rgba(184,126,125,0.26) 55%, transparent 78%)',
            }}
          />

          {[0, 1, 2, 3, 4].map((i) => (
            <motion.span
              key={i}
              initial={{ x: (i - 2) * 18, y: 36, scale: 0.65, opacity: 0, rotate: (i - 2) * 18 }}
              animate={{
                x: (i - 2) * 24 + (i % 2 === 0 ? 10 : -10),
                y: -56 - (i % 2) * 16,
                scale: [0.7, 1.05, 0.4],
                opacity: [0, 0.92, 0],
                rotate: (i - 2) * 18 + 110,
              }}
              transition={{ duration: 0.6, delay: i * 0.04, ease: 'easeOut' }}
              className="absolute border border-[#242521]/25"
              style={{
                width: i % 2 === 0 ? '13px' : '10px',
                height: i % 2 === 0 ? '6px' : '8px',
                borderRadius: i % 2 === 0 ? '90% 10% 90% 10%' : '65% 35% 65% 35%',
                backgroundColor: i % 2 === 0 ? '#607D77' : '#C88D8C',
              }}
            />
          ))}
        </>
      )}
    </div>
  );
};
