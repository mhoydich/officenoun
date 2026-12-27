// A failed font must never silently turn into a saved substitute.
export async function readyFonts(fonts) {
  await Promise.all([...fonts].map(face => face.load()));
  await fonts.ready;
}
const bytes = new Map();
export function fontBytes(url, fetcher = fetch) {
  if (!bytes.has(url)) bytes.set(url, (async () => {
    const response = await fetcher(url);
    if (!response.ok) throw Error('Font unavailable');
    const data = new Uint8Array(await response.arrayBuffer());
    let value = '';
    for (let i = 0; i < data.length; i += 8192) value += String.fromCharCode(...data.subarray(i, i + 8192));
    return btoa(value);
  })().catch(error => { bytes.delete(url); throw error; }));
  return bytes.get(url);
}
