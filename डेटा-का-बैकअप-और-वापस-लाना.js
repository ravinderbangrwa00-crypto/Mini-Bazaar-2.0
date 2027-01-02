/* ============================================================================
 * फाइल का नाम: डेटा-का-बैकअप-और-वापस-लाना.js
 * पुराना नाम: services/backup-service.js
 * मॉड्यूल रजिस्ट्रेशन: window.MB_SERVICES.backup
 * मुख्य काम: पूरे और मॉड्यूल-वाइज बैकअप, FNV चेकसम जाँच, IndexedDB रसीद इमेज बैकअप/रिस्टोर और Safe Merge Wizard (dry-run preview + non-destructive merge)।
 * संबंधित मॉड्यूल: Database Service, Finance Service, System Check & Security UI
 * बजट: ₹0 (100% Free • Vanilla JS • Offline PWA • GitHub Pages Safe)
 * ========================================================================== */
/* ============================================================================
 * MINI BAZAAR — Modular Service: backup-service.js (Phase 6 Upgraded)
 * Provides full & module-wise JSON backups, FNV checksum validation,
 * IndexedDB Expense Receipt backup/restore (`kv["receipt_*"]`), AND
 * non-destructive Safe Merge Wizard (previewMerge + applySafeMerge).
 * ========================================================================== */
(function (global) {
  "use strict";

  function computeQuickChecksum(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return ("00000000" + (h >>> 0).toString(16)).slice(-8);
  }

  function triggerDownload(content, filename, mime) {
    const blob = new Blob([content], { type: mime || "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click();
    setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 1000);
  }

  function buildModulePayload(store, moduleName) {
    const dateStr = new Date().toISOString();
    let data = {};
    if (moduleName === "full") {
      data = store;
    } else if (moduleName === "products") {
      data = { products: store.products || [], categories: store.categories || [], stockMovements: store.stockMovements || [] };
    } else if (moduleName === "customers") {
      data = { customers: store.customers || [], retailers: store.retailers || [] };
    } else if (moduleName === "bills") {
      data = { orders: store.orders || [], billHistory: store.billHistory || [], returns: store.returns || [] };
    } else if (moduleName === "purchases") {
      data = { purchases: store.purchases || [], purchaseItems: store.purchaseItems || [], parties: (store.parties || []).filter(p => p.type === "Supplier") };
    } else if (moduleName === "financial") {
      data = { parties: store.parties || [], expenses: store.expenses || [], payments: store.payments || [], khataTransactions: store.khataTransactions || [], expenseCategories: store.expenseCategories || [], cashbookOpenings: (store.meta && store.meta.cashbookOpenings) || {} };
    } else {
      throw new Error("Unknown backup module: " + moduleName);
    }
    const serialized = JSON.stringify(data);
    return {
      app: "MINI_BAZAAR_RAVINDER_GARMENTS",
      backupType: moduleName,
      schemaVersion: (store.meta && store.meta.schemaVersion) || 2,
      exportedAt: dateStr,
      checksum: computeQuickChecksum(serialized),
      data
    };
  }

  // Collect all Expense Receipt images stored in IDB kv["receipt_*"]
  async function collectAllReceiptsFromIdb(store) {
    const dbSvc = global.MB_SERVICES && global.MB_SERVICES.db;
    const finSvc = global.MB_SERVICES && global.MB_SERVICES.finance;
    const map = {};
    if (!dbSvc || !dbSvc.openV2 || !finSvc || !finSvc.loadReceiptFromIdb) return map;
    const exps = (store && Array.isArray(store.expenses)) ? store.expenses : [];
    for (const e of exps) {
      if (!e || !e.id || !e.hasReceipt) continue;
      const rec = await finSvc.loadReceiptFromIdb(e.id);
      if (rec && rec.dataUrl) map[e.id] = rec;
    }
    return map;
  }

  async function restoreReceiptsToIdb(receiptsMap) {
    const finSvc = global.MB_SERVICES && global.MB_SERVICES.finance;
    if (!finSvc || !finSvc.saveReceiptToIdb || !receiptsMap || typeof receiptsMap !== "object") {
      return { restored: 0, failed: 0 };
    }
    let restored = 0, failed = 0;
    for (const [expId, rec] of Object.entries(receiptsMap)) {
      if (!rec || !rec.dataUrl) continue;
      const r = await finSvc.saveReceiptToIdb(expId, rec.dataUrl, rec.meta || {});
      if (r && r.ok) restored++; else failed++;
    }
    return { restored, failed };
  }

  async function buildFullBundleWithReceipts(store) {
    const payload = buildModulePayload(store, "full");
    const receipts = await collectAllReceiptsFromIdb(store);
    payload.receipts = receipts;
    payload.receiptCount = Object.keys(receipts).length;
    return payload;
  }

  function downloadBackup(store, moduleName) {
    const name = moduleName || "full";
    const payload = buildModulePayload(store, name);
    const file = `MiniBazaar-${name}-backup-${new Date().toISOString().slice(0, 10)}.json`;
    triggerDownload(JSON.stringify(payload, null, 2), file, "application/json;charset=utf-8");
    return { file, checksum: payload.checksum, exportedAt: payload.exportedAt };
  }

  async function downloadFullBundleWithReceipts(store) {
    const payload = await buildFullBundleWithReceipts(store);
    const file = `MiniBazaar-FULL-WITH-RECEIPTS-${new Date().toISOString().slice(0, 10)}.json`;
    triggerDownload(JSON.stringify(payload), file, "application/json;charset=utf-8");
    return { file, checksum: payload.checksum, receiptCount: payload.receiptCount };
  }

  function validateBackupPayload(rawText) {
    let parsed;
    try { parsed = JSON.parse(rawText); } catch (err) { return { valid: false, error: "Invalid JSON file: " + err.message }; }
    const isEnvelope = parsed && parsed.app === "MINI_BAZAAR_RAVINDER_GARMENTS" && parsed.data;
    const body = isEnvelope ? parsed.data : parsed;
    if (!body || typeof body !== "object") return { valid: false, error: "Backup body missing or corrupted." };
    if (isEnvelope && parsed.checksum) {
      const actual = computeQuickChecksum(JSON.stringify(body));
      if (actual !== parsed.checksum) return { valid: false, error: "Checksum mismatch — file may have been modified or corrupted." };
    }
    const hasKnownKey = ["products", "orders", "customers", "purchases", "parties", "stockMovements"].some(k => Array.isArray(body[k]));
    if (!hasKnownKey) return { valid: false, error: "No compatible Mini Bazaar data arrays found." };
    return {
      valid: true,
      backupType: isEnvelope ? parsed.backupType : "legacy-full",
      schemaVersion: isEnvelope ? parsed.schemaVersion : 1,
      exportedAt: isEnvelope ? parsed.exportedAt : null,
      receipts: (isEnvelope && parsed.receipts && typeof parsed.receipts === "object") ? parsed.receipts : null,
      counts: {
        products: Array.isArray(body.products) ? body.products.length : 0,
        stockMovements: Array.isArray(body.stockMovements) ? body.stockMovements.length : 0,
        orders: Array.isArray(body.orders) ? body.orders.length : 0,
        customers: Array.isArray(body.customers) ? body.customers.length : 0,
        retailers: Array.isArray(body.retailers) ? body.retailers.length : 0,
        purchases: Array.isArray(body.purchases) ? body.purchases.length : 0,
        expenses: Array.isArray(body.expenses) ? body.expenses.length : 0,
        parties: Array.isArray(body.parties) ? body.parties.length : 0,
        receipts: (isEnvelope && parsed.receipts) ? Object.keys(parsed.receipts).length : 0
      },
      data: body
    };
  }

  // ---------------- SAFE MERGE WIZARD (Dry-Run Preview + Non-Destructive Merge) ----------------
  const MERGE_TABLES = [
    ["products", "id"],
    ["customers", "phone"],
    ["retailers", "id"],
    ["parties", "id"],
    ["orders", "id"],
    ["purchases", "id"],
    ["purchaseItems", "id"],
    ["expenses", "id"],
    ["payments", "id"],
    ["khataTransactions", "id"],
    ["stockMovements", "id"],
    ["billHistory", "id"],
    ["returns", "id"],
    ["offers", "id"],
    ["offerHistory", "id"]
  ];

  function keyOf(row, kp) {
    if (!row) return "";
    if (kp === "phone") return String(row.phone || "").replace(/\D/g, "").slice(-10) || String(row.id || "");
    return String(row[kp] || "");
  }

  function previewMerge(currentStore, backupData) {
    const body = backupData || {};
    const summary = {};
    let totalNew = 0, totalExisting = 0;
    MERGE_TABLES.forEach(([tbl, kp]) => {
      const curArr = Array.isArray(currentStore[tbl]) ? currentStore[tbl] : [];
      const bkArr = Array.isArray(body[tbl]) ? body[tbl] : [];
      const curKeys = new Set(curArr.map(r => keyOf(r, kp)).filter(Boolean));
      const curIdem = new Set(curArr.map(r => r && r.idempotencyKey).filter(Boolean));
      let toAdd = 0, existing = 0;
      bkArr.forEach(r => {
        const k = keyOf(r, kp);
        if (!k || curKeys.has(k) || (r.idempotencyKey && curIdem.has(r.idempotencyKey))) existing++;
        else toAdd++;
      });
      summary[tbl] = { inBackup: bkArr.length, inCurrent: curArr.length, toAdd, existing };
      totalNew += toAdd;
      totalExisting += existing;
    });
    return { summary, totalNew, totalExisting };
  }

  function applySafeMerge(currentStore, backupData, opts) {
    const options = opts || {};
    const allowed = Array.isArray(options.tables) ? new Set(options.tables) : null;
    const body = backupData || {};
    const added = {}, skipped = {};

    // Always keep a safety rollback snapshot BEFORE merging!
    try {
      localStorage.setItem("mb_pre_merge_snapshot_v1", JSON.stringify(currentStore).slice(0, 950000));
    } catch (_) {}

    MERGE_TABLES.forEach(([tbl, kp]) => {
      if (allowed && !allowed.has(tbl)) return;
      if (!Array.isArray(body[tbl]) || !body[tbl].length) return;
      if (!Array.isArray(currentStore[tbl])) currentStore[tbl] = [];
      const curKeys = new Set(currentStore[tbl].map(r => keyOf(r, kp)).filter(Boolean));
      const curIdem = new Set(currentStore[tbl].map(r => r && r.idempotencyKey).filter(Boolean));
      let addCnt = 0, skipCnt = 0;
      body[tbl].forEach(r => {
        const k = keyOf(r, kp);
        if (!k || curKeys.has(k) || (r.idempotencyKey && curIdem.has(r.idempotencyKey))) {
          skipCnt++; return;
        }
        currentStore[tbl].push(JSON.parse(JSON.stringify(r)));
        curKeys.add(k);
        if (r.idempotencyKey) curIdem.add(r.idempotencyKey);
        addCnt++;
      });
      added[tbl] = addCnt;
      skipped[tbl] = skipCnt;
    });

    // Merge additive maps safely (cashbookOpenings, expenseCategories)
    if (body.expenseCategories && Array.isArray(body.expenseCategories)) {
      currentStore.expenseCategories = [...new Set([...(currentStore.expenseCategories || []), ...body.expenseCategories])];
    }
    if (body.meta && body.meta.cashbookOpenings && typeof body.meta.cashbookOpenings === "object") {
      currentStore.meta = currentStore.meta || {};
      currentStore.meta.cashbookOpenings = Object.assign({}, body.meta.cashbookOpenings, currentStore.meta.cashbookOpenings || {});
    }

    return { ok: true, added, skipped, totalAdded: Object.values(added).reduce((a, b) => a + b, 0) };
  }

  global.MB_SERVICES = global.MB_SERVICES || {};
  global.MB_SERVICES.backup = {
    computeQuickChecksum, buildModulePayload, downloadBackup,
    collectAllReceiptsFromIdb, restoreReceiptsToIdb, buildFullBundleWithReceipts, downloadFullBundleWithReceipts,
    validateBackupPayload, previewMerge, applySafeMerge
  };
})(window);
