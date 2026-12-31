/* where the live show is: our own channel, so it needs no key and no account. the channel has other things on for the rest of the
   day, so the page only plays it while the office is open. the show itself is live-lib/open/live.js on the live branch. */
export const SHOW = { hls: "https://live.officenoun.pages.dev/live/office.m3u8" };

export const address = ({ hls } = SHOW) => (/^https:\/\/[a-z0-9-]+\.officenoun\.pages\.dev\/[a-z0-9/_-]+\.m3u8$/.test(hls ?? "") ? hls : "");
