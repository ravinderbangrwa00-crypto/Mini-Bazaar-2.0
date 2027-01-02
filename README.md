# Mini Bazaar / Ravinder Garments — v11 (12-Lang Onboarding + Live Face Check + Anti-Fraud + CRM & PDF + Backend)

100% Free & Open-Source • Zero Paid APIs • Offline PWA • Single `index.html` for GitHub Pages + Optional Node/PostgreSQL Backend (`backend/`).

## Highlights (v11 Update)
1. **Step 1 Onboarding = All 12 Languages:** First-time launch opens directly on the complete 12-language monument card grid (`हिंदी`, `தமிழ்`, `తెలుగు`, `ಕನ್ನಡ`, `English`, `मराठी`, `বাংলা`, `ગુજરાતી`, `ଓଡ଼ିଆ`, `മലയാളം`, `ਪੰਜਾਬੀ`, `অসমীয়া`) — identical to `Account → Change language`.
2. **A-to-Z Language Consistency:** Selecting **English** keeps Step 1, Step 2, Home, Empty Cart, Wishlist & Collections, Saved Addresses, PIN popup, Support, Sunday Sell, and toasts in pure English (zero Hinglish leakage).
3. **Step 2 Onboarding + Live Face Verification (MediaPipe):**
   - **`Store Owner Login` removed** from Step 2 (accessible via top-left yellow store logo tile on Home).
   - Prominent **`Get 50 SuperCoins on your first login!`** loyalty banner.
   - Explicit **camera & privacy consent** checkbox before activating camera.
   - Real **MediaPipe Face Landmarker** (`@mediapipe/tasks-vision` + `face_landmarker.task`) circular scanner with face centering, straight gaze, **eye blink detection**, **randomized head turn (`LEFT`/`RIGHT`)**, and basic inter-frame motion anti-photo check.
   - Honest disclaimer: browser-based liveness helps deter bots/spam and is **not** government-certified biometric KYC.
   - Real **Alternative Verification** (randomized arithmetic human challenge + honeypot + timing guard) when camera is unavailable/declined.
   - **Returning Account Recovery:** Re-entering an existing mobile number on a new device restores the existing Customer ID & profile and logs a `New Device Login` event.
4. **Anti-Fraud & COD Risk Engine:** Dynamic 0–100 risk score computed from real orders, COD cancellations, returns/refusals, rapid order bursts, shared devices, verification status, and address length. Connected to COD Checkout (never permanently auto-blocks based only on device/face similarity).
5. **Three Dedicated Owner Hub Modules (Zero Dummy Data, Zero Raw Biometrics):**
   - **`🪪 Verification` Dashboard:** KPIs + 7 filters (`All`, `Verified Customers`, `Pending Verification`, `Failed Verification`, `Suspicious Accounts`, `New Device Logins`, `High-Risk Customers`).
   - **`👥 Customers` CRM:** Search, status/risk/date-range filters, sorting, **full 7-section profile** (Personal + Edit Permanent Address, Face Verification metadata, Device History, Complete Orders, Payments, Analytics, Fraud & Security), and **`DOWNLOAD COMPLETE PROFILE PDF`** (A4 print-ready MINI BAZAAR report with Hindi/English fonts & page numbers!).
   - **`🏢 Retailers` CRM:** Separate sidebar icon + `+ Add Retailer`, search/status/date-range filters, sorting, **full 6-section business profile** (Business Info, Verification, Wholesale Orders, Financials/Credit Limit, Monthly Analytics, Security), and **`DOWNLOAD COMPLETE PROFILE PDF`**.
6. **Complete Free Backend Included (`backend/`):**
   - `backend/schema.sql`, `backend/server.js`, `backend/package.json`, `backend/.env.example`, and `backend/BACKEND_SETUP.md` for real server-generated device credentials, AES-256-GCM encrypted attestations, HMAC payment gateway webhook verification, RLS isolation, and DPDP deletion endpoint.

## Default Owner Login
- **Open Owner Panel:** Top-left yellow store logo tile
- **User ID:** `ravinderbangrwa0@gmail` | **Password:** `Ravinder@123` | **Recovery Key:** `RG-2026-OWNER`
- **Service Worker:** `rg-live-store-v30` (hard refresh `Ctrl+Shift+R` after uploading to GitHub Pages).
