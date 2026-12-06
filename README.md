# dimensionsevensystems.com

Sales site for the **CallCatcher Site**: a website for home-service businesses, built before the
owner decides to buy. Astro 7 on a Cloudflare Worker (`dimensionsevensystems-site`).

## Pages

| Route | Purpose |
|---|---|
| `/` | The sales page: hero, problem, what's included, Recent Jobs, how it works, comparison, live example + founder, FAQ, "Show me my site" form (`#start`) |
| `/recent-jobs-widget` | Sales page for the **Recent Jobs widget** (Recent Jobs added to a site the business already has). Standalone: not in the header nav. No pricing. "Show me on my site" form (`#preview`) asks for their website for the screenshot opener. Screenshots in `public/widget/` are the real widget and job page on a made-up business with the pressure-washing sample jobs |
| `/contact` | Phone, text, email, and the same form |
| `/privacy`, `/terms`, `/sms` | Legal. **Business details and opt-in wording must match the 10DLC brand/campaign registration.** Change them together |
| `/api/lead` | Form endpoint (server-rendered) |
| `/api/widget-preview` | Widget preview form endpoint. Payload has `type: "widget_preview"` and `site_url`. **No SMS consent** on this form (the registered opt-in covers only the site form), so reply by email or call |

Old URLs (`/services`, `/about`, `/conversion-*`, `/our-work`, `/v/*`, `/watch/*`) redirect to `/` (or `/contact`).

Content lives in `src/data/site.ts` (business details, demo URL, trades list) and at the top of `src/pages/index.astro`
(features, steps, comparison rows, FAQs). Hero and section screenshots in `public/demo/` are of the sweet-tea-demo site.

## Form → you

`POST /api/lead` and `POST /api/widget-preview` validate (shared delivery in `src/lib/deliver.ts`). `/api/lead` validates, records SMS consent with a timestamp, then delivers to whichever is configured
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
