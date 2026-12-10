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
  type Inventory,
  type ItemRarity,
} from './drops';
export {
  applyXp,
  createProgressionState,
  defaultXpCurve,
  rollMobXp,
  xpToNextLevel,
  type ProgressionResult,
  type ProgressionState,
  type XpCurve,
  type XpCurveEntry,
} from './progression';
export { CombatSafetyError, createSimulation, simulate, type Simulation } from './combat';
export type {
  AttackEvent,
  CombatConfig,
  CombatantConfig,
  CombatantState,
  DamageEvent,
  DropEvent,
  EntityKind,
  HeroDeathEvent,
  HeroState,
  LevelUpEvent,
  MobConfig,
  MobDeathEvent,
  MobState,
  SimEvent,
  SimState,
} from './types';
