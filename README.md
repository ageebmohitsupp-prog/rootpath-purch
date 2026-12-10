# Rootpath · روت باث

منصة مشتريات B2B للشركات في السعودية: كتالوج، سلة، حد ائتماني لكل شركة، موافقات داخلية، فواتير ضريبية متوافقة مع ZATCA (المرحلة الأولى) مع QR، كشف حساب مدين/دائن، ودفع إلكتروني (Moyasar) أو تحويل بنكي مع رفع إيصال واعتماد من الأدمن.

B2B procurement platform for Saudi companies: catalog, cart, per-company credit limits, internal approvals, ZATCA Phase-1 tax invoices with QR, debit/credit account statements, and online (Moyasar) or bank-transfer payments with receipt upload and admin approval.

---

## Stack

| Layer | Choice | Why |
|---|---|---|
| Framework | SvelteKit 3 + Svelte 5 (adapter-node) | Server-rendered HTML, tiny client JS, forms work without JavaScript |
| Database | PostgreSQL 16 + Drizzle ORM | Transactions, row locks, CHECK constraints, append-only triggers |
| Validation | Zod 4 | Every form and webhook is parsed before it reaches a service |
| Passwords | argon2id (`@node-rs/argon2`) | Current OWASP recommendation |
| Fonts | Self-hosted Cairo (Arabic) + Inter (Latin), woff2 | No third-party requests; ~79 KB, cached forever |

**Page weight (homepage, production build):** ~9 KB HTML (gzip) + ~45 KB JS + ~5 KB CSS (brotli) + fonts once.

## Project layout

```
src/
  lib/
    server/
      auth/         sessions, password hashing, route guards (RBAC)
      security/     rate limiter, audit log, hashing helpers
      services/     business logic: orders, credit, invoices, payments, statements…
      zatca/        TLV QR payload + invoice hash chain
      payments/     Moyasar gateway client
      storage/      receipt upload storage (outside the web root)
      db/           Drizzle schema + connection pool
      config.ts     validated environment variables
      validation.ts shared Zod field rules
    shared/         code used by server and browser: money, dates, roles, labels
    components/     UI components
  routes/
    (marketing)/    public homepage + account request form
    login/ logout/
    portal/         company users: dashboard, catalog, cart, orders, invoices, pay, statement
    admin/          Rootpath staff: payments review, account requests, companies, products, orders, audit log
    api/payments/moyasar/webhook
    healthz/        health check (checks the database)
drizzle/            SQL migrations (0001 adds sequences, CHECKs, append-only triggers)
scripts/            migrate.ts, seed.ts
tests/              unit tests (vitest)
```

## Local development

```bash
cp .env.example .env            # then edit DATABASE_URL etc.
npm install
npm run db:migrate
SEED_ADMIN_EMAIL=admin@rootpath.sa SEED_ADMIN_PASSWORD='choose-a-strong-one' npm run db:seed -- --demo
npm run dev                     # http://localhost:5173
```

`--demo` adds a demo company ("شركة النخبة للمقاولات") with a buyer and a finance user:
`buyer@demo.rootpath.sa` / `finance@demo.rootpath.sa`, password `Rootpath-Demo-2026`. **Never run `--demo` in production.**

Other commands: `npm test` (unit tests), `npm run check` (types), `npm run build`, `npm start`.

## Roles

| Role | Can do |
|---|---|
| `company_buyer` | Browse, cart, place orders (above the approval threshold → pending approval) |
| `company_finance` | + approve orders, pay invoices, statements |
| `company_admin` | + everything for the company |
| `platform_finance` | Review bank transfers, view companies and invoices |
| `platform_admin` | Everything: companies, credit limits, users, products, orders, audit log |

The full permission map is in `src/lib/shared/roles.ts`.

## Security

- **Sessions:** a random 256-bit token is stored in an `HttpOnly`, `Secure`, `SameSite=Lax` cookie named `__Host-`; the database keeps only its SHA-256. Sessions end after 8 hours idle (sliding) or 7 days total.
- **Login:** argon2id hashing, a per-IP rate limit, a per-account lockout (5 failures → 15 minutes, stored in the database), and equal timing for unknown emails.
- **Authorization:** guards on every load and action. Every company query is scoped by `companyId`, which blocks IDOR.
- **CSRF:** SvelteKit's origin check on every form POST, plus `SameSite` cookies.
- **XSS:** Svelte escapes all output, and a strict nonce-based CSP allows no inline scripts and no third-party origins.
- **SQL injection:** only parameterised queries (Drizzle + postgres.js).
- **Headers:** HSTS (production), `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, COOP/CORP.
- **Financial integrity:**
  - Money is stored as integer halalas.
  - DB `CHECK` constraints guard the amounts.
  - Credit changes run in transactions with `SELECT … FOR UPDATE` on the company row.
  - Invoice numbers come from DB sequences.
  - A ZATCA-style invoice hash chain makes tampering evident.
- **Audit log:** every financial and admin action is recorded with user, IP and details. `audit_logs` and `ledger_entries` are **append-only**, enforced by database triggers, so even the app cannot edit or delete them.
- **Product photos:** admins upload JPG/PNG/WebP (≤8 MB, checked by magic bytes and a pixel limit). Each photo is re-encoded by `sharp` into 400 px and 800 px WebP (which strips EXIF/GPS) and served from `/media/products/` with year-long caching.
- **Uploads:** receipts are checked by magic bytes (PDF/PNG/JPEG/WebP, ≤10 MB) and stored outside the web root under random names. They are served only to staff, with a sandbox CSP.
- **Payments:** the payment status is always re-fetched from Moyasar's API (webhook bodies are never trusted). The webhook secret is checked with a constant-time compare, and completion is idempotent.

## Availability & deployment

```bash
cp .env.example .env    # fill in real values + POSTGRES_PASSWORD
docker compose up -d --build
```

`docker-compose.yml` runs PostgreSQL (with a health check), a one-off `migrate` job, and the web app (`restart: unless-stopped`, Docker `HEALTHCHECK` on `/healthz`). The app listens on `127.0.0.1:3000`. Put a TLS reverse proxy in front of it (Caddy, Nginx or Cloudflare) that:

- sets `X-Forwarded-For` and `X-Forwarded-Proto` (already wired through `ADDRESS_HEADER`, `XFF_DEPTH` and `PROTOCOL_HEADER`, which the rate limiter and audit log need),
- compresses HTML with gzip/brotli (static assets are already precompressed),
- ideally adds volumetric/DDoS protection (e.g. Cloudflare).

Checklist:
- [ ] `ORIGIN` = the exact public `https://` URL (CSRF checks depend on it)
- [ ] Daily `pg_dump` backups, stored off the server, with a tested restore
- [ ] Back up the `receipt-uploads` volume (receipts and product photos)
- [ ] Submit `https://<domain>/sitemap.xml` in Google Search Console
- [ ] Run migrations on every deploy (the `migrate` service does this)
- [ ] Monitor `/healthz` with an uptime checker
- [ ] To scale beyond one instance, move the in-memory rate limiter to Redis (login lockout is already in the database)

## Before going live: replace these placeholders

- Seller identity on invoices: `SELLER_LEGAL_NAME`, `SELLER_VAT_NUMBER`, `SELLER_COMMERCIAL_REGISTRATION`, `SELLER_ADDRESS`
- Bank details for transfers: `BANK_NAME`, `BANK_ACCOUNT_HOLDER`, `BANK_IBAN`
- Moyasar keys: `MOYASAR_SECRET_KEY`, `MOYASAR_WEBHOOK_SECRET` (webhook URL: `https://<domain>/api/payments/moyasar/webhook`)
- Contact details and "about" figures in `src/lib/content/landingContent.ts`
- CEO name, title, photo (`photoUrl`) and message, plus the `[—]` blanks in the privacy policy and terms, in `src/lib/content/companyPages.ts`. **Have the privacy policy and terms reviewed by a lawyer before launch.**
- Product catalog and prices (via the admin panel, or edit `scripts/seed.ts`)

## ZATCA note

Implemented: Phase 1 (generation). That covers simplified/standard tax invoice content, the TLV QR (tags 1–5), invoice UUID, ICV counter and PIH hash chain.

**Not yet implemented: Phase 2 (integration).** That needs UBL 2.1 XML, a cryptographic stamp with your CSID, and reporting/clearance through the Fatoora API. It requires your own ZATCA onboarding (OTP from the Fatoora portal → CSID). The data it needs is already stored on each invoice.
