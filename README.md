# SCRP — artist site

A static site for SCRP (Scrap): dark, struck-gold, ASCII VFX. No build step.

```bash
npx serve .        # or: python3 -m http.server
```

## Fill it in: `js/data.js`

Everything you need to edit is in that one file.

- **Reels**: put vertical videos in `assets/reels/` and set `src`, or set `ig` to a reel shortcode to embed it.
  Set `views` to the real number from Instagram Insights. The chip says "views soon" until you do; the site never makes up a number.
- **Music**: the Spotify artist player and the Apple Music catalogue (releases, years and artwork) load live in the visitor's browser from the IDs in `data.js`.
  `tracks` already holds the 12 releases pulled from Apple Music (Dec 2026) as a fallback. Set `liveCatalogue: false` to keep your own order.
- **YouTube**: set `links.youtube`, and `youtubeVideoId` to feature one video.
- **Contact**: set `contact` to a booking email.

## What's in it

- `js/main.js`: one ASCII engine (`AsciiField`) drives every canvas. Its character ramp ends in `S C R P`, so the densest gold is always the initials.
  - Hero: liquid-gold field behind a giant ASCII **S**. The pointer bends it like a lens, a click sends a shockwave, and rows tear like VHS every few seconds.
  - Reels: a pinned horizontal strip with chips above each video, 3D tilt and a specular edge. Empty frames loop an ASCII initial.
  - Music: an ASCII record that you can flick to spin, the Spotify player, and a release list with artwork that follows the cursor.
  - The room: [hairline](https://github.com/lucasmarkes/hairline) figures (turntable, levels, pads, signal) re-skinned in gold. MIT, vendored in `vendor/`.
  - WRLD: the manifesto fills with gold as you scroll.
  - Footer: a giant ASCII SCRP that scatters around the pointer.
  - Also: an ASCII loader, a gold ASCII cursor trail, scramble text, magnetic buttons and static grain.
- Every animation respects `prefers-reduced-motion`, and the content still shows with scripts off.

## Skills installed for future work (`.claude/skills/`)

- `hallmark`: design rules and lint (`node .claude/skills/hallmark/scripts/sloplint.mjs index.html --render`).
- `hairline-create`: draws new isometric figures on the hairline engine.
