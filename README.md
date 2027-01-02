# Mini Bazaar / Ravinder Garments — v13 (Face-Only Blink + Premium Golu AI + Owner AI Dashboard + 24h TTL Backend)

100% Free & Open-Source • Zero Paid APIs • Offline PWA • Single `index.html` for GitHub Pages + Optional Node/PostgreSQL Backend (`backend/`).

## Highlights (v13 Update)
1. **Face Verification — `Alternative` Removed (Camera Blink Only):**
   - Removed the `Alternative` button and arithmetic fallback completely from Step 0 `#vfk-onb-face`.
   - Full-width **`📷 Start Camera`** button (changes to **`↻ Retry Camera`** if permission denied or offline) with animated SVG blinking-eye guide, 2 blink dots, and MediaPipe Face Landmarker (`eyeBlinkLeft` / `eyeBlinkRight`).
   - *Note:* Customers without a working camera or who deny camera permission cannot proceed past Step 0.
2. **Locked Read-Only Forensic Proof in Owner Edit Modals:**
   - Inside **Customer Profile → `✏️ Edit Customer Info`** and **Retailer Profile → `✏️ Edit Business Info`**, all forensic/proof fields (`Verification Status`, `Liveness`, `Method`, `Date`, `Face Hash`, `Device ID`, `Public IP`, `OS/Browser`) are displayed strictly **read-only** with zero edit inputs.
   - Owner can still edit non-protected customer/business fields (Name, Mobile, Email, Address, SuperCoins, Status, Financials, Notes) and trigger **`🔄 Require Re-Verification`**.
3. **Premium Mini Bazaar — Golu AI Assistant (Black & Gold UI + Relationship Engine):**
   - **Customer Relationship First:** Warm, respectful, empathetic, patient, and honest responses in **Hindi / English / Hinglish** (never pushes sales aggressively, never asks for OTP/password/CVV, openly identifies as AI Assistant, remembers order context like `RG-1025`, asks confirmation before logging cancellation requests).
   - **Emotional Intelligence:** Handles happy praise, angry/service complaints, disappointed customers, personal stress, confusion, playful compliments, greetings, and thanks naturally.
   - **Structured Complaint Handling (`CMP-xxxxx`):** Logs real complaints & suggestions into `store.supportTickets` with a **Complaint Recorded Card** that survives the 24-hour chat expiry!
   - **Premium Black & Gold Chat Interface:** Fixed `#0f172a` header with gold accent, `GOLU AI`, `AI Assistant` badge, green `Online 24/7` dot, `＋ New` (with confirmation dialog), `Human` button, yellow **24-hour auto-delete countdown bar**, **4-card Welcome Screen** (`Shopping Help`, `Order Info`, `Complaint / Issue`, `Ask Anything`), dynamic quick replies, typing indicator, feedback rating stars, and direct WhatsApp handover card.
4. **Owner Hub → New `🤖 AI Chats` Dashboard Tab:**
   - Real dynamic KPIs (zero dummy data): `Total Conversations`, `Complaints`, `Resolved`, `Pending Tickets`, `Human Requests`, `Avg Rating`, `Fallback / Unmatched`.
   - Manageable `Complaints & Support Tickets` table (`Open` / `In Progress` / `Resolved` with audit logs) + `Common Customer Questions` frequency list.
5. **Backend 24h Chat Cleanup & Optional Open-Source LLM (`backend/`):**
   - Added `ai_chat_sessions`, `ai_chat_messages` (24-hour TTL), `support_complaints` (retained separately!), and `ai_feedback` tables to `backend/schema.sql`.
   - Added scheduled 24h cleanup job, `POST /api/complaints`, and optional self-hosted Ollama proxy `POST /api/ai/chat` (zero paid APIs!) to `backend/server.js`.

## Default Owner Login
- **Open Owner Panel:** Home → Top-left yellow `R Ravinder` logo tile
- **User ID:** `ravinderbangrwa0@gmail` | **Password:** `Ravinder@123` | **Recovery Key:** `RG-2026-OWNER`
- **Service Worker:** `rg-live-store-v33` (hard refresh `Ctrl+Shift+R` after uploading to GitHub Pages).
