export { TICK_MS, TICKS_PER_SECOND, secondsToTicks } from './time';
export { mulberry32, type Rng } from './rng';
export { rollDamage, type DamageRoll, type DamageVariation } from './damage';
export {
  addItem,
  addItems,
  createInventory,
  itemCount,
  rollDrops,
  type DropItem,
  type DroppedItem,
  type Inventory,
  type ItemRarity,
} from './drops';
export {
  applyXp,
  buildXpCurve,
  createProgressionState,
  heroStatsAtLevel,
  rollMobXp,
  xpToNextLevel,
  type ProgressionResult,
  type ProgressionState,
  type XpCurve,
  type XpCurveEntry,
  type XpCurveFormula,
} from './progression';
export {
  attackIntervalSeconds,
  combatantFromStats,
  computeStats,
  levelModifiers,
  MAX_CRIT_CHANCE,
  MIN_ATK,
  MIN_ATTACK_SPEED,
  MIN_CRIT_CHANCE,
  MIN_DEF,
  MIN_HP,
  statsFromCombatant,
  type ModifierType,
  type StatModifier,
  type StatName,
  type Stats,
} from './stats';
export {
  allocate,
  availablePoints,
  createTreeState,
  deallocate,
  isAllocated,
  respec,
  treeModifiers,
  TREE_ROOT_ID,
  type TreeError,
  type TreeModifier,
  type TreeNode,
  type TreeResult,
  type TreeState,
} from './tree';
export { CombatSafetyError, createSimulation, simulate, type Simulation } from './combat';
export { createHero, createMob, pickMob } from './entities';
export {
  assert,
  CombatConfigError,
  validateCombatConfig,
  validateCombatant,
  validateHeroGrowth,
} from './validation';
export type {
  AttackEvent,
  CombatConfig,
  CombatantConfig,
  CombatantState,
  DamageEvent,
  DropEvent,
  EntityKind,
  HeroDeathEvent,
  HeroGrowth,
  HeroState,
  LevelUpEvent,
  MobConfig,
  MobDeathEvent,
  MobState,
  SimEvent,
  SimState,
} from './types';
