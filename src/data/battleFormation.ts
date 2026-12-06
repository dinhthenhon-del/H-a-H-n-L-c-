import terrain from './thachTinhCocAnchors.json';

export type BattleSide = 'player' | 'enemy';
export type BattleFacing = 'back' | 'front';
export interface BattlePosition {
  id: string;
  side: BattleSide;
  row: 'front' | 'back';
  groundAnchor: { x: number; y: number; world: number[] };
  characterScale: number;
  facing: BattleFacing;
  shadow: { width: number; opacity: number };
}
export interface FormationMember { unitId: string; isEnemy: boolean; gridIndex: number }
export interface OccupiedPosition extends BattlePosition {
  unitId: string | null;
  occupied: boolean;
}
export const BATTLE_POSITIONS = terrain.positions as BattlePosition[];
export const BATTLE_CAMERA = terrain.camera;

/** Six stable IDs per side. Empty positions never create combat units. */
export function createBattleFormation(members: FormationMember[]): OccupiedPosition[] {
  const slots = BATTLE_POSITIONS.map(p => ({ ...p, unitId: null as string | null, occupied: false }));
  const ids = new Set<string>();
  for (const member of members) {
    if (!Number.isInteger(member.gridIndex) || member.gridIndex < 0 || member.gridIndex >= 6)
      throw new Error(`Invalid battle slot: ${member.unitId}`);
    const id = `${member.isEnemy ? 'E' : 'P'}${member.gridIndex + 1}`;
    const slot = slots.find(p => p.id === id)!;
    if (slot.occupied || ids.has(member.unitId)) throw new Error(`Duplicate occupation: ${id}`);
    slot.unitId = member.unitId; slot.occupied = true; ids.add(member.unitId);
  }
  return slots;
}

/** Assign, replace, move or clear a unit, without mutating the previous layout. */
export function assignBattlePosition(slots: OccupiedPosition[], id: string, member: FormationMember | null) {
  const target = slots.find(p => p.id === id);
  if (!target) throw new Error(`Unknown position: ${id}`);
  if (member && (member.isEnemy ? 'enemy' : 'player') !== target.side)
    throw new Error('A unit cannot cross teams');
  return slots.map(p => p.id === id
    ? { ...p, unitId: member?.unitId ?? null, occupied: !!member }
    : member && p.unitId === member.unitId ? { ...p, unitId: null, occupied: false } : { ...p });
}

export function swapBattlePositions(slots: OccupiedPosition[], a: string, b: string) {
  const left = slots.find(p => p.id === a), right = slots.find(p => p.id === b);
  if (!left || !right || left.side !== right.side) throw new Error('Swap requires two positions on the same team');
  return slots.map(p => p.id === a ? { ...p, unitId: right.unitId, occupied: right.occupied }
    : p.id === b ? { ...p, unitId: left.unitId, occupied: left.occupied } : { ...p });
}

// Direction-specific assets only. A missing back is never faked by flipping a front.
export const DIRECTIONAL_BATTLE_SPRITES: Record<string, Partial<Record<BattleFacing, string>>> = {
  'ly-cong-uan': { back: '/assets/turnaround/nguoi_3_mat_sau.png', front: '/assets/cropped/cutout_ly_cong_uan.png' },
  'dinh-bo-linh': { front: '/assets/cropped/cutout_dinh_bo_linh.png' },
  'mac-huyen-tu': { front: '/assets/combat/battle_mac_huyen_tu.png' },
  'lan-ong': { front: '/assets/combat/battle_thien_su.png' },
  'ba-trieu': { front: '/assets/cropped/cutout_ba_trieu.png' },
  'nguyen-du': { front: '/assets/cropped/cutout_nguyen_du.png' },
  'tran-nhan-tong': { front: '/assets/cropped/cutout_tran_nhan_tong.png' },
  'linh-lung-quan-chua': { front: '/assets/combat/battle_linh_lung.png' },
  'tuong-the-than': { front: '/assets/hoagioi/tuong_the_than.png' },
};
