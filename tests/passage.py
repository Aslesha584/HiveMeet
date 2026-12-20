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
b=w.chromium.launch(executable_path=__import__('os').getenv('CHROME_BIN'),args=['--use-file-for-fake-audio-capture='+os.environ['TEST_AUDIO']+'%noloop','--no-sandbox','--allow-loopback-in-peer-connection','--disable-features=WebRtcHideLocalIpsWithMdns','--autoplay-policy=no-user-gesture-required','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'])
url='http://127.0.0.1:5195/'
def click(p,x):p.get_by_role('button',name=x,exact=True).first.click()
def profile(n,path=''):
 p=b.new_page();p.set_default_timeout(14000);p.on('pageerror',lambda e: errors.append(str(e)));p.goto(url+path)
 if not path:capture(p,'Home');click(p,'Get Started')
 p.get_by_placeholder('Your name').fill(n);p.get_by_placeholder('Email').fill(n+'@example.com');click(p,'Continue');return p
h=profile('Host');capture(h,'Dashboard');click(h,'Start Instant Meeting');click(h,'Create meeting');h.wait_for_selector('.room')
h.on("dialog",lambda d:d.accept())
h.get_by_text("Local Whisper · English").wait_for()
h.wait_for_timeout(int(os.getenv("AUDIO_MS","14100")))
print(h.locator('.note-status').inner_text())
click(h,'End for all')
h.get_by_text('Meeting completed').wait_for(timeout=75000)
print(h.locator('.recap-card').inner_text()[:1350])
content=h.locator('.brief').first.inner_text().lower()
assert 'december' in content and 'friday' in content and 'project' in content,content
if os.getenv("LONG_AUDIO"):
 alltext=h.locator('.brief').text_content().lower()
 print("All notes",alltext)
 assert "country" in alltext and "monday" in alltext and "chapter" in alltext
with h.expect_download() as d:click(h,'Download meeting transcript')
d.value.save_as('/tmp/real-notes.pdf')
g=b.new_page();g.goto(url.rstrip('/')+h.locator('.downloads a').get_attribute('href'))
click(g,'Advanced search');g.get_by_label('Meeting question').fill("When is the project submission?")
click(g,"Ask Nectra")
g.locator('.archive-ask pre').get_by_text('December',exact=False).wait_for(timeout=5000)
assert not errors,errors
print("Audio input, local inference, final passage, PDF and archive date question passed.")
b.close()
