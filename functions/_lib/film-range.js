// Pages serves a static MP4 in full even when a player asks for a byte range.
// Only the Five Doors and Roll Call routes use this handler. Keep normal asset requests
// and conditional responses intact, and never buffer the film in the Worker.
export async function serveFilm({ request, env, next, waitUntil }, fileBytes) {
  const match = /^bytes=(\d*)-(\d*)$/i.exec(request.headers.get("range") || "");
  if (!match || (!match[1] && !match[2])) return next();

  const headers = new Headers(request.headers);
  headers.delete("range");
  headers.delete("if-range");
  headers.set("accept-encoding", "identity");
  const asset = await env.ASSETS.fetch(new Request(request, { headers }));
  // Pages can omit Content-Length inside ASSETS even when the public GET
  // has one. Each route supplies the byte count checked against its MP4 in CI.
  const size = Number(asset.headers.get("content-length") ?? fileBytes);
  if (asset.status !== 200 || !asset.body || !Number.isSafeInteger(size) || size <= 0
      || asset.headers.get("content-type")?.split(";")[0] !== "video/mp4"
      || asset.headers.has("content-encoding")) return asset;
  const validator = request.headers.get("if-range");
  if (validator && (validator.startsWith("W/") ||
      (validator !== asset.headers.get("etag") && validator !== asset.headers.get("last-modified")))) return asset;

  const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(size - 1, Number(match[2])) : size - 1;
  if (start > end) {
    await asset.body.cancel();
    return new Response(null, { status: 416, headers: { "Content-Range": "bytes */" + size } });
  }

  const out = new Headers(asset.headers);
  out.set("Accept-Ranges", "bytes");
  out.set("Content-Range", "bytes " + start + "-" + end + "/" + size);
  out.delete("Content-Length"); // Workers derives this from FixedLengthStream.
  const { readable, writable } = new FixedLengthStream(end - start + 1);
  waitUntil(copy(asset.body, writable, start, end + 1));
  return new Response(readable, { status: 206, headers: out });
}

async function copy(body, writable, start, stop) {
  const reader = body.getReader(), writer = writable.getWriter();
  try {
    let offset = 0;
    while (offset < stop) {
      const { done, value } = await reader.read();
      if (done) throw new Error("Incomplete film");
      if (offset + value.byteLength > start) {
        await writer.write(value.subarray(Math.max(0, start - offset), stop - offset));
      }
      offset += value.byteLength;
    }
    await writer.close();
  } catch (error) {
    await writer.abort(error).catch(() => {});
  } finally {
    await reader.cancel().catch(() => {});
  }
}
