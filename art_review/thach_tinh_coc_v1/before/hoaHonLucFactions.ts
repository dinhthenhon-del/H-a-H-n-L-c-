import { FactionType, Retainer, Skill } from '../types/game';

/**
 * HỌA HỒN LỤC — BẢNG MÀU THỦY MẶC MÀU KHOÁNG (MINERAL INK-WASH PALETTE)
 */
export const INK_PALETTE = {
  warmXuanPaper: '#E9E0CC',
  agedPaper: '#C8B99B',
  inkBlack: '#242521',
  fadedInk: '#77766A',
  cinnabarRed: '#A33A32',
  mineralGreen: '#607D77',
  mistBlue: '#8393A0',
  mutedMineralGold: '#B49A65',
  inkBrown: '#675A4C',
} as const;

export interface FactionMeta {
  id: FactionType;
  name: string;
  sealChar: string; // Ký tự dấu triện ngắn gọn
  roleSummary: string;
  primaryColor: string;
  secondaryColor: string;
  tintBg: string;
  borderColor: string;
  vfxSummary: string;
}

export const FACTION_CONFIG: Record<FactionType, FactionMeta> = {
  'mai-sac': {
    id: 'mai-sac',
    name: 'Mài Sắc',
    sealChar: 'Sắc',
    roleSummary: 'Sát thủ • Đột kích • Bùng nổ',
    primaryColor: '#242521',
    secondaryColor: '#4D3652',
    tintBg: 'rgba(36, 37, 33, 0.14)',
    borderColor: '#4D3652',
    vfxSummary: 'Mực đen xé giấy, vệt chém, bóng mờ, cánh hoa tối',
  },
  'dieu-khac': {
    id: 'dieu-khac',
    name: 'Điêu Khắc',
    sealChar: 'Khắc',
    roleSummary: 'Chống chịu • Triệu hồi Tượng Thế Thân',
    primaryColor: '#607D77',
    secondaryColor: '#B49A65',
    tintBg: 'rgba(96, 125, 119, 0.16)',
    borderColor: '#607D77',
    vfxSummary: 'Bụi đá, mảnh sứ, nét khắc cổ phát sáng, vân đá',
  },
  'to-tam': {
    id: 'to-tam',
    name: 'Tơ Tằm',
    sealChar: 'Tơ',
    roleSummary: 'Khống chế • Liên kết • Trói buộc',
    primaryColor: '#A33A32',
    secondaryColor: '#B49A65',
    tintBg: 'rgba(163, 58, 50, 0.12)',
    borderColor: '#A33A32',
    vfxSummary: 'Tơ lụa trắng ngà, chỉ đỏ, dải lụa, vòng liên kết',
  },
  'thao-moc': {
    id: 'thao-moc',
    name: 'Thảo Mộc',
    sealChar: 'Mộc',
    roleSummary: 'Hồi phục • Bảo vệ • Hỗ trợ',
    primaryColor: '#4D7060',
    secondaryColor: '#B87E7D',
    tintBg: 'rgba(77, 112, 96, 0.15)',
    borderColor: '#4D7060',
    vfxSummary: 'Cánh hoa, lá trúc, phấn hoa, mực xanh loang',
  },
};

/**
 * Ánh xạ an toàn từ Retainer hiện tại sang 4 Phe Phái Họa Hồn Lục
 * (Tuyệt đối giữ nguyên dữ liệu cũ trong mockData.ts & CharacterDetailView.tsx)
 */
const EXPLICIT_FACTION_MAP: Record<string, FactionType> = {
  // 4 nhân vật đại diện được chốt cho Prototype Giai đoạn 2
  'ba-trieu': 'mai-sac',
  'linh-lung-quan-chua': 'dieu-khac',
  'nguyen-du': 'to-tam',
  'tran-nhan-tong': 'thao-moc',
  'tuong-the-than': 'dieu-khac',
  // Các nhân vật khác trong hệ thống
  'bui-thi-xuan': 'mai-sac',
  'van-da-hanh': 'mai-sac',
  'duong-tam-kha': 'mai-sac',
  'mac-huyen-tu': 'mai-sac',
  'dinh-bo-linh': 'dieu-khac',
  'hoang-thach-quoc-su': 'dieu-khac',
  'viem-lan-chien-tuong': 'dieu-khac',
  'ly-cong-uan': 'to-tam',
  'ho-xuan-huong': 'to-tam',
  'main-char': 'to-tam',
  'lan-ong': 'thao-moc',
  'thanh-moc-tien-quan': 'thao-moc',
};

export function getRetainerFaction(retainer: Pick<Retainer, 'id' | 'element' | 'roleClass'>): FactionType {
  if (EXPLICIT_FACTION_MAP[retainer.id]) {
    return EXPLICIT_FACTION_MAP[retainer.id];
  }
  if (retainer.element === 'Mộc' || retainer.roleClass === 'Y Sư') return 'thao-moc';
  if (retainer.element === 'Thổ' || retainer.roleClass === 'Hộ Vệ') return 'dieu-khac';
  if (retainer.element === 'Thủy') return 'to-tam';
  return 'mai-sac';
}

/**
 * Bộ tài nguyên 2D sạch cho chiến đấu (không dùng <video> trên sân đấu)
 */
export interface BattleSpriteSpec {
  battleSprite: string;
  portrait: string;
  defaultFacing: 'right' | 'left'; // Hướng nhìn tự nhiên của tranh gốc
  scaleFactor?: number;
  offsetY?: number;
  /** Bộ lọc hòa sắc nhẹ để đồng bộ ánh sáng/độ bão hòa vào thế giới tranh Thủy Mặc Màu Khoáng */
  inkGradeFilter?: string;
}

export const BATTLE_SPRITE_REGISTRY: Record<string, BattleSpriteSpec> = {
  'ba-trieu': {
    battleSprite: '/assets/cropped/cutout_ba_trieu.png',
    portrait: '/assets/cropped/head_ba_trieu.png',
    defaultFacing: 'right',
    scaleFactor: 1.03,
    inkGradeFilter: 'sepia(0.10) saturate(0.92) contrast(1.04)',
  },
  'linh-lung-quan-chua': {
    battleSprite: '/assets/combat/battle_linh_lung.png',
    portrait: '/assets/combat/portrait_linh_lung.png',
    defaultFacing: 'right',
    scaleFactor: 1.02,
    inkGradeFilter: 'sepia(0.16) saturate(0.80) contrast(1.02) brightness(0.97)',
  },
  'nguyen-du': {
    battleSprite: '/assets/cropped/cutout_nguyen_du.png',
    portrait: '/assets/cropped/head_nguyen_du.png',
    defaultFacing: 'right',
    scaleFactor: 0.99,
    inkGradeFilter: 'sepia(0.12) saturate(0.92) contrast(1.03)',
  },
  'tran-nhan-tong': {
    battleSprite: '/assets/cropped/cutout_tran_nhan_tong.png',
    portrait: '/assets/cropped/head_tran_nhan_tong.png',
    defaultFacing: 'right',
    scaleFactor: 1.02,
    inkGradeFilter: 'sepia(0.10) saturate(0.90) contrast(1.03)',
  },
  'tuong-the-than': {
    battleSprite: '/assets/hoagioi/tuong_the_than.png',
    portrait: '/assets/combat/portrait_tuong_the_than.png',
    defaultFacing: 'right',
    scaleFactor: 0.95,
    inkGradeFilter: 'sepia(0.08) contrast(1.04)',
  },
  'dinh-bo-linh': {
    battleSprite: '/assets/cropped/cutout_dinh_bo_linh.png',
    portrait: '/assets/cropped/head_dinh_bo_linh.png',
    defaultFacing: 'right',
    scaleFactor: 1.03,
    inkGradeFilter: 'sepia(0.12) saturate(0.90) contrast(1.04)',
  },
  'ly-cong-uan': {
    battleSprite: '/assets/combat/battle_ly_cong_uan_side.png',
    portrait: '/assets/cropped/head_ly_cong_uan.png',
    defaultFacing: 'right',
    scaleFactor: 1.0,
    inkGradeFilter: 'sepia(0.12) saturate(0.88) contrast(1.03)',
  },
  'mac-huyen-tu': {
    battleSprite: '/assets/combat/battle_mac_huyen_tu.png',
    portrait: '/assets/combat/portrait_mac_huyen_tu.png',
    defaultFacing: 'right',
    scaleFactor: 1.01,
    inkGradeFilter: 'sepia(0.12) saturate(0.88) contrast(1.03)',
  },
  'lan-ong': {
    battleSprite: '/assets/combat/battle_thien_su.png',
    portrait: '/assets/combat/portrait_thien_su.png',
    defaultFacing: 'right',
    scaleFactor: 1.01,
    inkGradeFilter: 'sepia(0.12) saturate(0.90) contrast(1.04)',
  },
  'thanh-moc-tien-quan': {
    battleSprite: '/assets/combat/battle_thien_su.png',
    portrait: '/assets/combat/portrait_thien_su.png',
    defaultFacing: 'right',
    scaleFactor: 1.01,
    inkGradeFilter: 'sepia(0.12) saturate(0.90) contrast(1.04)',
  },
};

export function getBattleSpriteSpec(retainerId: string, fallbackCutout: string, fallbackHead: string): BattleSpriteSpec {
  if (BATTLE_SPRITE_REGISTRY[retainerId]) {
    return BATTLE_SPRITE_REGISTRY[retainerId];
  }
  return {
    battleSprite: fallbackCutout,
    portrait: fallbackHead,
    defaultFacing: 'right',
    scaleFactor: 1.0,
  };
}

/**
 * 4 Nhân vật Prototype Giai đoạn 2 theo đúng chỉ định của người dùng
 */
export const PROTOTYPE_PLAYER_ROSTER: {
  slotCode: string;
  retainerId: string;
  faction: FactionType;
  positionLabel: string;
}[] = [
  {
    slotCode: '02',
    retainerId: 'linh-lung-quan-chua',
    faction: 'dieu-khac',
    positionLabel: '02 • Điêu Khắc (Tuyến Giữa)',
  },
  {
    slotCode: '03',
    retainerId: 'ba-trieu',
    faction: 'mai-sac',
    positionLabel: '03 • Mài Sắc (Tuyến Giữa)',
  },
  {
    slotCode: '04',
    retainerId: 'nguyen-du',
    faction: 'to-tam',
    positionLabel: '04 • Tơ Tằm (Tuyến Sau)',
  },
  {
    slotCode: '05',
    retainerId: 'tran-nhan-tong',
    faction: 'thao-moc',
    positionLabel: '05 • Thảo Mộc (Tuyến Sau)',
  },
];

/**
 * Bộ kỹ năng chuẩn cho Tượng Thế Thân (Đơn vị triệu hồi tuyến đầu vị trí 01 do Điêu Khắc điều khiển)
 */
export const TUONG_THE_THAN_SKILLS: Skill[] = [
  {
    id: 'ttt-s1',
    name: 'Thạch Ấn Hộ Mệnh',
    type: 'Tuyệt Kỹ Nộ',
    rageCost: 100,
    cooldown: 3,
    description: 'Kích hoạt nét khắc cổ trên thân tượng sứ, tạo Khiên Khoáng Thạch bảo hộ toàn phe ta và tăng khả năng chắn đòn.',
    multiplier: 1.5,
    targetType: 'all-allies',
    effectType: 'shield',
    effectLabel: 'Hộ Ấn Đá',
    effectDuration: 2,
    icon: 'shield',
    level: 1,
  },
  {
    id: 'ttt-s2',
    name: 'Chấn Thạch Xung Kích',
    type: 'Chủ Động',
    cooldown: 2,
    description: 'Dộng bia đá xuống nền Họa Giới gây bụi đá & mảnh sứ sát thương mục tiêu và làm Choáng 1 lượt.',
    multiplier: 1.55,
    targetType: 'single-enemy',
    effectType: 'stun',
    effectLabel: 'Trấn Áp',
    effectDuration: 1,
    icon: 'earth-cleave',
    level: 1,
  },
  {
    id: 'ttt-s3',
    name: 'Thế Thân Chịu Nạn',
    type: 'Bị Động',
    cooldown: 2,
    description: 'Tự gia cố thân tượng gốm sứ, hồi phục độ bền và tiếp tục hấp thụ 40% sát thương thay cho đồng đội tuyến sau.',
    multiplier: 1.3,
    targetType: 'self',
    effectType: 'shield',
    effectLabel: 'Thế Thân',
    effectDuration: 2,
    icon: 'golden-armor',
    level: 1,
  },
  {
    id: 'ttt-basic',
    name: 'Bia Đá Đẩy Lùi',
    type: 'Đánh Thường',
    cooldown: 0,
    description: 'Đẩy bia đá gây sát thương hệ Điêu Khắc và hồi 25 Linh Lực.',
    multiplier: 1.05,
    targetType: 'single-enemy',
    effectType: 'damage',
    icon: 'sword-basic',
    level: 1,
  },
];

/**
 * Cấu hình màn chơi Họa Giới (địch dùng đủ 4 phe phái, cấu hình linh hoạt theo màn)
 */
export interface BattleStageConfig {
  id: string;
  name: string;
  subtitle: string;
  enemies: {
    retainerId: string;
    faction: FactionType;
    positionLabel: string;
    statScale?: number;
  }[];
}

export const HOA_GIOI_STAGES: BattleStageConfig[] = [
  {
    id: 'thach-kieu-yen-vu',
    name: 'Thạch Kiều Yên Vũ',
    subtitle: 'Họa Giới Đệ Nhất Trận • Cầu Đá Mưa Sương',
    enemies: [
      {
        retainerId: 'dinh-bo-linh',
        faction: 'dieu-khac',
        positionLabel: 'Địch 01 • Điêu Khắc',
        statScale: 0.96,
      },
      {
        retainerId: 'mac-huyen-tu',
        faction: 'mai-sac',
        positionLabel: 'Địch 02 • Mài Sắc',
        statScale: 0.94,
      },
      {
        retainerId: 'ly-cong-uan',
        faction: 'to-tam',
        positionLabel: 'Địch 03 • Tơ Tằm',
        statScale: 0.94,
      },
      {
        retainerId: 'lan-ong',
        faction: 'thao-moc',
        positionLabel: 'Địch 04 • Thảo Mộc',
        statScale: 0.92,
      },
    ],
  },
];
