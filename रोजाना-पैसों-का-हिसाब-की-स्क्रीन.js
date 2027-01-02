/* ============================================================================
 * फाइल का नाम: रोजाना-पैसों-का-हिसाब-की-स्क्रीन.js
 * पुराना नाम: modules/finance/cashbook-ui.js
 * मॉड्यूल रजिस्ट्रेशन: window.MB_MODULES.cashbookUI
 * मुख्य काम: Daily Cashbook स्क्रीन — Opening/Closing बैलेंस, Cash/UPI/Bank/Card ब्रेकअप, मैनुअल Cash In/Out और Reversal बटन, PDF/CSV एक्सपोर्ट।
 * संबंधित मॉड्यूल: दुकान-की-आमदनी-और-खर्च-का-हिसाब-रखना.js
 * बजट: ₹0 (100% Free • Vanilla JS • Offline PWA • GitHub Pages Safe)
 * ========================================================================== */
/* ============================================================================
 * MINI BAZAAR — Modular UI: modules/finance/cashbook-ui.js
 * Phase 4 (100% Free • ₹0/Month • Vanilla JS • GitHub Pages Safe)
 * Daily Cashbook showing Opening (with Carry-Forward), Cash In / Cash Out,
 * Drawer Cash vs UPI vs Bank vs Card breakdown, Category Summary, Manual
 * Cash In/Out, Closing Balance, PDF Day Sheet & CSV Export.
 * ========================================================================== */
(function (global) {
  "use strict";

  const st = {
    date: new Date().toISOString().slice(0, 10)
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

  function renderCashbook(root, ctx) {
    const { store, esc, fmt, toast, openModal, closeModal, saveAndRefresh } = ctx;
    const fin = getFin();
    if (!fin) { root.innerHTML = `<div class="rf-panel">Finance service missing.</div>`; return; }

    const cb = fin.getDailyCashbook(store, st.date);
    const cats = Object.entries(cb.byCategory || {});

    root.innerHTML = `
      <div class="rf-panel" style="margin-bottom:12px">
        <div class="rf-panel-head" style="gap:8px;flex-wrap:wrap">
          <div>
            <h3 style="margin:0">📒 Daily Cashbook — ${esc(cb.date)}</h3>
            <small style="color:#64748b">Opening Source: <strong>${esc(cb.opening.source)}</strong>${cb.opening.fromDate && cb.opening.fromDate !== cb.date ? ` (from ${esc(cb.opening.fromDate)})` : ""}</small>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
            <input type="date" id="cb-date" value="${esc(st.date)}" style="padding:7px 9px;border:1px solid var(--rf-border);border-radius:8px">
            <button type="button" class="btn-soft" id="cb-set-open">Set Opening</button>
            <button type="button" class="btn-forest" id="cb-add-in">+ Cash In</button>
            <button type="button" class="btn-danger" id="cb-add-out">− Cash Out</button>
            <button type="button" class="btn-soft" id="cb-print">🖨️ PDF</button>
            <button type="button" class="btn-soft" id="cb-csv">↓ CSV</button>
          </div>
        </div>

        <div class="rf-kpi-grid" style="margin-bottom:12px">
          <div class="rf-kpi"><div class="rf-kpi-ico">🌅</div><div><div class="rf-kpi-val">${fmt(cb.openingTotal)}</div><div class="rf-kpi-lbl">Opening (Cash ${fmt(cb.opening.cash)} / Dig ${fmt(cb.opening.digital)})</div></div></div>
          <div class="rf-kpi"><div class="rf-kpi-ico">🟢</div><div><div class="rf-kpi-val" style="color:#15803d">+${fmt(cb.totalIn)}</div><div class="rf-kpi-lbl">Total In (Cash ${fmt(cb.cashIn)} / Dig ${fmt(cb.digitalIn)})</div></div></div>
          <div class="rf-kpi"><div class="rf-kpi-ico">🔴</div><div><div class="rf-kpi-val" style="color:#b91c1c">−${fmt(cb.totalOut)}</div><div class="rf-kpi-lbl">Total Out (Cash ${fmt(cb.cashOut)} / Dig ${fmt(cb.digitalOut)})</div></div></div>
          <div class="rf-kpi"><div class="rf-kpi-ico">🏦</div><div><div class="rf-kpi-val" style="color:#1e4d3b">${fmt(cb.closingTotal)}</div><div class="rf-kpi-lbl">Closing (Cash ${fmt(cb.closingCash)} / Dig ${fmt(cb.closingDigital)})</div></div></div>
        </div>

        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:8px;margin-bottom:12px">
          ${["Cash", "UPI", "Bank", "Card"].map(m => {
            const bm = cb.byMode[m] || { inAmt: 0, outAmt: 0 };
            const net = bm.inAmt - bm.outAmt;
            return `<div style="background:#f8fafc;border:1px solid var(--rf-border);border-radius:10px;padding:10px;font-size:12px">
              <strong style="color:#0f172a">${m === "Cash" ? "💵 Drawer Cash" : m === "UPI" ? "📱 UPI" : m === "Bank" ? "🏦 Bank" : "💳 Card"}</strong>
              <div style="color:#15803d;margin-top:4px">In: +${fmt(bm.inAmt)}</div>
              <div style="color:#b91c1c">Out: −${fmt(bm.outAmt)}</div>
              <div style="font-weight:800;margin-top:3px;color:${net >= 0 ? "#1e4d3b" : "#b91c1c"}">Net: ${net >= 0 ? "+" : "−"}${fmt(Math.abs(net))}</div>
            </div>`;
          }).join("")}
        </div>

        ${cats.length ? `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px">
          ${cats.map(([k, v]) => `<span style="background:#ecfdf5;border:1px solid #a7f3d0;color:#065f46;border-radius:999px;padding:4px 10px;font-size:11.5px;font-weight:700">${esc(k)}: ${v.inAmt > 0 ? "+" + fmt(v.inAmt) : ""}${v.inAmt > 0 && v.outAmt > 0 ? " / " : ""}${v.outAmt > 0 ? "−" + fmt(v.outAmt) : ""} (${v.count})</span>`).join("")}
        </div>` : ""}

        <div class="table-wrap"><table class="rf-table">
          <tr><th>Time</th><th>Category</th><th>Party / Source</th><th>Mode</th><th>In (+)</th><th>Out (−)</th><th>Note / Ref</th></tr>
          ${cb.rows.length ? cb.rows.map(r => `<tr>
            <td style="font-size:11px">${new Date(r.date).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}</td>
            <td><strong>${esc(r.category)}</strong></td>
            <td>${esc(r.partyName || "-")}</td>
            <td><span class="status-pill st-New">${esc(r.modeBucket)}</span></td>
            <td style="color:#15803d;font-weight:700">${r.direction === "IN" ? fmt(r.amount) : "-"}</td>
            <td style="color:#b91c1c;font-weight:700">${r.direction === "OUT" ? fmt(r.amount) : "-"}</td>
            <td style="font-size:11.5px">${esc(r.note || "")}${r.reversed ? ` <strong style="color:#b91c1c">(REVERSED)</strong>` : ""}${r.refId ? ` <small style="color:#64748b">(${esc(r.refId)})</small>` : ""}${(!r.reversed && (r.refType==="MANUAL_CASH_IN"||r.refType==="MANUAL_CASH_OUT")) ? ` <button type="button" class="btn-danger" data-cb-rev="${esc(r.id)}" style="padding:2px 6px;font-size:10px;margin-left:4px">Reverse</button>` : ""}</td>
          </tr>`).join("") : `<tr><td colspan="7" style="text-align:center;color:#64748b;padding:20px">Is date (${esc(cb.date)}) par koi payment entry nahi hai. POS, Khata, Purchase, aur Expenses entries yahan automatically sync hoti hain!</td></tr>`}
        </table></div>
      </div>`;

    root.querySelector("#cb-date").onchange = e => { st.date = e.target.value || new Date().toISOString().slice(0, 10); renderCashbook(root, ctx); };
    root.querySelector("#cb-csv").onclick = () => { dlText(fin.exportCashbookCSV(cb), `Cashbook-${cb.date}.csv`); toast("📥 Cashbook CSV downloaded!"); };
    root.querySelector("#cb-print").onclick = () => {
      const area = document.getElementById("print-area");
      if (!area) return;
      area.classList.remove("hidden");
      area.innerHTML = fin.buildCashbookPrintHtml(store, cb);
      window.print();
      setTimeout(() => area.classList.add("hidden"), 500);
    };
    root.querySelector("#cb-set-open").onclick = () => {
      openModal(`Set Opening Balance — ${cb.date}`, `
        <div class="form-field"><label>Drawer Cash Opening (₹)</label><input type="number" id="cbo-cash" min="0" value="${cb.opening.cash}"></div>
        <div class="form-field"><label>UPI / Bank Opening (₹)</label><input type="number" id="cbo-dig" min="0" value="${cb.opening.digital}"></div>
        <div class="form-field"><label>Note</label><input id="cbo-note" value="${esc(cb.opening.note || "Morning Opening Balance")}"></div>
        <button type="button" class="btn-forest" style="width:100%" id="cbo-save">Save Opening Balance</button>
      `, "narrow");
      document.getElementById("cbo-save").onclick = () => {
        fin.setOpeningCashBalance(store, cb.date, Number(document.getElementById("cbo-cash").value) || 0, Number(document.getElementById("cbo-dig").value) || 0, document.getElementById("cbo-note").value);
        closeModal(); toast("✅ Opening Balance saved!"); saveAndRefresh();
      };
    };

    const openManualModal = dir => {
      openModal(dir === "IN" ? "➕ Record Manual Cash In" : "➖ Record Manual Cash Out", `
        <div class="form-field"><label>Label / Source *</label><input id="cm-lbl" placeholder="${dir === "IN" ? "Owner Capital / Misc Income" : "Owner Withdrawal / Bank Deposit"}"></div>
        <div class="form-grid">
          <div class="form-field"><label>Amount (₹) *</label><input type="number" id="cm-amt" min="1"></div>
          <div class="form-field"><label>Mode</label><select id="cm-mode"><option>Cash</option><option>UPI</option><option>Bank</option><option>Card</option></select></div>
        </div>
        <div class="form-field"><label>Ref No (Optional)</label><input id="cm-ref"></div>
        <div class="form-field"><label>Note *</label><input id="cm-note" placeholder="Details..."></div>
        <button type="button" class="${dir === "IN" ? "btn-forest" : "btn-danger"}" style="width:100%" id="cm-save">Save ${dir === "IN" ? "Cash In" : "Cash Out"}</button>
      `, "narrow");
      document.getElementById("cm-save").onclick = () => {
        const res = fin.recordManualCashEntry(store, {
          direction: dir, date: st.date,
          label: document.getElementById("cm-lbl").value.trim(),
          amount: Number(document.getElementById("cm-amt").value) || 0,
          mode: document.getElementById("cm-mode").value,
          refNo: document.getElementById("cm-ref").value.trim(),
          note: document.getElementById("cm-note").value.trim()
        });
        if (!res.ok) { toast("⚠️ " + res.error); return; }
        closeModal(); toast(`✅ Manual Cash ${dir} saved!`); saveAndRefresh();
      };
    };
    root.querySelector("#cb-add-in").onclick = () => openManualModal("IN");
    root.querySelector("#cb-add-out").onclick = () => openManualModal("OUT");
    root.querySelectorAll("[data-cb-rev]").forEach(b => b.onclick = () => {
      const r = fin.reverseManualCashEntry(store, b.dataset.cbRev, "Manual entry reversed from Cashbook");
      if (!r.ok) { toast("⚠️ " + r.error); return; }
      toast("🔄 Manual cash entry reversed!"); saveAndRefresh();
    });
  }

  global.MB_MODULES = global.MB_MODULES || {};
  global.MB_MODULES.cashbookUI = { renderCashbook };
})(window);
