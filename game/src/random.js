// ROLLING BOIL — random.js
// One job: the deterministic seeded random number generator.
// Mulberry32: small, fast, and fully reproducible from one seed, so seed
// 1740 always deals the same orders, the same refit cards and the same
// passengers. No Math.random anywhere in the game.

export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pickFrom(rng, list) {
  if (!list.length) throw new Error('pickFrom: empty list');
  return list[Math.floor(rng() * list.length)];
}

export function shuffleWith(rng, list) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = out[i]; out[i] = out[j]; out[j] = tmp;
  }
  return out;
}

export function intBetween(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}
