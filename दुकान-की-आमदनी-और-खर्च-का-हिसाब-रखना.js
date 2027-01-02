/* ============================================================================
 * फाइल का नाम: दुकान-की-आमदनी-और-खर्च-का-हिसाब-रखना.js
 * पुराना नाम: services/finance-service.js
 * मॉड्यूल रजिस्ट्रेशन: window.MB_SERVICES.finance
 * मुख्य काम: Daily Cashbook (Opening, Carry-forward, Closing), Cash/UPI/Bank/Card/COD/Udhaar बकेट, मैनुअल कैश रिवर्सल, खर्च श्रेणियाँ, Atomic रसीद सेविंग, प्रॉफिट और GST रिकॉर्ड।
 * संबंधित मॉड्यूल: Database Service, Billing Service, Orders Service, Cashbook UI, Reports UI
 * बजट: ₹0 (100% Free • Vanilla JS • Offline PWA • GitHub Pages Safe)
 * ========================================================================== */
/* ============================================================================
 * MINI BAZAAR — Modular Service: services/finance-service.js
 * Phase 4 (100% Free • ₹0/Month • Vanilla JS • GitHub Pages Safe)
 * Single-source-of-truth Daily Cashbook (Opening, Carry-Forward, Cash In/Out,
 * Drawer Cash vs UPI/Bank/Card, Closing), Expense Categories & IDB Receipt
 * Compression/Storage, Date-wise Sales / Estimated Profit / GST Slab Reports.
 * ========================================================================== */
(function (global) {
  "use strict";

  const DEFAULT_EXP_CATS = [
    "Shop Rent",
    "Electricity",
    "Staff Salary",
    "Instagram Ads",
    "Carry Bags",
    "Transport / Freight",
    "Packaging",
    "Chai / Misc"
  ];
  const DEFAULT_GST_SLABS = [0, 5, 12, 18];

  function round2(n) { return Math.round((Number(n) || 0) * 100) / 100; }
  function escHtml(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m])); }
  function makeId(prefix) { return (prefix || "FIN") + "_" + Date.now().toString(36).toUpperCase() + "_" + Math.random().toString(36).slice(2, 6).toUpperCase(); }
  function todayISO() { return new Date().toISOString().slice(0, 10); }
  function getDb() { return global.MB_SERVICES && global.MB_SERVICES.db; }
  function getBil() { return global.MB_SERVICES && global.MB_SERVICES.billing; }
  function getOrd() { return global.MB_SERVICES && global.MB_SERVICES.orders; }
  function getUsername(store, fb) { return fb || (store && store.auth && store.auth.username) || "OWNER"; }

  function ensureFinanceState(store) {
    if (!store) return;
    ["payments", "expenses", "orders", "purchases", "returns", "auditLogs"].forEach(k => {
      if (!Array.isArray(store[k])) store[k] = [];
    });
    store.meta = store.meta || {};
    if (!store.meta.cashbookOpenings || typeof store.meta.cashbookOpenings !== "object") {
      store.meta.cashbookOpenings = {};
    }
    if (!Array.isArray(store.expenseCategories) || !store.expenseCategories.length) {
      store.expenseCategories = DEFAULT_EXP_CATS.slice();
    }
    store.settings = store.settings || {};
    if (!Array.isArray(store.settings.gstSlabs) || !store.settings.gstSlabs.length) {
      store.settings.gstSlabs = DEFAULT_GST_SLABS.slice();
    }
  }

  function addAuditSafe(store, user, msg) {
    store.auditLogs = Array.isArray(store.auditLogs) ? store.auditLogs : [];
    store.auditLogs.unshift({ id: makeId("AUD"), time: new Date().toISOString(), user: user || getUsername(store), action: String(msg || "").slice(0, 300) });
    if (store.auditLogs.length > 500) store.auditLogs.length = 500;
  }

  // Normalize payment mode into Cash | UPI | Bank | Card | Other
  function bucketMode(mode) {
    const m = String(mode || "Cash").trim().toLowerCase();
    if (m.includes("upi") || m.includes("gpay") || m.includes("phonepe") || m.includes("paytm") || m.includes("qr")) return "UPI";
    if (m.includes("bank") || m.includes("neft") || m.includes("rtgs") || m.includes("imps") || m.includes("cheque")) return "Bank";
    if (m.includes("card") || m.includes("pos")) return "Card";
    if (m.includes("cod") || m.includes("cash on delivery")) return "COD";
    if (m.includes("udhaar") || m.includes("credit")) return "Udhaar";
    if (m.includes("cash") || m === "") return "Cash";
    return "Other";
  }

  function classifyPayment(p) {
    const rt = String(p.refType || "").toUpperCase();
    const pt = String(p.partyType || "").toLowerCase();
    const dir = String(p.direction || "IN").toUpperCase();
    if (rt === "MANUAL_CASH_IN") return "Manual Cash In";
    if (rt === "MANUAL_CASH_OUT") return "Manual Cash Out";
    if (rt === "EXPENSE") return "Expenses";
    if (rt.includes("PURCHASE") || rt.includes("SUPPLIER") || pt === "supplier") return "Supplier Payment";
    if (rt.includes("CANCEL") || rt.includes("REFUND") || rt === "RETURN" || rt === "KHATA_REVERSAL") return dir === "OUT" ? "Refund / Reversal Out" : "Reversal In";
    if (pt === "retailer") return "Retailer Payment Collection";
    if (rt === "KHATA_PAYMENT" || rt === "MANUAL_KHATA") return dir === "IN" ? "Customer Due Collection" : "Cash Out (Party)";
    if (rt === "POS" || rt === "ORDER" || rt === "ORDER_VERIFIED" || rt === "EXCHANGE" || rt === "BILL_EDIT") {
      return dir === "IN" ? "Sales Collection" : "Refund / Reversal Out";
    }
    return dir === "IN" ? "Other Cash In" : "Other Cash Out";
  }

  // Deduplicate payments safely by id and non-empty idempotencyKey
  function getUniquePayments(store) {
    ensureFinanceState(store);
    const seenIds = new Set();
    const seenKeys = new Set();
    const out = [];
    store.payments.forEach(p => {
      if (!p || Number(p.amount) <= 0) return;
      if (p.id && seenIds.has(p.id)) return;
      if (p.idempotencyKey && seenKeys.has(p.idempotencyKey)) return;
      if (p.id) seenIds.add(p.id);
      if (p.idempotencyKey) seenKeys.add(p.idempotencyKey);
      out.push(p);
    });
    return out;
  }

  // ---------------- OPENING & CARRY-FORWARD CASHBOOK ----------------
  function setOpeningCashBalance(store, dateISO, cashAmt, digitalAmt, note) {
    ensureFinanceState(store);
    const d = String(dateISO || todayISO()).slice(0, 10);
    const cash = Math.max(0, round2(cashAmt));
    const digital = Math.max(0, round2(digitalAmt || 0));
    store.meta.cashbookOpenings[d] = {
      cash,
      digital,
      note: String(note || "Opening Balance").slice(0, 160),
      updatedAt: new Date().toISOString()
    };
    addAuditSafe(store, getUsername(store), `Cashbook opening for ${d}: Cash ₹${cash}, Digital ₹${digital}`);
    return { ok: true, date: d, opening: store.meta.cashbookOpenings[d] };
  }

  function prevDateISO(dateStr) {
    const dt = new Date(dateStr + "T00:00:00Z");
    dt.setUTCDate(dt.getUTCDate() - 1);
    return dt.toISOString().slice(0, 10);
  }

  // Compute day totals strictly for a single date without recursive carry-forward
  function computeDayMovements(store, dateISO) {
    const d = String(dateISO || todayISO()).slice(0, 10);
    const payments = getUniquePayments(store).filter(p => String(p.date || "").slice(0, 10) === d);

    const byMode = {
      Cash: { inAmt: 0, outAmt: 0 },
      UPI: { inAmt: 0, outAmt: 0 },
      Bank: { inAmt: 0, outAmt: 0 },
      Card: { inAmt: 0, outAmt: 0 },
      COD: { inAmt: 0, outAmt: 0 },
      Udhaar: { inAmt: 0, outAmt: 0 },
      Other: { inAmt: 0, outAmt: 0 }
    };
    const byCategory = {};
    let totalIn = 0, totalOut = 0;

    payments.sort((a, b) => new Date(a.date) - new Date(b.date));
    const rows = payments.map(p => {
      const amt = round2(p.amount);
      const dir = String(p.direction || "IN").toUpperCase() === "OUT" ? "OUT" : "IN";
      const mode = bucketMode(p.mode);
      const cat = classifyPayment(p);
      if (dir === "IN") {
        totalIn = round2(totalIn + amt);
        byMode[mode].inAmt = round2(byMode[mode].inAmt + amt);
      } else {
        totalOut = round2(totalOut + amt);
        byMode[mode].outAmt = round2(byMode[mode].outAmt + amt);
      }
      if (!byCategory[cat]) byCategory[cat] = { inAmt: 0, outAmt: 0, count: 0 };
      if (dir === "IN") byCategory[cat].inAmt = round2(byCategory[cat].inAmt + amt);
      else byCategory[cat].outAmt = round2(byCategory[cat].outAmt + amt);
      byCategory[cat].count++;
      return Object.assign({}, p, { modeBucket: mode, category: cat, amount: amt, direction: dir });
    });

    const cashIn = byMode.Cash.inAmt;
    const cashOut = byMode.Cash.outAmt;
    const digitalIn = round2(byMode.UPI.inAmt + byMode.Bank.inAmt + byMode.Card.inAmt + byMode.Other.inAmt);
    const digitalOut = round2(byMode.UPI.outAmt + byMode.Bank.outAmt + byMode.Card.outAmt + byMode.Other.outAmt);

    return { date: d, rows, byMode, byCategory, totalIn, totalOut, cashIn, cashOut, digitalIn, digitalOut };
  }

  // Computes Opening Balance with automatic carry-forward from latest prior recorded opening or payments
  function getEffectiveOpeningCash(store, dateISO) {
    ensureFinanceState(store);
    const target = String(dateISO || todayISO()).slice(0, 10);
    if (store.meta.cashbookOpenings[target]) {
      const o = store.meta.cashbookOpenings[target];
      return { cash: round2(o.cash), digital: round2(o.digital || 0), source: "MANUAL", fromDate: target, note: o.note || "" };
    }

    const openingDates = Object.keys(store.meta.cashbookOpenings).filter(d => d < target).sort();
    const payDates = getUniquePayments(store).map(p => String(p.date || "").slice(0, 10)).filter(d => d && d < target).sort();
    const anchorDate = openingDates.length ? openingDates[openingDates.length - 1] : (payDates.length ? payDates[0] : null);
    if (!anchorDate) {
      return { cash: 0, digital: 0, source: "ZERO_START", fromDate: target, note: "No prior opening set" };
    }

    let runCash = openingDates.length ? round2(store.meta.cashbookOpenings[anchorDate].cash) : 0;
    let runDigital = openingDates.length ? round2(store.meta.cashbookOpenings[anchorDate].digital || 0) : 0;

    // Walk every payment date between anchorDate (inclusive) and target (exclusive)
    const relevantDates = [...new Set(payDates.filter(d => d >= anchorDate && d < target))].sort();
    relevantDates.forEach(d => {
      const mv = computeDayMovements(store, d);
      runCash = round2(runCash + mv.cashIn - mv.cashOut);
      runDigital = round2(runDigital + mv.digitalIn - mv.digitalOut);
    });

    return { cash: runCash, digital: runDigital, source: "CARRY_FORWARD", fromDate: anchorDate, note: `Carried forward from ${anchorDate}` };
  }

  function getDailyCashbook(store, dateISO) {
    ensureFinanceState(store);
    const d = String(dateISO || todayISO()).slice(0, 10);
    const opening = getEffectiveOpeningCash(store, d);
    const mv = computeDayMovements(store, d);
    const closingCash = round2(opening.cash + mv.cashIn - mv.cashOut);
    const closingDigital = round2(opening.digital + mv.digitalIn - mv.digitalOut);
    const openingTotal = round2(opening.cash + opening.digital);
    const closingTotal = round2(closingCash + closingDigital);
    return {
      date: d,
      opening,
      openingTotal,
      totalIn: mv.totalIn,
      totalOut: mv.totalOut,
      cashIn: mv.cashIn,
      cashOut: mv.cashOut,
      digitalIn: mv.digitalIn,
      digitalOut: mv.digitalOut,
      closingCash,
      closingDigital,
      closingTotal,
      byMode: mv.byMode,
      byCategory: mv.byCategory,
      rows: mv.rows
    };
  }

  function recordManualCashEntry(store, payload) {
    ensureFinanceState(store);
    const bil = getBil();
    const amt = round2(Math.abs(Number(payload.amount) || 0));
    if (!Number.isFinite(amt) || amt <= 0) return { ok: false, error: "Amount ₹1 ya usse zyada daalein." };
    const dir = String(payload.direction || "IN").toUpperCase() === "OUT" ? "OUT" : "IN";
    const mode = String(payload.mode || "Cash");
    const dt = payload.date ? (payload.date.length === 10 ? payload.date + "T12:00:00.000Z" : payload.date) : new Date().toISOString();
    const note = String(payload.note || (dir === "IN" ? "Manual Cash In" : "Manual Cash Out")).trim();
    const idem = payload.idempotencyKey ? String(payload.idempotencyKey) : `MCASH:${makeId("REQ")}`;
    if (store.payments.some(p => p && p.idempotencyKey === idem)) {
      return { ok: false, duplicate: true, error: "Duplicate cashbook entry blocked." };
    }
    const rec = {
      id: makeId("PAY"),
      idempotencyKey: idem,
      date: dt,
      direction: dir,
      partyId: "",
      partyType: dir === "IN" ? "Cash In" : "Cash Out",
      partyName: String(payload.label || (dir === "IN" ? "Owner / Misc In" : "Withdrawal / Misc Out")).trim(),
      refType: dir === "IN" ? "MANUAL_CASH_IN" : "MANUAL_CASH_OUT",
      refId: String(payload.refNo || "").trim() || makeId("CSH"),
      amount: amt,
      mode,
      status: "Recorded",
      note: note.slice(0, 240),
      updatedBy: getUsername(store, payload.updatedBy)
    };
    if (bil && bil.logPayment) {
      const lr = bil.logPayment(store, rec);
      if (!lr.ok) return lr;
      addAuditSafe(store, rec.updatedBy, `Manual Cash ${dir}: ₹${amt} (${mode}) — ${note}`);
      return { ok: true, record: lr.record };
    }
    store.payments.unshift(rec);
    return { ok: true, record: rec };
  }

  function reverseManualCashEntry(store, paymentId, reason, updatedBy) {
    ensureFinanceState(store);
    const bil = getBil();
    const orig = store.payments.find(p => p && p.id === paymentId);
    if (!orig) return { ok: false, error: "Cashbook entry not found." };
    if (!["MANUAL_CASH_IN", "MANUAL_CASH_OUT"].includes(orig.refType)) {
      return { ok: false, error: "Sirf manual Cash In/Out entry yahan reverse hogi (Bill/Khata apni tab se reverse karein)." };
    }
    if (orig.reversed) return { ok: false, duplicate: true, error: "Ye entry pehle hi reverse ho chuki hai." };
    const idem = `CASH_REV:${orig.id}`;
    if (store.payments.some(p => p && p.idempotencyKey === idem)) {
      return { ok: false, duplicate: true, error: "Duplicate reversal blocked." };
    }
    const oppDir = String(orig.direction).toUpperCase() === "IN" ? "OUT" : "IN";
    const user = getUsername(store, updatedBy);
    const cleanReason = String(reason || "Reversed by Owner").trim();
    const rec = {
      id: makeId("PAY"),
      idempotencyKey: idem,
      date: orig.date,
      direction: oppDir,
      partyId: "", partyType: "Reversal", partyName: orig.partyName || "Manual Reversal",
      refType: "MANUAL_CASH_REVERSAL", refId: orig.id,
      amount: round2(orig.amount), mode: orig.mode || "Cash",
      status: "Reversed", note: `Reversed ${orig.id}: ${cleanReason}`, updatedBy: user
    };
    if (bil && bil.logPayment) {
      const lr = bil.logPayment(store, rec);
      if (!lr.ok) return lr;
    } else {
      store.payments.unshift(rec);
    }
    orig.reversed = true; orig.reversedAt = new Date().toISOString(); orig.reversedReason = cleanReason;
    addAuditSafe(store, user, `Cashbook reversed ${orig.id} (${orig.mode} ₹${orig.amount}): ${cleanReason}`);
    return { ok: true, original: orig, reversal: rec };
  }

  // ---------------- EXPENSE CATEGORIES & IDB RECEIPTS ----------------
  function getExpenseCategories(store) {
    ensureFinanceState(store);
    return store.expenseCategories;
  }

  function addExpenseCategory(store, name) {
    ensureFinanceState(store);
    const clean = String(name || "").trim();
    if (!clean) return { ok: false, error: "Category name khali hai." };
    if (store.expenseCategories.some(c => c.toLowerCase() === clean.toLowerCase())) {
      return { ok: false, duplicate: true, error: "Ye category pehle se hai." };
    }
    store.expenseCategories.push(clean);
    return { ok: true, categories: store.expenseCategories };
  }

  function removeExpenseCategory(store, name) {
    ensureFinanceState(store);
    if (store.expenseCategories.length <= 1) return { ok: false, error: "Kam se kam 1 category rehni chahiye." };
    store.expenseCategories = store.expenseCategories.filter(c => c !== name);
    return { ok: true, categories: store.expenseCategories };
  }

  // Client-side JPEG compression via Canvas (₹0 free, keeps IDB lightweight!)
  function compressReceiptImage(file, maxDim, quality) {
    return new Promise((resolve, reject) => {
      if (!file) return reject(new Error("No file selected"));
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("Failed to read file"));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error("Invalid image file"));
        img.onload = () => {
          const lim = maxDim || 900;
          let w = img.naturalWidth || img.width;
          let h = img.naturalHeight || img.height;
          if (w > lim || h > lim) {
            const ratio = Math.min(lim / w, lim / h);
            w = Math.max(1, Math.round(w * ratio));
            h = Math.max(1, Math.round(h * ratio));
          }
          const canvas = document.createElement("canvas");
          canvas.width = w; canvas.height = h;
          const ctx = canvas.getContext("2d");
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          const dataUrl = canvas.toDataURL("image/jpeg", quality || 0.65);
          resolve({ dataUrl, width: w, height: h, bytes: Math.round(dataUrl.length * 0.75) });
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  async function saveReceiptToIdb(expId, dataUrl, meta) {
    const dbSvc = getDb();
    if (!dbSvc || !dbSvc.openV2) return { ok: false, error: "IndexedDB unavailable" };
    let db = null;
    try { db = await dbSvc.openV2(); } catch (err) { return { ok: false, error: "openV2 error: " + (err && err.message || String(err)) }; }
    if (!db) return { ok: false, error: "IndexedDB unavailable" };
    return new Promise(resolve => {
      try {
        const tx = db.transaction(["kv"], "readwrite");
        tx.objectStore("kv").put({ dataUrl, meta: meta || {}, savedAt: new Date().toISOString() }, "receipt_" + expId);
        tx.oncomplete = () => resolve({ ok: true, key: "receipt_" + expId });
        tx.onerror = () => resolve({ ok: false, error: String(tx.error || "IDB error") });
      } catch (err) {
        resolve({ ok: false, error: err.message });
      }
    });
  }

  async function loadReceiptFromIdb(expId) {
    const dbSvc = getDb();
    if (!dbSvc || !dbSvc.openV2) return null;
    const db = await dbSvc.openV2();
    if (!db) return null;
    return new Promise(resolve => {
      try {
        const tx = db.transaction(["kv"], "readonly");
        const r = tx.objectStore("kv").get("receipt_" + expId);
        r.onsuccess = () => resolve(r.result || null);
        r.onerror = () => resolve(null);
      } catch (_) {
        resolve(null);
      }
    });
  }

  async function deleteReceiptFromIdb(expId) {
    const dbSvc = getDb();
    if (!dbSvc || !dbSvc.openV2) return false;
    let db = null;
    try { db = await dbSvc.openV2(); } catch (_) { return false; }
    if (!db) return false;
    return new Promise(resolve => {
      try {
        const tx = db.transaction(["kv"], "readwrite");
        tx.objectStore("kv").delete("receipt_" + expId);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch (_) {
        resolve(false);
      }
    });
  }

  async function createExpense(store, payload) {
    ensureFinanceState(store);
    const bil = getBil();
    if (!bil || typeof bil.logPayment !== "function") {
      return { ok: false, error: "Payment ledger unavailable — expense aborted to keep Cashbook in sync." };
    }
    const amt = round2(Number(payload.amount) || 0);
    if (!Number.isFinite(amt) || amt <= 0) return { ok: false, error: "Valid expense amount daalein." };

    const cat = String(payload.category || store.expenseCategories[0] || "Misc").trim();
    const date = String(payload.date || todayISO()).slice(0, 10);
    const mode = String(payload.paymentMode || payload.mode || "Cash");
    const note = String(payload.note || "").trim().slice(0, 240);
    const refNo = String(payload.refNo || "").trim().slice(0, 60);
    const idem = payload.idempotencyKey ? String(payload.idempotencyKey) : "";
    if (idem && store.expenses.some(e => e && e.idempotencyKey === idem)) {
      return { ok: false, duplicate: true, error: "Duplicate expense entry blocked." };
    }

    const expId = payload.id || makeId("EXP");
    const payKey = `PAY_EXP:${expId}`;
    if (store.payments.some(p => p && p.idempotencyKey === payKey)) {
      return { ok: false, duplicate: true, error: "Duplicate expense payment blocked." };
    }

    // Step 1: Log Payment Ledger OUT entry FIRST (atomic gate before persisting expense!)
    const payDate = date + "T" + new Date().toISOString().slice(11);
    const user = getUsername(store, payload.updatedBy);
    let payRes;
    try {
      payRes = bil.logPayment(store, {
        idempotencyKey: payKey,
        date: payDate,
        direction: "OUT",
        partyType: "Expense",
        partyName: cat,
        refType: "EXPENSE",
        refId: expId,
        amount: amt,
        mode,
        status: "Paid",
        note: note || `${cat} expense`,
        updatedBy: user
      });
    } catch (err) {
      return { ok: false, error: "Payment ledger error — expense NOT saved: " + err.message };
    }
    if (!payRes || !payRes.ok) {
      return {
        ok: false,
        duplicate: Boolean(payRes && payRes.duplicate),
        error: (payRes && payRes.error) || "Payment ledger entry failed — expense NOT saved to prevent Cashbook mismatch."
      };
    }

    // Step 2: Save optional compressed receipt image to IDB kv (STRICT rollback on throw OR !sv.ok!)
    let hasReceipt = false;
    let receiptBytes = 0;
    if (payload.receiptDataUrl) {
      let sv = null;
      try {
        sv = await saveReceiptToIdb(expId, payload.receiptDataUrl, { name: payload.receiptName || "receipt.jpg", category: cat, amount: amt, date });
      } catch (err) {
        store.payments = store.payments.filter(p => p && p.idempotencyKey !== payKey);
        return { ok: false, error: "Receipt IDB error — Payment Ledger rolled back: " + (err && err.message || String(err)) };
      }
      if (!sv || !sv.ok) {
        store.payments = store.payments.filter(p => p && p.idempotencyKey !== payKey);
        return { ok: false, error: "Receipt save failed (" + ((sv && sv.error) || "IDB unavailable") + ") — Payment Ledger rolled back." };
      }
      hasReceipt = true;
      receiptBytes = Math.round(String(payload.receiptDataUrl).length * 0.75);
    }

    // Step 3: Commit Expense record (rollback payment & receipt if any error occurs!)
    const rec = {
      id: expId,
      idempotencyKey: idem,
      paymentId: payRes.record ? payRes.record.id : "",
      date,
      createdAt: new Date().toISOString(),
      category: cat,
      note,
      amount: amt,
      paymentMode: mode,
      refNo,
      hasReceipt,
      receiptBytes,
      updatedBy: user
    };
    try {
      store.expenses.unshift(rec);
    } catch (err) {
      store.payments = store.payments.filter(p => p && p.idempotencyKey !== payKey);
      if (hasReceipt) await deleteReceiptFromIdb(expId);
      return { ok: false, error: "Expense save failed — Payment Ledger rolled back: " + err.message };
    }

    addAuditSafe(store, rec.updatedBy, `Expense ₹${amt} (${cat}, ${mode})${hasReceipt ? " [Receipt saved IDB]" : ""}`);
    return { ok: true, expense: rec, payment: payRes.record };
  }

  // ---------------- 3 SEPARATE DATE-WISE FINANCIAL REPORTS ----------------
  function inRange(dateStr, from, to) {
    const d = String(dateStr || "").slice(0, 10);
    if (!d) return false;
    if (from && d < from) return false;
    if (to && d > to) return false;
    return true;
  }

  function computeFinancialReports(store, fromDate, toDate) {
    ensureFinanceState(store);
    const ordSvc = getOrd();
    const from = fromDate || "";
    const to = toDate || "";

    // 1. SALES REPORT (excludes Cancelled; separates Returns accurately!)
    const ordersInRange = store.orders.filter(o => o && inRange(o.date, from, to));
    const nonCancelled = ordersInRange.filter(o => o.status !== "Cancelled");
    const cancelledOrders = ordersInRange.filter(o => o.status === "Cancelled");
    const returnsInRange = (store.returns || []).filter(r => r && r.direction !== "SUPPLIER_RETURN" && inRange(r.date, from, to));

    let grossSales = 0, discountTotal = 0, cogs = 0, missingCostCount = 0;
    const byChannel = { ONLINE: 0, POS: 0, B2B: 0 };
    const byPayMode = {};
    const dailyMap = {};
    const gstSlabsMap = {};
    let b2bTaxable = 0, b2bGst = 0, b2cTaxable = 0, b2cGst = 0;

    nonCancelled.forEach(o => {
      const sub = round2(o.subtotal != null ? o.subtotal : Number(o.total || 0) + Number(o.discount || 0));
      const disc = round2(o.discount || 0);
      const tot = round2(o.total || 0);
      grossSales = round2(grossSales + sub);
      discountTotal = round2(discountTotal + disc);

      const ch = ordSvc ? ordSvc.getOrderChannel(o) : (o.source === "POS" ? "POS" : o.orderType === "Wholesale" ? "B2B" : "ONLINE");
      byChannel[ch] = round2((byChannel[ch] || 0) + tot);
      const pm = bucketMode(o.paymentMode);
      byPayMode[pm] = round2((byPayMode[pm] || 0) + tot);

      const dk = String(o.date || "").slice(0, 10);
      if (!dailyMap[dk]) dailyMap[dk] = { date: dk, orders: 0, sales: 0, gst: 0, expenses: 0 };
      dailyMap[dk].orders++;
      dailyMap[dk].sales = round2(dailyMap[dk].sales + tot);

      (o.items || []).forEach(it => {
        const q = Math.max(0, Number(it.qty) || 0);
        const lineGross = round2((Number(it.price) || 0) * q);
        const prod = (store.products || []).find(p => p.id === it.productId);
        const unitCost = Number(it.costPrice != null && Number(it.costPrice) > 0 ? it.costPrice : (prod && Number(prod.costPrice) > 0 ? prod.costPrice : 0));
        if (unitCost <= 0 && q > 0) missingCostCount += q;
        cogs = round2(cogs + unitCost * q);

        // GST slab breakdown (inclusive GST formula: taxable = gross / (1 + rate/100))
        const rate = Number(it.gst != null ? it.gst : (prod ? prod.gst : 5)) || 0;
        const taxable = round2(lineGross / (1 + rate / 100));
        const gstAmt = round2(lineGross - taxable);
        const cgst = round2(gstAmt / 2);
        const sgst = round2(gstAmt - cgst);
        const slabKey = String(rate) + "%";
        if (!gstSlabsMap[slabKey]) gstSlabsMap[slabKey] = { slab: slabKey, rate, taxable: 0, cgst: 0, sgst: 0, totalGst: 0, gross: 0 };
        gstSlabsMap[slabKey].taxable = round2(gstSlabsMap[slabKey].taxable + taxable);
        gstSlabsMap[slabKey].cgst = round2(gstSlabsMap[slabKey].cgst + cgst);
        gstSlabsMap[slabKey].sgst = round2(gstSlabsMap[slabKey].sgst + sgst);
        gstSlabsMap[slabKey].totalGst = round2(gstSlabsMap[slabKey].totalGst + gstAmt);
        gstSlabsMap[slabKey].gross = round2(gstSlabsMap[slabKey].gross + lineGross);

        dailyMap[dk].gst = round2(dailyMap[dk].gst + gstAmt);
        if (ch === "B2B") { b2bTaxable = round2(b2bTaxable + taxable); b2bGst = round2(b2bGst + gstAmt); }
        else { b2cTaxable = round2(b2cTaxable + taxable); b2cGst = round2(b2cGst + gstAmt); }
      });
    });

    // Returns total (net credit returned by customers)
    const returnsTotal = round2(returnsInRange.reduce((s, r) => s + Math.max(0, Number(r.returnedTotal || 0) - Number(r.exchangeTotal || 0)), 0));
    const netSales = Math.max(0, round2(grossSales - discountTotal - returnsTotal));

    // Subtract COGS of returned-only items when costPrice known
    returnsInRange.forEach(r => {
      (r.returnedItems || []).forEach(it => {
        const prod = (store.products || []).find(p => p.id === it.productId);
        const uc = Number(it.costPrice || (prod && prod.costPrice) || 0);
        cogs = Math.max(0, round2(cogs - uc * (Number(it.qty) || 0)));
      });
    });

    // 2. PURCHASES & OPERATING EXPENSES (kept strictly SEPARATE from COGS!)
    const purchasesInRange = store.purchases.filter(pu => pu && inRange(pu.date || pu.createdAt, from, to));
    const purchaseCost = round2(purchasesInRange.reduce((s, pu) => s + (Number(pu.amount) || 0), 0));
    const expensesInRange = store.expenses.filter(e => e && inRange(e.date || e.createdAt, from, to));
    const operatingExpenses = round2(expensesInRange.reduce((s, e) => s + (Number(e.amount) || 0), 0));
    const expByCat = {};
    expensesInRange.forEach(e => {
      const k = e.category || "Misc";
      expByCat[k] = round2((expByCat[k] || 0) + (Number(e.amount) || 0));
      const dk = String(e.date || "").slice(0, 10);
      if (!dailyMap[dk]) dailyMap[dk] = { date: dk, orders: 0, sales: 0, gst: 0, expenses: 0 };
      dailyMap[dk].expenses = round2(dailyMap[dk].expenses + (Number(e.amount) || 0));
    });

    const grossProfit = round2(netSales - cogs);
    const estimatedNetProfit = round2(grossProfit - operatingExpenses);

    // 3. GST SUMMARY
    const gstSlabs = Object.values(gstSlabsMap).sort((a, b) => a.rate - b.rate);
    const totalTaxable = round2(gstSlabs.reduce((s, x) => s + x.taxable, 0));
    const totalCgst = round2(gstSlabs.reduce((s, x) => s + x.cgst, 0));
    const totalSgst = round2(gstSlabs.reduce((s, x) => s + x.sgst, 0));
    const totalGst = round2(gstSlabs.reduce((s, x) => s + x.totalGst, 0));

    const daily = Object.values(dailyMap).sort((a, b) => b.date.localeCompare(a.date));

    return {
      from: from || "All",
      to: to || "Today",
      sales: {
        orderCount: nonCancelled.length,
        cancelledCount: cancelledOrders.length,
        grossSales,
        discountTotal,
        returnsTotal,
        netSales,
        byChannel,
        byPayMode,
        daily
      },
      profit: {
        grossSales,
        discountTotal,
        returnsTotal,
        netSales,
        cogs,
        missingCostCount,
        grossProfit,
        purchaseCost,
        operatingExpenses,
        expByCat,
        estimatedNetProfit,
        isEstimate: true
      },
      gst: {
        slabs: gstSlabs,
        totalTaxable,
        totalCgst,
        totalSgst,
        totalGst,
        b2b: { taxable: b2bTaxable, gst: b2bGst },
        b2c: { taxable: b2cTaxable, gst: b2cGst },
        disclaimer: "Internal tracking record only — NOT a substitute for official GST portal / CA filing."
      }
    };
  }

  function csvCell(v) { const s = String(v == null ? "" : v).replace(/"/g, '""'); return /[",\n\r]/.test(s) ? `"${s}"` : s; }

  function exportCashbookCSV(cb) {
    const rows = [["Date", "Category", "Party", "Mode", "Direction", "Amount", "RefID", "Note"].join(",")];
    (cb.rows || []).forEach(r => rows.push([r.date, r.category, r.partyName, r.modeBucket, r.direction, r.amount, r.refId, r.note].map(csvCell).join(",")));
    return rows.join("\n");
  }

  function exportGstReportCSV(rep) {
    const rows = [["GST_Slab", "Taxable_Value", "CGST", "SGST", "Total_GST", "Gross_Value"].join(",")];
    (rep.gst.slabs || []).forEach(s => rows.push([s.slab, s.taxable, s.cgst, s.sgst, s.totalGst, s.gross].map(csvCell).join(",")));
    rows.push(["TOTAL", rep.gst.totalTaxable, rep.gst.totalCgst, rep.gst.totalSgst, rep.gst.totalGst, round2(rep.gst.totalTaxable + rep.gst.totalGst)].join(","));
    return rows.join("\n");
  }

  function buildCashbookPrintHtml(store, cb) {
    const shop = (store.settings && store.settings.shopName) || "Mini Bazaar";
    return `<div style="font-family:Arial,sans-serif;max-width:780px;margin:0 auto;border:1px solid #333;padding:20px;color:#111">
      <h2 style="margin:0">${escHtml(shop)} — Daily Cashbook (${escHtml(cb.date)})</h2>
      <div style="font-size:12.5px;margin:8px 0">
        <strong>Opening:</strong> Cash ₹${cb.opening.cash} + Digital ₹${cb.opening.digital} = ₹${cb.openingTotal} (${escHtml(cb.opening.source)})<br>
        <strong>Total In:</strong> ₹${cb.totalIn} (Cash ₹${cb.cashIn} / Digital ₹${cb.digitalIn}) • <strong>Total Out:</strong> ₹${cb.totalOut} (Cash ₹${cb.cashOut} / Digital ₹${cb.digitalOut})<br>
        <strong>Closing:</strong> Cash ₹${cb.closingCash} + Digital ₹${cb.closingDigital} = <strong>₹${cb.closingTotal}</strong>
      </div>
      <table style="width:100%;border-collapse:collapse;font-size:12px">
        <tr style="background:#f3f4f6"><th style="border:1px solid #999;padding:5px">Category</th><th style="border:1px solid #999;padding:5px">Party</th><th style="border:1px solid #999;padding:5px">Mode</th><th style="border:1px solid #999;padding:5px">In</th><th style="border:1px solid #999;padding:5px">Out</th><th style="border:1px solid #999;padding:5px">Note</th></tr>
        ${cb.rows.map(r => `<tr><td style="border:1px solid #999;padding:5px">${escHtml(r.category)}</td><td style="border:1px solid #999;padding:5px">${escHtml(r.partyName)}</td><td style="border:1px solid #999;padding:5px">${escHtml(r.modeBucket)}</td><td style="border:1px solid #999;padding:5px;text-align:right">${r.direction === "IN" ? "₹" + r.amount : "-"}</td><td style="border:1px solid #999;padding:5px;text-align:right">${r.direction === "OUT" ? "₹" + r.amount : "-"}</td><td style="border:1px solid #999;padding:5px">${escHtml(r.note || "")}</td></tr>`).join("")}
      </table></div>`;
  }

  global.MB_SERVICES = global.MB_SERVICES || {};
  global.MB_SERVICES.finance = {
    DEFAULT_EXP_CATS, DEFAULT_GST_SLABS,
    ensureFinanceState, bucketMode, classifyPayment, getUniquePayments,
    setOpeningCashBalance, getEffectiveOpeningCash, getDailyCashbook, recordManualCashEntry, reverseManualCashEntry,
    getExpenseCategories, addExpenseCategory, removeExpenseCategory,
    compressReceiptImage, saveReceiptToIdb, loadReceiptFromIdb, createExpense,
    computeFinancialReports, exportCashbookCSV, exportGstReportCSV, buildCashbookPrintHtml
  };
})(window);
