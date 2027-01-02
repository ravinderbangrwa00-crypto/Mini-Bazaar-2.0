/* ============================================================================
 * फाइल का नाम: बिक्री-और-बिजनेस-विश्लेषण-की-स्क्रीन.js
 * पुराना नाम: modules/analytics/insights-ui.js
 * मॉड्यूल रजिस्ट्रेशन: window.MB_MODULES.insightsUI
 * मुख्य काम: Business Insights Dashboard — SVG ट्रेंड चार्ट, कैटेगरी व पेमेंट मोड (COD/Udhaar अलग), बेस्ट/स्लो प्रोडक्ट और स्टॉक सारांश।
 * संबंधित मॉड्यूल: बिक्री-और-मुनाफे-का-विश्लेषण-करना.js
 * बजट: ₹0 (100% Free • Vanilla JS • Offline PWA • GitHub Pages Safe)
 * ========================================================================== */
/* ============================================================================
 * MINI BAZAAR — Modular UI: modules/analytics/insights-ui.js
 * Phase 5 (100% Free • ₹0/Month • Vanilla JS • GitHub Pages Safe)
 * Business Insights Dashboard: pure SVG Sales Trend Charts (Daily/Weekly/
 * Monthly), Category & Payment Mode splits, Best Selling Products, Slow
 * Moving Products, Stock Analytics, and honest Estimated Profit labeling.
 * ========================================================================== */
(function (global) {
  "use strict";

  const st = {
    trend: "daily", // daily | weekly | monthly
    from: "",
    to: ""
  };

  function getAn() { return global.MB_SERVICES && global.MB_SERVICES.analytics; }

  function renderInsights(root, ctx) {
    const { store, esc, fmt } = ctx;
    const an = getAn();
    if (!an) { root.innerHTML = `<div class="rf-panel">Analytics service missing.</div>`; return; }

    const data = an.computeInsights(store, st.from, st.to);
    const k = data.kpis;
    const sk = data.stock;
    const series = data.trends[st.trend] || data.trends.daily;

    root.innerHTML = `
      <div class="rf-panel" style="margin-bottom:12px">
        <div class="rf-panel-head" style="gap:8px;flex-wrap:wrap">
          <h3>📊 Business Insights Dashboard</h3>
          <div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center">
            <button type="button" class="btn-soft" data-in-pre="7d" style="padding:5px 8px;font-size:11.5px">7D</button>
            <button type="button" class="btn-soft" data-in-pre="30d" style="padding:5px 8px;font-size:11.5px">30D</button>
            <button type="button" class="btn-soft" data-in-pre="all" style="padding:5px 8px;font-size:11.5px">All</button>
            <input type="date" id="in-from" value="${esc(st.from)}" style="padding:5px;border:1px solid var(--rf-border);border-radius:7px">
            <input type="date" id="in-to" value="${esc(st.to)}" style="padding:5px;border:1px solid var(--rf-border);border-radius:7px">
          </div>
        </div>
        <div style="background:#fffbeb;border:1px solid #fde68a;color:#92400e;border-radius:8px;padding:8px 12px;font-size:12px;margin-bottom:12px">
          <strong>Estimate Note:</strong> Gross Profit is strictly labeled <strong>Estimated</strong> (from item <code>costPrice</code>, NOT audited CA net profit).
          ${k.missingCostUnits > 0 ? ` <strong>${k.missingCostUnits} sold pcs</strong> lacked <code>costPrice</code>.` : ""}
        </div>

        <div class="rf-kpi-grid">
          <div class="rf-kpi"><div class="rf-kpi-ico">💰</div><div><div class="rf-kpi-val">${fmt(k.totalRevenue)}</div><div class="rf-kpi-lbl">Sales Revenue (${k.orderCount} bills)</div></div></div>
          <div class="rf-kpi"><div class="rf-kpi-ico">🛒</div><div><div class="rf-kpi-val">${k.totalUnits}</div><div class="rf-kpi-lbl">Units Sold (Avg ${fmt(k.avgOrderValue)})</div></div></div>
          <div class="rf-kpi"><div class="rf-kpi-ico">📈</div><div><div class="rf-kpi-val" style="color:#15803d">${fmt(k.estGrossProfit)}</div><div class="rf-kpi-lbl">Estimated Gross Profit</div></div></div>
          <div class="rf-kpi"><div class="rf-kpi-ico">📦</div><div><div class="rf-kpi-val">${sk.totalStockPcs} pcs</div><div class="rf-kpi-lbl">Live Stock (Cost ${fmt(sk.totalStockCostVal)})</div></div></div>
        </div>
      </div>

      <div class="rf-panel" style="margin-bottom:12px">
        <div class="rf-panel-head" style="gap:8px;flex-wrap:wrap">
          <h3>📈 Sales Trend Chart (${esc(st.trend.toUpperCase())})</h3>
          <div style="display:flex;gap:5px">
            ${["daily", "weekly", "monthly"].map(t => `<button type="button" class="${st.trend === t ? "btn-forest" : "btn-soft"}" data-in-tr="${t}" style="padding:4px 9px;font-size:11.5px">${t[0].toUpperCase() + t.slice(1)}</button>`).join("")}
          </div>
        </div>
        ${an.renderBarChartSvg(series, "#059669")}
      </div>

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px;margin-bottom:12px">
        <div class="rf-panel">
          <div class="rf-panel-head"><h3>🗂️ Category Performance</h3></div>
          ${an.renderHorizontalBarsHtml(data.categories, "revenue", "name", fmt, "#2563eb")}
        </div>
        <div class="rf-panel">
          <div class="rf-panel-head"><h3>💳 Payment Mode Split</h3></div>
          ${an.renderHorizontalBarsHtml(data.payments, "amount", "mode", fmt, "#0f766e")}
        </div>
      </div>

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:12px;margin-bottom:12px">
        <div class="rf-panel">
          <div class="rf-panel-head"><h3>🏆 Best Selling Products (${data.bestSellers.length})</h3></div>
          <div class="table-wrap"><table class="rf-table">
            <tr><th>Product</th><th>Sold</th><th>Revenue</th><th>Est. Profit</th></tr>
            ${data.bestSellers.length ? data.bestSellers.map(p => `<tr>
              <td><strong>${esc(p.name)}</strong><br><small>${esc(p.sku)}</small></td>
              <td><strong>${p.qtySold}</strong></td>
              <td>${fmt(p.revenue)}</td>
              <td style="color:#15803d">${fmt(p.estProfit)}${p.missingCost ? "*" : ""}</td>
            </tr>`).join("") : `<tr><td colspan="4" style="color:#64748b;text-align:center;padding:14px">No sales yet.</td></tr>`}
          </table></div>
        </div>

        <div class="rf-panel">
          <div class="rf-panel-head"><h3>🐢 Slow Moving Products (${data.slowMovers.length})</h3></div>
          <div class="table-wrap"><table class="rf-table">
            <tr><th>Product</th><th>Stock</th><th>Sold</th><th>Cost Value</th></tr>
            ${data.slowMovers.length ? data.slowMovers.map(p => `<tr>
              <td><strong>${esc(p.name)}</strong><br><small>${esc(p.sku)}</small></td>
              <td>${p.stock} pcs</td>
              <td>${p.qtySold}</td>
              <td>${fmt(p.stock * p.costPrice)}</td>
            </tr>`).join("") : `<tr><td colspan="4" style="color:#64748b;text-align:center;padding:14px">No slow movers found!</td></tr>`}
          </table></div>
        </div>
      </div>

      <div class="rf-panel">
        <div class="rf-panel-head"><h3>📦 Stock Analytics Summary</h3></div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;font-size:13px">
          <span class="status-pill st-Delivered">Active SKUs: ${sk.activeSkus}</span>
          <span class="status-pill st-New">Archived SKUs: ${sk.archivedSkus}</span>
          <span class="status-pill st-Packed">Low Stock (≤4): ${sk.lowCount}</span>
          <span class="status-pill st-Cancelled">Out of Stock: ${sk.outCount}</span>
          <span style="background:#f8fafc;border:1px solid var(--rf-border);padding:4px 10px;border-radius:999px;font-weight:700">Retail Value: ${fmt(sk.totalStockRetailVal)}</span>
          <span style="background:#fef2f2;border:1px solid #fecaca;color:#991b1b;padding:4px 10px;border-radius:999px;font-weight:700">Unsold Dead Stock (Cost): ${fmt(sk.deadStockVal)}</span>
        </div>
      </div>`;

    root.querySelectorAll("[data-in-tr]").forEach(b => b.onclick = () => { st.trend = b.dataset.inTr; renderInsights(root, ctx); });
    root.querySelectorAll("[data-in-pre]").forEach(b => b.onclick = () => {
      const now = new Date(); const t = now.toISOString().slice(0, 10);
      if (b.dataset.inPre === "7d") { const d = new Date(now); d.setDate(d.getDate() - 6); st.from = d.toISOString().slice(0, 10); st.to = t; }
      else if (b.dataset.inPre === "30d") { const d = new Date(now); d.setDate(d.getDate() - 29); st.from = d.toISOString().slice(0, 10); st.to = t; }
      else { st.from = ""; st.to = ""; }
      renderInsights(root, ctx);
    });
    root.querySelector("#in-from").onchange = e => { st.from = e.target.value; renderInsights(root, ctx); };
    root.querySelector("#in-to").onchange = e => { st.to = e.target.value; renderInsights(root, ctx); };
  }

  global.MB_MODULES = global.MB_MODULES || {};
  global.MB_MODULES.insightsUI = { renderInsights };
})(window);
