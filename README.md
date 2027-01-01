# Ravinder Garments — Live Stock Clothing Store & Owner ERP

100% Free • Zero Paid APIs • Offline PWA • Single `index.html` Ready for GitHub Pages!

## GitHub par Live Kaise Karein (2 Minute Guide)
1. GitHub.com par login karein → **New Repository** banayein (e.g. `ravinder-garments`, Public).
2. **Add file → Upload files** par click karein.
3. Is zip ke andar wali **saari files** (`index.html`, `manifest.json`, `sw.js`) upload karein aur **Commit changes** dabayein.
4. Repository **Settings → Pages** mein jaayein → Branch `main` / `/ (root)` select karein → **Save**.
5. 1 minute mein aapka live link ready: `https://<your-username>.github.io/ravinder-garments/`
6. Is link ko apne **Instagram Bio** mein lagayein! (Aap Owner Panel → Offers & Timer se `?ref=ig_bio&reel=...` tracked link bana sakte hain.)

## Default Owner Login
- **User ID:** `ravinderbangrwa0@gmail.com`
- **Owner Panel Kaise Kholein:** Customer store ke top-left **`Ravinder`** logo/name par click karein (baaki jagah se Owner button chhupa diya gaya hai!).
- **Password:** `Ravinder@123`
- **Default Secret Recovery Key (Forgot Password ke liye):** `RG-2026-OWNER` (Security Question answer: `ravinder`)
(Login karne ke baad **Settings** tab se upar wala Header Name, saare Social Media Accounts, User ID, Password, aur Recovery Key turant badal sakte hain!)

## Zaroori Honest Technical Note (Static GitHub Pages)
Kyunki ye bina kisi paid server/API ke pure `index.html` file hai:
- Stock, orders, aur bills har browser ke local storage mein save hote hain (ek device par offline bhi 100% tez chalta hai).
- Agar aap chahte hain ki Owner ke phone par stock update karne par **1000 alag-alag grahakon ke phone mein live real-time sync** ho, aur asli server-side bank-grade security mile, toh baad mein Firebase Firestore / Supabase (free tier) jodna padega.
- Abhi **Z+ Safety → Encrypted Backup (AES-256)** se apna data hamesha safe save kar sakte hain!
