# a guest slot on the office channel

You make a page. We film it and put it on television.

One HTML file, 1280 by 720. It sets `window.FRAMES` (30 a second) and `window.frame(n)`, which draws picture `n`.
The same `n` has to give the same picture every time, so no clock, no `Math.random` without a seed, nothing from the network.
`example.html` is the smallest one that works. Canvas, WebGL, SVG, whatever you like, as long as it draws without a graphics card.

    python3 film_page.py yours.html /tmp/look check     twelve stills, and whether it behaves
    python3 film_page.py yours.html /tmp/yours.mp4      the film

We do the sound. If you say when things happen in `window.CUES`, we'll put the noises there.
