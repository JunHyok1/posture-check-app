// Variant numbers select surface colors and patterns, never a mesh or rig.
export const items = [
  ['league', 'top', 1, '블루 리그', 60],
  ['forest', 'top', 2, '포레스트', 80],
  ['dusk', 'top', 3, '선셋 클럽', 120],
  ['track', 'bottom', 1, '트랙 팬츠', 60],
  ['tiger', 'face', 1, '호랑이', 100],
  ['rush', 'top', 4, '레이싱', 90],
  ['field', 'bottom', 2, '카모 팬츠', 100],
  ['fox', 'face', 2, '여우 가면', 140],
  ['lilac', 'top', 5, '라일락', 80],
  ['denim', 'bottom', 3, '워시드 진', 70],
  ['neon', 'face', 3, '네온 마스크', 160],
  ['sky', 'top', 0, '기본 상체', 0],
  ['navy', 'bottom', 0, '기본 드로즈', 0],
  ['plain', 'face', 0, '기본 얼굴', 0],
].map(([id, slot, variant, name, cost]) => ({ id, slot, variant, name, cost }));
const byId = new Map(items.map((item) => [item.id, item]));
const entryPrice = Math.min(...items.filter((i) => i.cost > 0).map((i) => i.cost));
export const rates = {
  welcome: entryPrice,
  check: Math.round(entryPrice / 3),
  gain: Math.round(entryPrice / 6),
};
export const baseLook = { top: 'sky', bottom: 'navy', face: 'plain' };
export function walletFrom(raw) {
  const owned = items
    .filter((i) => !i.cost || (Array.isArray(raw?.owned) && raw.owned.includes(i.id)))
    .map((i) => i.id);
  const look = { ...baseLook };
  for (const slot of Object.keys(look)) {
    const id = raw?.look?.[slot];
    if (owned.includes(id) && byId.get(id)?.slot === slot) look[slot] = id;
  }
  return {
    coins: Number.isSafeInteger(raw?.coins) ? Math.max(0, raw.coins) : rates.welcome,
    owned,
    look,
    last: Number.isFinite(raw?.last) ? raw.last : 0,
  };
}
export function variants(look) {
  return ['top', 'bottom', 'face'].map((slot) => byId.get(look[slot])?.variant || 0);
}
export function wear(wallet, id, buy = false) {
  const item = byId.get(id);
  if (!item) return null;
  const owned = wallet.owned.includes(id);
  if (!owned && (!buy || wallet.coins < item.cost)) return null;
  return {
    ...wallet,
    coins: wallet.coins - (owned ? 0 : item.cost),
    owned: owned
      ? wallet.owned
      : items.filter((i) => i.id === id || wallet.owned.includes(i.id)).map((i) => i.id),
    look: { ...wallet.look, [item.slot]: id },
  };
}
export function reward(wallet, record, previous) {
  if (
    !Number.isFinite(record?.created) ||
    record.created <= wallet.last ||
    !(record.valid >= 20) ||
    (!Number.isFinite(record.score) && !record.tracking) ||
    record.score < 0 ||
    record.score > 100
  )
    return null;
  const bonus =
    Number.isFinite(record.score) && Number.isFinite(previous?.score) && record.score > previous.score
      ? rates.gain
      : 0;
  const total = rates.check + bonus;
  return { total, bonus, wallet: { ...wallet, coins: wallet.coins + total, last: record.created } };
}
