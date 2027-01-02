# Mini Bazaar / Ravinder Garments — Phase 4 (v15.6 — 100% Free Modular Architecture)

100% Free & Open-Source • ₹0/Month • Zero Paid APIs / Zero Paid Databases / Zero Paid AI • Offline PWA • GitHub Pages Compatible Modular Architecture + Optional Node/PostgreSQL Backend (`backend/`).

## Modular Services (`/services/` — 9 Services)
- `services/database.js` — IndexedDB `rg_shop_vault_v1` **v2** (`20` object stores, `DB_VER=2`), migration snapshot, deep integrity verification, rollback, stale-key purge, empty-wipe guard.
- `services/backup-service.js` — Full & module-wise JSON backups with FNV checksum validation & tamper detection.
- `services/inventory-service.js` — Size + Colour variants, `stockMovements` ledger, Damage register, Archive/Restore, duplicate movement guard, CSV import/export.
- `services/billing-service.js` — POS Quick Bill (`channel: "POS"`), Partial Payment, Due Collection, Edit History, Cancel Reversal, Return & Exchange, IDB `bills`/`billItems`.
- `services/purchase-service.js` — Multi-Item Purchases, extra charges, auto Stock `+`, Supplier Khata, Partial Supplier Payments, legacy `itemsText` compatibility.
- `services/people-service.js` — Unified Customer, Retailer & Supplier master profiles, duplicate phone/GSTIN guards, `partyId` linking, CRM tags & follow-up notes, archive/restore.
- `services/khata-service.js` — Unified Khata (Customer + Retailer + Supplier), Opening Balance, Payment Mode entries, Entry Reversal, Aging buckets, Credit Limit check, Reconciliation, Supplier Debit Note, PDF/CSV/WhatsApp Statements.
- `services/orders-service.js` — Unified Orders (`ONLINE` + `POS` + `B2B`), collision-safe IDs, `Processing` status & Timeline, B2B exact stock deduct + Credit Limit, legacy B2B phantom-restore guard, bulk updates.
- `services/finance-service.js` — Daily Cashbook (Opening, Carry-Forward, Cash In/Out, Drawer Cash vs UPI/Bank/Card, Closing), Expense Categories, IDB-safe compressed Expense Receipts (`kv["receipt_" + id]`), separate Date-wise Sales / Estimated Profit / GST Slab Reports.

## Modular UI (`/modules/` — 8 UI Modules)
- `modules/inventory/stock-ui.js`, `modules/billing/pos-ui.js`, `modules/purchases/purchase-ui.js`, `modules/khata/khata-ui.js`, `modules/orders/orders-ui.js`, `modules/parties/supplier-ui.js`, `modules/finance/cashbook-ui.js`, `modules/finance/reports-ui.js`.

## Upload to GitHub Pages
Upload **all files AND folders** (`index.html`, `manifest.json`, `sw.js`, `services/`, `modules/`, `backend/`). Then hard-refresh (`Ctrl+Shift+R`) so `sw.js` (`rg-live-store-v43`) caches all **17** modular JS files for offline use.

## Honest Financial & Security Notes
- **Estimated Profit & GST Records:** Internal shop tracking only — NOT a substitute for CA/official GST portal filing.
- **No default passwords, recovery keys, or secrets are stored in this public README.** Configure credentials securely inside Owner Settings.
- Static GitHub Pages mode keeps data locally in your browser; download Data `.ZIP` / encrypted `.JSON` backups regularly.
