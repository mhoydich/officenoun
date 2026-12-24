"""germany: an application for admission to the office, in triplicate.   python3 de.py"""
from common3 import *
fonts('courier-prime/700', 'courier-prime/400', 'oswald/600', 'ibm-plex-mono/600', 'ibm-plex-mono/700')
S, TY, M = "'Liberation Sans'", "'Courier Prime'", "'IBM Plex Mono'"
BK, BLUE, RED, VIOLET, SHEET = '#161616', '#1f3da8', '#c2201a', '#4a2f9a', '#fbfbf6'
def box(x, y, w, h, sw=2.5, fill='none', c=BK): return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{fill}" stroke="{c}" stroke-width="{sw}"/>'
def check(x, y): return box(x, y, 40, 40, 3, '#fff') + f'<path d="M{x + 5} {y + 7}L{x + 37} {y + 36}M{x + 36} {y + 4}L{x + 4} {y + 38}" stroke="{BLUE}" stroke-width="4.5" stroke-linecap="round" filter="url(#ink)"/>'
def B(x, y, s, size, fill=BK, **k): return T(x, y, s, size, fill, S, 700, **k)
def R(x, y, s, size, fill=BK, **k): return T(x, y, s, size, fill, S, 400, **k)

o = '<defs><filter id="ink" filterUnits="userSpaceOnUse" x="0" y="0" width="1200" height="1500"><feTurbulence type="fractalNoise" baseFrequency=".12" seed="9"/><feDisplacementMap in="SourceGraphic" scale="3"/></filter>'
o += '<filter id="stamp" filterUnits="userSpaceOnUse" x="0" y="0" width="1200" height="1500"><feTurbulence type="fractalNoise" baseFrequency=".28" numOctaves="2" seed="3" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -7 4.6" result="m"/><feComposite in="SourceGraphic" in2="m" operator="in"/></filter></defs>'
o += f'<rect width="{W}" height="{H}" fill="#8f9c8b"/>'
# two carbon copies under the top sheet
o += '<g transform="rotate(1.7 600 750)"><rect x="50" y="30" width="1120" height="1442" fill="#f6dc6a"/>' + T(1150, 1000, 'Blatt 3 (gelb): für Ihre Unterlagen', 20, '#5c4a00', S, 700, 'middle', extra='transform="rotate(-90 1150 1000)"') + '</g>'
o += '<g transform="rotate(.8 600 750)"><rect x="40" y="28" width="1120" height="1442" fill="#f3b7bb"/>' + T(1142, 450, 'Blatt 2 (rosa): für die Ablage', 20, '#6d2630', S, 700, 'middle', extra='transform="rotate(-90 1142 450)"') + '</g>'
o += f'<rect x="30" y="28" width="1094" height="1446" fill="#000" opacity=".18"/><rect x="24" y="22" width="1094" height="1446" fill="{SHEET}"/>'
# punch holes
o += ''.join(f'<circle cx="46" cy="{y}" r="11" fill="#8f9c8b" stroke="#bbb" stroke-width="2"/>' for y in (600, 890))
L, Rr = 74, 1084
o += B(L, 62, 'Büroamt Office Noun · Zimmer 24', 24) + R(L, 92, 'Formular ON-24/1 · dreifach · Blatt 1 (weiß): für das Büro', 21, '#444')
# queue number
o += '<g transform="rotate(3.5 975 140)"><rect x="866" y="48" width="220" height="188" fill="#000" opacity=".15" transform="translate(5 6)"/><path d="M866 48H1086V226l-11 10-11-10-11 10-11-10-11 10-11-10-11 10-11-10-11 10-11-10-11 10-11-10-11 10-11-10-11 10-11-10-11 10-11-10-11 10-11-10Z" fill="#ffd93b"/>'
o += B(976, 80, 'WARTENUMMER', 23, a='middle') + T(976, 176, '0024', 92, BK, 'Oswald', 600, 'middle') + B(976, 214, 'Bitte Platz nehmen.', 20, a='middle') + '</g>'
# title
o += B(L, 180, 'Antrag auf Aufnahme', 76, mx=750) + B(L, 262, 'in das Büro', 76)
o += R(L, 306, 'Kommen Sie doch dazu. Formlos geht leider nicht.', 34, mx=700)
# the plain line, in its own box
o += box(L, 330, 1010, 112, 5, '#fff3b0', RED) + box(L + 9, 339, 992, 94, 1.5, 'none', RED)
o += B(579, 379, 'HINWEIS: Das ist keine echte Stelle.', 39, RED, a='middle', mx=970)
o += B(579, 420, 'Kein Gehalt, kein Vorstellungsgespräch, nichts auszufüllen.', 32, BK, a='middle', mx=970)
o += R(L, 478, 'Bitte trotzdem in DRUCKBUCHSTABEN ausfüllen.', 24) + R(Rr, 478, 'Zutreffendes ist bereits angekreuzt.', 20, '#444', a='end')
def section(y, h, n, title):
    return box(L, y, 1010, h) + f'<rect x="{L}" y="{y}" width="76" height="{h}" fill="#e3e3dc" stroke="{BK}" stroke-width="2.5"/>' + B(L + 38, y + 62, n, 52, a='middle') + B(174, y + 48, title, 36, mx=830) + check(1026, y + 14)
o += section(496, 118, '1', 'Solana-Adresse besorgen') + T(174, 596, 'phantom.com/download', 40, BLUE, M, 700)
o += section(614, 118, '2', 'Tezos-Adresse besorgen') + T(174, 714, 'wallet.kukai.app', 40, BLUE, M, 700)
o += section(732, 252, '3', 'Eine der Adressen als Antwort schreiben')
o += B(174, 832, 'Das Feiertagspaket ist kostenlos. Eines pro Person.', 34, RED, mx=880)
o += f'<path d="M174 856H1062" stroke="{BK}" stroke-width="1.5" stroke-dasharray="5 5"/>' + R(174, 892, 'Anlage (liegt nicht bei, wird zugeschickt):', 22, '#444')
o += T(174, 930, 'Solana: 1 OFFICENOUN, 1 TEAMMOON, 100 TEAMOO, zwei Cent', 30, BK, TY, 700, mx=890) + T(174, 966, 'Tezos: ein Office-Noun-Bild', 30, BK, TY, 700)
o += section(984, 228, '4', 'Wir sind auch auf pump.fun')
o += R(174, 1066, 'Groß- und Kleinschreibung beachten (Ausnahme von den Druckbuchstaben).', 22, '#444', mx=880)
for i, ch in enumerate(CA):
    x = 174 + (i % 22) * 40.5; y = 1078 + (i // 22) * 64
    o += box(x, y, 40.5, 56, 1.5, '#fff', '#c2201a') + T(x + 20.25, y + 40, ch, 36, BK, M, 700, 'middle')
# only the office writes here
o += box(L, 1230, 250, 222, 2.5, '#e3e3dc') + B(L + 12, 1256, 'Nur vom Amt auszufüllen', 19, mx=228) + nsvg(('foggrey', 'stapler', 'square-black'), 119, 1262, 5) + R(199, 1442, 'Sachbearbeitung', 19, a='middle')
o += B(350, 1262, 'Belehrung', 24) 
o += R(350, 1298, 'Dies ist ein Memecoin und verspricht nichts.', 30, mx=730)
o += R(350, 1336, 'Niemand aus dem Büro fragt nach Passwörtern', 30, mx=730) + R(350, 1372, 'oder geheimen Wörtern.', 30, mx=730)
o += f'<path d="M350 1420H720" stroke="{BK}" stroke-width="1.5"/>' + T(372, 1414, 'i. A.  M. Muster', 30, BLUE, TY, 400, extra='filter="url(#ink)" transform="rotate(-3 372 1414)"') + R(350, 1444, 'Unterschrift (entfällt)  ·  @officenoun', 21)
# stamps
def stamp(cx, cy, a, c, w, h, l1, l2, s1, s2):
    return f'<g transform="rotate({a} {cx} {cy})" filter="url(#stamp)" opacity=".9">' + box(cx - w / 2, cy - h / 2, w, h, 7, 'none', c) + T(cx, cy - 2, l1, s1, c, 'Oswald', 600, 'middle') + T(cx, cy + h / 2 - 14, l2, s2, c, TY, 700, 'middle') + '</g>'
o += stamp(945, 1398, -5, RED, 270, 92, 'GEBÜHRENFREI', 'gilt für alles', 40, 24)
o += stamp(952, 283, 5, VIOLET, 240, 86, 'EINGEGANGEN', '24. DEZ. 2026', 38, 30)
im = render(o)
save(paper(im, 5, .022))
