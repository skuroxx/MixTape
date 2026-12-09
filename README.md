# MixTape

> Zero-storage music streaming player with Liquid Glass & Seasonal Frost UI, 3D Cover Flow, word-by-word synced Apple Music-style lyrics, Spotify/Apple Music-grade recommendations, and **2026 Wrapped**.

**[Live Demo](https://mixtape-lemon-tau.vercel.app/)** · **[Latest Release (`v2.2.0`)](https://github.com/skuroxx/MixTape/releases/latest)**

---

## Screenshots

### Desktop Home — Winter Frost Theme (Frozen Dock & Snowdrifts)
![MixTape Desktop Home — Winter Theme](docs/screenshots/home-winter.png)

### Desktop Home — Christmas Theme (Auto-switches on Dec 25)
![MixTape Desktop Home — Christmas Theme](docs/screenshots/home-christmas.png)

### 3D Cover Flow Desktop Player
![MixTape Cover Flow Player](docs/screenshots/player-coverflow.png)

### 2026 Wrapped — Interactive Story, Autoplay & `<mixtape-aura>` SVG Web Component
<p align="center">
  <img src="docs/screenshots/wrapped-aura.png" width="46%" alt="2026 Wrapped Sound Aura" />
  <img src="docs/screenshots/wrapped-songs.png" width="46%" alt="2026 Wrapped Top Songs" />
</p>

---

## Key Features

- **PC Studio 3-Pane Workspace**: Persistent frosted sidebar, top search (`Ctrl + K` / `/`), toggleable **Up Next / Live Lyrics** side panel with inline timing offset controls, and full-width bottom player dock.
- **Desktop Player Modes**:
  - **Cover Flow**: Interactive 3D cover carousel with keyboard arrows (`←` / `→`), mouse drag, wheel scrolling, and reflection.
  - **Classic Studio**: Balanced 2-column desktop showcase (high-res album cover on the left, clickable artist, seekbar, transport, and volume controls on the right).
  - **Full Screen Mode**: Fluid blurred artwork backdrop, hover transport bar, and live word-by-word / line-by-line synced lyrics.
- **Seasonal Frost & Christmas Experience**:
  - **Seasonal (Auto)** defaults to **Winter** (arctic frost glass, piling snowdrifts & icicles along the sidebar, mobile nav, and mini-player/dock, plus gentle snowfall) and automatically switches to **Christmas** on **December 25**.
  - **Selectable App Icons**: Choose between **Winter**, **Christmas**, and **Classic** app & browser icons right from **Settings → Appearance → App icon**.
- **Spotify & Apple Music-Style Recommendation Engine** (`mixtpe2/lib/recommend.js`):
  - Multi-seed collaborative filtering across YouTube Music seed radios, artist affinity weighting, completion vs. early-skip signals, and artist diversity interleaving.
  - Generates **Quick picks**, **Daily Mix 1 & 2**, **Discovery Mix**, **On Repeat**, time-of-day mixes, and **Similar Artists**, plus inline recommendations in Playlists and the Queue.
- **2026 Wrapped**:
  - 6-slide interactive story experience with automatic top-song playback, smooth mouse-wheel/scroll & keyboard navigation, high-resolution artwork hydration (`/api/art/hq`), animated `<mixtape-aura>` SVG Web Component, 24-hour listening rhythm, personality archetype card, downloadable `1080×1350` PNG card, and one-click **Save Top Songs 2026** playlist.
- **Add Song Anywhere**:
  - Search YouTube Music directly, paste YouTube / YouTube Music / Spotify track or playlist links (`/api/resolve`, `/api/import`), or load local audio files (`.mp3`, `.wav`, `.flac`, `.m4a`, `.ogg`) from your PC.

---

## Project Structure

```text
mixtpe2/
├── app/
│   ├── layout.js               # Seasonal SSR theme & PWA metadata
│   ├── page.js                 # App shell, PC Studio layout & SVG sprite symbols
│   └── api/
│       ├── home/               # Personalized mixes & collaborative-filtering home feed
│       ├── radio/              # Taste-weighted Up Next & autoplay radio
│       ├── resolve/            # Single YouTube / Spotify track link resolver
│       ├── search/             # Songs & albums search
│       ├── album/              # Album tracklist & metadata
│       ├── import/             # Spotify & YouTube playlist importer
│       ├── lyrics/             # Multi-source word & line-synced lyrics
│       ├── art/                # Artwork proxy & HQ iTunes/Apple Music resolver
│       └── extract/            # Audio stream resolution (Cloudflare Worker + fallback)
├── client/                     # Readable browser JS/CSS sources (built into public/)
├── lib/
│   ├── recommend.js            # Scoring, diversity interleaving & related artists
│   ├── ytm.js                  # YouTube Music helpers & caching
│   └── lyrics.js               # Synced lyrics providers
├── public/                     # Generated assets, manifest.json, sw.js & PWA icons
├── scripts/build-client.mjs    # Terser + esbuild client asset bundler
└── worker/                     # Optional Cloudflare Worker for direct audio streaming
```

---

## Quick Start

```bash
cd mixtpe2
npm install
npm run dev
```

For production:

```bash
cd mixtpe2
npm run build
npm run start
```

See [mixtpe2/README.md](mixtpe2/README.md) for optional Cloudflare Worker audio-streaming setup instructions.
