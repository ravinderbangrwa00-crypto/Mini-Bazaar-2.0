/* ============================================================================
 * फाइल का नाम: डेटा-सुरक्षित-रखना-और-निकालना.js
 * पुराना नाम: services/database.js
 * मॉड्यूल रजिस्ट्रेशन: window.MB_SERVICES.db
 * मुख्य काम: IndexedDB (rg_shop_vault_v1, DB_VER=2, 20 Stores) का पूरा प्रबंधन — डेटा सेव, लोड, माइग्रेशन, इंटीग्रिटी जाँच और रोलबैक।
 * संबंधित मॉड्यूल: Backup Service, Health Service, Finance Service (Expense Receipts kv store), मुख्य index.html
 * बजट: ₹0 (100% Free • Vanilla JS • Offline PWA • GitHub Pages Safe)
 * ========================================================================== */
/* ============================================================================
 * MINI BAZAAR — Modular Service: database.js (IndexedDB v2 + Safe Migration)
 * Safe, non-destructive upgrade of `rg_shop_vault_v1` v1 -> v2 while keeping
 * existing `kv` store and `localStorage` data 100% intact.
 * ========================================================================== */
(function (global) {
  "use strict";

  const DB_NAME = "rg_shop_vault_v1";
  const DB_VER = 2;
  const PRE_MIG_KEY = "mb_pre_v2_backup_v1";
  const MIG_REPORT_KEY = "mb_migration_report_v2";

  const V2_STORES = [
    "kv",
    "products",
    "productVariants",
    "stockMovements",
    "customers",
    "retailers",
    "suppliers",
    "bills",
    "billItems",
    "orders",
    "purchases",
    "purchaseItems",
    "payments",
    "expenses",
    "khataTransactions",
    "returns",
    "offers",
    "complaints",
    "activityLogs",
    "meta"
  ];

  // Known default seed IDs (tagged safely as isDemo ONLY when explicitly matched)
  const SEED_PRODUCT_IDS = new Set([
    "P101", "P102", "P103", "P104", "P105", "P106",
    "P107", "P108", "P109", "P110", "P111", "P112"
  ]);
  const SEED_ORDER_IDS = new Set(["RG-1001", "RG-1002"]);
  const SEED_PARTY_IDS = new Set(["PT1", "PT2", "PT3"]);
  const SEED_PURCHASE_IDS = new Set(["PUR1"]);
  const SEED_EXPENSE_IDS = new Set(["EXP1", "EXP2", "EXP3"]);

  let _dbPromise = null;
  let _lastReport = null;

  function isSupported() {
    return typeof indexedDB !== "undefined";
  }

  function openV2() {
    if (!isSupported()) return Promise.resolve(null);
    if (_dbPromise) return _dbPromise;
    _dbPromise = new Promise(resolve => {
      try {
        const req = indexedDB.open(DB_NAME, DB_VER);
        req.onupgradeneeded = function () {
          const db = req.result;
          V2_STORES.forEach(name => {
            if (!db.objectStoreNames.contains(name)) {
              if (name === "kv" || name === "meta") {
                db.createObjectStore(name);
              } else {
                const keyPath = name === "productVariants" ? "variantKey" : "id";
                db.createObjectStore(name, { keyPath });
              }
            }
          });
        };
        req.onsuccess = function () { resolve(req.result); };
        req.onerror = function () { resolve(null); };
        req.onblocked = function () { resolve(null); };
      } catch (_) {
        resolve(null);
      }
    });
    return _dbPromise;
  }

  function computeIntegritySnapshot(store) {
    const products = Array.isArray(store.products) ? store.products : [];
    const productIds = [];
    const variantMap = {};
    let totalPcs = 0;

    products.forEach(p => {
      if (!p || !p.id) return;
      productIds.push(String(p.id));
      if (Array.isArray(p.variants) && p.variants.length) {
        p.variants.forEach(v => {
          const c = String(v.color || p.color || "Standard").trim().toLowerCase();
          const sz = String(v.size || "Free").trim();
          const q = Math.max(0, Number(v.qty) || 0);
          const vk = `${p.id}::${c}::${sz}`;
          variantMap[vk] = (variantMap[vk] || 0) + q;
          totalPcs += q;
        });
      } else if (p.sizes && typeof p.sizes === "object") {
        const c = String(p.color || "Standard").trim().toLowerCase();
        Object.entries(p.sizes).forEach(([sz, rawQ]) => {
          const q = Math.max(0, Number(rawQ) || 0);
          const vk = `${p.id}::${c}::${String(sz).trim()}`;
          variantMap[vk] = (variantMap[vk] || 0) + q;
          totalPcs += q;
        });
      }
    });

    const getIds = (arr, fallbackKey) => (Array.isArray(arr) ? arr : [])
      .map(x => String((x && (x.id || (fallbackKey && x[fallbackKey]))) || ""))
      .filter(Boolean).sort();

    return {
      products: products.length,
      totalStockPcs: totalPcs,
      orders: Array.isArray(store.orders) ? store.orders.length : 0,
      customers: Array.isArray(store.customers) ? store.customers.length : 0,
      retailers: Array.isArray(store.retailers) ? store.retailers.length : 0,
      parties: Array.isArray(store.parties) ? store.parties.length : 0,
      purchases: Array.isArray(store.purchases) ? store.purchases.length : 0,
      expenses: Array.isArray(store.expenses) ? store.expenses.length : 0,
      stockMovements: Array.isArray(store.stockMovements) ? store.stockMovements.length : 0,
      productIds: productIds.sort(),
      variantMap,
      orderIds: getIds(store.orders),
      customerIds: getIds(store.customers, "phone"),
      retailerIds: getIds(store.retailers),
      partyIds: getIds(store.parties),
      purchaseIds: getIds(store.purchases),
      expenseIds: getIds(store.expenses)
    };
  }

  function verifyIntegrityDeep(before, after) {
    const mismatches = [];
    const numKeys = ["products", "totalStockPcs", "orders", "customers", "retailers", "parties", "purchases", "expenses"];
    numKeys.forEach(k => {
      if (Number(before[k] || 0) !== Number(after[k] || 0)) {
        mismatches.push(`Count mismatch [${k}]: before=${before[k]} after=${after[k]}`);
      }
    });

    const idKeys = ["productIds", "orderIds", "customerIds", "retailerIds", "partyIds", "purchaseIds", "expenseIds"];
    idKeys.forEach(k => {
      const bArr = Array.isArray(before[k]) ? before[k] : [];
      const aArr = Array.isArray(after[k]) ? after[k] : [];
      const bSet = new Set(bArr);
      const aSet = new Set(aArr);
      bArr.forEach(id => { if (!aSet.has(id)) mismatches.push(`Missing ID in [${k}]: ${id}`); });
      aArr.forEach(id => { if (!bSet.has(id)) mismatches.push(`Unexpected extra ID in [${k}]: ${id}`); });
    });

    const bv = before.variantMap || {};
    const av = after.variantMap || {};
    const allVKeys = new Set([...Object.keys(bv), ...Object.keys(av)]);
    allVKeys.forEach(vk => {
      const bq = Number(bv[vk] || 0);
      const aq = Number(av[vk] || 0);
      if (bq !== aq) {
        mismatches.push(`Variant mismatch [${vk}]: before=${bq} after=${aq}`);
      }
    });

    return { ok: mismatches.length === 0, mismatches, checkedVariants: allVKeys.size };
  }

  function tagDefaultDemoFlags(store) {
    let tagged = 0;
    (store.products || []).forEach(p => {
      if (p && p.isDemo === undefined && SEED_PRODUCT_IDS.has(p.id) && !p.customImg) {
        p.isDemo = true; tagged++;
      }
    });
    (store.orders || []).forEach(o => {
      if (o && o.isDemo === undefined && SEED_ORDER_IDS.has(o.id)) {
        o.isDemo = true; tagged++;
      }
    });
    (store.parties || []).forEach(pt => {
      if (pt && pt.isDemo === undefined && SEED_PARTY_IDS.has(pt.id)) {
        pt.isDemo = true; tagged++;
      }
    });
    (store.purchases || []).forEach(pu => {
      if (pu && pu.isDemo === undefined && SEED_PURCHASE_IDS.has(pu.id)) {
        pu.isDemo = true; tagged++;
      }
    });
    (store.expenses || []).forEach(ex => {
      if (ex && ex.isDemo === undefined && SEED_EXPENSE_IDS.has(ex.id)) {
        ex.isDemo = true; tagged++;
      }
    });
    return tagged;
  }

  async function savePreMigrationSnapshot(store) {
    const snap = {
      schemaVersion: 1,
      takenAt: new Date().toISOString(),
      reason: "Pre-Phase-1 IndexedDB v2 migration safety snapshot",
      integrity: computeIntegritySnapshot(store),
      data: JSON.parse(JSON.stringify(store))
    };
    let savedLs = false, savedIdb = false;
    try {
      localStorage.setItem(PRE_MIG_KEY, JSON.stringify(snap));
      savedLs = true;
    } catch (_) {
      // If localStorage is tight, store lean metadata + keep full in IDB kv
      try {
        localStorage.setItem(PRE_MIG_KEY, JSON.stringify({
          schemaVersion: 1,
          takenAt: snap.takenAt,
          leanPointer: true,
          integrity: snap.integrity
        }));
      } catch (_) {}
    }
    const db = await openV2();
    if (db) {
      savedIdb = await new Promise(resolve => {
        try {
          const tx = db.transaction(["kv", "meta"], "readwrite");
          tx.objectStore("kv").put(snap, "pre_v2_migration_snapshot");
          tx.objectStore("meta").put({ takenAt: snap.takenAt, integrity: snap.integrity }, "pre_v2_meta");
          tx.oncomplete = () => resolve(true);
          tx.onerror = () => resolve(false);
        } catch (_) { resolve(false); }
      });
    }
    return { savedLs, savedIdb, takenAt: snap.takenAt, integrity: snap.integrity };
  }

  function ensureV2StoreArrays(store) {
    const arrKeys = [
      "products", "orders", "customers", "retailers", "parties",
      "purchases", "purchaseItems", "expenses", "stockMovements",
      "billHistory", "returns", "payments", "khataTransactions", "offers", "offerHistory",
      "supportTickets", "auditLogs"
    ];
    arrKeys.forEach(k => {
      if (!Array.isArray(store[k])) store[k] = [];
    });
    store.meta = store.meta || {};
    if (!store.meta.schemaVersion || store.meta.schemaVersion < 2) {
      store.meta.schemaVersion = 2;
      store.meta.migratedAt = new Date().toISOString();
    }
  }

  async function syncStoreToIdbV2(store, opts) {
    const options = opts || {};
    const allowEmptySet = new Set(Array.isArray(options.allowEmptyPurgeFor) ? options.allowEmptyPurgeFor : []);
    const db = await openV2();
    if (!db) return { synced: false, reason: "IndexedDB unavailable" };

    const inv = global.MB_SERVICES && global.MB_SERVICES.inventory;
    const products = (store.products || []).filter(p => p && p.id);
    const variants = [];
    products.forEach(p => {
      if (inv && inv.normalizeProductVariants) inv.normalizeProductVariants(p);
      (p.variants || []).forEach(v => {
        variants.push({
          variantKey: `${p.id}::${(v.color || "Standard").trim().toLowerCase()}::${(v.size || "Free").trim()}`,
          productId: p.id,
          sku: p.sku || p.id,
          color: v.color || "Standard",
          size: v.size || "Free",
          qty: Math.max(0, Number(v.qty) || 0)
        });
      });
    });

    const suppliers = (store.parties || []).filter(pt => pt && pt.type === "Supplier" && pt.id);
    const movements = (store.stockMovements || []).filter(m => m && m.id);
    const orders = (store.orders || []).filter(o => o && o.id);
    const customers = (store.customers || []).filter(c => c && (c.id || c.phone || c.customerCode))
      .map(c => Object.assign({}, c, { id: c.id || c.customerCode || ("CUST-" + String(c.phone || Math.random()).slice(-10)) }));
    const retailers = (store.retailers || []).filter(r => r && r.id);
    const purchases = (store.purchases || []).filter(pu => pu && pu.id);
    const purchaseItems = (store.purchaseItems || []).filter(pi => pi && pi.id);
    const expenses = (store.expenses || []).filter(ex => ex && ex.id);
    const complaints = (store.supportTickets || []).filter(t => t && t.id);
    const logs = (store.auditLogs || []).filter(l => l && l.id);
    const returns = (store.returns || []).filter(r => r && r.id);
    const payments = (store.payments || []).filter(py => py && py.id);
    const khataTransactions = (store.khataTransactions || []).filter(kt => kt && kt.id);
    const offers = (store.offers || []).filter(of => of && of.id);

    const bil = global.MB_SERVICES && global.MB_SERVICES.billing;
    let bills = [];
    let billItems = [];
    if (bil && bil.getBillProjections) {
      const proj = bil.getBillProjections(store);
      bills = (proj.bills || []).filter(b => b && b.id);
      billItems = (proj.billItems || []).filter(bi => bi && bi.id);
    } else {
      orders.forEach(o => {
        bills.push({ id: o.id, date: o.date, channel: o.channel || o.source || "ONLINE", customerName: o.customerName || "", phone: o.phone || "", total: Number(o.total) || 0, paidAmount: Number(o.paidAmount != null ? o.paidAmount : o.total) || 0, dueAmount: Number(o.dueAmount) || 0, status: o.status || "", paymentStatus: o.paymentStatus || "" });
        (o.items || []).forEach((it, idx) => billItems.push({ id: `${o.id}::${idx}`, billId: o.id, productId: it.productId || "", color: it.color || "Standard", size: it.size || "Free", qty: Number(it.qty) || 0, price: Number(it.price) || 0 }));
      });
    }

    const writeStores = [
      ["products", products],
      ["productVariants", variants],
      ["stockMovements", movements],
      ["orders", orders],
      ["bills", bills],
      ["billItems", billItems],
      ["customers", customers],
      ["retailers", retailers],
      ["suppliers", suppliers],
      ["purchases", purchases],
      ["purchaseItems", purchaseItems],
      ["returns", returns],
      ["payments", payments],
      ["khataTransactions", khataTransactions],
      ["offers", offers],
      ["expenses", expenses],
      ["complaints", complaints],
      ["activityLogs", logs]
    ];

    return await new Promise(resolve => {
      try {
        const names = writeStores.map(x => x[0]).concat(["meta", "kv"]);
        const tx = db.transaction(names, "readwrite");
        const purgedCounts = {};
        const skippedEmptyPurges = [];
        writeStores.forEach(([stName, rows]) => {
          const os = tx.objectStore(stName);
          const kp = os.keyPath;
          const validKeys = new Set(rows.map(r => r[kp]).filter(k => k !== undefined && k !== null));

          // Safe stale-key purge inside the same atomic transaction:
          // Never touches `kv` or `meta`, and refuses to wipe an entire store
          // if live array is empty unless explicitly allowed (e.g. Clear Demo after backup).
          const reqKeys = os.getAllKeys();
          reqKeys.onsuccess = () => {
            const existingKeys = reqKeys.result || [];
            if (rows.length === 0 && existingKeys.length > 0 && !allowEmptySet.has(stName)) {
              skippedEmptyPurges.push(stName);
              return;
            }
            let del = 0;
            existingKeys.forEach(ek => {
              if (!validKeys.has(ek)) {
                try { os.delete(ek); del++; } catch (_) {}
              }
            });
            if (del > 0) purgedCounts[stName] = del;
          };

          rows.forEach(row => { try { os.put(row); } catch (_) {} });
        });
        tx.objectStore("kv").put(store, "rg_store_v1");
        tx.objectStore("meta").put({
          schemaVersion: 2,
          lastSyncedAt: new Date().toISOString(),
          counts: computeIntegritySnapshot(store),
          variantCount: variants.length
        }, "v2_sync_status");
        tx.oncomplete = () => resolve({
          synced: true,
          storesUpdated: writeStores.length,
          variantCount: variants.length,
          purgedCounts,
          totalPurged: Object.values(purgedCounts).reduce((a, b) => a + b, 0),
          skippedEmptyPurges
        });
        tx.onerror = () => resolve({ synced: false, reason: String(tx.error || "tx error") });
      } catch (err) {
        resolve({ synced: false, reason: err.message });
      }
    });
  }

  async function initAndMigrate(store, saveFn) {
    if (!store) return { ok: false, reason: "Missing store object" };
    const before = computeIntegritySnapshot(store);
    const alreadyV2 = Boolean(store.meta && store.meta.schemaVersion >= 2);

    let snapInfo = null;
    if (!alreadyV2) {
      snapInfo = await savePreMigrationSnapshot(store);
    }

    ensureV2StoreArrays(store);
    const demoTagged = tagDefaultDemoFlags(store);

    // Ensure every product has normalized Size+Colour variants without changing qty!
    const inv = global.MB_SERVICES && global.MB_SERVICES.inventory;
    let openingLogged = 0;
    if (inv && inv.normalizeProductVariants) {
      const shouldLogOpening = (store.stockMovements || []).length === 0 && !store.meta.openingLoggedAt;
      (store.products || []).forEach(p => {
        inv.normalizeProductVariants(p);
        // Log Opening stock ONLY once when stockMovements ledger is newly created
        if (shouldLogOpening) {
          (p.variants || []).forEach(v => {
            if (Number(v.qty) > 0) {
              inv.logStockMovement(store, {
                productId: p.id, sku: p.sku || p.id, productName: p.name,
                color: v.color, size: v.size,
                prevQty: 0, changeQty: Number(v.qty), newQty: Number(v.qty),
                type: "Opening", reason: "Initial migration baseline",
                refType: "MIGRATION", refId: "V2-INIT", updatedBy: "SYSTEM"
              });
              openingLogged++;
            }
          });
        }
      });
      if (!store.meta.openingLoggedAt) store.meta.openingLoggedAt = new Date().toISOString();
    }

    const after = computeIntegritySnapshot(store);
    const deep = verifyIntegrityDeep(before, after);

    if (!deep.ok) {
      console.error("[MB_DB] Deep Integrity mismatch detected during migration!", deep.mismatches);
      return { ok: false, integrityOk: false, deepIntegrityOk: false, mismatches: deep.mismatches, before, after, snapInfo };
    }

    if (typeof saveFn === "function") saveFn(store);
    const idbRes = await syncStoreToIdbV2(store);

    const report = {
      ok: true,
      integrityOk: true,
      deepIntegrityOk: true,
      mismatches: [],
      checkedVariants: deep.checkedVariants,
      schemaVersion: 2,
      dbName: DB_NAME,
      dbVersion: DB_VER,
      storeCount: V2_STORES.length,
      migratedNow: !alreadyV2,
      demoTagged,
      openingLogged,
      before: { products: before.products, totalStockPcs: before.totalStockPcs, orders: before.orders, parties: before.parties },
      after: { products: after.products, totalStockPcs: after.totalStockPcs, orders: after.orders, parties: after.parties },
      snapshot: snapInfo,
      idbSync: idbRes,
      checkedAt: new Date().toISOString()
    };
    _lastReport = report;
    try { localStorage.setItem(MIG_REPORT_KEY, JSON.stringify(report)); } catch (_) {}
    return report;
  }

  async function getPreMigrationSnapshot() {
    try {
      const raw = localStorage.getItem(PRE_MIG_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.data) return parsed;
      }
    } catch (_) {}
    const db = await openV2();
    if (!db) return null;
    return await new Promise(resolve => {
      try {
        const tx = db.transaction("kv", "readonly");
        const req = tx.objectStore("kv").get("pre_v2_migration_snapshot");
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      } catch (_) { resolve(null); }
    });
  }

  async function rollbackToPreMigration() {
    const snap = await getPreMigrationSnapshot();
    if (!snap || !snap.data) {
      return { ok: false, reason: "No pre-migration snapshot found." };
    }
    return { ok: true, takenAt: snap.takenAt, integrity: snap.integrity, data: snap.data };
  }

  function getLastReport() {
    if (_lastReport) return _lastReport;
    try {
      const r = localStorage.getItem(MIG_REPORT_KEY);
      return r ? JSON.parse(r) : null;
    } catch (_) { return null; }
  }

  function previewDemoData(store) {
    const products = (store.products || []).filter(p => p && p.isDemo === true);
    const orders = (store.orders || []).filter(o => o && o.isDemo === true);
    const parties = (store.parties || []).filter(pt => pt && pt.isDemo === true);
    const purchases = (store.purchases || []).filter(pu => pu && pu.isDemo === true);
    const expenses = (store.expenses || []).filter(ex => ex && ex.isDemo === true);
    return {
      products: products.length,
      orders: orders.length,
      parties: parties.length,
      purchases: purchases.length,
      expenses: expenses.length,
      total: products.length + orders.length + parties.length + purchases.length + expenses.length
    };
  }

  async function clearDemoDataSafely(store, saveFn) {
    const preview = previewDemoData(store);
    if (preview.total === 0) return { ok: true, removed: preview, note: "No demo records found." };
    // Mandatory safety snapshot before removing demo items
    const backup = await savePreMigrationSnapshot(store);
    const realOrdersRefIds = new Set();
    (store.orders || []).forEach(o => {
      if (o && o.isDemo !== true) (o.items || []).forEach(it => realOrdersRefIds.add(it.productId));
    });

    const removedProducts = [];
    store.products = (store.products || []).filter(p => {
      if (p && p.isDemo === true && !realOrdersRefIds.has(p.id)) {
        removedProducts.push(p.id);
        return false;
      }
      return true;
    });
    store.orders = (store.orders || []).filter(o => !(o && o.isDemo === true));
    store.parties = (store.parties || []).filter(pt => !(pt && pt.isDemo === true));
    store.purchases = (store.purchases || []).filter(pu => !(pu && pu.isDemo === true));
    store.expenses = (store.expenses || []).filter(ex => !(ex && ex.isDemo === true));

    // Keep audit log of demo clearing (never silently erase history)
    store.auditLogs = Array.isArray(store.auditLogs) ? store.auditLogs : [];
    store.auditLogs.unshift({
      id: "AUD_" + Date.now().toString(36),
      time: new Date().toISOString(),
      actor: (store.auth && store.auth.username) || "OWNER",
      action: `Safe Clear Demo Data: ${removedProducts.length} demo products, ${preview.orders} demo orders, ${preview.parties} demo parties removed (pre-backup saved)`
    });

    if (typeof saveFn === "function") saveFn(store);
    const syncRes = await syncStoreToIdbV2(store, { allowEmptyPurgeFor: ["products", "productVariants", "orders", "suppliers", "purchases", "expenses"] });
    return { ok: true, backup, idbPurge: syncRes.purgedCounts || {}, removed: { ...preview, products: removedProducts.length } };
  }

  async function inspectDbStatus() {
    const db = await openV2();
    if (!db) return { supported: isSupported(), open: false, stores: [] };
    const names = Array.from(db.objectStoreNames);
    const counts = {};
    await Promise.all(names.map(name => new Promise(resolve => {
      try {
        const tx = db.transaction(name, "readonly");
        const req = tx.objectStore(name).count();
        req.onsuccess = () => { counts[name] = req.result; resolve(); };
        req.onerror = () => { counts[name] = -1; resolve(); };
      } catch (_) { counts[name] = -1; resolve(); }
    })));
    return { supported: true, open: true, name: db.name, version: db.version, stores: names, counts };
  }

  global.MB_SERVICES = global.MB_SERVICES || {};
  global.MB_SERVICES.db = {
    DB_NAME, DB_VER, V2_STORES,
    isSupported, openV2,
    computeIntegritySnapshot,
    verifyIntegrityDeep,
    savePreMigrationSnapshot,
    getPreMigrationSnapshot,
    rollbackToPreMigration,
    syncStoreToIdbV2,
    initAndMigrate,
    getLastReport,
    previewDemoData,
    clearDemoDataSafely,
    inspectDbStatus
  };
})(window);
