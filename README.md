# dimensionsevensystems.com

Site for **Dimension Seven Systems**, a TEFA (Texas Education Freedom Accounts) compliance strategy firm for Texas
private schools. Tagline: "Get ahead of the audit. Protect your access to TEFA funds." Call to action: a free 20-minute TEFA health check.
Astro 7 on a Cloudflare Worker (`dimensionsevensystems-site`).

## Pages

| Route | Purpose |
|---|---|
| `/` | Hero with 2027 dates, where schools slip (the rules), six services, how it works, who it's for, about Jose, FAQ, Cal.com booking calendar for the health check (`#health-check`) |
| `/replay/upload` | Where Jose uploads a webinar recording (MP4 from OBS). Needs the Worker secret `REPLAY_UPLOAD_PASSWORD` (12+ characters) |
| `/replay/<date>` | Replay page for that webinar; the video is in the R2 bucket `webinar-replays` |
| `/privacy`, `/terms` | Legal, rewritten for consulting (not legal or tax advice; independent of the state and any platform) |

Old URLs (`/services`, `/about`, `/conversion-*`, `/our-work`, `/recent-jobs-widget`, `/sms`, `/v/*`, `/watch/*`) redirect to `/` (`/contact` and `/conversion-review` go to `/#health-check`).

No phone number is published; contact is by email (jose@dimensionsevensystems.com) and the Cal.com calendar (`src/components/CalEmbed.astro`, event `dimensionsevensystems/tefa-health-check`).

Content lives in `src/data/site.ts` (business details) and at the top of `src/pages/index.astro`
(dates, rules, services, steps, FAQs). No prices are published; quotes come after the health check.

## Develop / deploy

```bash
npm install
npm run dev        # astro dev
npm run preview    # build + wrangler dev
npm run deploy     # build + wrangler deploy
```
