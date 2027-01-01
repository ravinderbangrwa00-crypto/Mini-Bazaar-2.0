# Ravinder Garments — Flipkart 2027 Clone + SuperCoin + Instagram Profile + ERP (v9)

100% Free • Zero Paid APIs • Offline PWA • Single standalone `index.html` Ready for GitHub Pages!

## Highlights (v9 Update)
1. **Play Icon = Full In-App Instagram Profile Embed:** Tapping `Play` immediately loads the Instagram profile embed (`@ravinderchaudhary_official`) inside the same tab without opening any separate browser tab or the Instagram app. Includes `↻ Reload`, `Ask Golu`, and the in-app shop looks grid below.
2. **Permanent Verified Address (Owner-Only Edit) + Editable Extra Addresses:** Once a customer's first order payment is verified/confirmed (`Payment Verified` / `Confirmed` / `Packed` / `Shipped` / `Delivered`), that address becomes **permanently locked** under `Saved addresses` (only editable by the Store Owner in **Owner Hub → Customers → `✏️ Edit Permanent Address`**). Customers can still add extra addresses via **`+ Add New`** (map/GPS picker) and **Edit / Delete** those via the `⋮` menu.
3. **Track Status Removed from Customer Panel:** Removed the active-order Track Status banner from Home, header Track button, footer Track button, checkout Track button, and Golu quick-track chips. Owner Hub → `Orders` retains full order management including `Payment Verification Pending` and `Payment Verified`.
4. **Delivery PIN & Area (No Courier Rates + Exact Village/City Post Office):** Hidden `Serviceable (Local)` and courier rates/ETAs (`India Post`, `Ekart`, `Delhivery`) from the customer PIN popup. Entering a 6-digit PIN fetches **all Post Offices** from the free India Post API (`api.postalpincode.in`), labels each as `Village PO` or `City PO`, shows a selector when multiple Post Offices share that PIN, and saves the exact Post Office address.
5. **Wishlist & Collections (Flipkart Layout):** Blue header with `←`, `Wishlist & Collections`, cart icon; **only `My collections` tab** (`Collections I follow` removed); 4-square thumbnail collection cards; and **`+ Create a new collection`** screen with `Collection name*`, `*Required`, clickable `Suggestions` chips, `Share settings` (`Private`, `Shared`, `Public`), and dynamic `Create collection` button.
6. **All Previous Features Preserved:** 12-language picker with monument SVGs + localized FAQs & Terms, Edit Profile, SuperCoin balance, Cart Drawer shelves, zero stock count leaks to customers, smart Golu AI, mandatory Name + Mobile (no OTP), Owner `Customers` CRM, `Insights` Demand Analytics, One-Click **Full Data `.ZIP` Backup & Restore**, App Doctor (`100% HEALTH`), and Vyapar ERP tabs.

## Notes on Free GitHub Pages Limits
- Data is saved per browser/device (`localStorage`/`IndexedDB`). For automatic cross-phone sync (live stock, customer leads, verified permanent address edits reaching a different phone), a backend like Firebase or Supabase is required.
- Instagram/Meta restricts full logged-in profile browsing inside third-party iframes on some browsers/networks; `Play` loads Instagram's official embed URL directly in-app with the native shop looks grid right underneath as fallback.
- Service Worker cache bumped to `rg-live-store-v27` — do a hard refresh (`Ctrl+Shift+R`) after uploading to GitHub Pages.

## Default Owner Login
- **Open Owner Panel:** Top-left yellow store logo tile
- **User ID:** `ravinderbangrwa0@gmail`
- **Password:** `Ravinder@123`
- **Recovery Key:** `RG-2026-OWNER` (Security Answer: `ravinder`)
