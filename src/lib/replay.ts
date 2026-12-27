import { env as cfEnv } from "cloudflare:workers";

/**
 * Webinar replays. Jose uploads the recording at /replay/upload; it lives in the R2 bucket bound as
 * REPLAYS and plays at /replay/<date>. The upload is protected by the Worker secret REPLAY_UPLOAD_PASSWORD.
 */

type Range = { offset?: number; length?: number; suffix?: number };
type StoredObject = { size: number; httpEtag: string; range?: Range; uploaded: Date };
type UploadedPart = { partNumber: number; etag: string };
type Multipart = {
  uploadId: string;
  uploadPart(partNumber: number, body: ReadableStream | ArrayBuffer): Promise<UploadedPart>;
  complete(parts: UploadedPart[]): Promise<StoredObject>;
  abort(): Promise<void>;
};
type Bucket = {
  head(key: string): Promise<StoredObject | null>;
  get(key: string, options?: { range?: Headers }): Promise<(StoredObject & { body: ReadableStream }) | null>;
  createMultipartUpload(key: string, options?: { httpMetadata?: { contentType: string } }): Promise<Multipart>;
  resumeMultipartUpload(key: string, uploadId: string): Multipart;
};

const env = cfEnv as unknown as { REPLAYS?: Bucket; REPLAY_UPLOAD_PASSWORD?: string };

export const bucket = () => env.REPLAYS;
export const keyFor = (date: string) => `${date}.mp4`;

/** Pieces stay well under Cloudflare's 100 MB request limit. R2 needs every piece but the last to be the same size. */
export const PART_SIZE = 32 * 1024 * 1024;
export const MAX_SIZE = 5 * 1024 * 1024 * 1024;

export function isDate(value: string | undefined): value is string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T12:00:00Z`);
  return !isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

export const formatDate = (date: string) =>
  new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${date}T12:00:00Z`));

export const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });

const digest = async (text: string) =>
  new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)));

/** Returns a response to send back when the request may not upload, or null when it may. */
export async function refuseUpload(request: Request): Promise<Response | null> {
  const password = env.REPLAY_UPLOAD_PASSWORD || "";
  if (!env.REPLAYS || password.length < 12) {
    return json({ ok: false, message: "Uploads aren't set up yet: the upload password is missing or under 12 characters." }, 503);
  }
  const given = await digest(decodeURIComponent(request.headers.get("x-upload-password") || ""));
  const wanted = await digest(password);
  let diff = 0;
  for (let i = 0; i < wanted.length; i++) diff |= wanted[i] ^ given[i];
  if (diff === 0) return null;
  await new Promise((r) => setTimeout(r, 1000));
  return json({ ok: false, message: "That password isn't right." }, 401);
}
