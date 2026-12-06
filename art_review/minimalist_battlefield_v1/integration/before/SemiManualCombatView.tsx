import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bot,
  RotateCcw,
  Shield,
  Sparkles,
  Check,
  SkipForward,
  Trophy,
  RefreshCw,
  Crosshair,
  Layers,
} from 'lucide-react';
import {
  Retainer,
  FormationSlot,
  CombatUnit,
  FloatingCombatText,
  Skill,
  FactionType,
  BattleAnimState,
} from '../types/game';
import { calculateRetainerStats } from '../data/mockData';
import { getCharacterAsset } from './CharacterSprite';
import {
  FACTION_CONFIG,
  HOA_GIOI_STAGES,
  PROTOTYPE_PLAYER_ROSTER,
  TUONG_THE_THAN_SKILLS,
  getBattleSpriteSpec,
  getRetainerFaction,
} from '../data/hoaHonLucFactions';
import { BattleCharacterPuppet } from './BattleCharacterPuppet';
import { InkSkillVfxLayer } from './InkSkillVfxLayer';
import { soundManager } from '../utils/soundManager';

interface SemiManualCombatViewProps {
  retainers: Retainer[];
  formationSlots: FormationSlot[];
  onExitCombat: (victory?: boolean) => void;
}

/**
 * HỌA HỒN LỤC — CHIẾN TRƯỜNG HỌA GIỚI (VISUAL POLISH BEFORE PHASE 3)
 * - Chuẩn hóa tỷ lệ cơ thể 2D & hòa sắc Thủy Mặc Màu Khoáng đồng bộ
 * - Phân lớp chiều sâu 5 tầng (Núi mực & thác sương -> Đình cầu Blender -> Sân đá -> 2D Puppet -> Tiền cảnh trúc & đèn đá)
 * - Battle HUD tối giản chống chồng lấn: thanh HP gọn thường trực, nhãn tên & trạng thái hiện tinh tế khi chọn/hover/đến lượt
 */
export const SemiManualCombatView: React.FC<SemiManualCombatViewProps> = ({
  retainers,
  formationSlots,
  onExitCombat,
}) => {
  const [usePrototypePreset, setUsePrototypePreset] = useState<boolean>(true);
  const stage = HOA_GIOI_STAGES[0];

  const buildBattleUnits = (prototypeMode: boolean): CombatUnit[] => {
    const playerUnits: CombatUnit[] = [];

    if (prototypeMode) {
      PROTOTYPE_PLAYER_ROSTER.forEach((entry, idx) => {
        const r = retainers.find((item) => item.id === entry.retainerId) || retainers[idx];
        if (!r) return;
        const stats = calculateRetainerStats(r);
        playerUnits.push({
          unitId: `ally-${r.id}`,
          retainerId: r.id,
          name: r.name,
          title: r.title,
          isEnemy: false,
          isMainCharacter: false,
          isAceSlot: true,
          isSummon: false,
          faction: entry.faction,
          formationRoleLabel: entry.positionLabel,
          gridIndex: idx + 1,
          element: r.element,
          rarity: r.rarity,
          maxHp: stats.hp,
          hp: stats.hp,
          maxRage: 100,
          rage: idx === 0 || idx === 1 ? 100 : 75,
          atk: stats.atk,
          def: stats.def,
          spd: stats.spd + (entry.faction === 'mai-sac' ? 25 : entry.faction === 'to-tam' ? 15 : 0),
          crit: stats.crit,
          themeColor: FACTION_CONFIG[entry.faction].primaryColor,
          accentColor: FACTION_CONFIG[entry.faction].secondaryColor,
          weaponLabel: r.weaponLabel,
          skills: r.skills.map((s) => ({ ...s, currentCooldown: 0 })),
          buffs:
            entry.faction === 'dieu-khac'
              ? [{ id: `init-carve-${r.id}`, type: 'shield', name: 'Liên Kết Tượng', turnsLeft: 3 }]
              : entry.faction === 'thao-moc'
              ? [{ id: `init-herb-${r.id}`, type: 'heal-lotus', name: 'Hương Thảo', turnsLeft: 2 }]
              : [],
          isDead: false,
        });
      });
    } else {
      formationSlots.forEach((slot) => {
        if (!slot.retainerId || playerUnits.length >= 4) return;
        const r = retainers.find((item) => item.id === slot.retainerId);
        if (!r) return;
        const stats = calculateRetainerStats(r);
        const faction = getRetainerFaction(r);
        playerUnits.push({
          unitId: `ally-${r.id}`,
          retainerId: r.id,
          name: r.name,
          title: r.title,
          isEnemy: false,
          isMainCharacter: !!r.isMainCharacter,
          isAceSlot: true,
          isSummon: false,
          faction,
          formationRoleLabel: `0${playerUnits.length + 2} • ${FACTION_CONFIG[faction].name}`,
          gridIndex: playerUnits.length + 1,
          element: r.element,
          rarity: r.rarity,
          maxHp: stats.hp,
          hp: stats.hp,
          maxRage: 100,
          rage: 75,
          atk: stats.atk,
          def: stats.def,
          spd: stats.spd,
          crit: stats.crit,
          themeColor: FACTION_CONFIG[faction].primaryColor,
          accentColor: FACTION_CONFIG[faction].secondaryColor,
          weaponLabel: r.weaponLabel,
          skills: r.skills.map((s) => ({ ...s, currentCooldown: 0 })),
          buffs: [],
          isDead: false,
        });
      });
    }

    // 01. Tượng Thế Thân — Đơn vị triệu hồi tuyến đầu của phe Điêu Khắc
    const summoner = playerUnits.find((u) => u.faction === 'dieu-khac') || playerUnits[0];
    if (summoner) {
      const statueUnit: CombatUnit = {
        unitId: 'ally-tuong-the-than',
        retainerId: 'tuong-the-than',
        name: 'Tượng Thế Thân',
        title: `Triệu Hồi • ${summoner.name}`,
        isEnemy: false,
        isMainCharacter: false,
        isAceSlot: true,
        isSummon: true,
        summonerUnitId: summoner.unitId,
        faction: 'dieu-khac',
        formationRoleLabel: '01 • Triệu Hồi Tuyến Đầu',
        gridIndex: 0,
        element: 'Thổ',
        rarity: 'UR',
        maxHp: Math.round(summoner.maxHp * 1.15),
        hp: Math.round(summoner.maxHp * 1.15),
        maxRage: 100,
        rage: 50,
        atk: Math.round(summoner.atk * 0.72),
        def: Math.round(summoner.def * 1.35),
        spd: Math.max(240, summoner.spd - 18),
        crit: 220,
        themeColor: '#607D77',
        accentColor: '#B49A65',
        weaponLabel: 'Bia Đá Khoáng Thạch',
        skills: TUONG_THE_THAN_SKILLS.map((s) => ({ ...s, currentCooldown: 0 })),
        buffs: [{ id: 'init-ttt-guard', type: 'shield', name: 'Hộ Đội -40%', turnsLeft: 9 }],
        isDead: false,
      };
      playerUnits.unshift(statueUnit);
    }

    const coreAllies = playerUnits.filter((u) => !u.isSummon);
    const avgHp = Math.round(
      coreAllies.reduce((s, u) => s + u.maxHp, 0) / Math.max(1, coreAllies.length)
    );
    const avgAtk = Math.round(
      coreAllies.reduce((s, u) => s + u.atk, 0) / Math.max(1, coreAllies.length)
    );
    const avgDef = Math.round(
      coreAllies.reduce((s, u) => s + u.def, 0) / Math.max(1, coreAllies.length)
    );
    const avgSpd = Math.round(
      coreAllies.reduce((s, u) => s + u.spd, 0) / Math.max(1, coreAllies.length)
    );

    const enemyUnits: CombatUnit[] = stage.enemies.map((eCfg, idx) => {
      const baseR = retainers.find((r) => r.id === eCfg.retainerId) || retainers[0];
      const sc = eCfg.statScale ?? 0.95;
      return {
        unitId: `enemy-${baseR.id}-${idx}`,
        retainerId: baseR.id,
        name: baseR.name,
        title: baseR.title,
        isEnemy: true,
        isMainCharacter: false,
        isAceSlot: false,
        isSummon: false,
        faction: eCfg.faction,
        formationRoleLabel: eCfg.positionLabel,
        gridIndex: idx,
        element: baseR.element,
        rarity: baseR.rarity,
        maxHp: Math.round(avgHp * sc * 1.05),
        hp: Math.round(avgHp * sc * 1.05),
        maxRage: 100,
        rage: idx < 2 ? 75 : 50,
        atk: Math.round(avgAtk * sc),
        def: Math.round(avgDef * sc),
        spd: Math.max(220, avgSpd - 8 - idx * 7),
        crit: 360,
        themeColor: FACTION_CONFIG[eCfg.faction].primaryColor,
        accentColor: FACTION_CONFIG[eCfg.faction].secondaryColor,
        weaponLabel: baseR.weaponLabel,
        skills: baseR.skills.map((s) => ({ ...s, currentCooldown: 0 })),
        buffs:
          eCfg.faction === 'dieu-khac'
            ? [{ id: `e-carve-${idx}`, type: 'shield', name: 'Thạch Giáp', turnsLeft: 2 }]
            : [],
        isDead: false,
      };
    });

    return [...playerUnits, ...enemyUnits];
  };

  const [units, setUnits] = useState<CombatUnit[]>(() => buildBattleUnits(true));
  const [roundNumber, setRoundNumber] = useState<number>(1);
  const [activeUnitId, setActiveUnitId] = useState<string | null>(null);
  const [selectedSkillId, setSelectedSkillId] = useState<string | null>(null);
  const [selectedTargetId, setSelectedTargetId] = useState<string | null>(null);
  const [hoveredUnitId, setHoveredUnitId] = useState<string | null>(null);
  const [isAutoMode, setIsAutoMode] = useState<boolean>(false);
  const [isBusyAnimating, setIsBusyAnimating] = useState<boolean>(false);
  const [showOpeningScroll, setShowOpeningScroll] = useState<boolean>(true);
  const [battleOutcome, setBattleOutcome] = useState<'victory' | 'defeat' | null>(null);
  const [combatLogText, setCombatLogText] = useState<string>(
    'Họa Giới đã khai mở — Chọn kỹ năng và mục tiêu để thi triển.'
  );

  const [parallax, setParallax] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [unitAnimStates, setUnitAnimStates] = useState<Record<string, BattleAnimState>>({});
  const [floatingTexts, setFloatingTexts] = useState<FloatingCombatText[]>([]);
  const [activeVfx, setActiveVfx] = useState<{
    attackerId: string;
    targetIds: string[];
    faction: FactionType;
    isUltimate: boolean;
    isHealOrSupport: boolean;
  } | null>(null);

  const turnOrderCursorRef = useRef<number>(0);

  const resetBattle = (nextPrototypeMode: boolean) => {
    const fresh = buildBattleUnits(nextPrototypeMode);
    setUsePrototypePreset(nextPrototypeMode);
    setUnits(fresh);
    setRoundNumber(1);
    setBattleOutcome(null);
    setSelectedSkillId(null);
    setIsBusyAnimating(false);
    setUnitAnimStates({});
    setActiveVfx(null);
    setFloatingTexts([]);
    turnOrderCursorRef.current = 0;

    const firstAlly =
      fresh.find((u) => u.retainerId === 'ba-trieu') ||
      fresh.find((u) => !u.isEnemy && !u.isSummon) ||
      fresh[0];
    const firstEnemy = fresh.find((u) => u.isEnemy) || null;
    setActiveUnitId(firstAlly?.unitId || null);
    setSelectedTargetId(firstEnemy?.unitId || null);
    setCombatLogText(
      `Đã lập trận [${stage.name}] — Lượt đầu thuộc về ${firstAlly?.name || 'Phe Ta'}.`
    );
  };

  useEffect(() => {
    const firstAlly =
      units.find((u) => u.retainerId === 'ba-trieu') ||
      units.find((u) => !u.isEnemy && !u.isSummon) ||
      units[0];
    const firstEnemy = units.find((u) => u.isEnemy) || null;
    setSelectedTargetId(firstEnemy?.unitId || null);

    const t = setTimeout(() => {
      setShowOpeningScroll(false);
      setActiveUnitId(firstAlly?.unitId || null);
    }, 1250);
    return () => clearTimeout(t);
  }, []);

  const turnOrderQueue = useMemo(() => {
    const alive = units.filter((u) => !u.isDead).sort((a, b) => b.spd - a.spd);
    if (!activeUnitId || alive.length === 0) return alive;
    const idx = alive.findIndex((u) => u.unitId === activeUnitId);
    if (idx === -1) return alive;
    return [...alive.slice(idx), ...alive.slice(0, idx)];
  }, [units, activeUnitId]);

  const activeUnit = useMemo(
    () => units.find((u) => u.unitId === activeUnitId) || null,
    [units, activeUnitId]
  );

  const selectedSkill = useMemo(() => {
    if (!activeUnit || !selectedSkillId) return null;
    return activeUnit.skills.find((s) => s.id === selectedSkillId) || null;
  }, [activeUnit, selectedSkillId]);

  const selectedTargetUnit = useMemo(() => {
    const found = units.find((u) => u.unitId === selectedTargetId && !u.isDead);
    if (found) return found;
    return units.find((u) => u.isEnemy && !u.isDead) || units.find((u) => !u.isDead) || null;
  }, [units, selectedTargetId]);

  const isPlayerManualTurn = Boolean(
    activeUnit && !activeUnit.isEnemy && !activeUnit.isDead && !isAutoMode && !battleOutcome
  );

  useEffect(() => {
    if (!activeUnit || activeUnit.isEnemy || activeUnit.isDead) {
      setSelectedSkillId(null);
      return;
    }
    const usable =
      activeUnit.skills.find((s) => {
        const cd = s.currentCooldown || 0;
        const cost = s.rageCost || 0;
        return cd === 0 && activeUnit.rage >= cost;
      }) || activeUnit.skills[activeUnit.skills.length - 1];
    setSelectedSkillId(usable?.id || null);

    if (usable) {
      const wantsAlly =
        usable.targetType === 'all-allies' ||
        usable.targetType === 'single-ally' ||
        usable.targetType === 'self';
      if (wantsAlly) {
        const lowestAlly = units
          .filter((u) => !u.isEnemy && !u.isDead)
          .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
        if (lowestAlly) setSelectedTargetId(lowestAlly.unitId);
      } else {
        const currentTarget = units.find((u) => u.unitId === selectedTargetId && u.isEnemy && !u.isDead);
        if (!currentTarget) {
          const firstAliveEnemy = units.find((u) => u.isEnemy && !u.isDead);
          if (firstAliveEnemy) setSelectedTargetId(firstAliveEnemy.unitId);
        }
      }
    }
  }, [activeUnitId]);

  const spawnFloatingText = (
    unitId: string,
    text: string,
    kind: FloatingCombatText['kind'],
    subText?: string
  ) => {
    const id = `${Date.now()}-${Math.random()}`;
    setFloatingTexts((prev) => [...prev, { id, unitId, text, subText, kind }]);
    setTimeout(() => {
      setFloatingTexts((prev) => prev.filter((item) => item.id !== id));
    }, 1250);
  };

  const advanceTurn = (currentUnits: CombatUnit[]) => {
    const aliveCoreAllies = currentUnits.filter((u) => !u.isEnemy && !u.isSummon && !u.isDead);
    const aliveEnemies = currentUnits.filter((u) => u.isEnemy && !u.isDead);

    if (aliveEnemies.length === 0) {
      setBattleOutcome('victory');
      setIsBusyAnimating(false);
      return;
    }
    if (aliveCoreAllies.length === 0) {
      setBattleOutcome('defeat');
      setIsBusyAnimating(false);
      return;
    }

    const aliveSorted = currentUnits.filter((u) => !u.isDead).sort((a, b) => b.spd - a.spd);
    turnOrderCursorRef.current = (turnOrderCursorRef.current + 1) % aliveSorted.length;
    if (turnOrderCursorRef.current === 0) {
      setRoundNumber((r) => r + 1);
    }

    const nextUnit = aliveSorted[turnOrderCursorRef.current];
    setActiveUnitId(nextUnit.unitId);
    setIsBusyAnimating(false);
  };

  const executeSkillAction = (attacker: CombatUnit, skill: Skill, primaryTarget: CombatUnit) => {
    if (isBusyAnimating || battleOutcome) return;
    setIsBusyAnimating(true);
    soundManager.playSfx('skill');

    const attackerFaction: FactionType = attacker.faction || 'mai-sac';
    const isUltimate = skill.type === 'Tuyệt Kỹ Nộ';
    const isHealOrSupport =
      skill.effectType === 'heal' ||
      skill.effectType === 'shield' ||
      skill.targetType === 'all-allies' ||
      skill.targetType === 'self';

    let targets: CombatUnit[] = [];
    if (skill.targetType === 'all-enemies') {
      targets = units.filter((u) => u.isEnemy !== attacker.isEnemy && !u.isDead);
    } else if (skill.targetType === 'all-allies') {
      targets = units.filter((u) => u.isEnemy === attacker.isEnemy && !u.isDead);
    } else if (skill.targetType === 'self') {
      targets = [attacker];
    } else {
      targets = [primaryTarget];
    }

    setCombatLogText(
      `[${FACTION_CONFIG[attackerFaction].name}] ${attacker.name} thi triển «${skill.name}»`
    );

    const castAnim: BattleAnimState =
      skill.type === 'Đánh Thường' || skill.type === 'Thiên Phú' ? 'attack' : 'skill';
    setUnitAnimStates((prev) => ({ ...prev, [attacker.unitId]: castAnim }));

    setTimeout(() => {
      setActiveVfx({
        attackerId: attacker.unitId,
        targetIds: targets.map((t) => t.unitId),
        faction: attackerFaction,
        isUltimate,
        isHealOrSupport,
      });

      if (!isHealOrSupport) {
        setUnitAnimStates((prev) => {
          const next = { ...prev };
          targets.forEach((t) => {
            if (!t.isDead) next[t.unitId] = 'hit';
          });
          return next;
        });
      }

      setUnits((prevUnits) => {
        const nextUnits = prevUnits.map((u) => ({
          ...u,
          skills: u.skills.map((s) => ({ ...s })),
          buffs: u.buffs.map((b) => ({ ...b })),
        }));

        const att = nextUnits.find((u) => u.unitId === attacker.unitId);
        if (!att) return prevUnits;

        att.skills.forEach((s) => {
          if (s.currentCooldown && s.currentCooldown > 0) {
            s.currentCooldown = Math.max(0, s.currentCooldown - 1);
          }
          if (s.id === skill.id && skill.cooldown > 0) {
            s.currentCooldown = skill.cooldown;
          }
        });

        if (skill.rageCost && skill.rageCost > 0) {
          att.rage = Math.max(0, att.rage - skill.rageCost);
        } else {
          att.rage = Math.min(att.maxRage, att.rage + 25);
        }

        const livingStatue = nextUnits.find((u) => u.isSummon && !u.isEnemy && !u.isDead);

        targets.forEach((tInfo) => {
          const target = nextUnits.find((u) => u.unitId === tInfo.unitId);
          if (!target || target.isDead) return;

          if (skill.effectType === 'heal') {
            const healAmount = Math.round(att.atk * skill.multiplier * (0.95 + Math.random() * 0.1));
            target.hp = Math.min(target.maxHp, target.hp + healAmount);
            spawnFloatingText(target.unitId, `+${healAmount}`, 'heal', 'Hồi Sinh');
            if (!target.buffs.some((b) => b.type === 'heal-lotus')) {
              target.buffs.push({
                id: `herb-${Date.now()}-${Math.random()}`,
                type: 'heal-lotus',
                name: 'Linh Thảo',
                turnsLeft: 2,
              });
            }
          } else if (skill.effectType === 'shield') {
            const shieldBoost = Math.round(att.atk * 0.65);
            target.hp = Math.min(target.maxHp, target.hp + shieldBoost);
            spawnFloatingText(
              target.unitId,
              `+${shieldBoost}`,
              'heal',
              skill.effectLabel || 'Hộ Ấn'
            );
            if (!target.buffs.some((b) => b.type === 'shield')) {
              target.buffs.push({
                id: `shd-${Date.now()}-${Math.random()}`,
                type: 'shield',
                name: skill.effectLabel || 'Hộ Ấn',
                turnsLeft: 2,
              });
            }
          } else {
            const critChance = attackerFaction === 'mai-sac' ? 0.52 : 0.28;
            const isCrit = Math.random() < critChance || isUltimate;
            const rawDmg = Math.max(
              380,
              (att.atk * skill.multiplier - target.def * 0.34) * (isCrit ? 1.55 : 1.0)
            );
            let finalDmg = Math.round(rawDmg * (0.94 + Math.random() * 0.12));

            if (!target.isEnemy && !target.isSummon && livingStatue && !livingStatue.isDead) {
              const absorbed = Math.round(finalDmg * 0.4);
              finalDmg = Math.max(120, finalDmg - absorbed);
              livingStatue.hp = Math.max(0, livingStatue.hp - absorbed);
              spawnFloatingText(livingStatue.unitId, `-${absorbed}`, 'buff', 'Chắn Đòn');
              if (livingStatue.hp <= 0) {
                livingStatue.isDead = true;
                livingStatue.buffs = [];
              }
            }

            target.hp = Math.max(0, target.hp - finalDmg);
            target.rage = Math.min(target.maxRage, target.rage + 15);

            spawnFloatingText(
              target.unitId,
              `-${finalDmg}`,
              isCrit ? 'crit' : 'damage',
              isCrit ? 'Bạo Kích' : undefined
            );

            if (skill.effectType === 'drain-rage') {
              target.rage = Math.max(0, target.rage - 25);
              setTimeout(() => spawnFloatingText(target.unitId, '-25 Linh', 'rage'), 180);
            }

            if (
              (skill.effectType === 'stun' || attackerFaction === 'to-tam') &&
              Math.random() < (skill.effectType === 'stun' ? 0.85 : 0.35) &&
              target.hp > 0
            ) {
              if (!target.buffs.some((b) => b.type === 'stun')) {
                target.buffs.push({
                  id: `bind-${Date.now()}-${Math.random()}`,
                  type: 'stun',
                  name: attackerFaction === 'to-tam' ? 'Trói Tơ' : 'Trấn Áp',
                  turnsLeft: 1,
                });
                setTimeout(() => {
                  spawnFloatingText(
                    target.unitId,
                    attackerFaction === 'to-tam' ? 'Trói Buộc' : 'Choáng',
                    'control'
                  );
                }, 200);
              }
            }

            if (target.hp <= 0) {
              target.isDead = true;
              target.buffs = [];
            }
          }
        });

        const dieuKhacMaster = nextUnits.find(
          (u) => !u.isEnemy && !u.isSummon && u.faction === 'dieu-khac'
        );
        if (dieuKhacMaster?.isDead && livingStatue && !livingStatue.isDead) {
          livingStatue.hp = 0;
          livingStatue.isDead = true;
          spawnFloatingText(livingStatue.unitId, 'Tượng Tan', 'control');
        }

        setTimeout(() => {
          setActiveVfx(null);
          setUnitAnimStates((prev) => {
            const clean: Record<string, BattleAnimState> = {};
            nextUnits.forEach((u) => {
              clean[u.unitId] = u.isDead ? 'defeat' : 'idle';
            });
            return { ...prev, ...clean };
          });
          advanceTurn(nextUnits);
        }, 520);

        return nextUnits;
      });
    }, 220);
  };

  const handleEndTurnGuard = () => {
    if (!activeUnit || !isPlayerManualTurn || isBusyAnimating) return;
    setIsBusyAnimating(true);
    setCombatLogText(`${activeUnit.name} thu thế điều tức (+25 Linh Lực).`);
    spawnFloatingText(activeUnit.unitId, '+25 Linh', 'buff', 'Điều Tức');

    setUnits((prev) => {
      const next = prev.map((u) =>
        u.unitId === activeUnit.unitId
          ? { ...u, rage: Math.min(u.maxRage, u.rage + 25) }
          : u
      );
      setTimeout(() => advanceTurn(next), 380);
      return next;
    });
  };

  const handleConfirmSkillAction = () => {
    if (!activeUnit || !selectedSkill || !isPlayerManualTurn || isBusyAnimating) return;
    const onCd = (selectedSkill.currentCooldown || 0) > 0;
    const noRage = (selectedSkill.rageCost || 0) > activeUnit.rage;
    if (onCd || noRage) return;

    const wantsAlly =
      selectedSkill.targetType === 'all-allies' ||
      selectedSkill.targetType === 'single-ally' ||
      selectedSkill.targetType === 'self';

    let target = selectedTargetUnit;
    if (!target || target.isDead || (wantsAlly && target.isEnemy) || (!wantsAlly && !target.isEnemy)) {
      target = wantsAlly
        ? units.find((u) => !u.isEnemy && !u.isDead) || activeUnit
        : units.find((u) => u.isEnemy && !u.isDead) || null;
    }

    if (target) {
      executeSkillAction(activeUnit, selectedSkill, target);
    }
  };

  useEffect(() => {
    if (showOpeningScroll || !activeUnit || battleOutcome || isBusyAnimating) return;

    const stunBuff = activeUnit.buffs.find((b) => b.type === 'stun');
    if (stunBuff) {
      setIsBusyAnimating(true);
      setCombatLogText(`${activeUnit.name} đang chịu [${stunBuff.name}], bỏ qua lượt.`);
      spawnFloatingText(activeUnit.unitId, stunBuff.name, 'control');
      const st = setTimeout(() => {
        setUnits((prev) => {
          const next = prev.map((u) =>
            u.unitId === activeUnit.unitId
              ? { ...u, buffs: u.buffs.filter((b) => b.type !== 'stun') }
              : u
          );
          setTimeout(() => advanceTurn(next), 180);
          return next;
        });
      }, 880);
      return () => clearTimeout(st);
    }

    if (activeUnit.isEnemy || isAutoMode) {
      const aiTimer = setTimeout(() => {
        const usable = activeUnit.skills.filter((s) => {
          if (s.currentCooldown && s.currentCooldown > 0) return false;
          if (s.rageCost && activeUnit.rage < s.rageCost) return false;
          return true;
        });
        const chosenSkill = usable[0] || activeUnit.skills[activeUnit.skills.length - 1];
        const wantsAlly =
          chosenSkill.effectType === 'heal' ||
          chosenSkill.effectType === 'shield' ||
          chosenSkill.targetType === 'all-allies' ||
          chosenSkill.targetType === 'self';

        const allies = units.filter((u) => u.isEnemy === activeUnit.isEnemy && !u.isDead);
        const foes = units.filter((u) => u.isEnemy !== activeUnit.isEnemy && !u.isDead);
        const target = wantsAlly
          ? allies.sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0] || activeUnit
          : foes[Math.floor(Math.random() * foes.length)] || foes[0];

        if (target) {
          executeSkillAction(activeUnit, chosenSkill, target);
        }
      }, 720);
      return () => clearTimeout(aiTimer);
    }
  }, [activeUnitId, showOpeningScroll, isAutoMode, battleOutcome, isBusyAnimating]);

  const handleUnitClick = (clicked: CombatUnit) => {
    if (clicked.isDead) return;
    setSelectedTargetId(clicked.unitId);

    if (isPlayerManualTurn && selectedSkill && !isBusyAnimating) {
      const wantsAlly =
        selectedSkill.targetType === 'all-allies' ||
        selectedSkill.targetType === 'single-ally' ||
        selectedSkill.targetType === 'self';
      const validDirectCast = (wantsAlly && !clicked.isEnemy) || (!wantsAlly && clicked.isEnemy);
      if (validDirectCast && selectedTargetId === clicked.unitId) {
        executeSkillAction(activeUnit!, selectedSkill, clicked);
      }
    }
  };

  const playerUnits = units.filter((u) => !u.isEnemy);
  const enemyUnits = units.filter((u) => u.isEnemy);

  // Carefully calibrated 2.5D staggered coordinates — ZERO character or wing overlap across 1280px–1920px!
  const playerCoords = [
    { left: '37.5%', top: '42%', scale: 0.96, z: 26 }, // 01. Tượng Thế Thân (Frontline Summon)
    { left: '21.5%', top: '26%', scale: 0.94, z: 21 }, // 02. Điêu Khắc (Linh Lung - wide wings clear!)
    { left: '25.5%', top: '50%', scale: 1.03, z: 29 }, // 03. Mài Sắc (Triệu Thị Trinh)
    { left: '6.5%', top: '31%', scale: 0.92, z: 19 },  // 04. Tơ Tằm (Nguyễn Du)
    { left: '10.0%', top: '53%', scale: 1.0, z: 27 },  // 05. Thảo Mộc (Trần Nhân Tông)
  ];

  const enemyCoords = [
    { left: '56.0%', top: '25%', scale: 0.88, z: 18 }, // Địch 01 (Điêu Khắc - Đinh Bộ Lĩnh)
    { left: '61.5%', top: '46%', scale: 0.94, z: 24 }, // Địch 02 (Mài Sắc - Mặc Huyền Tử)
    { left: '74.5%', top: '22%', scale: 0.85, z: 16 }, // Địch 03 (Tơ Tằm - Lý Công Uẩn)
    { left: '80.5%', top: '42%', scale: 0.91, z: 22 }, // Địch 04 (Thảo Mộc - Hải Thượng Lãn Ông)
  ];

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setParallax({ x: nx * 14, y: ny * 7 });
  };

  // Show contextual tether highlight when Linh Lung or Tượng Thế Thân is active/selected/hovered
  const statueUnit = playerUnits.find((u) => u.isSummon && !u.isDead);
  const summonerUnit = playerUnits.find((u) => !u.isSummon && u.faction === 'dieu-khac' && !u.isDead);
  const highlightTether = Boolean(
    statueUnit &&
      summonerUnit &&
      (activeUnitId === statueUnit.unitId ||
        activeUnitId === summonerUnit.unitId ||
        selectedTargetId === statueUnit.unitId ||
        selectedTargetId === summonerUnit.unitId ||
        hoveredUnitId === statueUnit.unitId ||
        hoveredUnitId === summonerUnit.unitId)
  );

  // Reusable clean unit renderer (Persistent minimal HP bar + Contextual hover/selected/active nameplate)
  const renderCombatUnit = (
    unit: CombatUnit,
    coord: { left: string; top: string; scale: number; z: number },
    idx: number
  ) => {
    const faction = unit.faction || 'mai-sac';
    const fMeta = FACTION_CONFIG[faction];
    const fallbackAsset = getCharacterAsset(unit.retainerId);
    const spriteSpec = getBattleSpriteSpec(unit.retainerId, fallbackAsset.cutout, fallbackAsset.head);

    const isActive = activeUnitId === unit.unitId;
    const isSelected = selectedTargetUnit?.unitId === unit.unitId;
    const isHovered = hoveredUnitId === unit.unitId;
    const showDetailedPlate = isActive || isSelected || isHovered;
    const isHitByVfx = activeVfx?.targetIds.includes(unit.unitId);
    const unitFloating = floatingTexts.filter((f) => f.unitId === unit.unitId);
    const animState: BattleAnimState = unit.isDead
      ? 'defeat'
      : unitAnimStates[unit.unitId] || 'idle';

    const shouldFlipLeft = unit.isEnemy
      ? spriteSpec.defaultFacing === 'right'
      : spriteSpec.defaultFacing === 'left';

    return (
      <div
        key={unit.unitId}
        data-unit-id={unit.unitId}
        onClick={() => handleUnitClick(unit)}
        onMouseEnter={() => setHoveredUnitId(unit.unitId)}
        onMouseLeave={() => setHoveredUnitId((cur) => (cur === unit.unitId ? null : cur))}
        style={{
          left: coord.left,
          top: coord.top,
          zIndex: isHovered || isActive ? 36 : isSelected ? 33 : coord.z,
        }}
        className="absolute flex flex-col items-center cursor-pointer group"
      >
        {/* CONTEXTUAL OVERHEAD LABEL (Only expands on Active / Selected / Hover -> zero clutter!) */}
        <div className="h-7 flex flex-col items-center justify-end mb-0.5 z-30 pointer-events-none">
          <AnimatePresence>
            {showDetailedPlate && !unit.isDead && (
              <motion.div
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 4 }}
                transition={{ duration: 0.16 }}
                className="flex items-center gap-1 px-2 py-0.5 rounded-sm border shadow-sm whitespace-nowrap"
                style={{
                  backgroundColor: '#E9E0CC',
                  borderColor: isSelected && unit.isEnemy ? '#A33A32' : isActive ? '#A33A32' : '#675A4C',
                }}
              >
                {isSelected && unit.isEnemy && (
                  <Crosshair className="w-3 h-3 text-[#A33A32] shrink-0" />
                )}
                <span
                  className="px-1 rounded-sm text-[8px] font-serif font-black text-[#E9E0CC]"
                  style={{ backgroundColor: unit.isSummon ? '#607D77' : fMeta.primaryColor }}
                >
                  {unit.isSummon ? 'Tượng' : fMeta.sealChar}
                </span>
                <span className="text-[11px] font-serif font-extrabold text-[#242521]">
                  {unit.name}
                </span>
                {unit.buffs.length > 0 && (
                  <span className="text-[9px] font-bold text-[#607D77] pl-1 border-l border-[#675A4C]/40">
                    {unit.buffs[0].name}
                  </span>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* 2D HAND-DRAWN 2.5D PUPPET */}
        <div className="relative">
          <BattleCharacterPuppet
            spriteSrc={spriteSpec.battleSprite}
            name={unit.name}
            faction={faction}
            animState={animState}
            facingLeft={shouldFlipLeft}
            isEnemy={unit.isEnemy}
            isActiveTurn={isActive}
            isSelectedTarget={isSelected}
            isSummon={unit.isSummon}
            scaleFactor={(spriteSpec.scaleFactor || 1) * coord.scale}
            inkGradeFilter={spriteSpec.inkGradeFilter}
            animSeed={idx + (unit.isEnemy ? 3 : 0)}
          />

          {/* Mineral Ink-Wash VFX Overlay */}
          {isHitByVfx && activeVfx && (
            <InkSkillVfxLayer
              faction={activeVfx.faction}
              isUltimate={activeVfx.isUltimate}
              isHealOrSupport={activeVfx.isHealOrSupport}
            />
          )}

          {/* Floating Calligraphy Damage / Heal / Control Numbers */}
          <AnimatePresence>
            {unitFloating.map((ft) => (
              <motion.div
                key={ft.id}
                initial={{ y: 6, opacity: 1, scale: 0.85 }}
                animate={{ y: -56, opacity: 0, scale: ft.kind === 'crit' ? 1.2 : 1.04 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 1.1 }}
                className="absolute -top-2 inset-x-0 flex flex-col items-center pointer-events-none z-50"
              >
                {ft.subText && (
                  <span
                    className="text-[9px] font-serif font-black uppercase px-1.5 py-0.2 rounded-sm bg-[#E9E0CC]/95 border border-[#675A4C]/50 whitespace-nowrap"
                    style={{
                      color:
                        ft.kind === 'heal'
                          ? '#607D77'
                          : ft.kind === 'buff'
                          ? '#675A4C'
                          : '#A33A32',
                    }}
                  >
                    {ft.subText}
                  </span>
                )}
                <span
                  className="font-serif font-black whitespace-nowrap drop-shadow-[0_1px_1px_rgba(233,224,204,0.95)]"
                  style={{
                    fontSize: ft.kind === 'crit' ? '24px' : '19px',
                    color:
                      ft.kind === 'heal'
                        ? '#4D7060'
                        : ft.kind === 'buff'
                        ? '#607D77'
                        : ft.kind === 'control'
                        ? '#4D3652'
                        : '#A33A32',
                  }}
                >
                  {ft.text}
                </span>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {/* PERSISTENT ULTRA-CLEAN UNDER-FOOT HP & ENERGY BAR (Zero overlap with heads!) */}
        {!unit.isDead && (
          <div className="mt-1 flex items-center gap-1 z-30 pointer-events-none">
            <span
              className="w-2 h-2 rounded-full border border-[#242521]/70 shrink-0"
              style={{ backgroundColor: unit.isSummon ? '#B49A65' : fMeta.primaryColor }}
            />
            <div className="w-20 bg-[#242521]/85 p-[1.5px] rounded-[2px] space-y-[1.5px] shadow-sm">
              <div className="h-[5px] bg-[#E9E0CC]/25 overflow-hidden">
                <div
                  className="h-full transition-all duration-300"
                  style={{
                    width: `${(unit.hp / unit.maxHp) * 100}%`,
                    backgroundColor: unit.isEnemy
                      ? '#A33A32'
                      : unit.isSummon
                      ? '#B49A65'
                      : '#607D77',
                  }}
                />
              </div>
              <div className="h-[2.5px] bg-[#E9E0CC]/20 overflow-hidden">
                <div
                  className="h-full transition-all duration-300"
                  style={{
                    width: `${(unit.rage / unit.maxRage) * 100}%`,
                    backgroundColor: '#C8B99B',
                  }}
                />
              </div>
            </div>
            {unit.buffs.some((b) => b.type === 'stun') && (
              <span className="w-2 h-2 rounded-full bg-[#A33A32] animate-pulse" />
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div
      onMouseMove={handleMouseMove}
      className="relative w-full h-full overflow-hidden select-none"
      style={{ backgroundColor: '#E9E0CC', color: '#242521' }}
    >
      {/* ================= SVG XUAN PAPER GRAIN FILTER ================= */}
      <svg width="0" height="0" className="absolute pointer-events-none" aria-hidden="true">
        <defs>
          <filter id="xuan-paper-grain">
            <feTurbulence type="fractalNoise" baseFrequency="0.62" numOctaves="3" stitchTiles="stitch" />
            <feColorMatrix
              type="matrix"
              values="0 0 0 0 0.42  0 0 0 0 0.36  0 0 0 0 0.28  0 0 0 0.08 0"
            />
          </filter>
        </defs>
      </svg>

      {/* ================= LAYER 1: XUAN PAPER SKY, SUNBEAM & LAYERED INK MOUNTAINS ================= */}
      <div
        className="absolute inset-0 pointer-events-none transition-transform duration-300 ease-out"
        style={{ transform: `translate3d(${-parallax.x * 0.35}px, ${-parallax.y * 0.3}px, 0) scale(1.03)` }}
      >
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, #ECE3D0 0%, #E4D8C1 34%, #D4C6AA 62%, #C7B798 100%)',
          }}
        />

        {/* Soft Warm Diagonal Xuan Light Wash from Upper-Right */}
        <div
          className="absolute inset-0 opacity-45"
          style={{
            background:
              'radial-gradient(ellipse at 72% 16%, rgba(250,244,228,0.85) 0%, rgba(233,224,204,0.2) 45%, transparent 72%)',
          }}
        />

        {/* Pale Moon/Sun Disc */}
        <div
          className="absolute top-[10%] left-[44%] w-24 h-24 rounded-full opacity-55"
          style={{
            background: 'radial-gradient(circle, #FAF5E8 0%, #E9E0CC 68%, transparent 100%)',
          }}
        />

        {/* 4-Tier Layered Mineral Ink Mountains + Distant Waterfall Mist Line + Pine Silhouettes */}
        <svg
          viewBox="0 0 1600 620"
          preserveAspectRatio="none"
          className="absolute top-[4%] inset-x-0 w-full h-[56%] opacity-85"
        >
          {/* Tier 1: Furthest Mist Blue Peaks */}
          <path
            d="M 0 350 Q 170 155, 360 250 T 760 185 T 1180 235 T 1600 140 L 1600 620 L 0 620 Z"
            fill="#8393A0"
            opacity="0.28"
          />
          {/* Tier 2: Mineral Green Mountain Ridge */}
          <path
            d="M 0 420 Q 220 250, 480 330 T 980 265 T 1400 320 L 1600 280 L 1600 620 L 0 620 Z"
            fill="#607D77"
            opacity="0.30"
          />
          {/* Delicate Ink Waterfall Mist ribbon descending between peaks */}
          <path
            d="M 762 248 Q 758 320, 766 400"
            fill="none"
            stroke="#F4EDE0"
            strokeWidth="5"
            strokeLinecap="round"
            opacity="0.65"
          />
          {/* Tier 3: Mid Ink-Wash Crags */}
          <path
            d="M 0 490 Q 140 370, 320 450 T 760 425 T 1240 440 T 1600 365 L 1600 620 L 0 620 Z"
            fill="#77766A"
            opacity="0.24"
          />
          {/* Subtle Hand-Painted Ink Pine Tufts on Left & Right Ridges */}
          <g fill="#242521" opacity="0.22">
            <path d="M 145 395 L 154 360 L 163 395 Z" />
            <path d="M 164 402 L 176 355 L 188 402 Z" />
            <path d="M 1390 365 L 1402 325 L 1414 365 Z" />
            <path d="M 1415 372 L 1425 340 L 1435 372 Z" />
          </g>
        </svg>
      </div>

      {/* ================= LAYER 2: BLENDER INK-WASH ARCHITECTURE (PAVILION & STONE ARCH BRIDGE) ================= */}
      <div
        className="absolute inset-x-0 top-[9%] h-[42%] pointer-events-none flex items-end justify-center transition-transform duration-300 ease-out"
        style={{ transform: `translate3d(${-parallax.x * 0.65}px, ${-parallax.y * 0.45}px, 0)` }}
      >
        <img
          src="/assets/hoagioi/prop_pavilion_bridge.png"
          alt="Thạch Kiều Yên Vũ"
          className="w-[82%] max-w-[1420px] h-full object-contain object-bottom opacity-80"
          style={{ filter: 'contrast(0.94) sepia(0.14)' }}
          draggable={false}
        />

        {/* Animated Mist-Water River Band with Subtle Ink Ripple Strokes */}
        <motion.div
          animate={{ x: [-16, 16, -16] }}
          transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute bottom-0 inset-x-[-8%] h-20 opacity-75 flex flex-col justify-center items-center gap-2"
          style={{
            background:
              'linear-gradient(180deg, rgba(131,147,160,0.28) 0%, rgba(233,224,204,0.88) 64%, rgba(214,200,171,0.96) 100%)',
          }}
        >
          <div className="w-64 h-[1.5px] bg-[#607D77]/30 rounded-full" />
          <div className="w-96 h-[1px] bg-[#8393A0]/35 rounded-full translate-x-12" />
        </motion.div>
      </div>

      {/* ================= LAYER 3: ANCIENT XUAN STONE COURTYARD FLOOR (CALM HIGH-CONTRAST STAGE) ================= */}
      <div
        className="absolute inset-x-0 bottom-0 top-[37%] pointer-events-none"
        style={{
          background:
            'linear-gradient(180deg, rgba(233,224,204,0.0) 0%, rgba(230,220,198,0.94) 16%, #DCD0B5 56%, #C8B99B 100%)',
        }}
      >
        {/* Subtle stone terrace joint lines — clean breathing space so fighters stand out clearly */}
        <svg viewBox="0 0 1600 600" preserveAspectRatio="none" className="w-full h-full opacity-30">
          <path d="M 0 88 Q 800 68, 1600 88" fill="none" stroke="#675A4C" strokeWidth="2" />
          <line x1="180" y1="590" x2="560" y2="95" stroke="#675A4C" strokeWidth="1" opacity="0.45" />
          <line x1="800" y1="590" x2="800" y2="85" stroke="#675A4C" strokeWidth="0.9" opacity="0.28" />
          <line x1="1420" y1="590" x2="1040" y2="95" stroke="#675A4C" strokeWidth="1" opacity="0.45" />
          {/* Subtle diagonal battle divide appears gently only during player's active turn */}
          {isPlayerManualTurn && (
            <path
              d="M 520 560 Q 800 320, 1080 105"
              fill="none"
              stroke="#242521"
              strokeWidth="1.6"
              strokeDasharray="10 14"
              opacity="0.35"
            />
          )}
        </svg>

        {/* Warm Xuan Paper Grain Texture */}
        <div
          className="absolute inset-0 opacity-70 mix-blend-multiply"
          style={{ filter: 'url(#xuan-paper-grain)', backgroundColor: '#E9E0CC' }}
        />
      </div>

      {/* ================= LAYER 5A: SOFT DRIFTING MIST & RESTRAINED FALLING LEAVES ================= */}
      <div className="absolute inset-0 pointer-events-none z-10 overflow-hidden">
        <motion.div
          animate={{ x: ['-3%', '4%', '-3%'] }}
          transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute top-[28%] -inset-x-20 h-24 opacity-45 blur-xl"
          style={{
            background:
              'radial-gradient(ellipse at 50% 50%, rgba(233,224,204,0.92) 0%, rgba(131,147,160,0.2) 60%, transparent 100%)',
          }}
        />
        {[0, 1, 2, 3, 4].map((idx) => (
          <motion.span
            key={idx}
            initial={{ x: `${14 + idx * 17}vw`, y: -24, rotate: 0, opacity: 0 }}
            animate={{
              x: [`${14 + idx * 17}vw`, `${8 + idx * 17}vw`, `${17 + idx * 17}vw`],
              y: ['0vh', '84vh'],
              rotate: [0, 170, 320],
              opacity: [0, 0.58, 0.58, 0],
            }}
            transition={{
              duration: 11 + idx * 1.4,
              repeat: Infinity,
              delay: idx * 1.8,
              ease: 'linear',
            }}
            className="absolute"
            style={{
              width: idx % 2 === 0 ? '12px' : '8px',
              height: idx % 2 === 0 ? '4.5px' : '6px',
              borderRadius: idx % 2 === 0 ? '90% 10% 90% 10%' : '65% 35% 65% 35%',
              backgroundColor: idx % 2 === 0 ? '#607D77' : '#C79795',
            }}
          />
        ))}
      </div>

      {/* ================= LAYER 4: 2D HAND-DRAWN COMBATANTS ================= */}
      <div className="relative z-20 w-full h-full">
        {/* Refined Carved Mineral Tether: Linh Lung (Điêu Khắc) -> Tượng Thế Thân (01) */}
        {statueUnit && summonerUnit && (
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="absolute inset-0 w-full h-full pointer-events-none z-15"
          >
            <motion.path
              d="M 27.5 41 Q 33.5 44, 41 53"
              fill="none"
              stroke={highlightTether ? '#607D77' : '#77766A'}
              strokeWidth={highlightTether ? '0.35' : '0.18'}
              strokeDasharray="1.0 1.0"
              animate={{
                opacity: highlightTether ? [0.55, 0.92, 0.55] : 0.28,
              }}
              transition={{ duration: 2.2, repeat: Infinity }}
            />
          </svg>
        )}

        {playerUnits.map((u, idx) => renderCombatUnit(u, playerCoords[idx % playerCoords.length], idx))}
        {enemyUnits.map((u, idx) => renderCombatUnit(u, enemyCoords[idx % enemyCoords.length], idx))}
      </div>

      {/* ================= LAYER 5B: FOREGROUND PARALLAX FRAMING (LANTERN LEFT + INK BAMBOO RIGHT) ================= */}
      <div
        className="absolute left-[-2.2%] bottom-[13%] w-36 h-56 pointer-events-none z-25 opacity-78 transition-transform duration-300 ease-out"
        style={{ transform: `translate3d(${parallax.x * 1.1}px, ${parallax.y * 0.6}px, 0)` }}
      >
        <img
          src="/assets/hoagioi/prop_stone_lantern.png"
          alt="Đèn Đá Họa Giới"
          className="w-full h-full object-contain object-bottom"
          draggable={false}
        />
      </div>

      {/* Delicate Foreground Ink Bamboo Branch Framing Top-Right Corner */}
      <div
        className="absolute right-[-1%] top-[12%] w-52 h-48 pointer-events-none z-25 opacity-28 transition-transform duration-300 ease-out"
        style={{ transform: `translate3d(${parallax.x * 1.2}px, ${parallax.y * 0.7}px, 0)` }}
      >
        <svg viewBox="0 0 220 200" className="w-full h-full">
          <path d="M 220 12 Q 165 48, 128 86" fill="none" stroke="#242521" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M 176 42 Q 145 36, 118 46" fill="none" stroke="#242521" strokeWidth="2" strokeLinecap="round" />
          <path d="M 142 74 Q 112 96, 86 112" fill="none" stroke="#242521" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M 122 46 Q 98 34, 78 44 Q 98 52, 122 46 Z" fill="#242521" />
          <path d="M 142 54 Q 120 68, 102 74 Q 124 72, 142 54 Z" fill="#607D77" />
          <path d="M 96 106 Q 68 106, 52 122 Q 78 120, 96 106 Z" fill="#242521" />
          <path d="M 124 88 Q 108 112, 98 134 Q 118 118, 124 88 Z" fill="#242521" />
        </svg>
      </div>

      {/* ========================================================================
          POLISHED MINERAL INK-WASH BATTLE HUD (CLEAN, SPACIOUS, ZERO CLUTTER)
         ======================================================================== */}

      {/* TOP-LEFT: Compact Stage Seal & Round Counter */}
      <div className="absolute top-3 left-4 z-40 flex items-center gap-2">
        <div className="flex items-center bg-[#E9E0CC]/95 border border-[#242521]/85 rounded-sm shadow-sm overflow-hidden">
          <div className="px-2.5 py-1 bg-[#A33A32] text-[#E9E0CC] font-serif font-black text-center leading-tight">
            <div className="text-[8px] uppercase tracking-widest opacity-90">Hiệp</div>
            <div className="text-lg leading-none">{roundNumber}</div>
          </div>
          <div className="px-2.5 py-1">
            <div className="font-serif font-black text-xs text-[#242521] leading-tight">
              {stage.name}
            </div>
            <div className="text-[9px] font-medium text-[#675A4C]">Thủy Mặc Họa Giới</div>
          </div>
        </div>

        <button
          onClick={() => resetBattle(!usePrototypePreset)}
          className="px-2.5 py-1.5 rounded-sm bg-[#E9E0CC]/90 hover:bg-[#DFD2B8] border border-[#675A4C]/70 text-[#242521] text-[10px] font-bold flex items-center gap-1 shadow-sm"
          title="Chuyển giữa Đội Prototype 4 Phe và Đội Hình Đang Bố Trận"
        >
          <Layers className="w-3 h-3 text-[#607D77]" />
          <span>{usePrototypePreset ? 'Đội 4 Phe' : 'Đội Của Bạn'}</span>
        </button>

        <button
          onClick={() => resetBattle(usePrototypePreset)}
          className="p-1.5 rounded-sm bg-[#E9E0CC]/90 hover:bg-[#DFD2B8] border border-[#675A4C]/70 text-[#242521] shadow-sm"
          title="Đấu lại trận này"
        >
          <RefreshCw className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* TOP-CENTER (HUD #1): CLEAN TURN ORDER TIMELINE */}
      <div className="absolute top-3 left-1/2 -translate-x-1/2 z-40 flex flex-col items-center">
        <div className="bg-[#E9E0CC]/95 border border-[#242521]/85 rounded-sm px-3 py-1 shadow-sm flex items-center gap-2">
          <span className="text-[9px] font-serif font-black uppercase tracking-wider text-[#675A4C] pr-2 border-r border-[#675A4C]/35">
            Thứ Tự
          </span>
          <div className="flex items-center gap-1.5">
            {turnOrderQueue.slice(0, 7).map((u, i) => {
              const fac = u.faction || 'mai-sac';
              const fMeta = FACTION_CONFIG[fac];
              const fallback = getCharacterAsset(u.retainerId);
              const spec = getBattleSpriteSpec(u.retainerId, fallback.cutout, fallback.head);
              const isCurrent = i === 0;

              return (
                <button
                  key={u.unitId}
                  onClick={() => setSelectedTargetId(u.unitId)}
                  title={`${u.name} (${fMeta.name}) • Tốc độ ${u.spd}`}
                  className={`relative flex items-center justify-center rounded-full border-2 transition-all overflow-hidden ${
                    isCurrent ? 'w-9 h-9 scale-105 shadow' : 'w-7 h-7 opacity-85 hover:opacity-100'
                  }`}
                  style={{
                    borderColor: isCurrent ? '#A33A32' : u.isEnemy ? '#A33A32' : '#607D77',
                    backgroundColor: '#E9E0CC',
                  }}
                >
                  <img
                    src={spec.portrait}
                    alt={u.name}
                    className="w-full h-full object-cover object-top"
                    draggable={false}
                  />
                </button>
              );
            })}
          </div>
        </div>
        <div className="mt-1 px-2.5 py-0.5 rounded-sm bg-[#242521]/80 text-[#E9E0CC] text-[10px] font-medium">
          {combatLogText}
        </div>
      </div>

      {/* TOP-RIGHT (HUD #12): STREAMLINED SELECTED TARGET INSPECTOR + EXIT */}
      <div className="absolute top-3 right-4 z-40 flex items-start gap-2">
        {selectedTargetUnit && (() => {
          const fac = selectedTargetUnit.faction || 'mai-sac';
          const fMeta = FACTION_CONFIG[fac];
          const fallback = getCharacterAsset(selectedTargetUnit.retainerId);
          const spec = getBattleSpriteSpec(selectedTargetUnit.retainerId, fallback.cutout, fallback.head);
          const statueAlive = Boolean(statueUnit);

          return (
            <div className="bg-[#E9E0CC]/95 border border-[#242521]/85 rounded-sm px-2.5 py-1.5 shadow-sm w-60">
              <div className="flex items-center gap-2">
                <div
                  className="w-10 h-10 rounded-full border-2 overflow-hidden shrink-0 bg-[#E9E0CC]"
                  style={{ borderColor: selectedTargetUnit.isEnemy ? '#A33A32' : '#607D77' }}
                >
                  <img
                    src={spec.portrait}
                    alt={selectedTargetUnit.name}
                    className="w-full h-full object-cover object-top"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-serif font-black text-xs text-[#242521] truncate">
                      {selectedTargetUnit.name}
                    </span>
                    <span
                      className="px-1.5 py-0.2 rounded-sm text-[8px] font-bold text-[#E9E0CC] shrink-0"
                      style={{ backgroundColor: fMeta.primaryColor }}
                    >
                      {fMeta.name}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center justify-between text-[10px] font-bold text-[#242521]">
                    <span>
                      HP {selectedTargetUnit.hp.toLocaleString()}/{selectedTargetUnit.maxHp.toLocaleString()}
                    </span>
                    <span className="text-[#607D77]">Linh {selectedTargetUnit.rage}</span>
                  </div>
                  <div className="text-[9px] text-[#675A4C] truncate mt-0.5">
                    {!selectedTargetUnit.isEnemy && !selectedTargetUnit.isSummon && statueAlive
                      ? '🛡 Thế Thân chắn 40% sát thương'
                      : selectedTargetUnit.buffs.length > 0
                      ? selectedTargetUnit.buffs.map((b) => b.name).join(' • ')
                      : selectedTargetUnit.formationRoleLabel || fMeta.roleSummary}
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

        <button
          onClick={() => onExitCombat(false)}
          className="px-3 py-1.5 rounded-sm bg-[#E9E0CC]/95 hover:bg-[#DFD2B8] border border-[#242521]/85 text-[#242521] font-serif font-black text-xs shadow-sm flex items-center gap-1"
        >
          <RotateCcw className="w-3.5 h-3.5 text-[#A33A32]" />
          <span>Rời</span>
        </button>
      </div>

      {/* ================= BOTTOM INK-SCROLL COMMAND DOCK (RESPONSIVE 1280px–1920px) ================= */}
      <div className="absolute bottom-3 inset-x-4 z-40 flex items-end justify-between gap-2.5 pointer-events-none">
        {/* BOTTOM-LEFT: Active Unit Portrait + Faction Seal + Resource Bars */}
        {activeUnit && (() => {
          const fac = activeUnit.faction || 'mai-sac';
          const fMeta = FACTION_CONFIG[fac];
          const fallback = getCharacterAsset(activeUnit.retainerId);
          const spec = getBattleSpriteSpec(activeUnit.retainerId, fallback.cutout, fallback.head);

          return (
            <div className="pointer-events-auto flex items-center gap-2.5 bg-[#E9E0CC]/96 border border-[#242521]/85 rounded-sm px-3 py-2 shadow-md w-64 shrink-0">
              <div className="relative shrink-0">
                <div
                  className="w-14 h-14 rounded-sm border-2 overflow-hidden bg-[#E9E0CC]"
                  style={{ borderColor: fMeta.primaryColor }}
                >
                  <img
                    src={spec.portrait}
                    alt={activeUnit.name}
                    className="w-full h-full object-cover object-top"
                  />
                </div>
                <span className="absolute -bottom-1 -right-1 px-1 py-0.2 rounded-sm text-[8px] font-serif font-black text-[#E9E0CC] bg-[#A33A32] border border-[#E9E0CC]">
                  {fMeta.sealChar}
                </span>
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <span className="font-serif font-black text-sm text-[#242521] truncate">
                    {activeUnit.name}
                  </span>
                  <span className="text-[9px] font-bold text-[#675A4C] shrink-0">{fMeta.name}</span>
                </div>
                <div className="mt-1.5 space-y-1">
                  <div className="flex items-center gap-1.5 text-[9px] font-bold">
                    <span className="text-[#607D77] w-6">HP</span>
                    <div className="flex-1 h-1.5 bg-[#C8B99B] border border-[#242521]/35 overflow-hidden">
                      <div
                        className="h-full bg-[#607D77] transition-all"
                        style={{ width: `${(activeUnit.hp / activeUnit.maxHp) * 100}%` }}
                      />
                    </div>
                    <span className="text-[#242521] w-9 text-right">{activeUnit.hp}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[9px] font-bold">
                    <span className="text-[#A33A32] w-6">Linh</span>
                    <div className="flex-1 h-1.5 bg-[#C8B99B] border border-[#242521]/35 overflow-hidden">
                      <div
                        className="h-full bg-[#B49A65] transition-all"
                        style={{ width: `${(activeUnit.rage / activeUnit.maxRage) * 100}%` }}
                      />
                    </div>
                    <span className="text-[#242521] w-9 text-right">{activeUnit.rage}</span>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

        {/* BOTTOM-CENTER: 4 SKILL CARDS ON XUAN PAPER */}
        <div className="pointer-events-auto flex-1 flex justify-center min-w-0">
          {isPlayerManualTurn && activeUnit ? (
            <div className="bg-[#E9E0CC]/96 border border-[#242521]/85 rounded-sm px-2.5 py-2 shadow-md flex items-center gap-2 max-w-full overflow-x-auto">
              {activeUnit.skills.map((skill, idx) => {
                const onCd = (skill.currentCooldown || 0) > 0;
                const noRage = (skill.rageCost || 0) > activeUnit.rage;
                const disabled = onCd || noRage || isBusyAnimating;
                const isSelected = selectedSkillId === skill.id;
                const fMeta = FACTION_CONFIG[activeUnit.faction || 'mai-sac'];

                return (
                  <button
                    key={skill.id}
                    disabled={disabled}
                    onClick={() => setSelectedSkillId(skill.id)}
                    title={skill.description}
                    className={`relative w-32 lg:w-36 shrink-0 text-left px-2 py-1.5 rounded-sm border transition-all ${
                      disabled
                        ? 'opacity-45 bg-[#C8B99B]/50 border-[#77766A] cursor-not-allowed'
                        : isSelected
                        ? 'bg-[#F7F1E3] border-[#A33A32] ring-1 ring-[#A33A32] -translate-y-0.5 shadow-sm'
                        : 'bg-[#E9E0CC] border-[#675A4C]/60 hover:border-[#242521]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 mb-0.5">
                      <span
                        className="px-1 py-0.2 rounded-sm text-[8px] font-black uppercase text-[#E9E0CC]"
                        style={{ backgroundColor: idx === 0 ? '#A33A32' : fMeta.primaryColor }}
                      >
                        {idx === 0 ? 'Tuyệt Kỹ' : idx === 3 ? 'Cơ Bản' : 'Chiêu'}
                      </span>
                      {onCd ? (
                        <span className="text-[9px] font-black text-[#A33A32]">
                          {skill.currentCooldown}L
                        </span>
                      ) : skill.rageCost ? (
                        <span className="text-[9px] font-bold text-[#675A4C]">
                          {skill.rageCost} Linh
                        </span>
                      ) : (
                        <span className="text-[9px] font-bold text-[#607D77]">+25</span>
                      )}
                    </div>
                    <div className="font-serif font-black text-[11px] text-[#242521] truncate">
                      {skill.name}
                    </div>
                    <div className="text-[9px] text-[#675A4C] truncate mt-0.5">
                      {skill.effectLabel || (idx === 3 ? 'Tấn công cơ bản' : 'Tác động chiến thuật')}
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="bg-[#E9E0CC]/95 border border-[#242521]/85 rounded-sm px-4 py-2.5 shadow-sm flex items-center gap-2 text-xs font-serif font-bold text-[#242521]">
              <Sparkles className="w-3.5 h-3.5 text-[#A33A32] animate-spin" />
              <span>
                {activeUnit
                  ? `${activeUnit.name} đang xuất chiêu...`
                  : 'Đang khai mở Họa Giới...'}
              </span>
            </div>
          )}
        </div>

        {/* BOTTOM-RIGHT (HUD #11): CONFIRM ACTION, END TURN & AUTO */}
        <div className="pointer-events-auto flex flex-col items-end gap-1.5 shrink-0">
          <button
            onClick={() => setIsAutoMode((v) => !v)}
            className={`px-2.5 py-1 rounded-sm border text-[11px] font-bold flex items-center gap-1 shadow-sm transition-colors ${
              isAutoMode
                ? 'bg-[#607D77] border-[#242521] text-[#E9E0CC]'
                : 'bg-[#E9E0CC]/95 border-[#675A4C]/70 text-[#242521] hover:bg-[#DFD2B8]'
            }`}
          >
            <Bot className="w-3.5 h-3.5" />
            <span>{isAutoMode ? 'Đang Tự Động' : 'Tự Động'}</span>
          </button>

          <div className="flex items-center gap-1.5">
            <button
              disabled={!isPlayerManualTurn || isBusyAnimating}
              onClick={handleEndTurnGuard}
              className="px-3 py-2 rounded-sm bg-[#E9E0CC]/96 hover:bg-[#DFD2B8] disabled:opacity-45 border border-[#242521]/85 text-[#242521] font-serif font-black text-xs flex items-center gap-1 shadow-sm"
            >
              <SkipForward className="w-3.5 h-3.5 text-[#675A4C]" />
              <span>Kết Lượt</span>
            </button>

            <button
              disabled={!isPlayerManualTurn || !selectedSkill || isBusyAnimating}
              onClick={handleConfirmSkillAction}
              className="px-4 py-2 rounded-sm bg-[#A33A32] hover:bg-[#8E312A] disabled:opacity-45 border border-[#242521] text-[#E9E0CC] font-serif font-black text-xs flex items-center gap-1.5 shadow-md"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Xác Nhận</span>
            </button>
          </div>
        </div>
      </div>

      {/* ================= OPENING INK-SCROLL BANNER ================= */}
      <AnimatePresence>
        {showOpeningScroll && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-[#242521]/40 backdrop-blur-[1.5px] flex items-center justify-center pointer-events-none"
          >
            <motion.div
              initial={{ scaleX: 0.3, opacity: 0 }}
              animate={{ scaleX: 1, opacity: 1 }}
              exit={{ scaleX: 0.45, opacity: 0 }}
              transition={{ duration: 0.38, ease: 'easeOut' }}
              className="bg-[#E9E0CC] border-y-2 border-[#242521] px-14 py-6 shadow-xl flex flex-col items-center"
            >
              <div className="flex items-center gap-2.5 mb-1">
                <span className="px-2 py-0.5 bg-[#A33A32] text-[#E9E0CC] font-serif font-black text-[11px] rounded-sm">
                  Họa Hồn Lục
                </span>
                <span className="text-xs font-bold tracking-widest uppercase text-[#675A4C]">
                  {stage.name}
                </span>
              </div>
              <h2 className="font-serif font-black text-4xl tracking-[0.16em] text-[#242521]">
                KHAI HỌA GIAO TRANH
              </h2>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ================= VICTORY / DEFEAT MODAL ================= */}
      <AnimatePresence>
        {battleOutcome && (
          <div className="fixed inset-0 z-50 bg-[#242521]/60 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="w-full max-w-md bg-[#E9E0CC] border-2 border-[#242521] rounded-md p-6 text-center text-[#242521] shadow-2xl"
            >
              <div
                className="w-14 h-14 mx-auto mb-3 rounded-full border-2 border-[#242521] flex items-center justify-center text-[#E9E0CC]"
                style={{ backgroundColor: battleOutcome === 'victory' ? '#607D77' : '#A33A32' }}
              >
                {battleOutcome === 'victory' ? (
                  <Trophy className="w-7 h-7" />
                ) : (
                  <Shield className="w-7 h-7" />
                )}
              </div>
              <h2 className="font-serif font-black text-2xl text-[#242521] mb-2">
                {battleOutcome === 'victory' ? 'TOÀN THẮNG HỌA GIỚI' : 'TẠM LUI DƯỠNG SỨC'}
              </h2>
              <p className="text-xs text-[#675A4C] mb-5 leading-relaxed">
                {battleOutcome === 'victory'
                  ? 'Bốn phe Tùy Tùng cùng Tượng Thế Thân đã vượt qua Thạch Kiều Yên Vũ (+2 Cửu Chuyển Tiên Đan, +20,000 Bạc).'
                  : 'Hãy tận dụng Tượng Thế Thân chắn đòn và phối hợp Tơ Tằm — Thảo Mộc rồi tái chiến.'}
              </p>
              <div className="flex items-center gap-2.5">
                <button
                  onClick={() => resetBattle(usePrototypePreset)}
                  className="flex-1 py-2 rounded-sm bg-[#C8B99B] hover:bg-[#B49A65] border border-[#242521] text-[#242521] font-serif font-black text-sm"
                >
                  Đấu Lại
                </button>
                <button
                  onClick={() => onExitCombat(battleOutcome === 'victory')}
                  className="flex-1 py-2 rounded-sm bg-[#A33A32] hover:bg-[#8E312A] border border-[#242521] text-[#E9E0CC] font-serif font-black text-sm"
                >
                  Xác Nhận
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
