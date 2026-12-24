/* the certificate, 1080 by 1350 */
import { plain, num } from "./words.js";
import { noun, stand } from "../cabinet/noun.js";

export const WHO = { body: "blue sky", head: "owl", glasses: "square black" };
function wrap(g, text, width) {
  const rows = [""];
  for (const w of text.split(" ")) { const next = rows.at(-1) ? rows.at(-1) + " " + w : w; if (g.measureText(next).width > width && rows.at(-1)) rows.push(w); else rows[rows.length - 1] = next; }
  return rows;
}
export function certificate(canvas, { read, last, honest, date }, staff) {
  canvas.width = 1080; canvas.height = 1350;
  const g = canvas.getContext("2d"), ink = "#13204d";
  g.fillStyle = "#fbf8f0"; g.fillRect(0, 0, 1080, 1350);
  g.strokeStyle = ink; g.lineWidth = 6; g.strokeRect(36, 36, 1008, 1278); g.lineWidth = 2; g.strokeRect(52, 52, 976, 1246);
  g.fillStyle = ink; g.textAlign = "center"; g.textBaseline = "alphabetic";
  const line = (text, y, size, weight = 500) => { g.font = `${weight} ${size}px Jost, Futura, sans-serif`; g.fillText(text, 540, y); };
  line("this is to say that somebody read", 210, 46);
  line(num(read), 420, 210, 700);
  line(read === 1 ? "clause of our terms and conditions" : "clauses of our terms and conditions", 520, 46);
  line("and agreed anyway.", 588, 46);
  if (honest) line("they got there by reading. the button gave up.", 660, 32);
  g.font = "500 28px Jost, Futura, sans-serif";
  wrap(g, `the last one they saw: ${num(last)}. ${plain(last)}`, 860).slice(0, 6).forEach((t, i) => g.fillText(t, 540, 750 + i * 40));
  if (staff) stand(g, noun(staff, WHO), 300, 1170, 8);
  /* the stamp */
  g.save(); g.translate(770, 1060); g.rotate(-.18); g.strokeStyle = g.fillStyle = "#b8351c";
  g.lineWidth = 8; g.beginPath(); g.arc(0, 0, 118, 0, 7); g.stroke(); g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 100, 0, 7); g.stroke();
  g.font = "700 46px Jost, Futura, sans-serif"; g.fillText("agreed", 0, 6); g.font = "500 24px Jost, Futura, sans-serif"; g.fillText("more or less", 0, 44);
  g.restore();
  g.fillStyle = ink; line(date, 1225, 30);
  g.font = "500 28px Jost, Futura, sans-serif";
  g.textAlign = "left"; g.fillText("@officenoun", 84, 1274); g.textAlign = "right"; g.fillText("officenoun.xyz/agree", 996, 1274);
}
