# Travel Rwanda — Transport Services
**Premium Ground Transport, Car Rental & Booking Enquiry Platform**

> “Arrive with confidence. Travel in comfort.”

Built with **Next.js 16 (App Router + Turbopack)**, **React 19**, **TypeScript**, **Tailwind CSS v4**, **Firebase Firestore**, and **Firebase Authentication** (with automatic local JSON fallback for offline development).

---

## Key Features

1. **Bilingual Public Experience (`EN` / `FR`)**:
   - Automatic locale negotiation via `src/proxy.ts` (`?lang=`, `/en`, `/fr`, and `trw_locale` cookie).
   - Fleet catalog (`/fleet`, `/vehicles`), service showcase (`/services`), airport transfers (`/airport-transfers`), and weddings/events (`/events`).
2. **Structured Booking & Contact Flows**:
   - `/plan-your-journey` booking wizard with Zod validation, UUID idempotency, honeypot spam protection, IP rate limiting, non-sequential reference codes (`TRW-YYYYMMDD-XXXX`), and SMTP notifications.
3. **Administrative Operations & Invoicing Portal (`/admin`)**:
   - Protected by **Firebase Authentication** (HTTP-only Firebase session cookies + custom claims / Firestore `admins` allowlist) with HMAC-signed local fallback before credentials are added.
   - Bookings dashboard (Cards, Table, Kanban, Schedule), vehicle/driver assignment, private staff notes, immutable status audit trail, and printable A4 Tax Invoices & Vouchers (`/admin/invoices`).
4. **Firebase Firestore Database Layer**:
   - Unified async repository (`src/lib/repository.ts`) automatically switches from `data/store.json` to **Cloud Firestore** as soon as Firebase Admin credentials are configured in `.env.local`.
   - Includes least-privilege `firestore.rules`, `firestore.indexes.json`, and an idempotent bootstrap script (`scripts/seed-firebase.ts`).

---

## Getting Started

### 1. Install & Run Locally
```bash
npm install
npm run dev
```
Visit `http://localhost:3000` in your browser.

### 2. Configure Firebase (Database & Admin Auth)
Copy `.env.example` to `.env.local` and fill in your Firebase Web SDK (`NEXT_PUBLIC_FIREBASE_*`) and Firebase Admin SDK (`FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` or `FIREBASE_SERVICE_ACCOUNT_KEY`) credentials.

Then seed Firestore collections and create your initial Firebase Auth admin user:
```bash
# Seed catalog (settings, categories, services, vehicles) + create admin account
npm run firebase:seed

# Or also migrate existing local data/store.json enquiries & invoices:
npm run firebase:seed -- --migrate-local
```

Deploy security rules & indexes from the repo root using the Firebase CLI:
```bash
firebase deploy --only firestore:rules,firestore:indexes
```

### 3. Verification & Checks
```bash
# TypeScript type check
npx tsc --noEmit

# ESLint check
npm run lint

# Automated backend verification suite
npm test

# Production build
npm run build
```
