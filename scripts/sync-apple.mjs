#!/usr/bin/env node
// Refresh js/catalog.js and assets/covers/ from Apple's public catalogue (no key needed).
//   node scripts/sync-apple.mjs [artistId]
import { writeFile, mkdir, access } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const id = process.argv[2] || "1500876544";
const get = async u => (await fetch(u)).json();
const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const albums = (await get(`https://itunes.apple.com/lookup?id=${id}&entity=album&limit=200`)).results
  .filter(r => r.wrapperType === "collection").sort((a, b) => b.releaseDate.localeCompare(a.releaseDate));
const songs = (await get(`https://itunes.apple.com/lookup?id=${id}&entity=song&limit=200`)).results.filter(r => r.wrapperType === "track");
await mkdir(path.join(root, "assets/covers"), { recursive: true });

const out = [];
for (const a of albums) {
  const title = a.collectionName.replace(/ - (Single|EP)$/i, "");
  const s = slug(title), cover = `assets/covers/${s}.jpg`;
  try { await access(path.join(root, cover)); } catch {
    const img = await fetch(a.artworkUrl100.replace("100x100bb", "1000x1000bb"));
    await writeFile(path.join(root, cover), Buffer.from(await img.arrayBuffer()));
  }
  out.push({
    id: s, title,
    kind: / - EP$/i.test(a.collectionName) ? "ep" : a.trackCount <= 3 ? "single" : "album",
    year: +a.releaseDate.slice(0, 4), date: a.releaseDate.slice(0, 10), cover, url: a.collectionViewUrl.split("?")[0],
    tracks: songs.filter(t => t.collectionId === a.collectionId).sort((x, y) => x.trackNumber - y.trackNumber)
      .map(t => ({ n: t.trackNumber, title: t.trackName, secs: Math.round(t.trackTimeMillis / 1000), preview: t.previewUrl || "", url: t.trackViewUrl.split("?")[0] }))
  });
  console.log(`${out.at(-1).kind.padEnd(6)} ${title} (${out.at(-1).tracks.length})`);
}
await writeFile(path.join(root, "js/catalog.js"),
  `// SCRP catalogue, pulled from Apple Music on ${new Date().toISOString().slice(0, 10)}. Refresh: node scripts/sync-apple.mjs\n// Previews are Apple's official 30 second clips, streamed from Apple.\nwindow.SCRP_CATALOG = ${JSON.stringify(out, null, 1)};\n`);
