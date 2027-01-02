/* ============================================================================
 * फाइल का नाम: बिक्री-और-मुनाफे-का-विश्लेषण-करना.js
 * पुराना नाम: services/analytics-service.js
 * मॉड्यूल रजिस्ट्रेशन: window.MB_SERVICES.analytics
 * मुख्य काम: बिक्री ट्रेंड (दैनिक/साप्ताहिक/मासिक SVG चार्ट), कैटेगरी व पेमेंट मोड विश्लेषण (COD/Udhaar अलग), बेस्ट/स्लो सेलिंग प्रोडक्ट, स्टॉक एनालिटिक्स और अनुमानित ग्रॉस प्रॉफिट।
 * संबंधित मॉड्यूल: Finance Service, Insights UI
 * बजट: ₹0 (100% Free • Vanilla JS • Offline PWA • GitHub Pages Safe)
 * ========================================================================== */
/* ============================================================================
 * MINI BAZAAR — Modular Service: services/analytics-service.js
 * Phase 5 (100% Free • ₹0/Month • Vanilla JS • GitHub Pages Safe)
 * Business Insights Engine: Sales Trend (daily/weekly/monthly), Category &
 * Payment Mode splits, Best Selling Products, Slow Moving Products,
 * Stock Analytics, and pure SVG/HTML chart builders (zero paid chart libs!).
 * Strictly labels profit as ESTIMATED when derived from costPrice.
 * ========================================================================== */
(function (global) {
  "use strict";

  function round2(n) { return Math.round((Number(n) || 0) * 100) / 100; }
  function escHtml(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m])); }
  function getInv() { return global.MB_SERVICES && global.MB_SERVICES.inventory; }
  function getFin() { return global.MB_SERVICES && global.MB_SERVICES.finance; }

  function inRange(dateStr, from, to) {
    const d = String(dateStr || "").slice(0, 10);
    if (!d) return false;
    if (from && d < from) return false;
    if (to && d > to) return false;
    return true;
  }

  function isoWeekKey(dateStr) {
    const d = new Date(dateStr + "T00:00:00Z");
    const day = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - day);
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    const wk = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
    return `${d.getUTCFullYear()}-W${String(wk).padStart(2, "0")}`;
  }

  function computeInsights(store, fromDate, toDate) {
    const inv = getInv();
    const fin = getFin();
    const products = Array.isArray(store.products) ? store.products : [];
    const orders = (Array.isArray(store.orders) ? store.orders : []).filter(o => o && o.status !== "Cancelled" && inRange(o.date, fromDate, toDate));

    const prodStats = new Map();
    const catSales = {};
    const paySplit = {};
    const dailyMap = {};
    const weeklyMap = {};
    const monthlyMap = {};
    let totalRevenue = 0, totalUnits = 0, totalCogs = 0, missingCostUnits = 0;

    products.forEach(p => {
      if (!p || p.archived) return;
      const stock = inv ? inv.getTotalStock(p) : Object.values(p.sizes || {}).reduce((s, v) => s + Number(v || 0), 0);
      prodStats.set(p.id, {
        id: p.id, sku: p.sku || p.id, name: p.name, category: p.category || "Other",
        price: Number(p.price || 0), costPrice: Number(p.costPrice || 0),
        stock, qtySold: 0, revenue: 0, estProfit: 0, missingCost: Number(p.costPrice || 0) <= 0
      });
    });

    orders.forEach(o => {
      const tot = round2(o.total || 0);
      totalRevenue = round2(totalRevenue + tot);
      const pm = fin ? fin.bucketMode(o.paymentMode) : (o.paymentMode || "Other");
      paySplit[pm] = round2((paySplit[pm] || 0) + tot);

      const dk = String(o.date || "").slice(0, 10);
      const wk = dk ? isoWeekKey(dk) : "Unknown";
      const mk = dk ? dk.slice(0, 7) : "Unknown";
      if (!dailyMap[dk]) dailyMap[dk] = { label: dk, sales: 0, orders: 0 };
      if (!weeklyMap[wk]) weeklyMap[wk] = { label: wk, sales: 0, orders: 0 };
      if (!monthlyMap[mk]) monthlyMap[mk] = { label: mk, sales: 0, orders: 0 };
      dailyMap[dk].sales = round2(dailyMap[dk].sales + tot); dailyMap[dk].orders++;
      weeklyMap[wk].sales = round2(weeklyMap[wk].sales + tot); weeklyMap[wk].orders++;
      monthlyMap[mk].sales = round2(monthlyMap[mk].sales + tot); monthlyMap[mk].orders++;

      (o.items || []).forEach(it => {
        const q = Math.max(0, Number(it.qty) || 0);
        const rev = round2((Number(it.price) || 0) * q);
        const p = products.find(x => x.id === it.productId);
        const cost = Number(it.costPrice > 0 ? it.costPrice : (p && p.costPrice > 0 ? p.costPrice : 0));
        totalUnits += q;
        totalCogs = round2(totalCogs + cost * q);
        if (cost <= 0 && q > 0) missingCostUnits += q;

        const cat = (p && p.category) || "Other";
        catSales[cat] = round2((catSales[cat] || 0) + rev);

        if (prodStats.has(it.productId)) {
          const ps = prodStats.get(it.productId);
          ps.qtySold += q;
          ps.revenue = round2(ps.revenue + rev);
          ps.estProfit = round2(ps.estProfit + (rev - cost * q));
        }
      });
    });

    const allPerf = Array.from(prodStats.values());
    const bestSellers = allPerf.filter(x => x.qtySold > 0).sort((a, b) => b.qtySold - a.qtySold || b.revenue - a.revenue).slice(0, 10);
    // Slow movers: active products with stock > 0 and 0 or <=1 qty sold in selected window
    const slowMovers = allPerf.filter(x => x.stock > 0 && x.qtySold <= 1).sort((a, b) => a.qtySold - b.qtySold || b.stock - a.stock).slice(0, 15);

    // Stock Analytics
    const activeProds = products.filter(p => p && !p.archived);
    const archivedCount = products.filter(p => p && p.archived).length;
    let totalStockPcs = 0, totalStockCostVal = 0, totalStockRetailVal = 0, lowCount = 0, outCount = 0, deadStockVal = 0;
    const catStock = {};
    activeProds.forEach(p => {
      const q = inv ? inv.getTotalStock(p) : 0;
      const cv = round2(q * Number(p.costPrice || 0));
      const rv = round2(q * Number(p.price || 0));
      totalStockPcs += q;
      totalStockCostVal = round2(totalStockCostVal + cv);
      totalStockRetailVal = round2(totalStockRetailVal + rv);
      if (q === 0) outCount++;
      else if (q <= 4) lowCount++;
      const ps = prodStats.get(p.id);
      if (ps && ps.stock > 0 && ps.qtySold === 0) deadStockVal = round2(deadStockVal + cv);
      const cat = p.category || "Other";
      catStock[cat] = (catStock[cat] || 0) + q;
    });

    const estGrossProfit = round2(totalRevenue - totalCogs);
    return {
      period: { from: fromDate || "All", to: toDate || "Today" },
      kpis: {
        orderCount: orders.length,
        totalUnits,
        totalRevenue,
        avgOrderValue: orders.length ? round2(totalRevenue / orders.length) : 0,
        totalCogs,
        estGrossProfit,
        missingCostUnits,
        isEstimate: true
      },
      trends: {
        daily: Object.values(dailyMap).sort((a, b) => a.label.localeCompare(b.label)),
        weekly: Object.values(weeklyMap).sort((a, b) => a.label.localeCompare(b.label)),
        monthly: Object.values(monthlyMap).sort((a, b) => a.label.localeCompare(b.label))
      },
      categories: Object.entries(catSales).map(([name, revenue]) => ({ name, revenue, sharePct: totalRevenue > 0 ? Math.round((revenue / totalRevenue) * 100) : 0 })).sort((a, b) => b.revenue - a.revenue),
      payments: Object.entries(paySplit).map(([mode, amount]) => ({ mode, amount, sharePct: totalRevenue > 0 ? Math.round((amount / totalRevenue) * 100) : 0 })).sort((a, b) => b.amount - a.amount),
      bestSellers,
      slowMovers,
      stock: {
        activeSkus: activeProds.length,
        archivedSkus: archivedCount,
        totalStockPcs,
        lowCount,
        outCount,
        totalStockCostVal,
        totalStockRetailVal,
        deadStockVal,
        byCategory: catStock
      }
    };
  }

  // Pure SVG responsive bar chart (zero paid dependencies, works 100% offline!)
  function renderBarChartSvg(series, color) {
    if (!series || !series.length) return `<div style="color:#64748b;font-size:12.5px;padding:18px;text-align:center">Selected range mein sales data nahi hai.</div>`;
    const maxVal = Math.max(1, ...series.map(d => Number(d.sales) || 0));
    const W = Math.max(360, series.length * 52);
    const H = 190;
    const padB = 34, padT = 18;
    const chartH = H - padB - padT;
    const barW = Math.min(34, Math.max(16, Math.floor((W - 30) / series.length) - 10));
    const bars = series.map((d, i) => {
      const val = Number(d.sales) || 0;
      const bh = Math.max(3, Math.round((val / maxVal) * chartH));
      const x = 18 + i * ((W - 36) / series.length);
      const y = padT + (chartH - bh);
      const lbl = String(d.label).slice(-5);
      return `<g>
        <rect x="${x.toFixed(1)}" y="${y}" width="${barW}" height="${bh}" rx="4" fill="${color || "#059669"}"></rect>
        <text x="${(x + barW / 2).toFixed(1)}" y="${y - 4}" text-anchor="middle" font-size="9" fill="#334155">₹${Math.round(val)}</text>
        <text x="${(x + barW / 2).toFixed(1)}" y="${H - 12}" text-anchor="middle" font-size="9.5" fill="#64748b">${escHtml(lbl)}</text>
      </g>`;
    }).join("");
    return `<div style="overflow-x:auto"><svg viewBox="0 0 ${W} ${H}" style="width:100%;max-width:${W}px;height:auto;display:block">${bars}</svg></div>`;
  }

  function renderHorizontalBarsHtml(items, valKey, labelKey, fmtFn, color) {
    if (!items || !items.length) return `<div style="color:#64748b;font-size:12.5px">No data.</div>`;
    const maxV = Math.max(1, ...items.map(x => Number(x[valKey]) || 0));
    return items.map(x => {
      const v = Number(x[valKey]) || 0;
      const pct = Math.max(3, Math.round((v / maxV) * 100));
      return `<div style="margin-bottom:8px;font-size:12px">
        <div style="display:flex;justify-content:space-between;margin-bottom:2px"><strong>${escHtml(x[labelKey])}</strong><span>${fmtFn(v)} (${x.sharePct != null ? x.sharePct + "%" : ""})</span></div>
        <div style="background:#e2e8f0;border-radius:999px;height:8px;overflow:hidden"><div style="width:${pct}%;height:100%;background:${color || "#059669"}"></div></div>
      </div>`;
    }).join("");
  }

  global.MB_SERVICES = global.MB_SERVICES || {};
  global.MB_SERVICES.analytics = {
    computeInsights, renderBarChartSvg, renderHorizontalBarsHtml
  };
})(window);
