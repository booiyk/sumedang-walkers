import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fallbackEvents, fallbackSettings, fallbackFormulir, fallbackTanya } from '../js/fallback.js';
import { formHtml, cekHtml } from '../js/form.js';
import { bacaFormulir, nomorSalin } from '../js/formulir.js';
import { petaHtml } from '../js/peta.js';

const akar = new URL('../', import.meta.url), baca = f => readFileSync(new URL(f, akar), 'utf8');
const keluar = h => [...h.matchAll(/(?:href="|https?:\/\/)[^"'\s<`]*/g)].map(m => m[0].replace('href="', '')).filter(u => /^(https?:|tel:|mailto:)/.test(u));

test('halaman hanya memuat link keluar ke Instagram', () => {
  for (const f of readdirSync(akar).filter(f => f.endsWith('.html'))) {
    const link = [...baca(f).matchAll(/<a\b[^>]*href="(https?:[^"]*|tel:[^"]*|mailto:[^"]*)"/g)].map(m => m[1]);
    assert.deepEqual(link.filter(u => !u.startsWith('https://www.instagram.com/sumedang_walkers')), [], f);
  }
});

test('grup WhatsApp tersembunyi sampai link-nya diisi panitia', () => {
  for (const f of ['index.html', 'acara.html']) for (const [a] of baca(f).matchAll(/<a\b[^>]*data-link="grup"[^>]*>/g)) assert.match(a, / hidden/, f);
});

test('data contoh: tanpa nomor WhatsApp, dan link keluarnya hanya Instagram', () => {
  const s = JSON.stringify([fallbackEvents, fallbackSettings, fallbackFormulir, fallbackTanya]);
  assert.deepEqual(keluar(s).filter(u => !u.includes('instagram.com/sumedang_walkers')), []);
  assert.equal(fallbackSettings.link_grup_wa, '');
  assert.equal(fallbackSettings.wa_admin_utama, '');
  assert.ok(!/grup WhatsApp/i.test(s), 'tidak mengarahkan ke grup yang belum ada link-nya');
});

test('formulir dan peta tanpa nomor contoh dan tanpa link keluar', () => {
  for (const ev of fallbackEvents) {
    const h = formHtml(ev, bacaFormulir(fallbackFormulir, ev.id, '2026-12-22'), { tujuan: '', tombol: 'Kirim' }) + cekHtml(true) + petaHtml('Alun-alun', []);
    assert.ok(!/\b08\d{2}[\s-]?\d{3}/.test(h), ev.id);
    assert.deepEqual(keluar(h).filter(u => !u.includes('w3.org')), [], ev.id);
    assert.match(h, /© OpenStreetMap/, 'sumber peta tetap disebut');
  }
});

test('nomor rekening tidak ada di website selama pendaftaran belum aktif', () => {
  assert.deepEqual(fallbackFormulir.flatMap(q => String(q.pilihan || '').split(' | ')).filter(nomorSalin), []);
});
