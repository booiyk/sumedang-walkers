import test from 'node:test';
import assert from 'node:assert/strict';
import { simpanDraf, ambilDraf, hapusDraf } from '../js/draf.js';

const toko = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: k => m.delete(k), m }; };

test('draf kembali per acara, dan hilang setelah dihapus', () => {
  const t = toko(); simpanDraf(t, 'a', { isian: { Nama: 'Rina' } }, 0);
  assert.deepEqual(ambilDraf(t, 'a', 1000).isian, { Nama: 'Rina' });
  assert.equal(ambilDraf(t, 'b', 1000), null);
  hapusDraf(t, 'a'); assert.equal(ambilDraf(t, 'a', 1000), null);
});

test('draf lebih dari sehari dibuang, dari acara mana pun', () => {
  const t = toko(); simpanDraf(t, 'a', { isian: { Nama: 'Rina' } }, 0);
  assert.equal(ambilDraf(t, 'a', 25 * 3600e3), null);
  assert.equal(t.m.size, 0);
});

test('penyimpanan rusak atau diblokir tidak mengganggu', () => {
  const blokir = { getItem() { throw new Error(); }, setItem() { throw new Error(); }, removeItem() { throw new Error(); } };
  simpanDraf(blokir, 'a', { isian: {} }, 0); hapusDraf(blokir, 'a');
  assert.equal(ambilDraf(blokir, 'a', 0), null);
  const t = toko(); t.setItem('sw-draf', 'bukan json'); assert.equal(ambilDraf(t, 'a', 0), null);
});
