/* ============================================================================
 * फाइल का नाम: ऑर्डर-प्रबंधन-की-स्क्रीन.js
 * पुराना नाम: modules/orders/orders-ui.js
 * मॉड्यूल रजिस्ट्रेशन: window.MB_MODULES.ordersUI
 * मुख्य काम: सभी ऑर्डरों की लिस्ट, चैनल/स्टेटस/पेमेंट फिल्टर, बल्क स्टेटस अपडेट और ऑर्डर टाइमलाइन UI स्क्रीन।
 * संबंधित मॉड्यूल: सभी-ऑर्डर-का-प्रबंधन-करना.js
 * बजट: ₹0 (100% Free • Vanilla JS • Offline PWA • GitHub Pages Safe)
 * ========================================================================== */
/* ============================================================================
 * MINI BAZAAR — Modular UI: modules/orders/orders-ui.js
 * Phase 3 (100% Free • Vanilla JS • GitHub Pages Safe)
 * Unified Orders Management (ONLINE + POS + B2B): Search, Channel/Status/
 * Payment/Date Filters, Processing status, Timeline modal, Bulk status update,
 * honest Payment State badges, and quick shortcuts.
 * ========================================================================== */
(function (global) {
  "use strict";

  const st = {
    q: "",
    channel: "All",
    status: "All",
    payFilter: "All",
    from: "",
    to: "",
    selected: new Set()
  };

  function getOrdSvc() { return global.MB_SERVICES && global.MB_SERVICES.orders; }

  function renderOrders(root, ctx) {
    const { store, esc, fmt, C, toast, openModal, printInvoice, goTab, saveAndRefresh } = ctx;
    const ordSvc = getOrdSvc();
    const all = (store.orders || []).slice().sort((a, b) => new Date(b.date) - new Date(a.date));

    const cnt = {
      newCnt: all.filter(o => o.status === "New").length,
      procCnt: all.filter(o => ["Confirmed", "Processing", "Packed"].includes(o.status)).length,
      shipCnt: all.filter(o => o.status === "Shipped").length,
      delCnt: all.filter(o => o.status === "Delivered").length,
      verCnt: all.filter(o => ordSvc && /awaiting|verif/i.test(ordSvc.getEffectivePaymentState(o).label)).length,
      badCnt: all.filter(o => o.status === "Cancelled" || o.status === "Returned").length
    };

    const filtered = all.filter(o => {
      const ch = ordSvc ? ordSvc.getOrderChannel(o) : (o.source || "ONLINE");
      const ps = ordSvc ? ordSvc.getEffectivePaymentState(o) : { label: o.paymentStatus || "-" };
      if (st.channel !== "All" && ch !== st.channel) return false;
      if (st.status !== "All" && o.status !== st.status) return false;
      if (st.payFilter === "Awaiting" && !/awaiting|verif|cod unpaid/i.test(ps.label)) return false;
      if (st.payFilter === "Due" && !(ps.due > 0)) return false;
      if (st.payFilter === "Paid" && !(/paid|verified/i.test(ps.label) && ps.due === 0)) return false;
      const d = (o.date || "").slice(0, 10);
      if (st.from && d < st.from) return false;
      if (st.to && d > st.to) return false;
      if (st.q.trim()) {
        const q = st.q.trim().toLowerCase();
        const hay = [o.id, o.customerName, o.phone, o.retailerShop, o.utrNumber, (o.items || []).map(i => `${i.name} ${i.sku || ""}`).join(" ")].join(" ").toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    root.innerHTML = `
      <div class="rf-kpi-grid" style="margin-bottom:12px">
        <div class="rf-kpi"><div class="rf-kpi-ico">🆕</div><div><div class="rf-kpi-val">${cnt.newCnt}</div><div class="rf-kpi-lbl">New Orders</div></div></div>
        <div class="rf-kpi"><div class="rf-kpi-ico">⚙️</div><div><div class="rf-kpi-val">${cnt.procCnt}</div><div class="rf-kpi-lbl">Processing / Packed</div></div></div>
        <div class="rf-kpi"><div class="rf-kpi-ico">🚚</div><div><div class="rf-kpi-val">${cnt.shipCnt}</div><div class="rf-kpi-lbl">Shipped</div></div></div>
        <div class="rf-kpi"><div class="rf-kpi-ico">⏳</div><div><div class="rf-kpi-val" style="color:${cnt.verCnt > 0 ? "#d97706" : "#1e4d3b"}">${cnt.verCnt}</div><div class="rf-kpi-lbl">Awaiting Verify</div></div></div>
      </div>

      <div class="rf-panel">
        <div class="rf-panel-head" style="gap:8px;flex-wrap:wrap">
          <h3>📦 All Orders (${filtered.length} / ${all.length})</h3>
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
            <select id="ord-bulk-st" style="padding:6px 8px;border:1px solid var(--rf-border);border-radius:8px;font-size:12px">
              ${(ordSvc ? ordSvc.ORDER_STATUSES : ["Confirmed", "Processing", "Packed", "Shipped", "Delivered"]).map(s => `<option value="${s}">${s}</option>`).join("")}
            </select>
            <button type="button" class="btn-soft" id="ord-bulk-go" style="padding:6px 10px;font-size:12px">Bulk Update (${st.selected.size})</button>
          </div>
        </div>

        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(135px,1fr));gap:6px;margin-bottom:10px">
          <input id="ord-q" value="${esc(st.q)}" placeholder="Search ID / phone..." style="padding:7px 10px;border:1px solid var(--rf-border);border-radius:8px;min-width:165px">
          <select id="ord-ch" style="padding:7px 8px;border:1px solid var(--rf-border);border-radius:8px">
            ${["All", "ONLINE", "POS", "B2B"].map(c => `<option ${st.channel === c ? "selected" : ""}>${c}</option>`).join("")}
          </select>
          <select id="ord-st" style="padding:7px 8px;border:1px solid var(--rf-border);border-radius:8px">
            <option value="All">All Status</option>
            ${(ordSvc ? ordSvc.ORDER_STATUSES : []).map(s => `<option ${st.status === s ? "selected" : ""}>${s}</option>`).join("")}
          </select>
          <select id="ord-pf" style="padding:7px 8px;border:1px solid var(--rf-border);border-radius:8px">
            <option value="All" ${st.payFilter === "All" ? "selected" : ""}>All Payment</option>
            <option value="Awaiting" ${st.payFilter === "Awaiting" ? "selected" : ""}>Awaiting Verify / COD</option>
            <option value="Due" ${st.payFilter === "Due" ? "selected" : ""}>Has Due</option>
            <option value="Paid" ${st.payFilter === "Paid" ? "selected" : ""}>Paid / Verified</option>
          </select>
          <input type="date" id="ord-from" value="${esc(st.from)}" style="padding:6px;border:1px solid var(--rf-border);border-radius:8px">
          <input type="date" id="ord-to" value="${esc(st.to)}" style="padding:6px;border:1px solid var(--rf-border);border-radius:8px">
        </div>

        <div class="table-wrap"><table class="rf-table">
          <tr><th><input type="checkbox" id="ord-chk-all"></th><th>Order / Channel</th><th>Customer</th><th>Items (Colour / Size)</th><th>Total / Payment</th><th>Status</th><th>Action</th></tr>
          ${filtered.length ? filtered.map(o => {
            const ch = ordSvc ? ordSvc.getOrderChannel(o) : (o.source || "ONLINE");
            const ps = ordSvc ? ordSvc.getEffectivePaymentState(o) : { total: o.total, paid: o.total, due: 0, label: o.paymentStatus || "-" };
            const isLegacyB2B = ch === "B2B" && o.stockDeducted !== true && !(ordSvc && ordSvc.hasRecordedSaleMovement(store, o.id));
            return `<tr>
              <td><input type="checkbox" data-ochk="${esc(o.id)}" ${st.selected.has(o.id) ? "checked" : ""}></td>
              <td><strong>${esc(o.id)}</strong><br><span class="status-pill ${ch === "B2B" ? "st-Delivered" : ch === "POS" ? "st-New" : "st-Packed"}" style="font-size:9.5px">${esc(ch)}</span> <small style="color:#64748b">${new Date(o.date).toLocaleDateString("en-IN")}</small>${isLegacyB2B ? `<br><small style="color:#d97706">Legacy B2B</small>` : ""}</td>
              <td><strong>${esc(o.customerName)}</strong><br><small>${esc(o.phone)}</small><br><small style="color:#64748b">${esc(o.paymentMode)}</small></td>
              <td>${(o.items || []).map(it => {
                const pr = store.products.find(p => p.id === it.productId);
                return `<div style="display:flex;align-items:center;gap:5px;margin-bottom:3px">
                  <img src="${pr ? C.getProductImage(pr) : (C.ASSETS[it.imgKey] || "")}" alt="" style="width:28px;height:28px;object-fit:contain;border:1px solid #eee;border-radius:4px;flex-shrink:0">
                  <span style="font-size:11.5px;max-width:200px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(it.name)} (${esc(it.color || "Std")}/<b>${esc(it.size)}</b>×${it.qty})</span>
                </div>`;
              }).join("")}</td>
              <td style="font-size:12px">
                <strong>${fmt(o.total)}</strong><br>
                <span style="font-weight:700;color:${/awaiting|verif|udhaar|cod unpaid/i.test(ps.label) ? "#b45309" : ps.due > 0 ? "#b91c1c" : "#15803d"}">${esc(ps.label)}</span>
                ${ps.due > 0 && o.status !== "Cancelled" ? `<br><small style="color:#b91c1c">Due ${fmt(ps.due)}</small>` : ""}
              </td>
              <td>
                <select data-ostatus="${esc(o.id)}" class="status-pill st-${esc(o.status)}" style="border:1px solid #cbd5e1;padding:4px 6px">
                  ${(ordSvc ? ordSvc.ORDER_STATUSES : []).map(s => `<option value="${s}" ${o.status === s ? "selected" : ""}>${s}</option>`).join("")}
                </select>
              </td>
              <td>
                <div style="display:flex;gap:4px;flex-wrap:wrap">
                  <button type="button" class="btn-soft" style="padding:3px 7px;font-size:11px" data-opinv="${esc(o.id)}">Bill</button>
                  <button type="button" class="btn-soft" style="padding:3px 7px;font-size:11px" data-otl="${esc(o.id)}">Timeline</button>
                  ${goTab ? `<button type="button" class="btn-soft" style="padding:3px 7px;font-size:11px" data-oshp="1">Ship</button>` : ""}
                  ${o.phone && o.phone.replace(/\D/g, "").length >= 10 ? `<a class="btn-wa" style="padding:3px 7px;font-size:11px" target="_blank" rel="noopener" href="https://wa.me/91${esc(o.phone.replace(/\D/g, "").slice(-10))}?text=${encodeURIComponent("Namaste " + o.customerName + "! Aapka order " + o.id + " ab " + o.status + " status par hai. — " + store.settings.shopName)}">WA</a>` : ""}
                </div>
              </td>
            </tr>`;
          }).join("") : `<tr><td colspan="7" style="text-align:center;color:#64748b;padding:22px">Koi matching order nahi mila.</td></tr>`}
        </table></div>
      </div>`;

    root.querySelector("#ord-q").oninput = e => { st.q = e.target.value; renderOrders(root, ctx); };
    root.querySelector("#ord-ch").onchange = e => { st.channel = e.target.value; renderOrders(root, ctx); };
    root.querySelector("#ord-st").onchange = e => { st.status = e.target.value; renderOrders(root, ctx); };
    root.querySelector("#ord-pf").onchange = e => { st.payFilter = e.target.value; renderOrders(root, ctx); };
    root.querySelector("#ord-from").onchange = e => { st.from = e.target.value; renderOrders(root, ctx); };
    root.querySelector("#ord-to").onchange = e => { st.to = e.target.value; renderOrders(root, ctx); };

    root.querySelector("#ord-chk-all").onchange = e => {
      if (e.target.checked) filtered.forEach(o => st.selected.add(o.id));
      else filtered.forEach(o => st.selected.delete(o.id));
      renderOrders(root, ctx);
    };
    root.querySelectorAll("[data-ochk]").forEach(cb => cb.onchange = () => {
      if (cb.checked) st.selected.add(cb.dataset.ochk); else st.selected.delete(cb.dataset.ochk);
      root.querySelector("#ord-bulk-go").textContent = `Bulk Update (${st.selected.size})`;
    });
    root.querySelector("#ord-bulk-go").onclick = () => {
      if (!st.selected.size) { toast("Pehle kam se kam 1 order select karein."); return; }
      const targetSt = root.querySelector("#ord-bulk-st").value;
      const res = ordSvc.bulkChangeOrderStatus(store, Array.from(st.selected), targetSt, `Bulk update to ${targetSt}`);
      st.selected.clear();
      toast(`✅ Updated: ${res.updated.length}${res.skipped.length ? ` • Skipped: ${res.skipped.length}` : ""}`);
      saveAndRefresh();
    };
    root.querySelectorAll("[data-ostatus]").forEach(sel => sel.onchange = () => {
      const res = ordSvc.changeOrderStatus(store, sel.dataset.ostatus, sel.value);
      if (!res.ok) { toast("⚠️ " + res.error); renderOrders(root, ctx); return; }
      if (res.phantomRestoreSkipped) toast("⚠️ Legacy B2B order cancelled (stock restore skipped — prior Sale movement missing).");
      else toast(`✅ Order ${sel.dataset.ostatus} → ${sel.value}`);
      saveAndRefresh();
    });
    root.querySelectorAll("[data-opinv]").forEach(b => b.onclick = () => {
      const o = store.orders.find(x => x.id === b.dataset.opinv);
      if (o && printInvoice) printInvoice(o);
    });
    root.querySelectorAll("[data-oshp]").forEach(b => b.onclick = () => goTab && goTab("shipping"));
    root.querySelectorAll("[data-otl]").forEach(b => b.onclick = () => {
      const o = store.orders.find(x => x.id === b.dataset.otl);
      if (!o) return;
      const hist = (o.statusHistory || []).slice().reverse();
      openModal(`Order Timeline — ${o.id}`, `
        ${ordSvc.renderMiniTimelineHtml(o)}
        <div style="margin-top:12px">
          ${hist.length ? hist.map(h => `
            <div style="border-left:3px solid #10b981;padding:6px 10px;margin-bottom:8px;background:#f8fafc;border-radius:0 8px 8px 0;font-size:12.5px">
              <strong>${esc(h.from || "START")} → ${esc(h.to)}</strong> <small style="color:#64748b">• ${new Date(h.date).toLocaleString("en-IN")}</small>
              <div style="color:#475569">${esc(h.note || "")}</div>
            </div>`).join("") : `<div style="color:#64748b;font-size:12.5px">Current status: <strong>${esc(o.status)}</strong> (no prior history recorded yet).</div>`}
        </div>
      `, "narrow");
    });
  }

  global.MB_MODULES = global.MB_MODULES || {};
  global.MB_MODULES.ordersUI = { renderOrders };
})(window);
