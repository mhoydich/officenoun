const $ = (id) => document.getElementById(id), LINK = "https://officenoun.xyz/auld/", say = (s) => { $("said").textContent = s; };
$("print").hidden = false; $("print").addEventListener("click", () => window.print());
$("send").hidden = false; $("send").addEventListener("click", async () => {
  const text = "You only cross your arms on the last verse of Auld Lang Syne. Please read the card before midnight.";
  if (navigator.share) { try { await navigator.share({ title: "In the event of midnight", text, url: LINK }); say("Sent."); } catch (e) { if (e.name !== "AbortError") copy(text); } return; } copy(text);
});
async function copy(text) { try { await navigator.clipboard.writeText(text + " " + LINK); say("Copied. You can paste it to them now."); } catch { say("Here’s the link: officenoun.xyz/auld"); } }
