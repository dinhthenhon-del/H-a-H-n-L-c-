export type ElementType = 'Kim' | 'Mộc' | 'Thủy' | 'Hỏa' | 'Thổ';
export type RarityType = 'UR' | 'SSR' | 'SR';
export type RoleClass = 'Hộ Vệ' | 'Học Sĩ' | 'Y Sư' | 'Thự Quan';

/**
 * Họa Hồn Lục — 4 Phe Phái cốt lõi (mở rộng không phá vỡ ElementType/RoleClass cũ)
 */
export type FactionType = 'mai-sac' | 'dieu-khac' | 'to-tam' | 'thao-moc';
export type BattleAnimState = 'idle' | 'attack' | 'skill' | 'hit' | 'defeat';

export interface Skill {
  id: string;
  name: string;
  type: 'Tuyệt Kỹ Nộ' | 'Chủ Động' | 'Bị Động' | 'Thiên Phú' | 'Đánh Thường';
  rageCost?: number;
  cooldown: number; // 0 for passive/basic
  currentCooldown?: number;
  description: string;
  multiplier: number; // damage or heal multiplier
  targetType: 'single-enemy' | 'all-enemies' | 'row-enemies' | 'single-ally' | 'all-allies' | 'self';
  effectType?: 'damage' | 'heal' | 'shield' | 'stun' | 'burn' | 'drain-rage' | 'buff-atk';
  effectLabel?: string;
  effectDuration?: number;
  icon: string;
  level: number;
}

export interface Bond {
  id: string;
  name: string;
  level: number;
  maxLevel: number;
  statLabel: string;
  statKey: 'atk' | 'def' | 'hp' | 'spd' | 'crit' | 'critRes' | 'mp';
  statBonus: number; // per level
  partnerIds: string[]; // IDs of related retainers
  activated: boolean;
  description: string;
}

export interface CharacterStats {
  atk: number;      // Công Kích
  def: number;      // Phòng Ngự
  hp: number;       // Sinh Mệnh
  spd: number;      // Nhanh Nhẹn (Tốc độ)
  crit: number;     // Bạo Kích (Hội Tâm)
  critRes: number;  // Kháng Bạo (Căn Tính)
  mp: number;       // Tinh Khí (Mana)
}

export interface Retainer {
  id: string;
  name: string;
  title: string;
  dynasty: string;
  rarity: RarityType;
  element: ElementType;
  roleClass: RoleClass;
  roleTag: string; // e.g. "Tiên Phong • Đánh Lan", "Chủ Lực • Khống Chế"
  stars: number; // 3 to 6
  level: number;
  exp: number;
  maxExp: number;
  owned: boolean;
  fragments: number;
  maxFragments: number;
  isMainCharacter?: boolean;
  isFictional?: boolean;
  geminiPromptImage?: string;
  geminiPromptVideo?: string;
  baseStats: CharacterStats;
  skills: Skill[];
  bonds: Bond[];
  obtainSources: { name: string; location: string; dropRate: string }[];
  // Visual styling & authentic asset paths
  themeColor: string;
  accentColor: string;
  weaponLabel: string;
  avatarEmoji: string;
  lore: string;
  quote: string;
  backdropTheme: 'camp' | 'palace' | 'temple' | 'scholar' | 'bamboo';
  cardImage: string;
  stageImage: string;
  portraitImage: string;
  avatarImage: string;
  fullRefImage: string;
}

export interface ExpPill {
  id: string;
  name: string;
  tier: 'Nhỏ' | 'Vừa' | 'Lớn' | 'Cực Phẩm';
  expValue: number;
  count: number;
  color: string;
  borderColor: string;
  sources: { stage: string; desc: string; screenTarget: 'explore' | 'combat' | 'codex' }[];
}

// 3x3 Isometric Grid (indices 0..8)
// Slot types:
// 4 (center) = 'main' (Bệ Đỏ/Vàng nhạt - vị trí cố định của Nhân vật chính)
// 1 (front-mid) = 'ace' (Bệ Tím - 1 ô vị trí Tùy tùng Chủ lực điều khiển tay)
// Others = 'normal' (Bệ Cam - vị trí Tùy tùng thông thường AI tự đánh)
export type FormationSlotType = 'main' | 'ace' | 'normal';

export interface FormationSlot {
  gridIndex: number; // 0 to 8
  row: number; // 0..2
  col: number; // 0..2
  slotType: FormationSlotType;
  retainerId: string | null;
}

export interface CombatStatusEffect {
  id: string;
  type: 'shield' | 'heal-lotus' | 'burn' | 'stun' | 'buff-atk';
  name: string;
  turnsLeft: number;
  value?: number;
}

export interface CombatUnit {
  unitId: string;
  retainerId: string;
  name: string;
  title: string;
  isEnemy: boolean;
  isMainCharacter: boolean;
  isAceSlot: boolean; // Bệ Tím (controllable)
  isSummon?: boolean; // Vị trí triệu hồi riêng (Tượng Thế Thân do Điêu Khắc điều khiển)
  summonerUnitId?: string;
  faction?: FactionType;
  formationRoleLabel?: string; // VD: "01 • Triệu Hồi Tuyến Đầu", "02 • Điêu Khắc"
  gridIndex: number;
  element: ElementType;
  rarity: RarityType;
  maxHp: number;
  hp: number;
  maxRage: number;
  rage: number;
  atk: number;
  def: number;
  spd: number;
  crit: number;
  themeColor: string;
  accentColor: string;
  weaponLabel: string;
  skills: Skill[];
  buffs: CombatStatusEffect[];
  isDead: boolean;
}

export interface FloatingCombatText {
  id: string;
  unitId: string;
  text: string;
  subText?: string;
  kind: 'damage' | 'crit' | 'heal' | 'rage' | 'control' | 'buff';
}

export interface MapNPC {
  id: string;
  name: string;
  title: string;
  reputation: number;
  maxReputation: number;
  x: number; // percentage 0..100
  y: number; // percentage 0..100
  avatarColor: string;
  faction: string;
  dialogues: {
    speaker: string;
    title: string;
    side: 'left' | 'right';
    text: string;
  }[];
}

export interface RumorType {
  id: string;
  name: string;
  desc: string;
  reputationPenalty: number;
  ticketCost: number;
  gossipQuotes: string[];
}

export interface LevelUpRewardTier {
  id: string;
  levelReq: number;
  title: string;
  claimed: boolean;
  rewards: {
    name: string;
    amount: string;
    type: 'gold' | 'silver' | 'exp' | 'material' | 'shard';
  }[];
}

