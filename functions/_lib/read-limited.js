/* Limit the bytes we actually read, including chunked or compressed responses. */
export async function readLimited(message, limit) {
  const body = message.body;
  if (!body) throw Error("empty-body");
  const reader = body.getReader();
  let size = 0, text = "";
  const decoder = new TextDecoder("utf-8", { fatal: true });
  try {
    if (Number(message.headers.get("content-length")) > limit) throw Error("body-too-large");
    for (;;) {
      const { value, done } = await reader.read();
      if (done) return text + decoder.decode();
      size += value.byteLength;
      if (size > limit) throw Error("body-too-large");
      text += decoder.decode(value, { stream: true });
    }
  } catch (error) {
    await reader.cancel().catch(() => {});
    throw error;
  } finally {
    reader.releaseLock();
  }
}

export async function readJson(message, limit = 64 * 1024) {
  return JSON.parse(await readLimited(message, limit));
}
