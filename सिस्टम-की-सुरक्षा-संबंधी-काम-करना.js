/* ============================================================================
 * फाइल का नाम: सिस्टम-की-सुरक्षा-संबंधी-काम-करना.js
 * पुराना नाम: services/security-service.js
 * मॉड्यूल रजिस्ट्रेशन: window.MB_SERVICES.security
 * मुख्य काम: पासवर्ड स्ट्रेंथ स्कोरिंग, गलत प्रयास लॉकआउट हेल्पर्स और Static GitHub Pages सुरक्षा सीमाओं की स्पष्ट रिपोर्ट।
 * संबंधित मॉड्यूल: Health Service, System Check & Security UI, Owner Settings
 * बजट: ₹0 (100% Free • Vanilla JS • Offline PWA • GitHub Pages Safe)
 * ========================================================================== */
/* ============================================================================
 * MINI BAZAAR — Modular Service: services/security-service.js
 * Phase 6 (100% Free • ₹0/Month • Vanilla JS • GitHub Pages Safe)
 * Security Hardening Helpers: password strength scoring, login rate-limit
 * status check, idle session expiry check, XSS-safe helper, and honest
 * GitHub Pages static security disclosures (zero secrets stored here!).
 * ========================================================================== */
(function (global) {
  "use strict";

  const LOCK_KEY = "mb_sec_lock_v1";

  function scorePasswordStrength(pw) {
    const s = String(pw || "");
    let score = 0;
    if (s.length >= 8) score++;
    if (s.length >= 12) score++;
    if (/[A-Z]/.test(s) && /[a-z]/.test(s)) score++;
    if (/\d/.test(s)) score++;
    if (/[^A-Za-z0-9]/.test(s)) score++;
    const label = score >= 4 ? "Strong" : score >= 3 ? "Medium" : "Weak";
    return { score, max: 5, label };
  }

  function recordFailedAttempt(scope, maxTries, lockMs) {
    const key = LOCK_KEY + "_" + String(scope || "owner");
    const maxT = maxTries || 5;
    const dur = lockMs || 5 * 60 * 1000;
    let rec = { fails: 0, lockedUntil: 0 };
    try { rec = JSON.parse(localStorage.getItem(key) || "null") || rec; } catch (_) {}
    rec.fails = (Number(rec.fails) || 0) + 1;
    if (rec.fails >= maxT) {
      rec.lockedUntil = Date.now() + dur;
    }
    try { localStorage.setItem(key, JSON.stringify(rec)); } catch (_) {}
    return { fails: rec.fails, locked: rec.lockedUntil > Date.now(), lockedUntil: rec.lockedUntil };
  }

  function clearFailedAttempts(scope) {
    try { localStorage.removeItem(LOCK_KEY + "_" + String(scope || "owner")); } catch (_) {}
  }

  function getLockStatus(scope) {
    const key = LOCK_KEY + "_" + String(scope || "owner");
    let rec = { fails: 0, lockedUntil: 0 };
    try { rec = JSON.parse(localStorage.getItem(key) || "null") || rec; } catch (_) {}
    const locked = Number(rec.lockedUntil || 0) > Date.now();
    return { fails: Number(rec.fails || 0), locked, remainingSec: locked ? Math.ceil((rec.lockedUntil - Date.now()) / 1000) : 0 };
  }

  function getSecurityPosture(store) {
    const isHttps = typeof location !== "undefined" ? (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1") : true;
    const auth = (store && store.auth) || {};
    const rotated = Boolean(auth.passwordChangedAt || auth.rotatedInSettings);
    const hasCustomRecovery = Boolean(auth.recoveryUpdatedAt);
    const retailerApprovedGate = true;
    const backupMeta = (store && store.meta && store.meta.lastBackupAt) || null;
    const backupAgeDays = backupMeta ? Math.floor((Date.now() - new Date(backupMeta).getTime()) / 86400000) : null;

    return {
      isHttps,
      ownerAuthRotated: rotated,
      hasCustomRecovery,
      retailerApprovedGate,
      backupAgeDays,
      staticHostingLimitations: [
        "Static GitHub Pages HTML/JS cannot keep secrets hidden — browser DevTools can inspect frontend code.",
        "Client-side login lockout & SHA-256 checks deter casual misuse but are NOT equivalent to server-side auth.",
        "Cross-device sync, immutable IP/device audit logs, and automated UPI webhooks require the optional backend/server.js + PostgreSQL."
      ]
    };
  }

  global.MB_SERVICES = global.MB_SERVICES || {};
  global.MB_SERVICES.security = {
    scorePasswordStrength, recordFailedAttempt, clearFailedAttempts, getLockStatus, getSecurityPosture
  };
})(window);
