import type { APIRoute } from "astro";
import { bucket, isDate, json, keyFor, MAX_SIZE, PART_SIZE, refuseUpload } from "../../../lib/replay";

export const prerender = false;

/** Begins an upload. Asks before replacing a replay that is already there. */
export const POST: APIRoute = async ({ request }) => {
  const refused = await refuseUpload(request);
  if (refused) return refused;

  const { date, size, replace } = (await request.json().catch(() => ({}))) as {
    date?: string;
    size?: number;
    replace?: boolean;
  };
  if (!isDate(date)) return json({ ok: false, message: "Pick the webinar date." }, 400);
  if (!size || size > MAX_SIZE) return json({ ok: false, message: "The recording has to be under 5 GB." }, 400);
  if (!replace && (await bucket()!.head(keyFor(date)))) {
    return json({ ok: false, exists: true, message: "There's already a replay for that date." }, 409);
  }

  const upload = await bucket()!.createMultipartUpload(keyFor(date), { httpMetadata: { contentType: "video/mp4" } });
  return json({ ok: true, uploadId: upload.uploadId, partSize: PART_SIZE });
};
