/* ============================================================================
 * फाइल का नाम: ऑफर-और-डिस्काउंट-का-प्रबंधन-करना.js
 * पुराना नाम: services/marketing-service.js
 * मॉड्यूल रजिस्ट्रेशन: window.MB_SERVICES.marketing
 * मुख्य काम: Sunday Sale व 12h Flash Offer नियम, प्रोडक्ट-वाइज डिस्काउंट, ऑटो-एक्सपायरी, एक्सपायर ऑफर री-एनेबल रोकथाम और ऑफर इतिहास।
 * संबंधित मॉड्यूल: Offers UI, Storefront Pricing
 * बजट: ₹0 (100% Free • Vanilla JS • Offline PWA • GitHub Pages Safe)
 * ========================================================================== */
/* ============================================================================
 * MINI BAZAAR — Modular Service: services/marketing-service.js
 * Phase 5 (100% Free • ₹0/Month • Vanilla JS • GitHub Pages Safe)
 * Sunday Sale real offer rules, Advanced Product-wise / Category-wise
 * Discount Rules (% or Flat ₹), Automatic Offer Expiry, Offer History,
 * and effective discounted price resolver.
 * ========================================================================== */
(function (global) {
  "use strict";

  function round2(n) { return Math.round((Number(n) || 0) * 100) / 100; }
  function makeId(prefix) { return (prefix || "OFR") + "_" + Date.now().toString(36).toUpperCase() + "_" + Math.random().toString(36).slice(2, 6).toUpperCase(); }

  function ensureMarketingArrays(store) {
    if (!store) return;
    if (!Array.isArray(store.offers)) store.offers = [];
    if (!Array.isArray(store.offerHistory)) store.offerHistory = [];
    store.settings = store.settings || {};
    store.settings.sundaySell = store.settings.sundaySell || { enabled: true, title: "Sunday Sale" };
  }

  function createOffer(store, payload) {
    ensureMarketingArrays(store);
    const title = String(payload.title || "").trim();
    if (!title) return { ok: false, error: "Offer Title zaroori hai." };
    const discountType = String(payload.discountType || "PERCENT").toUpperCase() === "FLAT" ? "FLAT" : "PERCENT";
    const discountValue = Number(payload.discountValue);
    if (!Number.isFinite(discountValue) || discountValue <= 0) return { ok: false, error: "Discount value > 0 hona chahiye." };
    if (discountType === "PERCENT" && discountValue > 90) return { ok: false, error: "Percentage discount max 90% allowed hai." };

    const scope = ["PRODUCT", "CATEGORY", "ALL"].includes(String(payload.scope || "PRODUCT").toUpperCase())
      ? String(payload.scope || "PRODUCT").toUpperCase()
      : "PRODUCT";
    const targetIds = Array.isArray(payload.targetIds) ? payload.targetIds.map(x => String(x).trim()).filter(Boolean) : [];
    if (scope !== "ALL" && !targetIds.length) return { ok: false, error: `Select at least 1 ${scope.toLowerCase()}.` };

    const startsAt = payload.startsAt ? new Date(payload.startsAt).toISOString() : new Date().toISOString();
    const durationHrs = Number(payload.durationHrs) || 0;
    const endsAt = payload.endsAt
      ? new Date(payload.endsAt).toISOString()
      : new Date(Date.now() + Math.max(1, durationHrs || 12) * 3600000).toISOString();
    if (new Date(endsAt).getTime() <= new Date(startsAt).getTime()) {
      return { ok: false, error: "End time Start time ke baad hona chahiye." };
    }

    const offer = {
      id: payload.id || makeId("OFR"),
      title,
      kind: String(payload.kind || "CUSTOM_OFFER").toUpperCase(), // SUNDAY_SALE | FLASH_12H | CUSTOM_OFFER
      scope,
      targetIds,
      discountType,
      discountValue: round2(discountValue),
      minPrice: Math.max(0, round2(payload.minPrice || 0)),
      startsAt,
      endsAt,
      active: payload.active !== false,
      status: "Active",
      createdAt: new Date().toISOString(),
      note: String(payload.note || "").slice(0, 200)
    };
    store.offers.unshift(offer);
    store.offerHistory.unshift({ id: makeId("OH"), offerId: offer.id, title: offer.title, action: "CREATED", date: new Date().toISOString(), summary: `${offer.discountType === "PERCENT" ? offer.discountValue + "%" : "₹" + offer.discountValue} OFF (${offer.scope})` });
    return { ok: true, offer };
  }

  function toggleOffer(store, offerId, active) {
    ensureMarketingArrays(store);
    const o = store.offers.find(x => x && x.id === offerId);
    if (!o) return { ok: false, error: "Offer not found." };
    if (active && (o.status === "Expired" || new Date(o.endsAt).getTime() <= Date.now())) {
      return { ok: false, error: "Expired offer ko dubara enable nahi kar sakte — naya end time set karein." };
    }
    o.active = Boolean(active);
    o.status = o.active ? "Active" : "Paused";
    store.offerHistory.unshift({ id: makeId("OH"), offerId: o.id, title: o.title, action: o.active ? "ENABLED" : "PAUSED", date: new Date().toISOString(), summary: o.status });
    return { ok: true, offer: o };
  }

  function expireOverdueOffers(store, nowMs) {
    ensureMarketingArrays(store);
    const now = nowMs != null ? Number(nowMs) : Date.now();
    let expiredCount = 0;
    store.offers.forEach(o => {
      if (!o || o.status === "Expired") return;
      const endMs = new Date(o.endsAt).getTime();
      if (Number.isFinite(endMs) && endMs <= now) {
        o.active = false;
        o.status = "Expired";
        o.expiredAt = new Date(now).toISOString();
        store.offerHistory.unshift({
          id: makeId("OH"), offerId: o.id, title: o.title, action: "AUTO_EXPIRED",
          date: o.expiredAt,
          summary: `Auto-expired at ${o.endsAt} (was ${o.discountType === "PERCENT" ? o.discountValue + "%" : "₹" + o.discountValue} OFF)`
        });
        expiredCount++;
      }
    });
    // Also auto-disable Sunday Sale flag if flash/custom sunday rule expired
    if (store.flashOffer && store.flashOffer.enabled && Number(store.flashOffer.endsAt || 0) > 0 && Number(store.flashOffer.endsAt) <= now) {
      store.flashOffer.enabled = false;
      store.offerHistory.unshift({
        id: makeId("OH"), offerId: "FLASH_STRIP", title: store.flashOffer.title || "12h Flash Sale",
        action: "AUTO_EXPIRED", date: new Date(now).toISOString(), summary: "Flash countdown ended automatically"
      });
      expiredCount++;
    }
    return { expiredCount };
  }

  function getActiveOffers(store, nowMs) {
    ensureMarketingArrays(store);
    const now = nowMs != null ? Number(nowMs) : Date.now();
    return store.offers.filter(o =>
      o && o.active && o.status === "Active" &&
      new Date(o.startsAt).getTime() <= now &&
      new Date(o.endsAt).getTime() > now
    );
  }

  function offerAppliesToProduct(offer, product) {
    if (!offer || !product || product.archived) return false;
    if (Number(product.price || 0) < Number(offer.minPrice || 0)) return false;
    if (offer.scope === "ALL") return true;
    if (offer.scope === "CATEGORY") {
      return (offer.targetIds || []).some(c => String(c).toLowerCase() === String(product.category || "").toLowerCase());
    }
    return (offer.targetIds || []).includes(product.id) || (offer.targetIds || []).includes(product.sku);
  }

  // Resolves best active discount rule for any product (zero silent mutation of base p.price!)
  function getEffectiveProductPrice(store, product, nowMs) {
    const base = Math.max(0, round2((product && product.price) || 0));
    if (!product) return { basePrice: base, finalPrice: base, discountAmt: 0, discountPct: 0, offer: null };
    const active = getActiveOffers(store, nowMs);
    let best = null, bestAmt = 0;
    active.forEach(o => {
      if (!offerAppliesToProduct(o, product)) return;
      const amt = o.discountType === "PERCENT"
        ? round2((base * o.discountValue) / 100)
        : Math.min(base, round2(o.discountValue));
      if (amt > bestAmt) { bestAmt = amt; best = o; }
    });
    const finalPrice = Math.max(0, round2(base - bestAmt));
    const discountPct = base > 0 ? Math.round((bestAmt / base) * 100) : 0;
    return { basePrice: base, finalPrice, discountAmt: bestAmt, discountPct, offer: best };
  }

  global.MB_SERVICES = global.MB_SERVICES || {};
  global.MB_SERVICES.marketing = {
    ensureMarketingArrays,
    createOffer, toggleOffer, expireOverdueOffers,
    getActiveOffers, offerAppliesToProduct, getEffectiveProductPrice
  };
})(window);
