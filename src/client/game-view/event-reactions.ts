import type { SimEvent } from '../../sim';
import type { DamageNumber } from '../juice';
import { createBanners, type Banners } from './banners';
import { createFloaters, type Floaters } from './floaters';
import { createRewardReactions, type ItemNames, type RewardReactions } from './rewards';
import {
  DEFEATED_COLOR,
  DEFEATED_SIZE,
  FX_ENABLED,
  HERO_CRIT_COLOR,
  HERO_DAMAGE_COLOR,
  MOB_CRIT_COLOR,
  MOB_DAMAGE_COLOR,
} from './fx-config';
import { HERO_RECT, MOB_RECT, type Rect } from './stage';

/** Cor do número de dano conforme o alvo e o crítico. */
function damageColor(target: 'hero' | 'mob', crit: boolean): string {
  if (target === 'mob') {
    return crit ? MOB_CRIT_COLOR : MOB_DAMAGE_COLOR;
  }
  return crit ? HERO_CRIT_COLOR : HERO_DAMAGE_COLOR;
}

/**
 * Reações visuais aos eventos da simulação: números de dano, avisos de
 * derrota, faixa de nível, faixa de morte do herói e popups de recompensa.
 */
export interface EventReactions {
  /** Consome os eventos e cria os elementos de tela correspondentes. */
  handleEvents(events: readonly SimEvent[]): void;
  /** Avança a animação dos elementos e remove os expirados (tempo lógico). */
  update(deltaMs: number): void;
  /** Desenha os elementos vivos. */
  draw(ctx: CanvasRenderingContext2D): void;
}

/**
 * Cria as reações visuais aos eventos.
 *
 * @param damageNumber formata o número de dano (o juice decide o destaque de crítico).
 * @param itemNames nomes dos itens, para o popup de drop mostrar o nome.
 * @param enabled quando `false`, nenhum efeito é criado.
 */
export function createEventReactions(
  damageNumber: (amount: number, crit: boolean) => DamageNumber,
  itemNames: ItemNames = new Map(),
  enabled = FX_ENABLED,
): EventReactions {
  const floaters: Floaters = createFloaters();
  const banners: Banners = createBanners();
  const rewards: RewardReactions = createRewardReactions(itemNames, enabled);
  let jitterStep = 0;

  function addFloater(text: string, rect: Rect, color: string, size: number, offsetX = 0): void {
    jitterStep = (jitterStep + 3) % 7;
    floaters.push({
      text,
      x: rect.x + rect.width / 2 + offsetX + (jitterStep - 3) * 6,
      y: rect.y + 18,
      color,
      size,
      age: 0,
    });
  }

  return {
    handleEvents(events) {
      if (!enabled) {
        return;
      }

      for (const event of events) {
        switch (event.type) {
          case 'attack':
            // O ataque anima a investida/recuo (tratado no juice). Nenhum popup aqui.
            break;
          case 'damage': {
            const targetRect = event.target === 'mob' ? MOB_RECT : HERO_RECT;
            const damage = damageNumber(event.amount, event.crit);
            addFloater(damage.text, targetRect, damageColor(event.target, event.crit), damage.size);
            break;
          }
          case 'mobDeath':
            addFloater('derrotado', MOB_RECT, DEFEATED_COLOR, DEFEATED_SIZE, 0);
            break;
          case 'levelUp':
            banners.push({ text: `Nível ${event.newLevel}!`, age: 0 });
            break;
          case 'heroDeath':
            banners.push({ text: 'Herói caiu', age: 0 });
            break;
          case 'drop':
            // Drop é exibido pelas reações de recompensa (com cor por grau).
            break;
        }
      }

      rewards.handleEvents(events);
    },
    update(deltaMs) {
      floaters.update(deltaMs);
      banners.update(deltaMs);
      rewards.update(deltaMs);
    },
    draw(ctx) {
      floaters.draw(ctx);
      banners.draw(ctx);
      rewards.draw(ctx);
    },
  };
}
