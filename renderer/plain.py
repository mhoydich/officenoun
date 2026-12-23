"""a plate with no coin on it, for rooms where that would be rude.   python3 plain.py outdir octopus"""
from school4 import *
import school
_frame = school.frame
def no_coin(*a, **k): k['coin'] = False; k['tail'] = 'drawn entirely in code'; return _frame(*a, **k)
import school2, school3, school4
for m in (school, school2, school3, school4): m.frame = no_coin
if __name__ == '__main__':
    for k in sys.argv[2:]:
        PL[k].__globals__['frame'] = no_coin; shoot([(PL[k](), W, H, f'/tmp/np-{k}.png')]); Image.open(f'/tmp/np-{k}.png').convert('RGB').quantize(240, dither=0).save(f'{sys.argv[1]}/plain-{k}.png')
