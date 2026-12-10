import type { ItemRarity, SimEvent } from '../../sim';
import { STAGE_WIDTH } from './stage';

/**
 * Popups de recompensa: XP ganho e itens dropados.
 *
 * Tudo aqui sai de eventos da simulação. O cliente não calcula XP, não sorteia
 * drop e não decide grau de item: ele só mostra o que veio no evento.
 */

/** Tempo de vida de um popup de recompensa. */
export const REWARD_MS = 1_600;

/** Cor do popup de XP. */
export const XP_COLOR = '#7fd6ff';
/** Cor do popup de drop, por grau do item. */
export const RARITY_COLORS: Readonly<Record<ItemRarity, string>> = {
  comum: '#9fb0d8',
  incomum: '#57d68a',
  raro: '#ffd76a',
};

/** Tamanho da fonte do popup de XP. */
const XP_SIZE = 26;
/** Tamanho da fonte do popup de drop. */
const DROP_SIZE = 24;

/** Um popup de recompensa em tela. */
export interface RewardPopup {
  readonly text: string;
  readonly color: string;
  readonly size: number;
  /** Posição horizontal, no centro do palco. */
  readonly x: number;
  /** Posição vertical inicial. */
  readonly y: number;
  age: number;
}

/** Coleção de popups de recompensa. */
export interface Rewards {
  /** Adiciona um popup já posicionado. */
  push(popup: RewardPopup): void;
  /** Avança a animação e remove os popups expirados. */
  update(deltaMs: number): void;
  /** Desenha os popups vivos. */
  draw(ctx: CanvasRenderingContext2D): void;
  /** Quantidade de popups vivos (usado nos testes). */
  readonly count: number;
}

/** Cria a coleção de popups de recompensa. */
export function createRewards(): Rewards {
  let popups: RewardPopup[] = [];

  return {
    push(popup) {
      popups.push(popup);
    },
    update(deltaMs) {
      for (const popup of popups) {
        popup.age += deltaMs;
      }
      popups = popups.filter((popup) => popup.age < REWARD_MS);
    },
    draw(ctx) {
      for (const popup of popups) {
        const progress = popup.age / REWARD_MS;
        const alpha = progress < 0.12 ? progress / 0.12 : 1 - (progress - 0.12) / 0.88;
        ctx.save();
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.font = `800 ${popup.size}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 6;
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.82)';
        const y = popup.y - progress * 44;
        ctx.strokeText(popup.text, popup.x, y);
        ctx.fillStyle = popup.color;
        ctx.fillText(popup.text, popup.x, y);
        ctx.restore();
      }
    },
    get count() {
      return popups.length;
    },
  };
}

/** Cor de um item conforme o grau. */
export function rarityColor(rarity: ItemRarity): string {
  return RARITY_COLORS[rarity];
}

/**
 * Reações de recompensa: transforma os eventos da simulação em popups.
 *
 * O XP vem do evento `mobDeath` (o valor que a simulação concedeu) e o drop
 * vem do evento `drop`, que já carrega o grau do item.
 */
export interface RewardReactions {
  handleEvents(events: readonly SimEvent[]): void;
  update(deltaMs: number): void;
  draw(ctx: CanvasRenderingContext2D): void;
  readonly count: number;
}

/** Nomes dos itens, para o popup mostrar o nome em vez do id. */
export type ItemNames = ReadonlyMap<string, string>;

/** Cria as reações de recompensa. */
export function createRewardReactions(itemNames: ItemNames = new Map()): RewardReactions {
  const rewards = createRewards();
  let step = 0;

  function push(text: string, color: string, size: number): void {
    // Cada popup sobe um pouco mais que o anterior, para não se sobreporem.
    step = (step + 1) % 4;
    rewards.push({
      text,
      color,
      size,
      x: STAGE_WIDTH / 2,
      y: 150 - step * 26,
      age: 0,
    });
  }

  return {
    handleEvents(events) {
      for (const event of events) {
        switch (event.type) {
          case 'mobDeath':
            if (event.xp > 0) {
              push(`+${event.xp} XP`, XP_COLOR, XP_SIZE);
            }
            break;
          case 'drop':
            push(
              itemNames.get(event.itemId) ?? event.itemId,
              rarityColor(event.rarity),
              DROP_SIZE,
            );
            break;
          default:
            break;
        }
      }
    },
    update(deltaMs) {
      rewards.update(deltaMs);
    },
    draw(ctx) {
      rewards.draw(ctx);
    },
    get count() {
      return rewards.count;
    },
  };
}
