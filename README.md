# CyberSetu — Digital Cyber Cafe & E-Seva Platform

A commercial-grade, mobile-first web platform for cyber cafes and Indian digital e-Seva centers. Customers can apply for government certificates, upload identity documents, order remote Xerox/prints, pay online or at the counter, and receive digital files from home — with **DPDP Act 2023 zero-retention privacy** enforced by automatic encrypted vault purging.

## Tech Stack

- **Framework:** Next.js 14 (App Router), React 18, TypeScript
- **Styling:** Tailwind CSS, Lucide Icons, Onest typography, WebGL fluid background
- **Database:** Prisma ORM + SQLite (`dev.db` for local/offline setups, PostgreSQL-ready)
- **Security:** `jose` JWT httpOnly sessions, RBAC middleware (`CUSTOMER`, `OPERATOR`, `ADMIN`), AES-256-GCM encrypted document vault, SHA-256 checksums, zero-PII audit ledger
- **Local Hardware Printing:** Standalone zero-dependency Node.js print agent (`print-agent/agent.js`)

## Implemented Modules

- **Phase 1 — Core Auth & Catalog:** Mobile OTP auth, role-based access control, dynamic e-Seva catalog & admin manager.
- **Phase 2 — Orders, Vault & Chat:** Encrypted upload/streaming, watermarked anti-leak document viewer, per-order chat, 48h TTL certificate delivery.
- **Phase 3 — DPDP Purge Engine:** Immediate post-completion input deletion, customer right-to-erasure button, orphan sweeper, zero-PII audit logs.
- **Phase 4 — Remote Xerox & Print Agent:** Live print quote estimator, `/print` order wizard, Admin Print Queue dashboard, and `print-agent/agent.js`.
- **Phase 5 — Payments, Invoices & Notifications:** UPI/Card checkout (live Razorpay or built-in sandbox), counter cash POS, printable receipts (`/orders/[id]/invoice`), Daily CashBook ledger (`/admin/cashbook`), and in-app notification bell.

## Quick Start

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env` and update secrets / shop details.

3. **Initialize database & seed services:**
   ```bash
   npx prisma db push
   npm run prisma:seed
   ```

4. **Start development server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).
