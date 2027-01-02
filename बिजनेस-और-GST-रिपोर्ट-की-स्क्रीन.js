/* ============================================================================
 * फाइल का नाम: बिजनेस-और-GST-रिपोर्ट-की-स्क्रीन.js
 * पुराना नाम: modules/finance/reports-ui.js
 * मॉड्यूल रजिस्ट्रेशन: window.MB_MODULES.reportsUI
 * मुख्य काम: तारीख के अनुसार Sales Report, Estimated Profit Report और GST Slab-wise Records (Print GST Summary व CSV सहित)।
 * संबंधित मॉड्यूल: दुकान-की-आमदनी-और-खर्च-का-हिसाब-रखना.js
 * बजट: ₹0 (100% Free • Vanilla JS • Offline PWA • GitHub Pages Safe)
 * ========================================================================== */
/* ============================================================================
 * MINI BAZAAR — Modular UI: modules/finance/reports-ui.js
 * Phase 4 (100% Free • ₹0/Month • Vanilla JS • GitHub Pages Safe)
 * 3 Separate Date-Wise Financial Reports:
 *   1) Sales Report (Gross, Discount, Returns, Net, Channel, Mode, Daily)
 *   2) Estimated Profit Report (Net Sales, COGS, Gross Profit, Purchase Cost
 *      separate, Operating Expenses by Category, Estimated Net Profit)
 *   3) GST Records (Slab-wise Taxable, CGST, SGST, Total GST, B2B/B2C + Note)
 * ========================================================================== */
(function (global) {
  "use strict";

  const st = {
    tab: "sales", // sales | profit | gst
    from: "",
    to: ""
  };

  function getFin() { return global.MB_SERVICES && global.MB_SERVICES.finance; }

  function dlText(text, file) {
    const blob = new Blob([text], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = file;
    document.body.appendChild(a); a.click();
    setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 900);
  }

  function presetRange(kind) {
    const now = new Date();
    const t = now.toISOString().slice(0, 10);
    if (kind === "today") return { from: t, to: t };
    if (kind === "7d") { const d = new Date(now); d.setDate(d.getDate() - 6); return { from: d.toISOString().slice(0, 10), to: t }; }
    if (kind === "month") return { from: t.slice(0, 8) + "01", to: t };
    return { from: "", to: "" };
  }

  function renderReports(root, ctx) {
    const { store, esc, fmt, toast, openModal, closeModal, saveAndRefresh } = ctx;
    const fin = getFin();
    if (!fin) { root.innerHTML = `<div class="rf-panel">Finance service missing.</div>`; return; }

    const rep = fin.computeFinancialReports(store, st.from, st.to);

    root.innerHTML = `
      <div class="rf-panel" style="margin-bottom:12px">
        <div class="rf-panel-head" style="gap:8px;flex-wrap:wrap">
          <h3>📊 Financial Reports &amp; GST Records</h3>
          <div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center">
            <button type="button" class="btn-soft" data-rp-pre="today" style="padding:5px 8px;font-size:11.5px">Today</button>
            <button type="button" class="btn-soft" data-rp-pre="7d" style="padding:5px 8px;font-size:11.5px">7 Days</button>
            <button type="button" class="btn-soft" data-rp-pre="month" style="padding:5px 8px;font-size:11.5px">This Month</button>
            <button type="button" class="btn-soft" data-rp-pre="all" style="padding:5px 8px;font-size:11.5px">All</button>
            <input type="date" id="rp-from" value="${esc(st.from)}" style="padding:5px;border:1px solid var(--rf-border);border-radius:7px">
            <input type="date" id="rp-to" value="${esc(st.to)}" style="padding:5px;border:1px solid var(--rf-border);border-radius:7px">
          </div>
        </div>
        <div style="display:flex;gap:7px;flex-wrap:wrap">
          <button type="button" class="${st.tab === "sales" ? "btn-forest" : "btn-soft"}" data-rp-tab="sales">💰 Sales Report</button>
          <button type="button" class="${st.tab === "profit" ? "btn-forest" : "btn-soft"}" data-rp-tab="profit">📈 Estimated Profit</button>
          <button type="button" class="${st.tab === "gst" ? "btn-forest" : "btn-soft"}" data-rp-tab="gst">🧾 GST Records</button>
        </div>
      </div>
      <div id="rp-body"></div>`;

    root.querySelectorAll("[data-rp-pre]").forEach(b => b.onclick = () => {
      const r = presetRange(b.dataset.rpPre); st.from = r.from; st.to = r.to; renderReports(root, ctx);
    });
    root.querySelector("#rp-from").onchange = e => { st.from = e.target.value; renderReports(root, ctx); };
    root.querySelector("#rp-to").onchange = e => { st.to = e.target.value; renderReports(root, ctx); };
    root.querySelectorAll("[data-rp-tab]").forEach(b => b.onclick = () => { st.tab = b.dataset.rpTab; renderReports(root, ctx); });

    const body = root.querySelector("#rp-body");

    if (st.tab === "sales") {
      const s = rep.sales;
      body.innerHTML = `
        <div class="rf-kpi-grid" style="margin-bottom:12px">
          <div class="rf-kpi"><div class="rf-kpi-ico">🏷️</div><div><div class="rf-kpi-val">${fmt(s.grossSales)}</div><div class="rf-kpi-lbl">Gross Sales (${s.orderCount} bills)</div></div></div>
          <div class="rf-kpi"><div class="rf-kpi-ico">✂️</div><div><div class="rf-kpi-val" style="color:#b45309">−${fmt(s.discountTotal)}</div><div class="rf-kpi-lbl">Discounts</div></div></div>
          <div class="rf-kpi"><div class="rf-kpi-ico">↩️</div><div><div class="rf-kpi-val" style="color:#b91c1c">−${fmt(s.returnsTotal)}</div><div class="rf-kpi-lbl">Sales Returns</div></div></div>
          <div class="rf-kpi"><div class="rf-kpi-ico">💰</div><div><div class="rf-kpi-val" style="color:#1e4d3b">${fmt(s.netSales)}</div><div class="rf-kpi-lbl">Net Sales</div></div></div>
        </div>
        <div class="rf-panel" style="margin-bottom:12px">
          <div class="rf-panel-head"><h3>Channel &amp; Payment Mode Split</h3></div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;font-size:13px">
            <span class="status-pill st-Packed">ONLINE: ${fmt(s.byChannel.ONLINE || 0)}</span>
            <span class="status-pill st-New">POS: ${fmt(s.byChannel.POS || 0)}</span>
            <span class="status-pill st-Delivered">B2B: ${fmt(s.byChannel.B2B || 0)}</span>
            ${Object.entries(s.byPayMode || {}).map(([m, amt]) => `<span style="background:#f8fafc;border:1px solid var(--rf-border);padding:4px 10px;border-radius:999px;font-weight:700">${esc(m)}: ${fmt(amt)}</span>`).join("")}
          </div>
          ${s.cancelledCount ? `<div style="font-size:12px;color:#64748b;margin-top:8px">Cancelled bills excluded from sales: <strong>${s.cancelledCount}</strong></div>` : ""}
        </div>
        <div class="rf-panel">
          <div class="rf-panel-head"><h3>Date-Wise Summary (${s.daily.length} days)</h3></div>
          <div class="table-wrap"><table class="rf-table">
            <tr><th>Date</th><th>Orders</th><th>Sales</th><th>GST</th><th>Expenses</th></tr>
            ${s.daily.length ? s.daily.map(d => `<tr><td>${esc(d.date)}</td><td>${d.orders}</td><td><strong>${fmt(d.sales)}</strong></td><td>${fmt(d.gst)}</td><td style="color:#b91c1c">${fmt(d.expenses)}</td></tr>`).join("") : `<tr><td colspan="5" style="text-align:center;color:#64748b;padding:16px">No data in range.</td></tr>`}
          </table></div>
        </div>`;
      return;
    }

    if (st.tab === "profit") {
      const p = rep.profit;
      body.innerHTML = `
        <div style="background:#fffbeb;border:1px solid #fde68a;color:#92400e;border-radius:10px;padding:10px 14px;font-size:12.5px;margin-bottom:12px">
          <strong>Estimated Profit Disclosure:</strong> Yeh report saved product <code>costPrice</code> par aadharit <strong>anumanit (estimated)</strong> profit dikhati hai.
          ${p.missingCostCount > 0 ? `<br>⚠️ <strong>${p.missingCostCount} sold pcs</strong> ka <code>costPrice</code> set nahi tha — unki cost ₹0 maani gayi hai, isliye profit zyada dikh sakta hai.` : ""}
        </div>
        <div class="rf-kpi-grid" style="margin-bottom:12px">
          <div class="rf-kpi"><div class="rf-kpi-ico">💰</div><div><div class="rf-kpi-val">${fmt(p.netSales)}</div><div class="rf-kpi-lbl">Net Sales</div></div></div>
          <div class="rf-kpi"><div class="rf-kpi-ico">📦</div><div><div class="rf-kpi-val">${fmt(p.cogs)}</div><div class="rf-kpi-lbl">COGS (Sold Items Cost)</div></div></div>
          <div class="rf-kpi"><div class="rf-kpi-ico">📈</div><div><div class="rf-kpi-val" style="color:#15803d">${fmt(p.grossProfit)}</div><div class="rf-kpi-lbl">Gross Profit</div></div></div>
          <div class="rf-kpi"><div class="rf-kpi-ico">💸</div><div><div class="rf-kpi-val" style="color:#b91c1c">${fmt(p.operatingExpenses)}</div><div class="rf-kpi-lbl">Operating Expenses</div></div></div>
        </div>
        <div class="rf-panel" style="margin-bottom:12px">
          <div class="table-wrap"><table class="rf-table">
            <tr><th>Line Item</th><th style="text-align:right">Amount</th><th>Note</th></tr>
            <tr><td>Gross Sales</td><td style="text-align:right"><strong>${fmt(p.grossSales)}</strong></td><td>Before discount &amp; returns</td></tr>
            <tr><td>Less: Discounts</td><td style="text-align:right;color:#b45309">−${fmt(p.discountTotal)}</td><td>Bill discounts</td></tr>
            <tr><td>Less: Sales Returns</td><td style="text-align:right;color:#b91c1c">−${fmt(p.returnsTotal)}</td><td>Customer returns</td></tr>
            <tr style="background:#f8fafc"><td><strong>Net Sales</strong></td><td style="text-align:right"><strong>${fmt(p.netSales)}</strong></td><td>Gross − Disc − Returns</td></tr>
            <tr><td>Less: COGS (Sold Goods Cost)</td><td style="text-align:right">−${fmt(p.cogs)}</td><td>From item costPrice</td></tr>
            <tr style="background:#ecfdf5"><td><strong>Estimated Gross Profit</strong></td><td style="text-align:right;color:#15803d"><strong>${fmt(p.grossProfit)}</strong></td><td>Net Sales − COGS</td></tr>
            <tr><td>Less: Operating Expenses</td><td style="text-align:right;color:#b91c1c">−${fmt(p.operatingExpenses)}</td><td>Rent, Salary, Ads, etc.</td></tr>
            <tr style="background:#f0fdf4"><td><strong>Estimated Net Profit</strong></td><td style="text-align:right;font-size:15px;color:${p.estimatedNetProfit >= 0 ? "#15803d" : "#b91c1c"}"><strong>${fmt(p.estimatedNetProfit)}</strong></td><td>Estimate only</td></tr>
            <tr><td><em>Memo: Period Purchase Cost</em></td><td style="text-align:right;color:#475569">${fmt(p.purchaseCost)}</td><td><em>Stock bought (NOT subtracted again from Gross Profit!)</em></td></tr>
          </table></div>
        </div>
        <div class="rf-panel">
          <div class="rf-panel-head"><h3>Operating Expenses by Category</h3></div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;font-size:12.5px">
            ${Object.entries(p.expByCat || {}).length ? Object.entries(p.expByCat).map(([k, v]) => `<span style="background:#fef2f2;border:1px solid #fecaca;color:#991b1b;padding:5px 10px;border-radius:999px;font-weight:700">${esc(k)}: ${fmt(v)}</span>`).join("") : `<span style="color:#64748b">No expenses in range.</span>`}
          </div>
        </div>`;
      return;
    }

    // GST RECORDS
    const g = rep.gst;
    body.innerHTML = `
      <div style="background:#fef2f2;border:1px solid #fecaca;color:#991b1b;border-radius:10px;padding:10px 14px;font-size:12.5px;margin-bottom:12px">
        <strong>Important GST Disclaimer:</strong> ${esc(g.disclaimer)}
      </div>
      <div class="rf-kpi-grid" style="margin-bottom:12px">
        <div class="rf-kpi"><div class="rf-kpi-ico">🧾</div><div><div class="rf-kpi-val">${fmt(g.totalTaxable)}</div><div class="rf-kpi-lbl">Total Taxable Value</div></div></div>
        <div class="rf-kpi"><div class="rf-kpi-ico">🏛️</div><div><div class="rf-kpi-val">${fmt(g.totalCgst)}</div><div class="rf-kpi-lbl">CGST</div></div></div>
        <div class="rf-kpi"><div class="rf-kpi-ico">🏠</div><div><div class="rf-kpi-val">${fmt(g.totalSgst)}</div><div class="rf-kpi-lbl">SGST</div></div></div>
        <div class="rf-kpi"><div class="rf-kpi-ico">📌</div><div><div class="rf-kpi-val" style="color:#1e4d3b">${fmt(g.totalGst)}</div><div class="rf-kpi-lbl">Total GST Collected</div></div></div>
      </div>
      <div class="rf-panel">
        <div class="rf-panel-head" style="gap:8px;flex-wrap:wrap">
          <h3>GST Slab-Wise Breakdown (B2C: ${fmt(g.b2c.taxable)} | B2B: ${fmt(g.b2b.taxable)})</h3>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <button type="button" class="btn-soft" id="gst-rules-btn">Tax Rules</button>
            <button type="button" class="btn-soft" id="gst-print-btn">🖨️ Print GST Summary</button>
            <button type="button" class="btn-forest" id="gst-csv-btn">↓ Export GST CSV</button>
          </div>
        </div>
        <div class="table-wrap"><table class="rf-table">
          <tr><th>GST Slab</th><th style="text-align:right">Taxable Value</th><th style="text-align:right">CGST</th><th style="text-align:right">SGST</th><th style="text-align:right">Total GST</th><th style="text-align:right">Gross Value</th></tr>
          ${g.slabs.length ? g.slabs.map(sl => `<tr>
            <td><strong>${esc(sl.slab)}</strong></td>
            <td style="text-align:right">${fmt(sl.taxable)}</td>
            <td style="text-align:right">${fmt(sl.cgst)}</td>
            <td style="text-align:right">${fmt(sl.sgst)}</td>
            <td style="text-align:right"><strong>${fmt(sl.totalGst)}</strong></td>
            <td style="text-align:right">${fmt(sl.gross)}</td>
          </tr>`).join("") : `<tr><td colspan="6" style="text-align:center;color:#64748b;padding:16px">No GST records in range.</td></tr>`}
        </table></div>
      </div>`;

    body.querySelector("#gst-print-btn").onclick = () => {
      const area = document.getElementById("print-area"); if (!area) return;
      const shop = (store.settings && store.settings.shopName) || "Mini Bazaar";
      area.classList.remove("hidden");
      area.innerHTML = `<div style="font-family:Arial,sans-serif;max-width:740px;margin:0 auto;padding:20px;border:1px solid #333;color:#111"><h2 style="margin:0">${esc(shop)} — GST Summary (${esc(st.from||"All")} to ${esc(st.to||"Today")})</h2><p style="font-size:11.5px;color:#b91c1c">${esc(g.disclaimer)}</p><p style="font-size:13px"><strong>Taxable:</strong> ${fmt(g.totalTaxable)} | <strong>CGST:</strong> ${fmt(g.totalCgst)} | <strong>SGST:</strong> ${fmt(g.totalSgst)} | <strong>Total GST:</strong> ${fmt(g.totalGst)}</p><table style="width:100%;border-collapse:collapse;font-size:12px"><tr style="background:#f3f4f6"><th style="border:1px solid #999;padding:6px">Slab</th><th style="border:1px solid #999;padding:6px">Taxable</th><th style="border:1px solid #999;padding:6px">CGST</th><th style="border:1px solid #999;padding:6px">SGST</th><th style="border:1px solid #999;padding:6px">Total GST</th></tr>${g.slabs.map(sl=>`<tr><td style="border:1px solid #999;padding:6px">${esc(sl.slab)}</td><td style="border:1px solid #999;padding:6px;text-align:right">${fmt(sl.taxable)}</td><td style="border:1px solid #999;padding:6px;text-align:right">${fmt(sl.cgst)}</td><td style="border:1px solid #999;padding:6px;text-align:right">${fmt(sl.sgst)}</td><td style="border:1px solid #999;padding:6px;text-align:right">${fmt(sl.totalGst)}</td></tr>`).join("")}</table></div>`;
      window.print(); setTimeout(() => area.classList.add("hidden"), 500);
    };
    body.querySelector("#gst-csv-btn").onclick = () => {
      dlText(fin.exportGstReportCSV(rep), `GST-Records-${st.from || "all"}-to-${st.to || "today"}.csv`);
      toast("📥 GST CSV exported!");
    };
    body.querySelector("#gst-rules-btn").onclick = () => {
      const cur = (store.settings && store.settings.gstSlabs) || [0, 5, 12, 18];
      openModal("Admin Editable GST Slab Rules", `
        <div class="form-field"><label>Allowed GST Slabs (comma-separated %)</label><input id="gs-in" value="${esc(cur.join(", "))}"></div>
        <p style="font-size:12px;color:#64748b">Default India garment slabs: 0, 5, 12, 18. Internal tracking only.</p>
        <button type="button" class="btn-forest" style="width:100%" id="gs-save">Save Tax Rules</button>
      `, "narrow");
      document.getElementById("gs-save").onclick = () => {
        const vals = document.getElementById("gs-in").value.split(",").map(x => Number(x.trim())).filter(n => Number.isFinite(n) && n >= 0 && n <= 28);
        if (!vals.length) { toast("Valid GST % values daalein."); return; }
        store.settings.gstSlabs = [...new Set(vals)].sort((a, b) => a - b);
        closeModal(); toast("✅ GST slabs updated!"); saveAndRefresh();
      };
    };
  }

  global.MB_MODULES = global.MB_MODULES || {};
  global.MB_MODULES.reportsUI = { renderReports };
})(window);
