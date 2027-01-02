/* ============================================================================
 * फाइल का नाम: सप्लायर-प्रबंधन-की-स्क्रीन.js
 * पुराना नाम: modules/parties/supplier-ui.js
 * मॉड्यूल रजिस्ट्रेशन: window.MB_MODULES.supplierUI
 * मुख्य काम: सप्लायर जोड़ने/एडिट करने का मोडल, डेबिट नोट (सप्लायर रिटर्न) और सप्लायर बार UI स्क्रीन।
 * संबंधित मॉड्यूल: ग्राहक-रिटेलर-सप्लायर-की-जानकारी-रखना.js, उधार-और-बकाया-पैसों-का-हिसाब-रखना.js
 * बजट: ₹0 (100% Free • Vanilla JS • Offline PWA • GitHub Pages Safe)
 * ========================================================================== */
/* ============================================================================
 * MINI BAZAAR — Modular UI: modules/parties/supplier-ui.js
 * Phase 3 (100% Free • Vanilla JS • GitHub Pages Safe)
 * Dedicated Supplier Management Master (GSTIN, Contact, Address, Credit Days,
 * UPI/Bank Display Note, Opening Balance, Archive/Restore, Return-to-Supplier
 * Debit Note, and PDF Statement).
 * ========================================================================== */
(function (global) {
  "use strict";

  function getPpl() { return global.MB_SERVICES && global.MB_SERVICES.people; }
  function getKht() { return global.MB_SERVICES && global.MB_SERVICES.khata; }
  function getInv() { return global.MB_SERVICES && global.MB_SERVICES.inventory; }

  function openSupplierModal(supplierId, ctx) {
    const { store, esc, toast, openModal, closeModal, saveAndRefresh } = ctx;
    const ppl = getPpl();
    const existing = supplierId ? (store.parties || []).find(p => p && p.id === supplierId && p.type === "Supplier") : null;

    openModal(existing ? `Edit Supplier — ${existing.name}` : "➕ Add New Supplier Profile", `
      <div class="form-grid">
        <div class="form-field"><label>Supplier / Firm Name *</label><input id="sm-name" value="${esc(existing ? existing.name : "")}"></div>
        <div class="form-field"><label>Contact Person</label><input id="sm-cp" value="${esc(existing ? existing.contactPerson || "" : "")}"></div>
        <div class="form-field"><label>Mobile / WhatsApp</label><input id="sm-phone" maxlength="10" value="${esc(existing ? existing.phone || "" : "")}"></div>
        <div class="form-field"><label>Email</label><input id="sm-email" value="${esc(existing ? existing.email || "" : "")}"></div>
        <div class="form-field"><label>GSTIN (Optional)</label><input id="sm-gst" placeholder="15-char GSTIN" value="${esc(existing ? existing.gstin || "" : "")}"></div>
        <div class="form-field"><label>City</label><input id="sm-city" value="${esc(existing ? existing.city || "" : "")}"></div>
        <div class="form-field"><label>Payment Terms (Credit Days)</label><input type="number" min="0" id="sm-days" value="${existing ? Number(existing.creditDays || 0) : 15}"></div>
        <div class="form-field"><label>UPI / Bank Display Note</label><input id="sm-bank" placeholder="Non-secret reference note" value="${esc(existing ? existing.upiOrBankNote || "" : "")}"></div>
      </div>
      <div class="form-field"><label>Address</label><input id="sm-addr" value="${esc(existing ? existing.address || "" : "")}"></div>
      ${!existing ? `<div class="form-grid">
        <div class="form-field"><label>Opening Balance (₹)</label><input type="number" min="0" id="sm-open" value="0"></div>
        <div class="form-field"><label>Opening Type</label><select id="sm-open-dir"><option value="dena">Dena Hai (−)</option><option value="adv">Advance Paid (+)</option></select></div>
      </div>` : ""}
      <div class="form-field"><label>Notes</label><input id="sm-notes" value="${esc(existing ? existing.notes || "" : "")}"></div>
      <button type="button" class="btn-forest" style="width:100%" id="sm-save">${existing ? "Save Supplier Changes" : "Create Supplier"}</button>
    `, "wide");

    document.getElementById("sm-save").onclick = () => {
      const patch = {
        name: document.getElementById("sm-name").value,
        contactPerson: document.getElementById("sm-cp").value,
        phone: document.getElementById("sm-phone").value,
        email: document.getElementById("sm-email").value,
        gstin: document.getElementById("sm-gst").value,
        city: document.getElementById("sm-city").value,
        creditDays: Number(document.getElementById("sm-days").value) || 0,
        upiOrBankNote: document.getElementById("sm-bank").value,
        address: document.getElementById("sm-addr").value,
        notes: document.getElementById("sm-notes").value
      };
      const res = existing
        ? ppl.updateSupplier(store, existing.id, patch)
        : ppl.createSupplier(store, Object.assign({}, patch, {
          openingBalance: Number(document.getElementById("sm-open").value) || 0,
          openingIsAdvance: document.getElementById("sm-open-dir").value === "adv"
        }));
      if (!res.ok) { toast("⚠️ " + res.error); return; }
      closeModal(); toast(existing ? "✅ Supplier updated!" : "✅ Supplier created!"); saveAndRefresh();
    };
  }

  function openDebitNoteModal(supplierId, ctx) {
    const { store, esc, fmt, toast, openModal, closeModal, saveAndRefresh } = ctx;
    const kht = getKht();
    const inv = getInv();
    const sup = (store.parties || []).find(p => p && p.id === supplierId && p.type === "Supplier");
    if (!sup) { toast("Supplier not found."); return; }
    const products = store.products || [];
    if (!products.length) return;

    let pid = products[0].id;
    let col = (inv ? inv.normalizeProductVariants(products[0])[0] : { color: "Standard" }).color;
    let sz = (inv ? inv.normalizeProductVariants(products[0])[0] : { size: "Free" }).size;
    let qty = 1;
    let rate = Number(products[0].costPrice || 0);

    const draw = () => {
      const p = products.find(x => x.id === pid) || products[0];
      const vars = inv ? inv.normalizeProductVariants(p) : (p.variants || []);
      const cols = [...new Set(vars.map(v => v.color))];
      if (!cols.includes(col)) col = cols[0] || "Standard";
      const szVars = vars.filter(v => v.color === col);
      if (szVars.length && !szVars.some(v => v.size === sz)) sz = szVars[0].size;
      openModal(`Return to Supplier / Debit Note — ${sup.name}`, `
        <p style="font-size:12.5px;color:#475569;margin-top:0">Exact Colour+Size stock kam hoga aur Supplier ka <strong>Dena Hai</strong> balance <strong>${fmt(qty * rate)}</strong> se kam hoga.</p>
        <div class="form-grid">
          <div class="form-field"><label>Product</label><select id="dn-pid">${products.map(pr => `<option value="${esc(pr.id)}" ${pr.id === pid ? "selected" : ""}>${esc(pr.name)}</option>`).join("")}</select></div>
          <div class="form-field"><label>Colour</label><select id="dn-col">${cols.map(c => `<option ${c === col ? "selected" : ""}>${esc(c)}</option>`).join("")}</select></div>
          <div class="form-field"><label>Size (Avail)</label><select id="dn-sz">${szVars.map(v => `<option value="${esc(v.size)}" ${v.size === sz ? "selected" : ""}>${esc(v.size)} (${v.qty})</option>`).join("")}</select></div>
          <div class="form-field"><label>Qty</label><input type="number" min="1" id="dn-qty" value="${qty}"></div>
          <div class="form-field"><label>Cost Rate (₹)</label><input type="number" min="0" id="dn-rate" value="${rate}"></div>
          <div class="form-field"><label>Reason *</label><input id="dn-reason" placeholder="Damaged batch / Wrong item"></div>
        </div>
        <button type="button" class="btn-danger" style="width:100%" id="dn-save">Confirm Debit Note (${fmt(qty * rate)})</button>
      `, "wide");
      document.getElementById("dn-pid").onchange = e => { pid = e.target.value; rate = Number((products.find(x => x.id === pid) || {}).costPrice || 0); draw(); };
      document.getElementById("dn-col").onchange = e => { col = e.target.value; draw(); };
      document.getElementById("dn-sz").onchange = e => { sz = e.target.value; };
      document.getElementById("dn-qty").onchange = e => { qty = Math.max(1, Math.floor(Number(e.target.value) || 1)); draw(); };
      document.getElementById("dn-rate").onchange = e => { rate = Math.max(0, Number(e.target.value) || 0); draw(); };
      document.getElementById("dn-save").onclick = () => {
        const res = kht.recordSupplierReturn(store, {
          supplierId: sup.id,
          items: [{ productId: pid, color: col, size: sz, qty, costRate: rate }],
          reason: document.getElementById("dn-reason").value.trim() || "Supplier Return / Debit Note"
        });
        if (!res.ok) { toast("⚠️ " + res.error); return; }
        closeModal(); toast(`✅ Debit Note ${res.record.id} recorded!`); saveAndRefresh();
      };
    };
    draw();
  }

  function renderSupplierBarHtml(sup, esc) {
    return `
      <button type="button" class="btn-soft" style="padding:3px 7px;font-size:11px" data-sup-edit="${esc(sup.id)}">Edit</button>
      <button type="button" class="btn-danger" style="padding:3px 7px;font-size:11px" data-sup-dn="${esc(sup.id)}">Debit Note</button>
    `;
  }

  global.MB_MODULES = global.MB_MODULES || {};
  global.MB_MODULES.supplierUI = { openSupplierModal, openDebitNoteModal, renderSupplierBarHtml };
})(window);
