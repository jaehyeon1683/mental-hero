import { formatBig } from '../utils/format-helpers.js';

// 단순한 숫자 래퍼. 향후 진짜 BigInt 도입을 가정한 인터페이스.
export default class BigNumber {
  static format(n) {
    return formatBig(n);
  }

  static safe(n) {
    if (!Number.isFinite(n)) return 0;
    if (n < 0) return 0;
    return n;
  }

  static cap(n, max = Number.MAX_SAFE_INTEGER) {
    return Math.min(BigNumber.safe(n), max);
  }
}
