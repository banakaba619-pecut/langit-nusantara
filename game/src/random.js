// Seeded randomness: the same seed always builds the same islands, rings and
// weather, so a screenshot or a replay is reproducible.

/** mulberry32: a small fast seeded PRNG. */
export function createRandom(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Smooth 2D value noise from a seeded grid, for island heightmaps. */
export function createNoise(seed) {
  const rand = createRandom(seed);
  const size = 64;
  const grid = new Float32Array(size * size);
  for (let i = 0; i < grid.length; i++) grid[i] = rand();
  const smooth = (t) => t * t * (3 - 2 * t);
  return function noise(x, y) {
    const gx = Math.floor(x);
    const gy = Math.floor(y);
    const fx = smooth(x - gx);
    const fy = smooth(y - gy);
    const at = (ix, iy) => grid[((iy % size + size) % size) * size + ((ix % size + size) % size)];
    const a = at(gx, gy);
    const b = at(gx + 1, gy);
    const c = at(gx, gy + 1);
    const d = at(gx + 1, gy + 1);
    return (a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy) * 2 - 1;
  };
}

/** Pick one of an array's items with a seeded random. */
export function pick(rand, items) {
  return items[Math.floor(rand() * items.length)];
}
