/* ============================================================================
 * फाइल का नाम: बिल-बनाना-और-भुगतान-का-हिसाब-रखना.js
 * पुराना नाम: services/billing-service.js
 * मॉड्यूल रजिस्ट्रेशन: window.MB_SERVICES.billing
 * मुख्य काम: POS बिलिंग, आंशिक भुगतान (Partial Payment), बिल एडिट, बिल कैंसिल रिवर्सल, रिटर्न/एक्सचेंज और पेमेंट/खाता लॉगिंग (idempotencyKey सुरक्षा के साथ)।
 * संबंधित मॉड्यूल: Inventory Service, Khata Service, Finance Service, POS UI
 * बजट: ₹0 (100% Free • Vanilla JS • Offline PWA • GitHub Pages Safe)
 * ========================================================================== */
/* ============================================================================
 * MINI BAZAAR — Modular Service: services/billing-service.js
 * Phase 2: POS Quick Bill (Partial Payment, Edit History, Non-destructive
 * Cancel Reversal), Return & Exchange, Unified Payment & Khata Transactions,
 * and IDB v2 Bills/BillItems Projections.
 * Zero paid APIs • Pure browser JS • GitHub Pages compatible IIFE.
 * ========================================================================== */
(function (global) {
  "use strict";

  function round2(n) {
    return Math.round((Number(n) || 0) * 100) / 100;
  }

  function makeId(prefix) {
    return (prefix || "ID") + "_" + Date.now().toString(36).toUpperCase() + "_" + Math.random().toString(36).slice(2, 6).toUpperCase();
  }

  function normPhone(p) {
    const d = String(p || "").replace(/\D/g, "");
    return d.length >= 10 ? d.slice(-10) : d;
  }

  function normColor(c) {
    const inv = global.MB_SERVICES && global.MB_SERVICES.inventory;
    if (inv && inv.cleanColor) return inv.cleanColor(c);
    const t = String(c || "").trim();
    return t || "Standard";
  }

  function normSize(s) {
    const inv = global.MB_SERVICES && global.MB_SERVICES.inventory;
    if (inv && inv.cleanSize) return inv.cleanSize(s);
    const t = String(s || "").trim();
    return t || "Free";
  }

  function vKey(productId, color, size) {
    return `${String(productId || "").trim()}::${normColor(color).toLowerCase()}::${normSize(size).toLowerCase()}`;
  }

  function ensureBillingArrays(store) {
    if (!store) return;
    ["orders", "parties", "billHistory", "returns", "payments", "khataTransactions", "auditLogs"].forEach(k => {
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

  // Collision-safe bill ID scanning max existing RG-<number>
  function generateBillId(store) {
    ensureBillingArrays(store);
    let maxNum = 1000;
    store.orders.forEach(o => {
      const m = String((o && o.id) || "").match(/^RG-(\d+)$/i);
      if (m) {
        const n = Number(m[1]);
        if (Number.isFinite(n) && n > maxNum) maxNum = n;
      }
    });
    return "RG-" + (maxNum + 1);
  }

  function computeBillPaymentState(total, paidAmountInput, paymentMode) {
    const cleanTotal = Math.max(0, round2(total));
    let paid;
    if (paidAmountInput === undefined || paidAmountInput === null || paidAmountInput === "") {
      paid = paymentMode === "Udhaar (Credit)" ? 0 : cleanTotal;
    } else {
      paid = Number(paidAmountInput);
      if (!Number.isFinite(paid) || paid < 0) paid = 0;
    }
    if (paid > cleanTotal) paid = cleanTotal;
    paid = round2(paid);
    const due = Math.max(0, round2(cleanTotal - paid));
    let paymentStatus = "Paid";
    if (cleanTotal === 0) paymentStatus = "Paid";
    else if (due === 0) paymentStatus = "Paid";
    else if (paid === 0) paymentStatus = "Udhaar";
    else paymentStatus = "Partial";
    return { total: cleanTotal, paidAmount: paid, dueAmount: due, paymentStatus };
  }

  function findOrCreateParty(store, opts) {
    ensureBillingArrays(store);
    const name = String((opts && opts.name) || "").trim();
    const phone = normPhone(opts && opts.phone);
    const type = (opts && opts.type) || "Customer";
    if (!name && !phone) return null;

    let pt = store.parties.find(p => {
      if (!p || p.type !== type) return false;
      if (phone && normPhone(p.phone) === phone) return true;
      if (name && String(p.name || "").trim().toLowerCase() === name.toLowerCase()) return true;
      return false;
    });
    if (!pt) {
      pt = {
        id: makeId("PT"),
        name: name || (type === "Supplier" ? "Supplier " + phone : "Customer " + phone),
        type,
        phone: phone || "",
        balance: 0,
        notes: (opts && opts.notes) || `Auto-added (${type})`,
        createdAt: new Date().toISOString()
      };
      store.parties.unshift(pt);
    } else if (phone && !pt.phone) {
      pt.phone = phone;
    }
    return pt;
  }

  function logPayment(store, entry) {
    ensureBillingArrays(store);
    const idem = entry.idempotencyKey ? String(entry.idempotencyKey) : "";
    if (idem) {
      const dup = store.payments.find(x => x && x.idempotencyKey === idem);
      if (dup) return { ok: false, duplicate: true, record: dup };
    }
    const amt = round2(entry.amount);
    if (amt <= 0) return { ok: false, error: "Payment amount must be > 0." };
    const rec = {
      id: entry.id || makeId("PAY"),
      idempotencyKey: idem,
      date: entry.date || new Date().toISOString(),
      direction: entry.direction || "IN", // IN | OUT
      partyId: entry.partyId || "",
      partyType: entry.partyType || "Customer",
      partyName: entry.partyName || "",
      refType: entry.refType || "POS",
      refId: entry.refId || "",
      amount: amt,
      mode: entry.mode || "Cash",
      status: entry.status || "Recorded",
      note: String(entry.note || "").slice(0, 240),
      updatedBy: getUsername(store, entry.updatedBy)
    };
    store.payments.unshift(rec);
    if (store.payments.length > 5000) store.payments.length = 5000;
    return { ok: true, record: rec };
  }

  // Sign convention matches existing calcMetrics() & renderOwnerKhata():
  // +balance = Lena Hai (Customer owes shop)
  // -balance = Dena Hai (Shop owes Supplier)
  function logKhataTransaction(store, entry) {
    ensureBillingArrays(store);
    const idem = entry.idempotencyKey ? String(entry.idempotencyKey) : "";
    if (idem) {
      const dup = store.khataTransactions.find(x => x && x.idempotencyKey === idem);
      if (dup) return { ok: false, duplicate: true, record: dup };
    }
    const rec = {
      id: entry.id || makeId("KHT"),
      idempotencyKey: idem,
      date: entry.date || new Date().toISOString(),
      partyId: entry.partyId || "",
      partyName: entry.partyName || "",
      partyType: entry.partyType || "Customer",
      type: entry.type || "Entry",
      debit: round2(entry.debit || 0),
      credit: round2(entry.credit || 0),
      balanceDelta: round2(entry.balanceDelta || 0),
      balanceAfter: round2(entry.balanceAfter || 0),
      refType: entry.refType || "POS",
      refId: entry.refId || "",
      mode: entry.mode || "",
      note: String(entry.note || "").slice(0, 260),
      updatedBy: getUsername(store, entry.updatedBy)
    };
    store.khataTransactions.unshift(rec);
    if (store.khataTransactions.length > 5000) store.khataTransactions.length = 5000;
    return { ok: true, record: rec };
  }

  function logBillHistory(store, entry) {
    ensureBillingArrays(store);
    const rec = {
      id: makeId("BH"),
      billId: entry.billId || "",
      date: new Date().toISOString(),
      action: entry.action || "UPDATED",
      reason: String(entry.reason || "").slice(0, 240),
      before: entry.before || null,
      after: entry.after || null,
      updatedBy: getUsername(store, entry.updatedBy)
    };
    store.billHistory.unshift(rec);
    if (store.billHistory.length > 3000) store.billHistory.length = 3000;
    return rec;
  }

  function billSnapshot(o) {
    if (!o) return null;
    return {
      status: o.status,
      customerName: o.customerName,
      phone: o.phone,
      subtotal: round2(o.subtotal),
      discount: round2(o.discount),
      gstTotal: round2(o.gstTotal),
      total: round2(o.total),
      paidAmount: round2(o.paidAmount != null ? o.paidAmount : (o.paymentStatus === "Udhaar" ? 0 : o.total)),
      dueAmount: round2(o.dueAmount != null ? o.dueAmount : (o.paymentStatus === "Udhaar" ? o.total : 0)),
      paymentMode: o.paymentMode,
      paymentStatus: o.paymentStatus,
      items: (o.items || []).map(it => ({
        productId: it.productId, sku: it.sku || "", name: it.name,
        color: normColor(it.color), size: normSize(it.size),
        qty: Number(it.qty) || 0, price: Number(it.price) || 0,
        costPrice: Number(it.costPrice) || 0, gst: Number(it.gst) || 5
      }))
    };
  }

  function getVariantStockAvail(store, productId, color, size) {
    const p = (store.products || []).find(x => x.id === productId);
    if (!p) return 0;
    const inv = global.MB_SERVICES && global.MB_SERVICES.inventory;
    if (inv && inv.normalizeProductVariants) inv.normalizeProductVariants(p);
    const c = normColor(color).toLowerCase();
    const s = normSize(size).toLowerCase();
    const v = (p.variants || []).find(x =>
      normColor(x.color).toLowerCase() === c && normSize(x.size).toLowerCase() === s
    );
    return v ? Math.max(0, Number(v.qty) || 0) : 0;
  }

  function aggregateByVariant(items) {
    const map = new Map();
    (items || []).forEach(it => {
      const k = vKey(it.productId, it.color, it.size);
      const q = Math.max(0, Math.floor(Number(it.qty) || 0));
      if (q <= 0) return;
      if (!map.has(k)) {
        map.set(k, { productId: it.productId, color: normColor(it.color), size: normSize(it.size), qty: q });
      } else {
        map.get(k).qty += q;
      }
    });
    return map;
  }

  function normalizeBillItems(store, rawItems) {
    const out = [];
    (rawItems || []).forEach(it => {
      const qty = Math.floor(Number(it.qty) || 0);
      if (qty <= 0) return;
      const p = (store.products || []).find(x => x.id === it.productId);
      const price = Math.max(0, Number(it.price != null ? it.price : (p ? p.price : 0)) || 0);
      const gst = Number(it.gst != null ? it.gst : (p ? p.gst : 5)) || 5;
      out.push({
        productId: it.productId,
        sku: it.sku || (p && p.sku) || it.productId,
        name: it.name || (p && p.name) || "Item",
        color: normColor(it.color || (p && p.color) || "Standard"),
        size: normSize(it.size || "Free"),
        qty,
        price,
        costPrice: Number(it.costPrice != null ? it.costPrice : (p ? p.costPrice : 0)) || 0,
        gst,
        imgKey: it.imgKey || (p && p.imgKey) || ""
      });
    });
    return out;
  }

  function createPosBill(store, payload) {
    ensureBillingArrays(store);
    const inv = global.MB_SERVICES && global.MB_SERVICES.inventory;
    if (!inv || !inv.adjustVariantStock) {
      return { ok: false, error: "Inventory service unavailable." };
    }

    const reqKey = payload.requestKey ? String(payload.requestKey) : "";
    if (reqKey) {
      const dup = store.orders.find(o => o && o.requestKey === reqKey);
      if (dup) return { ok: false, duplicate: true, error: `Duplicate bill blocked (${dup.id}).`, order: dup };
    }

    const items = normalizeBillItems(store, payload.items);
    if (!items.length) return { ok: false, error: "Bill khaali hai!" };

    // Pre-validate every item BEFORE mutating stock or creating records
    const needMap = aggregateByVariant(items);
    for (const req of needMap.values()) {
      const p = (store.products || []).find(x => x.id === req.productId);
      if (!p) return { ok: false, error: `Product not found (${req.productId}).` };
      if (p.archived) return { ok: false, error: `Archived product cannot be billed: ${p.name}` };
      const avail = getVariantStockAvail(store, req.productId, req.color, req.size);
      if (avail < req.qty) {
        return { ok: false, error: `Only ${avail} pcs left for ${p.name} (${req.color} / ${req.size}).` };
      }
    }

    const subtotal = round2(items.reduce((s, it) => s + it.price * it.qty, 0));
    const disc = Math.max(0, Math.min(subtotal, round2(payload.discount || 0)));
    const total = Math.max(0, round2(subtotal - disc));
    const gstTotal = items.reduce((s, it) => s + Math.round((it.price * it.qty * it.gst) / (100 + it.gst)), 0);
    const paymentMode = String(payload.paymentMode || "Cash");
    const payState = computeBillPaymentState(total, payload.paidAmount, paymentMode);

    const cname = String(payload.customerName || "").trim() || "Walk-in Customer";
    const cphone = normPhone(payload.phone);
    if (payState.dueAmount > 0 && !cphone && cname === "Walk-in Customer") {
      return { ok: false, error: "Due / Partial / Udhaar bill ke liye Customer Name ya Mobile number zaroori hai." };
    }

    const billId = payload.id || generateBillId(store);
    if (store.orders.some(o => o && o.id === billId)) {
      return { ok: false, duplicate: true, error: `Bill ID ${billId} already exists.` };
    }

    let party = null;
    if (payState.dueAmount > 0 || (cphone && cname !== "Walk-in Customer")) {
      party = findOrCreateParty(store, { name: cname, phone: cphone, type: "Customer", notes: "Added from POS Billing" });
    }

    const nowIso = payload.date || new Date().toISOString();
    const user = getUsername(store, payload.updatedBy);
    const breakdown = [];
    if (payState.paidAmount > 0) {
      breakdown.push({
        date: nowIso,
        mode: paymentMode === "Udhaar (Credit)" ? (payload.initialPayMode || "Cash") : paymentMode,
        amount: payState.paidAmount,
        note: "Bill Payment"
      });
    }

    const order = {
      id: billId,
      requestKey: reqKey,
      date: nowIso,
      updatedAt: nowIso,
      channel: "POS",
      source: "POS",
      customerName: cname,
      phone: cphone || "-",
      address: String(payload.address || "Counter Sale"),
      mode: "Shop Counter",
      paymentMode,
      paymentStatus: payState.paymentStatus,
      paidAmount: payState.paidAmount,
      dueAmount: payState.dueAmount,
      paymentBreakdown: breakdown,
      items,
      subtotal,
      discount: disc,
      deliveryFee: 0,
      gstTotal,
      total,
      status: "Delivered",
      coupon: "",
      coinsUsed: 0,
      customerCode: "POS",
      partyId: party ? party.id : "",
      note: String(payload.note || "").slice(0, 240),
      editCount: 0,
      reversalCompleted: false
    };

    // Deduct exact Colour + Size stock with deterministic idempotency keys
    let idx = 0;
    for (const it of items) {
      const dr = inv.adjustVariantStock(store, {
        productId: it.productId,
        color: it.color,
        size: it.size,
        delta: -it.qty,
        preventNegative: true,
        type: "Sale",
        reason: `POS Quick Bill ${order.id}`,
        refType: "POS",
        refId: order.id,
        idempotencyKey: `POS_SALE:${order.id}:${idx}:${it.productId}:${it.color}:${it.size}`,
        updatedBy: user
      });
      idx++;
      if (!dr.ok && !dr.duplicate) {
        return { ok: false, error: dr.error || "Stock deduction failed." };
      }
    }

    store.orders.unshift(order);

    // Record initial payment in unified payments ledger
    if (payState.paidAmount > 0) {
      logPayment(store, {
        idempotencyKey: `PAY_BILL_INIT:${order.id}`,
        date: nowIso,
        direction: "IN",
        partyId: party ? party.id : "",
        partyType: "Customer",
        partyName: cname,
        refType: "POS",
        refId: order.id,
        amount: payState.paidAmount,
        mode: paymentMode === "Udhaar (Credit)" ? (payload.initialPayMode || "Cash") : paymentMode,
        status: "Verified",
        note: `POS Bill ${order.id} (${payState.paymentStatus})`,
        updatedBy: user
      });
    }

    // Update Customer Khata (+balance = Lena Hai) when due > 0
    if (payState.dueAmount > 0 && party) {
      party.balance = round2((Number(party.balance) || 0) + payState.dueAmount);
      logKhataTransaction(store, {
        idempotencyKey: `KHATA_BILL_DUE:${order.id}`,
        date: nowIso,
        partyId: party.id,
        partyName: party.name,
        partyType: party.type,
        type: "POS Bill Due",
        debit: payState.dueAmount,
        credit: 0,
        balanceDelta: payState.dueAmount,
        balanceAfter: party.balance,
        refType: "POS",
        refId: order.id,
        mode: paymentMode,
        note: `Bill ${order.id}: Total ₹${total}, Paid ₹${payState.paidAmount}, Due ₹${payState.dueAmount}`,
        updatedBy: user
      });
    }

    logBillHistory(store, {
      billId: order.id,
      action: "CREATED",
      reason: payload.note || "POS Quick Bill Created",
      before: null,
      after: billSnapshot(order),
      updatedBy: user
    });

    addAuditSafe(store, user, `POS Bill ${order.id} created (Total ₹${total}, Paid ₹${payState.paidAmount}, Due ₹${payState.dueAmount})`);
    return { ok: true, order, party };
  }

  function recordBillPayment(store, billId, opts) {
    ensureBillingArrays(store);
    const o = store.orders.find(x => x && x.id === billId);
    if (!o) return { ok: false, error: "Bill not found." };
    if (o.status === "Cancelled") return { ok: false, error: "Cancelled bill par payment nahi le sakte." };

    const curDue = round2(o.dueAmount != null ? o.dueAmount : (o.paymentStatus === "Udhaar" ? o.total : 0));
    const curPaid = round2(o.paidAmount != null ? o.paidAmount : (o.total - curDue));
    if (curDue <= 0) return { ok: false, error: "Is bill par koi Due baki nahi hai." };

    const amt = round2(opts.amount);
    if (!Number.isFinite(amt) || amt <= 0) return { ok: false, error: "Valid payment amount daalein." };
    if (amt > curDue) return { ok: false, error: `Sirf ₹${curDue} due baki hai.` };

    const idem = opts.idempotencyKey ? String(opts.idempotencyKey) : "";
    if (idem && store.payments.some(p => p && p.idempotencyKey === idem)) {
      return { ok: false, duplicate: true, error: "Duplicate payment blocked." };
    }

    const mode = opts.mode || "Cash";
    const user = getUsername(store, opts.updatedBy);
    const nowIso = new Date().toISOString();
    const before = billSnapshot(o);

    o.paidAmount = round2(curPaid + amt);
    o.dueAmount = Math.max(0, round2(curDue - amt));
    o.paymentStatus = o.dueAmount === 0 ? "Paid" : "Partial";
    o.updatedAt = nowIso;
    o.paymentBreakdown = Array.isArray(o.paymentBreakdown) ? o.paymentBreakdown : [];
    o.paymentBreakdown.push({ date: nowIso, mode, amount: amt, note: opts.note || "Due Collection" });

    const payKey = idem || makeId("PAYKEY");
    logPayment(store, {
      idempotencyKey: payKey,
      date: nowIso,
      direction: "IN",
      partyId: o.partyId || "",
      partyType: "Customer",
      partyName: o.customerName,
      refType: o.channel === "POS" || o.source === "POS" ? "POS" : "ORDER",
      refId: o.id,
      amount: amt,
      mode,
      status: "Verified",
      note: opts.note || `Due collection for ${o.id}`,
      updatedBy: user
    });

    if (o.partyId || (o.phone && o.phone !== "-")) {
      const party = store.parties.find(p => p && p.id === o.partyId) ||
        findOrCreateParty(store, { name: o.customerName, phone: o.phone, type: "Customer" });
      if (party) {
        o.partyId = party.id;
        party.balance = round2((Number(party.balance) || 0) - amt);
        logKhataTransaction(store, {
          idempotencyKey: `KHATA_${payKey}`,
          date: nowIso,
          partyId: party.id,
          partyName: party.name,
          partyType: party.type,
          type: "Bill Payment",
          debit: 0,
          credit: amt,
          balanceDelta: -amt,
          balanceAfter: party.balance,
          refType: "POS",
          refId: o.id,
          mode,
          note: opts.note || `Received ₹${amt} against ${o.id}`,
          updatedBy: user
        });
      }
    }

    logBillHistory(store, {
      billId: o.id,
      action: "PAYMENT",
      reason: `Payment ₹${amt} (${mode}) — Remaining Due ₹${o.dueAmount}`,
      before,
      after: billSnapshot(o),
      updatedBy: user
    });

    addAuditSafe(store, user, `Bill ${o.id}: received ₹${amt} via ${mode} (Due left ₹${o.dueAmount})`);
    return { ok: true, order: o };
  }

  function getReturnedQtyMap(store, billId) {
    ensureBillingArrays(store);
    const map = new Map();
    store.returns.forEach(r => {
      if (!r || r.billId !== billId) return;
      (r.returnedItems || []).forEach(it => {
        const k = vKey(it.productId, it.color, it.size);
        map.set(k, (map.get(k) || 0) + (Number(it.qty) || 0));
      });
    });
    return map;
  }

  function getReturnableItems(store, billId) {
    ensureBillingArrays(store);
    const o = store.orders.find(x => x && x.id === billId);
    if (!o) return [];
    const retMap = getReturnedQtyMap(store, billId);
    return (o.items || []).map(it => {
      const k = vKey(it.productId, it.color, it.size);
      const already = retMap.get(k) || 0;
      const maxRet = Math.max(0, (Number(it.qty) || 0) - already);
      return {
        productId: it.productId,
        sku: it.sku || it.productId,
        name: it.name,
        color: normColor(it.color),
        size: normSize(it.size),
        soldQty: Number(it.qty) || 0,
        returnedQty: already,
        returnableQty: maxRet,
        price: Number(it.price) || 0,
        costPrice: Number(it.costPrice) || 0,
        gst: Number(it.gst) || 5
      };
    });
  }

  function editPosBill(store, billId, patch, reason, updatedBy) {
    ensureBillingArrays(store);
    const inv = global.MB_SERVICES && global.MB_SERVICES.inventory;
    if (!inv || !inv.adjustVariantStock) return { ok: false, error: "Inventory service unavailable." };

    const o = store.orders.find(x => x && x.id === billId);
    if (!o) return { ok: false, error: "Bill not found." };
    if (o.status === "Cancelled") return { ok: false, error: "Cancelled bill edit nahi ho sakta." };
    if (store.returns.some(r => r && r.billId === billId)) {
      return { ok: false, error: "Is bill par Return/Exchange ho chuka hai; ab naya Return/Exchange ya naya Bill banayein." };
    }
    const cleanReason = String(reason || "").trim();
    if (!cleanReason) return { ok: false, error: "Edit reason likhna zaroori hai." };

    const newItems = Array.isArray(patch.items) ? normalizeBillItems(store, patch.items) : (o.items || []);
    if (!newItems.length) return { ok: false, error: "Bill mein kam se kam 1 item hona chahiye." };

    const oldMap = aggregateByVariant(o.items || []);
    const newMap = aggregateByVariant(newItems);
    const allKeys = new Set([...oldMap.keys(), ...newMap.keys()]);

    // Pre-validate stock deltas before mutating anything
    const deltas = [];
    for (const k of allKeys) {
      const oldE = oldMap.get(k);
      const newE = newMap.get(k);
      const oldQ = oldE ? oldE.qty : 0;
      const newQ = newE ? newE.qty : 0;
      const diff = newQ - oldQ; // >0 means deduct more, <0 means restore
      if (diff !== 0) {
        const ref = newE || oldE;
        const p = (store.products || []).find(x => x.id === ref.productId);
        if (!p) return { ok: false, error: `Product missing (${ref.productId}).` };
        if (diff > 0) {
          if (p.archived) return { ok: false, error: `Archived product cannot be added: ${p.name}` };
          const avail = getVariantStockAvail(store, ref.productId, ref.color, ref.size);
          if (avail < diff) {
            return { ok: false, error: `Only ${avail} extra pcs available for ${p.name} (${ref.color} / ${ref.size}).` };
          }
        }
        deltas.push({ key: k, productId: ref.productId, color: ref.color, size: ref.size, diff });
      }
    }

    const before = billSnapshot(o);
    const oldDue = round2(o.dueAmount != null ? o.dueAmount : (o.paymentStatus === "Udhaar" ? o.total : 0));
    const oldPaid = round2(o.paidAmount != null ? o.paidAmount : Math.max(0, o.total - oldDue));
    const nextVer = (Number(o.editCount) || 0) + 1;
    const user = getUsername(store, updatedBy);
    const nowIso = new Date().toISOString();

    const newSubtotal = round2(newItems.reduce((s, it) => s + it.price * it.qty, 0));
    const newDisc = Math.max(0, Math.min(newSubtotal, round2(patch.discount != null ? patch.discount : o.discount || 0)));
    const newTotal = Math.max(0, round2(newSubtotal - newDisc));
    const newGst = newItems.reduce((s, it) => s + Math.round((it.price * it.qty * it.gst) / (100 + it.gst)), 0);
    const targetPaid = patch.paidAmount != null ? patch.paidAmount : Math.min(oldPaid, newTotal);
    const payState = computeBillPaymentState(newTotal, targetPaid, patch.paymentMode || o.paymentMode);

    const nextCname = String(patch.customerName != null ? patch.customerName : o.customerName).trim() || "Walk-in Customer";
    const nextPhone = patch.phone != null ? (normPhone(patch.phone) || "-") : o.phone;
    if (payState.dueAmount > 0 && nextPhone === "-" && nextCname === "Walk-in Customer") {
      return { ok: false, error: "Due amount wale bill mein Customer Name ya Mobile zaroori hai." };
    }

    // Apply stock deltas atomically with edit version idempotency key
    deltas.forEach(d => {
      inv.adjustVariantStock(store, {
        productId: d.productId,
        color: d.color,
        size: d.size,
        delta: -d.diff,
        preventNegative: d.diff > 0,
        type: "Adjustment",
        reason: `Bill Edit ${o.id} (v${nextVer}): ${cleanReason}`,
        refType: "BILL_EDIT",
        refId: o.id,
        idempotencyKey: `BILL_EDIT:${o.id}:v${nextVer}:${d.key}`,
        updatedBy: user
      });
    });

    o.items = newItems;
    o.customerName = nextCname;
    o.phone = nextPhone;
    o.subtotal = newSubtotal;
    o.discount = newDisc;
    o.gstTotal = newGst;
    o.total = newTotal;
    o.paymentMode = patch.paymentMode || o.paymentMode;
    o.paidAmount = payState.paidAmount;
    o.dueAmount = payState.dueAmount;
    o.paymentStatus = payState.paymentStatus;
    o.editCount = nextVer;
    o.updatedAt = nowIso;

    // Reconcile Customer Khata due delta
    const dueDelta = round2(payState.dueAmount - oldDue);
    if (dueDelta !== 0) {
      let party = o.partyId ? store.parties.find(p => p && p.id === o.partyId) : null;
      if (!party && (nextPhone !== "-" || nextCname !== "Walk-in Customer")) {
        party = findOrCreateParty(store, { name: nextCname, phone: nextPhone === "-" ? "" : nextPhone, type: "Customer" });
        if (party) o.partyId = party.id;
      }
      if (party) {
        party.balance = round2((Number(party.balance) || 0) + dueDelta);
        logKhataTransaction(store, {
          idempotencyKey: `KHATA_EDIT:${o.id}:v${nextVer}`,
          date: nowIso,
          partyId: party.id,
          partyName: party.name,
          partyType: party.type,
          type: "Bill Edit Adj",
          debit: dueDelta > 0 ? dueDelta : 0,
          credit: dueDelta < 0 ? Math.abs(dueDelta) : 0,
          balanceDelta: dueDelta,
          balanceAfter: party.balance,
          refType: "BILL_EDIT",
          refId: o.id,
          mode: o.paymentMode,
          note: `Edit v${nextVer}: ${cleanReason} (Due ₹${oldDue} → ₹${payState.dueAmount})`,
          updatedBy: user
        });
      }
    }

    // Record cash diff payment/refund if paidAmount changed during edit
    const paidDelta = round2(payState.paidAmount - oldPaid);
    if (paidDelta !== 0) {
      logPayment(store, {
        idempotencyKey: `PAY_EDIT:${o.id}:v${nextVer}`,
        date: nowIso,
        direction: paidDelta > 0 ? "IN" : "OUT",
        partyId: o.partyId || "",
        partyType: "Customer",
        partyName: o.customerName,
        refType: "BILL_EDIT",
        refId: o.id,
        amount: Math.abs(paidDelta),
        mode: o.paymentMode === "Udhaar (Credit)" ? "Cash" : o.paymentMode,
        status: "Verified",
        note: `Bill Edit v${nextVer} (${paidDelta > 0 ? "Extra Collected" : "Refunded"}): ${cleanReason}`,
        updatedBy: user
      });
    }

    logBillHistory(store, {
      billId: o.id,
      action: "EDITED",
      reason: cleanReason,
      before,
      after: billSnapshot(o),
      updatedBy: user
    });

    addAuditSafe(store, user, `Bill ${o.id} edited v${nextVer} (${cleanReason})`);
    return { ok: true, order: o, stockDeltas: deltas.length };
  }

  function cancelBillWithReversal(store, billId, reason, updatedBy) {
    ensureBillingArrays(store);
    const inv = global.MB_SERVICES && global.MB_SERVICES.inventory;
    const o = store.orders.find(x => x && x.id === billId);
    if (!o) return { ok: false, error: "Bill not found." };
    if (o.status === "Cancelled" && o.reversalCompleted) {
      return { ok: false, duplicate: true, error: `Bill ${billId} already cancelled & reversed.` };
    }

    const before = billSnapshot(o);
    const user = getUsername(store, updatedBy);
    const cleanReason = String(reason || "Bill Cancelled").trim();
    const nowIso = new Date().toISOString();

    const curDue = round2(o.dueAmount != null ? o.dueAmount : (o.paymentStatus === "Udhaar" ? o.total : 0));
    const curPaid = round2(o.paidAmount != null ? o.paidAmount : Math.max(0, o.total - curDue));

    // Only restore quantities that haven't already been returned via Return/Exchange
    const retMap = getReturnedQtyMap(store, o.id);
    let restoredLines = 0;
    if (inv && inv.adjustVariantStock) {
      (o.items || []).forEach((it, idx) => {
        const k = vKey(it.productId, it.color, it.size);
        const alreadyRet = retMap.get(k) || 0;
        const qtyToRestore = Math.max(0, (Number(it.qty) || 0) - alreadyRet);
        if (qtyToRestore <= 0) return;
        const res = inv.adjustVariantStock(store, {
          productId: it.productId,
          color: normColor(it.color),
          size: normSize(it.size),
          delta: qtyToRestore,
          type: "Return",
          reason: `Bill Cancel Reversal ${o.id}: ${cleanReason}`,
          refType: "ORDER_CANCEL",
          refId: o.id,
          idempotencyKey: `ORD_REV:${o.id}:${idx}:${it.productId}:${normColor(it.color)}:${normSize(it.size)}`,
          updatedBy: user
        });
        if (res.ok) restoredLines++;
      });
    }

    // Reverse Customer Khata due (-dueAmount)
    if (curDue > 0) {
      const party = (o.partyId && store.parties.find(p => p && p.id === o.partyId)) ||
        (o.phone && o.phone !== "-" ? store.parties.find(p => p && p.type === "Customer" && normPhone(p.phone) === normPhone(o.phone)) : null) ||
        store.parties.find(p => p && p.type === "Customer" && String(p.name || "").trim().toLowerCase() === String(o.customerName || "").trim().toLowerCase());
      if (party) {
        party.balance = round2((Number(party.balance) || 0) - curDue);
        logKhataTransaction(store, {
          idempotencyKey: `KHATA_CANCEL_REV:${o.id}`,
          date: nowIso,
          partyId: party.id,
          partyName: party.name,
          partyType: party.type,
          type: "Bill Cancel Reversal",
          debit: 0,
          credit: curDue,
          balanceDelta: -curDue,
          balanceAfter: party.balance,
          refType: "BILL_CANCEL",
          refId: o.id,
          mode: o.paymentMode,
          note: `Reversed due ₹${curDue} for cancelled bill ${o.id}`,
          updatedBy: user
        });
      }
    }

    // Record refund of collected payment
    let refundedAmt = 0;
    if (curPaid > 0) {
      const pr = logPayment(store, {
        idempotencyKey: `PAY_CANCEL_REFUND:${o.id}`,
        date: nowIso,
        direction: "OUT",
        partyId: o.partyId || "",
        partyType: "Customer",
        partyName: o.customerName,
        refType: "BILL_CANCEL_REFUND",
        refId: o.id,
        amount: curPaid,
        mode: o.paymentMode === "Udhaar (Credit)" ? "Cash" : (o.paymentMode || "Cash"),
        status: "Refunded",
        note: `Cancel refund for bill ${o.id}: ${cleanReason}`,
        updatedBy: user
      });
      if (pr.ok) refundedAmt = curPaid;
    }

    o.status = "Cancelled";
    o.paymentStatus = curPaid > 0 ? "Refunded" : "Cancelled";
    o.dueAmount = 0;
    o.refundedOnCancel = refundedAmt || curPaid;
    o.cancelledAt = nowIso;
    o.cancelReason = cleanReason;
    o.reversalCompleted = true;
    o.updatedAt = nowIso;

    logBillHistory(store, {
      billId: o.id,
      action: "CANCELLED",
      reason: cleanReason,
      before,
      after: billSnapshot(o),
      updatedBy: user
    });

    addAuditSafe(store, user, `Bill ${o.id} cancelled & reversed (Restored ${restoredLines} lines, Due rev ₹${curDue}, Refund ₹${refundedAmt})`);
    return { ok: true, order: o, restoredLines, dueReversed: curDue, refundedAmount: refundedAmt };
  }

  function processReturnOrExchange(store, payload) {
    ensureBillingArrays(store);
    const inv = global.MB_SERVICES && global.MB_SERVICES.inventory;
    if (!inv || !inv.adjustVariantStock) return { ok: false, error: "Inventory service unavailable." };

    const billId = String(payload.billId || "").trim();
    const o = store.orders.find(x => x && x.id === billId);
    if (!o) return { ok: false, error: "Original bill not found." };
    if (o.status === "Cancelled") return { ok: false, error: "Cancelled bill par return/exchange nahi ho sakta." };

    const type = String(payload.type || "RETURN").toUpperCase() === "EXCHANGE" ? "EXCHANGE" : "RETURN";
    const returnedItemsRaw = (payload.returnedItems || []).filter(it => Number(it.qty) > 0);
    if (!returnedItemsRaw.length) return { ok: false, error: "Kam se kam 1 return item choose karein." };

    const retSig = returnedItemsRaw.map(it => `${it.productId}:${normColor(it.color)}:${normSize(it.size)}:${it.qty}`).sort().join("|");
    const exItemsRaw = type === "EXCHANGE" ? (payload.exchangeItems || []).filter(it => Number(it.qty) > 0) : [];
    const exSig = exItemsRaw.map(it => `${it.productId}:${normColor(it.color)}:${normSize(it.size)}:${it.qty}`).sort().join("|");
    if (type === "EXCHANGE" && !exItemsRaw.length) {
      return { ok: false, error: "Exchange ke liye kam se kam 1 naya product/variant chunein." };
    }

    const idemKey = payload.idempotencyKey ? String(payload.idempotencyKey) : "";
    if (idemKey && store.returns.some(r => r && r.idempotencyKey === idemKey)) {
      return { ok: false, duplicate: true, error: "Duplicate Return/Exchange request blocked." };
    }

    // Validate returnable qty strictly per exact product + colour + size
    const returnable = getReturnableItems(store, billId);
    const validatedRet = [];
    for (const ri of returnedItemsRaw) {
      const k = vKey(ri.productId, ri.color, ri.size);
      const slot = returnable.find(s => vKey(s.productId, s.color, s.size) === k);
      if (!slot) return { ok: false, error: `Item (${ri.productId} ${ri.color}/${ri.size}) original bill mein nahi hai.` };
      const q = Math.floor(Number(ri.qty) || 0);
      if (q <= 0 || q > slot.returnableQty) {
        return { ok: false, error: `Sirf ${slot.returnableQty} pcs returnable hain for ${slot.name} (${slot.color} / ${slot.size}).` };
      }
      validatedRet.push({
        productId: slot.productId, sku: slot.sku, name: slot.name,
        color: slot.color, size: slot.size, qty: q,
        price: slot.price, costPrice: slot.costPrice, gst: slot.gst
      });
    }

    // Validate exchange replacement items
    const validatedEx = normalizeBillItems(store, exItemsRaw);
    const exNeed = aggregateByVariant(validatedEx);
    for (const req of exNeed.values()) {
      const p = (store.products || []).find(x => x.id === req.productId);
      if (!p) return { ok: false, error: `Exchange product not found (${req.productId}).` };
      if (p.archived) return { ok: false, error: `Archived product exchange mein nahi de sakte: ${p.name}` };
      // Account for stock being restored simultaneously if returning exact same variant
      const retSame = validatedRet
        .filter(r => vKey(r.productId, r.color, r.size) === vKey(req.productId, req.color, req.size))
        .reduce((s, r) => s + r.qty, 0);
      const avail = getVariantStockAvail(store, req.productId, req.color, req.size) + retSame;
      if (avail < req.qty) {
        return { ok: false, error: `Exchange ke liye sirf ${avail} pcs available hain (${p.name} ${req.color}/${req.size}).` };
      }
    }

    const returnedTotal = round2(validatedRet.reduce((s, it) => s + it.price * it.qty, 0));
    const exchangeTotal = round2(validatedEx.reduce((s, it) => s + it.price * it.qty, 0));
    // netDiff < 0 => shop refunds / adjusts credit; netDiff > 0 => customer pays extra / adds due
    const netDiff = round2(exchangeTotal - returnedTotal);

    const before = billSnapshot(o);
    const user = getUsername(store, payload.updatedBy);
    const reason = String(payload.reason || (type === "EXCHANGE" ? "Size/Item Exchange" : "Customer Return")).trim();
    const refundMode = String(payload.refundMode || "Cash");
    const retId = makeId(type === "EXCHANGE" ? "EXC" : "RET");
    const nowIso = new Date().toISOString();
    const finalIdem = idemKey || `${type}:${billId}:${retId}:${retSig}:${exSig}`;

    // 1) Restore returned exact variants
    validatedRet.forEach((it, idx) => {
      inv.adjustVariantStock(store, {
        productId: it.productId,
        color: it.color,
        size: it.size,
        delta: it.qty,
        type: type === "EXCHANGE" ? "Exchange" : "Return",
        reason: `${type} ${retId} (Bill ${billId}): ${reason}`,
        refType: type === "EXCHANGE" ? "BILL_EXCHANGE" : "BILL_RETURN",
        refId: retId,
        idempotencyKey: `RET_IN:${finalIdem}:${idx}:${it.productId}:${it.color}:${it.size}`,
        updatedBy: user
      });
    });

    // 2) Deduct exchange replacement exact variants
    validatedEx.forEach((it, idx) => {
      inv.adjustVariantStock(store, {
        productId: it.productId,
        color: it.color,
        size: it.size,
        delta: -it.qty,
        preventNegative: true,
        type: "Exchange",
        reason: `Exchange Out ${retId} (Bill ${billId}): ${reason}`,
        refType: "BILL_EXCHANGE",
        refId: retId,
        idempotencyKey: `EXC_OUT:${finalIdem}:${idx}:${it.productId}:${it.color}:${it.size}`,
        updatedBy: user
      });
    });

    // 3) Reconcile Payment & Customer Khata accurately
    const curDue = round2(o.dueAmount != null ? o.dueAmount : (o.paymentStatus === "Udhaar" ? o.total : 0));
    const curPaid = round2(o.paidAmount != null ? o.paidAmount : Math.max(0, o.total - curDue));
    let dueAdjusted = 0;
    let refundCash = 0;
    let extraCollected = 0;
    let extraDueAdded = 0;

    let party = (o.partyId && store.parties.find(p => p && p.id === o.partyId)) ||
      (o.phone && o.phone !== "-" ? store.parties.find(p => p && p.type === "Customer" && normPhone(p.phone) === normPhone(o.phone)) : null);

    if (netDiff < 0) {
      const creditAvail = Math.abs(netDiff);
      if (refundMode === "Khata Credit") {
        if (!party) {
          party = findOrCreateParty(store, { name: o.customerName, phone: o.phone === "-" ? "" : o.phone, type: "Customer" });
          if (party) o.partyId = party.id;
        }
        dueAdjusted = Math.min(curDue, creditAvail);
        o.dueAmount = Math.max(0, round2(curDue - dueAdjusted));
        if (party) {
          party.balance = round2((Number(party.balance) || 0) - creditAvail);
          logKhataTransaction(store, {
            idempotencyKey: `KHATA_RET_${finalIdem}`,
            date: nowIso,
            partyId: party.id, partyName: party.name, partyType: party.type,
            type: `${type} Credit`, debit: 0, credit: creditAvail,
            balanceDelta: -creditAvail, balanceAfter: party.balance,
            refType: type, refId: retId, mode: "Khata Credit",
            note: `${type} against ${billId}: ${reason}`, updatedBy: user
          });
        }
      } else {
        // First reduce any unpaid due on this bill; refund only the remaining amount!
        dueAdjusted = Math.min(curDue, creditAvail);
        refundCash = round2(creditAvail - dueAdjusted);
        o.dueAmount = Math.max(0, round2(curDue - dueAdjusted));
        if (dueAdjusted > 0 && party) {
          party.balance = round2((Number(party.balance) || 0) - dueAdjusted);
          logKhataTransaction(store, {
            idempotencyKey: `KHATA_RET_DUE_${finalIdem}`,
            date: nowIso,
            partyId: party.id, partyName: party.name, partyType: party.type,
            type: `${type} Due Adjusted`, debit: 0, credit: dueAdjusted,
            balanceDelta: -dueAdjusted, balanceAfter: party.balance,
            refType: type, refId: retId, mode: refundMode,
            note: `Reduced due ₹${dueAdjusted} on ${billId}`, updatedBy: user
          });
        }
        if (refundCash > 0) {
          logPayment(store, {
            idempotencyKey: `PAY_RET_REF_${finalIdem}`,
            date: nowIso,
            direction: "OUT",
            partyId: party ? party.id : "",
            partyType: "Customer",
            partyName: o.customerName,
            refType: type,
            refId: retId,
            amount: refundCash,
            mode: refundMode,
            status: "Refunded",
            note: `Refund for ${billId} (${retId}): ${reason}`,
            updatedBy: user
          });
          o.paidAmount = Math.max(0, round2(curPaid - refundCash));
        }
      }
    } else if (netDiff > 0) {
      const payNow = payload.extraPaid != null && payload.extraPaid !== ""
        ? Math.max(0, Math.min(netDiff, round2(payload.extraPaid)))
        : (refundMode === "Udhaar (Credit)" || refundMode === "Khata Credit" ? 0 : netDiff);
      extraCollected = payNow;
      extraDueAdded = Math.max(0, round2(netDiff - payNow));
      if (extraCollected > 0) {
        logPayment(store, {
          idempotencyKey: `PAY_EXC_IN_${finalIdem}`,
          date: nowIso,
          direction: "IN",
          partyId: party ? party.id : "",
          partyType: "Customer",
          partyName: o.customerName,
          refType: "EXCHANGE",
          refId: retId,
          amount: extraCollected,
          mode: refundMode === "Udhaar (Credit)" || refundMode === "Khata Credit" ? "Cash" : refundMode,
          status: "Verified",
          note: `Exchange extra collected for ${billId} (${retId})`,
          updatedBy: user
        });
        o.paidAmount = round2(curPaid + extraCollected);
      }
      if (extraDueAdded > 0) {
        if (!party) {
          party = findOrCreateParty(store, { name: o.customerName, phone: o.phone === "-" ? "" : o.phone, type: "Customer" });
          if (party) o.partyId = party.id;
        }
        o.dueAmount = round2(curDue + extraDueAdded);
        if (party) {
          party.balance = round2((Number(party.balance) || 0) + extraDueAdded);
          logKhataTransaction(store, {
            idempotencyKey: `KHATA_EXC_DUE_${finalIdem}`,
            date: nowIso,
            partyId: party.id, partyName: party.name, partyType: party.type,
            type: "Exchange Due", debit: extraDueAdded, credit: 0,
            balanceDelta: extraDueAdded, balanceAfter: party.balance,
            refType: "EXCHANGE", refId: retId, mode: refundMode,
            note: `Extra due ₹${extraDueAdded} for exchange ${retId} on ${billId}`, updatedBy: user
          });
        }
      }
    }

    // Update bill payment status cleanly
    const finalDue = round2(o.dueAmount || 0);
    const finalPaid = round2(o.paidAmount || 0);
    if (finalDue === 0 && finalPaid === 0 && returnedTotal >= Number(o.total || 0) && type === "RETURN") {
      o.paymentStatus = "Refunded";
    } else if (finalDue === 0) {
      o.paymentStatus = "Paid";
    } else if (finalPaid === 0) {
      o.paymentStatus = "Udhaar";
    } else {
      o.paymentStatus = "Partial";
    }

    // Mark bill as Returned if all items fully returned
    if (type === "RETURN") {
      const tempRet = { id: retId, billId, returnedItems: validatedRet };
      store.returns.unshift(tempRet);
      const remainAll = getReturnableItems(store, billId).reduce((s, x) => s + x.returnableQty, 0);
      store.returns.shift();
      if (remainAll === 0) o.status = "Returned";
      else o.hasPartialReturn = true;
    } else {
      o.hasExchange = true;
    }
    o.updatedAt = nowIso;

    const rec = {
      id: retId,
      idempotencyKey: finalIdem,
      billId,
      date: nowIso,
      type,
      customerName: o.customerName,
      phone: o.phone,
      returnedItems: validatedRet,
      exchangeItems: validatedEx,
      returnedTotal,
      exchangeTotal,
      netDiff,
      dueAdjusted,
      refundCash,
      extraCollected,
      extraDueAdded,
      refundMode,
      reason,
      updatedBy: user
    };
    store.returns.unshift(rec);

    logBillHistory(store, {
      billId,
      action: type,
      reason: `${retId}: ${reason} (Ret ₹${returnedTotal}${type === "EXCHANGE" ? `, Exc ₹${exchangeTotal}` : ""})`,
      before,
      after: billSnapshot(o),
      updatedBy: user
    });

    addAuditSafe(store, user, `${type} ${retId} on Bill ${billId} (Net ₹${netDiff})`);
    return { ok: true, record: rec, order: o };
  }

  // Normalized projections for IndexedDB v2 `bills` and `billItems` stores
  function getBillProjections(store) {
    ensureBillingArrays(store);
    const bills = [];
    const billItems = [];
    store.orders.forEach(o => {
      if (!o || !o.id) return;
      const isPos = o.channel === "POS" || o.source === "POS";
      const due = round2(o.dueAmount != null ? o.dueAmount : (o.paymentStatus === "Udhaar" ? o.total : 0));
      const paid = round2(o.paidAmount != null ? o.paidAmount : (o.paymentStatus === "Refunded" ? 0 : Math.max(0, Number(o.total || 0) - due)));
      bills.push({
        id: o.id,
        date: o.date,
        channel: o.channel || (isPos ? "POS" : (o.orderType === "Wholesale" ? "B2B" : "ONLINE")),
        customerName: o.customerName || "",
        phone: o.phone || "",
        partyId: o.partyId || "",
        subtotal: round2(o.subtotal),
        discount: round2(o.discount),
        gstTotal: round2(o.gstTotal),
        total: round2(o.total),
        paidAmount: paid,
        dueAmount: due,
        paymentMode: o.paymentMode || "",
        paymentStatus: o.paymentStatus || "",
        status: o.status || "",
        editCount: Number(o.editCount) || 0,
        reversalCompleted: Boolean(o.reversalCompleted)
      });
      (o.items || []).forEach((it, idx) => {
        billItems.push({
          id: `${o.id}::${idx}`,
          billId: o.id,
          productId: it.productId || "",
          sku: it.sku || it.productId || "",
          name: it.name || "",
          color: normColor(it.color),
          size: normSize(it.size),
          qty: Number(it.qty) || 0,
          price: Number(it.price) || 0,
          costPrice: Number(it.costPrice) || 0,
          gst: Number(it.gst) || 5,
          lineTotal: round2((Number(it.price) || 0) * (Number(it.qty) || 0))
        });
      });
    });
    return { bills, billItems };
  }

  global.MB_SERVICES = global.MB_SERVICES || {};
  global.MB_SERVICES.billing = {
    round2, makeId, normPhone,
    ensureBillingArrays, generateBillId,
    computeBillPaymentState, findOrCreateParty,
    logPayment, logKhataTransaction, logBillHistory,
    createPosBill, recordBillPayment, editPosBill, cancelBillWithReversal,
    getReturnableItems, processReturnOrExchange,
    getBillProjections
  };
})(window);
