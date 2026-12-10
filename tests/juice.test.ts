import { describe, expect, it } from 'vitest';

import type { EntityKind, SimEvent } from '../src/sim';
import {
  ANTICIPATION_RATIO,
  createJuice,
  CRIT_DAMAGE_SIZE,
  DAMAGE_SIZE,
  JUICE_ENABLED,
  KNOCKBACK_MS,
  MAX_STRIKE_MS,
  MIN_STRIKE_MS,
  SHAKE_MS,
  strikeDuration,
} from '../src/client/juice';

function attack(source: EntityKind, intervalTicks = 10): SimEvent {
  return {
    type: 'attack',
    tick: 1,
    source,
    target: source === 'hero' ? 'mob' : 'hero',
    intervalTicks,
  };
}

function damage(
  target: EntityKind,
  crit: boolean,
  source: EntityKind = 'hero',
): SimEvent {
  return { type: 'damage', tick: 1, target, amount: 10, crit, source };
}

describe('juice', () => {
  it('dispara a investida a partir do evento attack', () => {
    const juice = createJuice({ enabled: true });

    juice.handleEvents([attack('hero')]);
    juice.update(1);

    expect(juice.lungeOffset('hero')).not.toBe(0);
    expect(juice.lungeOffset('mob')).toBe(0);

    juice.update(MAX_STRIKE_MS);
    expect(juice.lungeOffset('hero')).toBe(0);
  });

  it('faz a antecipação antes da investida', () => {
    const juice = createJuice({ enabled: true });

    juice.handleEvents([attack('hero')]);
    // Durante a antecipação o atacante recua (offset negativo para o herói).
    juice.update(1);
    expect(juice.lungeOffset('hero')).toBeLessThan(0);

    // Depois da antecipação vem a investida, na direção do alvo.
    const anticipationMs = strikeDuration(10) * ANTICIPATION_RATIO;
    juice.update(anticipationMs);
    expect(juice.lungeOffset('hero')).toBeGreaterThan(0);
  });

  it('dura mais quando o intervalo de ataque é maior', () => {
    const fast = createJuice({ enabled: true });
    const slow = createJuice({ enabled: true });

    fast.handleEvents([attack('hero', 5)]);
    slow.handleEvents([attack('hero', 20)]);

    // No mesmo instante, o combatente lento ainda está animando.
    fast.update(strikeDuration(5));
    slow.update(strikeDuration(5));

    expect(fast.lungeOffset('hero')).toBe(0);
    expect(slow.lungeOffset('hero')).not.toBe(0);
  });

  it('limita a duração da animação ao piso e ao teto', () => {
    expect(strikeDuration(1)).toBe(MIN_STRIKE_MS);
    expect(strikeDuration(1_000)).toBe(MAX_STRIKE_MS);
    // Proporcional ao intervalo no meio da faixa.
    expect(strikeDuration(10)).toBeGreaterThan(strikeDuration(5));
  });

  it('dispara flash e recuo a partir do evento damage', () => {
    const juice = createJuice({ enabled: true });

    juice.handleEvents([damage('mob', false)]);
    juice.update(1);

    expect(juice.flash('mob')).toBeGreaterThan(0);
    expect(juice.flash('hero')).toBe(0);
    expect(juice.knockbackOffset('mob')).toBeGreaterThan(0);
    expect(juice.knockbackOffset('hero')).toBe(0);

    juice.update(KNOCKBACK_MS);
    expect(juice.flash('mob')).toBe(0);
    expect(juice.knockbackOffset('mob')).toBe(0);
  });

  it('treme a tela apenas em crítico e por pouco tempo', () => {
    const juice = createJuice({ enabled: true });

    juice.handleEvents([damage('mob', false)]);
    juice.update(16);
    expect(juice.shake()).toEqual({ x: 0, y: 0 });

    juice.handleEvents([damage('mob', true)]);
    juice.update(16);
    const shake = juice.shake();
    expect(Math.hypot(shake.x, shake.y)).toBeGreaterThan(0);
    expect(Math.abs(shake.x)).toBeLessThanOrEqual(7);

    juice.update(SHAKE_MS);
    expect(juice.shake()).toEqual({ x: 0, y: 0 });
  });

  it('usa número de dano maior em crítico', () => {
    const juice = createJuice({ enabled: true });

    expect(juice.damageNumber(10, false)).toEqual({
      text: '10',
      size: DAMAGE_SIZE,
    });
    expect(juice.damageNumber(10, true)).toEqual({
      text: '10!',
      size: CRIT_DAMAGE_SIZE,
    });
    expect(CRIT_DAMAGE_SIZE).toBeGreaterThan(DAMAGE_SIZE);
  });

  it('desliga todos os efeitos com uma constante', () => {
    const juice = createJuice({ enabled: false });

    juice.handleEvents([attack('hero'), damage('hero', true)]);
    juice.update(16);

    expect(juice.lungeOffset('hero')).toBe(0);
    expect(juice.knockbackOffset('hero')).toBe(0);
    expect(juice.flash('hero')).toBe(0);
    expect(juice.shake()).toEqual({ x: 0, y: 0 });
    expect(juice.damageNumber(10, true)).toEqual({
      text: '10',
      size: DAMAGE_SIZE,
    });
  });

  it('segue a constante global por padrão', () => {
    const juice = createJuice();

    juice.handleEvents([damage('mob', true)]);
    juice.update(16);

    const shake = juice.shake();
    if (JUICE_ENABLED) {
      expect(juice.flash('mob')).toBeGreaterThan(0);
      expect(Math.hypot(shake.x, shake.y)).toBeGreaterThan(0);
    } else {
      expect(juice.flash('mob')).toBe(0);
      expect(shake).toEqual({ x: 0, y: 0 });
    }
  });
});
