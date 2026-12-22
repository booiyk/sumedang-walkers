// Menjalankan alat/halaman.mjs seperti di GitHub Actions, di salinan proyek dan dengan Google tiruan.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const akar = fileURLToPath(new URL('../', import.meta.url));
const SITUS = 'https://contoh.github.io/sumedang-walkers';

function pasang(t, google) {
  const d = mkdtempSync(join(tmpdir(), 'sw-'));
  t.after(() => rmSync(d, { recursive: true, force: true }));
  for (const f of ['js', 'alat', 'package.json', 'index.html', 'acara.html', 'acara-jalan-sabtu.html']) cpSync(join(akar, f), join(d, f), { recursive: true });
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
