import sys
from memo import *
import memo as page
base = page.figure
def figure(k):
    if k == 'plaque': return f'<rect x="6" y="40" width="188" height="104" fill="{INK}"/><rect x="16" y="50" width="168" height="84" fill="none" stroke="{SUN}" stroke-width="4"/>' + ''.join(T(100, 78 + i * 22, s, 19, 600, SUN, 'middle', fam='Plex') for i, s in enumerate(('8eR2JE36nE1J4', 'DDYJugm5yCE4n', 'xEtkfkoS5eCmc'))) + f'<path d="M40 144V200M160 144V200" stroke="{INK}" stroke-width="10"/>'
    if k == 'badge': return f'<path d="M58 0L100 52L142 0" fill="none" stroke="{INK}" stroke-width="9"/><rect x="26" y="46" width="148" height="154" rx="10" fill="{CREAM}"/><rect x="26" y="46" width="148" height="46" rx="10" fill="{CORAL}"/>' + T(100, 79, 'hello', 32, 700, INK, 'middle') + T(100, 134, 'i made', 34, 700, INK, 'middle') + T(100, 172, 'this', 34, 700, INK, 'middle')
    if k == 'doors': return f'<rect x="4" y="4" width="192" height="196" fill="{INK}"/><rect x="16" y="34" width="40" height="166" fill="{SUN}"/><rect x="144" y="34" width="40" height="166" fill="{SUN}"/><rect x="56" y="34" width="88" height="166" fill="{CREAM}"/><path d="M100 60L130 98H112V150H88V98H70Z" fill="{RED}"/><circle cx="100" cy="19" r="8" fill="{CORAL}"/>'
    return base(k)
page.figure = figure
n = lambda h, b, a, g: uri(sprite(dict(head=h, body=b, acc=a, gl=g)))
items = [('address.', 'all of it, big enough to read.\nnot just the last four.', '', 'plaque', '#8fb4ff', n('mailbox', 'body-gold', 'tie-red', 'square-black')), ('people.', 'who made it, and what they hold.\nskip it and the card tells on you.', '', 'badge', MINT, n('mirror', 'body-red', 'none', 'square-blue')), ('doors.', 'somewhere to go that isn\'t\na chart.', 'officenoun.xyz/card', 'doors', PINK, n('lock', 'body-teal', 'stripes-blit', 'square-red'))]
shoot([(page.memo(3, 'anybody with a coin', 'the front desk', 'how to make it a calling card', items), 1600, 2000, sys.argv[1])])
