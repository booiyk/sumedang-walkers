// Pembuka: foto dua warna (hitam + oranye) yang saling membuka dari bawah ke atas.
// Tiap potongan diwarnai SEKALI ke kanvas, jadi saat menggulir HP tidak menghitung efek apa pun.
// Titik fokus tiap potongan (x, y: 0–1); z = perbesaran.
const CROPS = [
  { z: 1, x: .45, y: .85 }, { z: 1, x: .5, y: .6 }, { z: 1, x: .3, y: .4 },
  { z: 1, x: .55, y: .4 }, { z: 1, x: .5, y: .65 }, { z: 1, x: .5, y: .35 },
];

export const loadImg = src => new Promise(res => {
  const i = new Image();
  i.onload = () => res(i);
  i.onerror = () => res(null);
  i.src = src;
});

function grade(img, crop, w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  // Foto tegak di layar lebar hanya terlihat separuh: pertahankan bagian atas, tempat orangnya biasanya berada.
  const y = w > h && img.naturalHeight > img.naturalWidth ? .16 : crop.y;
  const s = Math.max(w / img.naturalWidth, h / img.naturalHeight) * crop.z;
  const iw = img.naturalWidth * s, ih = img.naturalHeight * s;
  g.drawImage(img, (w - iw) * crop.x, (h - ih) * y, iw, ih);
  const paint = (op, color) => { g.globalCompositeOperation = op; g.fillStyle = color; g.fillRect(0, 0, w, h); };
  paint('saturation', '#808080');            // hitam-putih
  g.globalCompositeOperation = 'multiply';   // pekatkan bayangan
  g.drawImage(c, 0, 0);
  paint('color-dodge', '#4a4a4a');           // angkat bagian terang
  paint('multiply', getComputedStyle(document.documentElement).getPropertyValue('--orange').trim()); // hitam + warna utama
  g.globalCompositeOperation = 'source-over';
  const shade = g.createLinearGradient(0, 0, 0, h);
  shade.addColorStop(0, 'rgba(22,5,3,.62)'); shade.addColorStop(.42, 'rgba(22,5,3,0)');
  shade.addColorStop(.72, 'rgba(22,5,3,0)'); shade.addColorStop(1, 'rgba(22,5,3,.85)');
  g.fillStyle = shade; g.fillRect(0, 0, w, h);
  return c;
}

const EASE = 'cubic-bezier(.76, 0, .18, 1)';

// Dua lapis bergantian. Bingkai naik sementara isinya bergerak berlawanan, jadi foto baru tampak
// "terbuka" di tempat. Semua hanya transform (WAAPI), dikerjakan GPU.
export async function createMontage(scene, srcs, still) {
  const box = scene.getBoundingClientRect();
  const w = Math.round(Math.min(box.width * Math.min(devicePixelRatio, 2), 1400));
  const h = Math.round(w * box.height / box.width);
  scene.innerHTML = '<div class="shot"><div></div></div><div class="shot"><div></div></div>';
  const layers = [...scene.children];
  const shots = [];
  const zoom = (shot, from, ms) => { if (!still) shot.animate([{ transform: `scale(${from})` }, { transform: 'scale(1)' }], { duration: ms, easing: 'cubic-bezier(.16, .6, .3, 1)', fill: 'backwards' }); };
  const first = await loadImg(srcs[0]);
  if (first) { shots.push(grade(first, CROPS[0], w, h)); layers[0].firstChild.append(shots[0]); }
  // Sisanya menyusul tanpa menahan halaman.
  const rest = (async () => {
    const imgs = [first, ...await Promise.all(srcs.slice(1).map(loadImg))].filter(Boolean);
    const total = imgs.length ? Math.max(imgs.length, 4) : 0;
    for (let i = shots.length; i < total; i++) {
      shots.push(grade(imgs[i % imgs.length], CROPS[i % CROPS.length], w, h));
      await new Promise(r => setTimeout(r, 0));
    }
  })();
  let at = 0, front = 0;
  return {
    rest,
    intro(delay) { if (shots[0] && !still) shots[0].animate([{ transform: 'scale(1.3)' }, { transform: 'scale(1)' }], { duration: 2200, delay, easing: 'cubic-bezier(.16, 1, .3, 1)', fill: 'backwards' }); },
    next() {
      if (shots.length < 2) return;
      at = (at + 1) % shots.length;
      const old = layers[front], now = layers[front ^= 1];
      now.firstChild.replaceChildren(shots[at]);
      now.style.zIndex = 2; old.style.zIndex = 1;
      now.style.visibility = 'visible';
      const o = { duration: 1300, easing: EASE };
      now.animate([{ transform: 'translateY(100%)' }, { transform: 'none' }], o).onfinish = () => { old.style.visibility = 'hidden'; };
      now.firstChild.animate([{ transform: 'translateY(-88%)' }, { transform: 'none' }], o);
      old.firstChild.animate([{ transform: 'none' }, { transform: 'translateY(-14%)' }], { ...o, fill: 'none' });
      zoom(shots[at], 1.22, 3600);
    },
  };
}
