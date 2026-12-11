/**
 * Configuração central dos efeitos visuais de combate.
 *
 * Cores e durações ficam aqui para não se espalharem pelo código. Todas as
 * durações são em milissegundos do tempo lógico da simulação (ticks), não em
 * tempo de relógio: o cliente avança os efeitos pelo tempo de tick, então eles
 * funcionam igual em x1, x2 e x4.
 */

/** Liga ou desliga todos os efeitos visuais de combate de uma vez. */
export const FX_ENABLED = true;

// --- Ataque (investida / antecipação) ---

/** Fração do intervalo de ataque usada na animação do golpe. */
export const STRIKE_RATIO = 0.25;
/** Duração mínima da animação de golpe (ms lógicos). */
export const MIN_STRIKE_MS = 140;
/** Duração máxima da animação de golpe (ms lógicos). */
export const MAX_STRIKE_MS = 420;
/** Fração do intervalo reservada para a antecipação (recuo antes da investida). */
export const ANTICIPATION_RATIO = 0.28;
/** Distância da investida no alvo, em pixels do palco. */
export const LUNGE_DISTANCE = 22;
/** Recuo da antecipação, em pixels do palco. */
export const ANTICIPATION_DISTANCE = 7;

// --- Reação ao dano ---

/** Duração do flash branco ao ser atingido (ms lógicos). */
export const FLASH_MS = 160;
/** Duração do recuo ao ser atingido (ms lógicos). */
export const KNOCKBACK_MS = 220;
/** Distância do recuo ao ser atingido, em pixels do palco. */
export const KNOCKBACK_DISTANCE = 16;
/** Duração do tremor de tela em crítico (ms lógicos). */
export const SHAKE_MS = 260;
/** Intensidade do tremor de tela, em pixels do palco. */
export const SHAKE_STRENGTH = 7;

// --- Números de dano ---

/** Tempo de vida de um número flutuante (ms lógicos). */
export const FLOATER_MS = 850;
/** Tamanho da fonte do número de dano normal. */
export const DAMAGE_SIZE = 27;
/** Tamanho da fonte do número de dano crítico. */
export const CRIT_DAMAGE_SIZE = 38;
/** Cor do dano quando o herói é atingido (não crítico). */
export const HERO_DAMAGE_COLOR = '#ff6b6b';
/** Cor do dano quando o herói é atingido (crítico). */
export const HERO_CRIT_COLOR = '#ff9a6a';
/** Cor do dano quando o mob é atingido (não crítico). */
export const MOB_DAMAGE_COLOR = '#f8faff';
/** Cor do dano quando o mob é atingido (crítico). */
export const MOB_CRIT_COLOR = '#ffd24a';

/** Texto e cor do marcador de "derrotado". */
export const DEFEATED_COLOR = '#aab6d8';
/** Tamanho da fonte do texto de "derrotado". */
export const DEFEATED_SIZE = 18;

// --- Faixas de aviso ---

/** Tempo de vida de uma faixa de aviso (ms lógicos). */
export const BANNER_MS = 1_400;
/** Cor do texto das faixas de aviso. */
export const BANNER_COLOR = '#ffd76a';

// --- Popups de recompensa ---

/** Tempo de vida de um popup de recompensa (ms lógicos). */
export const REWARD_MS = 1_600;
/** Cor do popup de XP. */
export const XP_COLOR = '#7fd6ff';
/** Tamanho da fonte do popup de XP. */
export const XP_POPUP_SIZE = 26;
/** Tamanho da fonte do popup de drop. */
export const DROP_POPUP_SIZE = 24;
/** Cor do popup de drop, por grau do item. */
export const RARITY_COLORS = {
  comum: '#9fb0d8',
  incomum: '#57d68a',
  raro: '#ffd76a',
} as const;
