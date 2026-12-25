import type { APIRoute } from "astro";
import { bucket, isDate, json, keyFor, PART_SIZE, refuseUpload } from "../../../lib/replay";

export const prerender = false;

/** Stores one piece of the recording, streamed straight through so it never fills the Worker's memory. */
export const PUT: APIRoute = async ({ request, url }) => {
  const refused = await refuseUpload(request);
  if (refused) return refused;

  const date = url.searchParams.get("date") || "";
  const uploadId = url.searchParams.get("uploadId");
  const part = Number(url.searchParams.get("part"));
  if (!isDate(date) || !uploadId || !Number.isInteger(part) || part < 1 || part > 10000 || !request.body) {
    return json({ ok: false, message: "Bad upload request." }, 400);
  }
  if (Number(request.headers.get("content-length")) > PART_SIZE) {
    return json({ ok: false, message: "That piece is too large." }, 413);
  }
  try {
    const stored = await bucket()!
      .resumeMultipartUpload(keyFor(date), uploadId)
      .uploadPart(part, request.body);
    return json({ ok: true, partNumber: stored.partNumber, etag: stored.etag });
  } catch (err) {
    console.error("Replay piece failed:", err);
    return json({ ok: false, message: "A piece of the video didn't upload." }, 502);
  }
};
