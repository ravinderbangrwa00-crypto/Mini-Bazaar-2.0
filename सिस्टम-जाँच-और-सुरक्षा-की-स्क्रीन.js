/* ============================================================================
 * फाइल का नाम: सिस्टम-जाँच-और-सुरक्षा-की-स्क्रीन.js
 * पुराना नाम: modules/system/doctor-extras-ui.js
 * मॉड्यूल रजिस्ट्रेशन: window.MB_MODULES.doctorExtrasUI
 * मुख्य काम: App Doctor और Z+ Safety में 10-Point हेल्थ चेक, Full Backup + Receipts, Safe Merge Wizard और Honest Security Limitations कार्ड।
 * संबंधित मॉड्यूल: सिस्टम-की-जाँच-और-गलतियाँ-पहचानना.js, डेटा-का-बैकअप-और-वापस-लाना.js, सिस्टम-की-सुरक्षा-संबंधी-काम-करना.js
 * बजट: ₹0 (100% Free • Vanilla JS • Offline PWA • GitHub Pages Safe)
 * ========================================================================== */
/* ============================================================================
 * MINI BAZAAR — Modular UI: modules/system/doctor-extras-ui.js
 * Phase 6 (100% Free • ₹0/Month • Vanilla JS • GitHub Pages Safe)
 * Mounts inside App Doctor & Z+ Safety:
 *   - 10-Point System Health & Accounting Reconciliation Panel
 *   - Safe Merge Wizard UI (Dry-run preview + Non-destructive merge)
 *   - Full Backup WITH Expense Receipts (.JSON) download/restore
 *   - Honest GitHub Pages Security Limitations Card
 * ========================================================================== */
(function (global) {
  "use strict";

  function renderDoctorExtras(container, ctx) {
    const { store, esc, toast, openModal, closeModal, saveAndRefresh } = ctx;
    const hl = global.MB_SERVICES && global.MB_SERVICES.health;
    const bk = global.MB_SERVICES && global.MB_SERVICES.backup;
    const sec = global.MB_SERVICES && global.MB_SERVICES.security;
    if (!hl || !bk) return;

    const rep = hl.runFullHealthCheck(store);
    const posture = sec ? sec.getSecurityPosture(store) : null;

    container.innerHTML = `
      <div class="rf-panel" style="margin-top:12px">
        <div class="rf-panel-head" style="gap:8px;flex-wrap:wrap">
          <h3>🧾 Phase 6 System Health &amp; Reconciliation (${rep.score}% • ${rep.passed}/${rep.total} OK)</h3>
          <button type="button" class="btn-soft" id="p6-rescan">🔄 Re-Check</button>
        </div>
        <div class="table-wrap"><table class="rf-table">
          <tr><th>Check</th><th>Status</th><th>Details</th></tr>
          ${rep.checks.map(c => `<tr>
            <td><strong>${esc(c.title)}</strong></td>
            <td><span class="status-pill ${c.status === "ok" ? "st-Delivered" : c.status === "warn" ? "st-Packed" : "st-Cancelled"}">${esc(c.status.toUpperCase())}</span></td>
            <td style="font-size:12px">${esc(c.detail)}</td>
          </tr>`).join("")}
        </table></div>
      </div>

      <div class="rf-panel" style="margin-top:12px">
        <div class="rf-panel-head" style="gap:8px;flex-wrap:wrap">
          <h3>🧬 Safe Merge Wizard &amp; Receipt Backup</h3>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <button type="button" class="btn-forest" id="p6-bk-rec">💾 Full Backup + Receipts</button>
            <button type="button" class="btn-saffron" id="p6-merge-open">🔀 Safe Merge Restore</button>
          </div>
        </div>
        <p style="font-size:12.5px;color:#475569;margin:0">Safe Merge purane backup se sirf missing records jodta hai — current real data, stock, ya accounting kabhi overwrite/wipe nahi hota (mandatory pre-merge snapshot ke saath).</p>
      </div>

      ${posture ? `<div class="rf-panel" style="margin-top:12px;background:#fffbeb;border:1px solid #fde68a">
        <div class="rf-panel-head"><h3>🔐 Security Limitations (Honest Static GitHub Pages Note)</h3></div>
        <ul style="font-size:12px;color:#78350f;margin:0;padding-left:18px">
          ${posture.staticHostingLimitations.map(l => `<li style="margin-bottom:4px">${esc(l)}</li>`).join("")}
        </ul>
      </div>` : ""}`;

    container.querySelector("#p6-rescan").onclick = () => renderDoctorExtras(container, ctx);
    container.querySelector("#p6-bk-rec").onclick = async () => {
      try {
        const res = await bk.downloadFullBundleWithReceipts(store);
        store.meta = store.meta || {};
        store.meta.lastBackupAt = new Date().toISOString();
        ctx.C.saveStore(store);
        toast(`✅ Backup downloaded (${res.receiptCount} receipts included)!`);
      } catch (err) {
        toast("⚠️ Backup failed: " + err.message);
      }
    };
    container.querySelector("#p6-merge-open").onclick = () => {
      openModal("🔀 Safe Merge Backup Wizard", `
        <p style="font-size:12.5px;color:#475569;margin-top:0">Mini Bazaar JSON backup select karein. Pehle <strong>dry-run preview</strong> dikhega — approve karne ke baad hi missing records merge honge.</p>
        <input type="file" id="smw-file" accept=".json" style="margin-bottom:10px">
        <div id="smw-preview" style="font-size:12px;color:#475569">Select a backup JSON file...</div>
        <button type="button" class="btn-forest" id="smw-apply" style="width:100%;margin-top:10px;display:none">✅ Confirm Safe Merge</button>
      `, "wide");
      let validated = null;
      document.getElementById("smw-file").onchange = async e => {
        const f = e.target.files && e.target.files[0];
        if (!f) return;
        const txt = await f.text();
        validated = bk.validateBackupPayload(txt);
        const box = document.getElementById("smw-preview");
        const btn = document.getElementById("smw-apply");
        if (!validated.valid) {
          box.innerHTML = `<span style="color:#b91c1c;font-weight:700">❌ ${esc(validated.error)}</span>`;
          btn.style.display = "none";
          return;
        }
        const prev = bk.previewMerge(store, validated.data);
        box.innerHTML = `<div style="margin-bottom:6px"><strong>Checksum: PASS ✓</strong> • New records: <strong style="color:#15803d">${prev.totalNew}</strong> • Already present (skipped): <strong>${prev.totalExisting}</strong>${validated.receipts ? ` • Receipts in file: <strong>${Object.keys(validated.receipts).length}</strong>` : ""}</div>
          <div class="table-wrap"><table class="rf-table"><tr><th>Table</th><th>In Backup</th><th>Current</th><th>Will Add</th><th>Skip</th></tr>
          ${Object.entries(prev.summary).filter(([, v]) => v.inBackup > 0).map(([k, v]) => `<tr><td>${esc(k)}</td><td>${v.inBackup}</td><td>${v.inCurrent}</td><td style="color:#15803d;font-weight:700">+${v.toAdd}</td><td>${v.existing}</td></tr>`).join("")}
          </table></div>`;
        btn.style.display = "block";
      };
      document.getElementById("smw-apply").onclick = async () => {
        if (!validated || !validated.valid) return;
        const mRes = bk.applySafeMerge(store, validated.data);
        let recCnt = 0;
        if (validated.receipts) {
          const rr = await bk.restoreReceiptsToIdb(validated.receipts);
          recCnt = rr.restored;
        }
        closeModal();
        toast(`✅ Safe Merge complete (+${mRes.totalAdded} records${recCnt ? `, +${recCnt} receipts` : ""})!`);
        saveAndRefresh();
      };
    };
  }

  global.MB_MODULES = global.MB_MODULES || {};
  global.MB_MODULES.doctorExtrasUI = { renderDoctorExtras };
})(window);
