/* ============================================================================
 * फाइल का नाम: ऑफर-और-डिस्काउंट-की-स्क्रीन.js
 * पुराना नाम: modules/marketing/offers-ui.js
 * मॉड्यूल रजिस्ट्रेशन: window.MB_MODULES.offersUI
 * मुख्य काम: Sunday Sale व 12h Flash Offer नियम बनाने, टॉगल करने और ऑटो-एक्सपायर इतिहास देखने की UI स्क्रीन।
 * संबंधित मॉड्यूल: ऑफर-और-डिस्काउंट-का-प्रबंधन-करना.js
 * बजट: ₹0 (100% Free • Vanilla JS • Offline PWA • GitHub Pages Safe)
 * ========================================================================== */
/* ============================================================================
 * MINI BAZAAR — Modular UI: modules/marketing/offers-ui.js
 * Phase 5 (100% Free • ₹0/Month • Vanilla JS • GitHub Pages Safe)
 * Product-wise / Category-wise / All Discount Rules, Automatic Offer Expiry,
 * Pause/Resume Toggle, and Offer History mounted cleanly inside 12h Offers
 * and Sunday Sale without removing any existing countdown/coupon/banner UI.
 * ========================================================================== */
(function (global) {
  "use strict";

  function getMkt() { return global.MB_SERVICES && global.MB_SERVICES.marketing; }

  function renderOfferRulesPanel(container, ctx, kindFilter) {
    const { store, esc, fmt, toast, openModal, closeModal, saveAndRefresh } = ctx;
    const mkt = getMkt();
    if (!mkt) return;
    const expRes = mkt.expireOverdueOffers(store);
    if (expRes.expiredCount > 0 && ctx.C && ctx.C.saveStore) ctx.C.saveStore(store);

    const offers = (store.offers || []).filter(o => !kindFilter || o.kind === kindFilter);
    const history = (store.offerHistory || []).slice(0, 30);
    const cats = [...new Set((store.products || []).map(p => p.category || "Other"))];
    const activeCount = mkt.getActiveOffers(store).length;

    container.innerHTML = `
      <div class="rf-panel" style="margin-top:12px">
        <div class="rf-panel-head" style="gap:8px;flex-wrap:wrap">
          <h3>🎯 Advanced Offer &amp; Discount Rules (Active: ${activeCount})</h3>
          <button type="button" class="btn-forest" id="ofr-add-rule">+ New Offer Rule</button>
        </div>
        <div style="font-size:12px;color:#475569;margin-bottom:8px">Base product prices remain untouched; active non-expired offers apply dynamically and auto-expire on schedule (₹0 local JS engine).</div>
        <div class="table-wrap"><table class="rf-table">
          <tr><th>Offer</th><th>Scope</th><th>Discount</th><th>Ends At</th><th>Status</th><th>Action</th></tr>
          ${offers.length ? offers.map(o => `<tr>
            <td><strong>${esc(o.title)}</strong><br><small style="color:#64748b">${esc(o.kind)}</small></td>
            <td style="font-size:12px">${esc(o.scope)}${o.targetIds && o.targetIds.length ? `<br><small>${esc(o.targetIds.slice(0, 3).join(", "))}${o.targetIds.length > 3 ? "…" : ""}</small>` : ""}</td>
            <td><strong>${o.discountType === "PERCENT" ? o.discountValue + "%" : fmt(o.discountValue)} OFF</strong></td>
            <td style="font-size:11.5px">${new Date(o.endsAt).toLocaleString("en-IN")}</td>
            <td><span class="status-pill ${o.status === "Active" && o.active ? "st-Delivered" : o.status === "Expired" ? "st-Cancelled" : "st-Packed"}">${esc(o.status || (o.active ? "Active" : "Paused"))}</span></td>
            <td>
              ${o.status !== "Expired" ? `<button type="button" class="btn-soft" style="padding:3px 8px;font-size:11px" data-ofr-tog="${esc(o.id)}" data-ofr-next="${o.active ? "0" : "1"}">${o.active ? "Pause" : "Enable"}</button>` : `<small style="color:#64748b">Auto-expired</small>`}
            </td>
          </tr>`).join("") : `<tr><td colspan="6" style="text-align:center;color:#64748b;padding:14px">Abhi koi custom offer rule nahi hai. "+ New Offer Rule" dabakar banayein!</td></tr>`}
        </table></div>
      </div>

      <div class="rf-panel" style="margin-top:12px">
        <div class="rf-panel-head"><h3>📜 Offer History (${history.length})</h3></div>
        <div class="table-wrap"><table class="rf-table">
          <tr><th>Date</th><th>Offer</th><th>Event</th><th>Details</th></tr>
          ${history.length ? history.map(h => `<tr>
            <td style="font-size:11px">${new Date(h.date).toLocaleString("en-IN")}</td>
            <td><strong>${esc(h.title || h.offerId)}</strong></td>
            <td><span class="status-pill ${h.action === "AUTO_EXPIRED" ? "st-Cancelled" : "st-New"}">${esc(h.action)}</span></td>
            <td style="font-size:11.5px">${esc(h.summary || "")}</td>
          </tr>`).join("") : `<tr><td colspan="4" style="text-align:center;color:#64748b;padding:12px">No offer history recorded yet.</td></tr>`}
        </table></div>
      </div>`;

    container.querySelectorAll("[data-ofr-tog]").forEach(b => b.onclick = () => {
      const r = mkt.toggleOffer(store, b.dataset.ofrTog, b.dataset.ofrNext === "1");
      if (!r.ok) { toast("⚠️ " + r.error); return; }
      toast(`✅ Offer ${r.offer.status}`); saveAndRefresh();
    });

    container.querySelector("#ofr-add-rule").onclick = () => {
      const products = (store.products || []).filter(p => !p.archived);
      openModal("➕ Create Offer / Discount Rule", `
        <div class="form-grid">
          <div class="form-field full"><label>Offer Title *</label><input id="or-title" placeholder="e.g. Weekend Jacket Flash 15%"></div>
          <div class="form-field"><label>Kind</label><select id="or-kind"><option value="FLASH_12H">Flash 12h Offer</option><option value="SUNDAY_SALE">Sunday Sale Rule</option><option value="CUSTOM_OFFER">Custom Offer</option></select></div>
          <div class="form-field"><label>Discount Type</label><select id="or-dtype"><option value="PERCENT">Percentage (%)</option><option value="FLAT">Flat Amount (₹)</option></select></div>
          <div class="form-field"><label>Discount Value *</label><input type="number" id="or-dval" min="1" value="10"></div>
          <div class="form-field"><label>Duration (Hours)</label><input type="number" id="or-hrs" min="1" max="720" value="12"></div>
          <div class="form-field"><label>Scope</label><select id="or-scope"><option value="PRODUCT">Specific Products</option><option value="CATEGORY">Category</option><option value="ALL">All Active Products</option></select></div>
          <div class="form-field"><label>Min Product Price (₹)</label><input type="number" id="or-minp" min="0" value="0"></div>
        </div>
        <div class="form-field" id="or-tbox">
          <label>Pick Target Product(s) / Category</label>
          <select id="or-targets" multiple style="height:105px">
            ${products.map(p => `<option value="${esc(p.id)}">${esc(p.name)} (${esc(p.sku || p.id)}) — ${fmt(p.price)}</option>`).join("")}
          </select>
        </div>
        <button type="button" class="btn-forest" style="width:100%" id="or-save">Create Offer Rule</button>
      `, "wide");

      const scopeEl = document.getElementById("or-scope");
      scopeEl.onchange = () => {
        const box = document.getElementById("or-tbox");
        const sel = document.getElementById("or-targets");
        if (scopeEl.value === "ALL") { box.style.display = "none"; return; }
        box.style.display = "block";
        sel.innerHTML = scopeEl.value === "CATEGORY"
          ? cats.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join("")
          : products.map(p => `<option value="${esc(p.id)}">${esc(p.name)} (${esc(p.sku || p.id)}) — ${fmt(p.price)}</option>`).join("");
      };

      document.getElementById("or-save").onclick = () => {
        const sel = document.getElementById("or-targets");
        const targetIds = scopeEl.value === "ALL" ? [] : Array.from(sel.selectedOptions).map(o => o.value);
        const r = mkt.createOffer(store, {
          title: document.getElementById("or-title").value.trim(),
          kind: document.getElementById("or-kind").value,
          discountType: document.getElementById("or-dtype").value,
          discountValue: Number(document.getElementById("or-dval").value) || 0,
          durationHrs: Number(document.getElementById("or-hrs").value) || 12,
          scope: scopeEl.value,
          targetIds,
          minPrice: Number(document.getElementById("or-minp").value) || 0
        });
        if (!r.ok) { toast("⚠️ " + r.error); return; }
        closeModal(); toast(`✅ Offer "${r.offer.title}" created!`); saveAndRefresh();
      };
    };
  }

  global.MB_MODULES = global.MB_MODULES || {};
  global.MB_MODULES.offersUI = { renderOfferRulesPanel };
})(window);
