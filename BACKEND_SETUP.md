# Mini Bazaar — Secure Backend Setup Guide (Free Stack)

A frontend-only GitHub Pages `index.html` **cannot** guarantee tamper-proof biometric authentication, server-side device credentials, encrypted biometric template storage, cross-device customer sync, or payment gateway webhook verification.

## Free Open-Source Deployment Steps
1. Create a free PostgreSQL database on **Supabase** or **Neon**.
2. Run [`schema.sql`](./schema.sql) in the SQL Editor (enables Row-Level Security and isolates encrypted biometric attestations).
3. Deploy this `backend/` folder on **Render**, **Railway**, or **Fly.io** (free tier).
4. Copy `.env.example` → environment variables (`SESSION_SECRET`, `BIOMETRIC_ENC_KEY_HEX`, `DATABASE_URL`, `ALLOWED_ORIGIN`, `ADMIN_PASS_HASH`, `PAYMENT_WEBHOOK_SECRET`).
5. Set `window.RG_API_BASE = "https://your-backend-url.onrender.com";` in `index.html` (optional — without it, `index.html` runs honestly in **Local Device Mode**).

## Privacy & Compliance Notes
- Browser-based MediaPipe Face Landmarker liveness helps reduce automated bots & casual spoofing; it is **not** government-certified biometric KYC (Aadhaar/DigiLocker).
- Explicit consent is captured before opening the camera.
- Raw videos and face images are **never** stored or exposed in the Owner Dashboard.
- Customers can delete their biometric attestations and device bindings via `DELETE /api/customer/me`.
