import type { APIRoute } from "astro";
import { env as cfEnv } from "cloudflare:workers";
import { upcomingSessions, formatSession } from "../../data/webinar";

export const prerender = false;

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json" } });

const FIELDS = ["name", "email", "school", "role", "worry", "concern", "website", "started"] as const;
type Fields = Record<(typeof FIELDS)[number], string>;

/**
 * Webinar sign-up. Saves to Jose's Google Sheet through its Apps Script web app.
 * Worker settings: WEBINAR_SHEET_URL (the web app URL) and WEBINAR_SHEET_SECRET (same value as the script's SECRET).
 */
export const POST: APIRoute = async ({ request }) => {
  let f: Fields;
  try {
    const form = await request.formData();
    f = Object.fromEntries(FIELDS.map((k) => [k, String(form.get(k) || "").trim()])) as Fields;
  } catch {
    return json({ ok: false, message: "Something went wrong. Please try again." }, 400);
  }

  // Spam checks: bots fill the hidden "website" field or submit within seconds. Pretend it worked.
  const elapsed = Date.now() - Number(f.started || 0);
  if (f.website || !f.started || elapsed < 3000) return json({ ok: true });

  if (!f.name || !f.email || !f.school) {
    return json({ ok: false, message: "Please fill in your name, work email and school." }, 400);
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) {
    return json({ ok: false, message: "That email doesn't look right." }, 400);
  }
  if (f.concern && !/^[1-5]$/.test(f.concern)) f.concern = "";
  if ([f.name, f.email, f.school, f.role].some((v) => v.length > 200) || f.worry.length > 2000) {
    return json({ ok: false, message: "One of your answers is too long." }, 400);
  }

  const [next] = upcomingSessions();
  if (!next) return json({ ok: false, message: "There's no session scheduled right now." }, 400);

  const env = cfEnv as unknown as Record<string, string | undefined>;
  if (!env?.WEBINAR_SHEET_URL) {
    return json({ ok: false, message: "Sign-up isn't connected yet, so nothing was saved." }, 503);
  }

  try {
    const res = await fetch(env.WEBINAR_SHEET_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        secret: env.WEBINAR_SHEET_SECRET || "",
        session: formatSession(next),
        sessionStart: next.toISOString(),
        name: f.name,
        email: f.email,
        school: f.school,
        role: f.role,
        worry: f.worry,
        concern: f.concern,
      }),
    });
    const out = (await res.json().catch(() => null)) as { ok?: boolean; meetLink?: string } | null;
    if (!res.ok || !out?.ok) throw new Error(`Sheet answered ${res.status}`);
    return json({ ok: true, session: formatSession(next), meetLink: out.meetLink || "" });
  } catch (err) {
    console.error("Webinar sign-up failed:", err);
    return json(
      { ok: false, message: "We couldn't save your seat just now. Please try again in a minute." },
      502,
    );
  }
};
