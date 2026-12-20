// SCRP — motion and VFX. No framework; one shared ASCII engine drives every canvas.
import { turntable, terrain, keyboard, phosphor } from "../vendor/hairline.js";

const D = window.SCRP;
if (window.SCRP_REELS?.length) D.reels = window.SCRP_REELS;
const root = document.documentElement;
root.classList.remove("no-js");
root.classList.add("js");

const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;

// The ramp ends in the initials: the densest gold is always S C R P.
const RAMP = " .,:;-~=+*xcrsSCRP$#@";
const GLITCH = "SCRP$#@%&*+=/\\<>[]01";
const GOLDS = ["#2a1d05", "#4a3307", "#6e4e0f", "#8a6414", "#a97c19", "#c9971f", "#e0ad2a", "#e8b931", "#f5c94a", "#ffd86b", "#ffe9a8", "#fff6d6"];

/* ------------------------------------------------------------------ content */
function fillContent() {
  $$("[data-link]").forEach(a => {
    const url = D.links[a.dataset.link];
    if (url) a.href = url;
    else { a.setAttribute("aria-disabled", "true"); a.removeAttribute("href"); a.closest("li")?.setAttribute("hidden", ""); }
  });
  $$("[data-handle]").forEach(el => (el.textContent = D.handle));
  $$("[data-line]").forEach(el => (el.textContent = D.line));
  $$("[data-year]").forEach(el => (el.textContent = new Date().getFullYear()));
  if (D.contact) {
    const li = $(".foot-contact"); li.hidden = false;
    $("[data-contact]", li).href = "mailto:" + D.contact;
  }
  const sp = $(".spotify-frame iframe");
  sp.src = `https://open.spotify.com/embed/artist/${D.spotifyArtistId}?utm_source=generator&theme=0`;
  if (D.youtubeVideoId) {
    const v = $(".visuals"); v.hidden = false;
    $("iframe", v).src = `https://www.youtube-nocookie.com/embed/${D.youtubeVideoId}?rel=0`;
  }
  $(".wrld-lines").innerHTML = D.manifesto.map(l => `<span class="wrld-line">${escapeHtml(l)}</span>`).join("");
}
const escapeHtml = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/* ------------------------------------------------------------- ASCII engine */
class AsciiField {
  constructor(canvas, { cell = 14, sample, sheen = true, mask = null, maskFont = 900, maskScale = 0.62 } = {}) {
    this.maskScale = maskScale;
    this.c = canvas; this.ctx = canvas.getContext("2d");
    this.cell = cell; this.sample = sample; this.sheen = sheen;
    this.maskText = mask; this.maskFont = maskFont;
    this.mouse = { x: -1e4, y: -1e4, tx: -1e4, ty: -1e4, on: 0 };
    this.waves = []; this.visible = true; this.t = 0;
    this.resize();
    new ResizeObserver(() => this.resize()).observe(canvas);
    new IntersectionObserver(([e]) => (this.visible = e.isIntersecting), { rootMargin: "100px" }).observe(canvas);
    const host = canvas.parentElement;
    host.addEventListener("pointermove", e => {
      const r = canvas.getBoundingClientRect();
      this.mouse.tx = (e.clientX - r.left) / this.cw; this.mouse.ty = (e.clientY - r.top) / this.ch; this.mouse.on = 1;
    });
    host.addEventListener("pointerleave", () => (this.mouse.on = 0));
    host.addEventListener("pointerdown", e => {
      const r = canvas.getBoundingClientRect();
      this.waves.push({ x: (e.clientX - r.left) / this.cw, y: (e.clientY - r.top) / this.ch, t: this.t });
    });
  }
  resize() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const w = this.c.clientWidth, h = this.c.clientHeight;
    if (!w || !h) return;
    const cell = w < 700 ? this.cell * 0.85 : this.cell;
    this.c.width = w * dpr; this.c.height = h * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.font = `700 ${cell}px "JetBrains Mono", monospace`;
    this.ctx.font = this.font;
    this.cw = this.ctx.measureText("S").width || cell * 0.6; this.ch = cell;
    this.cols = Math.ceil(w / this.cw); this.rows = Math.ceil(h / this.ch);
    this.w = w; this.h = h; this.aspect = this.ch / this.cw;
    this.buildMask();
    if (reduced) this.draw(4);
  }
  buildMask() {
    this.mask = null;
    if (!this.maskText) return;
    const s = 4, mw = Math.ceil(this.w / s), mh = Math.ceil(this.h / s);
    const off = document.createElement("canvas"); off.width = mw; off.height = mh;
    const x = off.getContext("2d", { willReadFrequently: true });
    const text = typeof this.maskText === "function" ? this.maskText(this) : this.maskText;
    let size = mh * this.maskScale;
    x.font = `${this.maskFont} ${size}px "Big Shoulders Display", Impact, sans-serif`;
    const tw = x.measureText(text).width;
    if (tw > mw * 0.94) size *= (mw * 0.94) / tw;
    x.font = `${this.maskFont} ${size}px "Big Shoulders Display", Impact, sans-serif`;
    x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = "#fff";
    x.fillText(text, mw / 2, mh * 0.5);
    const data = x.getImageData(0, 0, mw, mh).data;
    const m = new Float32Array(this.cols * this.rows);
    for (let r = 0; r < this.rows; r++) for (let c = 0; c < this.cols; c++) {
      const px = Math.min(mw - 1, ((c + 0.5) * this.cw) / s | 0), py = Math.min(mh - 1, ((r + 0.5) * this.ch) / s | 0);
      m[r * this.cols + c] = data[(py * mw + px) * 4 + 3] / 255;
    }
    this.mask = m;
  }
  maskAt(c, r) {
    if (!this.mask) return 0;
    c = Math.round(c); r = Math.round(r);
    if (c < 0 || r < 0 || c >= this.cols || r >= this.rows) return 0;
    return this.mask[r * this.cols + c];
  }
  draw(t) {
    this.t = t;
    const { ctx, cols, rows, cw, ch } = this;
    const m = this.mouse;
    m.x = lerp(m.x < -1e3 ? m.tx : m.x, m.tx, 0.12); m.y = lerp(m.y < -1e3 ? m.ty : m.y, m.ty, 0.12);
    this.waves = this.waves.filter(w => t - w.t < 3);
    ctx.clearRect(0, 0, this.w, this.h);
    ctx.font = this.font; ctx.textBaseline = "top";
    const buckets = GOLDS.map(() => []);
    const rl = RAMP.length - 1;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        let v = this.sample(c, r, t, this);
        if (v <= 0.04) continue;
        v = Math.min(v, 1);
        let g = v;
        if (this.sheen) { // a diagonal bar of light sweeps the metal
          const band = ((c + r * this.aspect * 0.9 - t * 38) % 140 + 140) % 140;
          g += Math.exp(-((band - 70) ** 2) / 60) * 0.55 * v;
        }
        buckets[Math.min(GOLDS.length - 1, (g * (GOLDS.length - 1)) | 0)].push(c, r, (v * rl) | 0);
      }
    }
    for (let b = 0; b < buckets.length; b++) {
      const arr = buckets[b]; if (!arr.length) continue;
      ctx.fillStyle = GOLDS[b];
      for (let i = 0; i < arr.length; i += 3) ctx.fillText(RAMP[arr[i + 2]], arr[i] * cw, arr[i + 1] * ch);
    }
  }
  // ripple contribution from the pointer and from clicks, in cells
  energy(c, r) {
    const m = this.mouse, a = this.aspect;
    let e = 0;
    if (m.on || m.x > -1e3) {
      const d2 = (c - m.x) ** 2 + ((r - m.y) * a) ** 2;
      e += Math.exp(-d2 / 260) * 0.9 * (m.on ? 1 : 0.0);
    }
    for (const w of this.waves) {
      const age = this.t - w.t, rad = age * 70;
      const d = Math.sqrt((c - w.x) ** 2 + ((r - w.y) * a) ** 2);
      e += Math.exp(-((d - rad) ** 2) / 18) * (1 - age / 3) * 0.9;
    }
    return e;
  }
}

const fields = [];
let t0 = performance.now();
function loop(now) {
  const t = (now - t0) / 1000;
  for (const f of fields) if (f.visible) f.draw(t);
  requestAnimationFrame(loop);
}

/* liquid gold: four interfering sine fields, cheap and smooth */
const liquid = (x, y, t) =>
  (Math.sin(x * 0.055 + t * 0.6) + Math.sin(y * 0.08 - t * 0.75) + Math.sin((x + y) * 0.035 + t * 0.45) +
    Math.sin(Math.hypot(x - 60, y - 40) * 0.09 - t * 1.4)) * 0.125 + 0.5;

function heroField() {
  const canvas = $(".hero-field");
  let glitchRows = null, nextGlitch = 2;
  const f = new AsciiField(canvas, {
    cell: 13,
    mask: "S", maskScale: 1.25,
    sample(c, r, t, F) {
      if (t > nextGlitch) { // VHS-style row tearing every few seconds
        glitchRows = { until: t + 0.18 + Math.random() * 0.2, a: Math.random() * F.rows, b: Math.random() * 12 + 3, off: (Math.random() - 0.5) * 30 };
        nextGlitch = t + 2.5 + Math.random() * 4;
        heroGlitch();
      }
      let cc = c;
      if (glitchRows && t < glitchRows.until && r > glitchRows.a && r < glitchRows.a + glitchRows.b) cc += glitchRows.off;
      const y = r * F.aspect;
      const l = liquid(cc, y, t);
      const e = F.energy(c, r);
      // the pointer pulls the letters like a lens
      const m = F.maskAt(cc + (c - F.mouse.x) * e * 0.25, r + (r - F.mouse.y) * e * 0.25);
      const base = Math.pow(l, 3.2) * 0.55;
      return base + m * (0.3 + 0.45 * l) * 0.6 + e * 0.6 * l;
    }
  });
  fields.push(f);
}

function heroGlitch() {
  const h = $(".hero-title");
  if (!h || reduced) return;
  h.classList.add("is-glitch");
  setTimeout(() => h.classList.remove("is-glitch"), 160);
}

function discField() {
  const canvas = $(".disc");
  // label mask: a separate tiny canvas, rotated in sample space
  const label = document.createElement("canvas"); label.width = label.height = 128;
  const lx = label.getContext("2d");
  const paintLabel = () => {
    lx.clearRect(0, 0, 128, 128);
    lx.fillStyle = "#fff"; lx.textAlign = "center"; lx.textBaseline = "middle";
    lx.font = '900 54px "Big Shoulders Display", Impact, sans-serif'; lx.fillText("SCRP", 64, 64);
    labelData = lx.getImageData(0, 0, 128, 128).data;
  };
  let labelData; paintLabel();
  document.fonts?.ready.then(paintLabel);
  let spin = 0, vel = 0.6, last = 0, drag = null;
  canvas.parentElement.addEventListener("pointerdown", e => (drag = { x: e.clientX, v: vel }));
  addEventListener("pointermove", e => { if (drag) { vel = clamp(drag.v + (e.clientX - drag.x) * 0.02, -8, 8); } });
  addEventListener("pointerup", () => (drag = null));
  const f = new AsciiField(canvas, {
    cell: 11,
    sample(c, r, t, F) {
      if (r === 0 && c === 0) { const dt = t - last; last = t; spin += vel * dt; if (!drag) vel = lerp(vel, 0.6, 0.02); }
      const cx = F.cols / 2, cy = F.rows / 2;
      const dx = (c - cx) / cx, dy = ((r - cy) * F.aspect) / cx;
      const d = Math.hypot(dx, dy);
      if (d > 0.96) return 0;
      const a = Math.atan2(dy, dx);
      if (d < 0.34) { // the label
        const ra = a - spin, rr = d / 0.34;
        const px = (64 + Math.cos(ra) * rr * 64) | 0, py = (64 + Math.sin(ra) * rr * 64) | 0;
        const on = labelData[(clamp(py, 0, 127) * 128 + clamp(px, 0, 127)) * 4 + 3] / 255;
        return d < 0.03 ? 0 : 0.55 + on * 0.45;
      }
      if (d < 0.36) return 0.1;
      // grooves, a fixed light catching them, and a little noise that turns with the record
      const groove = 0.5 + 0.5 * Math.sin(d * 140);
      const light = Math.pow(Math.abs(Math.cos(a - 0.8)), 14) * 0.85;
      const grain = 0.5 + 0.5 * Math.sin((a - spin) * 9 + d * 30);
      return 0.12 + groove * 0.12 + light * (0.4 + groove * 0.4) + grain * 0.08 + F.energy(c, r) * 0.4;
    },
    sheen: false
  });
  fields.push(f);
}

function wrldField() {
  const canvas = $(".wrld-field");
  const f = new AsciiField(canvas, {
    cell: 15,
    mask: "S",
    sample(c, r, t, F) {
      const y = r * F.aspect;
      const p = wrldProgress;
      const l = liquid(c * 0.8, y * 0.8, t * 0.7 + p * 6);
      const m = F.maskAt(c, r + Math.sin(c * 0.15 + t * 2) * 1.2);
      return Math.pow(l, 4) * 0.35 + m * (0.15 + 0.35 * p) * (0.6 + 0.4 * l) + F.energy(c, r) * 0.4;
    }
  });
  fields.push(f);
}

function footField() {
  const canvas = $(".foot-field");
  const f = new AsciiField(canvas, {
    cell: 12,
    mask: "SCRP",
    sample(c, r, t, F) {
      const e = F.energy(c, r);
      // pointer scatters the letters: sample the mask from a displaced point
      const jx = e * Math.sin(r * 1.7 + t * 9) * 6, jy = e * Math.cos(c * 1.3 + t * 7) * 3;
      const m = F.maskAt(c + jx, r - 4 + jy);
      const spark = Math.random() < 0.0015 ? 1 : 0;
      return m * (0.22 + 0.18 * liquid(c, r * F.aspect, t)) + spark * 0.85 + e * 0.15;
    }
  });
  fields.push(f);
}

/* ---------------------------------------------------------------- loader */
function loader() {
  const el = $(".loader");
  if (reduced || sessionStorage.getItem("scrp-seen")) { el.classList.add("is-skipped"); return Promise.resolve(); }
  const pre = $(".loader-ascii"), count = $(".loader-count span");
  const art = [
    " ######   ######  ######   ###### ",
    "##       ##       ##   ##  ##   ##",
    " #####   ##       ######   ###### ",
    "     ##  ##       ##  ##   ##     ",
    "######    ######  ##   ##  ##     "
  ];
  return new Promise(resolve => {
    const start = performance.now(), dur = 1700;
    const tick = now => {
      const p = clamp((now - start) / dur, 0, 1);
      count.textContent = String(Math.round(p * 100)).padStart(3, "0");
      pre.textContent = art.map((row, ri) => [...row].map((ch, ci) => {
        if (ch === " ") return " ";
        const k = (ci / row.length + ri * 0.05);
        return k < p ? RAMP[RAMP.length - 1 - ((ci + ri) % 4)] : GLITCH[(Math.random() * GLITCH.length) | 0];
      }).join("")).join("\n");
      if (p < 1) requestAnimationFrame(tick);
      else { sessionStorage.setItem("scrp-seen", "1"); setTimeout(() => { el.classList.add("is-done"); resolve(); }, 250); }
    };
    requestAnimationFrame(tick);
  });
}

/* -------------------------------------------------------------- scramble */
function scramble(el, to = el.dataset.final || el.textContent, dur = 600) {
  if (reduced) return;
  el.dataset.final = to;
  const start = performance.now();
  const step = now => {
    const p = clamp((now - start) / dur, 0, 1);
    el.textContent = [...to].map((ch, i) => (ch === " " || i / to.length < p ? ch : GLITCH[(Math.random() * GLITCH.length) | 0])).join("");
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
function scrambles() {
  $$("[data-scramble]").forEach(el => {
    el.dataset.final = el.textContent;
    el.addEventListener("pointerenter", () => scramble(el, el.dataset.final, 420));
    el.addEventListener("focus", () => scramble(el, el.dataset.final, 420));
  });
}

/* ---------------------------------------------------------------- cursor */
function cursor() {
  if (!finePointer || reduced) return;
  root.classList.add("has-pointer");
  const cur = $(".cursor"), glyph = $(".cursor-glyph");
  const trail = $(".trail"), tx = trail.getContext("2d");
  let x = innerWidth / 2, y = innerHeight / 2, cx = x, cy = y, parts = [];
  const size = () => { const d = Math.min(devicePixelRatio, 2); trail.width = innerWidth * d; trail.height = innerHeight * d; tx.setTransform(d, 0, 0, d, 0, 0); };
  size(); addEventListener("resize", size);
  addEventListener("pointermove", e => {
    const dx = e.clientX - x, dy = e.clientY - y;
    x = e.clientX; y = e.clientY;
    if (Math.hypot(dx, dy) > 6 && parts.length < 140)
      parts.push({ x, y, vx: dx * 0.04 + (Math.random() - 0.5), vy: dy * 0.04 - Math.random(), life: 1, ch: RAMP[12 + ((Math.random() * 9) | 0)] });
  });
  document.addEventListener("pointerover", e => cur.classList.toggle("is-hover", !!e.target.closest("a, button, .reel, .machine, .disc-wrap")));
  let tick = 0;
  const frame = () => {
    cx = lerp(cx, x, 0.22); cy = lerp(cy, y, 0.22);
    cur.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
    if (++tick % 8 === 0) glyph.textContent = Math.random() < 0.7 ? "S" : GLITCH[(Math.random() * GLITCH.length) | 0];
    tx.clearRect(0, 0, innerWidth, innerHeight);
    tx.font = '700 12px "JetBrains Mono", monospace';
    parts = parts.filter(p => (p.life -= 0.022) > 0);
    for (const p of parts) {
      p.x += p.vx; p.y += p.vy; p.vy += 0.06;
      tx.globalAlpha = p.life; tx.fillStyle = GOLDS[(5 + p.life * 6) | 0];
      tx.fillText(p.ch, p.x, p.y);
    }
    tx.globalAlpha = 1;
    requestAnimationFrame(frame);
  };
  frame();
}

/* -------------------------------------------------------------- magnetic */
function magnetic() {
  if (!finePointer || reduced) return;
  $$(".magnetic").forEach(b => {
    b.addEventListener("pointermove", e => {
      const r = b.getBoundingClientRect();
      const dx = (e.clientX - r.left - r.width / 2) * 0.25, dy = (e.clientY - r.top - r.height / 2) * 0.35;
      b.style.transform = `translate(${dx}px, ${dy}px)`;
      b.firstElementChild.style.transform = `translate(${dx * 0.4}px, ${dy * 0.4}px)`;
    });
    b.addEventListener("pointerleave", () => { b.style.transform = ""; b.firstElementChild.style.transform = ""; });
  });
}

/* ----------------------------------------------------------------- reels */
const fmt = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });
function reels() {
  const track = $(".reels-track");
  track.innerHTML = D.reels.map((r, i) => {
    const n = String(i + 1).padStart(2, "0");
    const views = typeof r.views === "number"
      ? `<span class="chip chip-views" aria-label="${r.views.toLocaleString("en")} views">${fmt.format(r.views)} views</span>`
      : `<span class="chip chip-views is-pending">views soon</span>`;
    const chips = (r.chips || []).map(c => `<span class="chip">${escapeHtml(c)}</span>`).join("");
    let media;
    if (r.src) media = `<video muted loop playsinline preload="metadata" ${r.poster ? `poster="${escapeHtml(r.poster)}"` : ""} src="${escapeHtml(r.src)}"></video>`;
    else if (r.ig) media = `${r.poster ? `<img src="${escapeHtml(r.poster)}" alt="">` : `<canvas data-reel-ascii="${i}"></canvas>`}
      <button class="reel-play" data-ig="${escapeHtml(r.ig)}" aria-label="Play ${escapeHtml(r.title)}"><b>▶</b></button>`;
    else media = `<canvas data-reel-ascii="${i}"></canvas><span class="reel-empty">reel ${n} lands here</span>`;
    return `<article class="reel reveal" role="listitem">
      <div class="chips"><span class="chip">S/${n}</span>${views}${chips}</div>
      <div class="reel-frame">${media}</div>
      <h3>${escapeHtml(r.title)}</h3>
    </article>`;
  }).join("");

  // small ASCII loops in empty frames, each one a different initial
  $$("[data-reel-ascii]").forEach(cv => {
    const i = +cv.dataset.reelAscii, letter = "SCRP"[i % 4];
    fields.push(new AsciiField(cv, {
      cell: 10, mask: letter,
      sample(c, r, t, F) {
        const l = liquid(c * 1.6 + i * 40, r * F.aspect * 1.6, t * 0.8 + i);
        return Math.pow(l, 3) * 0.4 + F.maskAt(c, r) * (0.35 + 0.4 * l) + F.energy(c, r) * 0.5;
      }
    }));
  });

  $$(".reel").forEach(card => {
    const frame = $(".reel-frame", card), video = $("video", card);
    card.addEventListener("pointermove", e => {
      const r = frame.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      frame.style.setProperty("--mx", px * 100 + "%"); frame.style.setProperty("--my", py * 100 + "%");
      if (!reduced) { frame.style.setProperty("--ry", (px - 0.5) * 14 + "deg"); frame.style.setProperty("--rx", (0.5 - py) * 10 + "deg"); }
      video?.play().catch(() => {});
    });
    card.addEventListener("pointerleave", () => { frame.style.setProperty("--rx", "0deg"); frame.style.setProperty("--ry", "0deg"); });
  });
  if (!reduced) {
    const io = new IntersectionObserver(es => es.forEach(e => { const v = $("video", e.target); if (!v) return; e.isIntersecting ? v.play().catch(() => {}) : v.pause(); }), { threshold: 0.6 });
    $$(".reel").forEach(c => io.observe(c));
  }
  track.addEventListener("click", e => {
    const b = e.target.closest(".reel-play"); if (!b) return;
    const frame = b.closest(".reel-frame");
    frame.innerHTML = `<iframe src="https://www.instagram.com/reel/${encodeURIComponent(b.dataset.ig)}/embed" title="Instagram reel" loading="lazy" allowfullscreen></iframe>`;
  });

  // pinned horizontal scroll on wide screens
  const sec = $(".reels"), pin = $(".reels-pin"), bar = $(".reels-progress");
  const wide = matchMedia("(min-width: 900px)");
  let dist = 0;
  const setup = () => {
    if (!wide.matches || reduced) { sec.classList.remove("is-pinned"); sec.style.height = ""; track.style.transform = ""; return; }
    sec.classList.add("is-pinned");
    dist = Math.max(0, track.scrollWidth - pin.clientWidth + parseFloat(getComputedStyle(pin).paddingLeft) * 2);
    sec.style.height = innerHeight + dist + "px";
    onScroll();
  };
  const onScroll = () => {
    if (!sec.classList.contains("is-pinned")) return;
    const r = sec.getBoundingClientRect();
    const p = clamp(-r.top / (sec.offsetHeight - innerHeight || 1), 0, 1);
    track.style.transform = `translate3d(${-p * dist}px,0,0)`;
    bar.style.setProperty("--p", p);
  };
  setup(); addEventListener("resize", setup); wide.addEventListener("change", setup);
  addEventListener("scroll", onScroll, { passive: true });
}

/* ----------------------------------------------------------------- music */
function renderTracks(list) {
  const ol = $(".tracklist");
  ol.innerHTML = list.map((t, i) => `<li class="track">
    <a href="${escapeHtml(t.url || D.links.apple)}" target="_blank" rel="noopener" data-art="${escapeHtml(t.art || "")}" data-title="${escapeHtml(t.title)}">
      <span class="track-no">S/${String(i + 1).padStart(2, "0")}</span>
      <span class="track-title">${escapeHtml(t.title)}</span>
      <span class="track-kind">${escapeHtml(t.kind || "")}</span>
      <span class="track-year">${escapeHtml(t.year || "")}</span>
    </a></li>`).join("");
  let img = $(".track-float");
  if (!img) { img = document.createElement("img"); img.className = "track-float"; img.alt = ""; img.setAttribute("aria-hidden", "true"); document.body.appendChild(img); }
  const now = $("[data-now]");
  let x = 0, y = 0, fx = 0, fy = 0, raf;
  const follow = () => { fx = lerp(fx, x, 0.15); fy = lerp(fy, y, 0.15); img.style.left = fx + "px"; img.style.top = fy + "px"; raf = requestAnimationFrame(follow); };
  $$(".track a", ol).forEach(a => {
    a.addEventListener("pointerenter", e => {
      if (a.dataset.art && finePointer) { img.src = a.dataset.art; img.classList.add("is-on"); fx = x = e.clientX; fy = y = e.clientY; cancelAnimationFrame(raf); follow(); }
      now.textContent = a.dataset.title;
      scramble($(".track-title", a), a.dataset.title, 380);
    });
    a.addEventListener("pointermove", e => { x = e.clientX; y = e.clientY; });
    a.addEventListener("pointerleave", () => { img.classList.remove("is-on"); cancelAnimationFrame(raf); });
  });
  reveal($$(".track", ol));
}

// Apple's public catalogue, loaded live in the visitor's browser (JSONP, no key needed).
function appleCatalogue() {
  if (D.tracks?.length) renderTracks(D.tracks);
  if (D.liveCatalogue === false) return;
  const cb = "scrpItunes" + Date.now();
  window[cb] = data => {
    delete window[cb];
    const items = (data.results || []).filter(x => x.wrapperType === "collection");
    const seen = new Set();
    const list = items
      .sort((a, b) => new Date(b.releaseDate) - new Date(a.releaseDate))
      .filter(x => { const k = x.collectionName.replace(/ - (Single|EP)$/i, ""); if (seen.has(k)) return false; seen.add(k); return true; })
      .map(x => ({
        title: x.collectionName.replace(/ - (Single|EP)$/i, ""),
        kind: /- EP$/i.test(x.collectionName) ? "ep" : x.trackCount <= 3 ? "single" : "album",
        year: x.releaseDate ? new Date(x.releaseDate).getFullYear() : "",
        url: x.collectionViewUrl, art: (x.artworkUrl100 || "").replace("100x100bb", "600x600bb")
      }));
    if (list.length) renderTracks(list);
  };
  const s = document.createElement("script");
  s.src = `https://itunes.apple.com/lookup?id=${D.appleArtistId}&entity=album&limit=60&callback=${cb}`;
  s.onerror = () => delete window[cb];
  document.body.appendChild(s);
}

/* -------------------------------------------------------------- machines */
function machines() {
  const make = { turntable, terrain, keyboard, phosphor };
  $$(".fig").forEach(el => {
    const read = $("[data-read]", el.closest(".machine"));
    make[el.dataset.fig](el, { theme: "dark", intensity: 0.75, play: !reduced, onRead: txt => (read.textContent = txt) });
  });
}

/* ------------------------------------------------------------------ wrld */
let wrldProgress = 0;
function wrld() {
  const sec = $(".wrld"), lines = $$(".wrld-line");
  const on = () => {
    const r = sec.getBoundingClientRect();
    wrldProgress = clamp(-r.top / (sec.offsetHeight - innerHeight || 1), 0, 1);
    const n = lines.length;
    lines.forEach((l, i) => l.style.setProperty("--fill", clamp(wrldProgress * n * 1.15 - i, 0, 1).toFixed(3)));
  };
  if (!reduced) { addEventListener("scroll", on, { passive: true }); on(); }
}

/* ---------------------------------------------------------------- reveal */
const revealIO = !reduced && new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add("is-in"); revealIO.unobserve(e.target); }
}), { threshold: 0.12 });
function reveal(els) {
  els.forEach((el, i) => {
    if (!revealIO) return;
    el.classList.add("reveal"); el.style.transitionDelay = (i % 6) * 60 + "ms"; revealIO.observe(el);
  });
}

/* ------------------------------------------------------------------- nav */
function nav() {
  const n = $(".nav"); let last = scrollY;
  addEventListener("scroll", () => {
    const y = scrollY;
    n.classList.toggle("is-hidden", y > last && y > 400);
    last = y;
  }, { passive: true });
}

/* ------------------------------------------------------------------ boot */
fillContent();
scrambles();
reels();
reveal($$(".section-head, .reel, .music-grid, .machine, .foot-inner"));
nav();
magnetic();
cursor();
wrld();
const fontsReady = document.fonts ? document.fonts.ready : Promise.resolve();
loader().then(() => {
  scramble($(".hero-line"), D.line, 900);
});
fontsReady.then(() => {
  heroField(); discField(); wrldField(); footField();
  fields.forEach(f => f.buildMask());
  if (!reduced) requestAnimationFrame(loop);
  else fields.forEach(f => f.draw(4));
});
appleCatalogue();
try { machines(); } catch (e) { console.warn("hairline", e); }
