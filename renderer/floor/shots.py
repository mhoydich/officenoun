import os,sys
from playwright.sync_api import sync_playwright
U={'floor':'https://officenoun.xyz/market/floor/','pointcast':'https://pointcast.xyz/','elsegundo':'https://elsegundo.xyz/','track':'https://officenoun.xyz/track/','tonebloom':'https://tonebloom.xyz/','bots':'https://officenoun.xyz/bots/','explains':'https://officenoun.xyz/explains/','crew':'https://officenoun.xyz/crew/','bench':'https://officenoun.xyz/bench/','university':'https://elsegundo.xyz/university/','agents':'https://pointcast.xyz/for-agents','nounsmoney':'https://nounsmoney.xyz/','apps':'https://officenoun.xyz/apps/','passportz':'https://passportz.xyz/','thasher':'https://thasher.xyz/','market':'https://officenoun.xyz/market/'}
px=os.environ.get('HTTPS_PROXY') or os.environ.get('https_proxy')
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--ignore-certificate-errors'],proxy={'server':px,'bypass':'localhost'} if px else None)
    for k,u in U.items():
        if len(sys.argv)>1 and k not in sys.argv[1:]: continue
        try:
            c=b.new_context(viewport={'width':1280,'height':736},ignore_https_errors=True,timezone_id='America/Los_Angeles'); g=c.new_page(); g.goto(u,wait_until='domcontentloaded',timeout=25000); g.wait_for_timeout(5000); g.screenshot(path=f'shots/{k}.png'); print(k,'ok',flush=True); c.close()
        except Exception as e: print(k,repr(e)[:120],flush=True)
    b.close()
