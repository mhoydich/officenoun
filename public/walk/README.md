# the walk home

How was your day? Draw it with a finger and it becomes the hill somebody walks home on.

- `paint.js` paints the picture, one brushstroke at a time, from a line and a kind of light. No picture files, no model.
- `day.js` turns a finger's line or a coin's last 24 hours into a day, decides what kind it was, and folds it into a link.
- `walk.js` is the page: drawing, painting, walking, sending.
- `days.json` and `days/` are the office coin's own days. After midnight, Pacific: `node scripts/walk-days.mjs`, then take the pictures at `?day=2026-12-26&still=1`.

The hill is the price, smoothed. A small day is a bump, a big day fills the picture (`riseOf`). A coin is looked up by its address and never by its name, because names get copied. What people draw stays on their phone unless they send the link.

Whole Nouns only. Code, pictures and Nouns are CC0. Not affiliated with Nouns DAO.
