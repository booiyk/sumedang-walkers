// Menjalankan alat/halaman.mjs seperti di GitHub Actions, di salinan proyek dan dengan Google tiruan.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const akar = fileURLToPath(new URL('../', import.meta.url));
const SITUS = 'https://contoh.github.io/sumedang-walkers';

function pasang(t, google) {
  const d = mkdtempSync(join(tmpdir(), 'sw-'));
  t.after(() => rmSync(d, { recursive: true, force: true }));
  for (const f of ['js', 'alat', 'package.json', 'index.html', 'acara.html', 'panitia.html', '404.html', 'acara-jalan-sabtu.html']) cpSync(join(akar, f), join(d, f), { recursive: true });
  const k = join(d, 'js/config.js');
  writeFileSync(k, readFileSync(k, 'utf8').replace(/SCRIPT_URL = '[^']*'/, "SCRIPT_URL = 'https://script.google.com/macros/s/tiruan/exec'").replace(/SITE_URL = '[^']*'/, "SITE_URL = ''"));
  writeFileSync(join(d, 'google.mjs'), `let ke = 0; globalThis.fetch = async () => { ke++; ${google} };`);
  const r = spawnSync(process.execPath, ['--import', './google.mjs', 'alat/halaman.mjs'], { cwd: d, encoding: 'utf8', env: { ...process.env, URL: SITUS, JEDA_MS: '1' } });
  return { ...r, ada: f => existsSync(join(d, f)), baca: f => readFileSync(join(d, f), 'utf8') };
}
const JAWAB = "return Response.json({ ok: true, acara: [{ id: 'jalan-baru', nama: 'Jalan Baru', tanggal: '2027-05-01' }] });";

test('Spreadsheet tidak terbaca: pemasangan gagal, supaya website yang sudah tampil tidak tertimpa', t => {
  const r = pasang(t, "throw new Error('Google mati');");
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stderr, /Google mati/);
  assert.equal(r.baca('js/halaman.js'), readFileSync(join(akar, 'js/halaman.js'), 'utf8'));
});

test('gangguan sesaat dicoba lagi', t => {
  const r = pasang(t, `if (ke < 3) throw new Error('putus'); ${JAWAB}`);
  assert.equal(r.status, 0, r.stderr);
  assert.ok(r.ada('acara-jalan-baru.html'));
});

test('alamat situs di dalam subfolder dipakai utuh untuk pratinjau link dan peta situs', t => {
  const r = pasang(t, JAWAB);
  assert.equal(r.status, 0, r.stderr);
  assert.ok(r.baca('acara-jalan-baru.html').includes(`property="og:url" content="${SITUS}/acara-jalan-baru.html"`));
  assert.ok(r.baca('index.html').includes(`property="og:image" content="${SITUS}/assets/img/og.jpg"`));
  assert.ok(r.baca('sitemap.xml').includes(`<loc>${SITUS}/acara-jalan-baru.html</loc>`));
});

test('halaman yang dipasang hanya menjalankan kode milik website ini', t => {
  const r = pasang(t, JAWAB), sidik = s => `'sha256-${createHash('sha256').update(s).digest('base64')}'`;
  assert.equal(r.status, 0, r.stderr);
  for (const f of ['index.html', 'acara.html', 'panitia.html', '404.html', 'acara-jalan-baru.html']) {
    const h = r.baca(f), aturan = h.match(/<meta http-equiv="Content-Security-Policy" content="([^"]*)">/)?.[1];
    assert.ok(aturan, f);
    assert.ok(h.indexOf('Content-Security-Policy') < h.search(/<script|<link/), 'aturannya harus sebelum script pertama');
    const skrip = aturan.split('; ').find(x => x.startsWith('script-src '));
    assert.ok(!skrip.includes("'unsafe-inline'") && !skrip.includes("'unsafe-eval'") && !skrip.includes('https:'), skrip);
    for (const [, atribut, isi] of h.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)) if (isi && !atribut.includes('ld+json')) assert.ok(skrip.includes(sidik(isi)), f);
    for (const [, isi] of h.matchAll(/ on\w+="([^"]*)"/g)) assert.ok(skrip.includes(sidik(isi)), `${f}: ${isi}`);
  }
});

test('halaman 404 berfungsi dari alamat sedalam apa pun', t => {
  const h = pasang(t, JAWAB).baca('404.html'), link = [...h.matchAll(/ (?:src|href)="([^"]*)"/g)].map(m => m[1]);
  assert.ok(link.length > 3);
  for (const l of link) assert.match(l, /^\/sumedang-walkers\/|^https:/, l);
});

test('kode yang membuat HTML tidak memakai atribut on..., karena akan diblokir', () => {
  for (const f of readdirSync(join(akar, 'js'))) assert.doesNotMatch(readFileSync(join(akar, 'js', f), 'utf8'), /<\w[^>]* on\w+="/, f);
});

test('layar peralihan tidak kosong: beranda dan halaman acara memuat jejak kaki yang sama', () => {
  const ambil = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8').match(/<div class="wipe"[\s\S]*?<\/div><\/div>/)?.[0];
  const beranda = ambil('index.html');
  assert.equal(beranda.match(/<use href="#jejak"/g).length, 9);
  for (const f of ['acara.html', 'acara-jalan-sabtu.html', 'panitia.html']) assert.equal(ambil(f), beranda, f);
});
