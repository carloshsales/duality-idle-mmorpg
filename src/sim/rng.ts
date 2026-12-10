/** Gerador pseudoaleatório determinístico que devolve valores em [0, 1). */
export type Rng = () => number;

/**
 * Cria um RNG mulberry32 com a semente informada.
 *
 * A mesma semente sempre produz a mesma sequência de números.
 */
export function mulberry32(seed: number): Rng {
  let state = seed >>> 0;

  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
