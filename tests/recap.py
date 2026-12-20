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
assert h.get_by_label('Flip my preview').is_checked()
h.wait_for_function("""document.querySelector('video')?.style.transform==='scaleX(-1)'""")
h.get_by_label("Meeting note").fill("Hello")
click(h,"Add note")
h.get_by_text("1 saved by you",exact=False).wait_for()
h.wait_for_function("!!window.rec")
h.evaluate("""rec.onresult({resultIndex:0,results:[{isFinal:true,0:{transcript:"The report is due on Thursday."}}]})""")
h.get_by_text("2 saved by you",exact=False).wait_for()
click(h,"Mute")
print("Final speech and typed note passed with simulated speech recognition")
click(h,'Leave');click(h,'End & view reports')
h.get_by_text('Meeting completed').wait_for()
h.get_by_text("Open Nectra chatbot",exact=False).wait_for()
h.screenshot(path='/tmp/completion.png')
for width in [390,1366]:
 h.set_viewport_size({'width':width,'height':800})
 assert h.evaluate("document.documentElement.scrollWidth<=innerWidth")
with h.expect_download() as dl:click(h,'Download meeting transcript')
dl.value.save_as('/tmp/meeting-check.pdf')
link=h.locator('.downloads a').get_attribute('href')
share=link.split('archive=')[1]
assert h.request.get(url+'api/reports/'+share).status==403
assert h.request.get(url+'api/reports/'+share,headers={'Authorization':'x'*36}).status==404
g=b.new_page();g.goto(url.rstrip('/')+link)
click(g,'Advanced search');g.get_by_label('Meeting question').fill("When is the report due?")
click(g,"Ask Nectra")
g.locator('.archive-ask pre').get_by_text("Thursday",exact=False).wait_for()
assert not g.locator('.downloads').count()
click(h,'Return to dashboard');click(h,'Meeting history');h.get_by_text("Open archive").click()
for btn in ['Download attendance CSV','Download attendance PDF','Download meeting transcript']:
 with h.expect_download() as dl:click(h,btn)
 assert dl.value.path().stat().st_size>50
assert not errors,errors
print('Host exit, desktop/mobile recap, archive chatbot, privacy checks and history exports passed')
b.close()
