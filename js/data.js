/*
  SCRP — site content. This is the only file you need to edit.

  REELS
  - Drop vertical video files into /assets/reels/ and set `src` (e.g. "assets/reels/01.mp4").
    Optional `poster` image. Videos autoplay muted on hover / when in view.
  - Or set `ig` to the reel's shortcode (the part after instagram.com/reel/) to embed it.
  - `views` is the real view count from Instagram Insights (a number, e.g. 1240000).
    Leave it null and the chip says "views soon" — the site never makes a number up.
  - `chips` are the tags shown above the video.

  MUSIC
  - The Spotify player and the Apple Music catalogue load live in the visitor's browser
    from the IDs below. `tracks` (pulled from Apple Music on 2026-12-20) shows first, then the
    live catalogue replaces it so new releases appear on their own. Set `liveCatalogue: false`
    to keep your own hand-picked order: { title, year, kind: "single" | "ep" | "album", url, art }.
*/
window.SCRP = {
  name: "SCRP",
  spoken: "Scrap",
  handle: "@scrpwrld",
  line: "Hip hop pulled out of the scrap and beaten into gold.",

  links: {
    spotify: "https://open.spotify.com/artist/6hTsHCXhKOZ6RHeFFCGOYm",
    apple: "https://music.apple.com/us/artist/scrap/1500876544",
    instagram: "https://www.instagram.com/scrpwrld/",
    youtube: "" // paste the channel URL, e.g. "https://www.youtube.com/@scrpwrld"
  },

  spotifyArtistId: "6hTsHCXhKOZ6RHeFFCGOYm",
  appleArtistId: "1500876544",
  liveCatalogue: true,
  youtubeVideoId: "", // optional: one video ID to feature in the Visuals section

  reels: [
    { title: "Reel 01", src: "", poster: "", ig: "", views: null, chips: ["studio", "new"] },
    { title: "Reel 02", src: "", poster: "", ig: "", views: null, chips: ["freestyle"] },
    { title: "Reel 03", src: "", poster: "", ig: "", views: null, chips: ["live"] },
    { title: "Reel 04", src: "", poster: "", ig: "", views: null, chips: ["snippet"] },
    { title: "Reel 05", src: "", poster: "", ig: "", views: null, chips: ["behind the scenes"] },
    { title: "Reel 06", src: "", poster: "", ig: "", views: null, chips: ["visual"] }
  ],

  tracks: [
    {"title": "412201", "year": 2024, "kind": "album", "url": "https://music.apple.com/us/album/412201/1784430817", "art": "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/25/0c/3e/250c3e1f-71b7-d7c0-bbc7-e0adbcb4ef45/artwork.jpg/600x600bb.jpg"},
    {"title": "FULL BT", "year": 2024, "kind": "single", "url": "https://music.apple.com/us/album/full-bt-single/1779575454", "art": "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/61/90/0b/61900b32-4819-410c-0316-8b40f23202a2/artwork.jpg/600x600bb.jpg"},
    {"title": "GHAAS (interlude)", "year": 2024, "kind": "single", "url": "https://music.apple.com/us/album/ghaas-interlude-single/1763653819", "art": "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/47/74/6e/47746e0f-a314-c389-a882-61d9c1b72654/artwork.jpg/600x600bb.jpg"},
    {"title": "Side Effects", "year": 2023, "kind": "single", "url": "https://music.apple.com/us/album/side-effects-single/1662252726", "art": "https://is1-ssl.mzstatic.com/image/thumb/Music113/v4/79/f9/2b/79f92bd3-17f4-ef82-64a7-fc8d23f4fc08/artwork.jpg/600x600bb.jpg"},
    {"title": "Shaam", "year": 2021, "kind": "single", "url": "https://music.apple.com/us/album/shaam-single/1577396975", "art": "https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/da/e7/5c/dae75c43-2402-ced1-a4ad-5fd364195d10/artwork.jpg/600x600bb.jpg"},
    {"title": "Sapna", "year": 2021, "kind": "single", "url": "https://music.apple.com/us/album/sapna-single/1569574870", "art": "https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/ec/16/b0/ec16b0ed-0f57-4f85-2bc0-61e0b5df4507/artwork.jpg/600x600bb.jpg"},
    {"title": "It's Lonely Without You Here", "year": 2021, "kind": "ep", "url": "https://music.apple.com/us/album/its-lonely-without-you-here-ep/1553774258", "art": "https://is1-ssl.mzstatic.com/image/thumb/Music114/v4/16/b6/23/16b623c3-be59-020b-f9aa-7cba6854a412/artwork.jpg/600x600bb.jpg"},
    {"title": "Thami Thami", "year": 2021, "kind": "single", "url": "https://music.apple.com/us/album/thami-thami-single/1546785364", "art": "https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/e4/38/e6/e438e68a-59c5-54e4-1a28-7b4f5ddd3938/artwork.jpg/600x600bb.jpg"},
    {"title": "Safal", "year": 2020, "kind": "single", "url": "https://music.apple.com/us/album/safal-single/1533479787", "art": "https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/ec/9f/f4/ec9ff434-1600-b6e6-3d5d-b445fe1f54af/artwork.jpg/600x600bb.jpg"},
    {"title": "Vichaar", "year": 2020, "kind": "ep", "url": "https://music.apple.com/us/album/vichaar-ep/1509831422", "art": "https://is1-ssl.mzstatic.com/image/thumb/Music123/v4/44/03/2d/44032d64-6413-7791-270b-2b580d8f6ec5/artwork.jpg/600x600bb.jpg"},
    {"title": "Hello Mummy", "year": 2020, "kind": "single", "url": "https://music.apple.com/us/album/hello-mummy-single/1499557223", "art": "https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/9b/31/50/9b315001-3403-04fe-a22c-3313e81182aa/artwork.jpg/600x600bb.jpg"},
    {"title": "Door", "year": 2020, "kind": "single", "url": "https://music.apple.com/us/album/door-single/1500885091", "art": "https://is1-ssl.mzstatic.com/image/thumb/Music114/v4/df/21/80/df218001-992a-6fc1-54da-c793eb156ab8/artwork.jpg/600x600bb.jpg"}
  ],

  manifesto: [
    "Out of the scrap.",
    "Into the gold.",
    "Every bar weighed.",
    "Every beat stamped S."
  ],

  contact: "" // booking email, e.g. "booking@example.com"
};
