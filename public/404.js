/* things that have moved. if you came for one of them, this takes you there */
const film = /^\/films\/clips\/([\w-]+\.mp4)$/.exec(location.pathname);
if (film) location.replace(`https://live.officenoun.pages.dev/live/films/${film[1]}${location.hash}`);
