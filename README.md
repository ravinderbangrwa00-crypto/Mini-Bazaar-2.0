# Mini Bazaar / Ravinder Garments — v15 (5-Group Owner ERP + Dedicated B2B Retailer Workspace + Repeat App Download Fix)

100% Free & Open-Source • Zero Paid APIs • Offline PWA • Single `index.html` for GitHub Pages + Optional Node/PostgreSQL Backend (`backend/`).

## Highlights (v15 Update)
1. **Upgraded Owner Panel — Clean 5-Group Professional ERP:**
   - Replaced the flat 23-tile menu with a sleek **Slate Navy + Emerald + Gold** executive ERP layout featuring **uniform monochrome thin-stroke SVG icons** (`OWNER_SVG`) across **5 grouped modules** (preserving **ALL 23 existing features & tabs** with zero data loss):
     1. **Daily Operations:** `Overview`, `Quick Bill`, `Orders`, `Live Stock`
     2. **People & Support:** `Customers`, `Retailers`, `Verification`, `AI Chats`
     3. **Sales & Marketing:** `Sunday Sale`, `Offer Banners`, `12h Offers`, `Insights`
     4. **Finance & Supply:** `Payments`, `Shipping`, `Khata / Party`, `Buy & Expense`, `GST & Profit`, `Wholesale B2B`
     5. **System & Security:** `Barcodes`, `Z+ Safety`, `App Doctor`, `Upgrade Studio`, `Settings`
   - **Desktop (`>= 960px`):** Sticky left sidebar (`248px`) with live pending badge counts (`Orders`, `Verification`, `AI Chats`, `Wholesale B2B`).
   - **Mobile (`< 960px`):** Slide-over ERP drawer (`Menu`), horizontal pill strip, and fixed bottom **4-shortcut bar** (`Overview`, `Orders`, `Stock`, `Menu`).
   - **Topbar Live Alerts Chip:** Counts pending orders + open support tickets + pending retailer approvals and jumps directly to the urgent queue.

2. **Dedicated B2B Retailer Workspace (`#retailer-workspace`):**
   - Deep Emerald/Navy wholesale workspace (Udaan / Meesho Wholesale style) strictly gated to **Owner-Approved** retailers (unapproved accounts never see wholesale prices or margins).
   - **6 Complete Tabs:**
     1. **`B2B Home`:** Live wholesale rate cards with SKU, MOQ, MRP, **Margin ₹/pc**, `+1 Set` / `+5 Sets` quick buttons, search/category filter, and **`Margin Catalogue Card`** generator.
     2. **`Bulk Sheet`:** Full spreadsheet-style multi-item order table with size/qty inputs, live GST + margin + grand total, and 1-click **`Place Wholesale B2B Order`** into Owner `Orders` + WhatsApp summary.
     3. **`My Orders & Bills`:** Real wholesale order history with **`GST Bill PDF`** (`printInvoice`) and **`Reorder`** (loads items straight back into `Bulk Sheet`).
     4. **`Khata / Credit`:** Total purchases, amount paid, advance, refunds, **Outstanding Due**, and visual **Credit Limit bar** synced live with Owner's Retailer CRM.
     5. **`Claims & Support`:** Submit damaged/missing/wrong-size claim creating a real **`CMP-xxxxx`** ticket inside Owner **`AI Chats`** (`source: "Retailer B2B"`) + direct WhatsApp Owner Desk.
     6. **`My Business`:** Shop profile, verification badges, and **read-only forensic Device & IP record** (`deviceId`, brand/model, OS/browser, screen, timezone, public IP; browser limits on IMEI/SIM/MAC clearly disclosed).

3. **Customer Bottom Nav `App` Download Icon Fix:**
   - Removed the blocking `"App is already installed on your Home Screen!"` message.
   - Tapping **`App`** triggers the native `beforeinstallprompt` install popup when available; otherwise (already installed, prompt used, iOS Safari, or desktop), it **downloads a real standalone launcher file (`Mini-Bazaar-App.html`) every single time** clicked.
   - Opening the launcher routes straight back to the store where **Face Verification + Device/IP matching** restores the customer's real account and deters fraud.
   - *Platform note:* Mobile OS security prevents any website from silently creating duplicate native Home Screen icons for the same PWA; use `Share (↑) → Add to Home Screen` on iOS or browser menu on Android if you want a Home Screen icon.

## Preserved from v14 & Earlier
- Bottom `Support` opens **Golu AI** (Black & Gold) directly; `Sunday Sale` live **IST (`Asia/Kolkata`) countdown timer**; top `All Offers` full-width promotional banner carousel + Owner `Offer Banners` manager; Face-First Step 0 (`MediaPipe` blink check); 12-language Step 1 onboarding; 7-section Customer CRM & 6-section Retailer CRM with A4 PDF exports.

## Default Owner Login
- **Open Owner Panel:** Home → Top-left yellow `R Ravinder` logo tile
- **User ID:** `ravinderbangrwa0@gmail` | **Password:** `Ravinder@123` | **Recovery Key:** `RG-2026-OWNER`
- **Service Worker:** `rg-live-store-v37` (hard refresh `Ctrl+Shift+R` after uploading to GitHub Pages).
