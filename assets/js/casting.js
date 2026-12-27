// 时占的完整取象流程：四柱为根、种子为机、动爻保底、避开近期重复。
import { makeSeed, castLineValues, secureNonce } from './random.js';
import { valuesToBinary, applyMovingGuard } from './liuyao.js';

/**
 * 依同一「起念时刻 + 问念 + 类别」取出一卦。
 * - 仅改变随机盐后重取，以避开 recentBaseIds 中的近期本卦（最多 attemptLimit 次）。
 * - movingGuard 开启时，六爻皆静会以日支、时支补一发动之爻。
 * 本轮用于重取的 seed / nonce 会被保留，因此整条记录可复现。
 */
export function drawTimeCast({
  createdAt,
  question = '',
  categoryId = 'general',
  pillars,
  store,
  recentBaseIds = [],
  movingGuard = true,
  attemptLimit = 48,
  nonceFn = secureNonce,
}) {
  if (!pillars || !store || !store.byBinary) throw new Error('缺少排历或卦象数据');
  const recent = new Set(recentBaseIds.filter((id) => id !== undefined && id !== null));
  let last = null;
  for (let attempt = 1; attempt <= attemptLimit; attempt++) {
    const nonce = nonceFn(12);
    const seed = makeSeed({ question, category: categoryId, createdAt, pillars, nonce });
    const rawValues = castLineValues(seed);
    const guard = applyMovingGuard(rawValues, pillars, { enabled: movingGuard });
    const values = guard.values;
    const baseId = store.byBinary[valuesToBinary(values)].id;
    last = {
      values,
      seed,
      nonce,
      baseId,
      attempts: attempt,
      guardApplied: guard.applied,
      guardPosition: guard.applied ? guard.index + 1 : null,
    };
    if (!recent.has(baseId)) return last;
  }
  // 极端情况下仍落入近期集合，也返回最后一卦（比无限循环更可控）。
  return last;
}
