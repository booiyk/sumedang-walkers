// Pembuka: potongan foto berganti tegas, dua warna (hitam + oranye).
// Tiap potongan diwarnai SEKALI ke kanvas, jadi saat menggulir HP tidak menghitung efek apa pun.
// Titik fokus tiap potongan (x, y: 0–1); z = perbesaran.
const CROPS = [
  { z: 1, x: .45, y: .85 }, { z: 1, x: .5, y: .6 }, { z: 1, x: .3, y: .4 },
  { z: 1, x: .55, y: .4 }, { z: 1, x: .5, y: .65 }, { z: 1, x: .5, y: .35 },
];

const loadImg = src => new Promise(res => {
  const i = new Image();
  i.onload = () => res(i);
  i.onerror = () => res(null);
  i.src = src;
});

function grade(img, crop, w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  const s = Math.max(w / img.naturalWidth, h / img.naturalHeight) * crop.z;
  const iw = img.naturalWidth * s, ih = img.naturalHeight * s;
  g.drawImage(img, (w - iw) * crop.x, (h - ih) * crop.y, iw, ih);
  const paint = (op, color) => { g.globalCompositeOperation = op; g.fillStyle = color; g.fillRect(0, 0, w, h); };
  paint('saturation', '#808080');            // hitam-putih
  g.globalCompositeOperation = 'multiply';   // pekatkan bayangan
  g.drawImage(c, 0, 0);
  paint('color-dodge', '#4a4a4a');           // angkat bagian terang
  paint('multiply', '#ff4119');              // hitam + oranye
  g.globalCompositeOperation = 'source-over';
  const shade = g.createLinearGradient(0, 0, 0, h);
  shade.addColorStop(0, 'rgba(22,5,3,.62)'); shade.addColorStop(.42, 'rgba(22,5,3,0)');
  shade.addColorStop(.72, 'rgba(22,5,3,0)'); shade.addColorStop(1, 'rgba(22,5,3,.85)');
  g.fillStyle = shade; g.fillRect(0, 0, w, h);
  return c;
}

export async function createMontage(canvas, srcs) {
  const box = canvas.getBoundingClientRect();
  const w = Math.round(Math.min(box.width * Math.min(devicePixelRatio, 2), 1400));
  const h = Math.round(w * box.height / box.width);
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d');
  const shots = [];
  const first = await loadImg(srcs[0]);
  if (first) { shots.push(grade(first, CROPS[0], w, h)); ctx.drawImage(shots[0], 0, 0); }
  // Sisanya menyusul tanpa menahan halaman.
  const rest = (async () => {
    const imgs = [first, ...await Promise.all(srcs.slice(1).map(loadImg))].filter(Boolean);
    const total = imgs.length ? Math.max(imgs.length, 4) : 0;
    for (let i = shots.length; i < total; i++) {
      shots.push(grade(imgs[i % imgs.length], CROPS[i % CROPS.length], w, h));
      await new Promise(r => setTimeout(r, 0));
    }
  })();
  let at = 0;
  return {
    rest,
    next() {
      if (shots.length < 2) return;
      at = (at + 1) % shots.length;
      ctx.drawImage(shots[at], 0, 0);
    },
  };
}
