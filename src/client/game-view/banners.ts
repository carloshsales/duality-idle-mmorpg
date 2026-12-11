import { BANNER_COLOR, BANNER_MS } from './fx-config';
import { STAGE_WIDTH } from './stage';

/**
 * Faixas de aviso no centro da tela (subiu de nível, herói caiu).
 *
 * Cada faixa aparece, segura um instante e some. Tempo lógico (ms de simulação).
 */

export { BANNER_MS };

/** Uma faixa de aviso em tela. */
export interface Banner {
  readonly text: string;
  age: number;
}

/** Coleção de faixas de aviso. */
export interface Banners {
  /** Adiciona uma faixa. */
  push(banner: Banner): void;
  /** Avança a animação e remove as faixas expiradas. */
  update(deltaMs: number): void;
  /** Desenha as faixas vivas. */
  draw(ctx: CanvasRenderingContext2D): void;
}

/** Cria a coleção de faixas de aviso. */
export function createBanners(): Banners {
  let banners: Banner[] = [];

  return {
    push(banner) {
      banners.push(banner);
    },
    update(deltaMs) {
      for (const banner of banners) {
        banner.age += deltaMs;
      }
      banners = banners.filter((banner) => banner.age < BANNER_MS);
    },
    draw(ctx) {
      for (const banner of banners) {
        const progress = banner.age / BANNER_MS;
        const alpha = progress < 0.15 ? progress / 0.15 : 1 - (progress - 0.15) / 0.85;
        ctx.save();
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.font = '800 44px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 7;
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.8)';
        ctx.strokeText(banner.text, STAGE_WIDTH / 2, 110);
        ctx.fillStyle = BANNER_COLOR;
        ctx.fillText(banner.text, STAGE_WIDTH / 2, 110);
        ctx.restore();
      }
    },
  };
}
