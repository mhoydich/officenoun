/* where the live show is. the channel hasn't been opened yet, so this is empty and the page shows the board instead.
   put in the youtube channel's id (it starts with UC), or one video's id, and the show plays at the top while it's on. */
export const SHOW = { channel: "", video: "" };

export function address({ channel, video } = SHOW) {
  const base = "https://www.youtube-nocookie.com/embed/", rest = "autoplay=1&mute=1&playsinline=1&rel=0";
  if (/^[\w-]{11}$/.test(video)) return `${base}${video}?${rest}`;
  if (/^UC[\w-]{22}$/.test(channel)) return `${base}live_stream?channel=${channel}&${rest}`;
  return "";
}
