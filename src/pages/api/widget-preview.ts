import type { APIRoute } from "astro";
import { deliver, json } from "../../lib/deliver";

export const prerender = false;

/**
 * "Show me on my site" form on /recent-jobs-widget. A request for the screenshot opener: their homepage with the
 * Recent Jobs widget added (made with build-site/widget/mockup.mjs and checked by hand before it is sent).
 * No SMS consent box here: the registered text opt-in covers only the "Show me my site" form (see /sms).
 */
const FIELDS = ["site_url", "business", "name", "email", "phone", "trade", "website"] as const;
type Fields = Record<(typeof FIELDS)[number], string>;

/** "theirsite.com" -> "https://theirsite.com/", or null if it isn't a public web address. */
function normalizeUrl(raw: string): string | null {
  const s = raw.trim();
  if (!s || /\s/.test(s)) return null;
  try {
    const u = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`);
    if (!/^https?:$/.test(u.protocol)) return null;
    if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(u.hostname)) return null;
    return u.href;
  } catch {
    return null;
  }
}

export const POST: APIRoute = async ({ request }) => {
  let f: Fields;
  try {
    const form = await request.formData();
    f = Object.fromEntries(FIELDS.map((k) => [k, String(form.get(k) || "").trim()])) as Fields;
  } catch {
    return json({ ok: false, message: "Invalid request." }, 400);
  }

  // Honeypot: bots fill the hidden "website" field. Pretend it worked.
  if (f.website) return json({ ok: true });

  if (!f.site_url || !f.business || !f.name || !f.email || !f.trade) {
    return json({ ok: false, message: "Please fill in every field marked *." }, 400);
  }
  const siteUrl = normalizeUrl(f.site_url);
  if (!siteUrl) {
    return json({ ok: false, message: "That website address doesn't look right. Try something like yourbusiness.com." }, 400);
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) {
    return json({ ok: false, message: "That email doesn't look right." }, 400);
  }
  if (f.phone && f.phone.replace(/\D/g, "").length < 10) {
    return json({ ok: false, message: "Please enter a 10-digit phone number, or leave it blank." }, 400);
  }

  const receivedAt = new Date().toISOString();
  const payload = {
    type: "widget_preview",
    product: "widget",
    site_url: siteUrl,
    business: f.business,
    name: f.name,
    email: f.email,
    phone: f.phone || null,
    trade: f.trade,
    sms_consent: false,
    received_at: receivedAt,
    source: "dimensionsevensystems.com/recent-jobs-widget",
  };
  const subject = `Widget preview: ${f.business} (${f.trade}) ${siteUrl}`;
  const text = [
    `New "Show me on my site" request (Recent Jobs widget)`,
    ``,
    `Website: ${siteUrl}`,
    `Business: ${f.business}`,
    `Name: ${f.name}`,
    `Email: ${f.email}`,
    `Phone: ${f.phone || "-"} (no SMS consent given on this form: reply by email or call)`,
    `Trade: ${f.trade}`,
    `Received: ${receivedAt}`,
  ].join("\n");

  const delivered = await deliver({ payload, subject, text, replyTo: f.email });
  if (!delivered) {
    return json({ ok: false, message: "We couldn't send that just now." }, 502);
  }
  return json({ ok: true });
};
