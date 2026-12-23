import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { lokal } from '../js/data.js';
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

// Di browser yang memblokir penyimpanan, menyebut localStorage saja sudah melempar kesalahan dan halamannya berhenti.
test('browser yang memblokir penyimpanan tidak menghentikan halaman', t => {
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw new Error('diblokir'); } });
  t.after(() => { delete globalThis.localStorage; });
  lokal.setItem('x', 1); lokal.removeItem('x');
  assert.equal(lokal.getItem('x'), null);
  simpanDraf(lokal, 'a', { isian: {} }); assert.equal(ambilDraf(lokal, 'a'), null);
  const folder = new URL('../js/', import.meta.url);
  for (const f of readdirSync(folder).filter(f => f !== 'data.js')) assert.doesNotMatch(readFileSync(new URL(f, folder), 'utf8'), /\b(local|session)Storage\b/, `${f}: pakai lokal atau sesi dari js/data.js`);
});
