"""floor13's calling card:  python3 card_13.py out.png"""
import sys
import calling_card as cc
from floors import *
C = lambda h, b, a, g, bg, n='x': dict(head=h, body=b, acc=a, gl=g, bg=bg, n=n)
cc.FLOORS = list(reversed([C('bell', 'body-peachy-a', 'tie-red', 'square-black', INK), C('ghost-B', 'body-computerblue', 'none', 'square-red', MINT), C('raven', 'body-gold', 'tie-black-on-white', 'square-orange', '#ffd994'), C('crystalball', 'body-red', 'none', 'square-blue', CORAL),
                           C('moon', 'body-purple', 'none', 'square-yellow-saturated', '#33488f'), C('owl', 'body-green', 'stripes-brown', 'square-black', PINK), C('lock', 'body-teal', 'tie-red', 'square-red', '#fff3d6')]))
FACTS = [('made', ['friday, november 13, 2026, on pump.fun']), ('by', ['office noun: one person and a lot of bots']), ('supply', ['about 997 million. nobody can make more.']), ('people', ['15 holders on december 22, 2026']),
         ('us', ['we made it and we hold some. on dec 22 our own', 'timers bought about a penny every five minutes.']), ('beware', ["no airdrop, no claim page. if a post offers one, it isn't us."])]
PLACES = [('officenoun.xyz/13', 'thirteen things that happened here'), ('officenoun.xyz/desk', 'facts and risk'), ('officenoun.xyz/live', "the show. floor 13 is in it"), ('officenoun.xyz/upstairs', 'the floors the elevator admits to')]
shoot([(cc.calling('$FLOOR13', 'DWcwrJcuFCdW3154P46gEi6RFnBUaxE5eYmeB5uGCbtc', 'the 13th floor', FACTS, PLACES, uri(sprite(C('bell', 'body-peachy-a', 'tie-red', 'square-black', INK)))), 1600, 2000, sys.argv[1])])
