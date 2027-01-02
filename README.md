# Mini Bazaar / Ravinder Garments — v12 (Face-First Blink Verification + Forensic Device/IP + Owner Re-Verify & Edit)

100% Free & Open-Source • Zero Paid APIs • Offline PWA • Single `index.html` for GitHub Pages + Optional Node/PostgreSQL Backend (`backend/`).

## Highlights (v12 Update)
1. **App Launch Order = Face-First Step 0 (`#vfk-onb-face`):**
   - Right after the yellow splash, **Live Face Blink Verification** opens FIRST with an **animated SVG eye-blink visual guide** (eyes smoothly closing → opening → closing → opening, so customers understand instantly without needing to read!).
   - Prompts for camera permission (explicit consent toggle, zero raw video saved) and uses real **MediaPipe Face Landmarker** blendshapes (`eyeBlinkLeft` / `eyeBlinkRight`) for a **2-blink live check** + basic anti-static-photo motion check.
   - Real **Alternative Human Check** fallback (arithmetic challenge + timing guard) when camera/model is unavailable or declined.
2. **Returning Customer Recognition vs New User Flow:**
   - Computes a privacy-preserving 8-ratio normalized geometric face descriptor + SHA-256 hash (`faceDescriptorHash`) from real MediaPipe landmarks (zero raw images/videos saved).
   - If a returning face matches within strict distance threshold (`< 0.055`), asks 1-tap confirmation (`Welcome back, <Name>? → Yes, Open My Account / Not Me`).
   - New/unmatched users go smoothly to **Step 1 (All 12 Languages)** → **Step 2 (Name + Mobile Number, NO duplicate face scan, NO `Store Owner Login`)**.
3. **Forensic Device & Public IP Record (Read-Only):**
   - Captures all lawful, browser-accessible metadata: Public IP (`api.ipify.org`), CSPRNG Device ID, Brand/Model, OS/Browser, Platform, Screen/DPR, Timezone, Language, CPU Cores, Memory, Connection Type, Touch Points.
   - Displayed clearly inside Owner Hub Customer & Retailer profiles + A4 PDF reports as **`🔒 Read-Only Forensic Record`**.
   - *Honest browser note:* iOS/Android/Desktop browsers strictly block hardware IMEI, SIM number, and MAC address for privacy.
4. **Owner Hub Permissions — View Everything, Re-Verify, Edit Non-Protected Fields:**
   - **Customer Profile:** `✏️ Edit Customer Info` (edits Name, Mobile, Email, SuperCoins, Status, Notes) + `✏️ Edit Permanent Address` + **`🔄 Require Re-Verification`** (forces Step 0 Face Verification on next launch!).
   - **Retailer Profile:** `✏️ Edit Business Info` (edits Shop Name, Owner, Mobile, Email, Address, City, State, PIN, GSTIN, Notes) + Financials/Credit Limit + **`🔄 Require Re-Verification`**.
   - **Protected Fields Locked:** Device ID, Public IP, Hardware Metadata, and Selfie/Face Verification Proof are **strictly read-only** and cannot be edited by the Owner.

## Default Owner Login
- **Open Owner Panel:** Home → Top-left yellow `R Ravinder` logo tile
- **User ID:** `ravinderbangrwa0@gmail` | **Password:** `Ravinder@123` | **Recovery Key:** `RG-2026-OWNER`
- **Service Worker:** `rg-live-store-v32` (hard refresh `Ctrl+Shift+R` after uploading to GitHub Pages).
