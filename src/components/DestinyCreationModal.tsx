import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { RotateCcw, Film, Sparkles } from 'lucide-react';
import { ElementType, Skill } from '../types/game';
import { CharacterSprite } from './CharacterSprite';
import { soundManager } from '../utils/soundManager';

interface DestinyCreationModalProps {
  currentElement: ElementType;
  onConfirmDestiny: (config: {
    element: ElementType;
    gender: 'Nam' | 'Nữ';
    styleLabel: string;
    themeColor: string;
    accentColor: string;
    skills: Skill[];
  }) => void;
  onClose: () => void;
  onOpenCgVideo: () => void;
}

interface ElementDestinyConfig {
  element: ElementType;
  subtitle: string;
  icon: string;
  bannerGradient: string;
  styles: {
    id: string;
    label: string;
    subLabel: string;
    title: string;
    description: string;
    themeColor: string;
    accentColor: string;
  }[];
  skills: Skill[];
}

const DESTINY_ELEMENTS: ElementDestinyConfig[] = [
  {
    element: 'Kim',
    subtitle: 'Sát thương vật lý & Phá giáp',
    icon: '🗡️',
    bannerGradient: 'from-amber-600 via-yellow-700 to-stone-900',
    styles: [
      {
        id: 'kim-1',
        label: 'THƯ SINH',
        subLabel: 'Kiếm khách nho nhã',
        title: 'MỆNH KIM - PHONG CÁCH THƯ SINH',
        description:
          'Nho sĩ mang kiếm quý bên mình, kết hợp kiếm pháp sắc bén cùng mưu lược triều đình, phá vỡ phòng tuyến kẻ địch chỉ trong một đường kiếm.',
        themeColor: '#1e3a8a',
        accentColor: '#fbbf24',
      },
      {
        id: 'kim-2',
        label: 'MẠNH MẼ',
        subLabel: 'Mạnh mẽ - Võ tướng',
        title: 'MỆNH KIM - PHONG CÁCH VÕ TƯỚNG',
        description:
          'Một võ tướng dũng mãnh của Mệnh Kim, sở hữu bộ kiếm pháp sắc bén và giáp trụ kiên cố. Trọng giáp Áo Tấc uy nghi, xông pha trận mạc, sở hữu bộ kỹ năng sát thương vật lý mạnh mẽ, bạo kích cực cao và phá vỡ giáp thủ của đối phương trong chớp mắt.',
        themeColor: '#1d4ed8',
        accentColor: '#facc15',
      },
      {
        id: 'kim-3',
        label: 'TRANG TRỌNG',
        subLabel: 'Nhật Bình/Áo Tấc lộng lẫy',
        title: 'MỆNH KIM - PHONG CÁCH HOÀNG GIA',
        description:
          'Y phục Nhật Bình / Áo Tấc thêu kim tuyến rồng phượng, uy nghiêm nơi chính điện, mỗi nhát kiếm mang theo long uy trấn áp quần thần.',
        themeColor: '#78350f',
        accentColor: '#fde047',
      },
    ],
    skills: [
      {
        id: 'mc-kim-1',
        name: 'Kim Mưa Kiếm',
        type: 'Tuyệt Kỹ Nộ',
        rageCost: 100,
        cooldown: 3,
        description: 'Triệu hồi vạn thanh kim kiếm giáng xuống toàn bộ đội hình địch, gây 250% sát thương vật lý và Phá Giáp.',
        multiplier: 2.5,
        targetType: 'all-enemies',
        effectType: 'damage',
        effectLabel: 'Phá Giáp',
        effectDuration: 2,
        icon: 'sword-rain',
        level: 2,
      },
      {
        id: 'mc-kim-2',
        name: 'Thép Chém Ngang',
        type: 'Chủ Động',
        cooldown: 2,
        description: 'Vung kiếm khí sắc lẹm chém ngang mục tiêu, gây 195% sát thương chí mạng.',
        multiplier: 1.95,
        targetType: 'single-enemy',
        effectType: 'damage',
        icon: 'slash',
        level: 2,
      },
      {
        id: 'mc-kim-3',
        name: 'Đao Chấn Đất',
        type: 'Chủ Động',
        cooldown: 3,
        description: 'Chấn động mặt đất gây 175% sát thương và làm Choáng kẻ địch 1 lượt.',
        multiplier: 1.75,
        targetType: 'single-enemy',
        effectType: 'stun',
        effectLabel: 'Choáng',
        effectDuration: 1,
        icon: 'quake',
        level: 1,
      },
      {
        id: 'mc-kim-4',
        name: 'Ý Chí Kim Cương',
        type: 'Thiên Phú',
        cooldown: 0,
        description: 'Đánh thường kiếm khí gây 120% sát thương Hệ Kim.',
        multiplier: 1.2,
        targetType: 'single-enemy',
        effectType: 'damage',
        icon: 'shield',
        level: 2,
      },
    ],
  },
  {
    element: 'Mộc',
    subtitle: 'Hồi phục & Độc dược',
    icon: '🌿',
    bannerGradient: 'from-emerald-600 via-teal-800 to-stone-900',
    styles: [
      {
        id: 'moc-1',
        label: 'THƯ SINH',
        subLabel: 'Y sư thanh nhã',
        title: 'MỆNH MỘC - PHONG CÁCH Y SƯ THƯ SINH',
        description:
          'Một nho sĩ hiền hòa thuộc Mệnh Mộc, mang y thuật thiên nhiên để cứu người và trừ bạo. Y phục Áo Tấc xanh ngọc, nho nhã thư thái, sở hữu năng lực hồi phục sinh mệnh to lớn cho toàn đội, giải trừ hiệu ứng bất lợi, đồng thời gieo độc dược bào mòn sinh lực kẻ địch.',
        themeColor: '#047857',
        accentColor: '#6ee7b7',
      },
      {
        id: 'moc-2',
        label: 'MẠNH MẼ',
        subLabel: 'Võ tướng, giáp Giao Lĩnh',
        title: 'MỆNH MỘC - PHONG CÁCH RỪNG XANH',
        description: 'Chiến tướng trấn giữ đại ngàn, kết hợp cung thuật và độc dược thiên nhiên.',
        themeColor: '#166534',
        accentColor: '#fde047',
      },
      {
        id: 'moc-3',
        label: 'TRANG TRỌNG',
        subLabel: 'Nhật Bình/Áo Tấc lộng lẫy',
        title: 'MỆNH MỘC - PHONG CÁCH NGỰ Y HOÀNG CUNG',
        description: 'Chưởng quản Thái Y Viện với y thuật cải tử hoàn sinh cho toàn bộ đồng minh.',
        themeColor: '#0f766e',
        accentColor: '#fcd34d',
      },
    ],
    skills: [
      {
        id: 'mc-moc-1',
        name: 'Sinh Mệnh Khởi Nguyên',
        type: 'Tuyệt Kỹ Nộ',
        rageCost: 100,
        cooldown: 3,
        description: 'Hồi phục 220% Sinh Mệnh cho toàn bộ đồng đội và ban ấn Hoa Sen.',
        multiplier: 2.2,
        targetType: 'all-allies',
        effectType: 'heal',
        effectLabel: 'Hoa Sen',
        effectDuration: 2,
        icon: 'lotus',
        level: 2,
      },
      {
        id: 'mc-moc-2',
        name: 'Mưa Lá Chữa Lành',
        type: 'Chủ Động',
        cooldown: 2,
        description: 'Gây 175% sát thương Hệ Mộc lên kẻ địch và hồi máu cho bản thân.',
        multiplier: 1.75,
        targetType: 'single-enemy',
        effectType: 'damage',
        icon: 'leaf',
        level: 2,
      },
      {
        id: 'mc-moc-3',
        name: 'Hạt Giống Sinh Tồn',
        type: 'Chủ Động',
        cooldown: 3,
        description: 'Ban Khiên Chắn Thảo Mộc bảo vệ toàn phe ta trong 2 lượt.',
        multiplier: 1.45,
        targetType: 'all-allies',
        effectType: 'shield',
        effectLabel: 'Khiên Mộc',
        effectDuration: 2,
        icon: 'seed',
        level: 1,
      },
      {
        id: 'mc-moc-4',
        name: 'Ý Chí Rừng Xanh',
        type: 'Thiên Phú',
        cooldown: 0,
        description: 'Đánh thường gây 115% sát thương Hệ Mộc.',
        multiplier: 1.15,
        targetType: 'single-enemy',
        effectType: 'damage',
        icon: 'bamboo',
        level: 2,
      },
    ],
  },
  {
    element: 'Thủy',
    subtitle: 'Khống chế & Giảm nộ',
    icon: '🌊',
    bannerGradient: 'from-sky-500 via-blue-800 to-slate-900',
    styles: [
      {
        id: 'thuy-1',
        label: 'THƯ SINH',
        subLabel: 'Quạt xếp nho nhã',
        title: 'MỆNH THỦY - PHONG CÁCH THƯ SINH',
        description:
          'Một nho sĩ thâm trầm của Mệnh Thủy, dùng trí tuệ và sự ôn hòa để khắc chế đối phương. Y phục Áo Tấc thanh nhã, thong dong nơi triều đình, sở hữu bộ kỹ năng làm chậm, phong tỏa nộ khí nhưng hiểm trở như sóng nước ngầm.',
        themeColor: '#0284c7',
        accentColor: '#bae6fd',
      },
      {
        id: 'thuy-2',
        label: 'MẠNH MẼ',
        subLabel: 'Võ tướng, giáp Giao Lĩnh',
        title: 'MỆNH THỦY - PHONG CÁCH ĐÔ ĐỐC THỦY QUÂN',
        description: 'Thống lĩnh thủy binh Đại Việt trên sông Bạch Đằng, cuốn trôi vạn quân địch.',
        themeColor: '#1e3a8a',
        accentColor: '#38bdf8',
      },
      {
        id: 'thuy-3',
        label: 'TRANG TRỌNG',
        subLabel: 'Nhật Bình/Áo Tấc lộng lẫy',
        title: 'MỆNH THỦY - PHONG CÁCH VƯƠNG GIA',
        description: 'Lễ phục vương gia cao quý, đóng băng mọi mưu đồ của kẻ địch.',
        themeColor: '#1e40af',
        accentColor: '#fde047',
      },
    ],
    skills: [
      {
        id: 'mc-thuy-1',
        name: 'Thủy Triều Cuộn Trào',
        type: 'Tuyệt Kỹ Nộ',
        rageCost: 100,
        cooldown: 3,
        description: 'Sóng thần cuộn trào gây 230% sát thương Hệ Thủy lên toàn địch và hút 35 Nộ.',
        multiplier: 2.3,
        targetType: 'all-enemies',
        effectType: 'drain-rage',
        effectLabel: 'Trừ Nộ',
        effectDuration: 1,
        icon: 'wave',
        level: 2,
      },
      {
        id: 'mc-thuy-2',
        name: 'Băng Giá Khóa Chân',
        type: 'Chủ Động',
        cooldown: 2,
        description: 'Đóng băng mục tiêu gây 180% sát thương và làm Choáng 1 lượt.',
        multiplier: 1.8,
        targetType: 'single-enemy',
        effectType: 'stun',
        effectLabel: 'Choáng',
        effectDuration: 1,
        icon: 'ice',
        level: 2,
      },
      {
        id: 'mc-thuy-3',
        name: 'Hút Nộ Giảm Nhịp',
        type: 'Chủ Động',
        cooldown: 2,
        description: 'Trừ 30 Nộ của kẻ địch và gây 165% sát thương phép.',
        multiplier: 1.65,
        targetType: 'single-enemy',
        effectType: 'drain-rage',
        effectLabel: 'Trừ Nộ',
        effectDuration: 1,
        icon: 'vortex',
        level: 1,
      },
      {
        id: 'mc-thuy-4',
        name: 'Ý Chí Biển Cả',
        type: 'Thiên Phú',
        cooldown: 0,
        description: 'Đánh thường gây 115% sát thương Hệ Thủy.',
        multiplier: 1.15,
        targetType: 'single-enemy',
        effectType: 'damage',
        icon: 'water',
        level: 2,
      },
    ],
  },
  {
    element: 'Hỏa',
    subtitle: 'Sát thương phép & Thiêu đốt',
    icon: '🔥',
    bannerGradient: 'from-red-600 via-rose-800 to-stone-950',
    styles: [
      {
        id: 'hoa-1',
        label: 'THƯ SINH',
        subLabel: 'Hàn lâm học sĩ',
        title: 'MỆNH HỎA - PHONG CÁCH THƯ SINH',
        description: 'Dùng ngọn lửa nhiệt huyết và mưu lược thiêu rụi mọi thế lực gian thần.',
        themeColor: '#991b1b',
        accentColor: '#fca5a5',
      },
      {
        id: 'hoa-2',
        label: 'MẠNH MẼ',
        subLabel: 'Võ tướng, giáp Giao Lĩnh',
        title: 'MỆNH HỎA - PHONG CÁCH VÕ TƯỚNG',
        description: 'Chiến giáp đỏ rực như liệt hỏa, dẫn đầu đại quân công phá thành trì.',
        themeColor: '#7f1d1d',
        accentColor: '#f59e0b',
      },
      {
        id: 'hoa-3',
        label: 'QUÝ PHÁI',
        subLabel: 'Nhật Bình/Áo Tấc lộng lẫy',
        title: 'MỆNH HỎA - PHONG CÁCH QUÝ TỘC',
        description:
          'Bậc vương tôn quý tộc của Mệnh Hỏa, mang trong mình dòng máu nóng nảy và quyền lực tối cao. Lễ phục Áo Giao Lĩnh / Nhật Bình đỏ thẫm tôn nghiêm, sở hữu khả năng hô mưa gọi lửa, đại hỏa thuật gây sát thương diện rộng (AoE) cực lớn và thiêu đốt liên tục kẻ địch.',
        themeColor: '#b91c1c',
        accentColor: '#fbbf24',
      },
    ],
    skills: [
      {
        id: 'mc-s1',
        name: 'Phượng Hoàng Kiếp',
        type: 'Tuyệt Kỹ Nộ',
        rageCost: 100,
        cooldown: 3,
        description: 'Triệu hồi Phượng Hoàng Lửa giáng xuống toàn bộ đội hình địch, gây 240% sát thương phép Hỏa và thiêu đốt 2 lượt.',
        multiplier: 2.4,
        targetType: 'all-enemies',
        effectType: 'burn',
        effectLabel: 'Thiêu Đốt',
        effectDuration: 2,
        icon: 'phoenix',
        level: 2,
      },
      {
        id: 'mc-s2',
        name: 'Hỏa Cầu Thuật',
        type: 'Chủ Động',
        cooldown: 2,
        description: 'Phóng đại hỏa cầu công kích 1 mục tiêu kèm hiệu ứng giảm 25 Điểm Nộ.',
        multiplier: 1.85,
        targetType: 'single-enemy',
        effectType: 'drain-rage',
        effectLabel: 'Trừ Nộ',
        effectDuration: 1,
        icon: 'fireball',
        level: 2,
      },
      {
        id: 'mc-s3',
        name: 'Hỏa Ấn Tiên Phong',
        type: 'Chủ Động',
        cooldown: 3,
        description: 'Ban ấn Hỏa Long cho toàn phe ta, tạo Khiên Chắn Hoàng Kim trong 2 lượt.',
        multiplier: 1.3,
        targetType: 'all-allies',
        effectType: 'shield',
        effectLabel: 'Khiên Vàng',
        effectDuration: 2,
        icon: 'seal',
        level: 1,
      },
      {
        id: 'mc-s4',
        name: 'Ý Chí Hỏa Thần',
        type: 'Thiên Phú',
        cooldown: 0,
        description: 'Đánh thường vung quạt lửa gây 115% sát thương Hệ Hỏa.',
        multiplier: 1.15,
        targetType: 'single-enemy',
        effectType: 'damage',
        icon: 'flame',
        level: 2,
      },
    ],
  },
  {
    element: 'Thổ',
    subtitle: 'Phòng ngự & Phản đòn',
    icon: '⛰️',
    bannerGradient: 'from-amber-700 via-yellow-900 to-stone-950',
    styles: [
      {
        id: 'tho-1',
        label: 'THƯ SINH',
        subLabel: 'Nho sĩ điềm tĩnh',
        title: 'MỆNH THỔ - PHONG CÁCH THƯ SINH',
        description: 'Vững vàng như bàn thạch giữa sóng gió triều chính.',
        themeColor: '#78350f',
        accentColor: '#fcd34d',
      },
      {
        id: 'tho-2',
        label: 'MẠNH MẼ',
        subLabel: 'Võ tướng, giáp Giao Lĩnh',
        title: 'MỆNH THỔ - HỘ VỆ CUNG ĐÌNH',
        description:
          'Một vệ sĩ oai nghiêm của Mệnh Thổ, dùng sự kiên cường và tấm thân bách chiến để bảo vệ đồng đội. Y phục Áo Tấc dũng mãnh, sở hữu bộ kỹ năng tạo khiên đá Kim Quy kiên cố, khiêu khích kẻ địch và phản lại sát thương vững chãi như núi đá.',
        themeColor: '#92400e',
        accentColor: '#fbbf24',
      },
      {
        id: 'tho-3',
        label: 'TRANG TRỌNG',
        subLabel: 'Nhật Bình/Áo Tấc lộng lẫy',
        title: 'MỆNH THỔ - PHONG CÁCH ĐẾ VƯƠNG',
        description: 'Hoàng bào thổ hoàng uy quyền tối thượng, bảo hộ xã tắc.',
        themeColor: '#713f12',
        accentColor: '#fde047',
      },
    ],
    skills: [
      {
        id: 'mc-tho-1',
        name: 'Khiên Đá Kim Quy',
        type: 'Tuyệt Kỹ Nộ',
        rageCost: 100,
        cooldown: 3,
        description: 'Triệu hồi thần Kim Quy tạo Khiên Đá hộ mệnh toàn đội trong 2 lượt.',
        multiplier: 1.85,
        targetType: 'all-allies',
        effectType: 'shield',
        effectLabel: 'Khiên Kim Quy',
        effectDuration: 2,
        icon: 'turtle',
        level: 2,
      },
      {
        id: 'mc-tho-2',
        name: 'Địa Chấn Khiêu Khích',
        type: 'Chủ Động',
        cooldown: 2,
        description: 'Gây 210% sát thương Hệ Thổ lên toàn địch và làm Choáng mục tiêu chính.',
        multiplier: 2.1,
        targetType: 'all-enemies',
        effectType: 'stun',
        effectLabel: 'Choáng',
        effectDuration: 1,
        icon: 'quake',
        level: 2,
      },
      {
        id: 'mc-tho-3',
        name: 'Bia Đá Hộ Thân',
        type: 'Chủ Động',
        cooldown: 2,
        description: 'Tự hồi phục Sinh Mệnh và tăng mạnh Phòng Ngự bản thân.',
        multiplier: 1.5,
        targetType: 'self',
        effectType: 'heal',
        effectLabel: 'Hộ Thân',
        effectDuration: 2,
        icon: 'monolith',
        level: 1,
      },
      {
        id: 'mc-tho-4',
        name: 'Ý Chí Đại Địa',
        type: 'Thiên Phú',
        cooldown: 0,
        description: 'Đánh thường gây 115% sát thương Hệ Thổ.',
        multiplier: 1.15,
        targetType: 'single-enemy',
        effectType: 'damage',
        icon: 'rock',
        level: 2,
      },
    ],
  },
];

export const DestinyCreationModal: React.FC<DestinyCreationModalProps> = ({
  currentElement,
  onConfirmDestiny,
  onClose,
  onOpenCgVideo,
}) => {
  const [selectedElement, setSelectedElement] = useState<ElementType>(currentElement);
  const [gender, setGender] = useState<'Nam' | 'Nữ'>('Nam');
  const [styleIdx, setStyleIdx] = useState<number>(2);

  const activeConfig =
    DESTINY_ELEMENTS.find((e) => e.element === selectedElement) || DESTINY_ELEMENTS[3];
  const activeStyle = activeConfig.styles[styleIdx] || activeConfig.styles[0];

  const handleElementChange = (el: ElementType) => {
    soundManager.playSfx('equip');
    setSelectedElement(el);
  };

  // Authentic Full-Screen Destiny Background Image from assets/
  const destinyBgImage =
    gender === 'Nữ'
      ? '/assets/13c08138-ee1a-4aaa-b4e6-1e6c8fdd93c9.png'
      : selectedElement === 'Kim'
      ? '/assets/9303ffed-6d8e-4929-bb73-3daf2194d702.png'
      : selectedElement === 'Mộc'
      ? '/assets/6373b91f-fd60-4e0e-ab5c-e4c93e28f5c8.png'
      : selectedElement === 'Thủy'
      ? '/assets/fa99dbc7-37c4-4ba4-9363-68f5610d541c.png'
      : selectedElement === 'Thổ'
      ? '/assets/7cab58b2-5c2d-4726-a345-3b356dd357c5.png'
      : '/assets/d238cb21-6638-40ae-82bf-63fa2fe850d9.png';

  const destinyPortraitCrop =
    gender === 'Nữ'
      ? '/assets/cropped/destiny_hoa_nu.png'
      : selectedElement === 'Kim'
      ? '/assets/cropped/destiny_kim_nam.png'
      : selectedElement === 'Mộc'
      ? '/assets/cropped/destiny_moc_nam.png'
      : selectedElement === 'Thủy'
      ? '/assets/cropped/destiny_thuy_nam.png'
      : selectedElement === 'Thổ'
      ? '/assets/cropped/destiny_tho_nam.png'
      : '/assets/cropped/destiny_hoa_nam.png';

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-6">
      <motion.div
        initial={{ scale: 0.92, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.92, opacity: 0 }}
        className="relative w-full max-w-[1480px] h-[840px] rounded-3xl border-8 border-[#6d371c] bg-stone-950 shadow-2xl overflow-hidden flex flex-col justify-between"
      >
        {/* Authentic Full-Bleed Destiny Screen Backdrop from assets/ (HD Crisp Filter) */}
        <img
          src={destinyBgImage}
          alt={`Mệnh ${selectedElement} ${gender}`}
          className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none hd-crisp-bg"
          draggable={false}
        />
        <div className="absolute inset-0 bg-black/15 pointer-events-none" />
        {/* Top Imperial Header Banner */}
        <div className="h-16 bg-gradient-to-r from-[#5c1212] via-[#8b1e1e] to-[#5c1212] border-b-4 border-amber-400 px-8 flex items-center justify-between z-20">
          <div className="flex items-center gap-3">
            <Sparkles className="w-6 h-6 text-yellow-300" />
            <h2 className="font-serif font-black text-2xl text-amber-100 tracking-wider">
              KHỞI TẠO VẬN MỆNH NGŨ HÀNH &amp; Y PHỤC CUNG ĐÌNH
            </h2>
          </div>

          <div className="flex items-center gap-4">
            <button
              onClick={onOpenCgVideo}
              className="px-4 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/35 border border-amber-300 text-amber-100 font-bold text-xs flex items-center gap-2"
            >
              <Film className="w-4 h-4 text-yellow-300" />
              <span>Xem Phim CG Cốt Truyện Gốc (cg.mp4)</span>
            </button>
            <button
              onClick={onClose}
              className="w-11 h-11 rounded-full bg-gradient-to-br from-red-600 to-red-950 border-2 border-amber-300 text-amber-100 flex items-center justify-center shadow-lg hover:scale-105 transition-transform"
            >
              <RotateCcw className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Main 3-Column Layout matching Reference Screenshots */}
        <div className="flex-1 grid grid-cols-12 gap-6 p-8 items-center relative z-10">
          {/* LEFT 4 COLS: 5 Elements (Hệ Kim, Hệ Mộc, Hệ Thủy, Hệ Hỏa, Hệ Thổ) */}
          <div className="col-span-4 space-y-3.5">
            {DESTINY_ELEMENTS.map((item) => {
              const active = item.element === selectedElement;
              return (
                <button
                  key={item.element}
                  onClick={() => handleElementChange(item.element)}
                  className={`w-full p-4 rounded-2xl border-2 transition-all flex items-center gap-4 text-left shadow-xl ${
                    active
                      ? `bg-gradient-to-r ${item.bannerGradient} border-yellow-300 scale-105 ring-4 ring-amber-400/40`
                      : 'bg-[#3d1e0d]/90 border-amber-700/60 opacity-80 hover:opacity-100'
                  }`}
                >
                  <div className="w-14 h-14 rounded-2xl bg-black/40 border-2 border-amber-300 flex items-center justify-center text-3xl shadow-inner shrink-0">
                    {item.icon}
                  </div>
                  <div>
                    <div className="font-serif font-black text-2xl text-amber-100 tracking-wide">
                      HỆ {item.element.toUpperCase()}
                    </div>
                    <div className="text-xs font-semibold text-amber-200/90 mt-0.5">
                      {item.subtitle}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* CENTER 4 COLS: Character Stage + Nam/Nữ Diamonds + 3 Costume Style Buttons */}
          <div className="col-span-4 h-full flex flex-col items-center justify-center relative">
            {/* Nam / Nữ Diamond Toggle on Left of Pedestal */}
            <div className="absolute left-0 bottom-20 flex flex-col gap-5 z-20">
              <button
                onClick={() => {
                  soundManager.playSfx('equip');
                  setGender('Nam');
                }}
                className={`w-16 h-16 rotate-45 rounded-xl border-2 flex items-center justify-center shadow-xl transition-all ${
                  gender === 'Nam'
                    ? 'bg-gradient-to-br from-sky-400 to-blue-800 border-white scale-110'
                    : 'bg-stone-800/80 border-stone-500 opacity-70'
                }`}
              >
                <span className="-rotate-45 font-black text-sm text-white">NAM</span>
              </button>

              <button
                onClick={() => {
                  soundManager.playSfx('equip');
                  setGender('Nữ');
                }}
                className={`w-16 h-16 rotate-45 rounded-xl border-2 flex items-center justify-center shadow-xl transition-all ${
                  gender === 'Nữ'
                    ? 'bg-gradient-to-br from-orange-400 to-rose-700 border-white scale-110'
                    : 'bg-stone-800/80 border-stone-500 opacity-70'
                }`}
              >
                <span className="-rotate-45 font-black text-sm text-white">NỮ</span>
              </button>
            </div>

            {/* 3 Style Selector Plaques on Right of Character */}
            <div className="absolute right-0 bottom-20 flex flex-col gap-3 z-20">
              {activeConfig.styles.map((st, idx) => (
                <button
                  key={st.id}
                  onClick={() => {
                    soundManager.playSfx('equip');
                    setStyleIdx(idx);
                  }}
                  className={`px-4 py-2.5 rounded-xl border-2 text-center transition-all shadow-lg ${
                    styleIdx === idx
                      ? 'bg-gradient-to-b from-amber-400 to-amber-700 border-yellow-200 text-amber-950 scale-105'
                      : 'bg-[#3d1e0d]/90 border-amber-600/60 text-amber-100 hover:border-amber-400'
                  }`}
                >
                  <div className="font-serif font-black text-sm">{st.label}</div>
                  <div className="text-[10px] opacity-90">{st.subLabel}</div>
                </button>
              ))}
            </div>

            {/* Center Character Preview & Elemental Magic Circle Pedestal */}
            <div className="flex flex-col items-center">
              <div className="relative w-64 h-[430px] rounded-3xl overflow-hidden border-2 border-amber-300/70 shadow-[0_15px_35px_rgba(0,0,0,0.9)] bg-stone-950/60 animate-spine-breathe">
                <img
                  src={destinyPortraitCrop}
                  alt={`Chủ Quân (${selectedElement})`}
                  className="w-full h-full object-cover object-top hd-crisp-art"
                  draggable={false}
                />
                <img
                  src={destinyPortraitCrop}
                  alt=""
                  aria-hidden="true"
                  className="absolute inset-0 w-full h-full object-cover object-top hd-crisp-art animate-spine-cloth pointer-events-none"
                  style={{ clipPath: 'polygon(5% 15%, 95% 15%, 95% 85%, 5% 85%)' }}
                  draggable={false}
                />
                <div className="absolute inset-y-0 -left-1/2 w-1/2 bg-gradient-to-r from-transparent via-amber-100/35 to-transparent pointer-events-none animate-weapon-sheen" />
              </div>
              <div
                className="w-64 h-12 -mt-4 rounded-2xl border-2 border-[#e5b85c] bg-gradient-to-b from-[#5c2c16] to-[#2e1509] shadow-2xl flex items-center justify-center z-10"
              >
                <span className="font-serif font-black text-sm text-[#fce79c] drop-shadow uppercase tracking-widest">
                  Mệnh {selectedElement} • {gender} ({activeStyle.label})
                </span>
              </div>
            </div>
          </div>

          {/* RIGHT 4 COLS: Hanging Scroll with Description & 4 Signature Skills */}
          <div className="col-span-4 h-full flex flex-col justify-between">
            <div className="flex-1 bg-gradient-to-b from-[#f8ead0] via-[#edd6aa] to-[#dfc088] border-y-8 border-x-4 border-[#7c4321] rounded-3xl p-6 text-[#3d1e0d] shadow-2xl flex flex-col justify-between">
              <div>
                <h3 className="text-center font-serif font-black text-xl text-[#8b1e1e] border-b-2 border-[#c29b61] pb-2">
                  {activeStyle.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed font-medium italic text-[#4a2511]">
                  {activeStyle.description}
                </p>
              </div>

              <div>
                <div className="text-center font-serif font-black text-base text-[#7f1717] uppercase tracking-wider mb-3">
                  BỘ KỸ NĂNG ĐẶC ĐỊNH
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {activeConfig.skills.map((sk, idx) => (
                    <div
                      key={sk.id}
                      className="bg-[#f4dec0] border border-[#b8894c] rounded-2xl p-2.5 flex items-center gap-2.5 shadow-sm"
                    >
                      <div className="w-12 h-12 rounded-full bg-gradient-to-br from-amber-500 to-red-900 border-2 border-yellow-300 flex items-center justify-center text-xl text-white shrink-0 shadow">
                        {idx === 0 ? '🔥' : idx === 1 ? '⚡' : idx === 2 ? '🛡️' : '⚔️'}
                      </div>
                      <div>
                        <div className="font-serif font-black text-xs text-[#2e1509] leading-tight">
                          {sk.name}
                        </div>
                        <div className="text-[10px] font-bold text-red-800">{sk.type}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Bottom Confirm Button: "BẮT ĐẦU VẬN MỆNH" */}
            <button
              onClick={() => {
                soundManager.playSfx('upgrade');
                onConfirmDestiny({
                  element: selectedElement,
                  gender,
                  styleLabel: activeStyle.label,
                  themeColor: activeStyle.themeColor,
                  accentColor: activeStyle.accentColor,
                  skills: activeConfig.skills,
                });
              }}
              className="mt-4 w-full py-4 rounded-2xl bg-gradient-to-r from-red-800 via-amber-600 to-red-800 hover:from-red-700 hover:to-amber-500 border-4 border-yellow-300 text-white font-serif font-black text-2xl tracking-wider shadow-[0_10px_30px_rgba(220,38,38,0.65)] hover:scale-[1.02] transition-all"
            >
              ✨ BẮT ĐẦU VẬN MỆNH ✨
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

