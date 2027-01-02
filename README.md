# Mini Bazaar / Ravinder Garments — v14 (Direct Golu Support + App Install Icon + Sunday Sale IST Countdown + All Offers Carousel)

100% Free & Open-Source • Zero Paid APIs • Offline PWA • Single `index.html` for GitHub Pages + Optional Node/PostgreSQL Backend (`backend/`).

## Highlights (v14 Update)
1. **Bottom `Support` Icon Opens `GOLU AI` Directly:** Tapping `Support` opens the Black & Gold `GOLU AI` chat immediately without an intermediate Help page.
2. **Removed Swirling AI Orb Beside `Cart`:** Clean full-width bottom navigation capsule without the floating pink-blue orb (`#vfk-ai-fab` removed).
3. **Bottom Nav `App` Download Icon (Direct PWA Install):**
   - 6-item floating dock: **`Home` | `Support` | `Categories` | `Account` | `Cart` | `App`**.
   - On Android Chrome / Edge / Desktop, tapping **`App`** triggers the browser's **native 1-tap `beforeinstallprompt` Add to Home Screen** popup directly (manifest linked to `./manifest.json` with 192px & 512px icons!).
   - *Platform note:* Apple iOS Safari & Firefox Mobile do not allow JavaScript to silently add Home Screen icons; they show a crisp 1-line browser hint (`Share (↑) → Add to Home Screen`).
4. **`Sunday Sale` Spelling Fixed + Premium Black & Gold Real-Time IST (`Asia/Kolkata`) Countdown Timer:**
   - Fixed `Sunday Sell` → **`Sunday Sale`** everywhere (Customer + Owner Hub!).
   - Live IST countdown computed every second from real UTC → `Asia/Kolkata` time (never resets on refresh!):
     - **Mon–Sat (Pre-Sunday):** `NEXT SUNDAY • GET READY!` • `THE WAIT IS ALMOST OVER!` • `कुछ खास आने वाला है… तैयार रहिए!` • **`DD DAYS | HH HOURS | MM MINUTES | SS SECONDS`**.
     - **Sunday (00:00–23:59 IST):** `TODAY IS SUNDAY • SALE LIVE` • `SUNDAY SALE IS LIVE!` • `इंतजार खत्म! आज की Sale शुरू हो चुकी है।` • **`TODAY’S SALE ENDS IN HH HOURS | MM MINUTES | SS SECONDS`**.
     - Auto-rolls back to next Sunday after Sunday midnight IST.
   - Purely time-based UI (does **not** auto-change product prices/discounts). Future-ready `Timer Mode (IST)` selector included in **Owner Hub → `🔥 Sunday Sale`**.
5. **Top Tile `Support` → `All Offers` + Large Full-Width Promotional Banner Carousel + Owner Banner Manager:**
   - Original Mini Bazaar full-width landscape banners (`BIG SUNDAY SALE`, `BUY 2 GET 1 FREE`, `SPECIAL JEANS OFFER`) with auto-slide, prev/next arrows, dot indicators, mobile touch swipe, pause on hover, and responsive Desktop/Mobile image slots.
   - Clicking any banner opens an **Offer Detail Modal** showing **ONLY eligible products** for that offer.
   - **Owner Hub → `🎪 Offer Banners` Tab:** No-code manager to add/edit/delete banners, upload separate **Desktop & Mobile banner images**, change title/description/discount/validity/CTA/order/status/offer target!

## Default Owner Login
- **Open Owner Panel:** Home → Top-left yellow `R Ravinder` logo tile
- **User ID:** `ravinderbangrwa0@gmail` | **Password:** `Ravinder@123` | **Recovery Key:** `RG-2026-OWNER`
- **Service Worker:** `rg-live-store-v36` (hard refresh `Ctrl+Shift+R` after uploading to GitHub Pages).
