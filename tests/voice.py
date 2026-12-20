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
assert not h.locator('.subtitle,.caption').count()
assert 'Transcript' not in h.locator('aside nav').inner_text()
click(h,'Advanced search');h.locator('aside textarea').fill('What did we discuss?');click(h,'Ask Nectra')
h.locator('.ai-result').get_by_text("No spoken",exact=False).wait_for()
h.wait_for_function("!!window.rec")
h.evaluate("window.first=rec;rec.onerror({error:'network'})")
h.locator('.note-status').get_by_text('network',exact=False).wait_for()
h.wait_for_function("rec!==first")
h.evaluate("window.first=rec;rec.onend()")
h.wait_for_function("rec!==first")
def partial(p,words):
 p.evaluate("(words)=>rec.onresult({resultIndex:0,results:[{isFinal:false,0:{transcript:words}}]})",words)
partial(h,'I will review the budget')
click(h,'Mute')
h.get_by_text("1 from your mic",exact=False).wait_for()
h.evaluate("rec.onresult({resultIndex:0,results:[{isFinal:true,0:{transcript:'late callback'}}]})")
h.evaluate('window.lastRec=rec')
click(h,'Unmute')
h.wait_for_function("rec!==lastRec")
for _ in range(4):
 h.evaluate("window.lastRec=rec;rec.onerror({error:'no-speech'})")
 h.wait_for_function("rec!==lastRec")
h.get_by_label("Spoken language").select_option("ta-IN")
h.wait_for_function("rec.lang==='ta-IN'")
assert not h.get_by_role('button',name=re.compile('Start voice notes|Stop voice notes')).count()
code=re.search('Code: (\\w+)',h.inner_text('body'))[1]
g=profile('Guest','?join='+code)
g.get_by_text('2/8 online',exact=False).wait_for()
g.wait_for_function("!!window.rec")
partial(g,'Thursday is the release date')
click(h,'End for all')
h.locator('.brief').get_by_text('Thursday',exact=False).wait_for()
report=h.locator('.brief').inner_text()
assert report.count('Unverified')==2 and 'late callback' not in report and 'Possible actions' not in report,report
assert not errors,errors
print('Simulated speech checks passed: no notes, network failure, restart, mute, stale callback rejection, host and guest draft flush, unverified label.')
b.close()
