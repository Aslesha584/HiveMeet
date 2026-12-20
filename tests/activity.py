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
 p=b.new_page();p.set_default_timeout(14000);p.on('pageerror',lambda e: errors.append(str(e)));p.goto(url+path)
 if not path:capture(p,'Home');click(p,'Get Started')
 p.get_by_placeholder('Your name').fill(n);p.get_by_placeholder('Email').fill(n+'@example.com');click(p,'Continue');return p
h=profile('Host');capture(h,'Dashboard');click(h,'Start Instant Meeting');click(h,'Create meeting');h.wait_for_selector('.room')
h.on("dialog",lambda d:d.accept())
from pathlib import Path
import tempfile
click(h,"Polls");click(h,"Check understanding");click(h,"Clear · 0 votes")
h.get_by_text('Clear · 1 votes').wait_for()
click(h,'Nectra');click(h,'What were the recorded poll results?')
h.locator('.ai-result').get_by_text('Clear (1)',exact=False).wait_for()
click(h,'End for all')
h.locator('.brief').get_by_text('No spoken or typed notes were saved.',exact=False).wait_for()
link=h.locator('.downloads a').get_attribute('href')
g=b.new_page();g.goto(url.rstrip('/')+link)
click(g,'Advanced search');g.get_by_label('Meeting question').fill("What were the poll results?")
click(g,"Ask Nectra")
g.locator('.archive-ask pre').get_by_text("Clear (1)",exact=False).wait_for()
with h.expect_download() as dl:click(h,'Save offline Nectra')
with tempfile.TemporaryDirectory() as tmp:
 file=Path(tmp)/'offline.html';dl.value.save_as(str(file))
 pg=b.new_page();pg.context.set_offline(True);pg.goto(file.resolve().as_uri())
 click(pg,'Advanced search');pg.get_by_label('Question').fill('What were the poll results?')
 click(pg,'Ask Nectra')
 pg.locator('#result').get_by_text('Clear (1)',exact=False).wait_for()
 assert 'No spoken' in pg.locator('#overview').inner_text()
assert not errors,errors
print('Zero speech entries with a real poll: live summary, recap, shared and offline Nectra all returned the submitted vote count.')
b.close()
