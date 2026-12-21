// Builds everything search and answer engines read, from the same data the page plays:
// JSON-LD (artist, releases, tracks, FAQ), the crawlable About / Releases / FAQ section,
// sitemap.xml, robots.txt and llms.txt. Run after a catalogue sync: node scripts/build-seo.mjs
// Every fact comes from js/catalog.js (Apple Music) or js/data.js; nothing is invented here.
import { readFileSync, writeFileSync } from "node:fs";
import vm from "node:vm";

const SITE = "https://scrp.world/";
const ctx = { window: {} };
vm.runInNewContext(readFileSync("js/catalog.js", "utf8") + readFileSync("js/data.js", "utf8"), ctx);
const CAT = ctx.window.SCRP_CATALOG, D = ctx.window.SCRP;
const NAME = "SCRAP";

const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const fmtDate = iso => new Date(iso + "T00:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const dur = s => `PT${Math.floor(s / 60)}M${s % 60}S`;
const kindName = { album: "Album", ep: "EP", single: "Single" };
const abs = p => SITE + p.replace(/^\//, "");

const byDate = [...CAT].sort((a, b) => b.date.localeCompare(a.date));
const first = byDate[byDate.length - 1];
const albums = CAT.filter(r => r.kind === "album"), eps = CAT.filter(r => r.kind === "ep"), singles = CAT.filter(r => r.kind === "single");
const trackCount = CAT.reduce((n, r) => n + r.tracks.length, 0);
const features = [...new Set(CAT.flatMap(r => r.tracks.flatMap(t => [...t.title.matchAll(/feat\. ([^)]+)\)/g)].flatMap(m => m[1].split(/ & |, /)))))];
const listen = [D.links.spotify, D.links.apple, D.links.youtube].filter(Boolean);
const sameAs = [D.links.spotify, D.links.apple, D.links.instagram, D.links.youtube].filter(Boolean);
const lead = albums[0] || byDate[0];

/* ------------------------------------------------------------- the answers */
const about = `${NAME} (also written SCRP, pronounced "scrap") is a hip hop artist who raps in Hindi. ` +
  `Since the first single, ${first.title}, in ${new Date(first.date).getUTCFullYear()}, ${NAME} has put out ${CAT.length} releases on Apple Music: ` +
  `${albums.length} album${albums.length === 1 ? "" : "s"}, ${eps.length} EPs and ${singles.length} singles, ${trackCount} tracks in all. ` +
  `The album ${lead.title} came out on ${fmtDate(lead.date)} with ${lead.tracks.length} tracks.`;

const faq = [
  ["Who is SCRAP?", about],
  [`What is SCRAP's latest album?`,
    `${lead.title}, released on ${fmtDate(lead.date)}, with ${lead.tracks.length} tracks. New singles and drops are announced first on Instagram at ${D.handle}.`],
  [`What songs are on ${lead.title}?`,
    `${lead.title} has ${lead.tracks.length} tracks: ${lead.tracks.map(t => t.title).join(", ")}.`],
  ["How do you pronounce SCRP?", `"Scrap". The name is written SCRP or SCRAP; the logo spells out SCRAP.`],
  ["Where can I listen to SCRAP?", `On Spotify and Apple Music, and with 30 second previews of every track on scrp.world. Reels and new drops are on Instagram at ${D.handle}.`],
  ["Which artists has SCRAP worked with?", features.length ? `Tracks feature ${features.join(", ")}.` : ""],
  ["What was SCRAP's first release?", `${first.title}, a single released on ${fmtDate(first.date)}.`]
].filter(([, a]) => a);

/* ---------------------------------------------------------------- JSON-LD */
const artistId = SITE + "#artist";
const graph = [
  { "@type": "WebSite", "@id": SITE + "#site", url: SITE, name: NAME, alternateName: ["SCRP", "Scrap"], inLanguage: "en", publisher: { "@id": artistId } },
  {
    "@type": "MusicGroup", "@id": artistId, name: NAME, alternateName: ["SCRP", "Scrap"],
    description: about, url: SITE, genre: ["Hip hop", "Hindi hip hop"],
    image: abs("assets/og.jpg"), logo: abs("assets/logo-scrap.svg"), sameAs,
    album: CAT.map(r => ({ "@id": `${SITE}#release-${r.id}` }))
  },
  ...CAT.map(r => ({
    "@type": "MusicAlbum", "@id": `${SITE}#release-${r.id}`, name: r.title,
    albumReleaseType: { album: "AlbumRelease", ep: "EPRelease", single: "SingleRelease" }[r.kind],
    albumProductionType: "StudioAlbum", datePublished: r.date, image: abs(r.cover),
    byArtist: { "@id": artistId }, numTracks: r.tracks.length, url: r.url,
    track: {
      "@type": "ItemList", numberOfItems: r.tracks.length,
      itemListElement: r.tracks.map(t => ({
        "@type": "ListItem", position: t.n,
        item: { "@type": "MusicRecording", name: t.title, duration: dur(t.secs), url: t.url, byArtist: { "@id": artistId }, inAlbum: { "@id": `${SITE}#release-${r.id}` } }
      }))
    }
  })),
  { "@type": "FAQPage", "@id": SITE + "#faq", mainEntity: faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) }
];
const jsonld = `<script type="application/ld+json">\n${JSON.stringify({ "@context": "https://schema.org", "@graph": graph }, null, 1).replace(/</g, "\\u003c")}\n</script>`;

/* ---------------------------------------------------- crawlable, visible copy */
const releases = byDate.map(r => `          <li><a href="${esc(r.url)}" target="_blank" rel="noopener"><time datetime="${r.date}">${new Date(r.date).getUTCFullYear()}</time><span class="rl-title">${esc(r.title)}</span><span class="rl-kind">${kindName[r.kind]}${r.tracks.length > 1 ? `, ${r.tracks.length} tracks` : ""}</span></a></li>`).join("\n");
const faqHtml = faq.map(([q, a]) => `          <details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("\n");
const section = `<!-- seo:about (generated by scripts/build-seo.mjs from the catalogue; edit the data, not this block) -->
    <section id="about" class="about" aria-labelledby="about-title">
      <div class="container about-grid">
        <div class="section-head">
          <p class="section-kicker"><span class="section-no"></span><span class="deva" lang="hi">परिचय</span></p>
          <h2 id="about-title" class="section-title">About</h2>
          <p class="about-lede">${esc(about)}</p>
          <p class="about-listen">Listen on ${[["Spotify", D.links.spotify], ["Apple Music", D.links.apple], ["YouTube", D.links.youtube]].filter(([, u]) => u).map(([n, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${n}</a>`).join(", ")}. Follow <a href="${esc(D.links.instagram)}" target="_blank" rel="noopener">${esc(D.handle)}</a>.</p>
        </div>
        <div class="about-releases">
          <h3 class="about-h">Every release</h3>
          <ol class="release-list">
${releases}
          </ol>
        </div>
        <div class="about-faq">
          <h3 class="about-h">Questions</h3>
${faqHtml}
        </div>
      </div>
    </section>
    <!-- /seo:about -->`;

/* --------------------------------------------------------------- write out */
let html = readFileSync("index.html", "utf8");
const swap = (name, body) => {
  const re = new RegExp(`<!-- seo:${name}[\\s\\S]*?<!-- /seo:${name} -->`);
  if (!re.test(html)) throw new Error(`marker seo:${name} missing in index.html`);
  html = html.replace(re, body);
};
swap("jsonld", `<!-- seo:jsonld -->\n  ${jsonld}\n  <!-- /seo:jsonld -->`);
swap("about", section);
writeFileSync("index.html", html);

const today = new Date().toISOString().slice(0, 10);
writeFileSync("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
  <url>
    <loc>${SITE}</loc>
    <lastmod>${today}</lastmod>
${CAT.map(r => `    <image:image><image:loc>${abs(r.cover)}</image:loc></image:image>`).join("\n")}
  </url>
</urlset>
`);
writeFileSync("robots.txt", `# Every crawler, search and AI answer engines included, is welcome.
User-agent: *
Allow: /

Sitemap: ${SITE}sitemap.xml
`);
writeFileSync("llms.txt", `# ${NAME}

> ${about}

Official site: ${SITE}
Instagram: ${D.links.instagram}
${listen.map(u => `Listen: ${u}`).join("\n")}

## Releases (newest first)

${byDate.map(r => `- ${r.title} (${kindName[r.kind]}, ${fmtDate(r.date)}): ${r.tracks.map(t => t.title).join("; ")}. ${r.url}`).join("\n")}

## Questions

${faq.map(([q, a]) => `### ${q}\n${a}`).join("\n\n")}
`);
console.log(`seo: ${CAT.length} releases, ${trackCount} tracks, ${faq.length} answers`);
