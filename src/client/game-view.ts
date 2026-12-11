import type { SimEvent, SimState } from '../sim';
import { createJuice, JUICE_ENABLED } from './juice';
import { drawBackground } from './game-view/background';
import { drawCombatant } from './game-view/combatants';
import { drawHeroHpBar, drawHpBar, drawLabel, drawMobLabel } from './game-view/bars';
import { createEventReactions } from './game-view/event-reactions';
import {
  HERO_COLOR,
  HERO_RECT,
  LABEL_COLOR,
  MOB_RECT,
  STAGE_HEIGHT,
  STAGE_WIDTH,
  mobColor,
} from './game-view/stage';

/**
 * Opções visuais do canvas.
 */
export interface GameViewOptions {
  /** Nome de exibição de cada mob, vindo de `data/mobs.json`. */
  readonly mobNames: ReadonlyMap<string, string>;
  /** Nome de exibição de cada item, vindo de `data/drops.json`. */
  readonly itemNames?: ReadonlyMap<string, string>;
}

/**
 * Renderização do combate. Não contém regras: lê estado e reage a eventos.
 */
export interface GameView {
  handleEvents(events: readonly SimEvent[]): void;
  /** Avança animações pelo tempo lógico da simulação (ms de ticks). */
  update(simMs: number): void;
  render(state: SimState): void;
  resize(): void;
}

/**
 * Cria a view do combate sobre o canvas.
 *
 * Este módulo só orquestra: o desenho do cenário está em
 * `game-view/background`, o dos combatentes em `game-view/combatants`, as
 * barras e rótulos em `game-view/bars` e as reações a eventos (números de
 * dano, faixas, popups de XP e drop) em `game-view/event-reactions`.
 */
export function createGameView(
  canvas: HTMLCanvasElement,
  options: GameViewOptions,
): GameView {
  const context = canvas.getContext('2d');
  if (context === null) {
    throw new Error('Canvas 2D não está disponível neste navegador.');
  }

  const ctx = context;
  const juice = createJuice();
  const reactions = createEventReactions(
    (amount, crit) => juice.damageNumber(amount, crit),
    options.itemNames,
    JUICE_ENABLED,
  );

  function resize(): void {
    const rect = canvas.getBoundingClientRect();
    const cssWidth = rect.width > 0 ? rect.width : STAGE_WIDTH;
    const cssHeight = rect.height > 0 ? rect.height : STAGE_HEIGHT;
    const pixelRatio = Math.min(3, window.devicePixelRatio || 1);

    const width = Math.max(1, Math.round(cssWidth * pixelRatio));
    const height = Math.max(1, Math.round(cssHeight * pixelRatio));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
  }

  function handleEvents(events: readonly SimEvent[]): void {
    juice.handleEvents(events);
    reactions.handleEvents(events);
  }

  function update(simMs: number): void {
    // Tempo lógico da simulação: animações avançam junto com os ticks, então
    // o resultado visual é idêntico em x1, x2 e x4.
    const delta = Math.max(0, simMs);
    juice.update(delta);
    reactions.update(delta);
  }

  function render(state: SimState): void {
    resize();

    const scaleX = canvas.width / STAGE_WIDTH;
    const scaleY = canvas.height / STAGE_HEIGHT;
    ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);
    ctx.clearRect(0, 0, STAGE_WIDTH, STAGE_HEIGHT);

    drawBackground(ctx);

    const shake = juice.shake();
    ctx.save();
    ctx.translate(shake.x, shake.y);

    const heroOffset = juice.lungeOffset('hero') + juice.knockbackOffset('hero');
    const mobOffset = juice.lungeOffset('mob') + juice.knockbackOffset('mob');
    const heroDead = state.hero.hp <= 0;

    drawCombatant(ctx, HERO_RECT, heroOffset, HERO_COLOR, juice.flash('hero'), heroDead);

    if (state.mob !== null) {
      drawCombatant(
        ctx,
        MOB_RECT,
        mobOffset,
        mobColor(state.mob.mobId),
        juice.flash('mob'),
        false,
      );
      drawHpBar(
        ctx,
        MOB_RECT.x - 20,
        270,
        MOB_RECT.width + 40,
        14,
        state.mob.hp / state.mob.maxHp,
      );
      drawMobLabel(
        ctx,
        options.mobNames.get(state.mob.mobId) ?? state.mob.mobId,
        state.mob.level,
        MOB_RECT.x + MOB_RECT.width / 2,
        254,
        LABEL_COLOR,
      );
    }

    // A barra do herói fica em destaque: é a informação que precisa ser lida
    // sem esforço durante a luta.
    drawHeroHpBar(
      ctx,
      HERO_RECT.x - 15,
      246,
      HERO_RECT.width + 30,
      16,
      state.hero.hp,
      state.hero.maxHp,
    );
    drawLabel(
      ctx,
      `Herói · Nv ${state.progression.level}`,
      HERO_RECT.x + HERO_RECT.width / 2,
      218,
      LABEL_COLOR,
    );

    reactions.draw(ctx);
    ctx.restore();
  }

  return { handleEvents, update, render, resize };
}
