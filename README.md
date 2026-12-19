# dimensionsevensystems.com

Site for **Dimension Seven Systems**, a TEFA (Texas Education Freedom Accounts) compliance strategy firm for Texas
private schools. Tagline: "Pass the audit. Keep the funding." Call to action: a free 20-minute TEFA health check.
Astro 7 on a Cloudflare Worker (`dimensionsevensystems-site`).

## Pages

| Route | Purpose |
|---|---|
| `/` | Hero with 2027 dates, where schools slip (the rules), six services, how it works, who it's for, about Jose, FAQ, health-check form (`#health-check`) |
| `/contact` | Email, phone, and the same form |
| `/privacy`, `/terms` | Legal, rewritten for consulting (not legal or tax advice; independent of the state and any platform) |
| `/sms` | Left as registered for the earlier 10DLC campaign. Not linked from the site. Retire or re-register before texting schools |
| `/api/lead` | Health-check form endpoint (server-rendered). Payload has `type: "tefa_health_check"`. No SMS opt-in |

Old URLs (`/services`, `/about`, `/conversion-*`, `/our-work`, `/recent-jobs-widget`, `/v/*`, `/watch/*`) redirect to `/` (or `/contact`).

Content lives in `src/data/site.ts` (business details, school-size options) and at the top of `src/pages/index.astro`
(dates, rules, services, steps, FAQs). No prices are published; quotes come after the health check.

## Form → you

`POST /api/lead` validates, then delivers (shared code in `src/lib/deliver.ts`) to whichever is configured
(Worker secrets, `npx wrangler secret put NAME`):

- `RESEND_API_KEY` (+ `CONTACT_TO_EMAIL`, `CONTACT_FROM_EMAIL`): email
- `LEAD_WEBHOOK_URL` (+ optional `LEAD_WEBHOOK_SECRET`, sent as `X-Webhook-Secret`): JSON POST, e.g. to n8n for a Telegram alert

With neither set it only logs (fine locally, **not** in production: leads would be lost).

## Develop / deploy

```bash
npm install
npm run dev        # astro dev
npm run preview    # build + wrangler dev
npm run deploy     # build + wrangler deploy
```
