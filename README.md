# SaveMoney

SaveMoney is a local-first Expo React Native app for personal budgeting, savings goals, CSV expense import, spending alerts, and optional AI spending-plan generation through a small Express proxy.

The visual direction is Ivory Editorial: off-white surfaces, deep teal primary actions, warm gold accents, refined cards, and calm financial hierarchy.

## Features

- Local register/login/session restore with SQLite + SecureStore.
- Onboarding for monthly income, currency, first goal, and optional SOS contact.
- Dashboard with income, active budget limit, total spent, remaining budget, estimated savings, recent transactions, and alert history.
- Goals with progress, target timeframes, fetched product metadata, and required contribution estimates.
- Expenses with add/edit/delete, recurring flag, date picker, category picker, search, category/month/date-range filters, charts, and CSV import.
- CSV importer with mapping suggestions, category-column support, preview, duplicate skipping, and import feedback.
- AI spending plan generation and editable category allocations through the optional server.
- Alerts with soft/hard thresholds, local notifications, history, manual checks, and optional SOS email-to-SMS delivery.
- Settings for profile, income, thresholds, theme, currency, notifications, proxy URL, data export, onboarding reset, and local data clearing.

## Tech Stack

- Mobile: Expo, React Native, TypeScript, React Navigation, Zustand, expo-sqlite, expo-secure-store, React Hook Form, Zod, Lucide React Native, Expo Notifications.
- Server: Express, axios, cheerio, Zod, Helmet, express-rate-limit, Nodemailer, Groq-compatible chat completions.
- Quality: ESLint, Prettier, Jest/jest-expo, React Native Testing Library, GitHub Actions.

## Architecture

- `mobile/src/navigation`: auth, onboarding, tab, and nested stack navigation.
- `mobile/src/store`: Zustand stores for auth, finance data, and settings.
- `mobile/src/db`: SQLite client, migrations, and seed helpers.
- `mobile/src/repositories`: persistence boundary for users, sessions, expenses, goals, budgets, alerts, CSV imports, SOS contacts, and AI logs.
- `mobile/src/services`: business logic for auth, finance calculations, CSV mapping, AI normalization, alerts, notifications, scraper/SOS proxy calls, and integration config.
- `server/src/index.js`: optional proxy for Groq AI, product scraping, and SOS delivery.

AI flow: mobile builds a local financial payload, posts to `/api/ai/plan`, validates the response shape, stores the saved plan and categories locally, and keeps the app usable when the server is unavailable.

Alert flow: dashboard reads alert history only. Alert evaluation runs after expense imports/changes, through manual check, and can be wired to foreground sync.

## Folder Structure

```text
SaveMoney/
  mobile/              Expo React Native app
  server/              Optional AI/scraper/SOS Express proxy
  .github/workflows/   CI quality gates
  README.md
  CHANGELOG.md
  LICENSE
```

## Setup

Use Node 20.

```bash
npm install --prefix mobile
npm install --prefix server
```

Copy safe environment examples:

```bash
cp mobile/.env.example mobile/.env
cp server/.env.example server/.env
```

On Windows PowerShell:

```powershell
Copy-Item mobile/.env.example mobile/.env
Copy-Item server/.env.example server/.env
```

## Run

Mobile:

```bash
npm run mobile:start
npm run mobile:android
npm run mobile:ios
npm run mobile:web
```

Server:

```bash
npm run server:dev
```

For physical devices, set `EXPO_PUBLIC_PROXY_BASE_URL` to your computer LAN IP, not `localhost`.

## Environment

Mobile:

- `EXPO_PUBLIC_PROXY_BASE_URL`: optional server URL. If missing, AI, scraper, and SOS proxy features fail gracefully.

Server:

- `PORT`: default `8787`.
- `CORS_ORIGIN`: comma-separated allowed origins.
- `GROQ_API_KEY`: optional key for AI plan generation.
- `GROQ_MODEL`: defaults to `llama-3.1-8b-instant`.
- `SMTP_*`: optional email-to-SMS settings for SOS delivery.

## Quality Gates

```bash
npm run mobile:typecheck
npm run mobile:lint
npm run mobile:test
node --check server/src/index.js
```

CI runs install, typecheck, lint, and tests for mobile, plus syntax validation for the server.

## Security Notes

SaveMoney is a portfolio/local-first app. Local SHA-256 password hashing is isolated as demo-only auth and is not appropriate for a real financial production app. The app-facing `User` model excludes `passwordHash`; session restore validates token and user relationship; JSON export excludes session tokens and password hashes.

The server is optional and includes rate limiting, Helmet, CORS allow-list support, request-size limits, input validation, and SSRF protections for scraping.

## Screenshots

Add screenshots or simulator captures here before publishing the repository.

## Known Limitations

- Local auth should be replaced by Supabase/Auth0/Firebase Auth for a real production product.
- The SQLite database export is a developer utility and may include internal local records; use JSON export for share-safe portfolio demos.
- Store-ready app icons, splash art, privacy policy, and app-store metadata are placeholders.
- E2E automation is documented as a future step; unit tests cover the critical pure logic baseline.

## Roadmap

- Add Maestro smoke flows for auth, onboarding, expense creation, and CSV import.
- Replace local demo auth with a managed auth provider.
- Add encrypted database-at-rest strategy for production financial data.
- Add richer plan history comparison and recurring expense automation.
- Add polished screenshots and a short demo video.
