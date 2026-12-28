/* A local PNG, made only from the visitor's own Noun and impressions. */
function visitorCard(desk) {
  const popup = desk.root.querySelector(".souvenir"), paper = popup.querySelector(".ticket");
  const g = paper.getContext("2d"), save = popup.querySelector(".save");
  const black = "#191925", blue = "#273dae", red = "#c22a25", kraft = "#faf5e5";
  const rect = (x, y, w, h, ink = black) => { g.fillStyle = ink; g.fillRect(x, y, w, h); };
  function text(words, x, y, size, width, ink = black, weight = 700) {
    g.font = weight + " " + size + "px Menlo,monospace";
    g.fillStyle = ink;
    g.fillText(words, x, y, width);
  }
  function strike(k, ink, day, x, y, size, tilt) {
    const art = inked(k, ink, day, .6, 420);
    g.save();
    g.translate(x, y);
    g.rotate(tilt * Math.PI / 180);
    g.globalCompositeOperation = "multiply";
    g.drawImage(art, -size / 2, -size / 2, size, size);
    g.restore();
  }
  function print() {
    const day = dayOf(), me = desk.me.nounId;
    const mine = desk.stamps.prints.filter((p) => ["me", "kept"].includes(p.by) && p.k !== ADMITTED && p.day === day).slice(-3);
    const number = String(desk.today).padStart(3, "0");
    const accent = desk.part === "night" ? "#c1c4e8" : desk.part === "evening" ? "#f4cdbb" : "#d5dfef";
    rect(0, 0, 1200, 800, kraft);
    // The strip at the right tears off along the perforations.
    rect(0, 0, 1200, 18, blue);
    rect(0, 782, 1200, 18, blue);
    rect(982, 18, 218, 764, "#f3e6bd");
    for (let y = 24; y < 782; y += 20) rect(980, y, 3, 10);
    for (let y = 45; y < 180; y += 17) rect(1012, y, 156, 7, red);
    text("OFFICE NOUN", 52, 109, 68, 540, black, 900);
    text("VISITOR CARD", 616, 96, 38, 330, blue);
    rect(50, 138, 882, 4);
    rect(50, 182, 416, 422);
    rect(54, 186, 408, 414, accent);
    g.imageSmoothingEnabled = false;
    g.drawImage(face(me).day.right, 66, 208, 384, 384);
    g.imageSmoothingEnabled = true;
    rect(54, 592, 408, 8, "#99523a");
    text("YOUR NOUN  /  " + String(me).padStart(4, "0"), 54, 653, 30, 410);
    text("ON THE WALL", 519, 210, 26, 390, "#575965");
    strike(ADMITTED, blue, day, 730, 363, 332, -9);
    for (let i = 0; i < 3; i++) {
      const x = 518 + i * 143;
      g.strokeStyle = "#999580"; g.lineWidth = 2; g.setLineDash([5, 7]); g.strokeRect(x, 539, 122, 118); g.setLineDash([]);
      const p = mine[i];
      if (p) strike(p.k, INKS[p.ink].light, day, x + 61, 598, 118, p.turn);
    }
    rect(50, 688, 882, 3);
    text("officenoun.xyz", 52, 748, 30, 390);
    text("A DAY AT THE OFFICE", 524, 747, 30, 414, "#575965");
    text("DAY", 1024, 252, 37, 143, red);
    text(number, 1007, 341, 82, 170, black);
    rect(1015, 383, 152, 3);
    g.imageSmoothingEnabled = false;
    g.drawImage(face(desk.today).day.right, 1010, 427, 160, 160);
    g.imageSmoothingEnabled = true;
    text("ON DUTY", 1020, 631, 29, 145);
    for (let y = 682; y <= 754; y += 17) rect(1012, y, 156, 7, red);
    popup.querySelector(".caption").textContent = mine.length ? "Your last " + (mine.length === 1 ? "stamp" : mine.length + " stamps") + " from today. Made on this device." : "Stamp the wall to fill the three spaces on your card.";
    paper.setAttribute("aria-label", "Office Noun visitor card, day " + desk.today + ", your Noun " + me + ", stamps " + (mine.map((p) => CARVED[p.k].n).join(", ") || "none yet"));
    save.download = "office-noun-day-" + number + "-visitor-" + me + ".png";
    save.href = paper.toDataURL("image/png");
  }
  desk.root.querySelector(".pass").addEventListener("click", () => { print(); popup.showModal(); });
  popup.querySelector(".decorate").addEventListener("click", () => {
    popup.close();
    if (desk.quiet) desk.dom.fold.click();
    desk.pickUp(true);
    desk.dom.faces.querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
  });
}
