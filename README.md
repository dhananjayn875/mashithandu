# മഷിത്തണ്ട് (Mashithandu)

> **GMHHS Punkunnam 1991 SSLC Batch (Class 10) — Onam Reunions (2023–2024) & Curated Moments**

A nostalgic, mobile-first digital sanctuary created for the 1991 Class 10 batch of Government Model Higher Secondary School, Punkunnam, Thrissur, Kerala.

## 🌟 Highlights
- **Kerala Botanical Slate Aesthetic**: Deep mashi green, kasavu gold, warm parchment, and chalkboard slate.
- **Interactive Magic Slate (മാന്ത്രിക സ്ലേറ്റും മഷിത്തണ്ടും)**: HTML5 chalkboard canvas that simulates erasing chalk with *Mashithandu* to reveal the **Chinganilavu 2024** batch photo.
- **Onam Reunions Timeline (2023–2024)**: Milestone cards covering **7th Onam Reunion: Mmade Onam 2023** (10 September 2023, 96 curated moments) and **8th Onam Reunion: Chinganilavu 2024** (22 September 2024, 323 curated moments) with 1-tap gallery filtering.
- **Curated Gallery (419 Distinct Moments)**: Visually inspected across all 624 clusters to include the maximum variety of unique moments, groups, different faces, stage programs, Onam games, sadya feasts, and general committee meetings (zero burst repeats, warm natural titles with no raw camera filenames). Supports 48-photo progressive pagination, masonry/grid modes, filters, live search, and touch-swipe lightbox.
- **Then & Now (1991 vs 2023)**: Interactive split slider comparing the **1991 SSLC Batch** school photo and **Mmade Onam 2023** official group portrait.
- **Teachers Tribute (ഗുരുവന്ദനം)**: Real-photo tribute moments from the 2023 Onam stage felicitation and ceremonial lamp lighting.
- **Memory Wall (സ്മൃതിത്താളുകൾ)**: Interactive guestbook with persistent local storage.
- **ഓർമ്മ ഈണം**: Zero-dependency Web Audio school bell and pentatonic flute synthesizer.
- **WhatsApp Sharing**: 1-click sharing pre-formatted for WhatsApp batch groups.

## 🖼️ Media Pipeline & Cloud-Upgrade Readiness
- **Source Build Script (`scripts/build_media.py`)**: Deduplicates source photographs by SHA-256 hash, preserves EXIF/event dates, auto-orients portraits, strips metadata bloat, and outputs web-optimized WebP tiers (`assets/media/thumb/`, `assets/media/full/`) plus the OpenGraph cover (`assets/media/og/mashithandu-og.jpg`) and `js/media-manifest.js`.
- **Centralized Media Configuration (`js/media-config.js`)**: All static slots (`data-media-slot`) and dynamic gallery/reunion/tribute images resolve through `window.MEDIA_CONFIG.resolve()` / `resolveSlot()`. To migrate media assets to S3, Cloudflare R2, Cloudinary, or another CDN later, update only `MEDIA_CONFIG.baseUrl` in `js/media-config.js` — zero UI or template changes required.

## 🚀 Hosting Instructions
This is a 100% static, zero-dependency site. You can host it immediately on:

### Option 1: GitHub Pages (Recommended - 1 Click)
1. Go to repository **Settings** -> **Pages**.
2. Under **Build and deployment** -> **Source**, select `Deploy from a branch`.
3. Choose branch `main` and folder `/ (root)`, then click **Save**.
4. Your site will be live at: `https://dhananjayn875.github.io/mashithandu/`

### Option 2: Vercel / Netlify / Cloudflare Pages
- Connect this GitHub repo and click Deploy (no build command needed, publish directory is `.`).

### Option 3: Run Locally
```bash
python3 -m http.server 8080
# Open http://localhost:8080 in your browser
```
