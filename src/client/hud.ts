import {
  xpToNextLevel,
  type ItemRarity,
  type SimEvent,
  type SimState,
  type XpCurve,
} from '../sim';

/** Número máximo de linhas no log de drops. */
const MAX_DROP_ROWS = 8;

/** Dados de exibição de um item dropável. */
export interface DropDisplay {
  readonly name: string;
  readonly rarity: ItemRarity;
}

/** Elementos do HUD controlados pelo cliente. */
export interface HudElements {
  readonly level: HTMLElement;
  readonly xpFill: HTMLElement;
  readonly xpText: HTMLElement;
  readonly dropLog: HTMLElement;
  readonly status: HTMLElement;
}

/** Opções do HUD. */
export interface HudOptions {
  readonly dropItems: ReadonlyMap<string, DropDisplay>;
  readonly xpCurve: XpCurve;
}

/** HUD que apenas reflete o estado e os eventos da simulação. */
export interface Hud {
  handleEvents(events: readonly SimEvent[]): void;
  render(state: SimState): void;
}

export function createHud(elements: HudElements, options: HudOptions): Hud {
  let hasDrops = false;
  let wasDead = false;
  let pulseUntil = 0;

  function appendDrop(itemId: string): void {
    if (!hasDrops) {
      elements.dropLog.replaceChildren();
      hasDrops = true;
    }

    const item = options.dropItems.get(itemId);
    const row = document.createElement('li');
    row.className = 'drop';

    const name = document.createElement('span');
    name.className = 'drop__name';
    name.textContent = item?.name ?? itemId;

    const rarity = document.createElement('span');
    rarity.className = `drop__rarity drop__rarity--${item?.rarity ?? 'comum'}`;
    rarity.textContent = item?.rarity ?? 'item';

    row.append(name, rarity);
    elements.dropLog.prepend(row);

    while (elements.dropLog.children.length > MAX_DROP_ROWS) {
      elements.dropLog.lastElementChild?.remove();
    }
  }

  function pulseLevel(): void {
    pulseUntil = performance.now() + 900;
    elements.level.classList.add('hud__level--up');
  }

  function render(state: SimState): void {
    const { level, xpInLevel } = state.progression;
    elements.level.textContent = String(level);

    if (performance.now() >= pulseUntil) {
      elements.level.classList.remove('hud__level--up');
    }

    const xpNeeded = xpToNextLevel(options.xpCurve, level);
    if (xpNeeded <= 0) {
      elements.xpFill.style.width = '100%';
      elements.xpText.textContent = 'Nível máximo';
    } else {
      const ratio = Math.max(0, Math.min(1, xpInLevel / xpNeeded));
      elements.xpFill.style.width = `${ratio * 100}%`;
      elements.xpText.textContent = `${xpInLevel} / ${xpNeeded} XP`;
    }

    const isDead = state.hero.hp <= 0;
    if (isDead) {
      elements.status.textContent = 'Herói derrotado — revive em instantes.';
      elements.status.dataset.tone = 'danger';
    } else if (wasDead) {
      elements.status.textContent = '';
      delete elements.status.dataset.tone;
    } else if (level >= options.xpCurve.maxLevel) {
      elements.status.textContent = 'Nível máximo alcançado.';
      elements.status.dataset.tone = 'success';
    }

    wasDead = isDead;
  }

  return {
    handleEvents(events) {
      for (const event of events) {
        if (event.type === 'drop') {
          appendDrop(event.itemId);
        } else if (event.type === 'levelUp') {
          pulseLevel();
        }
      }
    },
    render,
  };
}
