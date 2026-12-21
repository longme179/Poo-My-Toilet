<div align="center">

# 🚽 Poo My Toilet! (*Đầy Bồn Cầu Đi!*)

**Share your throne. Let friends drop poos (or wholesome flowers & bubble soap) with secret toilet-paper notes — powered by 2D rigid-body physics, rippling water, and faint elevator bossa-nova.**

[![Live Demo](https://img.shields.io/badge/LIVE_APP-poomytoilet.longme.workers.dev-52e5a8?style=for-the-badge&logo=cloudflare&logoColor=000&labelColor=ffdc58)](https://poomytoilet.longme.workers.dev)
[![Cloudflare Workers + D1](https://img.shields.io/badge/Cloudflare-Workers_%2B_D1-F38020?style=for-the-badge&logo=cloudflareworkers&logoColor=white)](https://developers.cloudflare.com/workers/)
[![React 19](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=000)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)

<br />

<img src="docs/demo.gif" alt="Poo My Toilet! Live Demo — Customizing skins, dropping bubble soap, unrolling TP notes, and flushing the 2D physics bowl" width="420" />

<br />

**[🎬 Watch HD 30fps Demo Video with Organic Bossa-Nova BGM & Foley Audio (`docs/demo.mp4`)](docs/demo.mp4)**

</div>

---

## ✨ What Is This?

Inspired by [Color My Tree](https://colormytree.me), **Poo My Toilet!** flips the cozy holiday tree into a chaotic, Neobrutalist **2D side-view cutaway toilet** where friends drop customizable poos, flowers, rubber duckies, and bubble soap accompanied by secret messages written on perforated toilet paper.

Every visit opens to an empty shimmering bowl before all gifts rain down with real `matter-js` physics and smooth water ripples — so **no two visits ever settle the same**.

---

## 📸 Screenshots

| Build Your Throne (Live 2D Preview) | 2D Cutaway Physics & Rippling Water | Poos (14) & Wholesome (6) Drop Picker |
| :---: | :---: | :---: |
| <img src="docs/screenshots/home-customizer.png" alt="Home Customizer with Sakura Ceramic Bowl, Sleepy Cat Topper and Vaporwave Sunset Backdrop" width="260" /> | <img src="docs/screenshots/toilet-stage.png" alt="Side-View Cutaway Toilet with Poos, Flowers, Duckies & Smooth Water" width="260" /> | <img src="docs/screenshots/drop-modal.png" alt="Drop Modal with Wholesome Bubble Soap and Angel Halo Garnish" width="260" /> |

---

## 🚀 Key Features

### 🌊 2D Side-View Cutaway Physics & Water Ripples
- **Rigid-body `matter-js` stacking & floor overflow**: Heavy items sink and wedge; light wholesome flowers, soap, and mini duckies float near the surface; viral piles spill right over the rim onto the bathroom floor (`🌊 N ON FLOOR!`).
- **CFL-stable 1D wave water**: Fixed-timestep damped wave solver with velocity clamping, `NaN` self-healing, cartoon splash droplets, and rising bubbles.
- **Floor-recall flush vortex**: Pulling the tank flush handle launches spilled floor items back over the rim in a parabolic arc, swirls everything down the S-trap drain, refills the bowl, and drops the whole pile fresh.
- **Mobile-first touch routing**: Swiping empty air, walls, tank, floor, or across water natively scrolls the page at 60fps (`touch-action: pan-y`), while touching directly on an item (`touch-action: none`) taps to read or drags in 2D.

### 🎨 Creative Customization & Wholesome Drops
- **20 Drop Skins** split into two tabs:
  - **💩 Poos (14)**: Classic Swirl, Golden VIP, Spicy Flame, Unicorn Swirl, Stealth Ninja, Coffee Rocket, Matcha Swirl, Ghost Poop, Brick Loaf, 3AM Taco, Galaxy Swirl, Boba Milk Tea, Melted Sundae, Royal Turd.
  - **🌸 Wholesome (6)**: Red Rose, Sakura Bloom, Sunflower, Bubble Soap (spawns extra bubbles!), Mini Ducky, Love Heart.
- **8 Garnishes**: Plain, Corn, Tiny Flag, Crown, Flies, Sparkles, Angel Halo, Cute Bow.
- **9 Toilet Bowls**: Classic Porcelain, Billionaire Gold, Tokyo Cyber Bidet, Street Squat, Rustic Outhouse, Crystal Ice, RGB Gaming, Sakura Ceramic, Volcanic Lava.
- **10 Tank Toppers**: Rubber Duck, Red Plunger, Tiny Cactus, Manga Stack, Scented Candle, TP Crown, Sleepy Cat, Zen Bonsai, Gold Trophy, Goldfish Bowl.
- **6 Neobrutalism Bathroom Vibes** (`ekmas/neobrutalism-components` + Tailwind CSS v4) with full **English & Vietnamese** i18n.

### 🎷 Organic Bathroom-Lounge Audio (Zero 8-Bit Chiptunes)
- **Faint Funny Elevator Bossa-Nova BGM**: Synthesized live with warm acoustic/FM models — muted nylon pizzicato bass, soft 2-op FM Rhodes electric-piano jazz chords (`Cmaj9 → A7♭13 → Dm9 → G13`), brushed pink-noise shaker, woody rim-clave, and sparse marimba / breathy lounge-whistle variations routed through a procedural **tiled-bathroom convolution reverb**.
- **Organic Foley SFX**: Minnaert bubble-cavitation water plops (tailored per item weight, plus rubber-ducky squeaks & wholesome kalimba sparkles), 3-stage porcelain flush vortex (chrome handle clank → swirling LFO S-trap gurgle → tank refill hiss with automatic BGM ducking), and fibrous toilet-paper roll rustle.
- **Respectful Default-ON Lifecycle**: Audio is ON by default, unlocks smoothly on the first user gesture, auto-pauses on tab switch/screen lock (`visibilitychange`), and toggles cleanly from the header (`🔊` / `🔇`).

### 🔐 Privacy, Passwordless Auth & Data Safety
- **Strictly Owner-Only Notes**: Visitors see clean artwork in the bowl (no lock clutter); tapping an item opens the locked toilet-paper modal while the Worker strips `message: null` server-side.
- **3 Unlock Modes**: `⚡ Instant`, `🪠 Clog Goal` (unlock after N drops), and `⏳ Time-Lock` (countdown to a date), plus Owner Emergency Plunge.
- **Passwordless Device Auto-Login + 1 Active Toilet per IP**: A 256-bit `HttpOnly` `pmt_device` cookie automatically recognizes creators on their own device (safe on shared Wi-Fi — never logs strangers in by IP), paired with a Golden Plunger Link & optional PBKDF2 Recovery PIN for cross-device recovery.
- **30-Day Audited Auto-Expiry**: Daily Cloudflare Cron Trigger (`0 3 * * *`) cleans up toilets inactive for 30+ days with multi-layer safeguards (visits & drops reset the timer, Date-locked toilets are protected until `unlock_at + 14 days`, clock sanity floor, and separate 2-button delete confirmation).
- **Scannable QR PNG Exports**: One-tap 9:16 Story Invite Card and 1:1 Toilet Paper Roast Card exports with crisp integer-pixel QR codes.

---

## 🏗️ Architecture

```mermaid
flowchart LR
    UI["React 19 + Tailwind v4 SPA<br/>(Matter.js 2D Physics + Web Audio)"] -->|"/api/* (JSON + HttpOnly Cookies)"| Worker["Cloudflare Worker<br/>(Routes + HTMLRewriter OG Tags)"]
    Worker --> D1[("Cloudflare D1 (SQLite)<br/>toilets · poos · owner_sessions · rate_limits")]
    Cron["Cloudflare Cron Trigger<br/>0 3 * * * UTC"] --> Worker
    Worker -->|"Static Assets"| Assets["Workers Static Assets<br/>(Vite Production Bundle)"]
```

---

## 🛠️ Local Development

### Prerequisites
- **Node.js 22+** (also used for `node:sqlite` in Vitest E2E tests)
- **npm**

### Setup & Run

```bash
git clone https://github.com/longme179/Poo-My-Toilet-.git
cd Poo-My-Toilet-
npm install

# Apply all D1 migrations locally
npm run db:migrate:local

# Start Vite dev server with live Cloudflare Worker & local D1
npm run dev
```

Open `http://localhost:5173` in your browser!

### Testing & Type-Checking

```bash
# Regenerate Wrangler Env types
npm run types

# Typecheck (client + worker) & production build
npm run build

# Run full Vitest suite (validation, crypto, physics/water stability, audio, E2E SQLite API, expiry audit)
npm test
```

---

## ☁️ Deploying to Cloudflare Workers + D1

1. Create a D1 database and update `database_id` in [wrangler.jsonc](wrangler.jsonc):
   ```bash
   npx wrangler d1 create poomytoilet-db
   ```
2. Apply migrations to production D1 **before** deploying Worker code:
   ```bash
   npm run db:migrate:remote
   ```
3. Build and deploy:
   ```bash
   npm run deploy
   ```
   *(Or connect the GitHub repository to **Cloudflare Workers Builds** for automatic deploys on every push to `main`.)*

---

## 📂 Project Structure

```text
├── migrations/              # D1 SQLite migrations (0001_init, 0002_auto_expiry, 0003_device_ip_limit)
├── shared/                  # Shared catalog (skins/limits), TypeScript types & runtime validators
├── worker/                  # Cloudflare Worker entrypoint, auth cookies, PBKDF2 crypto, rate-limit, expiry & routes
├── src/
│   ├── components/
│   │   ├── art/             # Side-view ToiletPhysicsStage (5-layer canvas/SVG) & 20-skin PooSprite SVGs
│   │   └── ui/              # Neobrutalism primitives (NeoButton, NeoCard, NeoDialog, NeoMarquee...)
│   ├── i18n/                # English & Vietnamese translations
│   ├── lib/                 # Matter.js physics + 1D water solver, organic Foley SFX, Bossa-Nova BGM, QR Story cards
│   └── pages/               # HomePage (customizer + active-toilet banner), ToiletPage, NotFoundPage
├── tests/                   # Vitest unit & real-SQLite E2E suites
└── docs/                    # Demo video (MP4 + GIF) and showcase screenshots
```

---

## 🙌 Credits

- Built by **LONGME** ([@longme179](https://github.com/longme179))
- Concept inspired by [Color My Tree](https://colormytree.me)
- Neobrutalism visual language inspired by [ekmas/neobrutalism-components](https://github.com/ekmas/neobrutalism-components)
