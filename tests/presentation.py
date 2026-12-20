from playwright.sync_api import sync_playwright
import re,os
def capture(p,label):
 if not os.getenv('HIVE_SCREENSHOTS'):return
 p.wait_for_timeout(300)
 for width in (1366,390):
  p.set_viewport_size({'width':width,'height':850})
  p.wait_for_timeout(200)
  print(label,width,p.evaluate('document.documentElement.scrollWidth'))
  p.screenshot(path=f"/tmp/{label}{width}.png",full_page=True)
 p.set_viewport_size({'width':1366,'height':850})

errors=[]
w=sync_playwright().start()
b=w.chromium.launch(executable_path=__import__('os').getenv('CHROME_BIN'),args=['--no-sandbox','--allow-loopback-in-peer-connection','--disable-features=WebRtcHideLocalIpsWithMdns','--autoplay-policy=no-user-gesture-required','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'])
url='http://127.0.0.1:5173/'
def click(p,x):p.get_by_role('button',name=x,exact=True).first.click()
def profile(n,path=''):
 p=b.new_page();p.set_default_timeout(14000);p.on('pageerror',lambda e: errors.append(str(e)));p.add_init_script("""window.SpeechRecognition=class{start(){window.rec=this;this.onstart()}stop(){this.onend()}};true""");p.goto(url+path)
 if not path:capture(p,'Home');click(p,'Get Started')
 p.get_by_placeholder('Your name').fill(n);p.get_by_placeholder('Email').fill(n+'@example.com');click(p,'Continue');return p
from pathlib import Path
import tempfile
h=profile('Host')
click(h,'Start Instant Meeting');click(h,'Create meeting')
h.wait_for_function("!!window.rec")
h.on("dialog",lambda d:d.accept())
h.evaluate("""rec.onresult({resultIndex:0,results:["We have decided to submit the project on December 25. Priya will prepare the documentation.","The project review is on Friday.","We may need a projector."].map(transcript=>({isFinal:true,0:{transcript}}))})""")
h.get_by_text('3 from your mic',exact=False).wait_for()
checks=[("When is the project submission?","December 25","Friday"),("Who will prepare the documentation?","Priya","Friday"),("What dates were mentioned?","Friday","projector"),("Who approved the invoice?","No matching","December"),("What was decided?","December 25","Friday")]
def exercise(page,field,output):
 for query,wanted,bad in checks:
  field.fill(query)
  click(page,'Ask Nectra')
  page.wait_for_function('([s,t])=>document.querySelector(s)?.innerText.includes(t)',arg=[output,wanted],timeout=5000)
  result=page.locator(output).inner_text()
  assert bad not in result,(query,result)
click(h,"Advanced search");exercise(h,h.get_by_placeholder("Ask about this meeting"),".ai-result")
click(h,'End for all')
h.locator(".brief").get_by_text('December 25',exact=False).wait_for()
link=h.locator('.downloads a').get_attribute('href')
g=b.new_page();g.goto(url.rstrip('/')+link)
click(g,'Advanced search');exercise(g,g.get_by_label('Meeting question'),'.archive-ask pre')
with h.expect_download() as dl:click(h,'Save offline Nectra')
with tempfile.TemporaryDirectory() as tmp:
 file=Path(tmp)/'offline.html';dl.value.save_as(str(file))
 pg=b.new_page();pg.context.set_offline(True);pg.goto(file.resolve().as_uri())
 exercise(pg,pg.get_by_label('Question'),'#result')
assert not errors,errors
print("Five questions checked in live room, shared archive and offline Nectra. Simulated speech. All 15 checks passed.")
b.close()
