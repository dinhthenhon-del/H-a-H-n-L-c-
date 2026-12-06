import React from 'react';
import { ElementType, Skill } from '../types/game';

interface SkillIconBadgeProps {
  skill: Pick<Skill, 'icon' | 'type' | 'name' | 'effectType'>;
  element: ElementType;
  className?: string;
}

const ELEMENT_PALETTE: Record<
  ElementType,
  { bg: string; glow: string; stroke: string; accent: string }
> = {
  Hỏa: {
    bg: 'from-[#7f1d1d] via-[#dc2626] to-[#f97316]',
    glow: '#fb923c',
    stroke: '#fef08a',
    accent: '#fde047',
  },
  Thủy: {
    bg: 'from-[#0f172a] via-[#0284c7] to-[#22d3ee]',
    glow: '#38bdf8',
    stroke: '#e0f2fe',
    accent: '#7dd3fc',
  },
  Kim: {
    bg: 'from-[#334155] via-[#b45309] to-[#facc15]',
    glow: '#fde047',
    stroke: '#fef9c3',
    accent: '#ffffff',
  },
  Mộc: {
    bg: 'from-[#064e3b] via-[#059669] to-[#34d399]',
    glow: '#34d399',
    stroke: '#ecfdf5',
    accent: '#fde047',
  },
  Thổ: {
    bg: 'from-[#451a03] via-[#b45309] to-[#f59e0b]',
    glow: '#f59e0b',
    stroke: '#fef3c7',
    accent: '#fbbf24',
  },
};

/**
 * Renders a distinct, high-contrast 2D RPG Skill Icon Medallion based on the character's
 * specific skill icon key and element, replacing generic shared placeholders.
 */
export const SkillIconBadge: React.FC<SkillIconBadgeProps> = ({
  skill,
  element,
  className = 'w-full h-full',
}) => {
  const pal = ELEMENT_PALETTE[element] || ELEMENT_PALETTE.Kim;
  const icon = skill.icon;

  const renderGlyph = () => {
    // 1. Phoenix / Fire Wing / Crimson Bird
    if (icon.includes('phoenix') || icon.includes('flame')) {
      return (
        <g stroke={pal.stroke} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M32 10 C38 18, 48 16, 52 24 C45 26, 42 32, 46 40 C38 38, 34 44, 32 52 C30 44, 26 38, 18 40 C22 32, 19 26, 12 24 C16 16, 26 18, 32 10 Z" fill={pal.accent} fillOpacity="0.3" />
          <path d="M32 16 C36 25, 36 36, 32 48 C28 36, 28 25, 32 16 Z" fill="#fff7ed" />
          <circle cx="32" cy="24" r="3" fill="#fde047" />
        </g>
      );
    }

    // 2. Dual Swords / Twin Blades
    if (icon.includes('dual-swords') || icon.includes('sprint-blade')) {
      return (
        <g stroke={pal.stroke} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M14 50 L48 14 L52 12 L50 18 L18 52 Z" fill="#ffffff" fillOpacity="0.85" />
          <path d="M50 50 L16 14 L12 12 L14 18 L46 52 Z" fill={pal.accent} fillOpacity="0.85" />
          <path d="M15 41 L23 49 M49 41 L41 49" stroke="#fde047" strokeWidth="3" />
        </g>
      );
    }

    // 3. Single Sword / Blade Slash / Halberd
    if (icon.includes('sword') || icon.includes('slash') || icon.includes('blade')) {
      return (
        <g stroke={pal.stroke} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M16 48 L48 14 L52 12 L50 18 L20 50 Z" fill="#ffffff" fillOpacity="0.9" />
          <path d="M16 38 L26 48" stroke="#fde047" strokeWidth="3.5" />
          <path d="M18 20 Q34 14 48 26" stroke={pal.accent} strokeWidth="2.5" strokeDasharray="4 3" />
        </g>
      );
    }

    // 4. Golden Dragon / Imperial Edict
    if (icon.includes('dragon') || icon.includes('edict') || icon.includes('banner')) {
      return (
        <g stroke={pal.stroke} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M18 46 C14 34, 24 24, 34 28 C44 32, 48 20, 40 14 C32 10, 22 14, 24 22" stroke="#fde047" strokeWidth="3.5" />
          <circle cx="42" cy="18" r="5" fill="#fef08a" fillOpacity="0.4" />
          <rect x="20" y="34" width="24" height="16" rx="3" fill={pal.accent} fillOpacity="0.35" />
          <path d="M25 40 H39 M25 45 H35" stroke="#fff" strokeWidth="2" />
        </g>
      );
    }

    // 5. Lotus / Flower / Herb / Gourd (Healing & Nature)
    if (
      icon.includes('lotus') ||
      icon.includes('flower') ||
      icon.includes('herb') ||
      icon.includes('gourd') ||
      icon.includes('mercy')
    ) {
      return (
        <g stroke={pal.stroke} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M32 14 C38 24, 38 38, 32 48 C26 38, 26 24, 32 14 Z" fill="#fef08a" fillOpacity="0.85" />
          <path d="M32 48 C20 44, 14 32, 18 22 C24 28, 28 38, 32 48 Z" fill="#fbcfe8" fillOpacity="0.75" />
          <path d="M32 48 C44 44, 50 32, 46 22 C40 28, 36 38, 32 48 Z" fill="#fbcfe8" fillOpacity="0.75" />
          <path d="M16 50 Q32 56 48 50" stroke="#fde047" strokeWidth="2.5" />
        </g>
      );
    }

    // 6. Water / Scroll / Lute / Brush / Poem
    if (
      icon.includes('water') ||
      icon.includes('scroll') ||
      icon.includes('lute') ||
      icon.includes('ink') ||
      icon.includes('poem')
    ) {
      return (
        <g stroke={pal.stroke} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M12 36 Q22 24 32 34 T52 32" stroke="#bae6fd" strokeWidth="3" />
          <path d="M14 45 Q24 35 34 44 T50 42" stroke="#7dd3fc" strokeWidth="2.5" />
          <rect x="20" y="14" width="24" height="16" rx="3" fill="#fef3c7" fillOpacity="0.3" />
          <path d="M25 20 H39 M25 25 H34" stroke="#fef08a" strokeWidth="2" />
        </g>
      );
    }

    // 7. Fan (Quạt giấy / Quạt lông)
    if (icon.includes('fan')) {
      return (
        <g stroke={pal.stroke} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M12 38 A24 24 0 0 1 52 38 L32 48 Z" fill={pal.accent} fillOpacity="0.45" />
          <path d="M32 48 L22 22 M32 48 L32 18 M32 48 L42 22" stroke="#fef08a" strokeWidth="1.8" />
        </g>
      );
    }

    // 8. Shield / Armor / Scales / Seal
    if (
      icon.includes('shield') ||
      icon.includes('armor') ||
      icon.includes('seal') ||
      icon.includes('scales')
    ) {
      return (
        <g stroke={pal.stroke} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M32 12 L50 19 V33 C50 44 41 51 32 54 C23 51 14 44 14 33 V19 Z" fill={pal.accent} fillOpacity="0.3" />
          <path d="M32 20 V44 M22 30 H42" stroke="#fef08a" strokeWidth="2.5" />
        </g>
      );
    }

    // 9. Bow / Arrow / Elephant / Staff / Earth / Fireball
    if (icon.includes('bow') || icon.includes('arrow')) {
      return (
        <g stroke={pal.stroke} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M20 14 Q42 32 20 50" stroke="#fde047" strokeWidth="3" />
          <line x1="20" y1="14" x2="20" y2="50" stroke="#e2e8f0" strokeWidth="1.5" />
          <line x1="16" y1="32" x2="50" y2="32" stroke="#ffffff" strokeWidth="2.5" />
          <path d="M44 27 L51 32 L44 37" />
        </g>
      );
    }

    // Default: Elemental Star / Fireball / Staff
    return (
      <g stroke={pal.stroke} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" fill="none">
        <circle cx="32" cy="32" r="14" fill={pal.accent} fillOpacity="0.35" />
        <path d="M32 12 L36 28 L52 32 L36 36 L32 52 L28 36 L12 32 L28 28 Z" fill="#fef08a" fillOpacity="0.85" />
      </g>
    );
  };

  return (
    <div
      className={`relative flex items-center justify-center bg-gradient-to-br ${pal.bg} select-none ${className}`}
    >
      {/* Subtle inner metallic ring */}
      <div
        className="absolute inset-1 rounded-full border border-white/35 pointer-events-none"
        style={{ boxShadow: `inset 0 0 12px ${pal.glow}` }}
      />
      <svg viewBox="0 0 64 64" className="w-[78%] h-[78%] drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">
        {renderGlyph()}
      </svg>
    </div>
  );
};
