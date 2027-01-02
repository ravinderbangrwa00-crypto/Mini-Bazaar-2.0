/* ============================================================================
 * फाइल का नाम: बारकोड-लेबल-प्रबंधन-की-स्क्रीन.js
 * पुराना नाम: modules/barcodes/barcodes-ui.js
 * मॉड्यूल रजिस्ट्रेशन: window.MB_MODULES.barcodesUI
 * मुख्य काम: SKU सर्च, डेकोरेटिव लेबल स्टिकर शीट, प्रिंट प्रीव्यू और स्पष्ट गैर-स्कैनेबल EAN-13/Code-128 डिस्क्लोज़र।
 * संबंधित मॉड्यूल: स्टॉक व बिलिंग (SKU कोड संदर्भ)
 * बजट: ₹0 (100% Free • Vanilla JS • Offline PWA • GitHub Pages Safe)
 * ========================================================================== */
/* ============================================================================
 * MINI BAZAAR — Modular UI: modules/barcodes/barcodes-ui.js
 * Phase 5 (100% Free • ₹0/Month • Vanilla JS • GitHub Pages Safe)
 * Barcode Management: SKU / Barcode / Name Search, Product-wise Auto Barcode
 * Generation (unique 12-digit code), Single-Label & Full-Sheet Print-to-PDF.
 * ========================================================================== */
(function (global) {
  "use strict";

  const st = { q: "", qtyMap: {} };

  function makeBarsHtml(code) {
    const str = String(code || "890123400001");
    return str.split("").map((ch, i) => {
      const w = ((ch.charCodeAt(0) + i) % 3) + 1;
      return `<span style="display:inline-block;width:${w}px;height:38px;background:#111;margin-right:2px"></span>`;
    }).join("");
  }

  function genUniqueBarcode(store) {
    const used = new Set((store.products || []).map(p => String(p.barcode || "")));
    let code = "";
    for (let i = 0; i < 100; i++) {
      code = "890" + String(Math.floor(100000000 + Math.random() * 899999999));
      if (!used.has(code)) return code;
    }
    return "890" + String(Date.now()).slice(-9);
  }

  function labelCardHtml(p, shopName, esc, fmt) {
    const code = p.barcode || p.sku || p.id;
    return `<div class="barcode-card" style="border:1px dashed #94a3b8;padding:8px;text-align:center;background:#fff;border-radius:6px">
      <div style="font-weight:800;font-size:10px">${esc(shopName)}</div>
      <div style="margin:2px 0;font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(p.name)}</div>
      <div style="font-size:9.5px;color:#64748b">${esc(p.sku || p.id)}</div>
      <div style="margin:4px 0">${makeBarsHtml(code)}</div>
      <div style="font-family:monospace;font-size:10px">${esc(code)}</div>
      <div style="font-weight:900;font-size:13px;margin-top:2px">${fmt(p.price)}</div>
    </div>`;
  }

  function printHtml(html) {
    const area = document.getElementById("print-area");
    if (!area) return;
    area.classList.remove("hidden");
    area.innerHTML = html;
    window.print();
    setTimeout(() => area.classList.add("hidden"), 500);
  }

  function renderBarcodes(root, ctx) {
    const { store, esc, fmt, toast, saveAndRefresh } = ctx;
    const shopName = (store.settings && store.settings.shopName) || "Mini Bazaar";
    const active = (store.products || []).filter(p => !p.archived);
    const missingCount = active.filter(p => !p.barcode).length;

    const filtered = active.filter(p => {
      if (!st.q.trim()) return true;
      const q = st.q.trim().toLowerCase();
      return [p.name, p.sku, p.barcode, p.category, p.id].join(" ").toLowerCase().includes(q);
    });

    root.innerHTML = `
      <div class="rf-panel">
        <div class="rf-panel-head" style="gap:8px;flex-wrap:wrap">
          <h3>🏷️ Barcode Label Manager (${filtered.length} / ${active.length})</h3>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <input id="bc-q" value="${esc(st.q)}" placeholder="Search SKU / name..." style="padding:7px 10px;border:1px solid var(--rf-border);border-radius:8px;min-width:200px">
            <button type="button" class="btn-soft" id="bc-gen-all">Auto-Generate Missing (${missingCount})</button>
            <button type="button" class="btn-forest" id="bc-print-all">🖨️ Print Sheet</button>
          </div>
        </div>
        <div style="font-size:12px;color:#64748b;margin-bottom:10px">Browser Print-to-PDF sticker sheets (no paid barcode printer/API needed). Honest Note: Ye visual bars decorative label strips hain — standard-compliant scannable EAN-13 / Code-128 barcodes NAHI hain. Counter search ke liye readable SKU / numeric code use karein.</div>
        <div class="barcode-grid" id="bc-sheet">
          ${filtered.map(p => `
            <div style="display:flex;flex-direction:column;gap:4px">
              ${labelCardHtml(p, shopName, esc, fmt)}
              <div style="display:flex;gap:4px">
                <button type="button" class="btn-soft" data-bc-one="${esc(p.id)}" style="flex:1;padding:3px 6px;font-size:10.5px">Single PDF</button>
                <button type="button" class="btn-soft" data-bc-gen="${esc(p.id)}" style="padding:3px 6px;font-size:10.5px">New Code</button>
              </div>
            </div>`).join("")}
        </div>
      </div>`;

    root.querySelector("#bc-q").oninput = e => { st.q = e.target.value; renderBarcodes(root, ctx); };
    root.querySelector("#bc-gen-all").onclick = () => {
      let n = 0;
      (store.products || []).forEach(p => { if (!p.barcode) { p.barcode = genUniqueBarcode(store); n++; } });
      if (!n) { toast("Sabhi products ke paas barcode pehle se hai!"); return; }
      toast(`✅ Generated ${n} unique barcodes!`); saveAndRefresh();
    };
    root.querySelectorAll("[data-bc-gen]").forEach(b => b.onclick = () => {
      const p = (store.products || []).find(x => x.id === b.dataset.bcGen);
      if (!p) return;
      p.barcode = genUniqueBarcode(store);
      toast(`✅ New barcode for ${p.name}: ${p.barcode}`); saveAndRefresh();
    });
    root.querySelectorAll("[data-bc-one]").forEach(b => b.onclick = () => {
      const p = (store.products || []).find(x => x.id === b.dataset.bcOne);
      if (!p) return;
      printHtml(`<div style="max-width:220px;margin:24px auto">${labelCardHtml(p, shopName, esc, fmt)}</div>`);
    });
    root.querySelector("#bc-print-all").onclick = () => {
      printHtml(`<div class="barcode-grid">${filtered.map(p => labelCardHtml(p, shopName, esc, fmt)).join("")}</div>`);
    };
  }

  global.MB_MODULES = global.MB_MODULES || {};
  global.MB_MODULES.barcodesUI = { renderBarcodes, genUniqueBarcode };
})(window);
