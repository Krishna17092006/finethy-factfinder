# FINETHY Fact-Finder

A pre-meeting financial fact-finder for FINETHY LLP. A client opens a private link,
answers 10 short steps about their family, money, insurance, goals and attitude to
risk, and submits. The advisor then gets a scored report (13 health measures, a risk
profile, questions to raise) on the web and as a branded PDF.

- **Clients** use `/` (start a form) and `/intake/<link>` (their own form).
- **Advisors** sign in at `/advisor` to create links, review reports, take notes
  and download PDFs.

> **Risk-only mode is currently on.** The site asks for a name and the 14 risk
> questions, nothing else. See [Risk-only mode](#risk-only-mode).

## Quick start (Windows, macOS or Linux)

Requires Node.js 20 or newer.

```bash
npm install
copy .env.example .env      # macOS/Linux: cp .env.example .env
# edit .env: set ADVISOR_USERNAME, ADVISOR_PASSWORD and SESSION_SECRET
npx prisma db push          # creates prisma/dev.db (safe to run again; it keeps data)
npm run dev                 # http://localhost:3000
```

Open http://localhost:3000 for the client side and http://localhost:3000/advisor for
the advisor side.

To try it with sample data, run `npm run db:seed` (adds the "Suresh Venkatesan"
case study) while `npm run dev` is running.

## Everyday use

| Task | Where |
| --- | --- |
| Send a client their form | Advisor → **New client link** → *Copy link* or *Send on WhatsApp* |
| See new submissions | Advisor → **New** filter |
| Read a client's report | **Open report**: brief, red/yellow flags, questions to raise, every answer |
| Track progress | Report → **Status**: New → Reviewed → Meeting done |
| Keep private notes | Report → **Your notes** (never shown to the client or in the PDF) |
| Get the PDF | Report → **Download PDF** or **Open PDF** |
| Clear blank forms | **Not opened yet** → *Remove blank forms* (only unnamed forms nobody typed in) |

When a client submits, the PDF is emailed to `ADVISOR_EMAIL` if SMTP is configured.
Without SMTP the email is printed in the server log instead, and the report page
says so.

## Configuration (`.env`)

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | yes | SQLite file, `file:./dev.db` |
| `ADVISOR_USERNAME`, `ADVISOR_PASSWORD` | yes | Advisor sign-in. Use a long password. |
| `SESSION_SECRET` | recommended | Signs login sessions. Generate: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| `APP_URL` | yes in production | Public address used in client links and emails, e.g. `https://factfinder.finethy.co` |
| `ADVISOR_EMAIL` | for email | Inbox that receives new reports |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | for email | Gmail: use an App Password |

Never commit `.env`. It is git-ignored.

### Letterhead (not in Git)

The PDF letterhead contains the firm's PAN and GSTIN, so it is **not** in this
repository. Put the letterhead PDF at `private/letterhead.pdf` (the folder is
git-ignored), or point `LETTERHEAD_PDF` at it. Without it, reports are generated
without the letterhead.

## Risk-only mode

`src/config/mode.ts` holds one switch:

```ts
export const RISK_ONLY: boolean = true;   // false = the full fact-finder
```

**On (the default today)** the client answers 5 steps: their name, the 14 risk
questions in three screens, and the wrap-up. Family, income, assets, loans,
insurance and goals are not asked. The mobile number becomes optional (a number
that *is* typed must still be a valid 10 digits), the advisor report shows the
risk profile and the client's answers only, and the PDF is the one-page
`RiskOnlyPDF` instead of the full report.

**Why capacity disappears in this mode.** The risk score is normally
`MIN(capacity, tolerance)`, and capacity is built from age, income stability,
emergency fund, savings rate, EMI burden, dependents and time horizon — all of
which live in the sections risk-only mode does not ask. Rather than guess them,
`calculateRiskProfile` sets `capacityAssessed: false` and reports **tolerance
alone**. Without that, the missing emergency-fund figure would peg capacity at
40 for every client and `MIN()` would return the same "Balanced" verdict no
matter what anyone answered. The report and the PDF both say capacity was not
assessed, so the number is never mistaken for a full profile.

**Turning it off** restores all 10 steps, the 13 health measures, the advisor
brief and the full PDF. Nothing is deleted when it is on — the sections, engines
and templates are all still there. Flip the flag and rebuild.

## Checks and tests

```bash
npm run check        # type check + lint + unit tests
npm test             # unit tests only (Vitest, 49 tests)
npm run build        # production build
npm run test:e2e     # browser tests (Playwright, 17 tests); run `npm run build` first
```

- **Unit tests** (`src/__tests__`) cover the finance engines, the risk engine, input
  validation and login sessions. `case-study.test.ts` locks the owner-approved
  Suresh Venkatesan numbers (net worth ₹2,55,20,000, surplus ₹1,72,000, 2 red /
  2 yellow, capacity 55–65). If it fails, the maths changed: confirm with the owner
  before updating it.
- **Browser tests** (`e2e/`) run a production server on port 3200 against a
  separate database, `prisma/e2e.db`, which is wiped each run. Your real data in
  `dev.db` is never touched. They cover security (no data without signing in), the
  full client journey on desktop and phone, and the advisor journey (links, report,
  notes, status, PDF, sign out).

## Deploying

The app is a standard Next.js server with a SQLite file, so it needs one machine
with a persistent disk (a VPS, a Windows/Linux office server, Railway, Render or
Fly.io with a volume). Serverless hosts without a disk (plain Vercel) are not
suitable for SQLite.

```bash
npm ci
npx prisma db push
npm run build
npm start            # port 3000; put HTTPS in front (Caddy, Nginx, or the host's proxy)
```

- Set `APP_URL` to the real https address, and set a strong `SESSION_SECRET`.
- **Back up `prisma/dev.db` daily.** It holds every client's data.
- If the app ever runs on more than one server, move to PostgreSQL and replace
  the in-memory rate limiter (`src/lib/rate-limit.ts`).

### Replit (quickest way to share a link)

A repl has a real disk, so SQLite works. The repo carries a `.replit` file, so:

1. Replit → **Create App** → **Import from GitHub** → this repository.
2. **Tools → Secrets**, add:

   | Key | Value |
   | --- | --- |
   | `DATABASE_URL` | `file:./dev.db` |
   | `ADVISOR_USERNAME` | your advisor login |
   | `ADVISOR_PASSWORD` | a long password |
   | `SESSION_SECRET` | `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
   | `ADVISOR_EMAIL` | inbox for new reports (optional) |

   `APP_URL` is not needed: the repl's own hostname is used automatically, so the
   client links you copy are already the public ones.
3. Press **Run**. The first run installs, builds and starts the app (a few minutes);
   later runs start in seconds.
4. Open the webview URL **in a new tab**. The inline preview pane stays blank on
   purpose: the app sends `X-Frame-Options: DENY`, so it refuses to be framed.
5. Sign in at `/advisor`, create a client link, and send that link.

The repl starts with an **empty database** (`prisma/dev.db` is git-ignored), so no
client data leaves this machine. A free repl sleeps when idle and wakes when the
link is opened; for an always-on address use **Deploy → Reserved VM** (`.replit`
already targets it, because Autoscale has no persistent disk for SQLite).


## How it is built

| Area | Files |
| --- | --- |
| Pages | `src/app` (Next.js App Router). Every data page is server-rendered on request. |
| Client form | `src/components/intake`: `IntakeForm.tsx` (steps, autosave, offline copy), `sections.tsx` (the 10 steps), `fields.tsx` (inputs) |
| Advisor UI | `src/components/advisor` |
| Questionnaire wording | `src/config/questions.ts` (one place for the form, report and PDF) |
| Business details | `src/config/site.ts` (address, phone, ARN, from finethy.co) |
| Health thresholds | `src/config/healthRanges.ts` |
| Calculations | `src/lib/derive.ts` (single source of derived numbers) → `analysis.ts` (13 measures) and `risk.ts` (capacity / tolerance) → `report.ts` (brief, questions) |
| Stored results | `src/lib/analysis-cache.ts`. Results carry `ANALYSIS_VERSION`; bump it when the maths changes and old reports recompute themselves. |
| PDF | `src/components/report` + `src/lib/pdf.tsx` (letterhead from `private/letterhead.pdf`, see below) |
| Security | `src/middleware.ts` (guards `/advisor` and `/api/advisor`), `src/lib/auth/session.ts`, `src/lib/intake-schema.ts` (what a client may write) |

### Security model

- Advisor pages and APIs need a signed, 12-hour session cookie (HttpOnly,
  SameSite=Lax). Sign-in is rate-limited, and credentials are compared in constant time.
- A client link is a 128-bit random token. It only gives access to that one form,
  and only to the fields listed in `intake-schema.ts`. Once submitted, a form is locked.
- Security headers (CSP, frame blocking, nosniff) are set in `next.config.mjs`.
  Client links and advisor pages are marked `noindex`.

## Changes

See [CHANGELOG.md](CHANGELOG.md).
