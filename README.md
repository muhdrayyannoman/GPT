# PaisaPlan

**Code Storm 2026 · Financial Inclusion and Innovation**  
*A simple, free budgeting and micro-savings app for people who want to understand and manage everyday money.*

## 1. Project overview

PaisaPlan is a mobile-first personal finance learning app designed for students and people who manage cash or mobile-wallet money. It keeps the basics in one calm, lightweight interface: record income and expenses, set small savings goals, estimate Zakat using a user-entered Nisab threshold, and create a simple monthly budget.

### Problem and target users

Many people do not have a simple, approachable tool for tracking everyday cash spending or building savings habits. PaisaPlan is designed for students and low-income individuals, especially first-time budgeters, who want clear totals and practical next steps without needing a bank connection.

## 2. Features

- **Accounts:** register, sign in and sign out; passwords are hashed with bcryptjs; records are scoped to the signed-in user.
- **Income and expense tracker:** create, edit and delete transactions; categories, dates, notes, monthly filters, totals and remaining balance.
- **Micro-savings goals:** create goals with a target and deadline, add deposits, track progress and see suggested daily/weekly contributions.
- **Zakat estimate:** enter cash/savings, gold value, silver value, eligible debts and the Nisab threshold you follow. The server calculates 2.5% when the entered net assets reach that threshold.
- **50/30/20 budget:** enter monthly income and see suggested needs, wants and savings amounts.
- **Dashboard:** category doughnut chart, six-month net trend, monthly totals and a simple spending insight.
- **Experience:** responsive layout, mobile navigation, dark mode, empty states, form validation and accessible labels.

## 3. Project structure

```text
paisaplan/
├── public/
│   ├── index.html       # App screens and dialogs
│   ├── styles.css       # Responsive design and dark mode
│   └── app.js           # Browser logic and API client
├── src/
│   ├── db.js            # SQLite schema and connection
│   ├── middleware.js    # Authentication and CSRF checks
│   ├── validation.js    # Shared input validation
│   └── routes/
│       ├── auth.js
│       ├── transactions.js
│       ├── goals.js
│       └── finance.js
├── data/                # Created automatically; do not commit
├── server.js            # Express app and middleware
├── seed.js              # Demo user and sample data
├── Dockerfile
├── package.json
├── .env.example
└── README.md
```

## 4. Tech stack

- Node.js 24 LTS or newer supported LTS release
- Express 5 REST API
- SQLite via `better-sqlite3`
- `express-session` with SQLite-backed session storage (`connect-sqlite3`)
- `bcryptjs` password hashing, Helmet security headers and Express rate limiting
- HTML, CSS and vanilla JavaScript; Chart.js for charts

## 5. Screenshots

Add your own screenshots before submission:

- `screenshots/dashboard.png` — dashboard and charts
- `screenshots/transactions.png` — transaction history
- `screenshots/goals.png` — savings goals and progress
- `screenshots/calculators.png` — Zakat and budget calculators

## 6. Run locally

### Requirements

Install a current Node.js LTS release and npm. Node 24 LTS is a suitable baseline for this project. `better-sqlite3` is a native module; if npm cannot find a prebuilt binary for your operating system/runtime, install the platform's C/C++ build tools and retry.

### Setup

```bash
# 1. Enter the project directory
cd paisaplan

# 2. Install dependencies
npm install

# 3. Create your local environment file
cp .env.example .env
```

On Windows PowerShell, use `Copy-Item .env.example .env` instead of `cp`.

Open `.env` and set a unique session secret (at least 32 characters):

```env
NODE_ENV=development
PORT=3000
SESSION_SECRET=put-a-long-random-secret-here-at-least-32-characters
DATABASE_FILE=./data/paisaplan.sqlite
TRUST_PROXY=0
```

Then run the required one-command demo setup and start:

```bash
npm install && npm run seed && npm start
```

Or run the seed and start as separate commands if you prefer.

Open **http://localhost:3000**.

### Demo login

- Email: `demo@paisaplan.app`
- Password: `PaisaPlanDemo2026!`

The seed script is safe to re-run: it creates the demo user and sample records only when they do not already exist. Use the demo account for judging; create a separate account to test account isolation.

## 7. API overview

All API responses are JSON. Authenticated write requests (except login/register) require the CSRF token returned by `GET /api/auth/csrf`, sent in the `X-CSRF-Token` header. The browser client handles this automatically.

| Method | Route | Purpose |
|---|---|---|
| GET | `/api/health` | Health check |
| GET | `/api/auth/csrf` | Obtain CSRF token |
| GET | `/api/auth/me` | Current user |
| POST | `/api/auth/register` | Create account |
| POST | `/api/auth/login` | Sign in |
| POST | `/api/auth/logout` | Sign out |
| GET | `/api/transactions?month=YYYY-MM` | List monthly transactions |
| POST | `/api/transactions` | Create transaction |
| PUT | `/api/transactions/:id` | Update own transaction |
| DELETE | `/api/transactions/:id` | Delete own transaction |
| GET | `/api/goals` | List goals and saved totals |
| POST | `/api/goals` | Create goal |
| POST | `/api/goals/:id/deposits` | Add a deposit |
| DELETE | `/api/goals/:id` | Delete own goal and deposits |
| GET | `/api/finance/dashboard?month=YYYY-MM` | Monthly totals, category totals, trend, goals and tip |
| POST | `/api/finance/budget` | Calculate 50/30/20 budget |
| POST | `/api/finance/zakat` | Calculate a basic Zakat estimate |

### Example request bodies

Create an expense:

```json
{
  "type": "expense",
  "amount": 850,
  "category": "food",
  "date": "2026-12-19",
  "note": "Lunch"
}
```

Create a goal:

```json
{
  "title": "Laptop fund",
  "target_amount": 50000,
  "deadline": "2027-06-30"
}
```

## 8. Database design

- `users` — account identity and password hash
- `transactions` — income/expense records, owned by a user
- `goals` — savings targets, owned by a user
- `goal_deposits` — deposit history linked to both goal and user
- `sessions` — created by `connect-sqlite3` to persist login sessions

Foreign keys, indexes, SQLite WAL mode and parameterized SQL queries are enabled. The database is created automatically in `data/` on first run.

## 9. Production and deployment checklist

This repository is a strong deployable baseline, but a financial-data application should not be presented as audited or fully production-certified. The demo account has a published password: never seed it on a public production deployment, and remove any demo account/data before real users are invited. Before serving real customers:

1. Deploy on a trusted host with HTTPS. Set `NODE_ENV=production`, a strong secret in the host's secret manager, and `TRUST_PROXY=1` only when behind a correctly configured trusted reverse proxy.
2. Use a persistent disk/volume for `data/`. SQLite is suitable for a small single-instance service; use a managed database when scaling across multiple instances or requiring high write concurrency.
3. Set up automated encrypted backups and test restores. Never commit `.env`, database files, or real customer data.
4. Add account recovery, email verification, a privacy notice, terms, data export/deletion, retention policy and a support contact before public launch.
5. Run dependency/security audits (`npm audit`), keep dependencies and the Node.js runtime patched, and perform independent security and privacy testing.
6. Review local laws and applicable privacy/financial regulations before handling real users' financial information. Do not collect bank credentials or connect to wallets without a properly reviewed integration.
7. Use a qualified local scholar's guidance for Zakat rules and keep Nisab updated from a trusted source. This calculator is an educational estimate, not a religious ruling.
8. Configure monitoring, structured logs without sensitive data, error alerts, rate-limit review and a tested incident response process.

The application uses an SQLite-backed session store rather than Express's in-memory development store. Session cookies are HTTP-only, SameSite strict and secure in production. The browser uses a per-session CSRF token for state-changing financial API routes. A `Dockerfile` is included; mount a persistent volume at `/app/data` and provide `SESSION_SECRET` through the host's secret manager. Do not use an ephemeral container filesystem for the SQLite database or session file. Set `TRUST_PROXY=1` only if your hosting platform terminates HTTPS at a trusted reverse proxy.

## 10. Future improvements

- Urdu and Roman Urdu interface options
- Progressive Web App install and offline-first transaction queue
- Export monthly reports to CSV/PDF
- Recurring transactions and custom categories
- Currency and current Nisab reference updates from verified sources
- Optional reminders and savings streaks
- Automated tests, CI pipeline and accessibility audit

## 11. AI Tools Disclosure

AI assistance was used during planning, code drafting and documentation. The project was reviewed and assembled as an original hackathon implementation. The team should test, understand and take responsibility for all code before submission or deployment.

## 12. Two-minute live demo script

**0:00–0:15 — The problem**  
“Many students and cash-first users find it hard to see where their money goes. PaisaPlan makes everyday money easier to understand without requiring a bank connection.”

**0:15–0:35 — Dashboard**  
“Here is our demo account. The dashboard shows monthly income, expenses and remaining balance. The charts show spending categories and a six-month trend, while the insight gives one simple thing to notice.”

**0:35–1:00 — Transactions**  
“I’ll add a small food expense, choose its date and category, and save it. The monthly totals and chart update. I can also edit or delete a transaction.”

**1:00–1:25 — Savings goals**  
“Next, I’ll open the laptop goal. The progress bar shows what has been saved. The app suggests a daily and weekly amount based on the deadline. I can add a small deposit and see the progress change.”

**1:25–1:45 — Zakat and budget**  
“The Zakat tool uses the user's entered Nisab threshold and explains the 2.5% formula. The budget tool turns monthly income into a 50/30/20 starting plan. Both are educational tools, not professional or religious advice.”

**1:45–2:00 — Impact and close**  
“PaisaPlan is lightweight, mobile-first and free to use. It focuses on practical financial awareness: track today, save a little, and make more informed choices over time.”
