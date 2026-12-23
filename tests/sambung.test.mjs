import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { periksa, pasangAlamat } from '../alat/sambung.mjs';
import { alamatIsi } from '../js/store.js';
import { fallbackEvents, fallbackFormulir } from '../js/fallback.js';

const URL_BENAR = 'https://script.google.com/macros/s/AKfycbx_Contoh-123/exec';
const ISI = { ok: true, acara: [fallbackEvents.find(e => !e.contoh)], formulir: fallbackFormulir, dokumentasi: [], tanya: [], pengaturan: { wa_admin_utama: '081234567890' } };
const google = (isi = ISI, kirim = { ok: false, tampil: true, pesan: 'Pendaftaran tidak ditemukan.' }) => async (url, o = {}) => {
  const x = o.method === 'POST' ? kirim : isi;
  return new Response(typeof x === 'string' ? x : JSON.stringify(x));
};
const HARI = '2026-12-22';

test('link yang benar diterima, dan spasi di ujungnya dibuang', async () => {
  const h = await periksa(`  ${URL_BENAR}\n`, google(), HARI);
  assert.equal(h.galat, '');
  assert.equal(h.url, URL_BENAR);
  assert.deepEqual(h.catatan, []);
});

test('link yang salah ditolak dengan alasan yang bisa diikuti, tanpa menghubungi siapa pun', async () => {
  const jangan = async () => { throw new Error('tidak boleh dihubungi'); };
  for (const [url, alasan] of [
    ['', /kosong/], ['https://docs.google.com/spreadsheets/d/abc/edit', /link Spreadsheet/], ['https://script.google.com/macros/s/AKfycbx/dev', /\/exec/],
    ['https://script.google.com/home/projects/abc/edit', /\/exec/], ["https://script.google.com/macros/s/x';alert(1)//exec", /\/exec/], ['https://jahat.example/macros/s/abc/exec', /\/exec/],
  ]) assert.match((await periksa(url, jangan, HARI)).galat, alasan, url);
});

test('website menyebut dirinya saat membaca Spreadsheet; pemeriksa link tidak, jadi tandanya belum menyala', async () => {
  const isi = {};
  Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, value: { getItem: k => isi[k] ?? null, setItem: (k, v) => { isi[k] = v; } } });
  try {
    assert.equal(alamatIsi('jalan-sabtu', URL_BENAR), `${URL_BENAR}?dari=website&lihat=jalan-sabtu`);
    assert.equal(alamatIsi('jalan-sabtu', URL_BENAR), `${URL_BENAR}?dari=website`, 'halaman dihitung sekali per kunjungan');
    assert.equal(alamatIsi('', URL_BENAR), `${URL_BENAR}?dari=website`);
  } finally { delete globalThis.sessionStorage; }
  const dibuka = [];
  await periksa(URL_BENAR, (u, o) => { dibuka.push(u); return google()(u, o); }, HARI);
  assert.deepEqual(dibuka, [URL_BENAR, URL_BENAR]);
});

test('akses belum "Siapa saja", tab hilang, atau Google mati: tidak disambungkan', async () => {
  assert.match((await periksa(URL_BENAR, google('<!DOCTYPE html><title>Sign in</title>'), HARI)).galat, /Siapa saja/);
  assert.match((await periksa(URL_BENAR, async () => new Response('<html>', { status: 404 }), HARI)).galat, /tidak ditemukan/);
  assert.match((await periksa(URL_BENAR, google({ ok: false }), HARI)).galat, /siapkan/);
  assert.match((await periksa(URL_BENAR, google({ ...ISI, acara: [] }), HARI)).galat, /tab Acara/);
  assert.match((await periksa(URL_BENAR, async () => { throw new Error('putus'); }, HARI)).galat, /putus/);
  assert.match((await periksa(URL_BENAR, google(ISI, { ok: false }), HARI)).galat, /pendaftaran/);
});

test('yang belum diisi menjadi catatan, bukan penghalang', async () => {
  const h = await periksa(URL_BENAR, google({ ...ISI, pengaturan: {}, formulir: [] }), HARI);
  assert.equal(h.galat, '');
  assert.match(h.catatan.join('\n'), /wa_admin_utama/);
  assert.match(h.catatan.join('\n'), /Jalan Panjang with Eiger.*pertanyaan/);
  const lewat = await periksa(URL_BENAR, google(), '2027-06-01');
  assert.match(lewat.catatan.join('\n'), /belum ada acara/i);
});

test('alamat ditulis ke js/config.js tanpa mengubah baris lain', () => {
  const lama = readFileSync(new URL('../js/config.js', import.meta.url), 'utf8'), baru = pasangAlamat(lama, URL_BENAR);
  assert.ok(baru.includes(`export const SCRIPT_URL = '${URL_BENAR}';`));
  assert.equal(baru.split('\n').length, lama.split('\n').length);
  assert.equal(pasangAlamat(baru, URL_BENAR), baru);
  assert.throws(() => pasangAlamat('tidak ada apa-apa', URL_BENAR), /SCRIPT_URL/);
});
