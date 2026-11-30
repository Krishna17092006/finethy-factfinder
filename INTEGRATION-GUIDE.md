# FINETHY Fact-Finder — Integration & Handover Guide

**For:** the web/IT team integrating this tool into an existing website
**App version:** 2.0.0
**Document date:** 30 November 2026

---

## 1. What this is, in one paragraph

A self-contained web app that collects a client's **risk profile** before a
financial consultation. A client opens a private link, answers a short
questionnaire (their name, which asset classes they have invested in before, and
14 multiple-choice risk questions), and submits. An **advisor** signs in to a
protected area, reads the computed risk profile, and downloads a branded PDF.
There is no public sign-up; access to each form is by a private, unguessable
link that the advisor generates.

It is currently running in **"risk-only" mode** — it asks only the risk-related
questions. A single flag turns on a fuller "financial fact-finder" (income,
assets, loans, insurance, goals, 13 health measures) that is already built into
the same codebase. See section 9.

---

## 2. Technology stack

| Layer | Choice |
| --- | --- |
| Framework | **Next.js 15** (App Router) + **React 19**, TypeScript |
| Rendering | Server-rendered on request (not a static SPA) |
| Database | **SQLite** via **Prisma ORM** (one file, `prisma/dev.db`) |
| PDF | `@react-pdf/renderer` + `pdf-lib` (letterhead overlay) |
| Email | `nodemailer` (SMTP; optional) |
| Styling | Tailwind CSS |
| Runtime | **Node.js 20+** |

It is a **standard Node web server**. It is **not** a static site and **not**
serverless-friendly out of the box (see section 8, deployment).

---

## 3. How it integrates with an existing website

The app renders full pages and **refuses to be embedded in an iframe** for
security (it sends `X-Frame-Options: DENY` and `frame-ancestors 'none'`). So
"drop it in an iframe on the current site" will **not** work. Pick one of these
instead:

### Option A — Run it as a sub-site and link to it (recommended, least work)
Host it on a subdomain or a path and link to it from the existing website:

- `https://factfinder.<clientdomain>.com`, or
- `https://<clientdomain>.com/factfinder` behind a reverse proxy.

The existing site just needs a normal link/button ("Start your risk profile").
The advisor area lives at `/advisor` on the same host. This keeps the two code
bases separate and is the cleanest option. Match the look with the branding
hooks in section 9.

### Option B — Merge the code into an existing Next.js app
If the existing website is also Next.js (App Router), the routes, components,
Prisma models and libraries can be copied in under a route group (e.g.
`app/(factfinder)/...`). Reuse or merge the Prisma schema. This is the most
work but gives one unified app and one deployment.

### Option C — Use it headless, build your own front end
The whole thing is driven by a small set of JSON endpoints (section 5). A team
that wants to keep its own UI can call those directly and ignore the bundled
pages. The scoring, PDF and email live behind the API, so they are reusable
as-is.

> **Recommendation:** Option A unless there is a strong reason to merge. It is
> the fastest to ship and the easiest to maintain.

---

## 4. Pages (routes)

| Route | Who | Purpose |
| --- | --- | --- |
| `/` | public | Landing page; "start" button creates a form and redirects to it |
| `/intake/<token>` | client | The questionnaire itself (the private link) |
| `/intake/<token>/success` | client | Thank-you page after submit |
| `/advisor/login` | advisor | Sign-in |
| `/advisor` | advisor | Dashboard: create links, list submissions |
| `/advisor/submissions/<id>` | advisor | One client's report (+ PDF download) |

`/advisor` and everything under it are protected by middleware; an
unauthenticated request is redirected to `/advisor/login`.

---

## 5. API endpoints (JSON)

Client-facing (no auth; access is the unguessable token):

| Method and path | Purpose |
| --- | --- |
| `GET  /api/intake/<token>` | Load a form's saved state |
| `POST /api/intake/<token>/submit` | Submit the completed form |

Advisor-facing (require a valid session cookie):

| Method and path | Purpose |
| --- | --- |
| `POST /api/auth/login` and `POST /api/auth/logout` | Session in/out |
| `GET  /api/advisor/submissions` | List submissions |
| `GET  /api/advisor/submissions/<id>` | One submission |
| `GET  /api/advisor/submissions/<id>/pdf` | Download the PDF (generated on demand) |
| `POST /api/advisor/submissions/<id>/resend` | Re-send the advisor email |
| `POST /api/advisor/submissions/<id>/notes` | Save private advisor notes |
| `POST /api/advisor/links` | Create a new client link |

The client may only write a fixed allow-list of fields
(`src/lib/intake-schema.ts`); anything else in a submit payload is dropped.

---

## 6. Data model (Prisma)

Two tables:

- **IntakeLink** — one per client link. Holds the 128-bit `token` (16 random
  bytes, base64url, unguessable), optional pre-filled name/phone, and an
  optional expiry.
- **Submission** — the client's answers and status (`draft` to `submitted` to
  `reviewed` to `met`), plus the cached analysis JSON. One per link.

The full field list is in `prisma/schema.prisma`. Migrating to PostgreSQL is a
change of the `datasource` provider plus a schema push — the app code does not
assume SQLite anywhere.

---

## 7. Questionnaire and scoring (what the numbers mean)

**What the client answers (risk-only mode):**
1. **Name** (mobile and email optional).
2. **Investment experience** — a single multiple-choice "tick all that apply"
   over five asset classes: *Real estate, Stocks, Debt mutual funds,
   International equity, Commodities (gold and silver)*.
3. **14 risk questions** — each a 1 (most conservative) to 5 (most aggressive)
   multiple-choice, across three screens.
4. **Wrap-up** — anything they would like to discuss; a consent tick.

**The risk engine (`src/lib/risk.ts`)** produces three numbers, 0–100:
- **Tolerance (willingness)** — from the 14 answers, weighted so past behaviour
  counts more than hypotheticals.
- **Capacity (ability)** — from hard financial facts (age, income stability,
  emergency fund, savings rate, debt burden, dependents, time horizon).
- **Recommended level = MIN(capacity, tolerance).**

Bands: `<20` Conservative, `<40` Moderately Conservative, `<60` Balanced,
`<80` Moderately Aggressive, `>=80` Aggressive.

> **Important design point for risk-only mode:** the facts that capacity is
> built from are *not* collected in this mode. Rather than invent them, the
> engine marks capacity **"not assessed"** and reports **tolerance alone** (the
> report and PDF say so explicitly). If the integration later adds the financial
> sections back, capacity assessment switches back on automatically. Do not
> "fill in" placeholder financials to force a capacity score — it would make
> every client score the same.

---

## 8. Configuration (environment variables)

Set these as environment variables / secrets on the host (`.env.example` is the
template):

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | yes | SQLite file, e.g. `file:./dev.db` (or a Postgres URL) |
| `ADVISOR_USERNAME`, `ADVISOR_PASSWORD` | yes | Advisor sign-in; use a long password |
| `SESSION_SECRET` | strongly recommended | Signs login sessions (`node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`) |
| `APP_URL` | yes in production | Public https address, used to build client links and emails |
| `ADVISOR_EMAIL` | for email | Inbox that receives new reports |
| `SMTP_HOST/PORT/SECURE/USER/PASS/FROM` | for email | SMTP; **if USER/PASS are blank, emails are only logged to the server console, not sent** |

(`APP_URL` is auto-detected on Replit from the repl hostname; on any other host,
set it.)

### Deployment requirements
- A machine with a **persistent disk** (VPS, office server, Railway, Render,
  Fly.io with a volume, Replit Reserved VM). Plain Vercel / disk-less serverless
  will lose the SQLite file — use PostgreSQL there instead.
- Put **HTTPS** in front (Caddy / Nginx / the host's proxy).
- Build and run: `npm ci` then `npx prisma db push` then `npm run build` then
  `npm start` (port 3000).
- **Back up the database file daily** once it holds real client data.

Security already in place: signed 12-hour HttpOnly session cookies,
rate-limited and constant-time login, 128-bit client tokens scoped to one form,
CSP and framing/nosniff headers (`next.config.mjs`), client and advisor pages
marked `noindex`.

---

## 9. Branding and customisation (where to change things)

Everything client-visible is in a few files — no need to hunt through the UI:

| To change… | Edit |
| --- | --- |
| Firm name, address, phone, ARN, website, email | `src/config/site.ts` |
| Question wording, options, the five asset classes | `src/config/questions.ts`, `src/lib/types.ts` |
| Risk thresholds / health ranges | `src/config/healthRanges.ts` |
| Colours, fonts | `tailwind.config.ts`, `src/app/globals.css` |
| PDF letterhead | drop a PDF at `private/letterhead.pdf` (kept out of Git; holds PAN/GSTIN) |
| **Risk-only vs. full fact-finder** | `src/config/mode.ts` → `RISK_ONLY = true \| false` |

Setting `RISK_ONLY = false` restores the full flow (family, income, assets,
loans, insurance, goals; 13 financial health measures; the full multi-page PDF).
Nothing is deleted in risk-only mode — it is all still in the code behind the
flag, and the build is identical.

---

## 10. What was built in this engagement (change log)

Starting from the v2.0.0 full fact-finder, this engagement added:

1. **Risk-only mode** (`src/config/mode.ts`) — reduces the client flow to name +
   investment experience + 14 risk questions + wrap-up. The advisor report and
   PDF show the risk profile only; the mobile number became optional; capacity
   is honestly reported as "not assessed" (see section 7). One flag reverts to
   the full tool.
2. **"Your investment experience" step** — a single multiple-choice question
   over the five asset classes listed in section 7, surfaced on the advisor
   report and in the PDF.
3. **Replit support** (`.replit`, `npm run replit*`, hostname auto-detection) —
   a one-click way to put the app on a public https link for a quick demo.

Full commit history is on the `master` branch of the Git repository.

---

## 11. Quick local run (to see it working)

```bash
npm ci
cp .env.example .env     # Windows: copy .env.example .env
#   set ADVISOR_USERNAME, ADVISOR_PASSWORD, SESSION_SECRET in .env
npx prisma db push       # creates the SQLite database
npm run dev              # http://localhost:3000  (advisor at /advisor)
```

Tests: `npm run check` (type-check + lint + unit tests). The repo ships with 54
passing tests covering the scoring engines, validation and PDF generation.

See `README.md` for day-to-day advisor usage.
