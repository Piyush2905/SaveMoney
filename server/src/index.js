import axios from 'axios';
import * as cheerio from 'cheerio';
import cors from 'cors';
import dotenv from 'dotenv';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import dns from 'node:dns/promises';
import net from 'node:net';
import nodemailer from 'nodemailer';
import { z } from 'zod';

dotenv.config();

const app = express();

const allowedOrigins = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.length === 0 || allowedOrigins.includes(origin)) {
        callback(null, true);
        return;
      }
      callback(new Error('Origin is not allowed by SaveMoney CORS policy.'));
    },
  })
);
app.use(express.json({ limit: process.env.JSON_BODY_LIMIT || '256kb' }));
app.use(
  rateLimit({
    windowMs: 60 * 1000,
    limit: Number(process.env.RATE_LIMIT_PER_MINUTE || 60),
    standardHeaders: true,
    legacyHeaders: false,
  })
);

const validationError = (res, error) =>
  res.status(400).json({
    error: 'Invalid request payload.',
    details: error.issues.map((issue) => ({
      path: issue.path.join('.'),
      message: issue.message,
    })),
  });

const aiRequestSchema = z.object({
  monthlyIncome: z.number().positive(),
  currency: z.string().min(3),
  fixedMonthlyPayments: z
    .object({
      rent: z.number().nonnegative().default(0),
      subscriptions: z.number().nonnegative().default(0),
      debtPayments: z.number().nonnegative().default(0),
      other: z.number().nonnegative().default(0),
      total: z.number().nonnegative().default(0),
    })
    .optional(),
  goals: z
    .array(
      z.object({
        name: z.string().min(1),
        targetAmount: z.number().nonnegative(),
        timeframeType: z.string().min(1),
      })
    )
    .default([]),
  recentSpendingByCategory: z
    .array(
      z.object({
        category: z.string().min(1),
        amount: z.number().nonnegative(),
      })
    )
    .default([]),
  budgetPreferences: z.string().optional(),
});

const aiResponseSchema = z.object({
  total_budget: z.number().positive(),
  categories: z.array(
    z.object({
      category_name: z.string().min(1),
      allocated_amount: z.number().nonnegative(),
      suggested_percentage: z.number().nonnegative(),
      rationale: z.string().min(1),
    })
  ),
  summary: z.string().min(1),
  saving_recommendation: z.string().min(1),
});

const sanitizeJsonText = (text) =>
  text
    .trim()
    .replace(/^```json/i, '')
    .replace(/^```/, '')
    .replace(/```$/, '')
    .trim();

app.get('/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'savemoney-server',
    aiConfigured: Boolean(process.env.GROQ_API_KEY),
    smtpConfigured: canSendMail(),
  });
});

app.post('/api/ai/plan', async (req, res) => {
  const parsedPayload = aiRequestSchema.safeParse(req.body);
  if (!parsedPayload.success) {
    return validationError(res, parsedPayload.error);
  }
  const payload = parsedPayload.data;
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    return res.status(503).json({
      error:
        'GROQ_API_KEY is not configured on the server. AI plan generation is unavailable.',
    });
  }

  try {
    const prompt = `
You are a financial planning assistant.
Return ONLY strict JSON with this exact shape:
{
  "total_budget": number,
  "categories": [
    {
      "category_name": string,
      "allocated_amount": number,
      "suggested_percentage": number,
      "rationale": string
    }
  ],
  "summary": string,
  "saving_recommendation": string
}

Rules:
- total_budget should not exceed disposable income (monthly income minus fixed monthly payments) unless explicitly justified.
- categories should include: Housing, Food, Transport, Shopping, Entertainment, Savings, Utilities, Other.
- percentages should approximately add up to 100.
- make numbers practical and rounded to 2 decimals.
- if budgetPreferences are provided, prioritize those preferences when allocating category amounts and in rationale.

Input data:
${JSON.stringify(payload)}
`.trim();

    const completion = await axios.post(
      'https://api.groq.com/openai/v1/chat/completions',
      {
        model: process.env.GROQ_MODEL || 'llama-3.1-8b-instant',
        messages: [
          { role: 'system', content: 'Respond with valid JSON only.' },
          { role: 'user', content: prompt },
        ],
        temperature: 0.2,
      },
      {
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        timeout: 30000,
      }
    );

    const content = completion.data?.choices?.[0]?.message?.content;
    if (!content || typeof content !== 'string') {
      throw new Error('No content from Groq API.');
    }

    let parsedJson;
    try {
      parsedJson = JSON.parse(sanitizeJsonText(content));
    } catch {
      return res.status(502).json({
        error: 'AI returned a response that was not valid JSON. Please try again.',
      });
    }

    const parsedResponse = aiResponseSchema.safeParse(parsedJson);
    if (!parsedResponse.success) {
      return res.status(502).json({
        error: 'AI returned an incomplete plan. Please regenerate the plan.',
        details: parsedResponse.error.issues.map((issue) => issue.message),
      });
    }
    const parsed = parsedResponse.data;
    return res.json({ plan: parsed, source: 'ai' });
  } catch (error) {
    const status = error?.response?.status;
    if (status === 400 || status === 404) {
      return res.status(502).json({
        error:
          'The configured Groq model was rejected. Check GROQ_MODEL in the server environment.',
      });
    }
    return res.status(502).json({
      error:
        error instanceof Error
          ? `AI generation failed: ${error.message}`
          : 'AI generation failed.',
    });
  }
});

const scrapeSchema = z.object({
  url: z.string().url(),
});

const isPrivateIp = (address) => {
  if (net.isIP(address) === 4) {
    const [a, b] = address.split('.').map(Number);
    return (
      a === 10 ||
      a === 127 ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 169 && b === 254) ||
      a === 0
    );
  }

  if (net.isIP(address) === 6) {
    const lower = address.toLowerCase();
    return lower === '::1' || lower.startsWith('fc') || lower.startsWith('fd') || lower.startsWith('fe80');
  }

  return true;
};

const assertSafeScrapeUrl = async (rawUrl) => {
  const parsed = new URL(rawUrl);
  if (!['http:', 'https:'].includes(parsed.protocol)) {
    throw new Error('Only http and https URLs are supported.');
  }

  if (['localhost', '127.0.0.1', '::1'].includes(parsed.hostname.toLowerCase())) {
    throw new Error('Local and internal URLs are not allowed.');
  }

  const records = await dns.lookup(parsed.hostname, { all: true, verbatim: true });
  if (records.length === 0 || records.some((record) => isPrivateIp(record.address))) {
    throw new Error('Private or internal network targets are not allowed.');
  }

  return parsed;
};

const extractPrice = (text) => {
  const match = text.match(/([$€£₹]\s?\d[\d,]*\.?\d{0,2})/);
  if (!match) {
    return null;
  }
  const normalized = match[0].replace(/[^\d.]/g, '');
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : null;
};

app.post('/api/scrape-product', async (req, res) => {
  try {
    const parsedBody = scrapeSchema.safeParse(req.body);
    if (!parsedBody.success) {
      return validationError(res, parsedBody.error);
    }

    const { url } = parsedBody.data;
    const safeUrl = await assertSafeScrapeUrl(url);
    const response = await axios.get(safeUrl.toString(), {
      timeout: 8000,
      maxRedirects: 2,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 SaveMoneyBot/1.0',
      },
    });
    const $ = cheerio.load(response.data);
    const title = $('meta[property="og:title"]').attr('content') || $('title').text().trim();
    const metaPrice = $('meta[property="product:price:amount"]').attr('content');
    const bodyText = $('body').text();
    const detectedPrice = metaPrice ? Number(metaPrice) : extractPrice(bodyText);
    const imageUrl = $('meta[property="og:image"]').attr('content') || null;
    const sourceDomain = safeUrl.hostname;

    if (!title) {
      return res.status(422).json({
        error: 'Could not detect product details from URL.',
      });
    }

    return res.json({
      productName: title,
      detectedPrice: detectedPrice ?? undefined,
      sourceDomain,
      imageUrl: imageUrl ?? undefined,
    });
  } catch (error) {
    return res.status(400).json({
      error:
        error instanceof Error
          ? error.message
          : 'Could not fetch product details from that URL.',
    });
  }
});

const sosSchema = z.object({
  contacts: z.array(
    z.object({
      name: z.string().min(1),
      emailToSmsAddress: z.string().email().optional().nullable(),
    })
  ),
  message: z.string().min(1),
});

const canSendMail = () =>
  Boolean(
    process.env.SMTP_HOST &&
      process.env.SMTP_PORT &&
      process.env.SMTP_USER &&
      process.env.SMTP_PASS &&
      process.env.SMTP_FROM
  );

app.post('/api/sos/send', async (req, res) => {
  try {
    const parsedBody = sosSchema.safeParse(req.body);
    if (!parsedBody.success) {
      return validationError(res, parsedBody.error);
    }
    const payload = parsedBody.data;
    const recipients = payload.contacts
      .map((contact) => contact.emailToSmsAddress)
      .filter(Boolean);

    if (recipients.length === 0) {
      return res.json({ sent: false, reason: 'No valid email-to-SMS recipients.' });
    }

    if (!canSendMail()) {
      return res.json({
        sent: false,
        reason: 'SMTP is not configured. Configure SMTP_* variables to enable delivery.',
      });
    }

    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT),
      secure: String(process.env.SMTP_SECURE || 'false') === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });

    await transporter.sendMail({
      from: process.env.SMTP_FROM,
      to: recipients.join(','),
      subject: 'SaveMoney SOS Budget Alert',
      text: payload.message,
    });

    return res.json({ sent: true, recipients: recipients.length });
  } catch (error) {
    return res.status(400).json({
      sent: false,
      reason: error instanceof Error ? error.message : 'Failed to send SOS message.',
    });
  }
});

const port = Number(process.env.PORT || 8787);
app.listen(port, () => {
  // eslint-disable-next-line no-console
  console.log(`SaveMoney server running on http://localhost:${port}`);
});
