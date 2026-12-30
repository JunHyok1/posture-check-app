import test from 'node:test';
import assert from 'node:assert/strict';
import { items, walletFrom, rates, reward, wear, variants } from '../src/wardrobe.mjs';
const shot = (created, score = 71, valid = 30) => ({ created, score, valid });
test('a new or migrated wardrobe starts with three basics and one entry purchase', () => {
  const wallet = walletFrom();
  assert.equal(wallet.coins, Math.min(...items.filter((i) => i.cost).map((i) => i.cost)));
  assert.equal(new Set(items.map((i) => i.id)).size, items.length);
  assert.deepEqual(variants(wallet.look), [0, 0, 0]);
  assert.equal(rates.check * 3, wallet.coins);
  assert.deepEqual(walletFrom({ ...wallet, look: { top: 'track', bottom: 'track', face: 'navy' } }), wallet);
});
test('each successful analysis pays once, with a strict gain over the most recent saved score', () => {
  const start = walletFrom();
  const first = reward(start, shot(10));
  assert.equal(first.total, rates.check);
  assert.equal(reward(first.wallet, shot(10)), null);
  assert.equal(reward(first.wallet, shot(9)), null);
  assert.equal(reward(first.wallet, shot(11, 87, 19)), null);
  assert.equal(reward(first.wallet, shot(11, NaN)), null);
  for (const score of [0, 65, 71, 72, 100]) {
    const paid = reward(first.wallet, shot(12, score), shot(10));
    assert.equal(paid.total, rates.check + (score > 71 ? rates.gain : 0));
    assert.equal(paid.wallet.coins, first.wallet.coins + paid.total);
  }
});
test('only purchases debit coins and a saved look survives a restart without record history', () => {
  const start = walletFrom();
  assert.equal(wear(start, 'track'), null);
  assert.equal(wear(start, 'neon', true), null);
  assert.equal(wear(start, 'unknown', true), null);
  const bought = wear(start, 'track', true);
  assert.equal(start.coins, 60);
  assert.equal(bought.coins, 0);
  const basic = wear(bought, 'navy');
  assert.deepEqual(walletFrom(JSON.parse(JSON.stringify(basic))), basic);
  assert.deepEqual(wear(basic, 'track'), bought);
  assert.deepEqual(wear(bought, 'track', true), bought);
});
test('every item changes exclusively the material index of its slot', () => {
  const wallet = walletFrom({ coins: 10000 });
  for (const item of items) {
    const next = wear(wallet, item.id, true);
    assert.equal(next.coins, wallet.coins - item.cost);
    assert.deepEqual(
      variants(next.look),
      ['top', 'bottom', 'face'].map((k) => (k === item.slot ? item.variant : 0)),
    );
  }
});
