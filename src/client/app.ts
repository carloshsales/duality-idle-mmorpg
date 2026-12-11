import { createCombatConfig, loadDrops, loadMobs, loadTree } from '../data';
import { createSimulation, TICK_MS, treeModifiers, type ProgressionState } from '../sim';
import { DEV_MODE, isDebugRequested } from './dev-mode';
import { createGameView } from './game-view';
import { createHud, type DropDisplay } from './hud';
import { buildSaveData, deserializeInventory, loadSave, saveGame } from './save';
import { createSpeedControl, speedControlMarkup } from './speed-control';
import { createStopwatch, stopwatchMarkup, type Stopwatch } from './stopwatch';

/** Ticks processados no máximo por frame em x1, para não travar ao voltar de outra aba. */
const MAX_TICKS_PER_FRAME = 12;
/** Intervalo mínimo entre gravações (ms reais). */
const SAVE_INTERVAL_MS = 2000;

/**
 * Monta o cliente do Marco 1.
 *
 * O loop só avança a simulação e entrega os eventos ao canvas e ao HUD. Nenhuma
 * regra de combate (dano, crítico, respawn) é calculada aqui.
 */
export function mountApp(root: HTMLElement): void {
  root.innerHTML = `
    <div class="game" id="game-root">
      <section class="game__stage">
        <canvas id="game" width="960" height="540" aria-label="Arena de combate"></canvas>
      </section>
      <aside class="game__hud" aria-label="Progresso do herói">
        <div class="hud__level-row">
          <span class="hud__eyebrow">Nível</span>
          <strong class="hud__level" id="hud-level">1</strong>
        </div>
        <div class="hud__xp">
          <div class="hud__xp-track">
            <div class="hud__xp-fill" id="hud-xp-fill"></div>
          </div>
          <span class="hud__xp-text" id="hud-xp-text">0 / 0 XP</span>
        </div>
        <div class="hud__section">
          <h2>Drops</h2>
          <ul class="hud__drops" id="hud-drops">
            <li class="hud__empty">Nenhum drop ainda.</li>
          </ul>
        </div>
        <p class="hud__status" id="hud-status" role="status"></p>
      </aside>
    </div>
  `;

  const canvas = getElement<HTMLCanvasElement>(root, '#game');
  const config = createCombatConfig();
  const mobNames = new Map(loadMobs().map((mob) => [mob.id, mob.name]));
  const dropItems = new Map<string, DropDisplay>(
    loadDrops().items.map((item) => [item.id, { name: item.name, rarity: item.rarity }]),
  );
  const itemNames = new Map(loadDrops().items.map((item) => [item.id, item.name]));

  const view = createGameView(canvas, { mobNames, itemNames });
  const hud = createHud(
    {
      level: getElement(root, '#hud-level'),
      xpFill: getElement(root, '#hud-xp-fill'),
      xpText: getElement(root, '#hud-xp-text'),
      dropLog: getElement(root, '#hud-drops'),
      status: getElement(root, '#hud-status'),
    },
    { dropItems, xpCurve: config.xpCurve },
  );

  // Restaura save (localStorage). Save inválido/antigo é descartado com aviso.
  const storage = getStorage();
  const loaded = storage ? loadSave(storage) : { ok: false as const, reason: 'missing' as const };
  let allocatedNodeIds: string[] = [];
  let initialProgression: ProgressionState | undefined;
  let initialInventory: ReturnType<typeof deserializeInventory> | undefined;
  let heroModifiers = undefined;
  let saveWarning: string | null = null;

  if (loaded.ok) {
    const treeNodes = loadTree().nodes;
    const nodeIds = new Set(treeNodes.map((n) => n.id));
    const validIds = loaded.data.allocatedNodeIds.filter((id) => nodeIds.has(id) && id !== 'origem');
    const uniqueIds = Array.from(new Set(validIds));
    // Só aplica nós se o custo (1 por nó) cabe no nível salvo.
    const affordable = uniqueIds.slice(0, Math.max(0, loaded.data.progression.level - 1));

    // Valida progressão contra a curva atual; se não couber, descarta com aviso.
    const level = loaded.data.progression.level;
    const levelOk = level >= 1 && level <= config.xpCurve.maxLevel;
    const entry = config.xpCurve.levels.find((l) => l.level === level);
    const xpInLevelOk =
      levelOk && entry
        ? level >= config.xpCurve.maxLevel
          ? loaded.data.progression.xpInLevel === 0
          : loaded.data.progression.xpInLevel >= 0 && loaded.data.progression.xpInLevel < entry.xpToNext
        : false;

    if (levelOk && xpInLevelOk) {
      allocatedNodeIds = affordable;
      initialProgression = loaded.data.progression;
      initialInventory = deserializeInventory(loaded.data.inventory);
      heroModifiers = treeModifiers(treeNodes, { allocated: affordable });
    } else {
      saveWarning = 'Save incompatível com a versão atual. Começando do zero.';
    }
  } else if (loaded.reason !== 'missing') {
    saveWarning = 'Save inválido ou de versão antiga. Começando do zero.';
  }

  const simulation = createSimulation({
    ...config,
    ...(heroModifiers ? { heroModifiers } : {}),
    ...(initialProgression ? { initialProgression } : {}),
    ...(initialInventory ? { initialInventory } : {}),
  });

  if (saveWarning) {
    // Exibe aviso sem quebrar o jogo.
    const status = getElement(root, '#hud-status');
    status.textContent = saveWarning;
    status.dataset.tone = 'danger';
  }

  const resizeObserver = new ResizeObserver(() => view.resize());
  resizeObserver.observe(canvas);
  view.resize();

  let lastFrame = performance.now();
  let accumulator = 0;
  let stopwatch: Stopwatch | null = null;
  let readSpeed = (): number => 1;
  let lastSaveAt = performance.now();

  if (DEV_MODE) {
    if (isDebugRequested(window.location.search)) {
      document.documentElement.dataset.debug = 'true';
    }
    getElement(root, '#game-root').insertAdjacentHTML('afterbegin', stopwatchMarkup());
    getElement(root, '#game-root').insertAdjacentHTML('afterbegin', speedControlMarkup());
    stopwatch = createStopwatch(
      {
        root: getElement(root, '#stopwatch'),
        time: getElement(root, '#stopwatch-time'),
        result: getElement(root, '#stopwatch-result'),
      },
      { xpCurve: config.xpCurve },
    );
    const speedControl = createSpeedControl({
      root: getElement(root, '#speed-control'),
      buttons: Array.from(root.querySelectorAll<HTMLButtonElement>('[data-speed]')),
    });
    readSpeed = () => speedControl.speed;
  }

  function persistNow(): void {
    if (!storage) return;
    const s = simulation.state;
    saveGame(
      storage,
      buildSaveData({
        level: s.progression.level,
        xp: s.progression.xp,
        xpInLevel: s.progression.xpInLevel,
        inventory: s.inventory,
        allocatedNodeIds,
      }),
    );
  }

  // Salva ao sair/ocultar a aba (melhor esforço).
  window.addEventListener('beforeunload', persistNow);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') persistNow();
  });

  function frame(now: number): void {
    const delta = Math.min(now - lastFrame, 250);
    lastFrame = now;
    const activeSpeed = readSpeed();
    accumulator += delta * activeSpeed;

    let steps = 0;
    const maxSteps = MAX_TICKS_PER_FRAME * activeSpeed;
    while (accumulator >= TICK_MS && steps < maxSteps) {
      accumulator -= TICK_MS;
      const events = simulation.step();
      view.handleEvents(events);
      hud.handleEvents(events);
      // Animações avançam pelo tempo lógico do tick (não pelo frame real),
      // então ficam idênticas em x1/x2/x4: a velocidade só muda quantos ticks
      // rodam por frame, nunca o conteúdo da simulação.
      view.update(TICK_MS);
      steps += 1;
    }
    if (steps === maxSteps) {
      accumulator = 0;
    }

    const state = simulation.state;
    view.render(state);
    hud.render(state);
    // O cronômetro mede tempo real de jogo (não ticks acelerados).
    stopwatch?.tick(delta);
    stopwatch?.render(state);

    if (now - lastSaveAt >= SAVE_INTERVAL_MS) {
      persistNow();
      lastSaveAt = now;
    }

    requestAnimationFrame(frame);
  }

  const state = simulation.state;
  view.render(state);
  hud.render(state);
  requestAnimationFrame(frame);
}

function getStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function getElement<T extends HTMLElement = HTMLElement>(root: HTMLElement, selector: string): T {
  const element = root.querySelector<T>(selector);
  if (element === null) {
    throw new Error(`Elemento "${selector}" não encontrado.`);
  }
  return element;
}
