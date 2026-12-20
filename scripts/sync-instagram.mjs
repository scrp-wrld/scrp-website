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
import { writeFile, mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const limit = Number(args[args.indexOf("--limit") + 1]) || 9;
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
while (next && items.length < limit) {
  const page = await get(next);
  items.push(...page.data.filter(m => m.media_product_type === "REELS" || m.media_type === "VIDEO"));
  next = page.paging?.next ? page.paging.next.replace(/^https:\/\/[^/]+\/v[\d.]+\//, "").replace(/[?&]access_token=[^&]*/, "") : null;
}
items = items.slice(0, limit);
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

const out = `// Written by scripts/sync-instagram.mjs on ${new Date().toISOString().slice(0, 10)}. Re-run it to refresh view counts.\nwindow.SCRP_REELS = ${JSON.stringify(reels, null, 2)};\n`;
await writeFile(path.join(root, "js/reels.js"), out);
console.log(`\nWrote ${reels.length} reels to js/reels.js`);
