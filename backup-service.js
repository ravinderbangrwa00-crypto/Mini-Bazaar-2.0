/* ============================================================================
 * MINI BAZAAR — Modular Service: backup-service.js
 * Provides full and module-wise backup downloads, compatibility validation,
 * and safe rollback-protected JSON restore previews.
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
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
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
      data = { parties: store.parties || [], expenses: store.expenses || [], payments: store.payments || [], khataTransactions: store.khataTransactions || [] };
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

  function downloadBackup(store, moduleName) {
    const name = moduleName || "full";
    const payload = buildModulePayload(store, name);
    const file = `MiniBazaar-${name}-backup-${new Date().toISOString().slice(0, 10)}.json`;
    triggerDownload(JSON.stringify(payload, null, 2), file, "application/json;charset=utf-8");
    return { file, checksum: payload.checksum, exportedAt: payload.exportedAt };
  }

  function validateBackupPayload(rawText) {
    let parsed;
    try {
      parsed = JSON.parse(rawText);
    } catch (err) {
      return { valid: false, error: "Invalid JSON file: " + err.message };
    }
    // Support both new envelope format and legacy plain store JSON
    const isEnvelope = parsed && parsed.app === "MINI_BAZAAR_RAVINDER_GARMENTS" && parsed.data;
    const body = isEnvelope ? parsed.data : parsed;
    if (!body || typeof body !== "object") {
      return { valid: false, error: "Backup body missing or corrupted." };
    }
    if (isEnvelope && parsed.checksum) {
      const actual = computeQuickChecksum(JSON.stringify(body));
      if (actual !== parsed.checksum) {
        return { valid: false, error: "Checksum mismatch — file may have been modified or corrupted." };
      }
    }
    const hasKnownKey = ["products", "orders", "customers", "purchases", "parties", "stockMovements"].some(k => Array.isArray(body[k]));
    if (!hasKnownKey) {
      return { valid: false, error: "No compatible Mini Bazaar data arrays found." };
    }
    return {
      valid: true,
      backupType: isEnvelope ? parsed.backupType : "legacy-full",
      schemaVersion: isEnvelope ? parsed.schemaVersion : 1,
      exportedAt: isEnvelope ? parsed.exportedAt : null,
      counts: {
        products: Array.isArray(body.products) ? body.products.length : 0,
        stockMovements: Array.isArray(body.stockMovements) ? body.stockMovements.length : 0,
        orders: Array.isArray(body.orders) ? body.orders.length : 0,
        customers: Array.isArray(body.customers) ? body.customers.length : 0,
        purchases: Array.isArray(body.purchases) ? body.purchases.length : 0,
        parties: Array.isArray(body.parties) ? body.parties.length : 0
      },
      data: body
    };
  }

  global.MB_SERVICES = global.MB_SERVICES || {};
  global.MB_SERVICES.backup = {
    computeQuickChecksum,
    buildModulePayload,
    downloadBackup,
    validateBackupPayload
  };
})(window);
