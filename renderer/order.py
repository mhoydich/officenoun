import json
L=json.load(open('list.json')); D={(o['c'],o['t']):o for o in json.load(open('art-lines.json'))['lines']}
Q={'frog':[[0,5],[3,4],[1,2],[65,67],[106,107],[108,109],[110,111],[112,128]],
'skeleton':[[11,68],[69],[70,100],[101],[102],[103,104],[105],[126]],
'dozen':[[62],[63,64],[92],[93],[94,95],[96],[97,98],[127]],
'present':[[91],[113],[114],[115],[116],[117],[122],[124]],
'cat':[[10,26],[37,34],[119,52],[120,83],[49,55],[79,54],[76,43],[13,82]],
'animal':[[57,17,39],[90,53],[59,31,81],[22,38],[118,32,21],[44,84],[88,50,23],[19,123]],
'place':[[60,30],[35,14],[36,78],[51,121,16],[74,86],[85,42],[75,71],[72,77,41]],
'thing':[[6,29,12],[7,9,58,47],[8,40,56],[48,61,18,24],[45,20,25],[33,46,129,27],[73,130,89],[28,15,80,87]]}
START=['frog','cat','thing','place','animal','skeleton','thing','cat']
def reel(r):
    left={k:list(v[r]) for k,v in Q.items()}; out=[]; last=[]
    k=START[r]
    while any(left.values()):
        out.append(left[k].pop(0)); last=(last+[k])[-3:]
        c=sorted([x for x in left if left[x]],key=lambda x:(x in last[-1:],x in last,-len(left[x]),list(Q).index(x)))
        if not c: break
        k=c[0]
    return out
REELS=[reel(r) for r in range(8)]
SWAP={(2,12):131}     # one picture came down on december 27. george's lizard has the spot
WAS={}
for (r_,s_),i_ in SWAP.items(): WAS[i_]=REELS[r_][s_]; REELS[r_][s_]=i_
# part nine: everybody on the wall who wasn't in the film yet, one picture each, and george's computer that got outside
REELS.append([143, 152, 142, 154, 135, 137, 132, 134, 144, 138, 136, 147, 140, 155, 146, 139])
if __name__=='__main__':
    allp=[i for r in REELS for i in r]; print(len(allp),len(set(allp)),[len(r) for r in REELS]); K=lambda i:D[tuple(L[i]['k'].split('|'))]['kind']
    for r in REELS: print([K(i)[:3]+':'+L[i]['name'][:12] for i in r])
