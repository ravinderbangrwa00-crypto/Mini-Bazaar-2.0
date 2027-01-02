/* ============================================================================
 * फाइल का नाम: नया-माल-खरीदने-का-रिकॉर्ड-रखना.js
 * पुराना नाम: services/purchase-service.js
 * मॉड्यूल रजिस्ट्रेशन: window.MB_SERVICES.purchase
 * मुख्य काम: मल्टी-आइटम खरीद बिल (Supplier Purchase), वेरिएंट स्टॉक बढ़ोतरी, सप्लायर भुगतान और खरीद सारांश।
 * संबंधित मॉड्यूल: Inventory Service, Khata Service, People Service, Purchase UI
 * बजट: ₹0 (100% Free • Vanilla JS • Offline PWA • GitHub Pages Safe)
 * ========================================================================== */
/* ============================================================================
 * MINI BAZAAR — Modular Service: services/purchase-service.js
 * Phase 2: Multi-Item Wholesale Purchases (Product + Colour + Size + Qty +
 * Rate + Extra Charges), Auto Stock In (idempotent), Supplier Khata Update,
 * Partial Supplier Payments, and Supplier Balance Summaries.
 * Preserves legacy `itemsText` purchase rows safely.
 * ========================================================================== */
(function (global) {
  "use strict";

  function round2(n) {
    return Math.round((Number(n) || 0) * 100) / 100;
  }

  function makeId(prefix) {
    return (prefix || "PUR") + "_" + Date.now().toString(36).toUpperCase() + "_" + Math.random().toString(36).slice(2, 6).toUpperCase();
  }

  function ensurePurchaseArrays(store) {
    if (!store) return;
    ["purchases", "purchaseItems", "parties", "payments", "khataTransactions", "stockMovements", "auditLogs"].forEach(k => {
      if (!Array.isArray(store[k])) store[k] = [];
    });
  }

  function getUsername(store, fallback) {
    return fallback || (store && store.auth && store.auth.username) || "OWNER";
  }

  function addAuditSafe(store, user, msg) {
    if (!store) return;
    store.auditLogs = Array.isArray(store.auditLogs) ? store.auditLogs : [];
    store.auditLogs.unshift({
      id: makeId("AUD"),
      time: new Date().toISOString(),
      user: user || getUsername(store),
      action: String(msg || "").slice(0, 300)
    });
    if (store.auditLogs.length > 500) store.auditLogs.length = 500;
  }

  function getBilling() {
    return global.MB_SERVICES && global.MB_SERVICES.billing;
  }

  function getInventory() {
    return global.MB_SERVICES && global.MB_SERVICES.inventory;
  }

  function createStructuredPurchase(store, payload) {
    ensurePurchaseArrays(store);
    const inv = getInventory();
    const bil = getBilling();
    if (!inv || !inv.adjustVariantStock) return { ok: false, error: "Inventory service unavailable." };

    const supplierName = String(payload.supplierName || payload.supplier || "").trim();
    if (!supplierName) return { ok: false, error: "Supplier Name zaroori hai." };

    const billNo = String(payload.billNo || "").trim();
    const rawItems = Array.isArray(payload.items) ? payload.items : [];
    if (!rawItems.length) return { ok: false, error: "Kam se kam 1 product row jodein." };

    // Validate rows before mutating store
    const items = [];
    for (let i = 0; i < rawItems.length; i++) {
      const r = rawItems[i];
      const p = (store.products || []).find(x => x.id === r.productId);
      if (!p) return { ok: false, error: `Row ${i + 1}: Valid product chunein.` };
      const qty = Math.floor(Number(r.qty) || 0);
      if (qty <= 0) return { ok: false, error: `Row ${i + 1}: Quantity 1 ya usse zyada honi chahiye.` };
      const costRate = Math.max(0, round2(r.costRate != null ? r.costRate : (p.costPrice || 0)));
      const color = inv.cleanColor(r.color || p.color || "Standard");
      const size = inv.cleanSize(r.size || "Free");
      items.push({
        productId: p.id,
        sku: p.sku || p.id,
        productName: p.name,
        color,
        size,
        qty,
        costRate,
        lineTotal: round2(qty * costRate)
      });
    }

    // Duplicate Supplier Bill No guard (if billNo provided)
    const cleanPhone = bil && bil.normPhone ? bil.normPhone(payload.supplierPhone) : String(payload.supplierPhone || "").replace(/\D/g, "").slice(-10);
    const reqKey = payload.requestKey
      ? String(payload.requestKey)
      : (billNo ? `PUR_BILL:${supplierName.toLowerCase()}:${billNo.toLowerCase()}` : "");

    if (reqKey && store.purchases.some(pu => pu && pu.requestKey === reqKey)) {
      return { ok: false, duplicate: true, error: `Duplicate Purchase Bill blocked (${billNo || reqKey}).` };
    }

    const transportCost = Math.max(0, round2(payload.transportCost || 0));
    const loadingCost = Math.max(0, round2(payload.loadingCost || 0));
    const otherCharges = Math.max(0, round2(payload.otherCharges || 0));
    const itemsSubtotal = round2(items.reduce((s, it) => s + it.lineTotal, 0));
    const grandTotal = round2(itemsSubtotal + transportCost + loadingCost + otherCharges);

    let paid = payload.paid != null && payload.paid !== "" ? Number(payload.paid) : 0;
    if (!Number.isFinite(paid) || paid < 0) paid = 0;
    if (paid > grandTotal) paid = grandTotal;
    paid = round2(paid);
    const dueAmount = Math.max(0, round2(grandTotal - paid));
    const paymentStatus = dueAmount === 0 ? "Paid" : (paid === 0 ? "Unpaid" : "Partial");
    const mode = String(payload.mode || "UPI");
    const date = payload.date || new Date().toISOString().slice(0, 10);
    const nowIso = new Date().toISOString();
    const user = getUsername(store, payload.updatedBy);

    // Find or create Supplier in store.parties[] (-balance = Dena Hai)
    const supplier = (bil && bil.findOrCreateParty)
      ? bil.findOrCreateParty(store, { name: supplierName, phone: cleanPhone, type: "Supplier", notes: "Added from Purchase" })
      : (() => {
        let pt = store.parties.find(p => p && p.type === "Supplier" && p.name.toLowerCase() === supplierName.toLowerCase());
        if (!pt) {
          pt = { id: makeId("PT"), name: supplierName, type: "Supplier", phone: cleanPhone, balance: 0, notes: "Added from Purchase" };
          store.parties.unshift(pt);
        }
        return pt;
      })();

    const purId = payload.id || makeId("PUR");
    const itemsSummary = items.map(it => `${it.productName} (${it.color}/${it.size} × ${it.qty})`).join(", ");

    const purchase = {
      id: purId,
      requestKey: reqKey,
      billNo: billNo || purId,
      date,
      createdAt: nowIso,
      supplierId: supplier.id,
      supplier: supplier.name,
      supplierPhone: supplier.phone || "",
      itemsText: itemsSummary, // Backwards compatible with legacy views
      items,
      itemCount: items.reduce((s, it) => s + it.qty, 0),
      itemsSubtotal,
      transportCost,
      loadingCost,
      otherCharges,
      amount: grandTotal,
      paid,
      dueAmount,
      paymentStatus,
      mode,
      note: String(payload.note || "").slice(0, 240),
      status: "Recorded",
      isStructured: true
    };

    // 1) Add stock per exact variant with idempotencyKey
    const savedRows = [];
    items.forEach((it, idx) => {
      const sr = inv.adjustVariantStock(store, {
        productId: it.productId,
        color: it.color,
        size: it.size,
        delta: it.qty,
        type: "Purchase",
        reason: `Purchase ${purchase.billNo} — ${supplier.name}`,
        refType: "PURCHASE",
        refId: purchase.id,
        idempotencyKey: `PUR_ITEM:${purchase.id}:${idx}:${it.productId}:${it.color}:${it.size}`,
        updatedBy: user
      });
      // Update product default costPrice only if explicitly requested and >0
      if (payload.updateProductCost && it.costRate > 0) {
        const prod = store.products.find(x => x.id === it.productId);
        if (prod) prod.costPrice = it.costRate;
      }
      const row = {
        id: `${purchase.id}::${idx}`,
        purchaseId: purchase.id,
        billNo: purchase.billNo,
        date,
        supplierId: supplier.id,
        supplier: supplier.name,
        productId: it.productId,
        sku: it.sku,
        productName: it.productName,
        color: it.color,
        size: it.size,
        qty: it.qty,
        costRate: it.costRate,
        lineTotal: it.lineTotal,
        movementId: sr && sr.movement ? sr.movement.id : ""
      };
      store.purchaseItems.unshift(row);
      savedRows.push(row);
    });

    store.purchases.unshift(purchase);

    // 2) Update Supplier Khata: -dueAmount means Shop owes Supplier (Dena Hai)
    const payDate = payload.date ? (String(payload.date).length === 10 ? String(payload.date) + "T" + nowIso.slice(11) : String(payload.date)) : nowIso;
    if (dueAmount > 0) {
      supplier.balance = round2((Number(supplier.balance) || 0) - dueAmount);
      if (bil && bil.logKhataTransaction) {
        bil.logKhataTransaction(store, {
          idempotencyKey: `KHATA_PUR_BILL:${purchase.id}`,
          date: payDate,
          partyId: supplier.id,
          partyName: supplier.name,
          partyType: "Supplier",
          type: "Purchase Due",
          debit: 0,
          credit: dueAmount,
          balanceDelta: -dueAmount,
          balanceAfter: supplier.balance,
          refType: "PURCHASE",
          refId: purchase.id,
          mode,
          note: `Purchase ${purchase.billNo}: Total ₹${grandTotal}, Paid ₹${paid}, Due ₹${dueAmount}`,
          updatedBy: user
        });
      }
    }

    // 3) Record initial payment to Supplier (direction: OUT)
    if (paid > 0 && bil && bil.logPayment) {
      bil.logPayment(store, {
        idempotencyKey: `PAY_PUR_INIT:${purchase.id}`,
        date: payDate,
        direction: "OUT",
        partyId: supplier.id,
        partyType: "Supplier",
        partyName: supplier.name,
        refType: "PURCHASE",
        refId: purchase.id,
        amount: paid,
        mode,
        status: "Paid",
        note: `Purchase ${purchase.billNo} (${paymentStatus})`,
        updatedBy: user
      });
    }

    addAuditSafe(store, user, `Purchase ${purchase.billNo} from ${supplier.name}: ₹${grandTotal} (Paid ₹${paid}, Due ₹${dueAmount}, +${purchase.itemCount} pcs)`);
    return { ok: true, purchase, purchaseItems: savedRows, supplier };
  }

  function recordSupplierPayment(store, payload) {
    ensurePurchaseArrays(store);
    const bil = getBilling();
    const amt = round2(payload.amount);
    if (!Number.isFinite(amt) || amt <= 0) return { ok: false, error: "Valid payment amount daalein." };

    const idem = payload.idempotencyKey ? String(payload.idempotencyKey) : "";
    if (idem && store.payments.some(p => p && p.idempotencyKey === idem)) {
      return { ok: false, duplicate: true, error: "Duplicate supplier payment blocked." };
    }

    let supplier = payload.supplierId ? store.parties.find(p => p && p.id === payload.supplierId) : null;
    let purchase = payload.purchaseId ? store.purchases.find(pu => pu && pu.id === payload.purchaseId) : null;

    if (!supplier && purchase && purchase.supplierId) {
      supplier = store.parties.find(p => p && p.id === purchase.supplierId);
    }
    if (!supplier && purchase && purchase.supplier) {
      supplier = store.parties.find(p => p && p.type === "Supplier" && p.name.toLowerCase() === purchase.supplier.toLowerCase());
    }
    if (!supplier) return { ok: false, error: "Supplier not found." };

    if (purchase) {
      const pDue = round2(purchase.dueAmount != null ? purchase.dueAmount : Math.max(0, (Number(purchase.amount) || 0) - (Number(purchase.paid) || 0)));
      if (pDue <= 0) return { ok: false, error: "Is purchase bill par koi due baki nahi hai." };
      if (amt > pDue) return { ok: false, error: `Is bill par sirf ₹${pDue} due baki hai.` };
      purchase.paid = round2((Number(purchase.paid) || 0) + amt);
      purchase.dueAmount = Math.max(0, round2(pDue - amt));
      purchase.paymentStatus = purchase.dueAmount === 0 ? "Paid" : "Partial";
    }

    const mode = String(payload.mode || "UPI");
    const nowIso = new Date().toISOString();
    const user = getUsername(store, payload.updatedBy);
    const payKey = idem || makeId("SUPPAY");

    // Paying supplier increases balance toward 0 (less Dena Hai)
    supplier.balance = round2((Number(supplier.balance) || 0) + amt);

    if (bil && bil.logPayment) {
      bil.logPayment(store, {
        idempotencyKey: payKey,
        date: nowIso,
        direction: "OUT",
        partyId: supplier.id,
        partyType: "Supplier",
        partyName: supplier.name,
        refType: purchase ? "PURCHASE_PAYMENT" : "SUPPLIER_PAYMENT",
        refId: purchase ? purchase.id : supplier.id,
        amount: amt,
        mode,
        status: "Paid",
        note: payload.note || (purchase ? `Payment for ${purchase.billNo || purchase.id}` : `Supplier payment to ${supplier.name}`),
        updatedBy: user
      });
    }

    if (bil && bil.logKhataTransaction) {
      bil.logKhataTransaction(store, {
        idempotencyKey: `KHATA_${payKey}`,
        date: nowIso,
        partyId: supplier.id,
        partyName: supplier.name,
        partyType: "Supplier",
        type: "Supplier Payment",
        debit: amt,
        credit: 0,
        balanceDelta: amt,
        balanceAfter: supplier.balance,
        refType: purchase ? "PURCHASE" : "SUPPLIER_PAYMENT",
        refId: purchase ? purchase.id : supplier.id,
        mode,
        note: payload.note || `Paid ₹${amt} to ${supplier.name} via ${mode}`,
        updatedBy: user
      });
    }

    addAuditSafe(store, user, `Supplier payment ₹${amt} to ${supplier.name} (${mode})${purchase ? " for " + (purchase.billNo || purchase.id) : ""}`);
    return { ok: true, supplier, purchase, newBalance: supplier.balance };
  }

  function getSupplierSummaries(store) {
    ensurePurchaseArrays(store);
    const suppliers = store.parties.filter(p => p && p.type === "Supplier");
    return suppliers.map(s => {
      const myPurs = store.purchases.filter(pu => pu && (pu.supplierId === s.id || String(pu.supplier || "").toLowerCase() === String(s.name || "").toLowerCase()));
      const totalBought = round2(myPurs.reduce((sum, pu) => sum + (Number(pu.amount) || 0), 0));
      const totalPaid = round2(myPurs.reduce((sum, pu) => sum + (Number(pu.paid) || 0), 0));
      const txCount = store.khataTransactions.filter(t => t && t.partyId === s.id).length;
      return {
        id: s.id,
        name: s.name,
        phone: s.phone || "",
        balance: round2(s.balance || 0), // negative = Dena Hai
        payable: s.balance < 0 ? Math.abs(round2(s.balance)) : 0,
        advance: s.balance > 0 ? round2(s.balance) : 0,
        purchaseCount: myPurs.length,
        totalBought,
        totalPaid,
        txCount
      };
    });
  }

  global.MB_SERVICES = global.MB_SERVICES || {};
  global.MB_SERVICES.purchase = {
    round2, ensurePurchaseArrays,
    createStructuredPurchase, recordSupplierPayment,
    getSupplierSummaries
  };
})(window);
