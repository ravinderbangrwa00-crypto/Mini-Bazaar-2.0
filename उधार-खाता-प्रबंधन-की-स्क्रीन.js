/* ============================================================================
 * फाइल का नाम: उधार-खाता-प्रबंधन-की-स्क्रीन.js
 * पुराना नाम: modules/khata/khata-ui.js
 * मॉड्यूल रजिस्ट्रेशन: window.MB_MODULES.khataUI
 * मुख्य काम: Customer, Retailer और Supplier खाता डैशबोर्ड, मैनुअल एंट्री, पार्टी लेजर और प्रिंटेबल स्टेटमेंट।
 * संबंधित मॉड्यूल: उधार-और-बकाया-पैसों-का-हिसाब-रखना.js, ग्राहक-रिटेलर-सप्लायर-की-जानकारी-रखना.js
 * बजट: ₹0 (100% Free • Vanilla JS • Offline PWA • GitHub Pages Safe)
 * ========================================================================== */
/* ============================================================================
 * MINI BAZAAR — Modular UI: modules/khata/khata-ui.js
 * Phase 3 (100% Free • Vanilla JS • GitHub Pages Safe)
 * Unified 5-tab Khata / Party Management: All | Customers | Retailers |
 * Suppliers | Transactions, Opening Balance, Payment Mode selector, Aging,
 * Entry Reversal, Reconciliation check, Printable PDF, CSV & WhatsApp links.
 * ========================================================================== */
(function (global) {
  "use strict";

  const st = {
    tab: "All", // All | Customer | Retailer | Supplier | Transactions
    q: "",
    from: "",
    to: "",
    showArchived: false
  };

  function getKht() { return global.MB_SERVICES && global.MB_SERVICES.khata; }
  function getPpl() { return global.MB_SERVICES && global.MB_SERVICES.people; }

  function dlText(text, file, mime) {
    const blob = new Blob([text], { type: mime || "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = file;
    document.body.appendChild(a); a.click();
    setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 900);
  }

  function printStatementHtml(html) {
    const area = document.getElementById("print-area");
    if (!area) return;
    area.classList.remove("hidden");
    area.innerHTML = html;
    window.print();
    setTimeout(() => area.classList.add("hidden"), 500);
  }

  function renderKhata(root, ctx) {
    const { store, esc, fmt, toast, openModal, closeModal, saveAndRefresh } = ctx;
    const kht = getKht();
    const ppl = getPpl();
    if (kht && kht.ensureKhataArrays) kht.ensureKhataArrays(store);
    if (ppl && ppl.linkAllPeople) ppl.linkAllPeople(store);

    const parties = store.parties || [];
    const activeParties = parties.filter(p => st.showArchived || !p.archived);
    const custDue = activeParties.filter(p => p.type === "Customer" && Number(p.balance) > 0).reduce((s, p) => s + Number(p.balance), 0);
    const retDue = activeParties.filter(p => p.type === "Retailer" && Number(p.balance) > 0).reduce((s, p) => s + Number(p.balance), 0);
    const supPay = activeParties.filter(p => p.type === "Supplier" && Number(p.balance) < 0).reduce((s, p) => s + Math.abs(Number(p.balance)), 0);
    const aging = kht ? kht.getAgingSummary(store, st.tab === "All" || st.tab === "Transactions" ? null : st.tab) : { d0_7: 0, d8_30: 0, d30plus: 0 };

    root.innerHTML = `
      <div class="rf-kpi-grid" style="margin-bottom:12px">
        <div class="rf-kpi"><div class="rf-kpi-ico">🟢</div><div><div class="rf-kpi-val">${fmt(custDue)}</div><div class="rf-kpi-lbl">Customer Lena Hai</div></div></div>
        <div class="rf-kpi"><div class="rf-kpi-ico">🏢</div><div><div class="rf-kpi-val">${fmt(retDue)}</div><div class="rf-kpi-lbl">Retailer B2B Lena</div></div></div>
        <div class="rf-kpi"><div class="rf-kpi-ico">🔴</div><div><div class="rf-kpi-val" style="color:#b91c1c">${fmt(supPay)}</div><div class="rf-kpi-lbl">Supplier Dena Hai</div></div></div>
        <div class="rf-kpi"><div class="rf-kpi-ico">⏳</div><div><div class="rf-kpi-val" style="color:${aging.d30plus > 0 ? "#b91c1c" : "#1e4d3b"}">${fmt(aging.d30plus)}</div><div class="rf-kpi-lbl">Overdue (30+ Days)</div></div></div>
      </div>

      <div style="font-size:12px;color:#475569;margin:-4px 0 10px;display:flex;gap:12px;flex-wrap:wrap">
        <span>Aging: <strong>0–7d ${fmt(aging.d0_7)}</strong></span>
        <span>• <strong>8–30d ${fmt(aging.d8_30)}</strong></span>
        <span>• <strong style="color:${aging.d30plus > 0 ? "#b91c1c" : "#475569"}">30+d ${fmt(aging.d30plus)}</strong></span>
      </div>

      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px">
        ${["All", "Customer", "Retailer", "Supplier", "Transactions"].map(t =>
          `<button type="button" class="${st.tab === t ? "btn-forest" : "btn-soft"}" data-kh-tab="${t}">${t === "All" ? "All Parties" : t === "Transactions" ? `Transactions (${(store.khataTransactions || []).length})` : t + "s"}</button>`
        ).join("")}
      </div>

      <div id="kh-body"></div>
    `;

    root.querySelectorAll("[data-kh-tab]").forEach(btn => btn.onclick = () => {
      st.tab = btn.dataset.khTab;
      renderKhata(root, ctx);
    });

    const body = root.querySelector("#kh-body");
    if (st.tab === "Transactions") return renderTxList(body, root, ctx);

    const rows = activeParties.filter(p => {
      if (st.tab !== "All" && p.type !== st.tab) return false;
      if (st.q.trim()) {
        const q = st.q.trim().toLowerCase();
        if (![p.name, p.phone, p.gstin, p.city, p.type].join(" ").toLowerCase().includes(q)) return false;
      }
      return true;
    });

    body.innerHTML = `
      <div class="rf-panel">
        <div class="rf-panel-head" style="gap:8px;flex-wrap:wrap">
          <h3>📒 Unified Khata (${rows.length})</h3>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <input id="kh-q" value="${esc(st.q)}" placeholder="Search party / phone / GST..." style="padding:7px 10px;border:1px solid var(--rf-border);border-radius:8px;min-width:200px">
            <button type="button" class="btn-soft" id="kh-csv">↓ CSV</button>
            <button type="button" class="btn-forest" id="kh-add">➕ Add Party</button>
          </div>
        </div>
        <div class="table-wrap"><table class="rf-table">
          <tr><th>Party</th><th>Type</th><th>Phone / GST</th><th>Balance</th><th>Actions</th></tr>
          ${rows.length ? rows.map(pt => {
            const isSup = pt.type === "Supplier";
            const bal = Number(pt.balance || 0);
            const color = isSup ? (bal < 0 ? "#b91c1c" : "#15803d") : (bal > 0 ? "#1e4d3b" : "#475569");
            const tag = isSup ? (bal < 0 ? "Dena" : bal > 0 ? "Advance" : "Settled") : (bal > 0 ? "Lena" : bal < 0 ? "Credit/Adv" : "Settled");
            const waUrl = kht ? kht.buildWhatsAppReminderUrl(store, pt) : "";
            return `<tr style="${pt.archived ? "opacity:.6" : ""}">
              <td><strong>${esc(pt.name)}</strong>${pt.archived ? ' <small style="color:#b91c1c">[Archived]</small>' : ""}<br><small style="color:#64748b">${esc(pt.city || pt.notes || "")}</small></td>
              <td><span class="status-pill ${isSup ? "st-Packed" : pt.type === "Retailer" ? "st-Delivered" : "st-New"}">${esc(pt.type)}</span></td>
              <td style="font-size:12px">${esc(pt.phone || "-")}${pt.gstin ? `<br><small>${esc(pt.gstin)}</small>` : ""}</td>
              <td style="font-weight:800;color:${color}">${bal >= 0 ? "+" : "−"}${fmt(Math.abs(bal))} <small>(${tag})</small></td>
              <td>
                <div style="display:flex;gap:4px;flex-wrap:wrap">
                  <button type="button" class="btn-forest" style="padding:3px 8px;font-size:11px" data-kh-entry="${esc(pt.id)}">₹ Entry</button>
                  <button type="button" class="btn-soft" style="padding:3px 8px;font-size:11px" data-kh-ledger="${esc(pt.id)}">Ledger</button>
                  <button type="button" class="btn-soft" style="padding:3px 8px;font-size:11px" data-kh-pdf="${esc(pt.id)}">PDF</button>
                  ${waUrl ? `<a class="btn-wa" style="padding:3px 8px;font-size:11px" target="_blank" rel="noopener" href="${waUrl}">WA</a>` : ""}
                </div>
              </td>
            </tr>`;
          }).join("") : `<tr><td colspan="5" style="text-align:center;color:#64748b;padding:20px">Koi party nahi mili.</td></tr>`}
        </table></div>
      </div>`;

    body.querySelector("#kh-q").oninput = e => { st.q = e.target.value; renderKhata(root, ctx); };
    body.querySelector("#kh-csv").onclick = () => {
      if (!kht) return;
      dlText(kht.buildStatementCSV(store, null, st.from, st.to), `MiniBazaar-Khata-${new Date().toISOString().slice(0, 10)}.csv`);
      toast("📥 Khata CSV downloaded!");
    };
    body.querySelector("#kh-add").onclick = () => openAddPartyModal(ctx);
    body.querySelectorAll("[data-kh-entry]").forEach(b => b.onclick = () => openManualEntryModal(b.dataset.khEntry, ctx));
    body.querySelectorAll("[data-kh-ledger]").forEach(b => b.onclick = () => openPartyLedgerModal(b.dataset.khLedger, ctx));
    body.querySelectorAll("[data-kh-pdf]").forEach(b => b.onclick = () => {
      const html = kht.buildStatementHtml(store, b.dataset.khPdf, st.from, st.to);
      if (html) printStatementHtml(html);
    });
  }

  function renderTxList(body, root, ctx) {
    const { store, esc, fmt, toast, openModal, closeModal, saveAndRefresh } = ctx;
    const kht = getKht();
    const txs = (store.khataTransactions || []).filter(t => {
      const d = (t.date || "").slice(0, 10);
      if (st.from && d < st.from) return false;
      if (st.to && d > st.to) return false;
      if (st.q.trim()) {
        const q = st.q.trim().toLowerCase();
        if (![t.partyName, t.partyType, t.type, t.mode, t.note, t.refId].join(" ").toLowerCase().includes(q)) return false;
      }
      return true;
    });

    body.innerHTML = `
      <div class="rf-panel">
        <div class="rf-panel-head" style="gap:8px;flex-wrap:wrap">
          <h3>🧾 All Khata Transactions (${txs.length})</h3>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <input id="kht-q" value="${esc(st.q)}" placeholder="Search party / ref / note..." style="padding:7px 10px;border:1px solid var(--rf-border);border-radius:8px;min-width:190px">
            <input type="date" id="kht-from" value="${esc(st.from)}" style="padding:6px;border:1px solid var(--rf-border);border-radius:8px">
            <input type="date" id="kht-to" value="${esc(st.to)}" style="padding:6px;border:1px solid var(--rf-border);border-radius:8px">
            <button type="button" class="btn-soft" id="kht-csv">↓ CSV</button>
          </div>
        </div>
        <div class="table-wrap"><table class="rf-table">
          <tr><th>Date</th><th>Party</th><th>Type / Mode</th><th>Debit</th><th>Credit</th><th>Balance After</th><th>Action</th></tr>
          ${txs.length ? txs.slice(0, 150).map(t => `<tr style="${t.reversed ? "opacity:.6" : ""}">
            <td style="font-size:11.5px">${new Date(t.date).toLocaleDateString("en-IN")}</td>
            <td><strong>${esc(t.partyName)}</strong><br><small>${esc(t.partyType)}</small></td>
            <td style="font-size:12px"><strong>${esc(t.type)}</strong>${t.reversed ? ' <span style="color:#b91c1c">(REVERSED)</span>' : ""}<br><small>${esc(t.mode || "-")} • ${esc(t.note || "")}</small></td>
            <td style="color:#1e4d3b">${t.debit > 0 ? fmt(t.debit) : "-"}</td>
            <td style="color:#b91c1c">${t.credit > 0 ? fmt(t.credit) : "-"}</td>
            <td><strong>${t.balanceAfter >= 0 ? "+" : "−"}${fmt(Math.abs(t.balanceAfter))}</strong></td>
            <td>${(!t.reversed && t.type !== "Entry Reversal") ? `<button type="button" class="btn-danger" style="padding:3px 7px;font-size:11px" data-tx-rev="${esc(t.id)}">Reverse</button>` : `<small style="color:#64748b">—</small>`}</td>
          </tr>`).join("") : `<tr><td colspan="7" style="text-align:center;color:#64748b;padding:20px">Koi transaction nahi mila.</td></tr>`}
        </table></div>
      </div>`;

    body.querySelector("#kht-q").oninput = e => { st.q = e.target.value; renderKhata(root, ctx); };
    body.querySelector("#kht-from").onchange = e => { st.from = e.target.value; renderKhata(root, ctx); };
    body.querySelector("#kht-to").onchange = e => { st.to = e.target.value; renderKhata(root, ctx); };
    body.querySelector("#kht-csv").onclick = () => {
      dlText(kht.buildStatementCSV(store, null, st.from, st.to), `MiniBazaar-Khata-Tx-${new Date().toISOString().slice(0, 10)}.csv`);
      toast("📥 Transactions CSV downloaded!");
    };
    body.querySelectorAll("[data-tx-rev]").forEach(b => b.onclick = () => {
      openModal("Reverse Khata Entry (Non-Destructive)", `
        <p style="font-size:13px;color:#475569;margin-top:0">Original entry delete nahi hogi — ek opposite Reversal entry banegi aur balance sahi ho jayega.</p>
        <div class="form-field"><label>Reason *</label><input id="kr-reason" placeholder="e.g. Wrong amount / duplicate"></div>
        <button type="button" class="btn-danger" style="width:100%" id="kr-ok">Confirm Reversal</button>
      `, "narrow");
      document.getElementById("kr-ok").onclick = () => {
        const res = kht.reverseEntry(store, b.dataset.txRev, document.getElementById("kr-reason").value.trim() || "Reversed by Owner");
        if (!res.ok) { toast("⚠️ " + res.error); return; }
        closeModal(); toast("🔄 Entry reversed & balance updated!"); saveAndRefresh();
      };
    });
  }

  function openAddPartyModal(ctx) {
    const { store, toast, openModal, closeModal, saveAndRefresh } = ctx;
    const kht = getKht();
    const ppl = getPpl();
    openModal("➕ Add Party (Customer / Retailer / Supplier)", `
      <div class="form-field"><label>Party Name *</label><input id="kp-name"></div>
      <div class="form-grid">
        <div class="form-field"><label>Type</label><select id="kp-type"><option>Customer</option><option>Retailer</option><option>Supplier</option></select></div>
        <div class="form-field"><label>Phone</label><input id="kp-phone" maxlength="10"></div>
      </div>
      <div class="form-grid">
        <div class="form-field"><label>Opening Balance (₹)</label><input type="number" id="kp-bal" value="0"></div>
        <div class="form-field"><label>Direction</label><select id="kp-dir"><option value="lena">Lena Hai (+)</option><option value="dena">Dena Hai (−)</option></select></div>
      </div>
      <div class="form-field"><label>Notes</label><input id="kp-notes"></div>
      <button type="button" class="btn-forest" style="width:100%" id="kp-save">Save Party</button>
    `, "narrow");
    document.getElementById("kp-save").onclick = () => {
      const name = document.getElementById("kp-name").value.trim();
      const type = document.getElementById("kp-type").value;
      const phone = ppl ? ppl.normPhone(document.getElementById("kp-phone").value) : document.getElementById("kp-phone").value.trim();
      if (!name) { toast("Party Name zaroori hai."); return; }
      const rawBal = Math.abs(Number(document.getElementById("kp-bal").value) || 0);
      const signed = document.getElementById("kp-dir").value === "dena" ? -rawBal : rawBal;
      const pt = { id: ppl.makeId("PT"), name, type, phone, balance: 0, openingBalance: 0, notes: document.getElementById("kp-notes").value.trim(), archived: false, createdAt: new Date().toISOString() };
      store.parties.unshift(pt);
      if (signed !== 0 && kht) kht.setOpeningBalance(store, pt.id, signed, null, "Opening Balance");
      closeModal(); toast("✅ Party added!"); saveAndRefresh();
    };
  }

  function openManualEntryModal(partyId, ctx) {
    const { store, esc, fmt, C, toast, openModal, closeModal, saveAndRefresh } = ctx;
    const kht = getKht();
    const pt = (store.parties || []).find(p => p && p.id === partyId);
    if (!pt) return;
    const isSup = pt.type === "Supplier";
    openModal(`Khata Entry — ${pt.name}`, `
      <div style="font-size:13px;margin-bottom:10px">Type: <strong>${esc(pt.type)}</strong> • Balance: <strong>${pt.balance >= 0 ? "+" : "−"}${fmt(Math.abs(pt.balance || 0))}</strong></div>
      <div class="form-grid">
        <div class="form-field"><label>Transaction Type</label>
          <select id="ke-kind">
            ${isSup
              ? `<option value="SUPPLIER_PAY">Pay Supplier (Reduce Dena)</option><option value="SUPPLIER_BILL">Add Supplier Due (Dena +)</option><option value="DEBIT_ADJ">Debit Note / Adj (+)</option>`
              : `<option value="PAYMENT_IN">Payment Received (Reduce Lena)</option><option value="UDHAAR_OUT">Give Udhaar / Bill (Lena +)</option><option value="CREDIT_ADJ">Credit Adjustment (−)</option>`}
          </select>
        </div>
        <div class="form-field"><label>Amount (₹) *</label><input type="number" id="ke-amt" min="1"></div>
        <div class="form-field"><label>Payment Mode</label><select id="ke-mode"><option>Cash</option><option>UPI</option><option>Bank</option><option>Card</option><option>Credit Adj</option></select></div>
        <div class="form-field"><label>Date</label><input type="date" id="ke-date" value="${C.todayISO()}"></div>
      </div>
      <div class="form-field"><label>Ref / UTR No (Optional)</label><input id="ke-ref" placeholder="UTR / Receipt / Bill No"></div>
      <div class="form-field"><label>Note *</label><input id="ke-note" placeholder="Payment details..."></div>
      <button type="button" class="btn-forest" style="width:100%" id="ke-save">Save Khata Entry</button>
    `, "narrow");
    document.getElementById("ke-save").onclick = () => {
      const btn = document.getElementById("ke-save");
      btn.disabled = true;
      const res = kht.recordManualEntry(store, {
        partyId: pt.id,
        kind: document.getElementById("ke-kind").value,
        amount: Number(document.getElementById("ke-amt").value) || 0,
        mode: document.getElementById("ke-mode").value,
        date: document.getElementById("ke-date").value || new Date().toISOString(),
        refNo: document.getElementById("ke-ref").value.trim(),
        note: document.getElementById("ke-note").value.trim()
      });
      if (!res.ok) { btn.disabled = false; toast("⚠️ " + res.error); return; }
      closeModal(); toast(`✅ Khata updated! New Balance: ${fmt(res.party.balance)}`); saveAndRefresh();
    };
  }

  function openPartyLedgerModal(partyId, ctx) {
    const { store, esc, fmt, toast, openModal, closeModal, saveAndRefresh } = ctx;
    const kht = getKht();
    const pt = (store.parties || []).find(p => p && p.id === partyId);
    if (!pt) return;
    const rec = kht.reconcilePartyBalance(store, partyId);
    const txs = (store.khataTransactions || []).filter(t => t && t.partyId === partyId).sort((a, b) => new Date(b.date) - new Date(a.date));
    openModal(`Khata Ledger — ${pt.name}`, `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;font-size:12.5px;margin-bottom:10px">
        <div>Balance: <strong>${pt.balance >= 0 ? "+" : "−"}${fmt(Math.abs(pt.balance || 0))}</strong> • Ledger Check: <span style="font-weight:700;color:${rec.matched ? "#15803d" : "#b91c1c"}">${rec.matched ? "MATCHED ✓" : "Diff ₹" + rec.diff}</span></div>
        <div style="display:flex;gap:5px">
          <button type="button" class="btn-soft" id="pl-pdf" style="padding:4px 9px;font-size:11.5px">🖨️ PDF Statement</button>
          <button type="button" class="btn-soft" id="pl-csv" style="padding:4px 9px;font-size:11.5px">↓ CSV</button>
        </div>
      </div>
      ${txs.length ? `<div class="table-wrap"><table class="rf-table">
        <tr><th>Date</th><th>Type / Note</th><th>Mode</th><th>Debit</th><th>Credit</th><th>Balance</th><th></th></tr>
        ${txs.map(t => `<tr style="${t.reversed ? "opacity:.55" : ""}">
          <td style="font-size:11px">${new Date(t.date).toLocaleDateString("en-IN")}</td>
          <td style="font-size:11.5px"><strong>${esc(t.type)}</strong>${t.reversed ? " <em>(REV)</em>" : ""}<br><small>${esc(t.note || "")}</small></td>
          <td style="font-size:11px">${esc(t.mode || "-")}</td>
          <td>${t.debit > 0 ? fmt(t.debit) : "-"}</td>
          <td>${t.credit > 0 ? fmt(t.credit) : "-"}</td>
          <td><strong>${t.balanceAfter >= 0 ? "+" : "−"}${fmt(Math.abs(t.balanceAfter))}</strong></td>
          <td>${(!t.reversed && t.type !== "Entry Reversal") ? `<button type="button" class="btn-danger" data-pl-rev="${esc(t.id)}" style="padding:2px 6px;font-size:10.5px">Rev</button>` : ""}</td>
        </tr>`).join("")}
      </table></div>` : `<div style="color:#64748b;font-size:13px">Abhi koi transaction nahi hai.</div>`}
    `, "wide");
    document.getElementById("pl-pdf").onclick = () => printStatementHtml(kht.buildStatementHtml(store, partyId));
    document.getElementById("pl-csv").onclick = () => dlText(kht.buildStatementCSV(store, partyId), `Statement-${pt.id}.csv`);
    document.querySelectorAll("[data-pl-rev]").forEach(b => b.onclick = () => {
      const r = kht.reverseEntry(store, b.dataset.plRev, "Reversed from Ledger");
      if (!r.ok) { toast("⚠️ " + r.error); return; }
      toast("🔄 Entry reversed!"); closeModal(); saveAndRefresh();
    });
  }

  global.MB_MODULES = global.MB_MODULES || {};
  global.MB_MODULES.khataUI = {
    renderKhata, openManualEntryModal, openPartyLedgerModal, printStatementHtml
  };
})(window);
