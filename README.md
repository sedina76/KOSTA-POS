# KOSTA POS

KOSTA POS is a Next.js + Prisma point-of-sale and back-office app with:

- Role-aware auth (`admin`, `cashier`)
- HR and inventory management
- Purchase-order receive flow with stock updates
- Cashier checkout and receipt reprint
- Void/refund markers with required reason and audit metadata

## Scripts

- `npm run dev` — start local dev server
- `npm run build` — production build
- `npm run start` — start production server
- `npm run test:integration` — run critical integration tests

## Environment

Create `.env` with at least:

- `DATABASE_URL` (SQLite path)
- `SESSION_SECRET` (required in production)

## Core Production Notes

- Session signing fails fast in production if `SESSION_SECRET` is missing.
- Order totals are computed server-side using cent-safe arithmetic.
- Security/audit events are emitted as structured `[AUDIT]` logs.

## Production Readiness

Use the full checklist in [docs/PRODUCTION_CHECKLIST.md](docs/PRODUCTION_CHECKLIST.md).
