#!/usr/bin/env node
// Pull @scrpwrld's latest reels and their real view counts from the official Instagram Graph API
// and write them to js/reels.js, which the site reads before js/data.js's placeholder reels.
//
// Needs an Instagram professional (Business or Creator) account and a long-lived access token
// with instagram_basic + instagram_manage_insights (Facebook Login) or instagram_business_basic +
// instagram_business_manage_insights (Instagram Login).
//
//   IG_TOKEN=... node scripts/sync-instagram.mjs [--limit 9] [--download]
//
// --download saves each reel's video and cover into assets/reels/ so the site does not depend
// on Instagram's expiring CDN links (recommended: videos then autoplay on hover).
//
// reels.config.json at the repo root decides what shows:
//   limit      how many reels the site shows
//   skip       shortcodes (the part after instagram.com/reel/) that never show, e.g. comedy reels
//   skipWords  a reel whose caption contains any of these (case-insensitive) is left out
//   pin        shortcodes that always come first, in this order
import { writeFile, mkdir, readFile, readdir, unlink } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const config = JSON.parse(await readFile(path.join(root, "reels.config.json"), "utf8").catch(() => "{}"));
const limit = Number(args[args.indexOf("--limit") + 1]) || config.limit || 9;
const skip = new Set(config.skip || []);
const skipWords = (config.skipWords || []).map(w => w.toLowerCase());
const pin = config.pin || [];
const codeOf = m => (m.permalink?.match(/\/(?:reel|p)\/([^/?]+)/) || [])[1] || "";
const wanted = m => !skip.has(codeOf(m)) && !skipWords.some(w => (m.caption || "").toLowerCase().includes(w));
const download = args.includes("--download");
const token = process.env.IG_TOKEN;
// Instagram Login tokens start with "IG"; Facebook Login tokens use the Facebook graph host.
const host = process.env.IG_GRAPH_HOST || (token?.startsWith("IG") ? "graph.instagram.com" : "graph.facebook.com");
const v = "v21.0";

if (!token) { console.error("Set IG_TOKEN to a long-lived Instagram Graph API token."); process.exit(1); }

async function get(url) {
  const sep = url.includes("?") ? "&" : "?";
  const res = await fetch(`https://${host}/${v}/${url}${sep}access_token=${encodeURIComponent(token)}`);
  const body = await res.json();
  if (!res.ok || body.error) throw new Error(body.error?.message || `HTTP ${res.status} for ${url}`);
  return body;
}

async function igUserId() {
  if (process.env.IG_USER_ID) return process.env.IG_USER_ID;
  if (host === "graph.instagram.com") return (await get("me?fields=user_id,username")).user_id;
  const pages = await get("me/accounts?fields=instagram_business_account{id,username}");
  const acct = pages.data.map(p => p.instagram_business_account).find(Boolean);
  if (!acct) throw new Error("No Instagram professional account is linked to this token's Facebook Pages.");
  return acct.id;
}

async function views(id) {
  for (const metric of ["views", "plays", "ig_reels_aggregated_all_plays_count"]) {
    try {
      const r = await get(`${id}/insights?metric=${metric}`);
      const n = r.data?.[0]?.values?.[0]?.value ?? r.data?.[0]?.total_value?.value;
      if (typeof n === "number") return n;
    } catch { /* metric not offered for this media or API version: try the next */ }
  }
  return null;
}

async function save(url, file) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`download ${res.status}`);
  await writeFile(path.join(root, "assets/reels", file), Buffer.from(await res.arrayBuffer()));
  return `assets/reels/${file}`;
}

const tagsFrom = caption => (caption.match(/#[\p{L}\p{N}_]+/gu) || []).slice(0, 2).map(t => t.slice(1).toLowerCase());
const titleFrom = (caption, i) => {
  const line = caption.split("\n").map(s => s.replace(/#[\p{L}\p{N}_]+/gu, "").trim()).find(Boolean);
  return line ? (line.length > 28 ? line.slice(0, 27).trimEnd() + "…" : line) : `Reel ${String(i + 1).padStart(2, "0")}`;
};

const id = await igUserId();
const fields = "id,caption,media_type,media_product_type,media_url,thumbnail_url,permalink,timestamp";
let items = [], next = `${id}/media?fields=${fields}&limit=50`;
let scanned = 0;
// keep paging until enough reels pass the filter (and every pinned reel is found), up to 200 posts
while (next && scanned < 200 && (items.length < limit || pin.some(c => !items.some(m => codeOf(m) === c)))) {
  const page = await get(next);
  scanned += page.data.length;
  const vids = page.data.filter(m => m.media_product_type === "REELS" || m.media_type === "VIDEO");
  vids.filter(m => !wanted(m)).forEach(m => console.log(`    skip  ${m.permalink}`));
  items.push(...vids.filter(wanted));
  next = page.paging?.next ? page.paging.next.replace(/^https:\/\/[^/]+\/v[\d.]+\//, "").replace(/[?&]access_token=[^&]*/, "") : null;
}
const rank = m => { const i = pin.indexOf(codeOf(m)); return i < 0 ? pin.length : i; };
items = items.map((m, i) => [m, i]).sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1]).map(([m]) => m).slice(0, limit);
if (download) await mkdir(path.join(root, "assets/reels"), { recursive: true });

const reels = [];
for (const [i, m] of items.entries()) {
  const caption = m.caption || "";
  const date = new Date(m.timestamp);
  const reel = {
    title: titleFrom(caption, i),
    ig: (m.permalink.match(/\/(?:reel|p)\/([^/?]+)/) || [])[1] || "",
    src: "", poster: m.thumbnail_url || "",
    views: await views(m.id),
    chips: [date.toLocaleString("en", { month: "short", year: "numeric" }).toLowerCase(), ...tagsFrom(caption)],
    url: m.permalink
  };
  if (download) {
    try {
      if (m.media_url) reel.src = await save(m.media_url, `${reel.ig || m.id}.mp4`);
      if (m.thumbnail_url) reel.poster = await save(m.thumbnail_url, `${reel.ig || m.id}.jpg`);
    } catch (e) { console.warn(`  could not download ${m.permalink}: ${e.message}`); }
  }
  reels.push(reel);
  console.log(`${String(i + 1).padStart(2)}  ${reel.views ?? "?"} views  ${m.permalink}`);
}

if (download) {
  // drop media of reels that are no longer shown, so the repo does not keep growing
  const keep = new Set(reels.flatMap(r => [r.src, r.poster]).filter(f => f.startsWith("assets/reels/")).map(f => path.basename(f)));
  for (const f of await readdir(path.join(root, "assets/reels"))) if (!f.startsWith(".") && !keep.has(f)) await unlink(path.join(root, "assets/reels", f));
}

const out = `// Written by scripts/sync-instagram.mjs on ${new Date().toISOString().slice(0, 10)}. Re-run it to refresh view counts.\nwindow.SCRP_REELS = ${JSON.stringify(reels, null, 2)};\n`;
await writeFile(path.join(root, "js/reels.js"), out);
console.log(`\nWrote ${reels.length} reels to js/reels.js`);
