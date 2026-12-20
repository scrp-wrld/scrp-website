// The crate: every SCRP release as a sleeve in a 3D row. Drag, wheel, arrows or click to dig;
// the front sleeve opens on the right with its record out and every track playable.
import { playTrack, playRelease, onChange, isCurrent, audioState, toggle } from "./player.js";

const CAT = window.SCRP_CATALOG || [];
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const dur = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
const KIND = { album: "Album", ep: "EP", single: "Single" };

export function mountCrate() {
  const root = $(".crate");
  if (!root || !CAT.length) return;
  const row = $(".crate-row", root), stage = $(".crate-stage", root), detail = $(".crate-detail", root);
  let list = CAT.slice(), active = 0, pos = 0;

  const build = () => {
    row.innerHTML = list.map((r, i) => `
      <button class="sleeve" data-i="${i}" aria-label="${esc(r.title)}, ${KIND[r.kind]} ${r.year}">
        <img src="${esc(r.cover)}" alt="" loading="${i < 5 ? "eager" : "lazy"}" draggable="false">
        <span class="sleeve-foil" aria-hidden="true"></span>
      </button>`).join("");
    $$(".sleeve", row).forEach(b => b.addEventListener("click", () => {
      const i = +b.dataset.i;
      if (moved > 6) return;
      if (i === active) playRelease(list[i]); else go(i);
    }));
    $(".crate-count", root).textContent = `${list.length} ${list.length === 1 ? "release" : "releases"}`;
  };

  const go = i => { active = Math.max(0, Math.min(list.length - 1, i)); paintDetail(); };

  // filter chips
  $$(".crate-filter button", root).forEach(b => b.addEventListener("click", () => {
    $$(".crate-filter button", root).forEach(x => x.setAttribute("aria-pressed", String(x === b)));
    const k = b.dataset.kind;
    list = k === "all" ? CAT.slice() : CAT.filter(r => r.kind === k);
    active = 0; pos = 0; build(); paintDetail();
  }));

  // drag / swipe
  let down = null, moved = 0;
  stage.addEventListener("pointerdown", e => { down = { x: e.clientX, p: pos }; moved = 0; });
  addEventListener("pointermove", e => {
    if (!down) return;
    const dx = e.clientX - down.x; moved = Math.abs(dx);
    pos = Math.max(0, Math.min(list.length - 1, down.p - dx / 160));
  });
  addEventListener("pointerup", () => { if (!down) return; down = null; if (moved > 6) go(Math.round(pos)); });
  stage.addEventListener("wheel", e => {
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : 0;
    if (!d) return;
    e.preventDefault(); clearTimeout(stage._w);
    pos = Math.max(0, Math.min(list.length - 1, pos + d / 220));
    stage._w = setTimeout(() => go(Math.round(pos)), 120);
  }, { passive: false });
  root.addEventListener("keydown", e => {
    if (e.key === "ArrowRight") { go(active + 1); e.preventDefault(); }
    if (e.key === "ArrowLeft") { go(active - 1); e.preventDefault(); }
  });

  // foil follows the pointer on the front sleeve
  row.addEventListener("pointermove", e => {
    const b = e.target.closest(".sleeve"); if (!b) return;
    const r = b.getBoundingClientRect();
    b.style.setProperty("--fx", ((e.clientX - r.left) / r.width * 100).toFixed(1) + "%");
    b.style.setProperty("--fy", ((e.clientY - r.top) / r.height * 100).toFixed(1) + "%");
  });

  // coverflow layout, eased every frame
  const layout = () => {
    if (!down) pos += (active - pos) * (reduced ? 1 : 0.14);
    const w = stage.clientWidth, sp = Math.min(150, w / 7);
    $$(".sleeve", row).forEach((b, i) => {
      const d = i - pos, a = Math.abs(d);
      const rot = Math.max(-1, Math.min(1, d)) * -58;
      const x = d * sp + Math.sign(d) * Math.min(a, 1) * sp * 0.9;
      const z = -Math.min(a, 6) * 90 - (a > 0.5 ? 60 : 0) * Math.min(a, 1);
      b.style.transform = `translate3d(${x}px,0,${z}px) rotateY(${rot}deg) scale(${1.12 - Math.min(a, 1) * 0.12})`;
      b.style.zIndex = String(100 - Math.round(a * 10));
      b.style.filter = `brightness(${1 - Math.min(a, 4) * 0.16})`;
      b.classList.toggle("is-front", Math.round(pos) === i);
    });
    requestAnimationFrame(layout);
  };

  // the open release
  const paintDetail = () => {
    const r = list[active]; if (!r) return;
    detail.dataset.id = r.id;
    $(".crate-detail-cover img", detail).src = r.cover;
    $(".crate-detail-cover img", detail).alt = `${r.title} cover`;
    $(".vinyl-label", detail).style.backgroundImage = `url("${r.cover}")`;
    $(".crate-kind", detail).textContent = `${KIND[r.kind]}, ${new Date(r.date).toLocaleString("en", { month: "long", year: "numeric" })}`;
    $(".crate-title", detail).textContent = r.title;
    $(".crate-apple", detail).href = r.url;
    const ol = $(".crate-tracks", detail);
    ol.innerHTML = r.tracks.map((t, i) => `
      <li><button class="tr" data-t="${i}" ${t.preview ? "" : "disabled"}>
        <span class="tr-n">${String(t.n).padStart(2, "0")}</span>
        <span class="tr-title">${esc(t.title)}</span>
        <span class="tr-eq" aria-hidden="true"><i></i><i></i><i></i></span>
        <span class="tr-dur">${dur(t.secs)}</span>
      </button></li>`).join("");
    $$(".tr", ol).forEach(b => b.addEventListener("click", () => {
      const t = r.tracks[+b.dataset.t];
      isCurrent(t) ? toggle() : playTrack({ ...t, release: r });
    }));
    // the record slides out again for each new sleeve
    detail.classList.remove("is-out"); void detail.offsetWidth; detail.classList.add("is-out");
    syncPlaying();
  };

  const syncPlaying = () => {
    const r = list[active];
    const here = audioState.release && audioState.release.id === r?.id;
    detail.classList.toggle("is-spinning", !!(here && audioState.playing));
    $$(".tr", detail).forEach(b => {
      const t = r.tracks[+b.dataset.t];
      const cur = isCurrent(t);
      b.classList.toggle("is-current", cur);
      b.setAttribute("aria-label", `${cur && audioState.playing ? "Pause" : "Play"} ${t.title}`);
    });
    $(".crate-play", detail).textContent = here && audioState.playing ? "Pause" : `Play ${r?.kind === "single" ? "the single" : "the " + KIND[r?.kind || "album"].toLowerCase()}`;
  };
  $(".crate-play", detail).addEventListener("click", () => {
    const r = list[active];
    audioState.release?.id === r.id ? toggle() : playRelease(r);
  });
  onChange(() => {
    syncPlaying();
    $$(".sleeve", row).forEach((b, i) => b.classList.toggle("is-playing", audioState.playing && audioState.release?.id === list[i].id));
  });

  build(); paintDetail(); layout();
}
