# SCRP — artist site

A static site for SCRP (Scrap): dark, struck-gold, ASCII VFX. No build step.

```bash
npx serve .        # or: python3 -m http.server
```

## Fill it in: `js/data.js`

- **Reels**: video files in `assets/reels/` (`src`) or Instagram shortcodes (`ig`), plus real `views`. Or run the Instagram sync below.
- **Music**: `js/catalog.js` holds all 12 releases, 32 tracks, covers and Apple's official 30 second previews.
  After a new drop: `NODE_USE_ENV_PROXY=1 node scripts/sync-apple.mjs` (the env var only matters behind a proxy).
- **YouTube** (`links.youtube`, `youtubeVideoId`) and **booking** (`contact`).

## Instagram reels and view counts, automatically

Instagram only serves reels and view counts to a logged-in owner, so the sync uses the official Graph API:

1. Make @scrpwrld a professional account (Instagram app: Settings, Account type and tools, Switch to professional).
2. At developers.facebook.com create an app, add "Instagram API with Instagram Login", and generate a long-lived token for @scrpwrld with `instagram_business_basic` and `instagram_business_manage_insights`.
3. In this repo on GitHub: Settings, Secrets and variables, Actions, New repository secret. Name it `IG_TOKEN` and paste the token.
4. Actions, "Sync Instagram reels", Run workflow. After that it runs every day by itself, commits the new reels and view counts, and the site redeploys.

Long-lived Instagram tokens last 60 days. When the daily sync starts failing, generate a new token and replace the secret.

To pick what shows, edit `reels.config.json`:

- `limit`: how many reels the site shows.
- `skip`: shortcodes (the part after `instagram.com/reel/`) to hide, such as comedy reels.
- `skipWords`: a reel whose caption contains any of these words is hidden. It already lists the usual comedy words and emoji.
- `pin`: shortcodes that always come first, in this order.

To run it on your own machine instead:

```bash
IG_TOKEN=your_token npm run sync:instagram
```

It writes `js/reels.js` (real titles, tags, dates and view counts) and downloads each video and cover into `assets/reels/`, removing ones no longer shown.

## What's on the page

| Section | What it does |
| --- | --- |
| Hero | Cut-out of SCRP in front of the gold wordmark, two gold pose echoes, liquid ASCII **S** behind. The figure and echoes pump with the bass when music plays. |
| Player | Sticky bar on every screen: real 30s previews, queue across all releases, live frequency visualiser, spinning cover, seek, space to play/pause. |
| The crate | 3D coverflow of every release (drag, wheel, arrow keys, filter by album/EP/single). The front sleeve has a gold foil sheen; the record slides out and spins while it plays; every track plays. Full Spotify player tucked underneath. |
| Reels | Pinned sideways strip, chips above each video with real view counts. |
| 19:31 | The four window frames as a scroll-driven VHS tape: hard cuts with tape tears, scanlines, a timecode that runs from 19:31. |
| Darkroom | The night shoot through five processes (gold leaf, ASCII, halftone, live glitch, raw); a lens shows the raw photo under the pointer; click for a lightbox. |
| Scrapbook | Cut-out stickers, taped prints and gold stamps you can drag around; shuffle the table. |
| WRLD | Manifesto fills with gold over the fog-carts night photo, which cuts to the fireworks at the end. |
| Footer | Your photos trail behind the cursor over a giant ASCII SCRP. |

Photos live in `assets/photos/` (`-sm` is the small size), cut-outs in `assets/cutouts/`, covers in `assets/covers/`.
Every animation has a `prefers-reduced-motion` fallback.

## Skills installed for future work (`.claude/skills/`)

- `hallmark`: design rules and lint (`node .claude/skills/hallmark/scripts/sloplint.mjs index.html --render`).
