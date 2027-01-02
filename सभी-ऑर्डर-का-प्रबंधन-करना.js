/* ============================================================================
 * फाइल का नाम: सभी-ऑर्डर-का-प्रबंधन-करना.js
 * पुराना नाम: services/orders-service.js
 * मॉड्यूल रजिस्ट्रेशन: window.MB_SERVICES.orders
 * मुख्य काम: Online, POS और B2B ऑर्डरों की पूरी टाइमलाइन, स्टेटस बदलाव, बल्क अपडेट, B2B स्टॉक कटौती और भुगतान स्थिति गणना।
 * संबंधित मॉड्यूल: Inventory Service, Khata Service, Billing Service, Orders UI
 * बजट: ₹0 (100% Free • Vanilla JS • Offline PWA • GitHub Pages Safe)
 * ========================================================================== */
/* ============================================================================
 * MINI BAZAAR — Modular Service: services/orders-service.js
 * Phase 3 (100% Free • Vanilla JS • GitHub Pages Safe)
 * Unified Orders Engine (ONLINE + POS + B2B): collision-safe IDs, Processing
 * status + statusHistory timeline, B2B exact Colour+Size stock deduction +
 * credit limit enforcement, legacy B2B phantom-restore protection, effective
 * payment state clarity, and bulk status updates.
 * ========================================================================== */
(function (global) {
  "use strict";

  const ORDER_STATUSES = [
    "New",
    "Payment Verification Pending",
    "Payment Verified",
    "Confirmed",
    "Processing",
    "Packed",
    "Shipped",
    "Delivered",
    "Cancelled",
    "Returned"
  ];

  const TIMELINE_STEPS = ["New", "Confirmed", "Processing", "Packed", "Shipped", "Delivered"];

  function round2(n) { return Math.round((Number(n) || 0) * 100) / 100; }
  function escHtml(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m])); }
  function getInv() { return global.MB_SERVICES && global.MB_SERVICES.inventory; }
  function getBil() { return global.MB_SERVICES && global.MB_SERVICES.billing; }
  function getKht() { return global.MB_SERVICES && global.MB_SERVICES.khata; }
  function getPpl() { return global.MB_SERVICES && global.MB_SERVICES.people; }

  function getUsername(store, fallback) {
    return fallback || (store && store.auth && store.auth.username) || "OWNER";
  }

  function addAuditSafe(store, user, msg) {
    store.auditLogs = Array.isArray(store.auditLogs) ? store.auditLogs : [];
    store.auditLogs.unshift({ id: "AUD_" + Date.now().toString(36).toUpperCase(), time: new Date().toISOString(), user: user || getUsername(store), action: String(msg || "").slice(0, 300) });
    if (store.auditLogs.length > 500) store.auditLogs.length = 500;
  }

  function generateOrderId(store, channel) {
    const orders = Array.isArray(store.orders) ? store.orders : [];
    const isB2B = String(channel || "").toUpperCase() === "B2B";
    const prefix = isB2B ? "RG-B2B-" : "RG-";
    const re = isB2B ? /^RG-B2B-(\d+)$/i : /^RG-(\d+)$/i;
    let maxNum = 1000;
    orders.forEach(o => {
      const m = String((o && o.id) || "").match(re);
      if (m) {
        const n = Number(m[1]);
        if (Number.isFinite(n) && n > maxNum) maxNum = n;
      }
    });
    return prefix + (maxNum + 1);
  }

  function getOrderChannel(o) {
    if (!o) return "ONLINE";
    if (o.channel) return String(o.channel).toUpperCase();
    if (o.orderType === "Wholesale" || String(o.source || "").toLowerCase().includes("b2b") || String(o.id || "").startsWith("RG-B2B-")) return "B2B";
    if (String(o.source || "").toUpperCase() === "POS") return "POS";
    return "ONLINE";
  }

  // Honest payment state helper (fixes RG-1002 Pending showing Paid!)
  function getEffectivePaymentState(o) {
    if (!o) return { total: 0, paid: 0, due: 0, label: "-" };
    const total = round2(o.total || 0);
    if (o.status === "Cancelled") {
      return { total, paid: 0, due: 0, label: o.paymentStatus === "Refunded" ? "Refunded" : "Cancelled" };
    }
    const pst = String(o.paymentStatus || "").trim();
    const hasExplicit = o.paidAmount != null || o.dueAmount != null;
    if (hasExplicit) {
      const due = Math.max(0, round2(o.dueAmount != null ? o.dueAmount : total - Number(o.paidAmount || 0)));
      const paid = Math.max(0, round2(o.paidAmount != null ? o.paidAmount : total - due));
      return { total, paid, due, label: pst || (due === 0 ? "Paid" : paid === 0 ? "Udhaar" : "Partial") };
    }
    // Legacy orders without paidAmount/dueAmount fields
    if (/pending|awaiting|unpaid|verification/i.test(pst)) {
      return { total, paid: 0, due: total, label: /verif/i.test(pst) ? "Awaiting Verify" : (o.paymentMode === "COD" ? "COD Unpaid" : "Awaiting Verify") };
    }
    if (/udhaar/i.test(pst)) {
      return { total, paid: 0, due: total, label: "Udhaar" };
    }
    if (/refund/i.test(pst)) {
      return { total, paid: 0, due: 0, label: "Refunded" };
    }
    if (o.paymentMode === "COD" && o.status !== "Delivered" && !/verified|paid/i.test(pst)) {
      return { total, paid: 0, due: total, label: "COD Unpaid" };
    }
    return { total, paid: total, due: 0, label: pst || "Paid" };
  }

  function appendStatusHistory(o, from, to, note, updatedBy) {
    o.statusHistory = Array.isArray(o.statusHistory) ? o.statusHistory : [];
    o.statusHistory.push({
      from: from || "",
      to,
      date: new Date().toISOString(),
      note: String(note || "").slice(0, 220),
      updatedBy: updatedBy || "OWNER"
    });
  }

  function hasRecordedSaleMovement(store, orderId) {
    return (store.stockMovements || []).some(m => m && m.refId === orderId && m.type === "Sale" && Number(m.changeQty) < 0);
  }

  // Unified B2B Wholesale Order Placement with exact variant stock deduction + Credit Limit check
  function placeB2BOrder(store, ret, payload) {
    const inv = getInv();
    const bil = getBil();
    const kht = getKht();
    const ppl = getPpl();

    if (!ret || ret.status !== "Approved") {
      return { ok: false, error: "Wholesale orders sirf Owner-Approved Retailers ke liye hain." };
    }
    const rawItems = Array.isArray(payload.items) ? payload.items.filter(x => Number(x.qty) > 0) : [];
    if (!rawItems.length) return { ok: false, error: "Kam se kam 1 product quantity enter karein." };

    const reqKey = payload.requestKey ? String(payload.requestKey) : "";
    if (reqKey && (store.orders || []).some(o => o && o.requestKey === reqKey)) {
      return { ok: false, duplicate: true, error: "Duplicate B2B order blocked." };
    }

    // Validate exact Colour + Size stock before mutating anything
    const items = [];
    let subtotal = 0, gstTotal = 0, marginTotal = 0;
    for (let i = 0; i < rawItems.length; i++) {
      const ri = rawItems[i];
      const p = (store.products || []).find(x => x.id === ri.productId);
      if (!p) return { ok: false, error: `Product not found (${ri.productId}).` };
      if (p.archived) return { ok: false, error: `Archived product order nahi kar sakte: ${p.name}` };
      if (inv) inv.normalizeProductVariants(p);

      const vars = Array.isArray(p.variants) ? p.variants : [];
      const reqSize = String(ri.size || "M").trim();
      const reqColor = String(ri.color || "").trim();
      let targetVar = reqColor
        ? vars.find(v => String(v.color).trim().toLowerCase() === reqColor.toLowerCase() && String(v.size).trim().toLowerCase() === reqSize.toLowerCase())
        : vars.find(v => String(v.size).trim().toLowerCase() === reqSize.toLowerCase());
      if (!targetVar) targetVar = vars.find(v => Number(v.qty) >= Number(ri.qty)) || vars[0];

      const avail = targetVar ? Math.max(0, Number(targetVar.qty) || 0) : 0;
      const qty = Math.floor(Number(ri.qty) || 0);
      if (avail < qty) {
        return { ok: false, error: `${p.name} (${targetVar ? targetVar.color + "/" + targetVar.size : reqSize}): sirf ${avail} pcs stock mein hain.` };
      }

      const ws = Number(p.wholesalePrice || Math.round(p.price * 0.78));
      const gstPct = Number(p.gst || 5);
      subtotal += ws * qty;
      gstTotal += Math.round(ws * qty * (gstPct / (100 + gstPct)));
      marginTotal += Math.max(0, Number(p.price || ws) - ws) * qty;
      items.push({
        productId: p.id,
        sku: p.sku || p.id,
        color: targetVar ? targetVar.color : (p.color || "Standard"),
        name: p.name,
        size: targetVar ? targetVar.size : reqSize,
        qty,
        price: ws,
        retailPrice: p.price,
        costPrice: p.costPrice || Math.round(ws * 0.72),
        gst: gstPct,
        imgKey: p.imgKey || ""
      });
    }

    subtotal = round2(subtotal);
    const payMode = String(payload.paymentMode || "COD");
    const isCredit = /credit|udhaar|cod|later/i.test(payMode);

    // Check Credit Limit via khata-service
    if (kht && kht.checkCreditLimit && isCredit) {
      const cc = kht.checkCreditLimit(store, ret, subtotal);
      if (!cc.allowed && !payload.ownerOverride) {
        return { ok: false, creditBlocked: true, creditInfo: cc, error: `⚠️ Credit Limit exceeded! Limit: ₹${cc.limit}, Current Due: ₹${cc.currentDue}, Available: ₹${cc.available}.` };
      }
    }

    const party = ppl ? ppl.ensurePartyForRetailer(store, ret) : null;
    const ordId = generateOrderId(store, "B2B");
    const nowIso = new Date().toISOString();

    // Deduct exact Colour + Size variant stock with deterministic idempotencyKey
    if (inv && inv.adjustVariantStock) {
      for (let idx = 0; idx < items.length; idx++) {
        const it = items[idx];
        const dr = inv.adjustVariantStock(store, {
          productId: it.productId, color: it.color, size: it.size, delta: -it.qty,
          preventNegative: true,
          type: "Sale",
          reason: `B2B Order ${ordId} — ${ret.shopName}`,
          refType: "B2B_ORDER", refId: ordId,
          idempotencyKey: `B2B_SALE:${ordId}:${idx}:${it.productId}:${it.color}:${it.size}`,
          updatedBy: payload.updatedBy || ret.id
        });
        if (!dr.ok && !dr.duplicate) return { ok: false, error: dr.error || "Stock deduction failed." };
      }
    }

    const order = {
      id: ordId,
      requestKey: reqKey,
      date: nowIso,
      updatedAt: nowIso,
      channel: "B2B",
      source: "Wholesale B2B",
      orderType: "Wholesale",
      retailerId: ret.id,
      retailerShop: ret.shopName,
      partyId: party ? party.id : "",
      retailerMarginTotal: round2(marginTotal),
      customerName: `${ret.shopName} (${ret.name})`,
      phone: ret.phone,
      address: [ret.address, ret.city, ret.state, ret.pinCode].filter(Boolean).join(", "),
      mode: "B2B Dispatch",
      paymentMode: payMode,
      paymentStatus: payMode === "UPI" ? "Verification Pending" : (isCredit ? "Udhaar" : "Pending"),
      paidAmount: 0,
      dueAmount: subtotal,
      status: "New",
      stockDeducted: true,
      items,
      subtotal,
      discount: 0,
      deliveryFee: 0,
      gstTotal,
      total: subtotal,
      creditOverride: Boolean(payload.ownerOverride),
      statusHistory: [{ from: "", to: "New", date: nowIso, note: payload.ownerOverride ? "B2B order placed (Owner credit override)" : "B2B bulk order placed", updatedBy: payload.updatedBy || ret.id }]
    };
    store.orders.unshift(order);

    // Update linked Retailer Khata (+subtotal = Lena Hai)
    if (party && bil && bil.logKhataTransaction) {
      party.balance = round2((Number(party.balance) || 0) + subtotal);
      bil.logKhataTransaction(store, {
        idempotencyKey: `KHATA_B2B_DUE:${ordId}`,
        date: nowIso,
        partyId: party.id, partyName: party.name, partyType: "Retailer",
        type: "B2B Order Due",
        debit: subtotal, credit: 0,
        balanceDelta: subtotal, balanceAfter: party.balance,
        refType: "B2B_ORDER", refId: ordId,
        mode: payMode,
        note: `Wholesale Order ${ordId} (${items.reduce((s, i) => s + i.qty, 0)} pcs)`,
        updatedBy: payload.updatedBy || ret.id
      });
    }

    addAuditSafe(store, payload.updatedBy || ret.id, `B2B Order ${ordId} placed by ${ret.shopName} (₹${subtotal}, stock deducted)`);
    return { ok: true, order, party };
  }

  function changeOrderStatus(store, orderId, newStatus, opts) {
    const options = opts || {};
    const o = (store.orders || []).find(x => x && x.id === orderId);
    if (!o) return { ok: false, error: "Order not found." };
    if (!ORDER_STATUSES.includes(newStatus)) return { ok: false, error: "Invalid order status: " + newStatus };

    const prev = o.status;
    if (prev === newStatus) return { ok: true, unchanged: true, order: o };
    if (prev === "Cancelled" && !options.forceReopen) {
      return { ok: false, error: "Cancelled order ko direct reopen nahi kar sakte." };
    }

    const user = getUsername(store, options.updatedBy);
    const note = String(options.note || `Status changed ${prev} -> ${newStatus}`).trim();

    if (newStatus === "Cancelled" && prev !== "Cancelled") {
      // PHANTOM STOCK GUARD: Legacy B2B orders placed before Phase 3 had NO stock deduction!
      const isB2B = getOrderChannel(o) === "B2B";
      const stockWasDeducted = o.stockDeducted === true || hasRecordedSaleMovement(store, o.id);
      if (isB2B && !stockWasDeducted) {
        o.status = "Cancelled";
        o.cancelReason = note;
        o.cancelledAt = new Date().toISOString();
        o.reversalCompleted = true;
        o.phantomRestoreSkipped = true;
        o.updatedAt = new Date().toISOString();
        // Still reverse due if linked party exists and due was logged
        const kht = getKht();
        if (o.partyId && kht && store.khataTransactions.some(t => t && t.refId === o.id && t.balanceDelta > 0)) {
          const origTx = store.khataTransactions.find(t => t && t.refId === o.id && t.balanceDelta > 0 && !t.reversed);
          if (origTx) kht.reverseEntry(store, origTx.id, `Legacy B2B cancelled: ${note}`, user);
        }
        appendStatusHistory(o, prev, "Cancelled", `${note} (Legacy B2B: no prior Sale movement, stock restore skipped)`, user);
        addAuditSafe(store, user, `Legacy B2B ${o.id} cancelled (phantom stock restore prevented)`);
        return { ok: true, order: o, phantomRestoreSkipped: true };
      }

      const bil = getBil();
      if (bil && bil.cancelBillWithReversal) {
        const rev = bil.cancelBillWithReversal(store, o.id, note, user);
        appendStatusHistory(o, prev, "Cancelled", note, user);
        return rev.ok ? { ok: true, order: o, reversal: rev } : rev;
      }
    }

    if (newStatus === "Returned" && prev !== "Returned" && prev !== "Cancelled") {
      const stockWasDeducted = o.stockDeducted === true || hasRecordedSaleMovement(store, o.id) || getOrderChannel(o) !== "B2B";
      const inv = getInv();
      if (stockWasDeducted && inv && inv.adjustVariantStock) {
        (o.items || []).forEach((it, idx) => {
          inv.adjustVariantStock(store, {
            productId: it.productId, color: it.color || "Standard", size: it.size || "Free",
            delta: Number(it.qty || 0), type: "Return",
            reason: `Order ${o.id} Returned`, refType: "ORDER_RETURN", refId: o.id,
            idempotencyKey: `ORD_REV:${o.id}:${idx}:${it.productId}:${it.color || ""}:${it.size}`,
            updatedBy: user
          });
        });
      }
    }

    o.status = newStatus;
    o.updatedAt = new Date().toISOString();
    if (["Payment Verified", "Confirmed", "Processing", "Packed", "Shipped", "Delivered"].includes(newStatus)) {
      if (/pending|verification/i.test(String(o.paymentStatus || ""))) o.paymentStatus = "Verified";
      if (newStatus === "Delivered" && o.paymentMode === "COD" && o.paidAmount == null && getOrderChannel(o) === "ONLINE") {
        o.paymentStatus = "Paid";
        o.paidAmount = round2(o.total || 0);
        o.dueAmount = 0;
      }
    }
    appendStatusHistory(o, prev, newStatus, note, user);
    addAuditSafe(store, user, `Order ${o.id}: ${prev} -> ${newStatus}`);
    return { ok: true, order: o };
  }

  function bulkChangeOrderStatus(store, orderIds, newStatus, note, updatedBy) {
    const updated = [], skipped = [];
    (orderIds || []).forEach(id => {
      const r = changeOrderStatus(store, id, newStatus, { note, updatedBy });
      if (r.ok && !r.unchanged) updated.push(id);
      else skipped.push({ id, reason: r.error || "Already " + newStatus });
    });
    return { updated, skipped };
  }

  function renderMiniTimelineHtml(o) {
    if (!o) return "";
    if (o.status === "Cancelled" || o.status === "Returned") {
      return `<div style="font-size:11px;font-weight:700;color:#b91c1c;background:#fef2f2;border:1px solid #fecaca;padding:5px 8px;border-radius:7px;display:inline-block">${escHtml(o.status)} ${o.cancelReason ? "• " + escHtml(o.cancelReason) : ""}</div>`;
    }
    const normSt = o.status === "Payment Verified" ? "Confirmed" : (o.status === "Payment Verification Pending" ? "New" : o.status);
    const curIdx = Math.max(0, TIMELINE_STEPS.indexOf(normSt));
    return `<div style="display:flex;align-items:center;gap:4px;flex-wrap:wrap;margin-top:4px">${TIMELINE_STEPS.map((st, i) => {
      const done = i <= curIdx;
      return `<span style="font-size:10px;font-weight:700;padding:2px 6px;border-radius:999px;background:${done ? "#dcfce7" : "#f1f5f9"};color:${done ? "#166534" : "#94a3b8"};border:1px solid ${done ? "#86efac" : "#e2e8f0"}">${done ? "✓ " : ""}${st}</span>`;
    }).join('<span style="color:#cbd5e1;font-size:10px">›</span>')}</div>`;
  }

  global.MB_SERVICES = global.MB_SERVICES || {};
  global.MB_SERVICES.orders = {
    ORDER_STATUSES, TIMELINE_STEPS,
    generateOrderId, getOrderChannel, getEffectivePaymentState,
    appendStatusHistory, hasRecordedSaleMovement,
    placeB2BOrder, changeOrderStatus, bulkChangeOrderStatus,
    renderMiniTimelineHtml
  };
})(window);
