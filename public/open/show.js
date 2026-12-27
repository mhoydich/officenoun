/* where the live show is: our own channel, so it needs no key and no account. it's empty until the morning show is really on
   there, because the rest of the day's programme isn't this one. that day, put this in and it plays at the top while the
   office is open: https://live.officenoun.pages.dev/live/office.m3u8 */
export const SHOW = { hls: "" };

export const address = ({ hls } = SHOW) => (/^https:\/\/[a-z0-9-]+\.officenoun\.pages\.dev\/[a-z0-9/_-]+\.m3u8$/.test(hls ?? "") ? hls : "");
