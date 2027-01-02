/* ============================================================================
 * फाइल का नाम: नया-माल-खरीदने-की-स्क्रीन.js
 * पुराना नाम: modules/purchases/purchase-ui.js
 * मॉड्यूल रजिस्ट्रेशन: window.MB_MODULES.purchaseUI
 * मुख्य काम: Buy & Expense टैब, मल्टी-आइटम खरीद मोडल, सप्लायर भुगतान और खर्च रसीद प्रबंधन UI स्क्रीन।
 * संबंधित मॉड्यूल: नया-माल-खरीदने-का-रिकॉर्ड-रखना.js, दुकान-की-आमदनी-और-खर्च-का-हिसाब-रखना.js
 * बजट: ₹0 (100% Free • Vanilla JS • Offline PWA • GitHub Pages Safe)
 * ========================================================================== */
/* ============================================================================
 * MINI BAZAAR — Modular UI: modules/purchases/purchase-ui.js
 * Phase 2: Multi-Item Wholesale Purchases (Product + Colour + Size + Qty +
 * Rate + Extra Charges), Supplier Balances & Partial Payments, Khata Ledger
 * Viewer, Legacy `itemsText` Compatibility, and preserved Shop Expenses.
 * ========================================================================== */
(function (global) {
  "use strict";

  function getInv() { return global.MB_SERVICES && global.MB_SERVICES.inventory; }
  function getPur() { return global.MB_SERVICES && global.MB_SERVICES.purchase; }
  function getBil() { return global.MB_SERVICES && global.MB_SERVICES.billing; }

  function renderExpensesAndPurchases(root, ctx) {
    const { store, esc, fmt, C, toast, openModal, closeModal, saveAndRefresh } = ctx;
    const purSvc = getPur();
    if (purSvc && purSvc.ensurePurchaseArrays) purSvc.ensurePurchaseArrays(store);

    const purchases = store.purchases || [];
    const expenses = store.expenses || [];
    const suppliers = purSvc ? purSvc.getSupplierSummaries(store) : [];

    const totalPurAmt = purchases.reduce((s, p) => s + (Number(p.amount) || 0), 0);
    const totalExpAmt = expenses.reduce((s, e) => s + (Number(e.amount) || 0), 0);
    const totalPayable = suppliers.reduce((s, sp) => s + sp.payable, 0);

    root.innerHTML = `
      <div class="rf-kpi-grid" style="margin-bottom:12px">
        <div class="rf-kpi"><div class="rf-kpi-ico">📥</div><div><div class="rf-kpi-val">${fmt(totalPurAmt)}</div><div class="rf-kpi-lbl">Total Purchases (${purchases.length})</div></div></div>
        <div class="rf-kpi"><div class="rf-kpi-ico">🔴</div><div><div class="rf-kpi-val" style="color:${totalPayable > 0 ? "#b91c1c" : "#1e4d3b"}">${fmt(totalPayable)}</div><div class="rf-kpi-lbl">Supplier Payable (Dena)</div></div></div>
        <div class="rf-kpi"><div class="rf-kpi-ico">💸</div><div><div class="rf-kpi-val" style="color:#b91c1c">${fmt(totalExpAmt)}</div><div class="rf-kpi-lbl">Shop Expenses (${expenses.length})</div></div></div>
      </div>

      <div class="rf-panel">
        <div class="rf-panel-head" style="gap:8px;flex-wrap:wrap">
          <h3>📥 Wholesale Purchases (Multi-Item Stock In)</h3>
          <button type="button" class="btn-forest" id="pur-add-multi">➕ New Multi-Item Purchase</button>
        </div>
        <div class="table-wrap"><table class="rf-table">
          <tr><th>Date / Bill No</th><th>Supplier</th><th>Items</th><th>Total</th><th>Paid / Due</th><th>Status</th><th>Action</th></tr>
          ${purchases.length ? purchases.map(p => {
            const due = Number(p.dueAmount != null ? p.dueAmount : Math.max(0, (Number(p.amount) || 0) - (Number(p.paid) || 0)));
            const stLbl = p.paymentStatus || (due === 0 ? "Paid" : (Number(p.paid) > 0 ? "Partial" : "Unpaid"));
            return `<tr>
              <td><strong>${esc(p.billNo || p.id)}</strong><br><small style="color:#64748b">${esc(p.date)}</small></td>
              <td><strong>${esc(p.supplier)}</strong></td>
              <td style="font-size:12px">${esc(p.itemsText || "")}${p.isStructured ? `<br><small style="color:#0369a1">${(p.items || []).length} rows • ${p.itemCount || 0} pcs</small>` : `<br><small style="color:#64748b">Legacy entry</small>`}</td>
              <td><strong>${fmt(p.amount)}</strong>${(p.transportCost || p.loadingCost || p.otherCharges) ? `<br><small style="color:#64748b">+₹${(Number(p.transportCost)||0)+(Number(p.loadingCost)||0)+(Number(p.otherCharges)||0)} chg</small>` : ""}</td>
              <td style="font-size:12px"><span style="color:#15803d">Paid ${fmt(p.paid)}</span><br><small>(${esc(p.mode || "-")})</small>${due > 0 ? `<br><span style="color:#b91c1c;font-weight:700">Due ${fmt(due)}</span>` : ""}</td>
              <td><span class="status-pill ${due === 0 ? "st-Delivered" : "st-Packed"}">${esc(stLbl)}</span></td>
              <td>
                <div style="display:flex;gap:4px;flex-wrap:wrap">
                  ${p.isStructured ? `<button type="button" class="btn-soft" style="padding:3px 7px;font-size:11px" data-pur-view="${esc(p.id)}">Items</button>` : ""}
                  ${due > 0 ? `<button type="button" class="btn-forest" style="padding:3px 7px;font-size:11px" data-pur-pay="${esc(p.id)}">₹ Pay Due</button>` : ""}
                </div>
              </td>
            </tr>`;
          }).join("") : `<tr><td colspan="7" style="text-align:center;color:#64748b;padding:18px">Abhi koi purchase bill nahi hai.</td></tr>`}
        </table></div>
      </div>

      <div class="rf-panel">
        <div class="rf-panel-head" style="gap:8px;flex-wrap:wrap"><h3>🏢 Supplier Balances &amp; Khata (${suppliers.length})</h3><button type="button" class="btn-soft" id="sup-add-new">➕ Add Supplier Profile</button></div>
        <div class="table-wrap"><table class="rf-table">
          <tr><th>Supplier</th><th>Purchases</th><th>Total Bought / Paid</th><th>Current Balance</th><th>Action</th></tr>
          ${suppliers.length ? suppliers.map(s => `<tr>
            <td><strong>${esc(s.name)}</strong><br><small>${esc(s.phone || "-")}</small></td>
            <td>${s.purchaseCount} bills</td>
            <td style="font-size:12px">${fmt(s.totalBought)} / <span style="color:#15803d">${fmt(s.totalPaid)}</span></td>
            <td style="font-weight:800;color:${s.balance < 0 ? "#b91c1c" : s.balance > 0 ? "#15803d" : "#475569"}">
              ${s.balance < 0 ? "−" + fmt(Math.abs(s.balance)) + " (Dena)" : s.balance > 0 ? "+" + fmt(s.balance) + " (Advance)" : "₹0 (Settled)"}
            </td>
            <td>
              <div style="display:flex;gap:4px;flex-wrap:wrap">
                <button type="button" class="btn-forest" style="padding:3px 7px;font-size:11px" data-sup-pay="${esc(s.id)}">₹ Pay</button>
                <button type="button" class="btn-soft" style="padding:3px 7px;font-size:11px" data-sup-log="${esc(s.id)}">Ledger (${s.txCount})</button>
                <button type="button" class="btn-soft" style="padding:3px 7px;font-size:11px" data-sup-edit="${esc(s.id)}">Profile</button>
                <button type="button" class="btn-danger" style="padding:3px 7px;font-size:11px" data-sup-dn="${esc(s.id)}">Debit Note</button>
              </div>
            </td>
          </tr>`).join("") : `<tr><td colspan="5" style="text-align:center;color:#64748b;padding:14px">Purchase save karne par Supplier automatically yahan add ho jayega.</td></tr>`}
        </table></div>
      </div>

      <div class="rf-panel">
        <div class="rf-panel-head" style="gap:8px;flex-wrap:wrap">
          <h3>💸 Shop Expenses (Kharcha)</h3>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <button type="button" class="btn-soft" id="exp-cats">Categories</button>
            <button type="button" class="btn-saffron" id="exp-add">➕ Add Expense</button>
          </div>
        </div>
        <div class="table-wrap"><table class="rf-table">
          <tr><th>Date</th><th>Category</th><th>Mode</th><th>Note</th><th>Amount</th><th>Receipt</th></tr>
          ${expenses.length ? expenses.map(e => `<tr>
            <td>${esc(e.date)}</td>
            <td><strong>${esc(e.category)}</strong></td>
            <td><span class="status-pill st-New">${esc(e.paymentMode || "Cash")}</span></td>
            <td style="font-size:12px">${esc(e.note || "-")}${e.refNo ? `<br><small style="color:#64748b">Ref: ${esc(e.refNo)}</small>` : ""}</td>
            <td style="color:#b91c1c;font-weight:700">${fmt(e.amount)}</td>
            <td>${e.hasReceipt ? `<button type="button" class="btn-soft" style="padding:3px 7px;font-size:11px" data-exp-rec="${esc(e.id)}">📷 View</button>` : `<small style="color:#94a3b8">—</small>`}</td>
          </tr>`).join("") : `<tr><td colspan="6" style="text-align:center;color:#64748b;padding:14px">Abhi koi shop expense nahi hai.</td></tr>`}
        </table></div>
      </div>
    `;

    root.querySelector("#pur-add-multi").onclick = () => openMultiPurchaseModal(ctx);
    root.querySelectorAll("[data-pur-view]").forEach(b => b.onclick = () => openPurchaseItemsModal(b.dataset.purView, ctx));
    root.querySelectorAll("[data-pur-pay]").forEach(b => b.onclick = () => openSupplierPayModal({ purchaseId: b.dataset.purPay }, ctx));
    root.querySelectorAll("[data-sup-pay]").forEach(b => b.onclick = () => openSupplierPayModal({ supplierId: b.dataset.supPay }, ctx));
    root.querySelectorAll("[data-sup-log]").forEach(b => b.onclick = () => openSupplierLedgerModal(b.dataset.supLog, ctx));
    const supUI = global.MB_MODULES && global.MB_MODULES.supplierUI;
    const addSupBtn = root.querySelector("#sup-add-new");
    if (addSupBtn && supUI) addSupBtn.onclick = () => supUI.openSupplierModal(null, ctx);
    root.querySelectorAll("[data-sup-edit]").forEach(b => b.onclick = () => supUI && supUI.openSupplierModal(b.dataset.supEdit, ctx));
    root.querySelectorAll("[data-sup-dn]").forEach(b => b.onclick = () => supUI && supUI.openDebitNoteModal(b.dataset.supDn, ctx));

    const finSvc = global.MB_SERVICES && global.MB_SERVICES.finance;
    root.querySelector("#exp-cats").onclick = () => {
      if (!finSvc) return;
      const drawCats = () => {
        const cats = finSvc.getExpenseCategories(store);
        openModal("Manage Expense Categories", `
          <div style="display:flex;gap:6px;margin-bottom:10px">
            <input id="ec-new" placeholder="New category name..." style="flex:1;padding:7px 10px;border:1px solid var(--rf-border);border-radius:8px">
            <button type="button" class="btn-forest" id="ec-add">Add</button>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:6px">
            ${cats.map(c => `<span style="background:#f1f5f9;border:1px solid #cbd5e1;padding:4px 9px;border-radius:999px;font-size:12px;display:inline-flex;gap:6px;align-items:center">${esc(c)} <button type="button" data-ec-del="${esc(c)}" style="border:none;background:none;color:#b91c1c;font-weight:900;cursor:pointer">✕</button></span>`).join("")}
          </div>
        `, "narrow");
        document.getElementById("ec-add").onclick = () => {
          const r = finSvc.addExpenseCategory(store, document.getElementById("ec-new").value);
          if (!r.ok) { toast("⚠️ " + r.error); return; }
          C.saveStore(store); drawCats();
        };
        document.querySelectorAll("[data-ec-del]").forEach(b => b.onclick = () => {
          const r = finSvc.removeExpenseCategory(store, b.dataset.ecDel);
          if (!r.ok) { toast("⚠️ " + r.error); return; }
          C.saveStore(store); drawCats();
        });
      };
      drawCats();
    };
    root.querySelectorAll("[data-exp-rec]").forEach(b => b.onclick = async () => {
      if (!finSvc) return;
      const rec = await finSvc.loadReceiptFromIdb(b.dataset.expRec);
      if (!rec || !rec.dataUrl) { toast("Receipt IndexedDB mein nahi mili."); return; }
      openModal(`Expense Receipt — ${b.dataset.expRec}`, `<div style="text-align:center"><img src="${rec.dataUrl}" alt="Receipt" style="max-width:100%;max-height:70dvh;border-radius:8px;border:1px solid #cbd5e1"><div style="font-size:11.5px;color:#64748b;margin-top:6px">Stored safely in IndexedDB (not bloating localStorage)</div></div>`, "medium");
    });
    root.querySelector("#exp-add").onclick = () => {
      const cats = finSvc ? finSvc.getExpenseCategories(store) : ["Shop Rent", "Electricity", "Staff Salary", "Instagram Ads", "Carry Bags", "Chai / Misc"];
      let receiptDataUrl = "", receiptName = "";
      openModal("➕ Add Shop Expense", `
        <div class="form-grid">
          <div class="form-field"><label>Category</label><select id="ex-cat">${cats.map(c => `<option>${esc(c)}</option>`).join("")}</select></div>
          <div class="form-field"><label>Date</label><input type="date" id="ex-date" value="${C.todayISO()}"></div>
          <div class="form-field"><label>Amount (₹) *</label><input type="number" id="ex-amt" min="1"></div>
          <div class="form-field"><label>Payment Mode</label><select id="ex-mode"><option>Cash</option><option>UPI</option><option>Bank</option><option>Card</option></select></div>
        </div>
        <div class="form-field"><label>Ref / Bill No (Optional)</label><input id="ex-ref" placeholder="Bill / UTR ref"></div>
        <div class="form-field"><label>Note</label><input id="ex-note" placeholder="Expense details..."></div>
        <div class="form-field">
          <label>Receipt Photo (Optional • Compressed &amp; Saved in IDB)</label>
          <input type="file" id="ex-file" accept="image/*">
          <div id="ex-rstat" style="font-size:11px;color:#64748b;margin-top:4px"></div>
        </div>
        <button type="button" class="btn-saffron" style="width:100%" id="ex-save">Save Expense</button>
      `, "narrow");
      const fileEl = document.getElementById("ex-file");
      fileEl.onchange = async () => {
        const f = fileEl.files && fileEl.files[0];
        if (!f || !finSvc) return;
        document.getElementById("ex-rstat").textContent = "Compressing...";
        try {
          const comp = await finSvc.compressReceiptImage(f, 900, 0.65);
          receiptDataUrl = comp.dataUrl;
          receiptName = f.name || "receipt.jpg";
          document.getElementById("ex-rstat").textContent = `Ready: ${comp.width}×${comp.height}px (~${Math.round(comp.bytes / 1024)} KB)`;
        } catch (err) {
          document.getElementById("ex-rstat").textContent = "⚠️ " + err.message;
        }
      };
      document.getElementById("ex-save").onclick = async () => {
        const btn = document.getElementById("ex-save");
        btn.disabled = true;
        if (finSvc && finSvc.createExpense) {
          const r = await finSvc.createExpense(store, {
            category: document.getElementById("ex-cat").value,
            date: document.getElementById("ex-date").value || C.todayISO(),
            amount: Number(document.getElementById("ex-amt").value) || 0,
            paymentMode: document.getElementById("ex-mode").value,
            refNo: document.getElementById("ex-ref").value.trim(),
            note: document.getElementById("ex-note").value.trim(),
            receiptDataUrl, receiptName
          });
          if (!r.ok) { btn.disabled = false; toast("⚠️ " + r.error); return; }
          closeModal(); toast(`✅ Expense saved${r.expense.hasReceipt ? " + Receipt in IDB!" : "!"}`); saveAndRefresh();
          return;
        }
        const amt = Number(document.getElementById("ex-amt").value) || 0;
        if (amt <= 0) { btn.disabled = false; toast("Valid amount daalein."); return; }
        store.expenses.unshift({ id: C.makeId("EXP"), date: C.todayISO(), category: document.getElementById("ex-cat").value, note: document.getElementById("ex-note").value.trim(), amount: amt });
        closeModal(); toast("✅ Expense saved!"); saveAndRefresh();
      };
    };
  }

  function openMultiPurchaseModal(ctx) {
    const { store, esc, fmt, C, toast, openModal, closeModal, saveAndRefresh } = ctx;
    const inv = getInv();
    const purSvc = getPur();
    const products = store.products || [];
    if (!products.length) { toast("Pehle kam se kam 1 product add karein."); return; }

    const firstProd = products[0];
    const firstVar = inv ? (inv.normalizeProductVariants(firstProd)[0] || { color: "Standard", size: "Free" }) : { color: "Standard", size: "Free" };
    const existingSuppliers = (store.parties || []).filter(p => p && p.type === "Supplier");

    const draft = {
      supplierName: existingSuppliers[0] ? existingSuppliers[0].name : "",
      supplierPhone: existingSuppliers[0] ? (existingSuppliers[0].phone || "") : "",
      billNo: "",
      date: C.todayISO(),
      transportCost: 0,
      loadingCost: 0,
      otherCharges: 0,
      paid: 0,
      mode: "UPI",
      note: "",
      updateCost: false,
      rows: [{
        productId: firstProd.id,
        color: firstVar.color || "Standard",
        size: firstVar.size || "Free",
        qty: 1,
        costRate: Number(firstProd.costPrice) || 0
      }]
    };

    const draw = () => {
      const sub = draft.rows.reduce((s, r) => s + (Number(r.qty) || 0) * (Number(r.costRate) || 0), 0);
      const grand = sub + (Number(draft.transportCost) || 0) + (Number(draft.loadingCost) || 0) + (Number(draft.otherCharges) || 0);
      const due = Math.max(0, grand - (Number(draft.paid) || 0));

      openModal("➕ New Multi-Item Wholesale Purchase", `
        <div class="form-grid">
          <div class="form-field">
            <label>Supplier Name *</label>
            <input id="mp-sup" list="mp-sup-list" placeholder="Type or pick supplier" value="${esc(draft.supplierName)}">
            <datalist id="mp-sup-list">${existingSuppliers.map(s => `<option value="${esc(s.name)}">`).join("")}</datalist>
          </div>
          <div class="form-field"><label>Supplier Phone</label><input id="mp-phone" maxlength="10" value="${esc(draft.supplierPhone)}"></div>
          <div class="form-field"><label>Supplier Bill No</label><input id="mp-billno" placeholder="e.g. INV-2027-01" value="${esc(draft.billNo)}"></div>
          <div class="form-field"><label>Purchase Date</label><input type="date" id="mp-date" value="${esc(draft.date)}"></div>
        </div>

        <div style="display:flex;justify-content:space-between;align-items:center;margin:10px 0 6px">
          <strong style="font-size:13px">Products (${draft.rows.length} rows)</strong>
          <button type="button" class="btn-soft" id="mp-add-row" style="padding:4px 10px;font-size:12px">+ Add Product Row</button>
        </div>
        <div style="max-height:240px;overflow-y:auto;border:1px solid var(--rf-border);border-radius:8px;padding:8px;margin-bottom:10px">
          ${draft.rows.map((r, idx) => {
            const p = products.find(x => x.id === r.productId) || products[0];
            const vars = inv ? inv.normalizeProductVariants(p) : (p.variants || []);
            const cols = [...new Set(vars.map(v => v.color).concat([r.color || "Standard"]))];
            const sizes = [...new Set(vars.map(v => v.size).concat([r.size || "Free"]))];
            return `
            <div style="border-bottom:1px dashed var(--rf-border);padding-bottom:8px;margin-bottom:8px">
              <div style="display:flex;gap:6px;align-items:center;margin-bottom:5px">
                <select data-mp-pid="${idx}" style="flex:1;padding:6px;border:1px solid var(--rf-border);border-radius:6px;font-size:12px">
                  ${products.map(pr => `<option value="${esc(pr.id)}" ${pr.id === r.productId ? "selected" : ""}>${esc(pr.name)} (${esc(pr.sku || pr.id)})</option>`).join("")}
                </select>
                <button type="button" class="btn-danger" data-mp-del="${idx}" style="padding:4px 8px;font-size:11px">✕</button>
              </div>
              <div style="display:grid;grid-template-columns:1fr 1fr 70px 85px 80px;gap:5px;align-items:center;font-size:11.5px">
                <input data-mp-col="${idx}" list="mp-col-${idx}" value="${esc(r.color)}" placeholder="Colour" style="padding:5px;border:1px solid var(--rf-border);border-radius:6px">
                <datalist id="mp-col-${idx}">${cols.map(c => `<option value="${esc(c)}">`).join("")}</datalist>
                <input data-mp-sz="${idx}" list="mp-sz-${idx}" value="${esc(r.size)}" placeholder="Size" style="padding:5px;border:1px solid var(--rf-border);border-radius:6px">
                <datalist id="mp-sz-${idx}">${sizes.map(s => `<option value="${esc(s)}">`).join("")}</datalist>
                <input type="number" min="1" data-mp-qty="${idx}" value="${r.qty}" placeholder="Qty" style="padding:5px;border:1px solid var(--rf-border);border-radius:6px">
                <input type="number" min="0" data-mp-rate="${idx}" value="${r.costRate}" placeholder="Rate" style="padding:5px;border:1px solid var(--rf-border);border-radius:6px">
                <strong style="text-align:right">${fmt((Number(r.qty) || 0) * (Number(r.costRate) || 0))}</strong>
              </div>
            </div>`;
          }).join("")}
        </div>

        <div class="form-grid">
          <div class="form-field"><label>Transport (₹)</label><input type="number" min="0" id="mp-trans" value="${draft.transportCost}"></div>
          <div class="form-field"><label>Loading (₹)</label><input type="number" min="0" id="mp-load" value="${draft.loadingCost}"></div>
          <div class="form-field"><label>Other Charges (₹)</label><input type="number" min="0" id="mp-other" value="${draft.otherCharges}"></div>
          <div class="form-field"><label>Paid Now (₹)</label><input type="number" min="0" id="mp-paid" value="${draft.paid}"></div>
          <div class="form-field"><label>Payment Mode</label><select id="mp-mode">${["UPI", "Cash", "Bank", "Credit"].map(m => `<option ${draft.mode === m ? "selected" : ""}>${m}</option>`).join("")}</select></div>
          <div class="form-field"><label>Note</label><input id="mp-note" value="${esc(draft.note)}" placeholder="Optional note"></div>
        </div>
        <label style="display:flex;align-items:center;gap:6px;font-size:12px;margin:4px 0 10px">
          <input type="checkbox" id="mp-updcost" ${draft.updateCost ? "checked" : ""}> Product ka default Purchase Cost bhi update karein
        </label>
        <div style="background:#f8fafc;border:1px solid var(--rf-border);border-radius:8px;padding:10px;margin-bottom:10px;font-size:13px;display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px">
          <span>Items: <strong>${fmt(sub)}</strong></span>
          <span>Grand Total: <strong style="color:#1e4d3b">${fmt(grand)}</strong></span>
          <span>Due (Dena): <strong style="color:${due > 0 ? "#b91c1c" : "#15803d"}">${fmt(due)}</strong></span>
        </div>
        <button type="button" class="btn-forest" style="width:100%;padding:11px" id="mp-save">✅ Save Purchase &amp; Add Stock</button>
      `, "wide");

      const syncHdr = () => {
        draft.supplierName = document.getElementById("mp-sup").value;
        draft.supplierPhone = document.getElementById("mp-phone").value;
        draft.billNo = document.getElementById("mp-billno").value;
        draft.date = document.getElementById("mp-date").value;
        draft.transportCost = Number(document.getElementById("mp-trans").value) || 0;
        draft.loadingCost = Number(document.getElementById("mp-load").value) || 0;
        draft.otherCharges = Number(document.getElementById("mp-other").value) || 0;
        draft.paid = Number(document.getElementById("mp-paid").value) || 0;
        draft.mode = document.getElementById("mp-mode").value;
        draft.note = document.getElementById("mp-note").value;
        draft.updateCost = document.getElementById("mp-updcost").checked;
      };

      document.getElementById("mp-add-row").onclick = () => {
        syncHdr();
        const pr = products[0];
        const fv = inv ? (inv.normalizeProductVariants(pr)[0] || { color: "Standard", size: "Free" }) : { color: "Standard", size: "Free" };
        draft.rows.push({ productId: pr.id, color: fv.color, size: fv.size, qty: 1, costRate: Number(pr.costPrice) || 0 });
        draw();
      };
      document.querySelectorAll("[data-mp-del]").forEach(b => b.onclick = () => {
        syncHdr();
        if (draft.rows.length <= 1) { toast("Kam se kam 1 row zaroori hai."); return; }
        draft.rows.splice(Number(b.dataset.mpDel), 1);
        draw();
      });
      document.querySelectorAll("[data-mp-pid]").forEach(sel => sel.onchange = () => {
        syncHdr();
        const i = Number(sel.dataset.mpPid);
        const pr = products.find(x => x.id === sel.value) || products[0];
        const fv = inv ? (inv.normalizeProductVariants(pr)[0] || { color: "Standard", size: "Free" }) : { color: "Standard", size: "Free" };
        draft.rows[i] = { productId: pr.id, color: fv.color, size: fv.size, qty: draft.rows[i].qty || 1, costRate: Number(pr.costPrice) || 0 };
        draw();
      });
      document.querySelectorAll("[data-mp-col]").forEach(inp => inp.onchange = () => { draft.rows[Number(inp.dataset.mpCol)].color = inp.value; });
      document.querySelectorAll("[data-mp-sz]").forEach(inp => inp.onchange = () => { draft.rows[Number(inp.dataset.mpSz)].size = inp.value; });
      document.querySelectorAll("[data-mp-qty]").forEach(inp => inp.onchange = () => { syncHdr(); draft.rows[Number(inp.dataset.mpQty)].qty = Math.max(1, Math.floor(Number(inp.value) || 1)); draw(); });
      document.querySelectorAll("[data-mp-rate]").forEach(inp => inp.onchange = () => { syncHdr(); draft.rows[Number(inp.dataset.mpRate)].costRate = Math.max(0, Number(inp.value) || 0); draw(); });
      ["#mp-trans", "#mp-load", "#mp-other", "#mp-paid"].forEach(id => {
        document.querySelector(id).onchange = () => { syncHdr(); draw(); };
      });

      document.getElementById("mp-save").onclick = () => {
        syncHdr();
        const res = purSvc.createStructuredPurchase(store, {
          supplierName: draft.supplierName,
          supplierPhone: draft.supplierPhone,
          billNo: draft.billNo,
          date: draft.date,
          items: draft.rows,
          transportCost: draft.transportCost,
          loadingCost: draft.loadingCost,
          otherCharges: draft.otherCharges,
          paid: draft.paid,
          mode: draft.mode,
          note: draft.note,
          updateProductCost: draft.updateCost
        });
        if (!res.ok) { toast("⚠️ " + res.error); return; }
        closeModal();
        toast(`✅ Purchase ${res.purchase.billNo} saved (+${res.purchase.itemCount} pcs stock)!`);
        saveAndRefresh();
      };
    };
    draw();
  }

  function openPurchaseItemsModal(purId, ctx) {
    const { store, esc, fmt, openModal } = ctx;
    const p = (store.purchases || []).find(x => x.id === purId);
    if (!p) return;
    openModal(`Purchase Details — ${p.billNo || p.id}`, `
      <div style="font-size:13px;margin-bottom:10px">
        Supplier: <strong>${esc(p.supplier)}</strong> • Date: ${esc(p.date)}<br>
        Total: <strong>${fmt(p.amount)}</strong> • Paid: <span style="color:#15803d">${fmt(p.paid)}</span> • Due: <span style="color:#b91c1c">${fmt(p.dueAmount || 0)}</span>
      </div>
      <div class="table-wrap"><table class="rf-table">
        <tr><th>Product</th><th>Colour</th><th>Size</th><th>Qty</th><th>Rate</th><th>Total</th></tr>
        ${(p.items || []).map(it => `<tr>
          <td>${esc(it.productName)}</td><td>${esc(it.color)}</td><td>${esc(it.size)}</td>
          <td>${it.qty}</td><td>${fmt(it.costRate)}</td><td><strong>${fmt(it.lineTotal)}</strong></td>
        </tr>`).join("")}
      </table></div>
      <div style="font-size:12px;color:#475569;margin-top:8px">
        Items Subtotal: ${fmt(p.itemsSubtotal || 0)} • Transport: ${fmt(p.transportCost || 0)} • Loading: ${fmt(p.loadingCost || 0)} • Other: ${fmt(p.otherCharges || 0)}
      </div>
    `, "wide");
  }

  function openSupplierPayModal(opts, ctx) {
    const { store, esc, fmt, toast, openModal, closeModal, saveAndRefresh } = ctx;
    const purSvc = getPur();
    const pu = opts.purchaseId ? (store.purchases || []).find(x => x.id === opts.purchaseId) : null;
    const sup = opts.supplierId
      ? (store.parties || []).find(x => x.id === opts.supplierId)
      : (pu ? (store.parties || []).find(x => x.id === pu.supplierId || (x.type === "Supplier" && x.name.toLowerCase() === String(pu.supplier || "").toLowerCase())) : null);
    if (!sup) { toast("Supplier not found."); return; }

    const maxSug = pu ? Math.max(0, Number(pu.dueAmount || (pu.amount - pu.paid))) : Math.max(0, Math.abs(Math.min(0, Number(sup.balance || 0))));
    openModal(`Pay Supplier — ${sup.name}`, `
      <div style="font-size:13px;margin-bottom:10px">
        ${pu ? `Bill: <strong>${esc(pu.billNo || pu.id)}</strong> • Bill Due: <strong style="color:#b91c1c">${fmt(maxSug)}</strong><br>` : ""}
        Supplier Total Balance: <strong style="color:${sup.balance < 0 ? "#b91c1c" : "#15803d"}">${sup.balance < 0 ? "−" + fmt(Math.abs(sup.balance)) + " (Dena)" : fmt(sup.balance)}</strong>
      </div>
      <div class="form-field"><label>Amount Paying (₹)</label><input type="number" id="sp-amt" min="1" value="${maxSug || 500}"></div>
      <div class="form-field"><label>Payment Mode</label><select id="sp-mode"><option>UPI</option><option>Cash</option><option>Bank</option></select></div>
      <div class="form-field"><label>Note</label><input id="sp-note" placeholder="Partial / full supplier payment"></div>
      <button type="button" class="btn-forest" style="width:100%" id="sp-save">Record Supplier Payment</button>
    `, "narrow");
    document.getElementById("sp-save").onclick = () => {
      const res = purSvc.recordSupplierPayment(store, {
        supplierId: sup.id,
        purchaseId: pu ? pu.id : "",
        amount: Number(document.getElementById("sp-amt").value) || 0,
        mode: document.getElementById("sp-mode").value,
        note: document.getElementById("sp-note").value.trim()
      });
      if (!res.ok) { toast("⚠️ " + res.error); return; }
      closeModal();
      toast(`✅ Supplier payment saved! New balance: ${res.newBalance < 0 ? "−" + fmt(Math.abs(res.newBalance)) + " (Dena)" : fmt(res.newBalance)}`);
      saveAndRefresh();
    };
  }

  function openSupplierLedgerModal(supId, ctx) {
    const { store, esc, fmt, openModal } = ctx;
    const sup = (store.parties || []).find(x => x.id === supId);
    if (!sup) return;
    const txs = (store.khataTransactions || []).filter(t => t && t.partyId === supId);
    openModal(`Supplier Khata Ledger — ${sup.name}`, `
      <div style="font-size:13px;margin-bottom:10px">Current Balance: <strong style="color:${sup.balance < 0 ? "#b91c1c" : "#15803d"}">${sup.balance < 0 ? "−" + fmt(Math.abs(sup.balance)) + " (Dena Hai)" : fmt(sup.balance)}</strong></div>
      ${txs.length ? `<div class="table-wrap"><table class="rf-table">
        <tr><th>Date</th><th>Type</th><th>Paid (Dr)</th><th>Due (Cr)</th><th>Bal After</th><th>Note</th></tr>
        ${txs.map(t => `<tr>
          <td style="font-size:11.5px">${new Date(t.date).toLocaleDateString("en-IN")}</td>
          <td style="font-size:11.5px"><strong>${esc(t.type)}</strong></td>
          <td style="color:#15803d">${t.debit > 0 ? fmt(t.debit) : "-"}</td>
          <td style="color:#b91c1c">${t.credit > 0 ? fmt(t.credit) : "-"}</td>
          <td style="font-weight:700">${t.balanceAfter < 0 ? "−" + fmt(Math.abs(t.balanceAfter)) : fmt(t.balanceAfter)}</td>
          <td style="font-size:11.5px">${esc(t.note || "-")}</td>
        </tr>`).join("")}
      </table></div>` : `<div style="color:#64748b;font-size:13px">Abhi koi khata transaction record nahi hai.</div>`}
    `, "wide");
  }

  global.MB_MODULES = global.MB_MODULES || {};
  global.MB_MODULES.purchaseUI = {
    renderExpensesAndPurchases,
    openMultiPurchaseModal,
    openSupplierPayModal,
    openSupplierLedgerModal
  };
})(window);
