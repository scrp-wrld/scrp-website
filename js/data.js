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
    from the IDs below. `tracks` is a fallback / override list if you want a hand-picked order:
    { title, year, kind: "single" | "ep" | "album", url, art }.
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
  youtubeVideoId: "", // optional: one video ID to feature in the Visuals section

  reels: [
    { title: "Reel 01", src: "", poster: "", ig: "", views: null, chips: ["studio", "new"] },
    { title: "Reel 02", src: "", poster: "", ig: "", views: null, chips: ["freestyle"] },
    { title: "Reel 03", src: "", poster: "", ig: "", views: null, chips: ["live"] },
    { title: "Reel 04", src: "", poster: "", ig: "", views: null, chips: ["snippet"] },
    { title: "Reel 05", src: "", poster: "", ig: "", views: null, chips: ["behind the scenes"] },
    { title: "Reel 06", src: "", poster: "", ig: "", views: null, chips: ["visual"] }
  ],

  tracks: [],

  manifesto: [
    "Out of the scrap.",
    "Into the gold.",
    "Every bar weighed.",
    "Every beat stamped S."
  ],

  contact: "" // booking email, e.g. "booking@example.com"
};
