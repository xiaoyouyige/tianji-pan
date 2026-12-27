// 可复现的伪随机数：种子由四柱、问念、起念时刻与浏览器随机盐拼成。
// 同一份卦历记录凭 seed 可完全复现六爻。

export function xmur3(str) {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return function next() {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return h >>> 0;
  };
}

export function sfc32(a, b, c, d) {
  return function next() {
    a >>>= 0; b >>>= 0; c >>>= 0; d >>>= 0;
    let t = (a + b) | 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) | 0;
    c = (c << 21) | (c >>> 11);
    d = (d + 1) | 0;
    t = (t + d) | 0;
    c = (c + t) | 0;
    return t >>> 0;
  };
}

export function seededRandom(seed) {
  const seedFn = xmur3(String(seed));
  const rng = sfc32(seedFn(), seedFn(), seedFn(), seedFn());
  for (let i = 0; i < 12; i++) rng();
  return rng;
}

export function secureNonce(bytes = 12) {
  const arr = new Uint8Array(bytes);
  if (globalThis.crypto && typeof globalThis.crypto.getRandomValues === 'function') {
    globalThis.crypto.getRandomValues(arr);
  } else {
    for (let i = 0; i < bytes; i++) arr[i] = Math.floor(Math.random() * 256);
  }
  return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function makeSeed({ question, category, createdAt, pillars, nonce }) {
  const p = pillars?.pillars || pillars;
  const gz = p ? `${p.year?.gz}${p.month?.gz}${p.day?.gz}${p.hour?.gz}` : '';
  return [
    gz,
    String(createdAt),
    category || 'general',
    String(question || '').replace(/\s+/g, ' ').trim().slice(0, 200),
    nonce || '',
  ].join('|');
}

/**
 * 依三枚一爻的概率生成六爻（自下而上）。
 * 三阳=老阳9，二阳=少阴8，一阳=少阳7，零阳=老阴6。
 * 对应三枚铜钱法概率：老阴 1/8、少阳 3/8、少阴 3/8、老阳 1/8。
 */
export function castLineValues(seed) {
  const rng = seededRandom(seed);
  const values = [];
  for (let i = 0; i < 6; i++) {
    let yangCount = 0;
    for (let j = 0; j < 3; j++) yangCount += rng() & 1;
    values.push(6 + yangCount);
  }
  return values;
}
