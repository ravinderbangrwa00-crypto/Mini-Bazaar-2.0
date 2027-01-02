/* ============================================================================
 * फाइल का नाम: उधार-और-बकाया-पैसों-का-हिसाब-रखना.js
 * पुराना नाम: services/khata-service.js
 * मॉड्यूल रजिस्ट्रेशन: window.MB_SERVICES.khata
 * मुख्य काम: यूनिफाइड खाता लेजर (Customer/Retailer/Supplier), ओपनिंग बैलेंस, क्रेडिट लिमिट जाँच, मैनुअल एंट्री, रिवर्सल, रिकंसिलिएशन, एजिंग और स्टेटमेंट प्रिंट/CSV।
 * संबंधित मॉड्यूल: People Service, Orders Service, Billing Service, Purchase Service, Khata UI
 * बजट: ₹0 (100% Free • Vanilla JS • Offline PWA • GitHub Pages Safe)
 * ========================================================================== */
/* ============================================================================
 * MINI BAZAAR — Modular Service: services/khata-service.js
 * Phase 3 (100% Free • Vanilla JS • GitHub Pages Safe)
 * Single source of truth for Customer, Retailer (B2B) & Supplier Khata:
 * Opening Balance (immutable), Payment Mode entries, Non-destructive Reversal,
 * One-time safe Retailer legacy migration, Credit Limit check, Aging buckets,
 * Reconciliation, Supplier Return (Debit Note), Printable PDF & WhatsApp links.
 *
 * SIGN CONVENTION (matches existing calcMetrics & renderOwnerKhata):
 *   Customer / Retailer:  +balance = Lena Hai (they owe shop)
 *   Supplier:             -balance = Dena Hai (shop owes supplier)
 * ========================================================================== */
(function (global) {
  "use strict";

  const CASH_MODES = new Set(["Cash", "UPI", "Bank", "Card"]);

  function round2(n) {
    return Math.round((Number(n) || 0) * 100) / 100;
  }

  function makeId(prefix) {
    return (prefix || "KHT") + "_" + Date.now().toString(36).toUpperCase() + "_" + Math.random().toString(36).slice(2, 6).toUpperCase();
  }

  function escHtml(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
  }

  function ensureKhataArrays(store) {
    if (!store) return;
    ["parties", "khataTransactions", "payments", "orders", "purchases", "returns", "retailers", "customers", "auditLogs"].forEach(k => {
      if (!Array.isArray(store[k])) store[k] = [];
    });
    store.meta = store.meta || {};
  }

  function getPeople() { return global.MB_SERVICES && global.MB_SERVICES.people; }
  function getBilling() { return global.MB_SERVICES && global.MB_SERVICES.billing; }
  function getInv() { return global.MB_SERVICES && global.MB_SERVICES.inventory; }

  function getUsername(store, fallback) {
    return fallback || (store && store.auth && store.auth.username) || "OWNER";
  }

  function addAuditSafe(store, user, msg) {
    if (!store) return;
    store.auditLogs = Array.isArray(store.auditLogs) ? store.auditLogs : [];
    store.auditLogs.unshift({ id: makeId("AUD"), time: new Date().toISOString(), user: user || getUsername(store), action: String(msg || "").slice(0, 300) });
    if (store.auditLogs.length > 500) store.auditLogs.length = 500;
  }

  function savePreV3Snapshot(store) {
    try {
      const snap = JSON.stringify({ takenAt: new Date().toISOString(), parties: store.parties, retailers: store.retailers, khataTransactions: store.khataTransactions });
      localStorage.setItem("mb_pre_v3_link_backup", snap.slice(0, 900000));
    } catch (_) {}
  }

  // Immutable once-per-party Opening Balance entry
  function setOpeningBalance(store, partyId, signedAmount, date, note, updatedBy) {
    ensureKhataArrays(store);
    const pt = store.parties.find(p => p && p.id === partyId);
    if (!pt) return { ok: false, error: "Party not found." };
    const idem = `KHATA_OPEN:${pt.id}`;
    if (store.khataTransactions.some(t => t && t.idempotencyKey === idem)) {
      return { ok: false, duplicate: true, error: "Opening Balance pehle hi set ho chuka hai; badlav ke liye Adjustment/Reversal entry daalein." };
    }
    const amt = round2(signedAmount);
    if (!Number.isFinite(amt) || amt === 0) return { ok: false, error: "Opening Balance non-zero hona chahiye." };

    const dt = date || new Date().toISOString();
    pt.openingBalance = amt;
    pt.openingDate = dt;
    pt.balance = round2((Number(pt.balance) || 0) + amt);

    const bil = getBilling();
    const rec = {
      id: makeId("KHT"),
      idempotencyKey: idem,
      date: dt,
      partyId: pt.id, partyName: pt.name, partyType: pt.type,
      type: "Opening Balance",
      debit: amt > 0 ? amt : 0,
      credit: amt < 0 ? Math.abs(amt) : 0,
      balanceDelta: amt,
      balanceAfter: pt.balance,
      refType: "OPENING",
      refId: pt.id,
      mode: "Opening",
      note: String(note || "Opening Balance"),
      updatedBy: getUsername(store, updatedBy)
    };
    if (bil && bil.logKhataTransaction) bil.logKhataTransaction(store, rec);
    else store.khataTransactions.unshift(rec);

    addAuditSafe(store, getUsername(store, updatedBy), `Opening Balance ₹${amt} set for ${pt.name}`);
    return { ok: true, party: pt, transaction: rec };
  }

  // One-time safe migration: links every Retailer to a partyId and migrates legacy
  // amountPaid / advancePayment / refundTotal + unpaid B2B orders into khataTransactions
  function migrateRetailersToUnifiedKhata(store) {
    ensureKhataArrays(store);
    const people = getPeople();
    if (!people) return { ok: false, reason: "people-service unavailable" };

    if (store.meta.retailerKhataMigratedAt) {
      return { ok: true, skipped: true, reason: "Already migrated" };
    }

    savePreV3Snapshot(store);
    let migrated = 0;

    store.retailers.forEach(ret => {
      if (!ret || !ret.id) return;
      const pt = people.ensurePartyForRetailer(store, ret);
      if (!pt) return;

      const idem = `RET_MIGRATE:${ret.id}`;
      if (store.khataTransactions.some(t => t && t.idempotencyKey === idem)) return;

      const ph = people.normPhone(ret.phone);
      const myOrds = store.orders.filter(o =>
        o && o.orderType === "Wholesale" && o.status !== "Cancelled" && o.status !== "Returned" &&
        (o.retailerId === ret.id || (ph && people.normPhone(o.phone) === ph))
      );
      const totalPurch = round2(myOrds.reduce((s, o) => s + (Number(o.total) || 0), 0));
      const paid = round2(ret.amountPaid || 0);
      const adv = round2(ret.advancePayment || 0);
      const ref = round2(ret.refundTotal || 0);
      const legacyDue = round2(totalPurch - paid - adv - ref); // positive => Lena Hai, negative => Advance

      if (legacyDue !== 0 || (pt.openingBalance === 0 && (totalPurch > 0 || paid > 0))) {
        pt.openingBalance = legacyDue;
        pt.balance = round2((Number(pt.balance) || 0) + legacyDue);
        store.khataTransactions.unshift({
          id: makeId("KHT"),
          idempotencyKey: idem,
          date: new Date().toISOString(),
          partyId: pt.id, partyName: pt.name, partyType: "Retailer",
          type: "Legacy Opening Sync",
          debit: legacyDue > 0 ? legacyDue : 0,
          credit: legacyDue < 0 ? Math.abs(legacyDue) : 0,
          balanceDelta: legacyDue,
          balanceAfter: pt.balance,
          refType: "RET_MIGRATE",
          refId: ret.id,
          mode: "Opening",
          note: `Migrated from legacy Retailer fields (B2B ₹${totalPurch} − Paid ₹${paid} − Adv ₹${adv} − Ref ₹${ref})`,
          updatedBy: "SYSTEM_V3"
        });
        migrated++;
      }
      ret.khataSyncedV3 = true;
    });

    people.linkAllPeople(store);
    store.meta.retailerKhataMigratedAt = new Date().toISOString();
    return { ok: true, migrated };
  }

  function getRetailerLiveKhata(store, ret) {
    ensureKhataArrays(store);
    const people = getPeople();
    const ph = people ? people.normPhone(ret.phone) : String(ret.phone || "").replace(/\D/g, "").slice(-10);
    const pt = ret.partyId
      ? store.parties.find(p => p && p.id === ret.partyId)
      : store.parties.find(p => p && p.type === "Retailer" && people && people.normPhone(p.phone) === ph);

    const myOrds = store.orders.filter(o =>
      o && o.orderType === "Wholesale" && o.status !== "Cancelled" && o.status !== "Returned" &&
      (o.retailerId === ret.id || (ph && String(o.phone || "").replace(/\D/g, "").slice(-10) === ph))
    );
    const totalPurch = round2(myOrds.reduce((s, o) => s + (Number(o.total) || 0), 0));
    const limit = Number(ret.creditLimit || (pt && pt.creditLimit) || 0);
    const txs = pt ? store.khataTransactions.filter(t => t && t.partyId === pt.id).sort((a, b) => new Date(b.date) - new Date(a.date)) : [];

    // Use unified party.balance when linked; fallback to legacy calculation only before migration
    const balance = pt ? round2(pt.balance || 0) : round2(totalPurch - (Number(ret.amountPaid) || 0) - (Number(ret.advancePayment) || 0) - (Number(ret.refundTotal) || 0));
    const outstanding = Math.max(0, balance);
    const advance = balance < 0 ? Math.abs(balance) : 0;
    const paidFromTx = pt ? round2(txs.filter(t => t.type === "Payment Received" || t.type === "Bill Payment" || t.type === "Manual Payment In").reduce((s, t) => s + (Number(t.credit) || 0), 0)) : round2(ret.amountPaid || 0);
    const paid = round2(Math.max(paidFromTx, Number(ret.amountPaid || 0)));

    return {
      partyId: pt ? pt.id : "",
      party: pt || null,
      totalPurch,
      paid,
      advance,
      refund: round2(ret.refundTotal || 0),
      balance,
      outstanding,
      limit,
      available: Math.max(0, round2(limit - outstanding)),
      usedPct: limit > 0 ? Math.min(100, Math.round((outstanding / limit) * 100)) : 0,
      txs
    };
  }

  function checkCreditLimit(store, ret, newOrderTotal) {
    const kh = getRetailerLiveKhata(store, ret);
    const total = Math.max(0, round2(newOrderTotal));
    const projectedDue = round2(kh.balance + total);
    if (kh.limit <= 0) {
      return { allowed: true, limit: 0, currentDue: kh.outstanding, projectedDue: Math.max(0, projectedDue), available: 0, reason: "No credit limit set" };
    }
    const allowed = projectedDue <= kh.limit;
    return {
      allowed,
      limit: kh.limit,
      currentDue: kh.outstanding,
      projectedDue: Math.max(0, projectedDue),
      available: Math.max(0, round2(kh.limit - kh.outstanding)),
      reason: allowed ? "Within credit limit" : `Credit limit exceeded (Limit ₹${kh.limit}, Current Due ₹${kh.outstanding}, New Order ₹${total}, Projected ₹${projectedDue})`
    };
  }

  // Record Manual Khata Transaction with Payment Mode, optional Ref/UTR, Date & idempotencyKey
  function recordManualEntry(store, payload) {
    ensureKhataArrays(store);
    const bil = getBilling();
    const pt = store.parties.find(p => p && p.id === payload.partyId);
    if (!pt) return { ok: false, error: "Party not found." };

    const amt = round2(Math.abs(Number(payload.amount) || 0));
    if (!Number.isFinite(amt) || amt <= 0) return { ok: false, error: "Amount ₹1 ya usse zyada daalein." };

    const kind = String(payload.kind || "PAYMENT_IN").toUpperCase();
    // PAYMENT_IN   (Customer/Retailer pays shop) => delta = -amt, payment IN
    // UDHAAR_OUT   (Customer/Retailer takes udhaar/bill) => delta = +amt (non-cash)
    // SUPPLIER_PAY (Shop pays Supplier) => delta = +amt (reduces negative Dena Hai), payment OUT
    // SUPPLIER_BILL(Shop owes Supplier more) => delta = -amt (non-cash)
    // CREDIT_ADJ   (Non-cash credit toward party) => delta = -amt
    // DEBIT_ADJ    (Non-cash debit toward party) => delta = +amt
    let delta = 0, debit = 0, credit = 0, txType = "Entry", payDir = null;
    if (kind === "PAYMENT_IN") { delta = -amt; credit = amt; txType = "Payment Received"; payDir = "IN"; }
    else if (kind === "UDHAAR_OUT") { delta = amt; debit = amt; txType = "Udhaar Given"; }
    else if (kind === "SUPPLIER_PAY") { delta = amt; debit = amt; txType = "Supplier Payment"; payDir = "OUT"; }
    else if (kind === "SUPPLIER_BILL") { delta = -amt; credit = amt; txType = "Supplier Bill Due"; }
    else if (kind === "CREDIT_ADJ") { delta = -amt; credit = amt; txType = "Credit Adjustment"; }
    else if (kind === "DEBIT_ADJ") { delta = amt; debit = amt; txType = "Debit Adjustment"; }
    else return { ok: false, error: "Unknown transaction kind: " + kind };

    const mode = String(payload.mode || (payDir ? "Cash" : "Credit Adj"));
    const idem = payload.idempotencyKey ? String(payload.idempotencyKey) : "";
    if (idem && store.khataTransactions.some(t => t && t.idempotencyKey === idem)) {
      return { ok: false, duplicate: true, error: "Duplicate Khata entry blocked." };
    }

    const finalIdem = idem || `KHATA_MAN:${makeId("REQ")}`;
    const dt = payload.date || new Date().toISOString();
    const user = getUsername(store, payload.updatedBy);
    const note = String(payload.note || txType).trim().slice(0, 260);
    const refNo = String(payload.refNo || "").trim().slice(0, 60);

    pt.balance = round2((Number(pt.balance) || 0) + delta);
    pt.updatedAt = new Date().toISOString();

    // Keep linked Retailer legacy amountPaid roughly updated for read-only displays
    if (pt.type === "Retailer" && kind === "PAYMENT_IN") {
      const ret = store.retailers.find(r => r && (r.id === pt.linkedEntityId || r.partyId === pt.id));
      if (ret) ret.amountPaid = round2((Number(ret.amountPaid) || 0) + amt);
    }

    const rec = {
      id: makeId("KHT"),
      idempotencyKey: finalIdem,
      date: dt,
      partyId: pt.id, partyName: pt.name, partyType: pt.type,
      type: txType,
      debit, credit,
      balanceDelta: delta,
      balanceAfter: pt.balance,
      refType: "MANUAL_KHATA",
      refId: refNo || pt.id,
      mode,
      note: refNo ? `${note} (Ref: ${refNo})` : note,
      updatedBy: user
    };
    store.khataTransactions.unshift(rec);

    // Record real money movement in store.payments[] ONLY for Cash/UPI/Bank/Card
    if (payDir && CASH_MODES.has(mode) && bil && bil.logPayment) {
      bil.logPayment(store, {
        idempotencyKey: `PAY_${finalIdem}`,
        date: dt,
        direction: payDir,
        partyId: pt.id,
        partyType: pt.type,
        partyName: pt.name,
        refType: "KHATA_PAYMENT",
        refId: refNo || rec.id,
        amount: amt,
        mode,
        status: payDir === "IN" ? "Verified" : "Paid",
        note: rec.note,
        updatedBy: user
      });
    }

    addAuditSafe(store, user, `Khata ${txType}: ${pt.name} ₹${amt} (${mode}) => Bal ₹${pt.balance}`);
    return { ok: true, party: pt, transaction: rec };
  }

  // Non-destructive Entry Reversal (never deletes ledger row!)
  function reverseEntry(store, txId, reason, updatedBy) {
    ensureKhataArrays(store);
    const bil = getBilling();
    const orig = store.khataTransactions.find(t => t && t.id === txId);
    if (!orig) return { ok: false, error: "Transaction not found." };
    if (orig.reversed || orig.type === "Entry Reversal") {
      return { ok: false, duplicate: true, error: "Ye entry pehle hi reverse ho chuki hai ya reversal entry hai." };
    }
    const idem = `KHATA_REV:${orig.id}`;
    if (store.khataTransactions.some(t => t && t.idempotencyKey === idem)) {
      return { ok: false, duplicate: true, error: "Duplicate reversal blocked." };
    }
    const pt = store.parties.find(p => p && p.id === orig.partyId);
    if (!pt) return { ok: false, error: "Linked party not found." };

    const revDelta = round2(-(Number(orig.balanceDelta) || 0));
    pt.balance = round2((Number(pt.balance) || 0) + revDelta);
    orig.reversed = true;
    orig.reversedAt = new Date().toISOString();
    orig.reversedReason = String(reason || "Reversed by Owner");

    const user = getUsername(store, updatedBy);
    const revRec = {
      id: makeId("KHT"),
      idempotencyKey: idem,
      date: new Date().toISOString(),
      partyId: pt.id, partyName: pt.name, partyType: pt.type,
      type: "Entry Reversal",
      debit: revDelta > 0 ? revDelta : 0,
      credit: revDelta < 0 ? Math.abs(revDelta) : 0,
      balanceDelta: revDelta,
      balanceAfter: pt.balance,
      refType: "KHATA_REVERSAL",
      refId: orig.id,
      mode: orig.mode || "Reversal",
      note: `Reversed ${orig.id} (${orig.type}): ${orig.reversedReason}`,
      updatedBy: user
    };
    store.khataTransactions.unshift(revRec);

    // Opposite cash payment entry if original moved real money
    if (CASH_MODES.has(orig.mode) && bil && bil.logPayment && (orig.type === "Payment Received" || orig.type === "Supplier Payment")) {
      bil.logPayment(store, {
        idempotencyKey: `PAY_${idem}`,
        direction: orig.type === "Payment Received" ? "OUT" : "IN",
        partyId: pt.id, partyType: pt.type, partyName: pt.name,
        refType: "KHATA_REVERSAL", refId: orig.id,
        amount: Math.abs(orig.balanceDelta),
        mode: orig.mode,
        status: "Reversed",
        note: revRec.note,
        updatedBy: user
      });
    }

    addAuditSafe(store, user, `Khata reversed ${orig.id} for ${pt.name}: delta ₹${revDelta}`);
    return { ok: true, party: pt, original: orig, reversal: revRec };
  }

  // Return-to-Supplier / Debit Note (exact Colour+Size stock -qty, reduces Dena Hai!)
  function recordSupplierReturn(store, payload) {
    ensureKhataArrays(store);
    const inv = getInv();
    if (!inv || !inv.adjustVariantStock) return { ok: false, error: "Inventory service unavailable." };

    const sup = store.parties.find(p => p && p.id === payload.supplierId && p.type === "Supplier");
    if (!sup) return { ok: false, error: "Supplier not found." };

    const rawItems = (payload.items || []).filter(it => Number(it.qty) > 0);
    if (!rawItems.length) return { ok: false, error: "Kam se kam 1 item row chunein." };

    const idem = payload.idempotencyKey ? String(payload.idempotencyKey) : "";
    if (idem && store.returns.some(r => r && r.idempotencyKey === idem)) {
      return { ok: false, duplicate: true, error: "Duplicate Supplier Return blocked." };
    }

    // Validate exact variant availability before mutating
    const items = [];
    for (let i = 0; i < rawItems.length; i++) {
      const r = rawItems[i];
      const p = (store.products || []).find(x => x.id === r.productId);
      if (!p) return { ok: false, error: `Row ${i + 1}: Product not found.` };
      inv.normalizeProductVariants(p);
      const col = inv.cleanColor(r.color || p.color);
      const sz = inv.cleanSize(r.size || "Free");
      const qty = Math.floor(Number(r.qty) || 0);
      const rate = Math.max(0, round2(r.costRate != null ? r.costRate : (p.costPrice || 0)));
      const v = (p.variants || []).find(x => inv.cleanColor(x.color).toLowerCase() === col.toLowerCase() && inv.cleanSize(x.size).toLowerCase() === sz.toLowerCase());
      const avail = v ? Number(v.qty || 0) : 0;
      if (avail < qty) return { ok: false, error: `Sirf ${avail} pcs available hain for ${p.name} (${col}/${sz}).` };
      items.push({ productId: p.id, sku: p.sku || p.id, name: p.name, color: col, size: sz, qty, price: rate, lineTotal: round2(qty * rate) });
    }

    const total = round2(items.reduce((s, it) => s + it.lineTotal, 0));
    const retId = makeId("DN");
    const finalIdem = idem || `SUP_RET:${retId}`;
    const user = getUsername(store, payload.updatedBy);
    const reason = String(payload.reason || "Returned to Supplier / Debit Note").trim();
    const nowIso = new Date().toISOString();

    items.forEach((it, idx) => {
      inv.adjustVariantStock(store, {
        productId: it.productId, color: it.color, size: it.size, delta: -it.qty,
        preventNegative: true,
        type: "Return",
        reason: `Supplier Debit Note ${retId} (${sup.name}): ${reason}`,
        refType: "SUPPLIER_RETURN", refId: retId,
        idempotencyKey: `SUP_RET:${finalIdem}:${idx}:${it.productId}:${it.color}:${it.size}`,
        updatedBy: user
      });
    });

    // Reduce Dena Hai (-balance moves toward 0 by +total)
    sup.balance = round2((Number(sup.balance) || 0) + total);

    const tx = {
      id: makeId("KHT"),
      idempotencyKey: `KHATA_${finalIdem}`,
      date: nowIso,
      partyId: sup.id, partyName: sup.name, partyType: "Supplier",
      type: "Supplier Debit Note",
      debit: total, credit: 0,
      balanceDelta: total,
      balanceAfter: sup.balance,
      refType: "SUPPLIER_RETURN", refId: retId,
      mode: "Debit Note",
      note: `Returned ${items.reduce((s, i) => s + i.qty, 0)} pcs to ${sup.name}: ${reason}`,
      updatedBy: user
    };
    store.khataTransactions.unshift(tx);

    const rec = {
      id: retId, idempotencyKey: finalIdem,
      direction: "SUPPLIER_RETURN", type: "DEBIT_NOTE",
      billId: payload.purchaseId || "",
      purchaseId: payload.purchaseId || "",
      supplierId: sup.id, customerName: sup.name, phone: sup.phone || "",
      date: nowIso,
      returnedItems: items, exchangeItems: [],
      returnedTotal: total, exchangeTotal: 0, netDiff: -total,
      refundMode: "Debit Note", reason, updatedBy: user
    };
    store.returns.unshift(rec);

    addAuditSafe(store, user, `Supplier Debit Note ${retId} (${sup.name}): ₹${total}`);
    return { ok: true, record: rec, supplier: sup, transaction: tx };
  }

  function reconcilePartyBalance(store, partyId) {
    ensureKhataArrays(store);
    const pt = store.parties.find(p => p && p.id === partyId);
    if (!pt) return { ok: false, error: "Party not found." };
    const txs = store.khataTransactions.filter(t => t && t.partyId === partyId);
    const computed = round2(txs.reduce((s, t) => s + (Number(t.balanceDelta) || 0), 0));
    const stored = round2(pt.balance || 0);
    return {
      ok: true,
      partyId,
      name: pt.name,
      storedBalance: stored,
      ledgerBalance: computed,
      diff: round2(stored - computed),
      matched: Math.abs(stored - computed) < 0.01,
      txCount: txs.length
    };
  }

  function getAgingSummary(store, partyTypeFilter) {
    ensureKhataArrays(store);
    const now = Date.now();
    const buckets = { d0_7: 0, d8_30: 0, d30plus: 0, total: 0 };
    const addAmt = (amt, dateStr) => {
      const a = Math.max(0, round2(amt));
      if (a <= 0) return;
      const days = Math.max(0, Math.floor((now - new Date(dateStr || now).getTime()) / 86400000));
      if (days <= 7) buckets.d0_7 = round2(buckets.d0_7 + a);
      else if (days <= 30) buckets.d8_30 = round2(buckets.d8_30 + a);
      else buckets.d30plus = round2(buckets.d30plus + a);
      buckets.total = round2(buckets.total + a);
    };
    if (!partyTypeFilter || partyTypeFilter === "Customer" || partyTypeFilter === "Retailer") {
      store.orders.forEach(o => {
        if (!o || o.status === "Cancelled" || o.status === "Returned") return;
        const isB2B = o.orderType === "Wholesale" || o.channel === "B2B";
        if (partyTypeFilter === "Retailer" && !isB2B) return;
        if (partyTypeFilter === "Customer" && isB2B) return;
        const ordSvc = global.MB_SERVICES && global.MB_SERVICES.orders;
        const due = ordSvc && ordSvc.getEffectivePaymentState
          ? ordSvc.getEffectivePaymentState(o).due
          : Number(o.dueAmount != null ? o.dueAmount : (o.paymentStatus === "Udhaar" ? o.total : 0));
        if (due > 0) addAmt(due, o.date);
      });
    }
    if (!partyTypeFilter || partyTypeFilter === "Supplier") {
      store.purchases.forEach(pu => {
        if (!pu) return;
        const due = Number(pu.dueAmount != null ? pu.dueAmount : Math.max(0, (Number(pu.amount) || 0) - (Number(pu.paid) || 0)));
        if (due > 0) addAmt(due, pu.date || pu.createdAt);
      });
    }
    return buckets;
  }

  function buildStatementHtml(store, partyId, fromDate, toDate) {
    ensureKhataArrays(store);
    const pt = store.parties.find(p => p && p.id === partyId);
    if (!pt) return "";
    const shop = (store.settings && store.settings.shopName) || "Mini Bazaar / Ravinder Garments";
    const txs = store.khataTransactions
      .filter(t => t && t.partyId === partyId)
      .filter(t => {
        const d = (t.date || "").slice(0, 10);
        if (fromDate && d < fromDate) return false;
        if (toDate && d > toDate) return false;
        return true;
      })
      .sort((a, b) => new Date(a.date) - new Date(b.date));

    const balLabel = pt.type === "Supplier"
      ? (pt.balance < 0 ? `−₹${Math.abs(round2(pt.balance))} (Dena Hai)` : `₹${round2(pt.balance)} (Advance/Settled)`)
      : (pt.balance > 0 ? `+₹${round2(pt.balance)} (Lena Hai)` : `₹${round2(pt.balance)} (Advance/Settled)`);

    return `
      <div style="font-family:Arial,sans-serif;max-width:780px;margin:0 auto;border:1px solid #333;padding:20px;color:#111">
        <div style="display:flex;justify-content:space-between;border-bottom:2px solid #111;padding-bottom:10px;margin-bottom:12px">
          <div><h2 style="margin:0">${escHtml(shop)}</h2><div style="font-size:12px">KHATA ACCOUNT STATEMENT</div></div>
          <div style="text-align:right;font-size:12px">
            <strong>Party:</strong> ${escHtml(pt.name)} (${escHtml(pt.type)})<br>
            <strong>Phone:</strong> ${escHtml(pt.phone || "-")}${pt.gstin ? ` • <strong>GST:</strong> ${escHtml(pt.gstin)}` : ""}<br>
            <strong>Printed:</strong> ${new Date().toLocaleString("en-IN")}
          </div>
        </div>
        <div style="margin-bottom:10px;font-size:13px">
          <strong>Current Balance:</strong> ${escHtml(balLabel)} ${fromDate || toDate ? `• Period: ${escHtml(fromDate || "Start")} to ${escHtml(toDate || "Today")}` : ""}
        </div>
        <table style="width:100%;border-collapse:collapse;font-size:12px">
          <tr style="background:#f3f4f6">
            <th style="border:1px solid #999;padding:6px">Date</th>
            <th style="border:1px solid #999;padding:6px;text-align:left">Type / Note</th>
            <th style="border:1px solid #999;padding:6px">Mode</th>
            <th style="border:1px solid #999;padding:6px;text-align:right">Debit</th>
            <th style="border:1px solid #999;padding:6px;text-align:right">Credit</th>
            <th style="border:1px solid #999;padding:6px;text-align:right">Balance</th>
          </tr>
          ${txs.length ? txs.map(t => `<tr>
            <td style="border:1px solid #999;padding:6px;text-align:center">${new Date(t.date).toLocaleDateString("en-IN")}</td>
            <td style="border:1px solid #999;padding:6px"><strong>${escHtml(t.type)}</strong>${t.reversed ? " <em>(REVERSED)</em>" : ""}<br><small>${escHtml(t.note || "")}</small></td>
            <td style="border:1px solid #999;padding:6px;text-align:center">${escHtml(t.mode || "-")}</td>
            <td style="border:1px solid #999;padding:6px;text-align:right">${t.debit > 0 ? "₹" + round2(t.debit) : "-"}</td>
            <td style="border:1px solid #999;padding:6px;text-align:right">${t.credit > 0 ? "₹" + round2(t.credit) : "-"}</td>
            <td style="border:1px solid #999;padding:6px;text-align:right"><strong>₹${round2(t.balanceAfter)}</strong></td>
          </tr>`).join("") : `<tr><td colspan="6" style="border:1px solid #999;padding:12px;text-align:center">No transactions in selected period.</td></tr>`}
        </table>
      </div>`;
  }

  function buildStatementCSV(store, partyId, fromDate, toDate) {
    const csvCell = v => { const s = String(v == null ? "" : v).replace(/"/g, '""'); return /[",\n\r]/.test(s) ? `"${s}"` : s; };
    const rows = [["Date", "Party", "PartyType", "Type", "Mode", "Debit", "Credit", "BalanceDelta", "BalanceAfter", "RefID", "Note", "Reversed"].join(",")];
    (store.khataTransactions || [])
      .filter(t => !partyId || t.partyId === partyId)
      .filter(t => {
        const d = (t.date || "").slice(0, 10);
        if (fromDate && d < fromDate) return false;
        if (toDate && d > toDate) return false;
        return true;
      })
      .forEach(t => rows.push([t.date, t.partyName, t.partyType, t.type, t.mode, t.debit, t.credit, t.balanceDelta, t.balanceAfter, t.refId, t.note, t.reversed ? "YES" : "NO"].map(csvCell).join(",")));
    return rows.join("\n");
  }

  function buildWhatsAppReminderUrl(store, pt) {
    const ph = String((pt && pt.phone) || "").replace(/\D/g, "").slice(-10);
    if (ph.length !== 10) return "";
    const shop = (store.settings && store.settings.shopName) || "Mini Bazaar";
    const amt = Math.abs(round2(pt.balance || 0));
    const msg = pt.type === "Supplier"
      ? `Namaste ${pt.name} ji! ${shop} account balance update: ₹${amt} ${pt.balance < 0 ? "payable (dena hai)" : "advance"}.`
      : `Namaste ${pt.name} ji! ${shop} ka ₹${amt} balance ${pt.balance > 0 ? "pending hai. Kripya jaldi clear kar dein." : "advance/settled hai."} Shukriya!`;
    return `https://wa.me/91${ph}?text=${encodeURIComponent(msg)}`;
  }

  global.MB_SERVICES = global.MB_SERVICES || {};
  global.MB_SERVICES.khata = {
    ensureKhataArrays, setOpeningBalance, migrateRetailersToUnifiedKhata,
    getRetailerLiveKhata, checkCreditLimit,
    recordManualEntry, reverseEntry, recordSupplierReturn,
    reconcilePartyBalance, getAgingSummary,
    buildStatementHtml, buildStatementCSV, buildWhatsAppReminderUrl
  };
})(window);
