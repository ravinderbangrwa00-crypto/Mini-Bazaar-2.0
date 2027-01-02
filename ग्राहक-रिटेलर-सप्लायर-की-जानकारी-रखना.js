/* ============================================================================
 * फाइल का नाम: ग्राहक-रिटेलर-सप्लायर-की-जानकारी-रखना.js
 * पुराना नाम: services/people-service.js
 * मॉड्यूल रजिस्ट्रेशन: window.MB_SERVICES.people
 * मुख्य काम: Customer, Retailer और Supplier रिकॉर्ड बनाना/खोजना, डुप्लिकेट रोकथाम, GSTIN फॉर्मेट जाँच और Party खाता लिंकिंग।
 * संबंधित मॉड्यूल: Khata Service, Purchase Service, Orders Service, Supplier UI
 * बजट: ₹0 (100% Free • Vanilla JS • Offline PWA • GitHub Pages Safe)
 * ========================================================================== */
/* ============================================================================
 * MINI BAZAAR — Modular Service: services/people-service.js
 * Phase 3 (100% Free • Vanilla JS • GitHub Pages Safe)
 * Unified Customer, Retailer (B2B), and Supplier profiles, duplicate guards,
 * partyId linking, tags, follow-up notes, and archive/restore (no silent delete).
 * ========================================================================== */
(function (global) {
  "use strict";

  function makeId(prefix) {
    return (prefix || "ID") + "_" + Date.now().toString(36).toUpperCase() + "_" + Math.random().toString(36).slice(2, 6).toUpperCase();
  }

  function normPhone(p) {
    const d = String(p || "").replace(/\D/g, "");
    return d.length >= 10 ? d.slice(-10) : d;
  }

  function normGstin(g) {
    return String(g || "").trim().toUpperCase().replace(/\s+/g, "");
  }

  function isValidGstinFormat(g) {
    const clean = normGstin(g);
    if (!clean) return true; // optional
    return /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(clean);
  }

  function ensurePeopleArrays(store) {
    if (!store) return;
    ["customers", "retailers", "parties", "auditLogs"].forEach(k => {
      if (!Array.isArray(store[k])) store[k] = [];
    });
  }

  function getUsername(store, fallback) {
    return fallback || (store && store.auth && store.auth.username) || "OWNER";
  }

  function findDuplicateCustomer(store, phone, excludeId) {
    ensurePeopleArrays(store);
    const ph = normPhone(phone);
    if (!ph || ph.length < 10) return null;
    return store.customers.find(c => c && c.id !== excludeId && normPhone(c.phone) === ph) || null;
  }

  function findDuplicateRetailer(store, phone, gstin, excludeId) {
    ensurePeopleArrays(store);
    const ph = normPhone(phone);
    const gst = normGstin(gstin);
    return store.retailers.find(r => {
      if (!r || r.id === excludeId) return false;
      if (ph && ph.length === 10 && normPhone(r.phone) === ph) return true;
      if (gst && normGstin(r.gst || r.gstin) === gst) return true;
      return false;
    }) || null;
  }

  function findDuplicateSupplier(store, name, phone, gstin, excludeId) {
    ensurePeopleArrays(store);
    const ph = normPhone(phone);
    const gst = normGstin(gstin);
    const nm = String(name || "").trim().toLowerCase();
    return store.parties.find(p => {
      if (!p || p.type !== "Supplier" || p.id === excludeId) return false;
      if (ph && ph.length === 10 && normPhone(p.phone) === ph) return true;
      if (gst && normGstin(p.gstin) === gst) return true;
      if (nm && String(p.name || "").trim().toLowerCase() === nm) return true;
      return false;
    }) || null;
  }

  function ensurePartyForCustomer(store, cust) {
    ensurePeopleArrays(store);
    if (!cust) return null;
    const ph = normPhone(cust.phone);
    let pt = cust.partyId ? store.parties.find(p => p && p.id === cust.partyId) : null;
    if (!pt && ph) {
      pt = store.parties.find(p => p && p.type === "Customer" && normPhone(p.phone) === ph);
    }
    if (!pt && cust.name) {
      pt = store.parties.find(p => p && p.type === "Customer" && String(p.name || "").trim().toLowerCase() === String(cust.name || "").trim().toLowerCase() && !p.linkedEntityId);
    }
    if (!pt) {
      pt = {
        id: makeId("PT"),
        name: cust.name || ("Customer " + ph),
        type: "Customer",
        phone: ph || "",
        email: cust.email || "",
        city: cust.city || "",
        balance: 0,
        openingBalance: 0,
        linkedEntityId: cust.id || cust.customerCode || ph,
        notes: "Linked from Customer CRM",
        archived: Boolean(cust.archived),
        createdAt: new Date().toISOString()
      };
      store.parties.unshift(pt);
    } else {
      pt.linkedEntityId = pt.linkedEntityId || cust.id || cust.customerCode || ph;
      if (ph && !pt.phone) pt.phone = ph;
    }
    cust.partyId = pt.id;
    return pt;
  }

  function ensurePartyForRetailer(store, ret) {
    ensurePeopleArrays(store);
    if (!ret) return null;
    const ph = normPhone(ret.phone);
    let pt = ret.partyId ? store.parties.find(p => p && p.id === ret.partyId) : null;
    if (!pt && ph) {
      pt = store.parties.find(p => p && p.type === "Retailer" && normPhone(p.phone) === ph);
    }
    if (!pt && ph) {
      // Promote matching Customer party to Retailer only if explicitly linked to this retailer phone & name
      const maybeCust = store.parties.find(p => p && p.linkedEntityId === ret.id);
      if (maybeCust) pt = maybeCust;
    }
    if (!pt) {
      pt = {
        id: makeId("PT"),
        name: ret.shopName ? `${ret.shopName} (${ret.name || "Owner"})` : (ret.name || "Retailer"),
        type: "Retailer",
        phone: ph || "",
        email: ret.email || "",
        gstin: normGstin(ret.gst || ret.gstin),
        address: ret.address || "",
        city: ret.city || "",
        creditDays: Number(ret.creditDays) || 15,
        creditLimit: Number(ret.creditLimit) || 0,
        balance: 0,
        openingBalance: 0,
        linkedEntityId: ret.id,
        notes: "Linked from B2B Retailer Portal",
        archived: Boolean(ret.archived),
        createdAt: new Date().toISOString()
      };
      store.parties.unshift(pt);
    } else {
      pt.type = "Retailer";
      pt.linkedEntityId = ret.id;
      if (ret.shopName && !pt.name) pt.name = ret.shopName;
      if (ph && !pt.phone) pt.phone = ph;
      pt.creditLimit = Number(ret.creditLimit || pt.creditLimit || 0);
      pt.creditDays = Number(ret.creditDays || pt.creditDays || 15);
      if (ret.gst || ret.gstin) pt.gstin = normGstin(ret.gst || ret.gstin);
    }
    ret.partyId = pt.id;
    return pt;
  }

  function createSupplier(store, payload) {
    ensurePeopleArrays(store);
    const name = String((payload && payload.name) || "").trim();
    if (!name) return { ok: false, error: "Supplier Name zaroori hai." };
    const phone = normPhone(payload.phone);
    const gstin = normGstin(payload.gstin);
    if (!isValidGstinFormat(gstin)) return { ok: false, error: "GSTIN format sahi nahi hai (15 characters expected)." };

    const dup = findDuplicateSupplier(store, name, phone, gstin, null);
    if (dup) {
      return { ok: false, duplicate: true, existing: dup, error: `Duplicate Supplier mila: ${dup.name} (${dup.phone || dup.gstin || dup.id}).` };
    }

    const pt = {
      id: makeId("PT"),
      name,
      type: "Supplier",
      contactPerson: String(payload.contactPerson || "").trim(),
      phone: phone || "",
      email: String(payload.email || "").trim(),
      gstin,
      address: String(payload.address || "").trim(),
      city: String(payload.city || "").trim(),
      creditDays: Math.max(0, Math.floor(Number(payload.creditDays) || 0)),
      upiOrBankNote: String(payload.upiOrBankNote || "").trim().slice(0, 120),
      balance: 0,
      openingBalance: 0,
      notes: String(payload.notes || "").trim().slice(0, 260),
      archived: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    store.parties.unshift(pt);

    const openAmt = Number(payload.openingBalance) || 0;
    if (openAmt !== 0 && global.MB_SERVICES && global.MB_SERVICES.khata && global.MB_SERVICES.khata.setOpeningBalance) {
      // For Supplier UI convenience, positive input means "Dena Hai" (stored as negative balance)
      const signed = payload.openingIsAdvance ? Math.abs(openAmt) : -Math.abs(openAmt);
      global.MB_SERVICES.khata.setOpeningBalance(store, pt.id, signed, payload.openingDate, "Supplier Opening Balance");
    }
    return { ok: true, supplier: pt };
  }

  function updateSupplier(store, supplierId, patch) {
    ensurePeopleArrays(store);
    const pt = store.parties.find(p => p && p.id === supplierId && p.type === "Supplier");
    if (!pt) return { ok: false, error: "Supplier not found." };
    const nextName = patch.name != null ? String(patch.name).trim() : pt.name;
    const nextPhone = patch.phone != null ? normPhone(patch.phone) : pt.phone;
    const nextGstin = patch.gstin != null ? normGstin(patch.gstin) : pt.gstin;
    if (!nextName) return { ok: false, error: "Supplier Name khali nahi reh sakta." };
    if (!isValidGstinFormat(nextGstin)) return { ok: false, error: "GSTIN format sahi nahi hai." };

    const dup = findDuplicateSupplier(store, nextName, nextPhone, nextGstin, supplierId);
    if (dup) return { ok: false, duplicate: true, error: `Duplicate Supplier: ${dup.name}` };

    pt.name = nextName;
    pt.phone = nextPhone;
    pt.gstin = nextGstin;
    if (patch.contactPerson != null) pt.contactPerson = String(patch.contactPerson).trim();
    if (patch.email != null) pt.email = String(patch.email).trim();
    if (patch.address != null) pt.address = String(patch.address).trim();
    if (patch.city != null) pt.city = String(patch.city).trim();
    if (patch.creditDays != null) pt.creditDays = Math.max(0, Math.floor(Number(patch.creditDays) || 0));
    if (patch.upiOrBankNote != null) pt.upiOrBankNote = String(patch.upiOrBankNote).trim().slice(0, 120);
    if (patch.notes != null) pt.notes = String(patch.notes).trim().slice(0, 260);
    pt.updatedAt = new Date().toISOString();
    return { ok: true, supplier: pt };
  }

  function setArchived(store, entityType, idOrPhone, archived, reason) {
    ensurePeopleArrays(store);
    let rec = null;
    if (entityType === "Customer") {
      rec = store.customers.find(c => c && (c.id === idOrPhone || normPhone(c.phone) === normPhone(idOrPhone)));
    } else if (entityType === "Retailer") {
      rec = store.retailers.find(r => r && r.id === idOrPhone);
    } else if (entityType === "Supplier" || entityType === "Party") {
      rec = store.parties.find(p => p && p.id === idOrPhone);
    }
    if (!rec) return { ok: false, error: `${entityType} not found.` };
    rec.archived = Boolean(archived);
    rec.updatedAt = new Date().toISOString();
    if (archived) rec.archiveReason = String(reason || "Archived by Owner");
    else delete rec.archiveReason;
    // Mirror archive status on linked party
    if (rec.partyId) {
      const pt = store.parties.find(p => p && p.id === rec.partyId);
      if (pt) pt.archived = Boolean(archived);
    }
    return { ok: true, record: rec };
  }

  function addEntityNote(store, entityType, idOrPhone, text, nextFollowUpDate) {
    ensurePeopleArrays(store);
    const clean = String(text || "").trim();
    if (!clean) return { ok: false, error: "Note khali hai." };
    let rec = null;
    if (entityType === "Customer") {
      rec = store.customers.find(c => c && (c.id === idOrPhone || normPhone(c.phone) === normPhone(idOrPhone)));
    } else if (entityType === "Retailer") {
      rec = store.retailers.find(r => r && r.id === idOrPhone);
    } else {
      rec = store.parties.find(p => p && p.id === idOrPhone);
    }
    if (!rec) return { ok: false, error: `${entityType} not found.` };
    rec.crmNotes = Array.isArray(rec.crmNotes) ? rec.crmNotes : [];
    const note = {
      id: makeId("NOTE"),
      date: new Date().toISOString(),
      text: clean.slice(0, 320),
      nextFollowUpDate: nextFollowUpDate || "",
      updatedBy: getUsername(store)
    };
    rec.crmNotes.unshift(note);
    return { ok: true, note, record: rec };
  }

  function setEntityTags(store, entityType, idOrPhone, tagsArray) {
    ensurePeopleArrays(store);
    let rec = null;
    if (entityType === "Customer") {
      rec = store.customers.find(c => c && (c.id === idOrPhone || normPhone(c.phone) === normPhone(idOrPhone)));
    } else if (entityType === "Retailer") {
      rec = store.retailers.find(r => r && r.id === idOrPhone);
    } else {
      rec = store.parties.find(p => p && p.id === idOrPhone);
    }
    if (!rec) return { ok: false, error: `${entityType} not found.` };
    const uniq = [...new Set((tagsArray || []).map(t => String(t || "").trim()).filter(Boolean))].slice(0, 8);
    rec.tags = uniq;
    return { ok: true, tags: uniq, record: rec };
  }

  function linkAllPeople(store) {
    ensurePeopleArrays(store);
    let linkedCust = 0, linkedRet = 0;
    store.customers.forEach(c => {
      if (!c) return;
      const had = Boolean(c.partyId);
      ensurePartyForCustomer(store, c);
      if (!had && c.partyId) linkedCust++;
    });
    store.retailers.forEach(r => {
      if (!r) return;
      const had = Boolean(r.partyId);
      ensurePartyForRetailer(store, r);
      if (!had && r.partyId) linkedRet++;
    });
    return { linkedCust, linkedRet };
  }

  global.MB_SERVICES = global.MB_SERVICES || {};
  global.MB_SERVICES.people = {
    makeId, normPhone, normGstin, isValidGstinFormat,
    ensurePeopleArrays,
    findDuplicateCustomer, findDuplicateRetailer, findDuplicateSupplier,
    ensurePartyForCustomer, ensurePartyForRetailer, linkAllPeople,
    createSupplier, updateSupplier, setArchived,
    addEntityNote, setEntityTags
  };
})(window);
