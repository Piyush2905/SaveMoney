# SaveMoney Server

Optional Express proxy for AI spending plans, product metadata scraping, and SOS email-to-SMS delivery.

## Setup

```bash
npm install
cp .env.example .env
npm run dev
```

## Routes

- `GET /health`: service status plus whether AI/SMTP are configured.
- `POST /api/ai/plan`: validates a financial payload, calls Groq, and returns strict JSON.
- `POST /api/scrape-product`: fetches public http/https product pages only, blocks private/internal targets, and returns best-effort metadata.
- `POST /api/sos/send`: sends optional SOS messages when SMTP settings are configured.

## Security

- Helmet security headers.
- Rate limiting through `RATE_LIMIT_PER_MINUTE`.
- JSON request size limits.
- CORS allow-list through `CORS_ORIGIN`.
- Zod validation for all POST routes.
- SSRF protection for scraper URLs.

SMTP and Groq are optional. Without those environment variables, mobile features show graceful unavailable states.
