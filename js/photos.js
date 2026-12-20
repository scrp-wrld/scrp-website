// SCRP photo effects: hero cutout + pose echoes, VAPI 19:31 VHS flipbook, darkroom lookbook,
// scrapbook of draggable cut-outs, night panorama and a photo trail. Every image is SCRP's own.
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const P = n => `assets/photos/${n}.webp`, PS = n => `assets/photos/${n}-sm.webp`, C = n => `assets/cutouts/${n}.webp`;
const GOLDS = [[7, 6, 4], [42, 29, 5], [74, 51, 7], [138, 100, 20], [201, 151, 31], [232, 185, 49], [255, 216, 107], [255, 246, 214]];
const RAMP = " .,:;-~=+*xcrsSCRP$#@";
const load = src => new Promise((res, rej) => { const i = new Image(); i.decoding = "async"; i.onload = () => res(i); i.onerror = rej; i.src = src; });
const progressOf = el => { const r = el.getBoundingClientRect(); return clamp(-r.top / (el.offsetHeight - innerHeight || 1), 0, 1); };

/* ------------------------------------------------------------------ hero */
export function heroFigure() {
  const hero = $(".hero"), fig = $(".hero-figure"), echoes = $$(".hero-echo"), title = $(".hero-title");
  if (!hero || !fig) return;
  if (reduced) return;
  let mx = 0, my = 0, x = 0, y = 0;
  hero.addEventListener("pointermove", e => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; });
  hero.addEventListener("pointerleave", () => { mx = my = 0; });
  const tick = () => {
    x = lerp(x, mx, 0.07); y = lerp(y, my, 0.07);
    const s = clamp(scrollY / innerHeight, 0, 1.2);
    const bass = window.SCRP_AUDIO?.bass || 0;
    fig.style.transform = `translate3d(${-x * 26}px, ${s * -60 + y * -10}px, 0) scale(${1 + bass * 0.035})`;
    echoes.forEach((el, i) => {
      const k = i % 2 ? -1 : 1, spread = Math.min(innerWidth * 0.17, 240);
      el.style.transform = `translate3d(${k * spread * (1 + bass * 0.5) + x * 60 * k}px, ${s * -20 + y * 14 * k}px, 0)`;
    });
    if (title) title.style.transform = `translate3d(${x * 40}px, ${s * 120 + y * 16}px, 0)`;
    requestAnimationFrame(tick);
  };
  tick();
}

/* ----------------------------------------------------- VAPI 19:31 flipbook */
export function flipbook() {
  const sec = $(".vapi"); if (!sec) return;
  const canvas = $(".vapi-canvas", sec), ctx = canvas.getContext("2d");
  const tc = $(".vapi-tc", sec), frameNo = $(".vapi-frame", sec);
  const names = ["window-1", "window-2", "window-3", "window-pink"];
  let frames = [], cur = -1, flash = 0;
  Promise.all(names.map(n => load(P(n)))).then(imgs => { frames = imgs; size(); draw(); });
  const size = () => {
    const d = Math.min(devicePixelRatio || 1, 2);
    canvas.width = canvas.clientWidth * d; canvas.height = canvas.clientHeight * d;
  };
  addEventListener("resize", () => { size(); draw(true); });
  const cover = (img, W, H) => { const s = Math.max(W / img.width, H / img.height); return [(W - img.width * s) / 2, (H - img.height * s) / 2, img.width * s, img.height * s]; };
  const draw = (force) => {
    if (!frames.length) return;
    const p = reduced ? 1 : progressOf(sec);
    const i = Math.min(frames.length - 1, Math.floor(p * frames.length * 0.999));
    if (i !== cur) { cur = i; flash = 6; frameNo.textContent = `${String(i + 1).padStart(2, "0")}/${String(frames.length).padStart(2, "0")}`; }
    const W = canvas.width, H = canvas.height, img = frames[cur];
    const [x, y, w, h] = cover(img, W, H);
    ctx.globalCompositeOperation = "source-over";
    ctx.drawImage(img, x, y, w, h);
    if (flash > 0 || force) { // tape tear on every cut: slices slide, then a channel ghost
      for (let k = 0; k < 9; k++) {
        const sy = Math.random() * H, sh = 4 + Math.random() * 40, off = (Math.random() - 0.5) * 80 * (flash / 6);
        ctx.drawImage(canvas, 0, sy, W, sh, off, sy, W, sh);
      }
      ctx.globalCompositeOperation = "screen"; ctx.globalAlpha = 0.25 * (flash / 6);
      ctx.drawImage(img, x + 10, y, w, h);
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
      flash--;
    }
    // timecode advances with the scroll, from the frame's own stamp
    const secs = 19 * 3600 + 31 * 60 + Math.floor(p * 59);
    tc.textContent = `${String(Math.floor(secs / 3600)).padStart(2, "0")}:${String(Math.floor(secs / 60) % 60).padStart(2, "0")}:${String(secs % 60).padStart(2, "0")}`;
  };
  if (!reduced) { const loop = () => { draw(); requestAnimationFrame(loop); }; loop(); }
}

/* ------------------------------------------------------------- darkroom */
// one frame per look: the shoot has near-identical bursts, so only the strongest of each is shown
const SHOOT = ["shoot-10", "shoot-05", "shoot-09", "shoot-13", "shoot-08", "shoot-15", "shoot-07", "shoot-18", "shoot-22"];
const FX = {
  gold(src, W, H, ctx) {
    ctx.drawImage(src, 0, 0, W, H);
    const d = ctx.getImageData(0, 0, W, H), a = d.data;
    for (let i = 0; i < a.length; i += 4) {
      let l = (a[i] * 0.3 + a[i + 1] * 0.59 + a[i + 2] * 0.11) / 255;
      l = clamp((l - 0.04) * 1.35, 0, 1) ** 0.85;
      const f = l * (GOLDS.length - 1), k = f | 0, t = f - k, c0 = GOLDS[k], c1 = GOLDS[Math.min(k + 1, GOLDS.length - 1)];
      a[i] = lerp(c0[0], c1[0], t); a[i + 1] = lerp(c0[1], c1[1], t); a[i + 2] = lerp(c0[2], c1[2], t);
    }
    ctx.putImageData(d, 0, 0);
  },
  ascii(src, W, H, ctx) {
    const cell = Math.max(6, Math.round(W / 70)), cw = cell * 0.6;
    const cols = Math.ceil(W / cw), rows = Math.ceil(H / cell);
    const s = document.createElement("canvas"); s.width = cols; s.height = rows;
    const sx = s.getContext("2d", { willReadFrequently: true }); sx.drawImage(src, 0, 0, cols, rows);
    const a = sx.getImageData(0, 0, cols, rows).data;
    ctx.fillStyle = "#070604"; ctx.fillRect(0, 0, W, H);
    ctx.font = `700 ${cell}px "JetBrains Mono", monospace`; ctx.textBaseline = "top";
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const i = (r * cols + c) * 4;
      const l = clamp(((a[i] * 0.3 + a[i + 1] * 0.59 + a[i + 2] * 0.11) / 255 - 0.03) * 1.6, 0, 1);
      if (l < 0.05) continue;
      const g = GOLDS[Math.min(GOLDS.length - 1, 2 + Math.round(l * 5))];
      ctx.fillStyle = `rgb(${g[0]},${g[1]},${g[2]})`;
      ctx.fillText(RAMP[Math.round(l * (RAMP.length - 1))], c * cw, r * cell);
    }
  },
  halftone(src, W, H, ctx) {
    const step = Math.max(5, Math.round(W / 90));
    const cols = Math.ceil(W / step) + 2, rows = Math.ceil(H / step) + 2;
    const s = document.createElement("canvas"); s.width = cols; s.height = rows;
    const sx = s.getContext("2d", { willReadFrequently: true }); sx.drawImage(src, 0, 0, cols, rows);
    const a = sx.getImageData(0, 0, cols, rows).data;
    ctx.fillStyle = "#070604"; ctx.fillRect(0, 0, W, H);
    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, "#c9971f"); grad.addColorStop(0.45, "#fff6d6"); grad.addColorStop(0.55, "#ffd86b"); grad.addColorStop(1, "#8a6414");
    ctx.fillStyle = grad;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const i = (r * cols + c) * 4;
      const l = clamp(((a[i] * 0.3 + a[i + 1] * 0.59 + a[i + 2] * 0.11) / 255) * 1.5, 0, 1);
      const rad = l * step * 0.62;
      if (rad < 0.4) continue;
      ctx.beginPath(); ctx.arc(c * step + (r % 2) * step * 0.5, r * step, rad, 0, Math.PI * 2); ctx.fill();
    }
  },
  glitch(src, W, H, ctx, t = 0) {
    ctx.drawImage(src, 0, 0, W, H);
    ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = 0.5;
    ctx.drawImage(src, 6 + Math.sin(t) * 4, 0, W, H);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
    for (let k = 0; k < 7; k++) {
      const sy = ((Math.sin(t * 3 + k * 7) + 1) / 2) * H, sh = 3 + ((k * 37) % 30);
      ctx.drawImage(ctx.canvas, 0, sy, W, sh, ((k * 53) % 40) - 20, sy, W, sh);
    }
    ctx.fillStyle = "rgba(232,185,49,.08)";
    for (let y = 0; y < H; y += 3) ctx.fillRect(0, y, W, 1);
  },
  raw(src, W, H, ctx) { ctx.drawImage(src, 0, 0, W, H); }
};

export function darkroom() {
  const sec = $(".darkroom"); if (!sec) return;
  const grid = $(".dr-grid", sec);
  let mode = "gold";
  grid.innerHTML = SHOOT.map((n, i) => `<figure class="dr-tile" data-n="${n}" data-i="${i}">
      <button class="dr-open" aria-label="Open photo ${i + 1} of ${SHOOT.length}"><canvas></canvas></button>
    </figure>`).join("");
  const tiles = $$(".dr-tile", grid).map(el => ({ el, canvas: $("canvas", el), img: null, cache: {}, lens: null }));

  const render = (t, time = 0) => {
    if (!t.img) return;
    const d = Math.min(devicePixelRatio || 1, 2);
    const W = Math.round(t.canvas.clientWidth * d), H = Math.round(W * t.img.height / t.img.width);
    if (!W) return;
    if (t.canvas.width !== W) { t.canvas.width = W; t.canvas.height = H; t.cache = {}; }
    const ctx = t.canvas.getContext("2d", { willReadFrequently: true });
    if (mode === "glitch") FX.glitch(t.img, W, H, ctx, time);
    else {
      if (!t.cache[mode]) { const c = document.createElement("canvas"); c.width = W; c.height = H; FX[mode](t.img, W, H, c.getContext("2d", { willReadFrequently: true })); t.cache[mode] = c; }
      ctx.drawImage(t.cache[mode], 0, 0);
    }
    if (t.lens && mode !== "raw") { // the developing lens: raw photo under the pointer
      ctx.save(); ctx.beginPath(); ctx.arc(t.lens.x * d, t.lens.y * d, 90 * d, 0, Math.PI * 2); ctx.clip();
      ctx.drawImage(t.img, 0, 0, W, H); ctx.restore();
      ctx.strokeStyle = "#ffd86b"; ctx.lineWidth = 1.5 * d;
      ctx.beginPath(); ctx.arc(t.lens.x * d, t.lens.y * d, 90 * d, 0, Math.PI * 2); ctx.stroke();
    }
  };

  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const t = tiles.find(x => x.el === e.target); io.unobserve(e.target);
    load(PS(t.el.dataset.n)).then(img => { t.img = img; t.canvas.style.aspectRatio = `${img.width} / ${img.height}`; requestAnimationFrame(() => render(t)); });
  }), { rootMargin: "300px" });
  tiles.forEach(t => io.observe(t.el));
  addEventListener("resize", () => tiles.forEach(t => render(t)));

  tiles.forEach(t => {
    t.el.addEventListener("pointermove", e => { if (!fine) return; const r = t.canvas.getBoundingClientRect(); t.lens = { x: e.clientX - r.left, y: e.clientY - r.top }; render(t, performance.now() / 300); });
    t.el.addEventListener("pointerleave", () => { t.lens = null; render(t); });
    $(".dr-open", t.el).addEventListener("click", () => lightbox(SHOOT, +t.el.dataset.i));
  });
  // glitch keeps moving
  const loop = () => { if (mode === "glitch" && !reduced) tiles.forEach(t => { if (t.img && t.el.getBoundingClientRect().top < innerHeight && t.el.getBoundingClientRect().bottom > 0) render(t, performance.now() / 400); }); requestAnimationFrame(loop); };
  loop();

  $$(".dr-modes button", sec).forEach(b => b.addEventListener("click", () => {
    mode = b.dataset.mode;
    $$(".dr-modes button", sec).forEach(x => x.setAttribute("aria-pressed", String(x === b)));
    tiles.forEach((t, i) => setTimeout(() => render(t), reduced ? 0 : i * 35)); // develops tile by tile
  }));
}

/* ------------------------------------------------------------- lightbox */
let lb;
export function lightbox(list, i) {
  if (!lb) {
    lb = document.createElement("dialog"); lb.className = "lb";
    lb.innerHTML = `<img alt=""><div class="lb-bar"><span class="lb-n"></span>
      <button class="lb-prev" aria-label="Previous photo">Prev</button><button class="lb-next" aria-label="Next photo">Next</button>
      <button class="lb-close" aria-label="Close">Close</button></div>`;
    document.body.appendChild(lb);
    $(".lb-close", lb).onclick = () => lb.close();
    lb.addEventListener("click", e => { if (e.target === lb) lb.close(); });
    lb.addEventListener("keydown", e => { if (e.key === "ArrowRight") lb._go(1); if (e.key === "ArrowLeft") lb._go(-1); });
    $(".lb-prev", lb).onclick = () => lb._go(-1); $(".lb-next", lb).onclick = () => lb._go(1);
  }
  lb._go = d => { lb._i = (lb._i + d + lb._list.length) % lb._list.length; paint(); };
  const paint = () => { const img = $("img", lb); img.src = P(lb._list[lb._i]); img.alt = `SCRP, photo ${lb._i + 1}`; $(".lb-n", lb).textContent = `S/${String(lb._i + 1).padStart(2, "0")}`; };
  lb._list = list; lb._i = i; paint();
  lb.showModal();
}

/* ------------------------------------------------------------- scrapbook */
const SCRAPS = [
  { type: "print", src: "portrait-fist", x: 6, y: 8, r: -7, w: 22, cap: "the fist" },
  { type: "cut", src: "lean", x: 30, y: 2, r: 3, w: 19 },
  { type: "print", src: "pain", x: 52, y: 6, r: 5, w: 15, cap: "PAIN" },
  { type: "cut", src: "crouch", x: 70, y: 4, r: -4, w: 22 },
  { type: "print", src: "portrait-lake", x: 4, y: 52, r: 4, w: 24, cap: "the lake" },
  { type: "cut", src: "mask-side", x: 30, y: 44, r: -6, w: 15 },
  { type: "print", src: "road-sunset", x: 46, y: 46, r: -3, w: 17, cap: "the ride" },
  { type: "cut", src: "stairs", x: 66, y: 50, r: 8, w: 16 },
  { type: "cut", src: "mirror", x: 82, y: 40, r: -9, w: 15 },
  { type: "print", src: "night-car", x: 84, y: 66, r: 6, w: 13, cap: "late" },
  { type: "cut", src: "pose-hand", x: 18, y: 30, r: 10, w: 13 },
  { type: "stamp", x: 58, y: 34, r: -14 },
  { type: "stamp", x: 12, y: 84, r: 12 }
];
export function scrapbook() {
  const table = $(".scrap-table"); if (!table) return;
  let z = 10;
  table.innerHTML = SCRAPS.map((s, i) => {
    const style = `--x:${s.x};--y:${s.y};--r:${s.r}deg;--w:${s.w || 10}%`;
    if (s.type === "stamp") return `<div class="scrap stamp" style="${style}" data-i="${i}" aria-hidden="true"><svg viewBox="0 0 120 120"><defs><path id="ring${i}" d="M60,60 m-44,0 a44,44 0 1,1 88,0 a44,44 0 1,1 -88,0"/></defs><circle cx="60" cy="60" r="56"/><circle cx="60" cy="60" r="36" class="in"/><text><textPath href="#ring${i}">SCRP WRLD / OUT OF THE SCRAP / </textPath></text><text x="60" y="76" text-anchor="middle" class="s">S</text></svg></div>`;
    if (s.type === "cut") return `<div class="scrap cut" style="${style}" data-i="${i}"><img src="${C(s.src)}" alt="" draggable="false" loading="lazy"></div>`;
    return `<figure class="scrap print" style="${style}" data-i="${i}"><span class="tape" aria-hidden="true"></span><img src="${PS(s.src)}" alt="" draggable="false" loading="lazy"><figcaption>${s.cap}</figcaption></figure>`;
  }).join("");

  $$(".scrap", table).forEach(el => {
    let drag = null;
    el.addEventListener("pointerdown", e => {
      e.preventDefault(); el.setPointerCapture(e.pointerId);
      const tr = table.getBoundingClientRect(), er = el.getBoundingClientRect();
      drag = { ox: e.clientX - er.left, oy: e.clientY - er.top, tr, lx: e.clientX, vx: 0 };
      el.style.zIndex = ++z; el.classList.add("is-lifted");
    });
    el.addEventListener("pointermove", e => {
      if (!drag) return;
      const x = (e.clientX - drag.tr.left - drag.ox) / drag.tr.width * 100, y = (e.clientY - drag.tr.top - drag.oy) / drag.tr.height * 100;
      drag.vx = lerp(drag.vx, e.clientX - drag.lx, 0.3); drag.lx = e.clientX;
      el.style.setProperty("--x", clamp(x, -8, 96).toFixed(2)); el.style.setProperty("--y", clamp(y, -8, 92).toFixed(2));
      el.style.setProperty("--tilt", clamp(drag.vx * 0.8, -18, 18) + "deg");
    });
    const drop = () => { if (!drag) return; drag = null; el.classList.remove("is-lifted"); el.style.setProperty("--tilt", "0deg"); };
    el.addEventListener("pointerup", drop); el.addEventListener("pointercancel", drop);
  });
  $(".scrap-shuffle")?.addEventListener("click", () => {
    $$(".scrap", table).forEach(el => {
      el.style.setProperty("--x", (Math.random() * 82 + 2).toFixed(1));
      el.style.setProperty("--y", (Math.random() * 72 + 2).toFixed(1));
      el.style.setProperty("--r", ((Math.random() - 0.5) * 26).toFixed(1) + "deg");
      el.style.zIndex = ++z;
    });
  });
}

/* ---------------------------------------------------------- panorama */
export function panorama() {
  const sec = $(".wrld"); if (!sec || reduced) return;
  const a = $(".wrld-photo.a", sec), b = $(".wrld-photo.b", sec);
  const on = () => {
    const p = progressOf(sec);
    a.style.transform = `scale(${1.18 - p * 0.14}) translate3d(0, ${p * -4}%, 0)`;
    b.style.opacity = clamp((p - 0.72) * 4, 0, 1).toFixed(3);
    b.style.transform = `scale(${1.1 - clamp(p - 0.72, 0, 1) * 0.3})`;
  };
  addEventListener("scroll", on, { passive: true }); on();
}

/* ------------------------------------------------------------- photo trail */
export function trail() {
  const foot = $(".foot"); if (!foot || !fine || reduced) return;
  const pool = ["shoot-10", "window-pink", "night-fireworks", "portrait-fist", "shoot-15", "road-sunset", "shoot-05", "pain", "night-duo", "shoot-22", "portrait-lake", "fog-carts"];
  pool.forEach(n => { const i = new Image(); i.src = PS(n); });
  const layer = $(".foot-trail", foot);
  let lx = 0, ly = 0, k = 0;
  foot.addEventListener("pointermove", e => {
    if (e.target.closest("a")) return;
    const r = foot.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    if (Math.hypot(x - lx, y - ly) < 110) return;
    lx = x; ly = y;
    const img = document.createElement("img");
    img.src = PS(pool[k++ % pool.length]); img.alt = ""; img.className = "trail-img";
    img.style.left = x + "px"; img.style.top = y + "px"; img.style.setProperty("--r", ((Math.random() - 0.5) * 16).toFixed(1) + "deg");
    layer.appendChild(img);
    setTimeout(() => img.classList.add("is-gone"), 700);
    setTimeout(() => img.remove(), 1500);
    while (layer.children.length > 10) layer.firstChild.remove();
  });
}
