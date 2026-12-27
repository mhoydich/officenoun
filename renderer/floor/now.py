import json,urllib.request,time
CA='8eR2JE36nE1J4DDYJugm5yCE4nxEtkfkoS5eCmcg8UKu'; US='EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v'
def j(u):
    for k in range(5):
        try: return json.load(urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0'}),timeout=20))
        except Exception as e: time.sleep(2+3*k); err=e
    raise err
t=[x for x in j('https://lite-api.jup.ag/tokens/v2/search?query='+CA) if x['id']==CA][0]; p=t['usdPrice']; s=t['stats24h']; o={'price':p,'cap':t['mcap'],'pool':t['liquidity'],'wallets':t['holderCount'],'day':s['buyVolume']+s['sellVolume'],'sell':{}}
for d in (100,1000,5000): time.sleep(1.3); q=j(f'https://lite-api.jup.ag/swap/v1/quote?inputMint={CA}&outputMint={US}&amount={int(d/p*10**t["decimals"])}&slippageBps=300'); o['sell'][str(d)]=int(q['outAmount'])/1e6
json.dump(o,open('/tmp/wk/all/now.json','w')); print(o)
