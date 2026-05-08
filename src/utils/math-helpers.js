export function clamp(v, lo, hi) {
  if (v < lo) return lo;
  if (v > hi) return hi;
  return v;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function chance(p) {
  return Math.random() < p;
}

export function safeNum(v, def = 0) {
  return Number.isFinite(v) ? v : def;
}
