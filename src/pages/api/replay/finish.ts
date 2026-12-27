import type { APIRoute } from "astro";
import { bucket, isDate, json, keyFor, refuseUpload } from "../../../lib/replay";

export const prerender = false;

/** Joins the pieces and puts the replay page live, or throws the pieces away when `cancel` is set. */
export const POST: APIRoute = async ({ request }) => {
  const refused = await refuseUpload(request);
  if (refused) return refused;

  const { date, uploadId, parts, size, cancel } = (await request.json().catch(() => ({}))) as {
    date?: string;
    uploadId?: string;
    parts?: { partNumber: number; etag: string }[];
    size?: number;
    cancel?: boolean;
  };
  if (!isDate(date) || !uploadId) return json({ ok: false, message: "Bad upload request." }, 400);
  const upload = bucket()!.resumeMultipartUpload(keyFor(date), uploadId);
  try {
    if (cancel) {
      await upload.abort();
      return json({ ok: true });
    }
    const stored = await upload.complete((parts || []).sort((a, b) => a.partNumber - b.partNumber));
    if (stored.size !== size) throw new Error(`Stored ${stored.size} of ${size} bytes`);
    return json({ ok: true, path: `/replay/${date}` });
  } catch (err) {
    console.error("Replay finish failed:", err);
    return json({ ok: false, message: "The video uploaded but couldn't be put together. Please try again." }, 502);
  }
};
