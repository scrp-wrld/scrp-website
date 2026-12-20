// SCRP player: Apple's official 30s previews, one queue across every release,
// a real-time analyser that the rest of the site listens to (window.SCRP_AUDIO).
const CAT = window.SCRP_CATALOG || [];
const $ = (s, el = document) => el.querySelector(s);

export const audioState = { level: 0, bass: 0, playing: false, track: null, release: null };
window.SCRP_AUDIO = audioState;

// Every playable track, newest release first, each song once (singles that also sit on a
// project play from the project).
const seen = new Set();
export const queue = [];
for (const r of CAT) for (const t of r.tracks) {
  const key = t.title.toLowerCase();
  if (!t.preview || seen.has(key)) continue;
  seen.add(key); queue.push({ ...t, release: r });
}
// Prefer the project version: re-point singles to the project that also carries them.
for (const q of queue) {
  const home = CAT.find(r => r.kind !== "single" && r.tracks.some(t => t.title.toLowerCase() === q.title.toLowerCase()));
  if (home && q.release.kind === "single") q.release = home;
}

const audio = new Audio();
audio.crossOrigin = "anonymous";
audio.preload = "none";
let ctx, analyser, freq, idx = -1;
const listeners = new Set();
export const onChange = fn => (listeners.add(fn), () => listeners.delete(fn));
const emit = () => listeners.forEach(fn => fn(audioState));

function ensureGraph() {
  if (ctx) return;
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    const src = ctx.createMediaElementSource(audio);
    analyser = ctx.createAnalyser(); analyser.fftSize = 512; analyser.smoothingTimeConstant = 0.78;
    src.connect(analyser); analyser.connect(ctx.destination);
    freq = new Uint8Array(analyser.frequencyBinCount);
  } catch { analyser = null; }
}

export function playTrack(track) {
  const i = queue.findIndex(q => q.preview === track.preview);
  playIndex(i >= 0 ? i : 0, track);
}
export function playRelease(release, n = 0) {
  const t = release.tracks.filter(t => t.preview)[n];
  if (t) playTrack(t);
}
function playIndex(i, override) {
  ensureGraph();
  ctx?.resume();
  idx = (i + queue.length) % queue.length;
  const q = override ? { ...override, release: queue[idx]?.release || override.release } : queue[idx];
  audio.src = q.preview;
  audio.play().catch(() => {});
  audioState.track = q; audioState.release = q.release;
  emit();
}
export function toggle() {
  if (idx < 0) return playIndex(0);
  ensureGraph(); ctx?.resume();
  audio.paused ? audio.play().catch(() => {}) : audio.pause();
}
export const next = () => playIndex(idx + 1);
export const prev = () => (audio.currentTime > 3 ? (audio.currentTime = 0) : playIndex(idx - 1));
export const isCurrent = t => audioState.track?.preview === t.preview;

audio.addEventListener("play", () => { audioState.playing = true; emit(); });
audio.addEventListener("pause", () => { audioState.playing = false; emit(); });
audio.addEventListener("ended", next);

/* ---------------------------------------------------------------- the bar */
const fmt = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export function mountPlayer() {
  const bar = $(".player");
  if (!bar || !queue.length) return;
  const cover = $(".player-cover img", bar), title = $(".player-title", bar), rel = $(".player-release", bar);
  const btn = $(".player-toggle", bar), scrub = $(".player-scrub", bar), time = $(".player-time", bar);
  const full = $(".player-full", bar), viz = $(".player-viz", bar), vctx = viz.getContext("2d");
  $(".player-prev", bar).addEventListener("click", prev);
  $(".player-next", bar).addEventListener("click", next);
  btn.addEventListener("click", toggle);
  scrub.addEventListener("input", () => { if (audio.duration) audio.currentTime = (scrub.value / 1000) * audio.duration; });

  const paint = () => {
    const t = audioState.track || queue[0];
    cover.src = t.release.cover; cover.alt = `${t.release.title} cover`;
    title.textContent = t.title; rel.textContent = `${t.release.title}, ${t.release.year}`;
    full.href = t.url || t.release.url;
    btn.setAttribute("aria-label", audioState.playing ? "Pause" : "Play");
    btn.classList.toggle("is-playing", audioState.playing);
    bar.classList.toggle("is-playing", audioState.playing);
    document.documentElement.classList.toggle("is-playing", audioState.playing);
  };
  onChange(paint); paint();
  audio.addEventListener("timeupdate", () => {
    if (audio.duration) scrub.value = (audio.currentTime / audio.duration) * 1000;
    time.textContent = `${fmt(audio.currentTime || 0)} / 0:30`;
  });

  // space toggles play anywhere outside a field
  addEventListener("keydown", e => {
    if (e.code !== "Space" || e.target.closest("input, textarea, button, a, [contenteditable]")) return;
    e.preventDefault(); toggle();
  });

  // analyser loop: feeds the bar's visualizer and the site-wide level
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const size = () => { viz.width = viz.clientWidth * dpr; viz.height = viz.clientHeight * dpr; };
  size(); addEventListener("resize", size);
  let fake = 0;
  const loop = () => {
    let level = 0, bass = 0;
    const W = viz.width, H = viz.height, n = 32;
    vctx.clearRect(0, 0, W, H);
    const grad = vctx.createLinearGradient(0, H, 0, 0);
    grad.addColorStop(0, "#8a6414"); grad.addColorStop(0.6, "#e8b931"); grad.addColorStop(1, "#fff6d6");
    vctx.fillStyle = grad;
    let live = false;
    if (analyser && audioState.playing) { analyser.getByteFrequencyData(freq); live = freq.some(v => v > 0); }
    fake += 0.05;
    for (let i = 0; i < n; i++) {
      let v;
      if (live) v = freq[Math.floor((i / n) ** 1.6 * freq.length * 0.7)] / 255;
      else v = audioState.playing ? 0.35 + 0.3 * Math.sin(fake * 3 + i * 0.7) * Math.cos(fake * 1.3 + i * 0.21) : 0.06 + 0.04 * Math.sin(fake + i * 0.6);
      level += v; if (i < 4) bass += v;
      const bw = W / n, bh = Math.max(dpr, v * H);
      vctx.fillRect(i * bw + bw * 0.18, H - bh, bw * 0.64, bh);
    }
    audioState.level = audioState.playing ? level / n : audioState.level * 0.9;
    audioState.bass = audioState.playing ? bass / 4 : audioState.bass * 0.9;
    requestAnimationFrame(loop);
  };
  loop();
  bar.hidden = false;
}
