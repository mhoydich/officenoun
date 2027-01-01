/* fetched when you pick the phone up, and not before */
export const bytes = async (f) => (await fetch(new URL(f, import.meta.url))).arrayBuffer();
