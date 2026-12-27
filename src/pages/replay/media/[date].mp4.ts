import type { APIRoute } from "astro";
import { bucket, isDate, keyFor } from "../../../lib/replay";

export const prerender = false;

/** Streams the recording from R2. Players ask for it in ranges, which is what makes skipping ahead work. */
export const GET: APIRoute = async ({ params, request }) => {
  const missing = () => new Response("Not found", { status: 404 });
  if (!isDate(params.date) || !bucket()) return missing();

  const wantsRange = request.headers.has("range");
  const head = await bucket()!.head(keyFor(params.date));
  if (!head) return missing();

  const headers = new Headers({
    "Content-Type": "video/mp4",
    "Accept-Ranges": "bytes",
    "Cache-Control": "private, max-age=3600",
    ETag: head.httpEtag,
    "X-Robots-Tag": "noindex",
  });
  if (request.method === "HEAD") {
    headers.set("Content-Length", String(head.size));
    return new Response(null, { headers });
  }

  let object;
  try {
    object = await bucket()!.get(keyFor(params.date), wantsRange ? { range: request.headers } : undefined);
  } catch {
    headers.set("Content-Range", `bytes */${head.size}`);
    return new Response(null, { status: 416, headers });
  }
  if (!object) return missing();

  if (!wantsRange || !object.range) {
    headers.set("Content-Length", String(object.size));
    return new Response(object.body, { headers });
  }
  const { offset, length, suffix } = object.range;
  const start = offset ?? (suffix ? Math.max(0, object.size - suffix) : 0);
  const count = length ?? object.size - start;
  headers.set("Content-Range", `bytes ${start}-${start + count - 1}/${object.size}`);
  headers.set("Content-Length", String(count));
  return new Response(object.body, { status: 206, headers });
};
