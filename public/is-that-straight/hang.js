/* nine pictures, what you can say about them, and how far the building's gone over */
export const LEANS = [6, -5, 4.5, -7, 5.5, -4], PUSHES = [.68, .37, .15, 0], TAPS = [0, 1, 2, 3, 5, 6, 7, 8], MINE = 4;
/* the building leans the same way as the film the first time, and some other way after that */
export const leaning = (go) => LEANS[go % LEANS.length];
/* nobody ever pushes it by the right amount */
export const nudge = (r = Math.random()) => .5 + 2.1 * r;
export const keep = (a) => Math.max(-14, Math.min(14, a));
export const off = (e) => `${Math.abs(e).toFixed(1)}°`;
export const ending = (e, touched) => !touched ? "Everything’s straight, and you didn’t touch a thing. Nobody ever does that." : Math.abs(e) < .25 ? `Everything’s straight now, including the one in the middle that you did by eye. ${off(e)} off. You’ve done this before.` : `Everything’s straight now except the one in the middle. It’s ${off(e)} off, and that one was you.`;
export const message = (e, touched) => touched ? `i hung nine pictures and they were all crooked. it was the building. (mine was ${off(e)} off.)` : "nine crooked pictures. it was the building.";
/* they're all in the Cleveland Museum of Art, and they're all open access */
export const ART = [
  ["p0.jpg", 620, 410, "The Biglin Brothers Turning the Stake", "Thomas Eakins", "1873", "1927.1984"],
  ["p1.jpg", 420, 314, "Stag at Sharkey’s", "George Bellows", "1909", "1922.1133"],
  ["p2.jpg", 420, 312, "The Burning of the Houses of Lords and Commons, 16 October 1834", "Joseph Mallord William Turner", "1835", "1942.647"],
  ["p3.jpg", 420, 335, "The Large Plane Trees (Road Menders at Saint-Rémy)", "Vincent van Gogh", "1889", "1947.209"],
  ["p4.jpg", 420, 262, "Twilight in the Wilderness", "Frederic Edwin Church", "1860", "1965.233"],
  ["p5.jpg", 341, 420, "A Woman’s Work", "John Sloan", "1912", "1964.160"],
  ["p6.jpg", 420, 259, "View of Florence", "Thomas Cole", "1837", "1961.39"],
  ["p7.jpg", 420, 284, "Mount Starr King, Yosemite", "Albert Bierstadt", "1866", "1922.684"],
  ["p8.jpg", 420, 196, "Water Lilies (Agapanthus)", "Claude Monet", "about 1915 to 1926", "1960.81"],
].map(([file, w, h, title, by, when, no]) => ({ file, w, h, title, by, when, url: `https://clevelandart.org/art/${no}` }));
/* which picture goes in which place, reading across */
export const PLACES = [1, 7, 2, 5, 0, 6, 3, 8, 4];
