import { env as cfEnv } from "cloudflare:workers";
import { site } from "../data/site";

export function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

interface Delivery {
  /** JSON sent to LEAD_WEBHOOK_URL (n8n). */
  payload: Record<string, unknown>;
  subject: string;
  text: string;
  replyTo?: string | null;
}

/**
 * Sends a form submission to whichever is configured (Worker secrets): LEAD_WEBHOOK_URL (JSON POST, e.g. n8n) and/or
 * RESEND_API_KEY (email). With neither set it only logs, which is fine locally but loses leads in production.
 * Returns true if at least one delivery worked.
 */
export async function deliver({ payload, subject, text, replyTo }: Delivery): Promise<boolean> {
  const env = cfEnv as unknown as Record<string, string | undefined>;
  const apiKey = env?.RESEND_API_KEY;
  const webhook = env?.LEAD_WEBHOOK_URL;
  let delivered = false;

  if (webhook) {
    try {
      const res = await fetch(webhook, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(env?.LEAD_WEBHOOK_SECRET ? { "X-Webhook-Secret": env.LEAD_WEBHOOK_SECRET } : {}),
        },
        body: JSON.stringify(payload),
      });
      delivered ||= res.ok;
      if (!res.ok) console.error("Lead webhook error:", res.status, await res.text());
    } catch (err) {
      console.error("Lead webhook failed:", err);
    }
  }

  if (apiKey) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          from: env?.CONTACT_FROM_EMAIL || "D7 Website <onboarding@resend.dev>",
          to: [env?.CONTACT_TO_EMAIL || site.email],
          ...(replyTo ? { reply_to: replyTo } : {}),
          subject,
          text,
        }),
      });
      delivered ||= res.ok;
      if (!res.ok) console.error("Resend error:", await res.text());
    } catch (err) {
      console.error("Email send failed:", err);
    }
  }

  if (!webhook && !apiKey) {
    // Nothing configured (local dev): accept and log so the form still works.
    console.info("[lead]", text);
    delivered = true;
  }

  return delivered;
}
