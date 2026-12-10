import { TICK_MS, type EntityKind, type SimEvent } from '../sim';

/**
 * Liga ou desliga todos os efeitos de legibilidade do combate de uma vez.
 *
 * Com `false`, os eventos continuam chegando, mas investida, antecipação,
 * recuo, flash, tremor, números de dano e popups são ignorados.
 */
export const JUICE_ENABLED = true;

/**
 * Fração do intervalo de ataque usada na animação do golpe.
 *
 * A animação acompanha o ritmo de cada combatente: um golpe lento é mais
 * demorado que um golpe rápido, mas nunca ocupa o intervalo inteiro.
 */
export const STRIKE_RATIO = 0.25;

/** Duração mínima da animação de golpe. */
export const MIN_STRIKE_MS = 140;

/** Duração máxima da animação de golpe. */
export const MAX_STRIKE_MS = 420;

/**
 * Fração do intervalo de ataque reservada para a antecipação (wind-up).
 *
 * O combatente recua um pouco antes de investir, o que dá tempo de o jogador
 * ler quem atacou.
 */
export const ANTICIPATION_RATIO = 0.28;

/** Duração do flash branco ao ser atingido. */
export const FLASH_MS = 160;
/** Duração do recuo ao ser atingido. */
export const KNOCKBACK_MS = 220;
/** Duração do tremor de tela em crítico. */
export const SHAKE_MS = 260;

const LUNGE_DISTANCE = 22;
const KNOCKBACK_DISTANCE = 16;
const SHAKE_STRENGTH = 7;
/** Recuo durante a antecipação, em pixels do palco. */
const ANTICIPATION_DISTANCE = 7;
/** Tamanho do número de dano normal. */
export const DAMAGE_SIZE = 27;
/** Tamanho do número de dano em crítico. */
export const CRIT_DAMAGE_SIZE = 38;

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
  /** Padrão: {@link JUICE_ENABLED}. */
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
  /** Tempo decorrido desde o evento de ataque. */
  age: number;
  /** Duração total da animação (antecipação + investida). */
  duration: number;
}

export function createJuice(options: JuiceOptions = {}): Juice {
  const enabled = options.enabled ?? JUICE_ENABLED;

  const attack: Record<EntityKind, AttackAnimation> = {
    hero: { age: MAX_STRIKE_MS, duration: MAX_STRIKE_MS },
    mob: { age: MAX_STRIKE_MS, duration: MAX_STRIKE_MS },
  };
  const flashAge: Record<EntityKind, number> = { hero: FLASH_MS, mob: FLASH_MS };
  const knockbackAge: Record<EntityKind, number> = {
    hero: KNOCKBACK_MS,
    mob: KNOCKBACK_MS,
  };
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
          const duration = strikeDuration(event.intervalTicks);
          attack[event.source] = { age: 0, duration };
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

  /**
   * Investida do atacante: antecipação (recuo curto) seguida da investida.
   *
   * @param kind de quem está atacando.
   * @param now tempo decorrido desde o evento de ataque.
   */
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
