/* ============================================================================
 * फाइल का नाम: सिस्टम-की-जाँच-और-गलतियाँ-पहचानना.js
 * पुराना नाम: services/health-service.js
 * मॉड्यूल रजिस्ट्रेशन: window.MB_SERVICES.health
 * मुख्य काम: पूरे ऐप का 10-Point हेल्थ चेक — मॉड्यूल, DB स्कीमा, नेगेटिव स्टॉक, डुप्लिकेट ऑर्डर/की, B2B ट्रैकिंग, खाता रिकंसिलिएशन, ऑर्फन खर्च और सुरक्षा स्थिति।
 * संबंधित मॉड्यूल: Security Service, Khata Service, Backup Service, System Check & Security UI
 * बजट: ₹0 (100% Free • Vanilla JS • Offline PWA • GitHub Pages Safe)
 * ========================================================================== */
/* ============================================================================
 * MINI BAZAAR — Modular Service: services/health-service.js
 * Phase 6 (100% Free • ₹0/Month • Vanilla JS • GitHub Pages Safe)
 * Comprehensive 10-Point System Health Check & Accounting Reconciliation
 * across Inventory, POS, Orders, Khata, Expenses↔Cashbook, Duplicates,
 * Offers Expiry, Security Posture, IDB v2, and Loaded Modular Namespaces.
 * ========================================================================== */
(function (global) {
  "use strict";

  const EXPECTED_SERVICES = ["db", "backup", "inventory", "billing", "purchase", "people", "khata", "orders", "finance", "marketing", "analytics", "security", "health"];
  const EXPECTED_MODULES = ["inventoryUI", "billingUI", "purchaseUI", "khataUI", "ordersUI", "supplierUI", "cashbookUI", "reportsUI", "offersUI", "insightsUI", "barcodesUI", "doctorExtrasUI"];

  function runFullHealthCheck(store) {
    const checks = [];
    const add = (id, title, ok, detail, severity) => checks.push({ id, title, status: ok ? "ok" : (severity || "warn"), detail });

    // 1. Modular Namespaces Ready
    const svcs = global.MB_SERVICES || {};
    const mods = global.MB_MODULES || {};
    const missS = EXPECTED_SERVICES.filter(k => !svcs[k]);
    const missM = EXPECTED_MODULES.filter(k => !mods[k]);
    add("modules", "Modular Architecture Readiness", missS.length === 0 && missM.length === 0,
      missS.length || missM.length ? `Missing services: [${missS.join(",")}] | modules: [${missM.join(",")}]` : `All ${EXPECTED_SERVICES.length} services & ${EXPECTED_MODULES.length} UI modules loaded.`, "error");

    // 2. Database Schema & IDB v2
    const dbSvc = svcs.db;
    add("db", "IndexedDB Schema (v2, 20 Stores)", Boolean(dbSvc && dbSvc.DB_VER === 2 && (dbSvc.V2_STORES || []).length === 20),
      dbSvc ? `DB=${dbSvc.DB_NAME}, ver=${dbSvc.DB_VER}, stores=${(dbSvc.V2_STORES || []).length}` : "database.js missing", "error");

    // 3. Inventory & Negative Stock Check
    const negVars = [];
    (store.products || []).forEach(p => {
      (p.variants || []).forEach(v => {
        if (Number(v.qty) < 0) negVars.push(`${p.id}:${v.color}/${v.size}=${v.qty}`);
      });
    });
    add("stock", "Inventory & Negative Stock Check", negVars.length === 0,
      negVars.length ? `Negative stock found: ${negVars.join(", ")}` : `${(store.products || []).length} products clean (0 negative variants).`, "error");

    // 4. Duplicate Bill / Order IDs
    const ordIds = new Map();
    const dupOrds = [];
    (store.orders || []).forEach(o => {
      if (!o || !o.id) return;
      ordIds.set(o.id, (ordIds.get(o.id) || 0) + 1);
      if (ordIds.get(o.id) === 2) dupOrds.push(o.id);
    });
    add("orders_dup", "Unique Order / Bill IDs", dupOrds.length === 0,
      dupOrds.length ? `Duplicate IDs: ${dupOrds.join(", ")}` : `${(store.orders || []).length} orders unique.`, "error");

    // 5. Legacy B2B Order Safety Notice
    const legB2B = (store.orders || []).filter(o => (o.channel === "B2B" || o.orderType === "Wholesale") && o.stockDeducted !== true && o.status !== "Cancelled");
    add("legacy_b2b", "B2B Orders Stock Tracking Flag", legB2B.length === 0,
      legB2B.length ? `${legB2B.length} legacy B2B order(s) protected by phantom-restore guard.` : "All active B2B orders have stockDeducted tracking.", "warn");

    // 6. Accounting Reconciliation (Customer + Retailer + Supplier Khata)
    const kht = svcs.khata;
    const mismatches = [];
    if (kht && kht.reconcilePartyBalance) {
      (store.parties || []).forEach(pt => {
        if (!pt || !pt.id) return;
        const txs = (store.khataTransactions || []).filter(t => t && t.partyId === pt.id);
        if (txs.length === 0) return; // legacy seed party without tx history yet
        const r = kht.reconcilePartyBalance(store, pt.id);
        if (!r.matched) mismatches.push(`${pt.name} (diff ₹${r.diff})`);
      });
    }
    add("khata_reconcile", "Khata Accounting Reconciliation", mismatches.length === 0,
      mismatches.length ? `Balance mismatch: ${mismatches.join("; ")}` : `All ${(store.parties || []).length} party ledgers reconciled (0 mismatches among tx-tracked parties).`, "error");

    // 7. Expense ↔ Cashbook Orphan Check
    const payKeys = new Set((store.payments || []).map(p => p && p.idempotencyKey).filter(Boolean));
    const orphanExp = (store.expenses || []).filter(e => e && e.createdAt && !payKeys.has(`PAY_EXP:${e.id}`));
    add("expense_sync", "Expense ↔ Cashbook Sync Check", orphanExp.length === 0,
      orphanExp.length ? `${orphanExp.length} expense(s) missing PAY_EXP ledger entry!` : `${(store.expenses || []).length} expenses checked (0 orphans).`, "error");

    // 8. Duplicate Idempotency Keys Across Movements / Payments / Khata
    const dupCheck = (arr) => {
      const seen = new Set(); let d = 0;
      (arr || []).forEach(x => { if (x && x.idempotencyKey) { if (seen.has(x.idempotencyKey)) d++; else seen.add(x.idempotencyKey); } });
      return d;
    };
    const dMov = dupCheck(store.stockMovements), dPay = dupCheck(store.payments), dKht = dupCheck(store.khataTransactions);
    const totalDups = dMov + dPay + dKht;
    add("dup_keys", "Duplicate Transaction Key Check", totalDups === 0,
      totalDups ? `Duplicates: mov=${dMov}, pay=${dPay}, khata=${dKht}` : `Zero duplicate idempotencyKeys (mov/pay/khata).`, "error");

    // 9. Overdue Active Offers Check
    const now = Date.now();
    const staleOffers = (store.offers || []).filter(o => o && o.active && o.status === "Active" && new Date(o.endsAt).getTime() <= now);
    add("offers_exp", "Offer Auto-Expiry Check", staleOffers.length === 0,
      staleOffers.length ? `${staleOffers.length} overdue offer(s) ready to expire.` : `${(store.offers || []).length} offers clean.`, "warn");

    // 10. Security Posture
    const sec = svcs.security ? svcs.security.getSecurityPosture(store) : { isHttps: true, ownerAuthRotated: false };
    add("security", "Security Posture (Static Mode)", Boolean(sec.isHttps && sec.ownerAuthRotated),
      !sec.isHttps ? "Not running on HTTPS/localhost." : (!sec.ownerAuthRotated ? "Consider updating default Owner credentials in Settings (static GitHub Pages limits apply)." : "HTTPS + rotated Owner credentials."), "warn");

    const passed = checks.filter(c => c.status === "ok").length;
    const score = Math.round((passed / checks.length) * 100);
    return { score, passed, total: checks.length, checks, checkedAt: new Date().toISOString(), khataMismatches: mismatches, orphanExpenses: orphanExp.length };
  }

  global.MB_SERVICES = global.MB_SERVICES || {};
  global.MB_SERVICES.health = { runFullHealthCheck, EXPECTED_SERVICES, EXPECTED_MODULES };
})(window);
