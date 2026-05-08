// 큰 숫자 짧게 표기 (1.5K, 23.4M, 1.23B...)
const SUFFIX = ['', 'K', 'M', 'B', 'T', 'aa', 'ab', 'ac', 'ad', 'ae'];

export function formatBig(n) {
  if (!Number.isFinite(n)) return '∞';
  if (n < 0) return '-' + formatBig(-n);
  if (n < 1000) return Math.floor(n).toString();
  let i = 0;
  let v = n;
  while (v >= 1000 && i < SUFFIX.length - 1) {
    v /= 1000;
    i++;
  }
  return v.toFixed(v < 10 ? 2 : v < 100 ? 1 : 0) + SUFFIX[i];
}

export function formatTime(sec) {
  if (!Number.isFinite(sec)) return '0초';
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = s % 60;
  if (h > 0) return `${h}시간 ${m}분`;
  if (m > 0) return `${m}분 ${ss}초`;
  return `${ss}초`;
}

export function pickRandom(arr) {
  if (!arr || arr.length === 0) return null;
  return arr[Math.floor(Math.random() * arr.length)];
}
