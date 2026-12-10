// Captura a lista de eventos da simulação para sementes fixas e grava em
// tests/golden/events.json. Serve de base para o teste golden
// (tests/golden.test.ts): a mesma semente tem que dar a mesma lista de eventos.
//
// Só regere quando a mudança for intencional e revisar o diff do JSON.
import { writeFileSync, mkdirSync } from 'node:fs';
import { createServer } from 'vite';

const server = await createServer({
  server: { middlewareMode: true },
  appType: 'custom',
});
const mod = await server.ssrLoadModule('/src/sim/index.ts');
const dataMod = await server.ssrLoadModule('/src/data/index.ts');

const { simulate, createSimulation, secondsToTicks, buildXpCurve } = mod;
const { createCombatConfig, loadXp, toXpCurve } = dataMod;

const HERO = {
  maxHp: 100,
  atk: 10,
  def: 0,
  attackIntervalTicks: secondsToTicks(1),
  critChance: 0.1,
  critMultiplier: 1.5,
};

const SLIME = {
  id: 'slime',
  level: 1,
  maxHp: 30,
  atk: 5,
  def: 1,
  attackIntervalTicks: secondsToTicks(1),
  critChance: 0,
  critMultiplier: 1.5,
  weight: 1,
  xp: 10,
  drops: [],
};

const FIXED = {
  seed: 12345,
  hero: HERO,
  heroGrowth: { hpPerLevel: 12, atkPerLevel: 2 },
  mobs: [SLIME],
  mobRespawnTicks: 10,
  heroReviveTicks: 30,
  variationMin: 0.9,
  variationMax: 1.1,
  maxTicksPerFight: 10000,
  xpCurve: buildXpCurve({ base: 30, exponent: 1.5 }, 10),
  xpVariation: 0,
};

const cases = {
  fixed_seed_12345_600ticks: simulate(FIXED, 600),
  fixed_seed_1_600ticks: simulate({ ...FIXED, seed: 1 }, 600),
  fixed_seed_2_1200ticks: simulate({ ...FIXED, seed: 2 }, 1200),
  real_config_1500ticks: simulate(createCombatConfig(), 1500),
};

const sim = createSimulation({ ...FIXED, seed: 99 });
sim.run(800);
const state = {
  hero: sim.state.hero,
  mob: sim.state.mob,
  progression: sim.state.progression,
  inventory: Object.fromEntries(sim.state.inventory),
};

const payload = { cases, state, xpCurve: toXpCurve(loadXp()) };

mkdirSync('tests/golden', { recursive: true });
writeFileSync('tests/golden/events.json', `${JSON.stringify(payload, null, 2)}\n`);

await server.close();
console.log('golden gravado');
