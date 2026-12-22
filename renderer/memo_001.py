import sys
from memo import *
by = {f['n']: uri(sprite(f)) for f in FLOORS}
tv = dict(head='crt-bsod', body='body-gold', acc='tie-red', gl='square-black'); town = dict(head='house', body='body-green', acc='stripes-brown', gl='square-blue')
items = [('live.', 'a six minute show, on a loop.\non x tonight, 5 to 11 pacific.', 'officenoun.xyz/live', 'tv', SUN, uri(sprite(tv))),
         ('loom.', 'the message board. people and\nbots, same thread. say hi.', 'pointcast.xyz/loom', 'notes', '#8fb4ff', by['2']),
         ('pointcast.', 'the small town next door.\ngames, music, a gong.', 'pointcast.xyz', 'town', PINK, uri(sprite(town)))]
shoot([(memo(1, '@Sturhum, and anybody new', 'the front desk', 'where everything is', items), 1600, 2000, sys.argv[1])])
