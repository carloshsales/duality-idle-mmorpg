import type { EntityKind, SimEvent } from '../sim';
import { TICK_MS } from '../sim';
import {
  ANTICIPATION_DISTANCE,
  ANTICIPATION_RATIO,
  CRIT_DAMAGE_SIZE,
  DAMAGE_SIZE,
  FLASH_MS,
  FX_ENABLED,
  KNOCKBACK_DISTANCE,
  KNOCKBACK_MS,
  LUNGE_DISTANCE,
  MAX_STRIKE_MS,
  MIN_STRIKE_MS,
  SHAKE_MS,
  SHAKE_STRENGTH,
  STRIKE_RATIO,
} from './game-view/fx-config';

export {
  ANTICIPATION_RATIO,
  CRIT_DAMAGE_SIZE,
  DAMAGE_SIZE,
  FX_ENABLED as JUICE_ENABLED,
  KNOCKBACK_MS,
  MAX_STRIKE_MS,
  MIN_STRIKE_MS,
  SHAKE_MS,
};

/** Deslocamento do tremor de tela, em pixels do palco. */
export interface ScreenShake {
  readonly x: number;
  readonly y: number;
}

/** Texto e tamanho de um número de dano flutuante. */
export interface DamageNumber {
  readonly text: string;
  readonly size: number;
}

/** Efeitos visuais derivados dos eventos da simulação. */
export interface Juice {
  handleEvents(events: readonly SimEvent[]): void;
  /** Avança o tempo lógico (ms de simulação), não frames. */
  update(deltaMs: number): void;
  /** Investida do atacante, já com o sinal da direção. */
  lungeOffset(kind: EntityKind): number;
  /** Recuo de quem levou o golpe, já com o sinal da direção. */
  knockbackOffset(kind: EntityKind): number;
  /** Intensidade do flash em [0, 1]. */
  flash(kind: EntityKind): number;
  /** Tremor de tela atual. */
  shake(): ScreenShake;
  /** Número de dano formatado, com destaque quando for crítico. */
  damageNumber(amount: number, crit: boolean): DamageNumber;
}

export interface JuiceOptions {
  /** Padrão: {@link FX_ENABLED}. */
  readonly enabled?: boolean;
}

const NO_SHAKE: ScreenShake = { x: 0, y: 0 };

/** Direção horizontal de cada combatente no palco: herói à esquerda, mob à direita. */
const FACING: Readonly<Record<EntityKind, number>> = { hero: 1, mob: -1 };

/**
 * Duração da animação de golpe a partir do intervalo de ataque.
 *
 * Proporcional ao intervalo (o ritmo do combatente), com piso e teto para a
 * animação nunca ficar invisível nem arrastar a leitura da luta.
 */
export function strikeDuration(intervalTicks: number): number {
  const proportional = Math.max(0, intervalTicks) * TICK_MS * STRIKE_RATIO;
  return Math.min(MAX_STRIKE_MS, Math.max(MIN_STRIKE_MS, proportional));
}

/** Estado da animação de ataque de um combatente. */
interface AttackAnimation {
  /** Tempo decorrido desde o evento de ataque (ms lógicos). */
  age: number;
  /** Duração total da animação (antecipação + investida). */
  duration: number;
}

export function createJuice(options: JuiceOptions = {}): Juice {
  const enabled = options.enabled ?? FX_ENABLED;

  const attack: Record<EntityKind, AttackAnimation> = {
    hero: { age: MAX_STRIKE_MS, duration: MAX_STRIKE_MS },
    mob: { age: MAX_STRIKE_MS, duration: MAX_STRIKE_MS },
  };
  const flashAge: Record<EntityKind, number> = { hero: FLASH_MS, mob: FLASH_MS };
  const knockbackAge: Record<EntityKind, number> = { hero: KNOCKBACK_MS, mob: KNOCKBACK_MS };
  let shakeAge = SHAKE_MS;

  function handleEvents(events: readonly SimEvent[]): void {
    if (!enabled) {
      return;
    }

    for (const event of events) {
      switch (event.type) {
        case 'attack': {
          // A animação acompanha o ritmo de cada combatente: o intervalo de
          // ataque vem da simulação, então o cliente não decide nada.
          attack[event.source] = { age: 0, duration: strikeDuration(event.intervalTicks) };
          break;
        }
        case 'damage':
          flashAge[event.target] = 0;
          knockbackAge[event.target] = 0;
          if (event.crit) {
            shakeAge = 0;
          }
          break;
        default:
          break;
      }
    }
  }

  function update(deltaMs: number): void {
    const delta = Math.max(0, deltaMs);
    for (const kind of ['hero', 'mob'] as const) {
      attack[kind].age = Math.min(attack[kind].age + delta, attack[kind].duration);
      flashAge[kind] = Math.min(flashAge[kind] + delta, FLASH_MS);
      knockbackAge[kind] = Math.min(knockbackAge[kind] + delta, KNOCKBACK_MS);
    }
    shakeAge = Math.min(shakeAge + delta, SHAKE_MS);
  }

  /** Investida do atacante: antecipação (recuo curto) seguida da investida. */
  function lungeFor(kind: EntityKind, now: number): number {
    const animation = attack[kind];
    const anticipationMs = animation.duration * ANTICIPATION_RATIO;

    if (now < anticipationMs) {
      // Antecipação: recua um pouco para o lado oposto, preparando o golpe.
      const progress = now / anticipationMs;
      return -Math.sin(progress * Math.PI) * ANTICIPATION_DISTANCE * FACING[kind];
    }

    const strikeMs = Math.max(1, animation.duration - anticipationMs);
    const progress = (now - anticipationMs) / strikeMs;
    if (progress >= 1) {
      return 0;
    }
    return Math.sin(progress * Math.PI) * LUNGE_DISTANCE * FACING[kind];
  }

  return {
    handleEvents,
    update,
    lungeOffset(kind) {
      if (!enabled) {
        return 0;
      }
      return lungeFor(kind, attack[kind].age);
    },
    knockbackOffset(kind) {
      if (!enabled || knockbackAge[kind] >= KNOCKBACK_MS) {
        return 0;
      }
      const progress = knockbackAge[kind] / KNOCKBACK_MS;
      return Math.sin(progress * Math.PI) * KNOCKBACK_DISTANCE * -FACING[kind];
    },
    flash(kind) {
      if (!enabled) {
        return 0;
      }
      return (1 - flashAge[kind] / FLASH_MS) * 0.65;
    },
    shake() {
      if (!enabled || shakeAge >= SHAKE_MS) {
        return NO_SHAKE;
      }
      const decay = 1 - shakeAge / SHAKE_MS;
      return {
        x: Math.sin(shakeAge * 0.09 + 1.1) * SHAKE_STRENGTH * decay,
        y: Math.cos(shakeAge * 0.13) * SHAKE_STRENGTH * 0.5 * decay,
      };
    },
    damageNumber(amount, crit) {
      if (!enabled || !crit) {
        return { text: String(amount), size: DAMAGE_SIZE };
      }
      return { text: `${amount}!`, size: CRIT_DAMAGE_SIZE };
    },
  };
}
