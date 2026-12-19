import type { APIRoute } from "astro";
import { deliver, json } from "../../lib/deliver";

export const prerender = false;

const FIELDS = ["name", "role", "school", "email", "phone", "size", "message", "website"] as const;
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

  if (!f.name || !f.role || !f.school || !f.email || !f.size) {
    return json({ ok: false, message: "Please fill in every field marked *." }, 400);
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) {
    return json({ ok: false, message: "That email doesn't look right." }, 400);
  }
  if (f.phone && f.phone.replace(/\D/g, "").length < 10) {
    return json({ ok: false, message: "Please enter a 10-digit phone number, or leave it blank." }, 400);
  }
  if (f.message.length > 2000) {
    return json({ ok: false, message: "Please keep the note under 2,000 characters." }, 400);
  }

  const lead = {
    type: "tefa_health_check",
    name: f.name,
    role: f.role,
    school: f.school,
    email: f.email,
    phone: f.phone || null,
    size: f.size,
    message: f.message || null,
    received_at: new Date().toISOString(),
    source: "dimensionsevensystems.com",
  };
  const subject = `TEFA health check: ${f.school} (${f.size})`;
  const text = [
    `New TEFA health check request`,
    ``,
    `Name: ${f.name}`,
    `Role: ${f.role}`,
    `School: ${f.school}`,
    `Email: ${f.email}`,
    `Phone: ${f.phone || "-"}`,
    `TEFA students: ${f.size}`,
    ``,
    f.message || "(no note)",
  ].join("\n");

  const delivered = await deliver({ payload: lead, subject, text, replyTo: f.email });

  if (!delivered) {
    return json({ ok: false, message: "We couldn't send that just now." }, 502);
  }
  return json({ ok: true });
};
