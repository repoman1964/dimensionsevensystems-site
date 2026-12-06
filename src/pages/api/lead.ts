import type { APIRoute } from "astro";
import { deliver, json } from "../../lib/deliver";

export const prerender = false;

const FIELDS = ["business", "name", "phone", "trade", "city", "email", "sms_consent", "website"] as const;
type Fields = Record<(typeof FIELDS)[number], string>;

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

  if (!f.business || !f.name || !f.phone || !f.trade || !f.city) {
    return json({ ok: false, message: "Please fill in every field marked *." }, 400);
  }
  if (f.phone.replace(/\D/g, "").length < 10) {
    return json({ ok: false, message: "Please enter a 10-digit mobile number." }, 400);
  }
  if (f.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) {
    return json({ ok: false, message: "That email doesn't look right." }, 400);
  }

  const smsConsent = f.sms_consent === "yes";
  const receivedAt = new Date().toISOString();
  // SMS consent is recorded with a timestamp so the opt-in can be shown later if asked.
  const consentLine = smsConsent ? `YES, checked on web form at ${receivedAt} for ${f.phone}` : "No";
  const lead = {
    business: f.business,
    name: f.name,
    phone: f.phone,
    trade: f.trade,
    city: f.city,
    email: f.email || null,
    sms_consent: smsConsent,
    received_at: receivedAt,
    source: "dimensionsevensystems.com",
  };
  const subject = `Build request: ${f.business} (${f.trade}, ${f.city})`;
  const text = [
    `New "Show me my site" request`,
    ``,
    `Business: ${f.business}`,
    `Name: ${f.name}`,
    `Mobile: ${f.phone}`,
    `Trade: ${f.trade}`,
    `City: ${f.city}`,
    `Email: ${f.email || "-"}`,
    `SMS consent: ${consentLine}`,
  ].join("\n");

  const delivered = await deliver({ payload: lead, subject, text, replyTo: f.email || null });

  if (!delivered) {
    return json({ ok: false, message: "We couldn't send that just now." }, 502);
  }
  return json({ ok: true });
};
