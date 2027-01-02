/* ============================================================================
 * फाइल का नाम: दुकान-के-पूरे-स्टॉक-का-हिसाब-रखना.js
 * पुराना नाम: services/inventory-service.js
 * मॉड्यूल रजिस्ट्रेशन: window.MB_SERVICES.inventory
 * मुख्य काम: प्रोडक्ट वेरिएंट (Colour/Size) का लाइव स्टॉक, मूवमेंट लॉग, डैमेज रिकॉर्ड, लो-स्टॉक अलर्ट और डुप्लिकेट मूवमेंट सुरक्षा।
 * संबंधित मॉड्यूल: Billing Service, Purchase Service, Orders Service, Stock UI
 * बजट: ₹0 (100% Free • Vanilla JS • Offline PWA • GitHub Pages Safe)
 * ========================================================================== */
/* ============================================================================
 * MINI BAZAAR — Modular Service: inventory-service.js
 * Single source of truth for Size + Colour Variants, Stock Movements Ledger,
 * Damage Stock Register, Manual Adjustments, Archive/Restore, Low Stock Alerts,
 * and Product CSV Import/Export.
 * ========================================================================== */
(function (global) {
  "use strict";

  const LOW_STOCK_DEFAULT = 4;

  function makeMovId() {
    return "MOV_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 6).toUpperCase();
  }

  function cleanColor(c) {
    const t = String(c || "").trim();
    return t || "Standard";
  }

  function cleanSize(s) {
    const t = String(s || "").trim();
    return t || "Free";
  }

  function getVariantKey(color, size) {
    return `${cleanColor(color).toLowerCase()}::${cleanSize(size).toLowerCase()}`;
  }

  // Keeps legacy `p.sizes` perfectly in sync with `p.variants` so Customer Store,
  // Cart, POS, B2B Wholesale, and Barcodes stay 100% compatible.
  function syncSizesFromVariants(product) {
    if (!product) return {};
    const sizes = {};
    (product.variants || []).forEach(v => {
      const sz = cleanSize(v.size);
      sizes[sz] = (Number(sizes[sz]) || 0) + Math.max(0, Number(v.qty) || 0);
    });
    product.sizes = sizes;
    return sizes;
  }

  // Ensures every product has a clean `variants` array derived non-destructively
  // from existing `color` + `sizes` without losing a single piece of stock.
  function normalizeProductVariants(product) {
    if (!product) return [];
    if (Array.isArray(product.variants) && product.variants.length > 0) {
      product.variants = product.variants.map(v => ({
        color: cleanColor(v.color || product.color),
        size: cleanSize(v.size),
        qty: Math.max(0, Number(v.qty) || 0),
        sku: String(v.sku || "").trim()
      }));
      syncSizesFromVariants(product);
      return product.variants;
    }
    const baseColor = cleanColor(product.color);
    const sizeEntries = Object.entries(product.sizes || {});
    if (!sizeEntries.length) {
      product.variants = [{ color: baseColor, size: "Free", qty: 0, sku: "" }];
    } else {
      product.variants = sizeEntries.map(([sz, q]) => ({
        color: baseColor,
        size: cleanSize(sz),
        qty: Math.max(0, Number(q) || 0),
        sku: ""
      }));
    }
    syncSizesFromVariants(product);
    return product.variants;
  }

  function getTotalStock(product) {
    if (!product) return 0;
    if (Array.isArray(product.variants) && product.variants.length) {
      return product.variants.reduce((s, v) => s + Math.max(0, Number(v.qty) || 0), 0);
    }
    return Object.values(product.sizes || {}).reduce((s, v) => s + Math.max(0, Number(v) || 0), 0);
  }

  function findDuplicateMovement(store, idempotencyKey) {
    if (!idempotencyKey) return null;
    const list = Array.isArray(store.stockMovements) ? store.stockMovements : [];
    return list.find(m => m && m.idempotencyKey === idempotencyKey) || null;
  }

  function logStockMovement(store, entry) {
    store.stockMovements = Array.isArray(store.stockMovements) ? store.stockMovements : [];
    const idemKey = entry.idempotencyKey ? String(entry.idempotencyKey) : "";
    if (idemKey) {
      const dup = findDuplicateMovement(store, idemKey);
      if (dup) return dup;
    }
    const rec = {
      id: entry.id || makeMovId(),
      idempotencyKey: idemKey,
      date: entry.date || new Date().toISOString(),
      productId: entry.productId || "",
      sku: entry.sku || "",
      productName: entry.productName || "",
      color: cleanColor(entry.color),
      size: cleanSize(entry.size),
      variantKey: getVariantKey(entry.color, entry.size),
      prevQty: Number(entry.prevQty) || 0,
      changeQty: Number(entry.changeQty) || 0,
      newQty: Number(entry.newQty) || 0,
      type: entry.type || "Adjustment", // Opening | Purchase | Sale | Return | Exchange | Damage | Adjustment
      reason: entry.reason || entry.type || "Manual Update",
      refType: entry.refType || "MANUAL",
      refId: entry.refId || "",
      costImpact: Number(entry.costImpact) || 0,
      updatedBy: entry.updatedBy || (store.auth && store.auth.username) || "OWNER",
      note: String(entry.note || "").slice(0, 240)
    };
    store.stockMovements.unshift(rec);
    // Keep up to 3,000 movements in active store; older ones remain safe in backups/IDB
    if (store.stockMovements.length > 3000) store.stockMovements.length = 3000;
    return rec;
  }

  function findOrCreateVariant(product, color, size) {
    normalizeProductVariants(product);
    const c = cleanColor(color || product.color);
    const s = cleanSize(size);
    let v = product.variants.find(x =>
      cleanColor(x.color).toLowerCase() === c.toLowerCase() &&
      cleanSize(x.size).toLowerCase() === s.toLowerCase()
    );
    if (!v) {
      v = { color: c, size: s, qty: 0, sku: "" };
      product.variants.push(v);
    }
    return v;
  }

  function adjustVariantStock(store, opts) {
    const p = (store.products || []).find(x => x.id === opts.productId);
    if (!p) return { ok: false, error: "Product not found." };
    const delta = Number(opts.delta);
    if (!Number.isFinite(delta) || delta === 0) return { ok: false, error: "Change quantity must be non-zero." };

    const idemKey = opts.idempotencyKey ? String(opts.idempotencyKey) : "";
    if (idemKey) {
      const dup = findDuplicateMovement(store, idemKey);
      if (dup) {
        return {
          ok: false, duplicate: true,
          error: `Duplicate stock movement blocked (${idemKey}).`,
          existingMovement: dup,
          product: p, totalStock: getTotalStock(p)
        };
      }
    }

    const v = findOrCreateVariant(p, opts.color || p.color, opts.size || "Free");
    const prevQty = Math.max(0, Number(v.qty) || 0);
    if (opts.preventNegative && prevQty + delta < 0) {
      return { ok: false, error: `Only ${prevQty} pcs available for ${v.color} / ${v.size}.` };
    }
    const newQty = Math.max(0, prevQty + delta);
    const actualDelta = newQty - prevQty;
    v.qty = newQty;
    syncSizesFromVariants(p);

    const mov = logStockMovement(store, {
      idempotencyKey: idemKey,
      productId: p.id, sku: p.sku || p.id, productName: p.name,
      color: v.color, size: v.size,
      prevQty, changeQty: actualDelta, newQty,
      type: opts.type || "Adjustment",
      reason: opts.reason || (actualDelta > 0 ? "Manual Stock In" : "Manual Stock Out"),
      refType: opts.refType || "MANUAL",
      refId: opts.refId || "",
      costImpact: actualDelta < 0 && opts.type === "Damage" ? Math.abs(actualDelta) * (Number(p.costPrice) || 0) : 0,
      updatedBy: opts.updatedBy,
      note: opts.note || ""
    });

    return { ok: true, product: p, variant: v, movement: mov, totalStock: getTotalStock(p) };
  }

  function recordDamageStock(store, opts) {
    const qty = Math.abs(Math.floor(Number(opts.qty) || 0));
    if (qty <= 0) return { ok: false, error: "Damage quantity must be >= 1." };
    const refId = opts.refId || ("DMG-" + Date.now().toString(36).toUpperCase());
    return adjustVariantStock(store, {
      productId: opts.productId,
      color: opts.color,
      size: opts.size,
      delta: -qty,
      preventNegative: true,
      type: "Damage",
      reason: opts.reason || "Damaged / Defective Piece",
      refType: "DAMAGE",
      refId,
      idempotencyKey: opts.idempotencyKey || (opts.refId ? `DMG:${opts.refId}:${opts.productId}:${cleanColor(opts.color)}:${cleanSize(opts.size)}` : ""),
      updatedBy: opts.updatedBy,
      note: opts.note || ""
    });
  }

  // Applies full edited variants array and logs exact delta movement per variant!
  function replaceProductVariants(store, productId, newVariants, reason, updatedBy) {
    const p = (store.products || []).find(x => x.id === productId);
    if (!p) return { ok: false, error: "Product not found." };
    normalizeProductVariants(p);

    const oldMap = new Map();
    p.variants.forEach(v => oldMap.set(getVariantKey(v.color, v.size), Math.max(0, Number(v.qty) || 0)));

    const cleaned = [];
    const seen = new Set();
    (newVariants || []).forEach(nv => {
      const color = cleanColor(nv.color);
      const size = cleanSize(nv.size);
      const key = getVariantKey(color, size);
      const qty = Math.max(0, Math.floor(Number(nv.qty) || 0));
      if (seen.has(key)) {
        const ex = cleaned.find(x => getVariantKey(x.color, x.size) === key);
        if (ex) ex.qty += qty;
      } else {
        seen.add(key);
        cleaned.push({ color, size, qty, sku: String(nv.sku || "").trim() });
      }
    });
    if (!cleaned.length) cleaned.push({ color: cleanColor(p.color), size: "Free", qty: 0, sku: "" });

    let logged = 0;
    const allKeys = new Set([...oldMap.keys(), ...cleaned.map(x => getVariantKey(x.color, x.size))]);
    allKeys.forEach(k => {
      const prevQty = oldMap.get(k) || 0;
      const nv = cleaned.find(x => getVariantKey(x.color, x.size) === k);
      const nextQty = nv ? nv.qty : 0;
      if (prevQty !== nextQty) {
        const parts = k.split("::");
        logStockMovement(store, {
          productId: p.id, sku: p.sku || p.id, productName: p.name,
          color: nv ? nv.color : parts[0],
          size: nv ? nv.size : parts[1].toUpperCase(),
          prevQty, changeQty: nextQty - prevQty, newQty: nextQty,
          type: "Adjustment",
          reason: reason || "Variant Matrix Edit",
          refType: "VARIANT_EDIT",
          refId: p.id,
          updatedBy
        });
        logged++;
      }
    });

    p.variants = cleaned;
    // Update display color summary if multiple colours exist
    const uniqColors = [...new Set(cleaned.map(v => v.color))];
    if (uniqColors.length === 1) p.color = uniqColors[0];
    else if (uniqColors.length > 1) p.color = uniqColors.join(" / ");
    syncSizesFromVariants(p);

    return { ok: true, product: p, movementsLogged: logged, totalStock: getTotalStock(p) };
  }

  function archiveProduct(store, pid, reason) {
    const p = (store.products || []).find(x => x.id === pid);
    if (!p) return { ok: false, error: "Product not found." };
    p.archived = true;
    p.archivedAt = new Date().toISOString();
    p.archiveReason = String(reason || "Archived by Owner");
    return { ok: true, product: p };
  }

  function restoreProduct(store, pid) {
    const p = (store.products || []).find(x => x.id === pid);
    if (!p) return { ok: false, error: "Product not found." };
    p.archived = false;
    delete p.archivedAt;
    delete p.archiveReason;
    return { ok: true, product: p };
  }

  function getLowAndOutAlerts(store, threshold) {
    const th = Number(threshold || LOW_STOCK_DEFAULT);
    const active = (store.products || []).filter(p => !p.archived);
    const low = [], out = [], variantLow = [];
    active.forEach(p => {
      normalizeProductVariants(p);
      const t = getTotalStock(p);
      if (t === 0) out.push(p);
      else if (t <= th) low.push(p);
      (p.variants || []).forEach(v => {
        if (Number(v.qty) <= 1 && t > 0) variantLow.push({ productId: p.id, name: p.name, sku: p.sku || p.id, color: v.color, size: v.size, qty: Number(v.qty) });
      });
    });
    return { threshold: th, low, out, variantLow };
  }

  function csvCell(val) {
    const s = String(val == null ? "" : val).replace(/"/g, '""');
    return /[",\n\r]/.test(s) ? `"${s}"` : s;
  }

  function exportProductsCSV(store) {
    const headers = ["ProductID", "SKU", "Barcode", "Name", "Category", "Brand", "PurchasePrice", "SellingPrice", "MRP", "WholesalePrice", "GST", "Color", "Variants", "TotalStock", "Status"];
    const rows = [headers.join(",")];
    (store.products || []).forEach(p => {
      normalizeProductVariants(p);
      const varStr = (p.variants || []).map(v => `${v.color}|${v.size}:${v.qty}`).join(";");
      rows.push([
        p.id, p.sku || p.id, p.barcode || "", p.name, p.category || "Other", p.brand || "",
        p.costPrice || 0, p.price || 0, p.mrp || 0, p.wholesalePrice || 0, p.gst || 5,
        p.color || "", varStr, getTotalStock(p), p.archived ? "Archived" : "Active"
      ].map(csvCell).join(","));
    });
    return rows.join("\n");
  }

  function parseCsvLine(line) {
    const out = [];
    let cur = "", inQ = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (inQ) {
        if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; }
        else if (ch === '"') inQ = false;
        else cur += ch;
      } else {
        if (ch === '"') inQ = true;
        else if (ch === ",") { out.push(cur.trim()); cur = ""; }
        else cur += ch;
      }
    }
    out.push(cur.trim());
    return out;
  }

  function parseAndImportProductsCSV(store, csvText, opts) {
    const options = opts || {};
    const updateExisting = Boolean(options.updateExisting);
    const lines = String(csvText || "").replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n").filter(l => l.trim().length > 0);
    if (lines.length < 2) return { ok: false, error: "CSV must contain a header row and at least 1 product row." };

    const hdr = parseCsvLine(lines[0]).map(h => h.toLowerCase().replace(/[^a-z0-9]/g, ""));
    const col = name => hdr.indexOf(name);
    const idxName = col("name") >= 0 ? col("name") : col("productname");
    if (idxName < 0) return { ok: false, error: "CSV missing required 'Name' column." };

    const added = [], updated = [], skipped = [], errors = [];
    for (let r = 1; r < lines.length; r++) {
      const vals = parseCsvLine(lines[r]);
      const get = (k, fb) => { const i = col(k); return i >= 0 && vals[i] !== undefined && vals[i] !== "" ? vals[i] : fb; };
      const name = String(vals[idxName] || "").trim();
      if (!name) { errors.push(`Row ${r + 1}: Empty name`); continue; }

      const sku = String(get("sku", "RG-CSV-" + Math.floor(1000 + Math.random() * 8999))).trim();
      const id = String(get("productid", "") || ("P" + Date.now().toString(36).toUpperCase().slice(-4) + r)).trim();
      const existing = (store.products || []).find(x => (x.sku || "").toLowerCase() === sku.toLowerCase() || x.id === id);

      // Parse Variants ("Black|M:5;White|L:3") OR legacy sizes ("M:5,L:3")
      const varRaw = String(get("variants", "")).trim();
      const color = cleanColor(get("color", "Standard"));
      const variants = [];
      if (varRaw) {
        varRaw.split(/[;,]/).forEach(tok => {
          const m = tok.trim().match(/^(.+?)\|(.+?):(\d+)$/);
          if (m) variants.push({ color: cleanColor(m[1]), size: cleanSize(m[2]), qty: Math.max(0, Number(m[3]) || 0), sku: "" });
          else {
            const m2 = tok.trim().match(/^([^:]+):(\d+)$/);
            if (m2) variants.push({ color, size: cleanSize(m2[1]), qty: Math.max(0, Number(m2[2]) || 0), sku: "" });
          }
        });
      }
      if (!variants.length) variants.push({ color, size: "Free", qty: 0, sku: "" });

      if (existing) {
        if (!updateExisting) { skipped.push(`${sku} (duplicate SKU)`); continue; }
        existing.name = name;
        existing.price = Math.max(1, Number(get("sellingprice", get("price", existing.price))) || existing.price);
        existing.costPrice = Math.max(0, Number(get("purchaseprice", get("costprice", existing.costPrice))) || existing.costPrice);
        existing.mrp = Math.max(0, Number(get("mrp", existing.mrp)) || existing.mrp);
        existing.wholesalePrice = Math.max(0, Number(get("wholesaleprice", existing.wholesalePrice)) || existing.wholesalePrice);
        existing.category = get("category", existing.category);
        existing.brand = get("brand", existing.brand);
        replaceProductVariants(store, existing.id, variants, "CSV Import Update", options.updatedBy || "CSV_IMPORT");
        updated.push(existing.sku);
      } else {
        const price = Math.max(1, Number(get("sellingprice", get("price", 499))) || 499);
        const prod = {
          id, sku, barcode: String(get("barcode", "8901234" + Math.floor(10000 + Math.random() * 89999))),
          name, brand: get("brand", "Ravinder Studio"),
          category: get("category", "Men"), gender: "Unisex", imgKey: "denim_jacket",
          price, mrp: Math.max(price, Number(get("mrp", price * 2)) || price * 2),
          costPrice: Math.max(0, Number(get("purchaseprice", get("costprice", Math.round(price * 0.55)))) || 0),
          wholesalePrice: Math.max(0, Number(get("wholesaleprice", Math.round(price * 0.78))) || 0),
          gst: Number(get("gst", 5)) || 5,
          color, fabric: "", washCare: "", desc: "Imported via CSV",
          variants, sizes: {}, isReel: false, isDeal: false, isNew: true, archived: false, isDemo: false,
          dateAdded: new Date().toISOString(), reviews: []
        };
        syncSizesFromVariants(prod);
        store.products.unshift(prod);
        variants.forEach(v => {
          if (v.qty > 0) {
            logStockMovement(store, {
              productId: prod.id, sku: prod.sku, productName: prod.name,
              color: v.color, size: v.size, prevQty: 0, changeQty: v.qty, newQty: v.qty,
              type: "Opening", reason: "CSV Product Import", refType: "CSV_IMPORT", refId: prod.sku,
              updatedBy: options.updatedBy || "CSV_IMPORT"
            });
          }
        });
        added.push(prod.sku);
      }
    }

    return { ok: true, added, updated, skipped, errors };
  }

  function exportMovementsCSV(store, list) {
    const headers = ["MovementID", "Date", "ProductID", "SKU", "ProductName", "Color", "Size", "Type", "PrevStock", "Change", "NewStock", "Reason", "RefID", "CostImpact", "UpdatedBy", "Note"];
    const rows = [headers.join(",")];
    (list || store.stockMovements || []).forEach(m => {
      rows.push([
        m.id, m.date, m.productId, m.sku, m.productName, m.color, m.size,
        m.type, m.prevQty, m.changeQty, m.newQty, m.reason, m.refId,
        m.costImpact || 0, m.updatedBy, m.note
      ].map(csvCell).join(","));
    });
    return rows.join("\n");
  }

  global.MB_SERVICES = global.MB_SERVICES || {};
  global.MB_SERVICES.inventory = {
    LOW_STOCK_DEFAULT,
    cleanColor, cleanSize, getVariantKey,
    normalizeProductVariants, syncSizesFromVariants, getTotalStock,
    findDuplicateMovement, logStockMovement, adjustVariantStock, recordDamageStock, replaceProductVariants,
    archiveProduct, restoreProduct,
    getLowAndOutAlerts,
    exportProductsCSV, parseAndImportProductsCSV, exportMovementsCSV
  };
})(window);
