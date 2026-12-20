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
from pathlib import Path
import tempfile
h.get_by_text("ZeroToken · Local mode").wait_for()
for text in ['Will you send the invoice?','I will deliver the report by Thursday.','We did not approve the budget.','</script><img src=x onerror=alert(1)>']:
 h.get_by_label("Meeting note").fill(text);click(h,'Add note')
click(h,"Advanced search");h.get_by_placeholder("Ask about this meeting").fill("When is the report due?")
h.keyboard.press('Enter')
h.locator(".source-links button").first.wait_for()
h.screenshot(path="/tmp/zt-view.png")
h.locator(".source-links button").first.click()
assert "Thursday" in h.locator(".matched-line").inner_text()
click(h,"Back to answer")
click(h,'Tasks');click(h,'Extract action items')
h.locator(".action-review").wait_for()
assert h.locator(".action-review").count()==1
assert h.get_by_placeholder('Unassigned').input_value()=='Host'
h.get_by_label('Due date').fill('2027-01-01')
h.get_by_placeholder('Unassigned').fill('Review team')
for width in [390,1366]:
 h.set_viewport_size({"width":width,"height":850})
 assert h.evaluate("document.documentElement.scrollWidth<=innerWidth")
click(h,"Confirm task");click(h,"Tasks");h.get_by_text("Review team · Due 2027-01-01").wait_for()
click(h,'Tasks');click(h,'Extract action items')
h.get_by_text("These action items are already in Tasks.").wait_for()
print("Source jump, return, task review, date and owner, duplicate check and mobile layout passed")
h.on('dialog',lambda d:d.accept());click(h,"End for all")
with h.expect_download() as dl:click(h,"Save offline Nectra")
with tempfile.TemporaryDirectory() as tmp:
 file=Path(tmp)/'offline.html';dl.value.save_as(str(file))
 assert 'host@example.com' not in file.read_text().lower()
 pg=b.new_page();pg.set_default_timeout(5000);pg.on('pageerror',lambda e:errors.append(str(e)))
 pg.context.set_offline(True)
 pg.goto(file.resolve().as_uri())
 click(pg,'Advanced search');pg.get_by_label('Question').fill('When is the report due?')
 click(pg,'Ask Nectra')
 pg.locator('#result').get_by_text('Thursday',exact=False).wait_for()
 assert not pg.locator('img').count() and 'Review team' in pg.locator('#actions').inner_text()
 assert 'onerror' in pg.locator('#overview').text_content()
 print("Offline reopening, question search, private field exclusion, safe text rendering and task details passed")
b.close()
assert not errors,errors
