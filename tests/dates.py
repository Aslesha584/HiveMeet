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
h=profile('Host');capture(h,'Dashboard');click(h,'Start Instant Meeting');click(h,'Create meeting');h.wait_for_selector('.room')
h.on("dialog",lambda d:d.accept())
from pathlib import Path
import tempfile
h.wait_for_function("!!window.rec")
assert not h.locator(".clips").count()
h.locator(".av summary").click()
click(h,'Record a private mic clip')
h.get_by_text("Private mic backup recording",exact=False).wait_for()
h.wait_for_timeout(1250)
h.evaluate("""()=>{
 const send=(a,b)=>rec.onresult({resultIndex:0,results:[{isFinal:true,0:{transcript:a}},...(b?[{isFinal:true,0:{transcript:b}}]:[])]});
 send("The project is due on");
 send("The project is due on","23rd December");
 rec.onresult({resultIndex:2,results:[{}, {},{isFinal:false,0:{transcript:"Next meeting 02/01/2027"}}]});
 rec.onresult({resultIndex:2,results:[{},{}]});
}""")
click(h,'Mute')
h.get_by_text('3 from your mic',exact=False).wait_for()
h.locator('.clips summary').click()
h.locator('.clips audio').evaluate("a=>a.play()")
h.wait_for_function("document.querySelector('.clips audio').currentTime>0.12")
with h.expect_download() as dl:h.locator('.clips a').click()
assert dl.value.path().stat().st_size>200
click(h,'What dates and deadlines were recorded?')
h.locator('.ai-result').get_by_text('23rd December',exact=False).wait_for()
assert '02/01/2027' in h.locator('.ai-result').inner_text()
for width in [390,1366]:
 h.set_viewport_size({'width':width,'height':850})
 assert h.evaluate("document.documentElement.scrollWidth<=innerWidth")
 h.screenshot(path='/tmp/date'+str(width)+'.png')
click(h,"End for all")
h.locator('.brief').get_by_text('23rd December',exact=False).wait_for()
assert '02/01/2027' in h.locator('.brief').inner_text()
with h.expect_download() as dl:click(h,"Save offline Nectra")
with tempfile.TemporaryDirectory() as tmp:
 file=Path(tmp)/'offline.html';dl.value.save_as(str(file))
 assert 'blob:http' not in file.read_text()
 pg=b.new_page();pg.context.set_offline(True);pg.goto(file.resolve().as_uri())
 click(pg,'Advanced search');pg.get_by_label("Question").fill("When is the project due?")
 click(pg,'Ask Nectra')
 assert "23rd December" in pg.locator("#result").inner_text()
assert not errors,errors
print('Opt-in mic backup playback and download with synthetic audio, repeated finals, withdrawn draft, date lookup, responsive layout and offline split date answer passed.')
b.close()
