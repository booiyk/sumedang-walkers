import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { batasWaktu, terakhir, campurWarna, warnaTampilan, VARIABEL_WARNA } from '../js/data.js';

// Website harus jalan di iPhone sejak iOS 15 (iPhone 6s, 7, dan SE lama tidak bisa lebih baru dari itu).
const baca = p => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const isi = (folder, akhiran) => readdirSync(new URL(`../${folder}`, import.meta.url)).filter(f => f.endsWith(akhiran)).map(f => [`${folder}/${f}`, baca(`${folder}/${f}`)]);

test('kode tidak memakai pola yang membuat iPhone lama gagal membaca seluruh berkasnya', () => {
  for (const [f, s] of isi('js', '.js')) {
    assert.doesNotMatch(s, /\(\?<[!=]/, `${f}: lookbehind baru ada di iOS 16.4`);
    assert.doesNotMatch(s, /\.at\(-?\d/, `${f}: .at() baru ada di iOS 15.4, pakai terakhir()`);
    assert.doesNotMatch(s, /AbortSignal\.timeout\(/, `${f}: baru ada di iOS 16, pakai batasWaktu()`);
  }
});

// Menulis sebuah sifat dua kali hanya berguna kalau nilai barunya tidak berisi var(). Dengan var(), browser lama baru tahu
// nilainya salah setelah cadangannya dibuang (pernah membuat foto acara setinggi 0). Yang butuh var() dipasang lewat @supports.
test('gaya yang belum dikenal iPhone lama punya cadangan yang benar-benar berlaku', () => {
  const baru = /\d(svh|dvh|lvh)\b/;
  for (const [f, s] of isi('css', '.css')) {
    assert.doesNotMatch(s, /color-mix\(/, `${f}: color-mix() baru ada di iOS 16.2, pakai warna turunan di :root`);
    const css = s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@supports[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '');
    for (const [, blok] of css.matchAll(/\{([^{}]*)\}/g)) {
      const baris = blok.split(';').map(x => x.trim()).filter(Boolean).map(x => [x.slice(0, x.indexOf(':')).trim(), x.slice(x.indexOf(':') + 1).trim()]);
      const asing = ([nama, nilai]) => baru.test(nilai) || (nama === 'overflow' && nilai === 'clip');
      baris.forEach(([nama, nilai], i) => {
        if (!asing([nama, nilai])) return;
        assert.doesNotMatch(nilai, /var\(/, `${f}: cadangan "${nama}: ${nilai}" tidak berlaku karena ada var()`);
        assert.ok(baris.slice(0, i).some(b => b[0] === nama && !asing(b)), `${f}: "${nama}: ${nilai}" belum punya cadangan`);
      });
    }
  }
});

test('warna turunan di :root sama dengan hitungannya, dan ikut berganti kalau admin mengganti warna', () => {
  const akar = baca('css/style.css').match(/:root \{([\s\S]*?)\n\}/)[1];
  const bawaan = k => akar.match(new RegExp(`${k}: ([^;]+);`))?.[1];
  const sama = warnaTampilan({ warna_utama: bawaan('--orange'), warna_latar: bawaan('--bg') });
  assert.ok(Object.keys(sama).length >= 8);
  for (const [k, v] of Object.entries(sama)) assert.equal(bawaan(k), v, k);
  assert.deepEqual(warnaTampilan({}), {});
  const biru = warnaTampilan({ warna_utama: '#4da3ff' });
  assert.equal(biru['--orange'], '#4da3ff');
  assert.equal(biru['--bg'], undefined);
  for (const k of ['--peralihan', '--orange-tua', '--orange-gelap', '--orange-terang', '--orange-samar', '--sabtu-gelap']) assert.notEqual(biru[k], bawaan(k), k);
  for (const k of Object.keys({ ...sama, ...biru })) assert.ok(VARIABEL_WARNA.includes(k), k);
});

test('batasWaktu tetap membatalkan walau browsernya belum punya fitur bawaannya', async () => {
  const asli = AbortSignal.timeout;
  try {
    AbortSignal.timeout = undefined;
    const s = batasWaktu(15);
    assert.equal(s.aborted, false);
    await new Promise(r => setTimeout(r, 40));
    assert.equal(s.aborted, true);
  } finally { AbortSignal.timeout = asli; }
});

test('kolom cari di halaman panitia tidak memakai tampilan bawaan Safari lama, yang putih sehingga ketikannya tidak terbaca', () => {
  assert.match(baca('panitia.html'), /<input id="cari" type="search"/);
  assert.match(baca('css/panitia.css'), /\.absen input\[type="search"\] \{[^}]*-webkit-appearance: none;/);
});

test('terakhir dan campurWarna', () => {
  assert.equal(terakhir([1, 2, 3]), 3);
  assert.equal(terakhir([]), undefined);
  assert.equal(campurWarna('#ffffff', '#000000', .5), '#808080');
  assert.equal(campurWarna('#fe4119', '#160503', 1), '#fe4119');
});
