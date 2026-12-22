// Gambar pratinjau (1200×630) untuk link yang dibagikan di WhatsApp: nama, tanggal, dan jarak tiap acara.
// Digambar oleh Chrome tanpa jendela saat website dipasang. Kalau Chrome tidak ada atau gagal, acaranya memakai assets/img/og.jpg.
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { esc } from '../js/ui.js';

const akar = fileURLToPath(new URL('../', import.meta.url));
const TIPE = { woff2: 'font/woff2', webp: 'image/webp', svg: 'image/svg+xml', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png' };
const sisip = f => `data:${TIPE[f.split('.').pop().toLowerCase()]};base64,${readFileSync(join(akar, f)).toString('base64')}`;
const fotoAman = u => { try { return /^https:\/\//.test(u) ? u : /^assets\/[\w./-]+$/.test(u) && !u.includes('..') ? sisip(u) : ''; } catch { return ''; } };

export const isiGambar = ({ nama, besar = '', kecil = '', foto = '' }) => `<!DOCTYPE html><meta charset="utf-8"><style>
@font-face { font-family: A; src: url(${sisip('assets/fonts/archivo-var.woff2')}); font-weight: 100 900; font-stretch: 62% 125%; }
@font-face { font-family: I; src: url(${sisip('assets/fonts/inter-latin-600-normal.woff2')}); }
* { box-sizing: border-box; margin: 0; }
body { position: relative; width: 1200px; height: 630px; overflow: hidden; background: #fe4119; color: #f4f1ec; font: 34px/1.25 I, sans-serif; }
img.f { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: 50% 35%; filter: grayscale(1) contrast(1.35) brightness(1.15); mix-blend-mode: multiply; }
.g { position: absolute; inset: 0; background: linear-gradient(rgb(22 5 3 / .72), rgb(22 5 3 / .15) 50%, rgb(22 5 3 / .82) 78%, rgb(22 5 3 / .92)); }
h1, b { font-family: A, sans-serif; font-weight: 900; font-stretch: 72%; text-transform: uppercase; line-height: .86; }
h1 { position: absolute; left: 48px; top: 44px; width: 1104px; font-size: 230px; text-wrap: balance; overflow-wrap: anywhere; }
.b { position: absolute; left: 48px; right: 48px; bottom: 40px; display: flex; justify-content: space-between; align-items: flex-end; gap: 40px; }
b { display: block; margin-bottom: 14px; font-size: 76px; color: #fe4119; white-space: nowrap; }
.b img { flex: none; width: 210px; }
</style><body>${foto ? `<img class="f" src="${esc(foto)}" onerror="this.remove()">` : ''}<div class="g"></div><h1>${esc(nama)}</h1>
<div class="b"><p>${besar ? `<b>${esc(besar)}</b>` : ''}${esc(kecil)}</p><img src="${sisip('assets/img/logo.svg')}"></div>`;

// Tunggu huruf dan foto, lalu kecilkan judul sampai muat.
const PASKAN = `(async () => {
  await Promise.race([Promise.all([document.fonts.load('900 80px A'), document.fonts.load('20px I'), ...[...document.images].map(i => i.decode().catch(() => {}))]), new Promise(r => setTimeout(r, 8000))]);
  const h = document.querySelector('h1');
  for (let u = 230; u > 60 && (h.offsetHeight > 345 || h.scrollWidth > h.clientWidth); u -= 4) h.style.fontSize = u + 'px';
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
})()`;

// Chrome diajak bicara lewat pipa (DevTools Protocol), jadi tidak perlu memasang paket apa pun.
function bukaChrome(program) {
  const profil = mkdtempSync(join(tmpdir(), 'sw-chrome-'));
  const p = spawn(program, ['--headless=new', '--remote-debugging-pipe', '--hide-scrollbars', '--disable-gpu', '--no-first-run', '--disable-background-networking', `--user-data-dir=${profil}`, ...(process.getuid?.() === 0 ? ['--no-sandbox'] : [])], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });
  const tunggu = new Map();
  let no = 0, sisa = '', mati;
  const putus = e => { mati ??= e; for (const [, t] of tunggu) t.gagal(mati); tunggu.clear(); };
  p.on('error', putus); p.on('exit', () => putus(new Error('Chrome berhenti')));
  p.stdio[3].on('error', putus); p.stdio[4].on('error', putus);
  p.stdio[4].setEncoding('utf8').on('data', d => {
    const bagian = (sisa + d).split('\0');
    sisa = bagian.pop();
    for (const x of bagian) {
      const m = JSON.parse(x), t = tunggu.get(m.id);
      if (!t) continue;
      tunggu.delete(m.id);
      if (m.error) t.gagal(new Error(m.error.message)); else t.ok(m.result);
    }
  });
  const kirim = (method, params = {}, sessionId) => new Promise((ok, gagal) => {
    if (mati) { gagal(mati); return; }
    const id = ++no, batas = setTimeout(() => { tunggu.delete(id); gagal(new Error(`${method} terlalu lama`)); }, 15000);
    tunggu.set(id, { ok: v => { clearTimeout(batas); ok(v); }, gagal: e => { clearTimeout(batas); gagal(e); } });
    p.stdio[3].write(JSON.stringify({ id, method, params, sessionId }) + '\0');
  });
  const tutup = async () => {
    if (p.exitCode === null && p.pid) { const selesai = new Promise(r => { p.once('exit', r); }); p.kill('SIGKILL'); await selesai; }
    try { rmSync(profil, { recursive: true, force: true, maxRetries: 3 }); } catch { /* folder sementara */ }
  };
  return { kirim, tutup };
}

// daftar: [{ id, nama, besar, kecil, foto }]. Hasil: id yang gambarnya jadi, ditulis ke folder/<id>.jpg.
export async function buatGambar(daftar, folder, program = process.env.CHROME) {
  const jadi = [];
  if (!program) return jadi;
  const c = bukaChrome(program);
  try {
    const { targetId } = await c.kirim('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await c.kirim('Target.attachToTarget', { targetId, flatten: true });
    const k = (m, p) => c.kirim(m, p, sessionId);
    await k('Emulation.setDeviceMetricsOverride', { width: 1200, height: 630, deviceScaleFactor: 1, mobile: false });
    const { frameTree } = await k('Page.getFrameTree');
    mkdirSync(folder, { recursive: true });
    for (const d of daftar) {
      await k('Page.setDocumentContent', { frameId: frameTree.frame.id, html: isiGambar({ ...d, foto: fotoAman(d.foto || '') }) });
      await k('Runtime.evaluate', { expression: PASKAN, awaitPromise: true });
      const { data } = await k('Page.captureScreenshot', { format: 'jpeg', quality: 80 });
      writeFileSync(join(folder, `${d.id}.jpg`), Buffer.from(data, 'base64'));
      jadi.push(d.id);
    }
  } catch (e) { console.warn(`Gambar pratinjau: ${jadi.length} dari ${daftar.length} jadi (${e.message}). Sisanya memakai gambar umum.`); }
  await c.tutup();
  return jadi;
}
