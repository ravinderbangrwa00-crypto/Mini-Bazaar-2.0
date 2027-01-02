# Mini Bazaar / Ravinder Garments — Phase 6 Final Upgraded (v16.0)

Offline-first, zero-budget (**₹0 / Month**) Indian clothing retail + B2B wholesale PWA built for **GitHub Pages** (`INR ₹`, `Asia/Kolkata`, `DB_VER = 2`, 20 IndexedDB stores, Service Worker `rg-live-store-v46`).

## Highlights of This Upgrade
1. **Hindi Descriptive File Naming (25 Modular JS Files):** Sabhi 13 `services/` aur 12 `modules/` files ke naam unke asli kaam ke anusaar Hindi mein rakhe gaye hain, aur har file ke top par Hindi responsibility header hai.
   - Core PWA files untouched by design: `index.html`, `sw.js`, `manifest.json`, `backend/package.json`.
2. **Owner Panel Futuristic Holographic Command Center:** Overview Dashboard (`dashboard`) **100% unchanged** hai; baaki sabhi **23 Owner Tabs** ko deep obsidian-glassmorphism, 3D depth cards, per-section neon palettes, aur live telemetry HUD (`#owner-app.holo-mode`) ke saath upgrade kiya gaya hai — 100% pure CSS/JS, ₹0 cost, zero external dependencies.

## Master File Directory (Old Name → New Hindi Name)
| Old Path | New Hindi Path | Registry | Main Purpose |
|---|---|---|---|
| `services/database.js` | `services/डेटा-सुरक्षित-रखना-और-निकालना.js` | `MB_SERVICES.db` | IndexedDB (rg_shop_vault_v1, DB_VER=2, 20 Stores) का पूरा प्रबंधन — डेटा सेव, लोड, माइग्रेशन, इंटीग्रिटी जाँच और रोलबैक। |
| `services/backup-service.js` | `services/डेटा-का-बैकअप-और-वापस-लाना.js` | `MB_SERVICES.backup` | पूरे और मॉड्यूल-वाइज बैकअप, FNV चेकसम जाँच, IndexedDB रसीद इमेज बैकअप/रिस्टोर और Safe Merge Wizard (dry-run preview + non-destructive merge)। |
| `services/inventory-service.js` | `services/दुकान-के-पूरे-स्टॉक-का-हिसाब-रखना.js` | `MB_SERVICES.inventory` | प्रोडक्ट वेरिएंट (Colour/Size) का लाइव स्टॉक, मूवमेंट लॉग, डैमेज रिकॉर्ड, लो-स्टॉक अलर्ट और डुप्लिकेट मूवमेंट सुरक्षा। |
| `services/billing-service.js` | `services/बिल-बनाना-और-भुगतान-का-हिसाब-रखना.js` | `MB_SERVICES.billing` | POS बिलिंग, आंशिक भुगतान (Partial Payment), बिल एडिट, बिल कैंसिल रिवर्सल, रिटर्न/एक्सचेंज और पेमेंट/खाता लॉगिंग (idempotencyKey सुरक्षा के साथ)। |
| `services/purchase-service.js` | `services/नया-माल-खरीदने-का-रिकॉर्ड-रखना.js` | `MB_SERVICES.purchase` | मल्टी-आइटम खरीद बिल (Supplier Purchase), वेरिएंट स्टॉक बढ़ोतरी, सप्लायर भुगतान और खरीद सारांश। |
| `services/people-service.js` | `services/ग्राहक-रिटेलर-सप्लायर-की-जानकारी-रखना.js` | `MB_SERVICES.people` | Customer, Retailer और Supplier रिकॉर्ड बनाना/खोजना, डुप्लिकेट रोकथाम, GSTIN फॉर्मेट जाँच और Party खाता लिंकिंग। |
| `services/khata-service.js` | `services/उधार-और-बकाया-पैसों-का-हिसाब-रखना.js` | `MB_SERVICES.khata` | यूनिफाइड खाता लेजर (Customer/Retailer/Supplier), ओपनिंग बैलेंस, क्रेडिट लिमिट जाँच, मैनुअल एंट्री, रिवर्सल, रिकंसिलिएशन, एजिंग और स्टेटमेंट प्रिंट/CSV। |
| `services/orders-service.js` | `services/सभी-ऑर्डर-का-प्रबंधन-करना.js` | `MB_SERVICES.orders` | Online, POS और B2B ऑर्डरों की पूरी टाइमलाइन, स्टेटस बदलाव, बल्क अपडेट, B2B स्टॉक कटौती और भुगतान स्थिति गणना। |
| `services/finance-service.js` | `services/दुकान-की-आमदनी-और-खर्च-का-हिसाब-रखना.js` | `MB_SERVICES.finance` | Daily Cashbook (Opening, Carry-forward, Closing), Cash/UPI/Bank/Card/COD/Udhaar बकेट, मैनुअल कैश रिवर्सल, खर्च श्रेणियाँ, Atomic रसीद सेविंग, प्रॉफिट और GST रिकॉर्ड। |
| `services/marketing-service.js` | `services/ऑफर-और-डिस्काउंट-का-प्रबंधन-करना.js` | `MB_SERVICES.marketing` | Sunday Sale व 12h Flash Offer नियम, प्रोडक्ट-वाइज डिस्काउंट, ऑटो-एक्सपायरी, एक्सपायर ऑफर री-एनेबल रोकथाम और ऑफर इतिहास। |
| `services/analytics-service.js` | `services/बिक्री-और-मुनाफे-का-विश्लेषण-करना.js` | `MB_SERVICES.analytics` | बिक्री ट्रेंड (दैनिक/साप्ताहिक/मासिक SVG चार्ट), कैटेगरी व पेमेंट मोड विश्लेषण (COD/Udhaar अलग), बेस्ट/स्लो सेलिंग प्रोडक्ट, स्टॉक एनालिटिक्स और अनुमानित ग्रॉस प्रॉफिट। |
| `services/security-service.js` | `services/सिस्टम-की-सुरक्षा-संबंधी-काम-करना.js` | `MB_SERVICES.security` | पासवर्ड स्ट्रेंथ स्कोरिंग, गलत प्रयास लॉकआउट हेल्पर्स और Static GitHub Pages सुरक्षा सीमाओं की स्पष्ट रिपोर्ट। |
| `services/health-service.js` | `services/सिस्टम-की-जाँच-और-गलतियाँ-पहचानना.js` | `MB_SERVICES.health` | पूरे ऐप का 10-Point हेल्थ चेक — मॉड्यूल, DB स्कीमा, नेगेटिव स्टॉक, डुप्लिकेट ऑर्डर/की, B2B ट्रैकिंग, खाता रिकंसिलिएशन, ऑर्फन खर्च और सुरक्षा स्थिति। |
| `modules/inventory/stock-ui.js` | `modules/inventory/स्टॉक-प्रबंधन-की-स्क्रीन.js` | `MB_MODULES.inventoryUI` | Live Stock, Stock Movements, Colour/Size वेरिएंट मैट्रिक्स और स्टॉक एडजस्टमेंट/डैमेज UI स्क्रीन। |
| `modules/billing/pos-ui.js` | `modules/billing/बिल-बनाने-और-भुगतान-की-स्क्रीन.js` | `MB_MODULES.billingUI` | Quick POS बिलिंग, आंशिक भुगतान मोडल, बिल हिस्ट्री, बिल एडिट और रिटर्न/एक्सचेंज UI स्क्रीन। |
| `modules/purchases/purchase-ui.js` | `modules/purchases/नया-माल-खरीदने-की-स्क्रीन.js` | `MB_MODULES.purchaseUI` | Buy & Expense टैब, मल्टी-आइटम खरीद मोडल, सप्लायर भुगतान और खर्च रसीद प्रबंधन UI स्क्रीन। |
| `modules/parties/supplier-ui.js` | `modules/parties/सप्लायर-प्रबंधन-की-स्क्रीन.js` | `MB_MODULES.supplierUI` | सप्लायर जोड़ने/एडिट करने का मोडल, डेबिट नोट (सप्लायर रिटर्न) और सप्लायर बार UI स्क्रीन। |
| `modules/finance/cashbook-ui.js` | `modules/finance/रोजाना-पैसों-का-हिसाब-की-स्क्रीन.js` | `MB_MODULES.cashbookUI` | Daily Cashbook स्क्रीन — Opening/Closing बैलेंस, Cash/UPI/Bank/Card ब्रेकअप, मैनुअल Cash In/Out और Reversal बटन, PDF/CSV एक्सपोर्ट। |
| `modules/finance/reports-ui.js` | `modules/finance/बिजनेस-और-GST-रिपोर्ट-की-स्क्रीन.js` | `MB_MODULES.reportsUI` | तारीख के अनुसार Sales Report, Estimated Profit Report और GST Slab-wise Records (Print GST Summary व CSV सहित)। |
| `modules/analytics/insights-ui.js` | `modules/analytics/बिक्री-और-बिजनेस-विश्लेषण-की-स्क्रीन.js` | `MB_MODULES.insightsUI` | Business Insights Dashboard — SVG ट्रेंड चार्ट, कैटेगरी व पेमेंट मोड (COD/Udhaar अलग), बेस्ट/स्लो प्रोडक्ट और स्टॉक सारांश। |
| `modules/barcodes/barcodes-ui.js` | `modules/barcodes/बारकोड-लेबल-प्रबंधन-की-स्क्रीन.js` | `MB_MODULES.barcodesUI` | SKU सर्च, डेकोरेटिव लेबल स्टिकर शीट, प्रिंट प्रीव्यू और स्पष्ट गैर-स्कैनेबल EAN-13/Code-128 डिस्क्लोज़र। |
| `modules/khata/khata-ui.js` | `modules/khata/उधार-खाता-प्रबंधन-की-स्क्रीन.js` | `MB_MODULES.khataUI` | Customer, Retailer और Supplier खाता डैशबोर्ड, मैनुअल एंट्री, पार्टी लेजर और प्रिंटेबल स्टेटमेंट। |
| `modules/marketing/offers-ui.js` | `modules/marketing/ऑफर-और-डिस्काउंट-की-स्क्रीन.js` | `MB_MODULES.offersUI` | Sunday Sale व 12h Flash Offer नियम बनाने, टॉगल करने और ऑटो-एक्सपायर इतिहास देखने की UI स्क्रीन। |
| `modules/orders/orders-ui.js` | `modules/orders/ऑर्डर-प्रबंधन-की-स्क्रीन.js` | `MB_MODULES.ordersUI` | सभी ऑर्डरों की लिस्ट, चैनल/स्टेटस/पेमेंट फिल्टर, बल्क स्टेटस अपडेट और ऑर्डर टाइमलाइन UI स्क्रीन। |
| `modules/system/doctor-extras-ui.js` | `modules/system/सिस्टम-जाँच-और-सुरक्षा-की-स्क्रीन.js` | `MB_MODULES.doctorExtrasUI` | App Doctor और Z+ Safety में 10-Point हेल्थ चेक, Full Backup + Receipts, Safe Merge Wizard और Honest Security Limitations कार्ड। |

## Protected Core Files (Not Renamed)
- `index.html` — मुख्य एप्लिकेशन (Storefront, Retailer Portal, Owner Hub + Holographic Command Center CSS/HUD).
- `sw.js` — Service Worker (`rg-live-store-v46`) जो सभी 25 हिंदी-नाम वाली फाइलों को ऑफलाइन कैश करता है।
- `manifest.json` — PWA इंस्टॉलेशन और आइकन कॉन्फ़िगरेशन।
- `backend/package.json` — वैकल्पिक (optional) Node backend के लिए।

## Honest Notes & Security
- **Zero Default Credentials:** Is README ya public documentation mein koi default login ID, password, recovery key ya API key nahi hai. Live app mein jaakar Owner Panel → **Settings** se apna password turant update karein.
- **Static GitHub Pages Limits:** Data browser-local (`localStorage` + `IndexedDB`) rehta hai; client-side lock causal access rokta hai lekin server-side auth jitna strong nahi hota. Regular **Full Backup + Receipts** download karke safe rakhein.
- **Estimated Profit & GST:** Estimated Profit audited CA net profit nahi hai; GST Records official GST portal filing ka substitute nahi hain.
- **Decorative Barcodes:** Barcode stickers visual label strips hain — standard-compliant scannable EAN-13 / Code-128 barcodes NAHI hain.
