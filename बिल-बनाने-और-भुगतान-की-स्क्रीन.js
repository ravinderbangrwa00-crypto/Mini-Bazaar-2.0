/* ============================================================================
 * फाइल का नाम: बिल-बनाने-और-भुगतान-की-स्क्रीन.js
 * पुराना नाम: modules/billing/pos-ui.js
 * मॉड्यूल रजिस्ट्रेशन: window.MB_MODULES.billingUI
 * मुख्य काम: Quick POS बिलिंग, आंशिक भुगतान मोडल, बिल हिस्ट्री, बिल एडिट और रिटर्न/एक्सचेंज UI स्क्रीन।
 * संबंधित मॉड्यूल: बिल-बनाना-और-भुगतान-का-हिसाब-रखना.js, दुकान-के-पूरे-स्टॉक-का-हिसाब-रखना.js
 * बजट: ₹0 (100% Free • Vanilla JS • Offline PWA • GitHub Pages Safe)
 * ========================================================================== */
/* ============================================================================
 * MINI BAZAAR — Modular UI: modules/billing/pos-ui.js
 * Phase 2: Upgraded Quick Bill (POS) with Partial Payment, Bill History,
 * Non-destructive Edit & Cancel Reversal, Return & Exchange Workflow,
 * and Due Collection.
 * GitHub Pages compatible plain IIFE • Zero paid APIs.
 * ========================================================================== */
(function (global) {
  "use strict";

  const st = {
    view: "pos", // pos | history | returns
    cart: [],
    cname: "",
    cphone: "",
    disc: "0",
    payMode: "Cash",
    paidNow: "", // blank => auto full (or 0 for Udhaar)
    note: "",
    histQ: "",
    histFilter: "All" // All | POS | Paid | Partial | Udhaar | Cancelled | Returned
  };

  function getInv() { return global.MB_SERVICES && global.MB_SERVICES.inventory; }
  function getBil() { return global.MB_SERVICES && global.MB_SERVICES.billing; }

  function getProdVariants(p) {
    const inv = getInv();
    if (inv && inv.normalizeProductVariants) return inv.normalizeProductVariants(p);
    return Array.isArray(p && p.variants) ? p.variants : [];
  }

  function getProdColors(p) {
    const vars = getProdVariants(p);
    const seen = new Set();
    const cols = [];
    vars.forEach(v => {
      const c = (v.color || "Standard").trim();
      if (!seen.has(c.toLowerCase())) { seen.add(c.toLowerCase()); cols.push(c); }
    });
    return cols.length ? cols : ["Standard"];
  }

  function getVarAvail(p, color, size) {
    const c = String(color || "Standard").trim().toLowerCase();
    const s = String(size || "Free").trim().toLowerCase();
    const v = getProdVariants(p).find(x =>
      String(x.color || "Standard").trim().toLowerCase() === c &&
      String(x.size || "Free").trim().toLowerCase() === s
    );
    return v ? Math.max(0, Number(v.qty) || 0) : 0;
  }

  function renderPOS(root, ctx) {
    const { store, esc, fmt, C, toast, openModal, closeModal, printInvoice, saveAndRefresh } = ctx;
    const bil = getBil();
    if (bil && bil.ensureBillingArrays) bil.ensureBillingArrays(store);

    const posBills = (store.orders || []).filter(o => o && (o.channel === "POS" || o.source === "POS"));
    const returnsCount = (store.returns || []).length;

    root.innerHTML = `
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px">
        <button type="button" class="${st.view === "pos" ? "btn-forest" : "btn-soft"}" data-pos-tab="pos">🧾 New Bill (${st.cart.reduce((s, i) => s + i.qty, 0)})</button>
        <button type="button" class="${st.view === "history" ? "btn-forest" : "btn-soft"}" data-pos-tab="history">📜 Bill History (${(store.orders || []).length} / POS ${posBills.length})</button>
        <button type="button" class="${st.view === "returns" ? "btn-forest" : "btn-soft"}" data-pos-tab="returns">🔄 Returns &amp; Exchange (${returnsCount})</button>
      </div>
      <div id="pos-subview"></div>
    `;

    root.querySelectorAll("[data-pos-tab]").forEach(btn => btn.onclick = () => {
      captureDraftInputs(root);
      st.view = btn.dataset.posTab;
      renderPOS(root, ctx);
    });

    const sub = root.querySelector("#pos-subview");
    if (st.view === "history") return renderHistoryView(sub, root, ctx);
    if (st.view === "returns") return renderReturnsView(sub, root, ctx);
    renderNewBillView(sub, root, ctx);
  }

  function captureDraftInputs(root) {
    const q = id => root.querySelector(id);
    if (q("#pos-cname")) st.cname = q("#pos-cname").value;
    if (q("#pos-cphone")) st.cphone = q("#pos-cphone").value;
    if (q("#pos-disc")) st.disc = q("#pos-disc").value;
    if (q("#pos-pay")) st.payMode = q("#pos-pay").value;
    if (q("#pos-paid-now")) st.paidNow = q("#pos-paid-now").value;
    if (q("#pos-note")) st.note = q("#pos-note").value;
  }

  function renderNewBillView(sub, root, ctx) {
    const { store, esc, fmt, C, toast, printInvoice, saveAndRefresh } = ctx;
    const bil = getBil();
    const inv = getInv();

    const subtotal = st.cart.reduce((s, it) => s + it.price * it.qty, 0);
    const disc = Math.max(0, Math.min(subtotal, Number(st.disc) || 0));
    const total = Math.max(0, subtotal - disc);
    const payState = bil
      ? bil.computeBillPaymentState(total, st.paidNow, st.payMode)
      : { total, paidAmount: st.payMode === "Udhaar (Credit)" ? 0 : total, dueAmount: st.payMode === "Udhaar (Credit)" ? total : 0, paymentStatus: st.payMode === "Udhaar (Credit)" ? "Udhaar" : "Paid" };

    const activeProducts = (store.products || []).filter(p => !p.archived && (inv ? inv.getTotalStock(p) : C.totalStock(p)) > 0);

    sub.innerHTML = `
      <div class="pos-grid">
        <div class="rf-panel">
          <div class="rf-panel-head" style="gap:8px;flex-wrap:wrap">
            <h3>🧾 Quick Counter Sale (Tap Photo)</h3>
            <input type="text" id="pos-scan" placeholder="Scan barcode / SKU / name..." style="padding:8px 12px;border:1px solid var(--rf-border);border-radius:10px;min-width:210px">
          </div>
          <div class="pos-items-grid" id="pos-items">
            ${activeProducts.length ? activeProducts.map(p => {
              const t = inv ? inv.getTotalStock(p) : C.totalStock(p);
              return `
              <div class="pos-item-card" data-pos-add="${esc(p.id)}">
                <img src="${C.getProductImage(p)}" alt="${esc(p.name)}">
                <div class="pos-item-name">${esc(p.name)}</div>
                <div class="pos-item-meta">${fmt(p.price)} <small>• ${t} left</small></div>
              </div>`;
            }).join("") : `<div style="padding:18px;color:#64748b;font-size:13px">Koi active in-stock product nahi hai.</div>`}
          </div>
        </div>

        <div class="pos-bill-box">
          <h3 style="margin:0 0 10px;color:#1e4d3b">Counter Bill (${st.cart.reduce((s, i) => s + i.qty, 0)} pcs)</h3>
          <div class="form-field"><label>Customer Name</label><input id="pos-cname" placeholder="Walk-in Customer" value="${esc(st.cname)}"></div>
          <div class="form-field"><label>WhatsApp / Mobile No.</label><input id="pos-cphone" maxlength="10" placeholder="Required for Due / Partial" value="${esc(st.cphone)}"></div>
          <div style="max-height:220px;overflow-y:auto;margin-bottom:10px">
            ${st.cart.length ? st.cart.map((it, idx) => {
              const pObj = store.products.find(x => x.id === it.productId);
              const pVars = pObj ? getProdVariants(pObj) : [];
              const pCols = pObj ? getProdColors(pObj) : [it.color || "Standard"];
              const curCol = it.color || pCols[0] || "Standard";
              const colOpts = pCols.map(c => `<option value="${esc(c)}" ${c.toLowerCase() === curCol.toLowerCase() ? "selected" : ""}>${esc(c)}</option>`).join("");
              const szVars = pVars.filter(v => String(v.color).trim().toLowerCase() === curCol.toLowerCase() && Number(v.qty) > 0);
              const szOpts = szVars.length ? szVars.map(v => `<option value="${esc(v.size)}" ${v.size === it.size ? "selected" : ""}>${esc(v.size)} (${v.qty})</option>`).join("") : `<option>${esc(it.size)}</option>`;
              return `
              <div style="display:flex;flex-direction:column;gap:4px;padding:7px 0;border-bottom:1px solid var(--rf-border);font-size:12px">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
                  <strong style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(it.name)}</strong>
                  <button type="button" data-pos-rem="${idx}" style="border:none;background:none;color:#b91c1c;font-weight:900;flex-shrink:0">✕</button>
                </div>
                <div style="display:flex;justify-content:space-between;align-items:center;gap:5px;flex-wrap:wrap">
                  <div style="display:flex;gap:4px;align-items:center">
                    ${pCols.length > 1 ? `<select data-pos-col="${idx}" style="padding:2px 5px;border:1px solid var(--rf-border);border-radius:5px;font-size:11px;background:#fff;max-width:95px">${colOpts}</select>` : `<span style="font-size:10.5px;color:#64748b">${esc(curCol)}</span>`}
                    <select data-pos-sz="${idx}" style="padding:2px 5px;border:1px solid var(--rf-border);border-radius:5px;font-size:11px;background:#fff">${szOpts}</select>
                  </div>
                  <div class="qty-ctrl" style="margin:0;padding:1px 4px">
                    <button type="button" data-pos-dec="${idx}">−</button>
                    <strong style="font-size:12px">${it.qty}</strong>
                    <button type="button" data-pos-inc="${idx}">+</button>
                  </div>
                  <strong style="color:#1e4d3b">${fmt(it.price * it.qty)}</strong>
                </div>
              </div>`;
            }).join("") : `<div style="font-size:12px;color:#64748b;padding:8px 0">Left se product ki photo par tap karein ya barcode search karein.</div>`}
          </div>

          <div class="form-grid">
            <div class="form-field"><label>Discount (₹)</label><input type="number" id="pos-disc" value="${esc(st.disc)}" min="0"></div>
            <div class="form-field"><label>Payment Mode</label>
              <select id="pos-pay">
                ${["Cash", "UPI", "Card", "Udhaar (Credit)"].map(m => `<option ${st.payMode === m ? "selected" : ""}>${m}</option>`).join("")}
              </select>
            </div>
          </div>

          <div class="form-grid">
            <div class="form-field">
              <label>Paid Now (₹) <small style="color:#64748b">blank=auto</small></label>
              <input type="number" id="pos-paid-now" min="0" placeholder="${st.payMode === "Udhaar (Credit)" ? "0" : total}" value="${esc(st.paidNow)}">
            </div>
            <div class="form-field">
              <label>Note (Optional)</label>
              <input type="text" id="pos-note" placeholder="Bill note..." value="${esc(st.note)}">
            </div>
          </div>

          <div style="background:#f8fafc;border:1px solid var(--rf-border);border-radius:10px;padding:10px;margin:8px 0;font-size:13px">
            <div style="display:flex;justify-content:space-between"><span>Total Bill</span><strong id="pos-grand" style="font-size:16px;color:#1e4d3b">${fmt(total)}</strong></div>
            <div style="display:flex;justify-content:space-between;margin-top:4px"><span>Paid Now / Due</span><span id="pos-split" style="font-weight:700;color:${payState.dueAmount > 0 ? "#b91c1c" : "#15803d"}">${fmt(payState.paidAmount)} / Due ${fmt(payState.dueAmount)} (${esc(payState.paymentStatus)})</span></div>
          </div>

          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button type="button" class="btn-forest" style="flex:1;padding:11px;font-size:13.5px" id="pos-save-only">✅ Save Bill</button>
            <button type="button" class="btn-saffron" style="flex:1;padding:11px;font-size:13.5px" id="pos-complete">🖨️ Save &amp; Print</button>
          </div>
        </div>
      </div>
    `;

    const refreshSplit = () => {
      const d = Math.max(0, Math.min(subtotal, Number(sub.querySelector("#pos-disc").value) || 0));
      const t = Math.max(0, subtotal - d);
      const pm = sub.querySelector("#pos-pay").value;
      const pn = sub.querySelector("#pos-paid-now").value;
      sub.querySelector("#pos-paid-now").placeholder = pm === "Udhaar (Credit)" ? "0" : String(t);
      const ps = bil ? bil.computeBillPaymentState(t, pn, pm) : { paidAmount: pm === "Udhaar (Credit)" ? 0 : t, dueAmount: pm === "Udhaar (Credit)" ? t : 0, paymentStatus: "Paid" };
      sub.querySelector("#pos-grand").textContent = fmt(t);
      const sp = sub.querySelector("#pos-split");
      sp.textContent = `${fmt(ps.paidAmount)} / Due ${fmt(ps.dueAmount)} (${ps.paymentStatus})`;
      sp.style.color = ps.dueAmount > 0 ? "#b91c1c" : "#15803d";
    };

    sub.querySelector("#pos-disc").oninput = () => { st.disc = sub.querySelector("#pos-disc").value; refreshSplit(); };
    sub.querySelector("#pos-pay").onchange = () => { st.payMode = sub.querySelector("#pos-pay").value; st.paidNow = ""; sub.querySelector("#pos-paid-now").value = ""; refreshSplit(); };
    sub.querySelector("#pos-paid-now").oninput = () => { st.paidNow = sub.querySelector("#pos-paid-now").value; refreshSplit(); };
    sub.querySelector("#pos-cname").oninput = () => { st.cname = sub.querySelector("#pos-cname").value; };
    sub.querySelector("#pos-cphone").oninput = () => { st.cphone = sub.querySelector("#pos-cphone").value; };
    sub.querySelector("#pos-note").oninput = () => { st.note = sub.querySelector("#pos-note").value; };

    const addPosItem = p => {
      if (p.archived) { toast("Archived product cannot be billed!"); return; }
      const firstVar = getProdVariants(p).find(v => Number(v.qty) > 0);
      if (!firstVar) { toast("Out of stock!"); return; }
      const ex = st.cart.find(x =>
        x.productId === p.id && x.size === firstVar.size &&
        String(x.color || "").toLowerCase() === String(firstVar.color || "").toLowerCase()
      );
      if (ex) {
        if (ex.qty >= Number(firstVar.qty)) { toast(`Only ${firstVar.qty} left in ${firstVar.color} / ${firstVar.size}`); return; }
        ex.qty++;
      } else {
        st.cart.push({
          productId: p.id, sku: p.sku || p.id, color: firstVar.color, name: p.name,
          size: firstVar.size, qty: 1, price: p.price, costPrice: p.costPrice || 0, gst: p.gst || 5, imgKey: p.imgKey || ""
        });
      }
      renderPOS(root, ctx);
    };

    sub.querySelectorAll("[data-pos-add]").forEach(c => c.onclick = () => {
      captureDraftInputs(root);
      const p = store.products.find(x => x.id === c.dataset.posAdd && !x.archived);
      if (p) addPosItem(p);
    });
    sub.querySelectorAll("[data-pos-rem]").forEach(b => b.onclick = () => {
      captureDraftInputs(root);
      st.cart.splice(Number(b.dataset.posRem), 1);
      renderPOS(root, ctx);
    });
    sub.querySelectorAll("[data-pos-col]").forEach(sel => sel.onchange = () => {
      captureDraftInputs(root);
      const it = st.cart[Number(sel.dataset.posCol)];
      const pObj = store.products.find(x => x.id === it.productId);
      it.color = sel.value;
      const cvs = pObj ? getProdVariants(pObj).filter(v => String(v.color).trim().toLowerCase() === it.color.toLowerCase() && Number(v.qty) > 0) : [];
      if (cvs.length && !cvs.some(v => v.size === it.size)) it.size = cvs[0].size;
      const maxQ = pObj ? getVarAvail(pObj, it.color, it.size) : 1;
      if (it.qty > maxQ) it.qty = Math.max(1, maxQ);
      renderPOS(root, ctx);
    });
    sub.querySelectorAll("[data-pos-sz]").forEach(sel => sel.onchange = () => {
      captureDraftInputs(root);
      const it = st.cart[Number(sel.dataset.posSz)];
      const pObj = store.products.find(x => x.id === it.productId);
      it.size = sel.value;
      const maxQ = pObj ? getVarAvail(pObj, it.color, it.size) : 1;
      if (it.qty > maxQ) it.qty = Math.max(1, maxQ);
      renderPOS(root, ctx);
    });
    sub.querySelectorAll("[data-pos-dec]").forEach(b => b.onclick = () => {
      captureDraftInputs(root);
      const i = Number(b.dataset.posDec);
      if (st.cart[i].qty > 1) st.cart[i].qty--; else st.cart.splice(i, 1);
      renderPOS(root, ctx);
    });
    sub.querySelectorAll("[data-pos-inc]").forEach(b => b.onclick = () => {
      captureDraftInputs(root);
      const it = st.cart[Number(b.dataset.posInc)];
      const pObj = store.products.find(x => x.id === it.productId);
      const maxQ = pObj ? getVarAvail(pObj, it.color, it.size) : 0;
      if (it.qty < maxQ) { it.qty++; renderPOS(root, ctx); } else toast(`Only ${maxQ} left in ${it.color} / ${it.size}`);
    });
    sub.querySelector("#pos-scan").onkeydown = e => {
      if (e.key !== "Enter") return;
      captureDraftInputs(root);
      const q = sub.querySelector("#pos-scan").value.trim().toLowerCase();
      if (!q) return;
      // Strictly exclude archived products from POS scan
      const match = (store.products || []).find(p =>
        !p.archived && (
          (p.barcode || "").toLowerCase() === q ||
          (p.sku || "").toLowerCase() === q ||
          String(p.name || "").toLowerCase().includes(q)
        )
      );
      if (match) { addPosItem(match); } else toast("Active item not found");
    };

    const doSave = shouldPrint => {
      captureDraftInputs(root);
      if (!st.cart.length) { toast("Bill khaali hai!"); return; }
      const res = bil.createPosBill(store, {
        items: st.cart.slice(),
        discount: Number(st.disc) || 0,
        paymentMode: st.payMode,
        paidAmount: st.paidNow,
        customerName: st.cname,
        phone: st.cphone,
        note: st.note
      });
      if (!res.ok) { toast("⚠️ " + res.error); return; }
      st.cart = [];
      st.cname = "";
      st.cphone = "";
      st.disc = "0";
      st.paidNow = "";
      st.note = "";
      toast(`✅ Bill ${res.order.id} saved (${res.order.paymentStatus})!`);
      saveAndRefresh();
      if (shouldPrint && printInvoice) printInvoice(res.order);
    };

    sub.querySelector("#pos-save-only").onclick = () => doSave(false);
    sub.querySelector("#pos-complete").onclick = () => doSave(true);
  }

  function renderHistoryView(sub, root, ctx) {
    const { store, esc, fmt, toast, printInvoice, saveAndRefresh } = ctx;
    const bil = getBil();
    const all = (store.orders || []).slice().sort((a, b) => new Date(b.date) - new Date(a.date));

    const filtered = all.filter(o => {
      const isPos = o.channel === "POS" || o.source === "POS";
      const due = Number(o.dueAmount != null ? o.dueAmount : (o.paymentStatus === "Udhaar" ? o.total : 0));
      if (st.histFilter === "POS" && !isPos) return false;
      if (st.histFilter === "Paid" && (o.status === "Cancelled" || due > 0)) return false;
      if (st.histFilter === "Partial" && o.paymentStatus !== "Partial") return false;
      if (st.histFilter === "Udhaar" && !(due > 0 && o.status !== "Cancelled")) return false;
      if (st.histFilter === "Cancelled" && o.status !== "Cancelled") return false;
      if (st.histFilter === "Returned" && !(o.status === "Returned" || o.hasPartialReturn || o.hasExchange)) return false;
      if (st.histQ.trim()) {
        const q = st.histQ.trim().toLowerCase();
        const hay = [o.id, o.customerName, o.phone, o.paymentMode, o.status, (o.items || []).map(i => i.name).join(" ")].join(" ").toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const ordSvc = global.MB_SERVICES && global.MB_SERVICES.orders;
    const effPay = o => ordSvc ? ordSvc.getEffectivePaymentState(o) : { total: Number(o.total||0), due: Number(o.dueAmount != null ? o.dueAmount : (o.paymentStatus === "Udhaar" ? o.total : 0)), paid: Number(o.paidAmount != null ? o.paidAmount : (o.paymentStatus === "Udhaar" ? 0 : o.total)), label: o.paymentStatus || "-" };
    const activeAll = all.filter(o => o.status !== "Cancelled");
    const totalDue = activeAll.reduce((s, o) => s + effPay(o).due, 0);
    const totalCollected = activeAll.reduce((s, o) => s + effPay(o).paid, 0);

    sub.innerHTML = `
      <div class="rf-kpi-grid" style="margin-bottom:12px">
        <div class="rf-kpi"><div class="rf-kpi-ico">🧾</div><div><div class="rf-kpi-val">${filtered.length}</div><div class="rf-kpi-lbl">Matching Bills</div></div></div>
        <div class="rf-kpi"><div class="rf-kpi-ico">💰</div><div><div class="rf-kpi-val">${fmt(totalCollected)}</div><div class="rf-kpi-lbl">Collected</div></div></div>
        <div class="rf-kpi"><div class="rf-kpi-ico">⏳</div><div><div class="rf-kpi-val" style="color:${totalDue > 0 ? "#b91c1c" : "#1e4d3b"}">${fmt(totalDue)}</div><div class="rf-kpi-lbl">Pending Due</div></div></div>
      </div>
      <div class="rf-panel">
        <div class="rf-panel-head" style="gap:8px;flex-wrap:wrap">
          <h3>📜 Previous Bills &amp; Orders History</h3>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <input type="text" id="bh-q" value="${esc(st.histQ)}" placeholder="Search Bill / Name / Phone" style="padding:7px 10px;border:1px solid var(--rf-border);border-radius:8px;min-width:235px">
            <select id="bh-flt" style="padding:7px 10px;border:1px solid var(--rf-border);border-radius:8px">
              ${["All", "POS", "Paid", "Partial", "Udhaar", "Returned", "Cancelled"].map(f => `<option ${st.histFilter === f ? "selected" : ""}>${f}</option>`).join("")}
            </select>
          </div>
        </div>
        <div class="table-wrap"><table class="rf-table">
          <tr><th>Bill / Date</th><th>Channel</th><th>Customer</th><th>Items (Colour / Size)</th><th>Total / Paid / Due</th><th>Status</th><th>Actions</th></tr>
          ${filtered.length ? filtered.map(o => {
            const isPos = o.channel === "POS" || o.source === "POS";
            const ep = effPay(o);
            const due = ep.due;
            const paid = ep.paid;
            const histCnt = (store.billHistory || []).filter(h => h.billId === o.id).length;
            return `<tr>
              <td><strong>${esc(o.id)}</strong><br><small style="color:#64748b">${new Date(o.date).toLocaleDateString("en-IN")}</small></td>
              <td><span class="status-pill ${isPos ? "st-Delivered" : "st-Packed"}">${esc(o.channel || (isPos ? "POS" : "ONLINE"))}</span></td>
              <td><strong>${esc(o.customerName)}</strong><br><small>${esc(o.phone)}</small></td>
              <td style="font-size:12px">${(o.items || []).map(it => `${esc(it.name)} <small>(${esc(it.color || "Std")}/${esc(it.size)} × ${it.qty})</small>`).join("<br>")}</td>
              <td style="font-size:12px">
                <strong>${fmt(o.total)}</strong><br>
                <span style="color:#15803d">Paid ${fmt(paid)}</span>${due > 0 && o.status !== "Cancelled" ? `<br><span style="color:#b91c1c;font-weight:700">Due ${fmt(due)}</span>` : ""}
              </td>
              <td>
                <span class="status-pill st-${esc(o.status)}">${esc(o.status)}</span>
                <div style="font-size:10.5px;color:${/awaiting|verif|cod unpaid/i.test(ep.label) ? "#b45309" : "#64748b"};font-weight:${/awaiting|verif/i.test(ep.label) ? "700" : "400"};margin-top:2px">${esc(ep.label)}</div>
              </td>
              <td>
                <div style="display:flex;gap:4px;flex-wrap:wrap">
                  <button type="button" class="btn-soft" style="padding:3px 7px;font-size:11px" data-bh-print="${esc(o.id)}">Print</button>
                  ${due > 0 && o.status !== "Cancelled" ? `<button type="button" class="btn-forest" style="padding:3px 7px;font-size:11px" data-bh-pay="${esc(o.id)}">₹ Pay Due</button>` : ""}
                  ${o.status !== "Cancelled" ? `<button type="button" class="btn-soft" style="padding:3px 7px;font-size:11px" data-bh-edit="${esc(o.id)}">Edit</button>` : ""}
                  ${o.status !== "Cancelled" ? `<button type="button" class="btn-saffron" style="padding:3px 7px;font-size:11px" data-bh-ret="${esc(o.id)}">Return/Exch</button>` : ""}
                  <button type="button" class="btn-soft" style="padding:3px 7px;font-size:11px" data-bh-log="${esc(o.id)}">Log${histCnt ? " (" + histCnt + ")" : ""}</button>
                  ${o.status !== "Cancelled" ? `<button type="button" class="btn-danger" style="padding:3px 7px;font-size:11px" data-bh-cancel="${esc(o.id)}">Cancel</button>` : ""}
                </div>
              </td>
            </tr>`;
          }).join("") : `<tr><td colspan="7" style="text-align:center;color:#64748b;padding:20px">Koi matching bill nahi mila.</td></tr>`}
        </table></div>
      </div>
    `;

    sub.querySelector("#bh-q").oninput = e => { st.histQ = e.target.value; renderHistoryView(sub, root, ctx); };
    sub.querySelector("#bh-flt").onchange = e => { st.histFilter = e.target.value; renderHistoryView(sub, root, ctx); };

    sub.querySelectorAll("[data-bh-print]").forEach(b => b.onclick = () => {
      const o = store.orders.find(x => x.id === b.dataset.bhPrint);
      if (o && printInvoice) printInvoice(o);
    });
    sub.querySelectorAll("[data-bh-pay]").forEach(b => b.onclick = () => openPayDueModal(b.dataset.bhPay, ctx));
    sub.querySelectorAll("[data-bh-edit]").forEach(b => b.onclick = () => openBillEditModal(b.dataset.bhEdit, ctx));
    sub.querySelectorAll("[data-bh-ret]").forEach(b => b.onclick = () => openReturnExchangeModal(b.dataset.bhRet, ctx));
    sub.querySelectorAll("[data-bh-log]").forEach(b => b.onclick = () => openBillHistoryModal(b.dataset.bhLog, ctx));
    sub.querySelectorAll("[data-bh-cancel]").forEach(b => b.onclick = () => {
      const o = store.orders.find(x => x.id === b.dataset.bhCancel);
      if (!o) return;
      ctx.openModal(`Cancel Bill ${o.id} (Full Reversal)`, `
        <p style="font-size:13px;color:#475569;margin-top:0">Bill <strong>${esc(o.id)}</strong> delete nahi hoga. Exact Colour+Size stock wapas add hoga, pending Due reverse hoga, aur collected payment Refund record hogi.</p>
        <div class="form-field"><label>Cancel Reason *</label><input id="bc-reason" placeholder="e.g. Customer cancelled / Wrong entry"></div>
        <button type="button" class="btn-danger" style="width:100%" id="bc-confirm">Confirm Cancel &amp; Reverse</button>
      `, "narrow");
      document.getElementById("bc-confirm").onclick = () => {
        const reason = (document.getElementById("bc-reason").value || "").trim() || "Cancelled by Owner";
        const res = bil.cancelBillWithReversal(store, o.id, reason);
        if (!res.ok) { toast("⚠️ " + res.error); return; }
        ctx.closeModal();
        toast(`🔄 Bill ${o.id} cancelled & reversed!`);
        saveAndRefresh();
      };
    });
  }

  function renderReturnsView(sub, root, ctx) {
    const { store, esc, fmt } = ctx;
    const list = store.returns || [];
    sub.innerHTML = `
      <div class="rf-panel">
        <div class="rf-panel-head">
          <h3>🔄 Returns &amp; Exchanges Register (${list.length})</h3>
          <button type="button" class="btn-soft" id="ret-go-hist">Select Bill to Return/Exchange</button>
        </div>
        <div class="table-wrap"><table class="rf-table">
          <tr><th>ID / Date</th><th>Bill</th><th>Type</th><th>Returned Items</th><th>Exchanged Items</th><th>Net / Settlement</th><th>Reason</th></tr>
          ${list.length ? list.map(r => `<tr>
            <td><strong>${esc(r.id)}</strong><br><small>${new Date(r.date).toLocaleDateString("en-IN")}</small></td>
            <td><strong>${esc(r.billId)}</strong><br><small>${esc(r.customerName)}</small></td>
            <td><span class="status-pill ${r.type === "EXCHANGE" ? "st-Packed" : "st-Returned"}">${esc(r.type)}</span></td>
            <td style="font-size:12px">${(r.returnedItems || []).map(it => `${esc(it.name)} (${esc(it.color)}/${esc(it.size)} × ${it.qty})`).join("<br>")}</td>
            <td style="font-size:12px">${(r.exchangeItems || []).length ? r.exchangeItems.map(it => `${esc(it.name)} (${esc(it.color)}/${esc(it.size)} × ${it.qty})`).join("<br>") : "—"}</td>
            <td style="font-size:12px">
              <strong>Net: ${r.netDiff >= 0 ? "+" : "−"}${fmt(Math.abs(r.netDiff || 0))}</strong>
              ${r.refundCash > 0 ? `<br><span style="color:#b91c1c">Refund ${fmt(r.refundCash)} (${esc(r.refundMode)})</span>` : ""}
              ${r.dueAdjusted > 0 ? `<br><span style="color:#0369a1">Due Adj ${fmt(r.dueAdjusted)}</span>` : ""}
              ${r.extraCollected > 0 ? `<br><span style="color:#15803d">Extra Paid ${fmt(r.extraCollected)}</span>` : ""}
              ${r.extraDueAdded > 0 ? `<br><span style="color:#b91c1c">Extra Due ${fmt(r.extraDueAdded)}</span>` : ""}
            </td>
            <td style="font-size:12px">${esc(r.reason || "-")}</td>
          </tr>`).join("") : `<tr><td colspan="7" style="text-align:center;color:#64748b;padding:20px">Abhi koi return ya exchange record nahi hai.</td></tr>`}
        </table></div>
      </div>
    `;
    sub.querySelector("#ret-go-hist").onclick = () => {
      st.view = "history";
      renderPOS(root, ctx);
    };
  }

  function openPayDueModal(billId, ctx) {
    const { store, esc, fmt, toast, openModal, closeModal, saveAndRefresh } = ctx;
    const bil = getBil();
    const o = store.orders.find(x => x.id === billId);
    if (!o) return;
    const due = Number(o.dueAmount != null ? o.dueAmount : (o.paymentStatus === "Udhaar" ? o.total : 0));
    openModal(`Collect Due — ${o.id}`, `
      <div style="font-size:13px;margin-bottom:10px">Customer: <strong>${esc(o.customerName)}</strong> • Pending Due: <strong style="color:#b91c1c">${fmt(due)}</strong></div>
      <div class="form-field"><label>Amount Received (₹)</label><input type="number" id="pd-amt" value="${due}" min="1" max="${due}"></div>
      <div class="form-field"><label>Mode</label><select id="pd-mode"><option>Cash</option><option>UPI</option><option>Card</option><option>Bank</option></select></div>
      <div class="form-field"><label>Note</label><input id="pd-note" placeholder="Due payment received"></div>
      <button type="button" class="btn-forest" style="width:100%" id="pd-save">Record Payment</button>
    `, "narrow");
    document.getElementById("pd-save").onclick = () => {
      const res = bil.recordBillPayment(store, o.id, {
        amount: Number(document.getElementById("pd-amt").value) || 0,
        mode: document.getElementById("pd-mode").value,
        note: document.getElementById("pd-note").value.trim()
      });
      if (!res.ok) { toast("⚠️ " + res.error); return; }
      closeModal();
      toast(`✅ Payment saved! Remaining due: ${fmt(res.order.dueAmount)}`);
      saveAndRefresh();
    };
  }

  function openBillHistoryModal(billId, ctx) {
    const { store, esc, openModal } = ctx;
    const logs = (store.billHistory || []).filter(h => h.billId === billId);
    openModal(`Audit History — ${billId}`, `
      ${logs.length ? logs.map(h => `
        <div style="border:1px solid var(--rf-border);border-radius:8px;padding:10px;margin-bottom:8px;font-size:12.5px">
          <div style="display:flex;justify-content:space-between"><strong>${esc(h.action)}</strong><small style="color:#64748b">${new Date(h.date).toLocaleString("en-IN")}</small></div>
          <div style="margin-top:3px;color:#334155">${esc(h.reason || "")}</div>
          ${h.after ? `<div style="margin-top:4px;font-size:11.5px;color:#64748b">Total: ₹${h.after.total} • Paid: ₹${h.after.paidAmount} • Due: ₹${h.after.dueAmount} • Status: ${esc(h.after.status)}</div>` : ""}
        </div>`).join("") : `<div style="color:#64748b;font-size:13px">Is bill ke liye abhi koi edit/history log nahi hai.</div>`}
    `, "narrow");
  }

  function openBillEditModal(billId, ctx) {
    const { store, esc, fmt, toast, openModal, closeModal, saveAndRefresh } = ctx;
    const bil = getBil();
    const o = store.orders.find(x => x.id === billId);
    if (!o) return;
    let draft = (o.items || []).map(it => ({ ...it }));
    const curPaid = Number(o.paidAmount != null ? o.paidAmount : (o.paymentStatus === "Udhaar" ? 0 : o.total));

    const draw = () => {
      const sub = draft.reduce((s, it) => s + Number(it.price) * Number(it.qty), 0);
      openModal(`Edit Bill — ${o.id}`, `
        <div class="form-grid">
          <div class="form-field"><label>Customer Name</label><input id="be-name" value="${esc(o.customerName)}"></div>
          <div class="form-field"><label>Phone</label><input id="be-phone" maxlength="10" value="${esc(o.phone === "-" ? "" : o.phone)}"></div>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin:6px 0">
          <span style="font-size:12px;font-weight:700">Line Items (Subtotal: ${fmt(sub)})</span>
          <button type="button" class="btn-soft" id="be-add-open" style="padding:3px 8px;font-size:11px">+ Add Item</button>
        </div>
        <div id="be-add-bar" style="display:none;gap:6px;flex-wrap:wrap;background:#f8fafc;padding:8px;border:1px solid var(--rf-border);border-radius:8px;margin-bottom:8px">
          <select id="be-add-pid" style="flex:1;min-width:150px;padding:5px;border:1px solid var(--rf-border);border-radius:6px;font-size:11.5px">${(store.products||[]).filter(p=>!p.archived).map(p=>`<option value="${esc(p.id)}">${esc(p.name)} (${fmt(p.price)})</option>`).join("")}</select>
          <button type="button" class="btn-forest" id="be-add-go" style="padding:4px 9px;font-size:11px">Add</button>
        </div>
        <div id="be-items" style="margin-bottom:8px">
          ${draft.map((it, idx) => `
            <div style="display:flex;gap:6px;align-items:center;margin-bottom:6px;font-size:12px">
              <div style="flex:1">${esc(it.name)} <small>(${esc(it.color || "Std")}/${esc(it.size)})</small></div>
              <input type="number" min="1" data-be-qty="${idx}" value="${it.qty}" style="width:60px;padding:4px;border:1px solid var(--rf-border);border-radius:6px">
              <strong style="width:70px;text-align:right">${fmt(it.price * it.qty)}</strong>
              <button type="button" class="btn-danger" style="padding:2px 6px;font-size:11px" data-be-rem="${idx}">✕</button>
            </div>`).join("")}
        </div>
        <div class="form-grid">
          <div class="form-field"><label>Discount (₹)</label><input type="number" id="be-disc" value="${Number(o.discount || 0)}" min="0"></div>
          <div class="form-field"><label>Paid Amount (₹)</label><input type="number" id="be-paid" value="${curPaid}" min="0"></div>
          <div class="form-field"><label>Payment Mode</label><select id="be-mode">${["Cash", "UPI", "Card", "Udhaar (Credit)"].map(m => `<option ${o.paymentMode === m ? "selected" : ""}>${m}</option>`).join("")}</select></div>
        </div>
        <div class="form-field"><label>Edit Reason *</label><input id="be-reason" placeholder="e.g. Discount updated / Qty corrected"></div>
        <button type="button" class="btn-forest" style="width:100%" id="be-save">Save Bill Edit</button>
      `, "wide");
      document.querySelectorAll("[data-be-qty]").forEach(inp => inp.onchange = () => {
        const i = Number(inp.dataset.beQty);
        draft[i].qty = Math.max(1, Math.floor(Number(inp.value) || 1));
        draw();
      });
      document.querySelectorAll("[data-be-rem]").forEach(b => b.onclick = () => {
        if (draft.length <= 1) { toast("Kam se kam 1 item hona chahiye."); return; }
        draft.splice(Number(b.dataset.beRem), 1);
        draw();
      });
      document.getElementById("be-add-open").onclick = () => {
        const bar = document.getElementById("be-add-bar");
        bar.style.display = bar.style.display === "none" ? "flex" : "none";
      };
      document.getElementById("be-add-go").onclick = () => {
        const pid = document.getElementById("be-add-pid").value;
        const p = (store.products || []).find(x => x.id === pid);
        if (!p) return;
        const fv = getProdVariants(p).find(v => Number(v.qty) > 0) || getProdVariants(p)[0] || { color: "Standard", size: "Free" };
        draft.push({ productId: p.id, sku: p.sku || p.id, name: p.name, color: fv.color, size: fv.size, qty: 1, price: p.price, costPrice: p.costPrice || 0, gst: p.gst || 5 });
        draw();
      };
      document.getElementById("be-save").onclick = () => {
        const res = bil.editPosBill(store, o.id, {
          customerName: document.getElementById("be-name").value,
          phone: document.getElementById("be-phone").value,
          items: draft,
          discount: Number(document.getElementById("be-disc").value) || 0,
          paidAmount: document.getElementById("be-paid").value,
          paymentMode: document.getElementById("be-mode").value
        }, document.getElementById("be-reason").value);
        if (!res.ok) { toast("⚠️ " + res.error); return; }
        closeModal();
        toast(`✅ Bill ${o.id} edited (v${res.order.editCount})!`);
        saveAndRefresh();
      };
    };
    draw();
  }

  function openReturnExchangeModal(billId, ctx) {
    const { store, esc, fmt, toast, openModal, closeModal, saveAndRefresh } = ctx;
    const bil = getBil();
    const o = store.orders.find(x => x.id === billId);
    if (!o) return;
    const returnable = bil.getReturnableItems(store, billId);
    if (!returnable.some(x => x.returnableQty > 0)) {
      toast("Is bill ke sabhi items pehle hi return ho chuke hain.");
      return;
    }

    const activeProducts = (store.products || []).filter(p => !p.archived);
    let exType = "RETURN";
    let retQtys = returnable.map(() => 0);
    let exPid = activeProducts[0] ? activeProducts[0].id : "";
    let exCol = activeProducts[0] ? getProdColors(activeProducts[0])[0] : "Standard";
    let exSize = activeProducts[0] ? (getProdVariants(activeProducts[0])[0] || { size: "Free" }).size : "Free";
    let exQty = 1;

    const draw = () => {
      const pObj = activeProducts.find(p => p.id === exPid);
      const cols = pObj ? getProdColors(pObj) : ["Standard"];
      if (!cols.some(c => c.toLowerCase() === String(exCol).toLowerCase())) exCol = cols[0];
      const szVars = pObj ? getProdVariants(pObj).filter(v => String(v.color).trim().toLowerCase() === String(exCol).toLowerCase()) : [];
      if (szVars.length && !szVars.some(v => v.size === exSize)) exSize = szVars[0].size;

      const retTotal = returnable.reduce((s, it, i) => s + it.price * (Number(retQtys[i]) || 0), 0);
      const exTotal = exType === "EXCHANGE" && pObj ? Number(pObj.price || 0) * (Number(exQty) || 0) : 0;
      const net = exTotal - retTotal;

      openModal(`Return / Exchange — ${o.id}`, `
        <div style="display:flex;gap:8px;margin-bottom:10px">
          <button type="button" class="${exType === "RETURN" ? "btn-forest" : "btn-soft"}" id="rx-mode-ret" style="flex:1">↩️ Return Only</button>
          <button type="button" class="${exType === "EXCHANGE" ? "btn-saffron" : "btn-soft"}" id="rx-mode-ex" style="flex:1">🔄 Exchange</button>
        </div>
        <div style="font-size:12px;font-weight:700;margin-bottom:6px">1. Original Bill Items (Select Return Qty)</div>
        ${returnable.map((it, idx) => `
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid var(--rf-border);font-size:12px">
            <div style="flex:1"><strong>${esc(it.name)}</strong><br><small>${esc(it.color)} / ${esc(it.size)} • Sold ${it.soldQty}, Left ${it.returnableQty} • ${fmt(it.price)}</small></div>
            <input type="number" min="0" max="${it.returnableQty}" value="${retQtys[idx]}" data-rx-q="${idx}" ${it.returnableQty === 0 ? "disabled" : ""} style="width:62px;padding:5px;border:1px solid var(--rf-border);border-radius:6px">
          </div>`).join("")}

        ${exType === "EXCHANGE" ? `
          <div style="font-size:12px;font-weight:700;margin:12px 0 6px">2. Replacement Product (New Exact Variant)</div>
          <div class="form-grid">
            <div class="form-field"><label>Product</label>
              <select id="rx-pid">${activeProducts.map(p => `<option value="${esc(p.id)}" ${p.id === exPid ? "selected" : ""}>${esc(p.name)} (${fmt(p.price)})</option>`).join("")}</select>
            </div>
            <div class="form-field"><label>Colour</label>
              <select id="rx-col">${cols.map(c => `<option value="${esc(c)}" ${c === exCol ? "selected" : ""}>${esc(c)}</option>`).join("")}</select>
            </div>
            <div class="form-field"><label>Size (Avail)</label>
              <select id="rx-sz">${szVars.map(v => `<option value="${esc(v.size)}" ${v.size === exSize ? "selected" : ""}>${esc(v.size)} (${v.qty})</option>`).join("")}</select>
            </div>
            <div class="form-field"><label>Qty</label><input type="number" min="1" id="rx-eq" value="${exQty}"></div>
          </div>
        ` : ""}

        <div style="background:#f8fafc;border:1px solid var(--rf-border);border-radius:8px;padding:10px;margin:10px 0;font-size:13px">
          Return Value: <strong>${fmt(retTotal)}</strong> ${exType === "EXCHANGE" ? `• New Item: <strong>${fmt(exTotal)}</strong>` : ""}<br>
          Net: <strong style="color:${net > 0 ? "#15803d" : "#b91c1c"}">${net < 0 ? "Refund / Credit " + fmt(Math.abs(net)) : net > 0 ? "Customer Pays Extra " + fmt(net) : "Even Exchange (₹0)"}</strong>
        </div>

        <div class="form-grid">
          <div class="form-field"><label>Refund / Settlement Mode</label>
            <select id="rx-mode">
              <option>Cash</option><option>UPI</option><option>Khata Credit</option><option>Udhaar (Credit)</option>
            </select>
          </div>
          <div class="form-field"><label>Reason *</label><input id="rx-reason" placeholder="Size issue / Defective / Choice change"></div>
        </div>
        <button type="button" class="btn-forest" style="width:100%" id="rx-save">Confirm ${exType === "EXCHANGE" ? "Exchange" : "Return"}</button>
      `, "wide");

      document.getElementById("rx-mode-ret").onclick = () => { exType = "RETURN"; draw(); };
      document.getElementById("rx-mode-ex").onclick = () => { exType = "EXCHANGE"; draw(); };
      document.querySelectorAll("[data-rx-q]").forEach(inp => inp.onchange = () => {
        const i = Number(inp.dataset.rxQ);
        retQtys[i] = Math.max(0, Math.min(returnable[i].returnableQty, Math.floor(Number(inp.value) || 0)));
        draw();
      });
      if (exType === "EXCHANGE") {
        document.getElementById("rx-pid").onchange = e => { exPid = e.target.value; draw(); };
        document.getElementById("rx-col").onchange = e => { exCol = e.target.value; draw(); };
        document.getElementById("rx-sz").onchange = e => { exSize = e.target.value; };
        document.getElementById("rx-eq").onchange = e => { exQty = Math.max(1, Math.floor(Number(e.target.value) || 1)); draw(); };
      }
      document.getElementById("rx-save").onclick = () => {
        const returnedItems = returnable
          .map((it, i) => ({ productId: it.productId, color: it.color, size: it.size, qty: retQtys[i] }))
          .filter(x => x.qty > 0);
        const exchangeItems = exType === "EXCHANGE" && exPid
          ? [{ productId: exPid, color: exCol, size: exSize, qty: exQty }]
          : [];
        const res = bil.processReturnOrExchange(store, {
          billId: o.id,
          type: exType,
          returnedItems,
          exchangeItems,
          refundMode: document.getElementById("rx-mode").value,
          reason: document.getElementById("rx-reason").value.trim() || `${exType} processed`
        });
        if (!res.ok) { toast("⚠️ " + res.error); return; }
        closeModal();
        toast(`✅ ${exType} ${res.record.id} completed!`);
        saveAndRefresh();
      };
    };
    draw();
  }

  global.MB_MODULES = global.MB_MODULES || {};
  global.MB_MODULES.billingUI = {
    renderPOS,
    openPayDueModal,
    openBillHistoryModal,
    openBillEditModal,
    openReturnExchangeModal
  };
})(window);
