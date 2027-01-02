/* the long films moved to the channel's host, so the office site has room. old addresses still get there */
export const onRequest = ({ params }) => Response.redirect(`https://live.officenoun.pages.dev/live/films/${encodeURIComponent(params.name)}`, 301);
