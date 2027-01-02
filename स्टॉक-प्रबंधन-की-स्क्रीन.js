/* ============================================================================
 * फाइल का नाम: स्टॉक-प्रबंधन-की-स्क्रीन.js
 * पुराना नाम: modules/inventory/stock-ui.js
 * मॉड्यूल रजिस्ट्रेशन: window.MB_MODULES.inventoryUI
 * मुख्य काम: Live Stock, Stock Movements, Colour/Size वेरिएंट मैट्रिक्स और स्टॉक एडजस्टमेंट/डैमेज UI स्क्रीन।
 * संबंधित मॉड्यूल: दुकान-के-पूरे-स्टॉक-का-हिसाब-रखना.js
 * बजट: ₹0 (100% Free • Vanilla JS • Offline PWA • GitHub Pages Safe)
 * ========================================================================== */
/* ============================================================================
 * MINI BAZAAR — Modular UI: modules/inventory/stock-ui.js
 * Renders Enhanced Live Stock (Size+Colour Variants, Filters, Archive, CSV,
 * Manual Adjustment, Damage Stock, Safe Clear Demo Data) and the new
 * `Stock Movements` ERP tab (Unified Ledger + Damage Stock Register).
 * ========================================================================== */
(function (global) {
  "use strict";

  const st = {
    q: "",
    cat: "All",
    size: "All",
    color: "All",
    status: "active", // active | low | out | archived | all
    movType: "All",
    movQ: "",
    movDate: ""
  };

  function dlText(text, file, mime) {
    const blob = new Blob([text], { type: mime || "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = file;
    document.body.appendChild(a); a.click();
    setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 900);
  }

  function renderLiveStock(root, ctx) {
    const { store, esc, fmt, C, toast, openModal, closeModal, openProductEditor, openCategoriesManager, saveAndRefresh } = ctx;
    const inv = global.MB_SERVICES.inventory;
    const db = global.MB_SERVICES.db;
    const bk = global.MB_SERVICES.backup;

    (store.products || []).forEach(p => inv.normalizeProductVariants(p));
    const alerts = inv.getLowAndOutAlerts(store);
    const demoPrev = db.previewDemoData(store);

    const allCats = ["All", ...new Set((store.products || []).map(p => p.category || "Other"))];
    const allSizes = ["All", ...new Set((store.products || []).flatMap(p => (p.variants || []).map(v => v.size)))];
    const allColors = ["All", ...new Set((store.products || []).flatMap(p => (p.variants || []).map(v => v.color)))];

    const filtered = (store.products || []).filter(p => {
      const total = inv.getTotalStock(p);
      if (st.status === "active" && p.archived) return false;
      if (st.status === "archived" && !p.archived) return false;
      if (st.status === "low" && (p.archived || total === 0 || total > alerts.threshold)) return false;
      if (st.status === "out" && (p.archived || total !== 0)) return false;
      if (st.cat !== "All" && p.category !== st.cat) return false;
      if (st.size !== "All" && !(p.variants || []).some(v => v.size === st.size)) return false;
      if (st.color !== "All" && !(p.variants || []).some(v => v.color === st.color)) return false;
      if (st.q.trim()) {
        const hay = [p.name, p.sku, p.id, p.barcode, p.brand, p.category, p.color].join(" ").toLowerCase();
        if (!hay.includes(st.q.trim().toLowerCase())) return false;
      }
      return true;
    });

    const totalActive = (store.products || []).filter(p => !p.archived).length;
    const totalArchived = (store.products || []).filter(p => p.archived).length;
    const totalPcs = (store.products || []).filter(p => !p.archived).reduce((s, p) => s + inv.getTotalStock(p), 0);

    root.innerHTML = `
      <div class="rf-kpi-grid" style="margin-bottom:12px">
        <div class="rf-kpi"><div class="rf-kpi-ico">👕</div><div><div class="rf-kpi-val">${totalActive}</div><div class="rf-kpi-lbl">Active Products</div></div></div>
        <div class="rf-kpi"><div class="rf-kpi-ico">📦</div><div><div class="rf-kpi-val">${totalPcs}</div><div class="rf-kpi-lbl">Total Live Qty</div></div></div>
        <div class="rf-kpi" id="stk-kpi-low" style="cursor:pointer"><div class="rf-kpi-ico">⚠️</div><div><div class="rf-kpi-val" style="color:#d97706">${alerts.low.length}</div><div class="rf-kpi-lbl">Low Stock (≤${alerts.threshold})</div></div></div>
        <div class="rf-kpi" id="stk-kpi-out" style="cursor:pointer"><div class="rf-kpi-ico">🚫</div><div><div class="rf-kpi-val" style="color:#b91c1c">${alerts.out.length}</div><div class="rf-kpi-lbl">Out of Stock</div></div></div>
      </div>

      ${(alerts.low.length || alerts.out.length) ? `
        <div style="background:#fffbeb;border:1px solid #fcd34d;color:#92400e;border-radius:12px;padding:10px 12px;margin-bottom:12px;font-size:12px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px">
          <span>⚠️ <strong>Stock Alerts:</strong> ${alerts.out.length} Out of Stock • ${alerts.low.length} Low Stock • ${alerts.variantLow.length} Size/Colour variants ≤1 pc.</span>
          <button type="button" class="btn-soft" id="stk-show-movs" style="padding:4px 10px;font-size:11.5px">View Stock Movements →</button>
        </div>` : ""}

      <div class="rf-panel">
        <div class="rf-panel-head">
          <h3>👕 Live Stock &amp; Variants (${filtered.length}/${(store.products || []).length})</h3>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <button type="button" class="btn-forest" id="ostk-add">➕ Add Product</button>
            <button type="button" class="btn-saffron" id="ostk-cats">Categories</button>
            <button type="button" class="btn-soft" id="ostk-csv-exp">⬇ CSV Export</button>
            <button type="button" class="btn-soft" id="ostk-csv-imp">⬆ CSV Import</button>
            <button type="button" class="btn-soft" id="ostk-prod-bk">💾 Products Backup</button>
            ${demoPrev.total > 0 ? `<button type="button" class="btn-danger" id="ostk-clear-demo" title="Safely remove only tagged demo seed items">Clear Demo (${demoPrev.total})</button>` : ""}
          </div>
        </div>

        <div style="display:flex;gap:7px;flex-wrap:wrap;margin-bottom:12px">
          <input type="search" id="ostk-search" value="${esc(st.q)}" placeholder="Search SKU, barcode, name, brand..." style="flex:1;min-width:190px;padding:8px 11px;border:1px solid var(--rf-border);border-radius:9px;font-size:12.5px">
          <select id="ostk-f-cat" style="padding:7px 9px;border:1px solid var(--rf-border);border-radius:9px;font-size:12px">${allCats.map(c => `<option value="${esc(c)}" ${st.cat === c ? "selected" : ""}>Cat: ${esc(c)}</option>`).join("")}</select>
          <select id="ostk-f-size" style="padding:7px 9px;border:1px solid var(--rf-border);border-radius:9px;font-size:12px">${allSizes.map(s => `<option value="${esc(s)}" ${st.size === s ? "selected" : ""}>Size: ${esc(s)}</option>`).join("")}</select>
          <select id="ostk-f-color" style="padding:7px 9px;border:1px solid var(--rf-border);border-radius:9px;font-size:12px">${allColors.map(c => `<option value="${esc(c)}" ${st.color === c ? "selected" : ""}>Colour: ${esc(c)}</option>`).join("")}</select>
          <select id="ostk-f-stat" style="padding:7px 9px;border:1px solid var(--rf-border);border-radius:9px;font-size:12px">
            <option value="active" ${st.status === "active" ? "selected" : ""}>Active (${totalActive})</option>
            <option value="low" ${st.status === "low" ? "selected" : ""}>Low Stock (${alerts.low.length})</option>
            <option value="out" ${st.status === "out" ? "selected" : ""}>Out of Stock (${alerts.out.length})</option>
            <option value="archived" ${st.status === "archived" ? "selected" : ""}>Archived (${totalArchived})</option>
            <option value="all" ${st.status === "all" ? "selected" : ""}>All (${(store.products || []).length})</option>
          </select>
        </div>

        <div class="rf-stock-grid" id="ostk-grid">
          ${filtered.length ? filtered.map(p => {
            const t = inv.getTotalStock(p);
            const vars = p.variants || [];
            return `
              <div class="rf-prod-card ${t === 0 ? "out" : t <= alerts.threshold ? "low" : ""}" style="${p.archived ? "opacity:0.62;" : ""}">
                <div class="rf-prod-photo">
                  <span class="rf-stock-badge ${t === 0 ? "out" : t <= alerts.threshold ? "low" : "in"}">${p.archived ? "ARCHIVED" : (t === 0 ? "OUT" : t + " pcs")}</span>
                  ${p.isDemo ? `<span style="position:absolute;bottom:6px;left:6px;background:#334155;color:#fff;font-size:9.5px;font-weight:800;padding:2px 6px;border-radius:6px;z-index:2;pointer-events:none">DEMO</span>` : ""}
                  <img src="${C.getProductImage(p)}" alt="${esc(p.name)}">
                </div>
                <div class="rf-prod-body">
                  <div class="rf-prod-title">${esc(p.name)}</div>
                  <div class="rf-prod-price">${fmt(p.price)} <small>Cost ${fmt(p.costPrice)} • WS ${fmt(p.wholesalePrice || 0)} • ${esc(p.sku || p.id)}</small></div>
                  <div class="rf-size-ctrl-grid" style="margin-bottom:6px">
                    ${vars.map((v, vi) => `
                      <span class="rf-size-ctrl" title="${esc(v.color)} / ${esc(v.size)}">
                        <span>${esc(v.color !== "Standard" ? v.color.slice(0, 6) + "·" : "")}${esc(v.size)}</span>
                        <button type="button" data-vqty="${esc(p.id)}|${vi}|-1">−</button>
                        <strong>${v.qty}</strong>
                        <button type="button" data-vqty="${esc(p.id)}|${vi}|1">+</button>
                      </span>
                    `).join("")}
                  </div>
                  <div class="rf-card-actions" style="flex-wrap:wrap;gap:4px">
                    <button type="button" data-vmat="${esc(p.id)}" title="Size & Colour Variant Matrix">🎨 Variants</button>
                    <button type="button" data-vadj="${esc(p.id)}" title="Manual Adjust / Damage">± Adjust</button>
                    <button type="button" data-oedit="${esc(p.id)}">✏️ Edit</button>
                    ${p.archived
                      ? `<button type="button" data-vrest="${esc(p.id)}" style="background:#dcfce7;color:#166534">♻ Restore</button>`
                      : `<button type="button" class="del" data-varch="${esc(p.id)}" title="Archive (no silent delete)">Archive</button>`}
                  </div>
                </div>
              </div>`;
          }).join("") : `<div style="grid-column:1/-1;text-align:center;color:#64748b;padding:24px;font-size:13px">No products match your current filter.</div>`}
        </div>
      </div>

      ${(store.notifyRequests || []).length ? `
        <div class="rf-panel">
          <div class="rf-panel-head"><h3>🔔 Stock Alert Requests (${store.notifyRequests.length})</h3></div>
          <div class="table-wrap"><table class="rf-table">
            <tr><th>Item</th><th>Customer</th><th>Size</th><th>WhatsApp</th></tr>
            ${store.notifyRequests.map(n => `
              <tr>
                <td><strong>${esc(n.productName)}</strong></td>
                <td>${esc(n.name)} (${esc(n.phone)})</td>
                <td>${esc(n.size)}</td>
                <td><a class="btn-wa" style="padding:4px 10px;font-size:11.5px" target="_blank" rel="noopener" href="https://wa.me/91${esc(n.phone)}?text=${encodeURIComponent("Namaste " + n.name + "! " + n.productName + " (Size " + n.size + ") ab fresh stock mein aa gaya hai!")}">Notify</a></td>
              </tr>`).join("")}
          </table></div>
        </div>` : ""}
    `;

    // Wire top controls
    root.querySelector("#ostk-add").onclick = () => openProductEditor(null);
    root.querySelector("#ostk-cats").onclick = openCategoriesManager;
    root.querySelector("#stk-kpi-low").onclick = () => { st.status = "low"; renderLiveStock(root, ctx); };
    root.querySelector("#stk-kpi-out").onclick = () => { st.status = "out"; renderLiveStock(root, ctx); };
    const smBtn = root.querySelector("#stk-show-movs");
    if (smBtn) smBtn.onclick = () => ctx.goTab("stocklog");

    root.querySelector("#ostk-search").oninput = e => { st.q = e.target.value; renderLiveStock(root, ctx); };
    root.querySelector("#ostk-f-cat").onchange = e => { st.cat = e.target.value; renderLiveStock(root, ctx); };
    root.querySelector("#ostk-f-size").onchange = e => { st.size = e.target.value; renderLiveStock(root, ctx); };
    root.querySelector("#ostk-f-color").onchange = e => { st.color = e.target.value; renderLiveStock(root, ctx); };
    root.querySelector("#ostk-f-stat").onchange = e => { st.status = e.target.value; renderLiveStock(root, ctx); };

    root.querySelector("#ostk-csv-exp").onclick = () => {
      const csv = inv.exportProductsCSV(store);
      dlText(csv, `MiniBazaar-Products-${new Date().toISOString().slice(0, 10)}.csv`, "text/csv;charset=utf-8");
      toast("✅ Products CSV exported!");
    };

    root.querySelector("#ostk-prod-bk").onclick = () => {
      const res = bk.downloadBackup(store, "products");
      toast(`💾 Products backup saved (${res.checksum})`);
    };

    root.querySelector("#ostk-csv-imp").onclick = () => {
      openModal("⬆ Import Products CSV", `
        <p style="font-size:12.5px;color:#475569;margin:0 0 8px">Upload CSV with columns: <code>SKU, Name, Category, Brand, PurchasePrice, SellingPrice, MRP, WholesalePrice, GST, Color, Variants</code><br>Variants format: <code>Black|M:5;Black|L:8;White|XL:4</code></p>
        <input type="file" id="csv-imp-file" accept=".csv,text/csv" style="margin-bottom:8px;width:100%">
        <textarea id="csv-imp-txt" rows="5" placeholder="Or paste CSV rows here..." style="width:100%;font-family:monospace;font-size:11.5px;padding:8px;border:1px solid #cbd5e1;border-radius:8px"></textarea>
        <label style="display:flex;gap:6px;align-items:center;font-size:12px;margin:8px 0"><input type="checkbox" id="csv-imp-upd"> Update existing duplicate SKUs (otherwise skip duplicates)</label>
        <button type="button" class="btn-forest" id="csv-imp-go" style="width:100%;padding:10px">Validate &amp; Import CSV</button>
      `, "medium");
      document.getElementById("csv-imp-file").onchange = async e => {
        const f = e.target.files[0];
        if (f) document.getElementById("csv-imp-txt").value = await f.text();
      };
      document.getElementById("csv-imp-go").onclick = () => {
        const raw = document.getElementById("csv-imp-txt").value.trim();
        const res = inv.parseAndImportProductsCSV(store, raw, {
          updateExisting: document.getElementById("csv-imp-upd").checked,
          updatedBy: (store.auth && store.auth.username) || "OWNER"
        });
        if (!res.ok) { toast("❌ " + res.error); return; }
        saveAndRefresh();
        closeModal();
        toast(`✅ CSV Done: ${res.added.length} added, ${res.updated.length} updated, ${res.skipped.length} skipped`);
      };
    };

    const cdBtn = root.querySelector("#ostk-clear-demo");
    if (cdBtn) cdBtn.onclick = async () => {
      const p = db.previewDemoData(store);
      const ok = confirm(
        `SAFE CLEAR DEMO DATA\n\nOnly explicitly tagged DEMO records will be removed:\n` +
        `• Demo Products: ${p.products} (kept if referenced by a real order!)\n` +
        `• Demo Orders: ${p.orders}\n` +
        `• Demo Parties: ${p.parties}\n` +
        `• Demo Purchases: ${p.purchases}\n` +
        `• Demo Expenses: ${p.expenses}\n\n` +
        `A full rollback backup will be saved BEFORE clearing.\nReal customer/shop data is NEVER deleted. Proceed?`
      );
      if (!ok) return;
      const res = await db.clearDemoDataSafely(store, () => C.saveStore(store));
      toast(`✅ Cleared demo records safely (Products: ${res.removed.products}, Orders: ${res.removed.orders}). Pre-backup saved!`);
      renderLiveStock(root, ctx);
    };

    // Quick +/- variant buttons (logged to stockMovements!)
    root.querySelectorAll("[data-vqty]").forEach(btn => {
      btn.onclick = () => {
        const [pid, vi, d] = btn.dataset.vqty.split("|");
        const p = (store.products || []).find(x => x.id === pid);
        if (!p) return;
        const v = (p.variants || [])[Number(vi)];
        if (!v) return;
        const res = inv.adjustVariantStock(store, {
          productId: pid, color: v.color, size: v.size, delta: Number(d),
          preventNegative: true, type: "Adjustment",
          reason: "Quick Card +/- Button", refType: "QUICK_ADJUST",
          updatedBy: (store.auth && store.auth.username) || "OWNER"
        });
        if (!res.ok) { toast("⚠️ " + res.error); return; }
        saveAndRefresh();
      };
    });

    root.querySelectorAll("[data-oedit]").forEach(b => b.onclick = () => openProductEditor(b.dataset.oedit));

    root.querySelectorAll("[data-varch]").forEach(b => b.onclick = () => {
      const pid = b.dataset.varch;
      const reason = prompt("Archive reason (product is hidden from store, history stays safe):", "Discontinued / Seasonal");
      if (reason === null) return;
      inv.archiveProduct(store, pid, reason);
      C.addAudit(store, store.auth.username, `Archived product ${pid}: ${reason}`);
      saveAndRefresh();
      toast("📦 Product archived safely (can be restored anytime).");
    });

    root.querySelectorAll("[data-vrest]").forEach(b => b.onclick = () => {
      inv.restoreProduct(store, b.dataset.vrest);
      C.addAudit(store, store.auth.username, `Restored archived product ${b.dataset.vrest}`);
      saveAndRefresh();
      toast("♻ Product restored to Active Live Stock!");
    });

    root.querySelectorAll("[data-vmat]").forEach(b => b.onclick = () => openVariantMatrixModal(b.dataset.vmat, ctx));
    root.querySelectorAll("[data-vadj]").forEach(b => b.onclick = () => openAdjustOrDamageModal(b.dataset.vadj, ctx));
  }

  function openVariantMatrixModal(pid, ctx) {
    const { store, esc, toast, openModal, closeModal, saveAndRefresh } = ctx;
    const inv = global.MB_SERVICES.inventory;
    const p = (store.products || []).find(x => x.id === pid);
    if (!p) return;
    inv.normalizeProductVariants(p);
    let draft = (p.variants || []).map(v => ({ color: v.color, size: v.size, qty: v.qty, sku: v.sku || "" }));

    function draw() {
      openModal(`🎨 Size & Colour Variants — ${p.name}`, `
        <div style="font-size:12px;color:#475569;margin-bottom:8px">Manage exact stock per <strong>Colour × Size</strong>. Every change is automatically logged in <strong>Stock Movements</strong> and synced with Customer Store!</div>
        <div class="table-wrap">
          <table class="rf-table">
            <tr><th>Colour</th><th>Size</th><th>Qty</th><th>Variant SKU (opt)</th><th></th></tr>
            ${draft.map((v, i) => `
              <tr>
                <td><input data-vmc="${i}" value="${esc(v.color)}" style="width:100px;padding:4px 6px;border:1px solid #cbd5e1;border-radius:6px"></td>
                <td><input data-vms="${i}" value="${esc(v.size)}" style="width:60px;padding:4px 6px;border:1px solid #cbd5e1;border-radius:6px"></td>
                <td><input type="number" min="0" data-vmq="${i}" value="${v.qty}" style="width:64px;padding:4px 6px;border:1px solid #cbd5e1;border-radius:6px"></td>
                <td><input data-vmk="${i}" value="${esc(v.sku)}" placeholder="optional" style="width:95px;padding:4px 6px;border:1px solid #cbd5e1;border-radius:6px"></td>
                <td><button type="button" class="btn-danger" data-vmd="${i}" style="padding:3px 7px;font-size:11px">✕</button></td>
              </tr>`).join("")}
          </table>
        </div>
        <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap">
          <button type="button" class="btn-soft" id="vm-add">➕ Add Colour / Size Row</button>
          <button type="button" class="btn-forest" id="vm-save" style="margin-left:auto">Save Variants &amp; Log Changes</button>
        </div>
      `, "medium");

      document.querySelectorAll("[data-vmc]").forEach(el => el.oninput = () => { draft[el.dataset.vmc].color = el.value; });
      document.querySelectorAll("[data-vms]").forEach(el => el.oninput = () => { draft[el.dataset.vms].size = el.value; });
      document.querySelectorAll("[data-vmq]").forEach(el => el.oninput = () => { draft[el.dataset.vmq].qty = Math.max(0, Number(el.value) || 0); });
      document.querySelectorAll("[data-vmk]").forEach(el => el.oninput = () => { draft[el.dataset.vmk].sku = el.value; });
      document.querySelectorAll("[data-vmd]").forEach(el => el.onclick = () => { draft.splice(Number(el.dataset.vmd), 1); draw(); });
      document.getElementById("vm-add").onclick = () => { draft.push({ color: p.color || "Black", size: "XL", qty: 0, sku: "" }); draw(); };
      document.getElementById("vm-save").onclick = () => {
        const res = inv.replaceProductVariants(store, p.id, draft, "Size/Colour Variant Update", (store.auth && store.auth.username) || "OWNER");
        if (!res.ok) { toast("❌ " + res.error); return; }
        saveAndRefresh();
        closeModal();
        toast(`✅ Saved ${p.variants.length} variants (${res.movementsLogged} movement(s) logged)!`);
      };
    }
    draw();
  }

  function openAdjustOrDamageModal(pid, ctx) {
    const { store, esc, toast, openModal, closeModal, saveAndRefresh } = ctx;
    const inv = global.MB_SERVICES.inventory;
    const p = (store.products || []).find(x => x.id === pid);
    if (!p) return;
    inv.normalizeProductVariants(p);
    openModal(`± Stock Adjust / Damage — ${p.name}`, `
      <div class="form-grid">
        <div class="form-field full">
          <label>Select Colour / Size Variant</label>
          <select id="adj-var">
            ${(p.variants || []).map((v, i) => `<option value="${i}">${esc(v.color)} / ${esc(v.size)} (Available: ${v.qty})</option>`).join("")}
          </select>
        </div>
        <div class="form-field">
          <label>Entry Type</label>
          <select id="adj-type">
            <option value="Adjustment">Manual Stock Adjustment (+ / -)</option>
            <option value="Damage">Damage / Defective Stock (−)</option>
            <option value="Opening">Opening Stock Correction (+)</option>
          </select>
        </div>
        <div class="form-field">
          <label>Quantity Change (use - for minus)</label>
          <input type="number" id="adj-qty" value="-1">
        </div>
        <div class="form-field full">
          <label>Reason *</label>
          <input id="adj-reason" placeholder="e.g. Damaged zip, Physical count correction, Found 2 extra pcs">
        </div>
        <div class="form-field full">
          <label>Note (Optional)</label>
          <input id="adj-note" placeholder="Additional detail for audit history">
        </div>
      </div>
      <button type="button" class="btn-forest" id="adj-save" style="width:100%;padding:11px">Record Stock Movement</button>
    `, "narrow");
    document.getElementById("adj-save").onclick = () => {
      const v = (p.variants || [])[Number(document.getElementById("adj-var").value)];
      if (!v) return;
      const type = document.getElementById("adj-type").value;
      const rawQty = Number(document.getElementById("adj-qty").value) || 0;
      const reason = document.getElementById("adj-reason").value.trim() || type;
      const note = document.getElementById("adj-note").value.trim();
      const res = type === "Damage"
        ? inv.recordDamageStock(store, { productId: p.id, color: v.color, size: v.size, qty: Math.abs(rawQty), reason, note, updatedBy: store.auth && store.auth.username })
        : inv.adjustVariantStock(store, { productId: p.id, color: v.color, size: v.size, delta: rawQty, preventNegative: true, type, reason, note, updatedBy: store.auth && store.auth.username });
      if (!res.ok) { toast("⚠️ " + res.error); return; }
      saveAndRefresh();
      closeModal();
      toast(`✅ Recorded ${type}: ${v.color}/${v.size} (${res.movement.prevQty} → ${res.movement.newQty})`);
    };
  }

  function renderStockMovements(root, ctx) {
    const { store, esc, fmt, toast, saveAndRefresh } = ctx;
    const inv = global.MB_SERVICES.inventory;
    const movs = Array.isArray(store.stockMovements) ? store.stockMovements : [];
    const dmgList = movs.filter(m => m.type === "Damage");
    const dmgLoss = dmgList.reduce((s, m) => s + Number(m.costImpact || 0), 0);

    const filtered = movs.filter(m => {
      if (st.movType !== "All" && m.type !== st.movType) return false;
      if (st.movDate && (m.date || "").slice(0, 10) !== st.movDate) return false;
      if (st.movQ.trim()) {
        const hay = [m.productName, m.sku, m.color, m.size, m.reason, m.refId, m.updatedBy, m.note].join(" ").toLowerCase();
        if (!hay.includes(st.movQ.trim().toLowerCase())) return false;
      }
      return true;
    });

    root.innerHTML = `
      <div class="rf-kpi-grid" style="margin-bottom:12px">
        <div class="rf-kpi"><div class="rf-kpi-ico">🧾</div><div><div class="rf-kpi-val">${movs.length}</div><div class="rf-kpi-lbl">Total Movements</div></div></div>
        <div class="rf-kpi"><div class="rf-kpi-ico">➕</div><div><div class="rf-kpi-val" style="color:#166534">${movs.filter(m => m.changeQty > 0).length}</div><div class="rf-kpi-lbl">Stock In Entries</div></div></div>
        <div class="rf-kpi"><div class="rf-kpi-ico">➖</div><div><div class="rf-kpi-val" style="color:#b45309">${movs.filter(m => m.changeQty < 0 && m.type !== "Damage").length}</div><div class="rf-kpi-lbl">Sale / Out Entries</div></div></div>
        <div class="rf-kpi"><div class="rf-kpi-ico">⚠️</div><div><div class="rf-kpi-val" style="color:#b91c1c">${dmgList.length} (${fmt(dmgLoss)})</div><div class="rf-kpi-lbl">Damage Register Loss</div></div></div>
      </div>

      <div class="rf-panel">
        <div class="rf-panel-head">
          <h3>📊 Stock Movement History &amp; Damage Register (${filtered.length})</h3>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <button type="button" class="btn-soft" id="mov-go-stock">← Back to Live Stock</button>
            <button type="button" class="btn-saffron" id="mov-dmg-only">${st.movType === "Damage" ? "Show All" : "Damage Register"}</button>
            <button type="button" class="btn-forest" id="mov-csv">⬇ Export CSV</button>
          </div>
        </div>
        <div style="display:flex;gap:7px;flex-wrap:wrap;margin-bottom:10px">
          <input type="search" id="mov-q" value="${esc(st.movQ)}" placeholder="Search product, SKU, reason, bill ID..." style="flex:1;min-width:190px;padding:7px 10px;border:1px solid var(--rf-border);border-radius:8px;font-size:12px">
          <select id="mov-type" style="padding:7px 9px;border:1px solid var(--rf-border);border-radius:8px;font-size:12px">
            ${["All", "Opening", "Purchase", "Sale", "Return", "Exchange", "Damage", "Adjustment"].map(t => `<option value="${t}" ${st.movType === t ? "selected" : ""}>${t}</option>`).join("")}
          </select>
          <input type="date" id="mov-date" value="${esc(st.movDate)}" style="padding:6px 8px;border:1px solid var(--rf-border);border-radius:8px;font-size:12px">
        </div>
        <div class="table-wrap"><table class="rf-table">
          <tr><th>Date</th><th>Product &amp; Variant</th><th>Type</th><th>Prev → Change → New</th><th>Reason / Ref</th><th>By</th></tr>
          ${filtered.length ? filtered.slice(0, 250).map(m => `
            <tr>
              <td><small>${new Date(m.date).toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}</small></td>
              <td><strong>${esc(m.productName)}</strong><br><small style="color:#64748b">${esc(m.sku)} • ${esc(m.color)} / ${esc(m.size)}</small></td>
              <td><span class="status-pill ${m.type === "Damage" ? "st-Cancelled" : m.changeQty > 0 ? "st-Delivered" : "st-Packed"}">${esc(m.type)}</span></td>
              <td><strong>${m.prevQty}</strong> → <span style="font-weight:900;color:${m.changeQty >= 0 ? "#166534" : "#b91c1c"}">${m.changeQty >= 0 ? "+" : ""}${m.changeQty}</span> → <strong>${m.newQty}</strong>${m.costImpact > 0 ? `<br><small style="color:#b91c1c">Loss ${fmt(m.costImpact)}</small>` : ""}</td>
              <td>${esc(m.reason)}${m.refId ? `<br><small><code>${esc(m.refId)}</code></small>` : ""}${m.note ? `<br><small style="color:#64748b">${esc(m.note)}</small>` : ""}</td>
              <td><small>${esc(m.updatedBy)}</small></td>
            </tr>`).join("") : `<tr><td colspan="6" style="text-align:center;color:#64748b;padding:20px">No stock movement entries found for this filter.</td></tr>`}
        </table></div>
      </div>
    `;

    root.querySelector("#mov-go-stock").onclick = () => ctx.goTab("stock");
    root.querySelector("#mov-dmg-only").onclick = () => { st.movType = st.movType === "Damage" ? "All" : "Damage"; renderStockMovements(root, ctx); };
    root.querySelector("#mov-csv").onclick = () => {
      dlText(inv.exportMovementsCSV(store, filtered), `MiniBazaar-StockMovements-${new Date().toISOString().slice(0, 10)}.csv`, "text/csv;charset=utf-8");
      toast("✅ Stock Movements CSV exported!");
    };
    root.querySelector("#mov-q").oninput = e => { st.movQ = e.target.value; renderStockMovements(root, ctx); };
    root.querySelector("#mov-type").onchange = e => { st.movType = e.target.value; renderStockMovements(root, ctx); };
    root.querySelector("#mov-date").onchange = e => { st.movDate = e.target.value; renderStockMovements(root, ctx); };
  }

  global.MB_MODULES = global.MB_MODULES || {};
  global.MB_MODULES.inventoryUI = {
    renderLiveStock,
    renderStockMovements,
    openVariantMatrixModal,
    openAdjustOrDamageModal
  };
})(window);
