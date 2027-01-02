# Mini Bazaar / Ravinder Garments — Phase 1 Complete (v15.1 — Modular Architecture)

100% Free & Open-Source • Zero Paid APIs • Offline PWA • GitHub Pages Compatible Modular Architecture + Optional Node/PostgreSQL Backend (`backend/`).

## Phase 1 New Modular Files
- `services/database.js` (`window.MB_SERVICES.db`) — IndexedDB `rg_shop_vault_v1` **v2** (`20` object stores including `kv`, `products`, `productVariants`, `stockMovements`, `customers`, `retailers`, `suppliers`, `bills`, `billItems`, `orders`, `purchases`, `purchaseItems`, `payments`, `expenses`, `khataTransactions`, `returns`, `offers`, `complaints`, `activityLogs`, `meta`), **mandatory pre-migration backup snapshot**, **before/after integrity verification**, **rollback**, and **safe Clear Demo Data** (only removes explicitly flagged `isDemo === true` records not referenced by real orders).
- `services/backup-service.js` (`window.MB_SERVICES.backup`) — Full & module-wise JSON backups (`full`, `products`, `customers`, `bills`, `purchases`, `financial`) with FNV checksum validation & tamper detection.
- `services/inventory-service.js` (`window.MB_SERVICES.inventory`) — Size + Colour variant stock matrix synced seamlessly with legacy `p.sizes`, unified `stockMovements` ledger, `Damage` register with cost impact, `Archive / Restore` (no silent deletes), low/out-of-stock alerts, and CSV import/export with duplicate SKU guard.
- `modules/inventory/stock-ui.js` (`window.MB_MODULES.inventoryUI`) — Upgraded **Live Stock** screen + new **Stock Movements** ERP tab (24th tab in `Daily Operations`) + Variant Matrix modal + Manual Adjust / Damage modal + Safe Clear Demo Data UI.

## Existing Features Preserved
- Customer Storefront (archived products cleanly hidden from shoppers while safe in Owner ERP)
- Dedicated B2B Retailer Workspace (`#retailer-workspace`, 6 tabs)
- Golu AI (Black & Gold), Face-First Step 0, 12-Language Step 1, Sunday Sale IST Countdown, All Offers Carousel, Banner Manager, Payments, Shipping, Khata, Expenses, GST & Profit, Barcodes, Z+ Safety, Upgrade Studio, Settings.

## Upload to GitHub Pages
Upload **all files AND folders** (`index.html`, `manifest.json`, `sw.js`, `services/`, `modules/`, `backend/`). Then hard-refresh (`Ctrl+Shift+R`) so `sw.js` (`rg-live-store-v38`) caches all modular JS files for offline use.

## Default Owner Login
- **Open Owner Panel:** Home → Top-left yellow `R Ravinder` logo tile
- **User ID:** `ravinderbangrwa0@gmail` | **Password:** `Ravinder@123` | **Recovery Key:** `RG-2026-OWNER`
- **Pre-Phase-1 Backup:** `ravinder-garments-backup-pre-phase1.zip`
