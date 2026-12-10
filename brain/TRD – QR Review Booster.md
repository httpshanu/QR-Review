# TRD – QR Review Booster

**Product:** QR-based Google Review SaaS for local shops **Document:** Technical Requirements Document (TRD) v1.0 (Draft) **Date:** 18 Nov 2026 | **Reference:** PRD – QR Review Booster (Shop Review SaaS)

---

## 1. Purpose & Scope

Ye document PRD ke har requirement ko technical implementation me convert karta hai: architecture, tech stack, database schema, API design, subscription/QR/AI/notification logic, security, deployment aur testing. MVP (v1.0) scope yahan detail me hai; v1.1/v2 ke points alag mark hain.

## 2. Tech Stack (Final Decisions)

| Layer | Choice | Reason |
| --- | --- | --- |
| Frontend + Backend | **Next.js 14+ (App Router) + TypeScript** | Ek hi codebase me customer page, owner dashboard, admin panel aur API routes; SSR se fast mobile load |
| Styling | Tailwind CSS + shadcn/ui | Fast UI, mobile-first |
| Database | **PostgreSQL** (Supabase ya Neon) | Relational data, date/time queries, transactions |
| ORM | Prisma (ya Drizzle) | Type-safe schema + migrations |
| AI | **Claude API** (Anthropic), server-side only | Review + reply generation; model: `claude-haiku-5-5` (low cost, fast) |
| QR generation | `qrcode` (npm) | SVG/PNG, error correction level H |
| Admin auth | NextAuth/Auth.js (credentials) + bcrypt, optional TOTP 2FA | Simple secure login |
| Owner auth | Phone OTP (MSG91 / Firebase Auth) + JWT session cookie | Owner ke paas password yaad rakhne ki zarurat nahi |
| Email | Resend (ya SendGrid/SES) | Expiry alerts |
| WhatsApp/SMS (v1.1) | WhatsApp Business Cloud API / MSG91 | Phone number already collected |
| Jobs/Cron | Vercel Cron (ya node-cron on VPS) | Daily alerts + expiry sweep |
| Rate limiting | Upstash Redis (`@upstash/ratelimit`) | IP/slug based limits |
| Hosting | Vercel (app) + Supabase/Neon (DB) + Cloudflare (DNS/CDN) | Quick deploy, auto HTTPS |
| Monitoring | Sentry + Vercel Analytics + UptimeRobot | Errors, uptime (QR print ho chuka hota hai, downtime costly) |

## 3. System Architecture

```
Customer (Mobile Browser)         Owner / Admin (Browser)
        |                                  |
        v                                  v
  Cloudflare CDN / DNS  ------------>  Next.js App (Vercel)
                                       |-- /r/[slug]        (public review page)
                                       |-- /owner/*         (owner dashboard)
                                       |-- /admin/*         (admin panel)
                                       |-- /api/*           (route handlers)
                                       |
        +------------------+-----------+------------+-----------------+
        |                  |                        |                 |
        v                  v                        v                 v
  PostgreSQL        Upstash Redis            Claude API        Email / WhatsApp
  (Supabase)     (rate limit + cache)     (review + reply)       (Resend / Meta)
        ^
        |
  Vercel Cron  --->  /api/cron/daily  (expiry sweep + alerts)
```

**Key design principle:** QR sirf ek static URL (`/r/<slug>`) encode karta hai. Subscription status har request par DB se check hota hai, isliye expire/renew par QR badalne ki zarurat nahi.

## 4. Module Breakdown

| Module | Responsibility |
| --- | --- |
| `auth` | Admin login, owner OTP login, session/JWT, role guard (admin/owner) |
| `shops` | Shop CRUD, slug generation, Google link validation |
| `subscriptions` | Plan activation, renewal, expiry calculation, history |
| `qr` | QR/PNG/SVG/PDF poster generation |
| `public-review` | Customer page, status check, scan logging |
| `ai` | Prompt builder, Claude API call, guardrails, fallback templates, reply generation |
| `reviews` | Generated review records, owner review list |
| `notifications` | Alert scheduling, dedupe, email/WhatsApp senders |
| `cron` | Daily jobs (expiry sweep, 7d/1d alerts, admin digest) |
| `analytics` | Scans, ratings, copy-click events |

## 5. Database Schema (PostgreSQL)

```sql
-- Enums
CREATE TYPE shop_status AS ENUM ('active','disabled');
CREATE TYPE sub_status  AS ENUM ('active','expired','cancelled');
CREATE TYPE notif_type  AS ENUM ('expiry_7d','expiry_1d','expired');
CREATE TYPE recipient   AS ENUM ('owner','admin');

CREATE TABLE admins (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email         TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  totp_secret   TEXT,
  created_at    TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE shops (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug               TEXT UNIQUE NOT NULL,          -- immutable, 8-char random
  name               TEXT NOT NULL,
  business_type      TEXT NOT NULL,
  city               TEXT,
  owner_name         TEXT,
  owner_phone        TEXT NOT NULL,                  -- E.164 (+91...)
  owner_email        TEXT,
  google_review_link TEXT NOT NULL,
  default_language   TEXT DEFAULT 'hinglish',        -- hindi|english|hinglish
  logo_url           TEXT,
  status             shop_status DEFAULT 'active',
  created_at         TIMESTAMPTZ DEFAULT now(),
  updated_at         TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE subscriptions (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id     UUID REFERENCES shops(id) ON DELETE RESTRICT,
  plan_months SMALLINT CHECK (plan_months IN (1,3,6,12)),
  start_at    TIMESTAMPTZ NOT NULL,
  end_at      TIMESTAMPTZ NOT NULL,                  -- 23:59:59 IST of expiry day
  amount      NUMERIC(10,2),
  status      sub_status DEFAULT 'active',
  created_by  UUID REFERENCES admins(id),
  created_at  TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX idx_sub_shop_end ON subscriptions(shop_id, end_at DESC);

CREATE TABLE owners (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id    UUID UNIQUE REFERENCES shops(id),
  phone      TEXT UNIQUE NOT NULL,
  email      TEXT,
  last_login TIMESTAMPTZ
);

CREATE TABLE reviews (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id        UUID REFERENCES shops(id),
  rating         SMALLINT CHECK (rating BETWEEN 1 AND 5),
  generated_text TEXT NOT NULL,
  final_text     TEXT,                               -- customer edit ke baad (copy time par)
  language       TEXT,
  ai_reply       TEXT,                               -- owner ke liye reply draft
  session_id     TEXT,
  ip_hash        TEXT,
  copied_at      TIMESTAMPTZ,
  created_at     TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX idx_reviews_shop_created ON reviews(shop_id, created_at DESC);

CREATE TABLE scans (
  id         BIGSERIAL PRIMARY KEY,
  shop_id    UUID REFERENCES shops(id),
  ip_hash    TEXT,
  user_agent TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX idx_scans_shop_created ON scans(shop_id, created_at DESC);

CREATE TABLE notifications (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id         UUID REFERENCES shops(id),
  subscription_id UUID REFERENCES subscriptions(id),
  type            notif_type NOT NULL,
  recipient       recipient NOT NULL,
  channel         TEXT NOT NULL,                     -- email|whatsapp|sms
  status          TEXT DEFAULT 'pending',            -- pending|sent|failed
  sent_at         TIMESTAMPTZ,
  created_at      TIMESTAMPTZ DEFAULT now(),
  UNIQUE (subscription_id, type, recipient, channel) -- duplicate alert roakta hai
);

CREATE TABLE activity_log (
  id         BIGSERIAL PRIMARY KEY,
  admin_id   UUID REFERENCES admins(id),
  action     TEXT NOT NULL,
  entity     TEXT,
  entity_id  UUID,
  meta       JSONB,
  created_at TIMESTAMPTZ DEFAULT now()
);
```

**Notes:**

- `slug` par `UNIQUE` constraint aur app level par update block (immutable).
- Shop delete nahi hota, sirf `status = 'disabled'` (slug kabhi reuse nahi).
- `notifications` ki UNIQUE key se duplicate alert DB level par hi rok diya jata hai.
- Naya subscription renew hone par naya `subscription_id` banta hai, isliye alerts automatic reset ho jate hain (N-06).

## 6. Core Logic

### 6.1 Slug & QR

- Slug: 8-char random, alphabet `a-z0-9` (ambiguous chars `0,o,1,l` hata do), `nanoid(8)`; collision par retry.
- QR content: `https://<domain>/r/<slug>` (static). Koi subscription ya date info QR me nahi.
- Generation: server-side `qrcode.toBuffer(url, { errorCorrectionLevel: 'H', width: 1024, margin: 2 })` aur SVG.
- Print poster: HTML template (shop naam + QR + "Scan karke review dein") → PDF (`@react-pdf/renderer` ya Puppeteer).
- Slug immutable: DB trigger ya Prisma middleware se `UPDATE shops SET slug` block.

### 6.2 Subscription Status (Real-time)

```ts
// Active subscription = latest end_at wali row
function getShopAccess(shop, now = new Date()) {
  if (shop.status === 'disabled') return 'DISABLED';
  const sub = latestSubscription(shop.id);          // ORDER BY end_at DESC LIMIT 1
  if (!sub) return 'EXPIRED';
  return now <= sub.end_at ? 'ACTIVE' : 'EXPIRED';
}
```

- Har `/r/[slug]` request par ye check hota hai (S-04), cron par depend nahi.
- Cache: slug → `{status, shopName, ...}` Redis me max 60 sec TTL. Renew/disable par cache key turant delete (invalidate), taaki renew ke baad QR instantly chale.

### 6.3 Expiry Date Calculation

```ts
import { addMonths, endOfDay } from 'date-fns';
import { toZonedTime, fromZonedTime } from 'date-fns-tz';

const TZ = 'Asia/Kolkata';
function calcEnd(startUtc: Date, months: 1|3|6|12) {
  const startIst = toZonedTime(startUtc, TZ);
  return fromZonedTime(endOfDay(addMonths(startIst, months)), TZ);
}
```

- Renewal rule (S-06): agar current subscription abhi active hai, naya `start_at = old.end_at + 1 sec` (default); warna `start_at = now`. Admin override option de sakta hai.
- Sab timestamps DB me UTC, display aur calculation IST.

### 6.4 AI Review Generation

**Flow:** Star select → `POST /api/public/review/generate` → status check → rate limit → Claude call → save `reviews` row → text return.

**System prompt (outline):**

```
Tum ek real customer ke liye Google review draft likh rahe ho.
Business: {name} ({business_type}), City: {city}
Rating: {rating}/5, Language: {language}
Rules:
- 2 se 4 chhoti lines, natural aur human tone, emoji maximum 1
- Rating ke tone ke hisaab se: 5=khush, 4=achha, 3=balanced, 1-2=honest aur constructive
- Sirf generic experience likho. Koi fake specific claim nahi (staff ke naam, price, offer, dates)
- Koi gaali, hateful ya competitor mention nahi, koi promotion/spam nahi
- Har baar alag wording; ye variation seed use karo: {random_seed}
- Sirf review text return karo, koi preface ya quotes nahi
```

- Business-type hints (config JSON): restaurant → \[khana, service, ambience\]; salon → \[haircut, staff, hygiene\]; clinic → \[doctor ka behaviour, wait time, saaf-safai\]; kirana/mobile shop/etc. ke apne hints.
- API params: `max_tokens: 200`, `temperature: ~0.9` (variation ke liye).
- Guardrails: output ko post-process karo (max length, banned-words list, URL/phone number strip); fail hone par ek retry, phir template fallback.
- **Fallback templates:** rating × business\_type ke 5–10 variants, random select.
- **Owner reply draft (AI-09):** dusri call (ya owner dashboard me on-demand): input review text + rating → polite 2–3 line reply. Low rating par service-recovery tone. Generate ho kar `reviews.ai_reply` me save.
- Cost control: Haiku-class model, 200 token cap, rate limit (neeche), expired shop par zero AI call.
- API key sirf server env me, frontend me kabhi nahi.

### 6.5 Copy & Post on Google

```ts
async function copyAndPost(text: string, link: string) {
  try { await navigator.clipboard.writeText(text); toast('Review copy ho gaya, Google par paste karein'); }
  catch { showManualCopyFallback(text); }          // textarea select + long-press copy
  window.open(link, '_blank', 'noopener');         // click handler ke andar hi (popup blocker avoid)
  fetch('/api/public/review/copied', { method: 'POST', body: JSON.stringify({ reviewId, finalText: text }) });
}
```

- `window.open` user click ke synchronous flow me hi call karo, warna mobile browsers popup block kar dete hain.
- Google link format: `https://search.google.com/local/writereview?placeid=<PLACE_ID>` (ya admin ka diya short link). Admin panel me validation: allowed hosts `google.com`, `g.page`, `maps.app.goo.gl`, `goo.gl`.
- Agar link `maps.app.goo.gl` jaisa short link ho to HEAD request se redirect resolve karke check kar sakte hain (optional).

### 6.6 Notifications & Cron

**Schedule:** `0 9 * * *` IST (Vercel Cron UTC me `30 3 * * *`) → `GET /api/cron/daily` (secret header se protected).

```
1. Expiry sweep: UPDATE subscriptions SET status='expired' WHERE end_at < now() AND status='active'
2. 7-day alerts: subscriptions jinka end_at (IST date) = today + 7 days
3. 1-day alerts:  end_at (IST date) = today + 1 day
4. Expired notice: abhi expire hue (kal end_at)
5. Har alert: owner + admin ke liye notification row INSERT ... ON CONFLICT DO NOTHING → sirf nayi rows send karo
6. Admin daily digest: aaj/kal expire hone wali shops ki list (P1)
```

- Dedupe: `UNIQUE(subscription_id, type, recipient, channel)`.
- Retry: failed notifications agle din phir try (max 3 attempts), admin dashboard me failure dikhe.
- Edge: agar kisi subscription ki duration 1 month hai aur 7-day alert se pehle hi shuru hua, to bhi `expiry_7d` jayega jab date match kare (cron skip hone par bhi catch-up: `end_at BETWEEN today AND today+7` aur row exist nahi).
- Idempotent cron: do baar chalne par bhi duplicate nahi.

## 7. API Design

Base: `/api`. JSON, UTC ISO timestamps, errors `{ error: { code, message } }`.

### 7.1 Public (No Auth)

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/r/[slug]` (page) | Status check; ACTIVE → rating UI, EXPIRED/DISABLED → "Subscription Expired"/"Unavailable" page; scan log |
| POST | `/api/public/review/generate` | Body: `{slug, rating, sessionId, regen?}` → `{reviewId, text}`; status + rate limit check |
| POST | `/api/public/review/copied` | Body: `{reviewId, finalText}` → `copied_at` set |

### 7.2 Admin (Role: admin)

| Method | Endpoint | Description |
| --- | --- | --- |
| POST | `/api/admin/login` | Email + password (+TOTP) |
| GET | `/api/admin/shops?status=&q=&page=` | List (Active / Expiring ≤7d / Expired), search |
| POST | `/api/admin/shops` | Create shop + slug + owner + QR |
| PATCH | `/api/admin/shops/:id` | Edit (slug read-only) / disable |
| POST | `/api/admin/shops/:id/subscriptions` | Activate/renew: `{planMonths, startMode, amount}` |
| GET | `/api/admin/shops/:id/subscriptions` | History |
| GET | `/api/admin/shops/:id/qr?format=png\|svg\|pdf` | QR/poster download |
| GET | `/api/admin/shops/:id/stats` | Scans, reviews, avg rating |
| POST | `/api/admin/shops/:id/resend-alert` | Manual alert (P2) |
| GET | `/api/admin/activity` | Activity log |

### 7.3 Owner (Role: owner)

| Method | Endpoint | Description |
| --- | --- | --- |
| POST | `/api/owner/otp/send` | Phone OTP bhejo (rate limited) |
| POST | `/api/owner/otp/verify` | OTP verify → session cookie |
| GET | `/api/owner/me` | Shop + subscription (expiry date, days left, status) |
| GET | `/api/owner/qr?format=` | Apna QR download |
| GET | `/api/owner/reviews?rating=&from=&to=&page=` | Reviews + AI replies |
| POST | `/api/owner/reviews/:id/reply` | AI reply (re)generate |
| GET | `/api/owner/summary` | Scans, reviews, avg rating |

### 7.4 Cron

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/api/cron/daily` | `Authorization: Bearer CRON_SECRET` required |

**Days left calculation:** `ceil((end_at - now) / 1 day)` IST date ke hisaab se; negative ho to "Expired".

## 8. Security

| Area | Requirement |
| --- | --- |
| Transport | HTTPS only, HSTS, secure cookies (`HttpOnly`, `Secure`, `SameSite=Lax`) |
| Admin auth | bcrypt (cost 12), login rate limit (5/10 min), optional TOTP 2FA, session expiry |
| Owner OTP | 6-digit, 5 min validity, max 3 attempts, resend cooldown 60s, per-phone + per-IP limit (SMS bombing roakne ke liye) |
| Authorization | Owner sirf apni `shop_id` ka data dekhe (har query me shop scope), admin routes middleware guarded |
| Public API abuse | Rate limit: `generate` 10/min/IP aur 5/session; per-slug daily cap (e.g. 500 AI calls) |
| Secrets | Claude API key, DB URL, OTP/email keys sirf server env me; `CRON_SECRET` se cron endpoint protected |
| Input validation | Zod schemas har endpoint par; Google link URL allow-list; SQL injection se bachne ke liye ORM parameterised queries |
| XSS | AI output ko text ki tarah render karo (no `dangerouslySetInnerHTML`) |
| Privacy | IP sirf SHA-256 + salt hash me; customer ka koi personal data collect nahi |
| QR slug | Non-guessable random slug (enumeration attack mushkil) |
| Backups | Daily automated DB backup + PITR; slug↔shop mapping loss = permanent QR toot jayega, isliye restore drill har quarter |

## 9. Non-Functional Targets

| Metric | Target | How |
| --- | --- | --- |
| Customer page load | < 2s on 4G | SSR + minimal JS, Redis cache, CDN, small page weight |
| AI response (p95) | < 4s | Haiku-class model, 200-token cap, loading skeleton |
| Uptime | ≥ 99.5% | Vercel + managed DB, UptimeRobot alerts |
| Scale (v1) | 500 shops, 50k scans/month | Indexes on `shop_id, created_at`; 10x scale ke liye read replica/partitioning later |
| Timezone | IST for expiry/alerts | Store UTC, compute IST |
| Accessibility | Large tap targets, readable fonts, Hindi font support (Noto Sans Devanagari) | Mobile-first design |

## 10. Project Structure

```
/app
  /r/[slug]/page.tsx            # public review page
  /admin/(shops|new|[id])/...   # admin panel
  /owner/(dashboard|reviews)/   # owner dashboard
  /api/public|admin|owner|cron/ # route handlers
/lib
  db.ts  auth.ts  qr.ts  ai.ts  subscription.ts  notify.ts  ratelimit.ts  time.ts
/prisma/schema.prisma
/emails/                         # email templates (7d, 1d, expired)
/config/business-types.json      # AI hints + fallback templates
/tests/  (unit, integration, e2e)
```

## 11. Environment Variables

```
DATABASE_URL, DIRECT_URL
NEXTAUTH_SECRET, NEXT_PUBLIC_APP_URL
ANTHROPIC_API_KEY
UPSTASH_REDIS_REST_URL, UPSTASH_REDIS_REST_TOKEN
RESEND_API_KEY, EMAIL_FROM, ADMIN_ALERT_EMAIL
MSG91_AUTH_KEY (ya Firebase keys), OTP_TEMPLATE_ID
WHATSAPP_TOKEN, WHATSAPP_PHONE_ID      # v1.1
CRON_SECRET, IP_HASH_SALT
SENTRY_DSN
```

## 12. Deployment & DevOps

- **Environments:** `dev` (local), `staging` (Vercel preview + test DB), `prod`.
- **CI/CD:** GitHub Actions → lint, typecheck, tests → Vercel deploy; Prisma migrations `prisma migrate deploy` release ke saath.
- **Domain:** ek stable domain (ya short domain) jo kabhi na badle, kyunki QR print ho jata hai. Domain renewal auto-renew + multi-year par rakhein.
- **Redirect safety:** agar kabhi domain badalna pade, purane domain par `/r/*` permanent 301 redirect rakhna zaroori.
- **Monitoring:** Sentry (errors), cron success log, alert agar `/api/cron/daily` fail ho, Uptime check `/r/<test-slug>` par.
- **Backups:** Supabase/Neon PITR on; weekly export separate storage me.

## 13. Testing Strategy

| Type | Coverage |
| --- | --- |
| Unit | `calcEnd` (month-end cases: 31 Jan + 1 month, leap year), `getShopAccess`, renew start-date logic, slug generator, AI output sanitizer |
| Integration | Admin create shop → slug immutable; subscription renew → same slug ACTIVE; expired → no AI call; cron dedupe (2 baar run = 1 alert) |
| E2E (Playwright) | Scan URL → star → text → copy → Google tab open; expired page; owner login & dashboard |
| Load | k6: 200 concurrent scans, 50 concurrent AI calls |
| Security | Rate limit tests, owner cross-shop access (IDOR) test, OTP brute-force test |
| Manual | Android Chrome, iOS Safari, low-end phones; clipboard + popup behaviour |

## 14. Implementation Plan (MVP \~5–6 weeks)

| Week | Deliverables |
| --- | --- |
| 1 | Repo setup, DB schema + migrations, admin auth, shop CRUD, slug + QR generation |
| 2 | Subscription engine (activate/renew/expiry), admin shop list + filters, activity log |
| 3 | Public review page, status gating, Claude integration, guardrails, fallback, rate limits |
| 4 | Copy & Post flow, owner OTP login, owner dashboard (QR, expiry, reviews, AI reply) |
| 5 | Cron + email alerts (7d/1d/expired), admin digest, QR poster PDF |
| 6 | Testing, security pass, staging UAT, production deploy, backups & monitoring |

## 15. Technical Risks & Mitigations

| Risk | Impact | Mitigation |
| --- | --- | --- |
| Google review policy (fake/gated reviews) | Reviews remove ho sakte hain, brand risk | Har rating ko same Google link, editable draft, auto-post nahi, wording variation |
| AI reviews ek jaise lage | Google filter | Seed-based variation, business hints, customer edit |
| Google review link galat/badla | Customer flow toot | Link validation, owner dashboard warning, admin re-check |
| Cron fail → alert miss | Renewal miss | Catch-up query, failure alerts, real-time status check (cron par QR gating depend nahi) |
| AI API cost/abuse | Bill badhe | Rate limits, per-slug cap, Haiku-class model, expired par zero calls |
| Domain/DB loss | Permanent QR toot | Multi-year domain, PITR backups, restore drills |
| SMS/OTP abuse | Extra cost | Per-phone/IP limits, cooldown |
| Google reviews ka actual post track nahi hota | Dashboard count mismatch | "Reviews" = platform par generate/copy hue; Business Profile API v2 me |

## 16. Open Technical Decisions

1. Hosting: Vercel + Supabase (fast start) ya VPS (low fixed cost, zyada ops)?
2. OTP provider: MSG91 (India DLT-compliant SMS) ya Firebase Auth?
3. Alerts v1: sirf email ya WhatsApp bhi (Meta template approval time lagta hai)?
4. Pricing/payment: v1 manual activation; Razorpay integration kab?
5. Google Business Profile API integration (real reviews sync) v2 me chahiye ya nahi?
