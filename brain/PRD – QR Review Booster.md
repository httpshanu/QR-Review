# PRD – QR Review Booster

**Product:** QR-based Google Review SaaS for local shops (working name: *QR Review Booster*) **Version:** 1.0 (Draft) | **Date:** 18 Nov 2026 **Language:** Hinglish (internal doc)

---

## 1. Overview

QR Review Booster ek SaaS platform hai jisme har shop/business ko ek **permanent QR code + short link** milta hai. Customer QR scan karta hai, star rating (1–5) deta hai, AI us business ke hisaab se ek ready-made review text bana deta hai, aur ek click me text copy hokar Google review page khul jata hai. Shop owner ko dashboard milta hai jisme QR, subscription status aur reviews dikhte hain. Admin (hum) saari shops aur subscriptions manage karte hain.

**One-line pitch:** "Scan karo, star do, review ready – Google pe post karo 10 second me."

## 2. Problem Statement

- Local shops ko Google reviews chahiye (local ranking + trust), lekin customers review likhne me aalas karte hain ya samajh nahi paate kya likhein.
- Shop owners ke paas review collect karne ka simple, trackable system nahi hai.
- Humare liye ek recurring-revenue model chahiye: subscription-based, shop-wise control.

## 3. Goals & Non-Goals

### Goals

1. Customer ke liye review process 3 tap/10 second me complete ho.
2. Har shop ka QR/link **permanent** ho (kabhi change na ho, print karne ke baad bhi).
3. Admin se easily shops add karna, subscription dena, renew karna.
4. Subscription expiry par automatic QR band, renew par wahi QR automatically chalu.
5. Owner aur admin dono ko expiry se pehle automatic alert.

### Non-Goals (v1)

- Google Business Profile se direct auto-post (Google API ke bina possible nahi; customer khud post karega).
- Multi-language review generation (v1 me Hindi/English/Hinglish ka basic support, full multi-language v2).
- Online payment gateway (v1 me admin manually subscription activate karega; Razorpay v2).
- Mobile app (v1 web only, responsive).

## 4. User Roles

| Role | Kaun | Kya karta hai |
| --- | --- | --- |
| **Super Admin** | Hum (company team) | Shops add/edit, subscription set/renew, sab reviews aur alerts dekhna |
| **Shop Owner** | Client shop ka malik | Apna dashboard, QR download, expiry dekhna, reviews dekhna |
| **Customer** | Shop ka visitor | QR scan, rating, review text copy, Google par post (login nahi chahiye) |

## 5. Core User Flows

### 5.1 Customer Flow

1. Customer shop ka QR scan karta hai → `https://<domain>/r/<shop_slug>` khulta hai.
2. Page par shop ka naam/logo + 5 star selector dikhta hai.
3. Customer star select karta hai → AI review text generate hota hai (loading 2–4 sec).
4. Review text editable box me dikhta hai (customer chahe to edit kar sakta hai) + "Regenerate" option.
5. "Copy & Post on Google" button → text clipboard me copy + Google review page naye tab me khulta hai + toast: "Review copy ho gaya, Google par paste karke post karein."
6. Agar subscription expired: "Subscription Expired" page dikhta hai (rating UI nahi).

### 5.2 Admin Flow

1. Login → Shops list.
2. "Add Shop" → naam, business type, owner phone, Google review link, (optional: owner email, city, logo) → Save.
3. System automatically unique slug + permanent QR generate karta hai.
4. Subscription plan select (1/3/6/12 months) + start date → Activate.
5. Renew: plan select → expiry date extend → QR automatically live.

### 5.3 Shop Owner Flow

1. Login (phone OTP) → Dashboard.
2. QR dekhna/download (PNG + PDF print-ready poster), link copy.
3. Subscription status, expiry date, bache hue din dekhna.
4. Reviews list + AI replies dekhna.

## 6. Functional Requirements

### 6.1 Admin Panel

| ID | Requirement | Priority |
| --- | --- | --- |
| A-01 | Admin secure login (email + password, 2FA optional) | P0 |
| A-02 | Shop add: naam, business type (dropdown + custom), owner phone, Google review link, owner email (optional), city, logo | P0 |
| A-03 | Google review link validation (valid URL, `google.com` / `g.page` / `maps.app.goo.gl` domain check) | P0 |
| A-04 | Shop edit / disable (soft delete, QR slug kabhi delete nahi hoga) | P0 |
| A-05 | Subscription assign: 1 / 3 / 6 / 12 months, start date, auto-calculate expiry | P0 |
| A-06 | Renew / extend subscription (expiry ke baad bhi renew possible; naya period aaj se ya purani expiry se, admin choose kare) | P0 |
| A-07 | Shops list with filters: Active / Expiring soon (≤7 din) / Expired, search by naam/phone | P0 |
| A-08 | Shop-wise reviews/scan stats dekhna | P1 |
| A-09 | Owner account auto-create (phone se) + login credentials/OTP access | P0 |
| A-10 | Activity log (kisne kab subscription change kiya) | P1 |
| A-11 | Manual alert resend button | P2 |

### 6.2 QR Code & Permanent Link

| ID | Requirement | Priority |
| --- | --- | --- |
| Q-01 | Har shop ko unique, random, non-guessable slug (e.g. `/r/k9x2mq`) jo **kabhi change nahi hoga** | P0 |
| Q-02 | QR **static URL** encode kare (shop slug), koi expiry/subscription info QR me nahi — status server decide karta hai | P0 |
| Q-03 | QR high-error-correction (Level H), PNG (1024px) + SVG + print-ready PDF poster ("Scan karke review dein") | P0 |
| Q-04 | Shop ka Google link/business details baad me edit ho to bhi QR/slug same rahe | P0 |
| Q-05 | Optional custom short domain (e.g. `rvw.in/k9x2mq`) | P2 |

### 6.3 Customer Review Page

| ID | Requirement | Priority |
| --- | --- | --- |
| C-01 | Mobile-first, fast load (<2 sec on 4G), no login | P0 |
| C-02 | Shop naam + logo + 5 star selector | P0 |
| C-03 | Star select hote hi AI review generate (auto) | P0 |
| C-04 | Review editable text box + "Regenerate" (max 3 baar per session) | P0 |
| C-05 | "Copy & Post on Google" button: clipboard copy + Google review link new tab me open | P0 |
| C-06 | Clipboard fail hone par fallback: text select karke "Long-press → Copy" instruction | P0 |
| C-07 | Expired / disabled shop par "Subscription Expired" page, koi rating/AI call nahi | P0 |
| C-08 | Invalid slug par "Page not found" | P0 |
| C-09 | Scan, rating, copy-click events track hon (analytics) | P1 |

### 6.4 AI Review Generation

| ID | Requirement | Priority |
| --- | --- | --- |
| AI-01 | Input: business type, shop naam, city (optional), star rating, language | P0 |
| AI-02 | Output: 2–4 line natural, human-sounding review, rating ke tone ke hisaab se (5★ = enthusiastic, 3★ = balanced, 1–2★ = honest/constructive) | P0 |
| AI-03 | Har baar alag wording (variation) taaki saare reviews copy-paste jaise na lagein | P0 |
| AI-04 | Business-type specific prompts/keywords (restaurant: khana, service, ambience; salon: haircut, staff, hygiene; clinic, kirana, mobile shop, etc.) | P0 |
| AI-05 | Guardrails: koi fake specific claim (naam ke doctor, fake price/offer), abusive/hateful language, competitor mention, ya promotional spam nahi | P0 |
| AI-06 | Language: Hindi / English / Hinglish (shop-level default, admin set kare) | P1 |
| AI-07 | Rate limit per IP/device (abuse aur cost control) | P0 |
| AI-08 | AI failure par fallback template-based review | P1 |
| AI-09 | Owner ke liye **AI reply draft** har review par (professional, polite thank-you ya service-recovery reply) | P0 |

### 6.5 Shop Owner Dashboard

| ID | Requirement | Priority |
| --- | --- | --- |
| O-01 | Login via phone OTP | P0 |
| O-02 | Apna QR (view, PNG/PDF download) + permanent link copy | P0 |
| O-03 | Subscription card: plan, start date, **expiry date**, **bache hue din**, status badge (Active / Expiring / Expired) | P0 |
| O-04 | Reviews list: date, rating, review text, AI reply (copy button) | P0 |
| O-05 | Filters: rating, date range | P1 |
| O-06 | Summary: total scans, total reviews generated, average rating | P1 |
| O-07 | Expired hone par dashboard accessible rahe (renew banner + "Contact admin"), lekin QR page band | P0 |

### 6.6 Subscription Engine

| ID | Requirement | Priority |
| --- | --- | --- |
| S-01 | Plans: 1, 3, 6, 12 months (duration-based; pricing admin configurable) | P0 |
| S-02 | Expiry date = start date + plan duration (calendar months, IST end-of-day 23:59:59) | P0 |
| S-03 | Daily cron job: expired shops ka status `expired` set kare | P0 |
| S-04 | Status check **real-time on every scan** (expiry date vs current time), cron par depend nahi | P0 |
| S-05 | Renew par same slug/QR automatically active, koi naya QR nahi | P0 |
| S-06 | Renew ke time agar subscription abhi active hai to naya period purani expiry ke baad se judta hai (default), admin override kar sakta hai | P1 |
| S-07 | Subscription history table (har activation/renewal ka record) | P0 |

### 6.7 Notifications & Alerts

| ID | Requirement | Priority |
| --- | --- | --- |
| N-01 | Expiry se **7 din pehle** alert → Owner + Admin | P0 |
| N-02 | Expiry se **1 din pehle** alert → Owner + Admin | P0 |
| N-03 | Expiry hone par "Subscription expired" notice → Owner + Admin | P1 |
| N-04 | Channels: Email (v1), WhatsApp/SMS (v1.1 – phone number already collected) | P0 / P1 |
| N-05 | Alerts duplicate na jayein (har shop + alert type ek hi baar) | P0 |
| N-06 | Renew karne par pending alerts reset ho jayein | P0 |
| N-07 | Admin ko daily digest: aaj/kal expire hone wali shops ki list | P1 |

## 7. Business Rules

1. Ek shop = ek permanent slug = ek QR. Slug kabhi reuse/change nahi hoga, shop disable hone par bhi.
2. Shop **Active** = current time ≤ expiry date. Warna QR page par "Subscription Expired".
3. Expired shop par AI/rating API call bilkul nahi hogi (cost bachane ke liye).
4. Renewal ke baad turant (cache clear hokar) same QR kaam karega.
5. Customer ko koi login/data entry nahi karni.
6. Review text customer ka apna decision hai: page par clearly dikhega ki text editable hai aur post karne se pehle padhna chahiye.
7. Rating ke basis par kisi ko Google review se roka/filter nahi kiya jayega (dekho Section 12).

## 8. Data Model (High-Level)

**shops**: id, slug (unique, immutable), name, business\_type, city, owner\_name, owner\_phone, owner\_email, google\_review\_link, default\_language, logo\_url, status (active/disabled), created\_at

**subscriptions**: id, shop\_id, plan\_months (1/3/6/12), start\_date, end\_date, amount, status (active/expired/cancelled), created\_by, created\_at

**owners**: id, shop\_id, phone, email, last\_login

**reviews** (platform par generate hue): id, shop\_id, rating, generated\_text, final\_text, language, ai\_reply, copied\_at, session\_id/ip\_hash, created\_at

**scans**: id, shop\_id, ip\_hash, user\_agent, created\_at

**notifications**: id, shop\_id, type (7\_day/1\_day/expired), recipient (owner/admin), channel, sent\_at, status

**admins**: id, email, password\_hash, role

## 9. System Architecture & Tech Stack (Suggested)

- **Frontend:** Next.js (React) + Tailwind — customer page, owner dashboard, admin panel
- **Backend:** Node.js (Next.js API routes / Express) ya Python FastAPI
- **Database:** PostgreSQL (Supabase / Neon) ya MongoDB
- **AI:** Claude API (review + reply generation), server-side only, API key frontend me kabhi nahi
- **QR:** `qrcode` library (server-side generation, SVG/PNG)
- **Auth:** Admin — email/password (JWT/session); Owner — phone OTP (MSG91 / Firebase)
- **Cron/Jobs:** Vercel Cron / node-cron / Supabase scheduled functions (daily 9 AM IST)
- **Email:** Resend / SendGrid / SES; **WhatsApp:** WhatsApp Business API (v1.1)
- **Hosting:** Vercel / VPS, CDN ke saath

## 10. Non-Functional Requirements

- **Performance:** Customer page first load <2s; AI review response <4s (p95).
- **Availability:** 99.5%+ (QR print ho chuka hota hai, downtime = shop ka nuksan).
- **Security:** HTTPS, hashed passwords, rate limiting, input sanitization, API keys server-side, admin routes protected.
- **Scalability:** Shuru me 500 shops / 50k scans per month; architecture 10x tak scale kare.
- **Privacy:** Customer ka personal data collect nahi; IP sirf hashed form me.
- **Backups:** Daily DB backup (slug/QR mapping loss = permanent QR toot jayega).
- **Timezone:** Saari expiry/alerts IST me.

## 11. Edge Cases

| Case | Behaviour |
| --- | --- |
| Subscription kal hi expire, aaj scan | Active (expiry date ke 23:59 IST tak) |
| Customer ne rating select ki par Google link galat | Admin validation + owner ko dashboard me "link check karein" warning |
| Clipboard permission denied | Manual copy fallback (C-06) |
| Same customer baar-baar regenerate kare | Max 3 regenerate per session, IP rate limit |
| Owner ka phone number change | Admin edit kare; slug/QR same rahe |
| Shop disabled by admin | Page par "Service unavailable", subscription data safe |
| AI API down | Fallback template review |
| Renewal gap (expired ke 10 din baad renew) | Admin choose kare: aaj se start ya gap ko cover karna |
| Admin ne expiry galat set ki | Edit allowed, activity log me record |

## 12. Risks & Compliance (Zaroor Padhein)

1. **Google review policy:** Google fake, incentivized ya "review gating" (sirf achhi ratings ko Google bhejna, buri ko roka) wale reviews ko policy violation maanta hai. Isliye: har rating (1–5) wale customer ko same Google link dena, aur AI text **ko customer ke liye editable draft ki tarah** dena, auto-post nahi.
2. **AI-generated text ka risk:** Agar sab reviews ek jaise dikhe to Google unhe filter/remove kar sakta hai. Isliye wording variation (AI-03) aur customer edit option zaroori hai.
3. **Product positioning:** Marketing me "fake review" ki jagah "review likhne me madad / easy review" jaisa language use karein.
4. **Review tracking limitation:** Google par asli post hua ya nahi, ye bina Google Business Profile API ke track nahi ho sakta. Dashboard me "reviews" = jo humare platform par generate/copy hue.
5. **Dependency:** Google review link/Place ID badalne par shop ka flow toot sakta hai, isliye link validation aur owner warning.

## 13. Success Metrics (KPIs)

- Scan → rating conversion ≥ 60%
- Rating → "Copy & Post" click ≥ 50%
- Time to complete (scan → copy) < 20 sec
- Subscription renewal rate ≥ 70%
- Alert delivery success ≥ 98%
- Support tickets "QR kaam nahi kar raha" = 0 (permanent QR promise)

## 14. Release Plan

| Phase | Scope | Timeline |
| --- | --- | --- |
| **MVP (v1.0)** | Admin panel, shop add, subscription (manual), QR generation, customer page, AI review, "Copy & Post", expiry lock, owner dashboard, email alerts (7d/1d) | 4–6 hafte |
| **v1.1** | WhatsApp/SMS alerts, AI reply improvements, QR poster templates, analytics | +2–3 hafte |
| **v2.0** | Razorpay online payment/auto-renew, multi-language, custom short domain, white-label, Google Business Profile integration | Baad me |

## 15. Acceptance Criteria (MVP)

1. Admin shop add karte hi QR aur slug generate ho, aur wo kabhi change na ho.
2. Customer scan → star → AI text → "Copy & Post on Google" me text copy ho aur Google review page khule.
3. Subscription expire hote hi QR page par "Subscription Expired" dikhe aur AI call na ho.
4. Admin renew kare to **wahi** QR turant chalu ho jaye.
5. Owner dashboard me QR, expiry date, bache hue din, reviews aur AI replies dikhein.
6. 7 din aur 1 din pehle owner **aur** admin ko alert jaye, duplicate nahi.

## 16. Open Questions

1. Subscription pricing (1/3/6/12 month) kya rahegi, aur kya 12 month par discount?
2. Owner dashboard me "AI replies" ka matlab: Google par aaye reviews ke jawab, ya humare platform ke generated reviews ke reply? (Google reviews ka sync ke liye Business Profile API access chahiye.)
3. Alerts v1 me sirf email, ya WhatsApp bhi chahiye?
4. Brand name aur domain kya hoga? Custom short domain chahiye?
5. Kya owner khud payment/renew request bhej sake, ya sirf admin se?
