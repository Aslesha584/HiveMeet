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
p=b.new_page(viewport={'width':1366,'height':850})
p.set_default_timeout(6000)
p.on('pageerror',lambda e: errors.append(str(e)))
p.goto(url)
click(p,'Try classroom demo')
p.get_by_text('Sample transcript').wait_for()
click(p,'Camera off')
click(p,'Find report evidence')
p.locator('.ai-result').get_by_text('Thursday',exact=False).first.wait_for()
capture(p,'Guided')
click(p,'Translate latest caption')
p.get_by_text('இறுதி அறிக்கையை வியாழக்கிழமைக்குள் அனுப்புவேன்.',exact=True).first.wait_for()
capture(p,'Translation')
click(p,'Review decisions')
p.locator('.ai-result').get_by_text('Friday',exact=False).first.wait_for()
with p.context.expect_page() as info:click(p,'Open guest tab')
guest=info.value
assert guest.get_by_placeholder('Your name').input_value()=='Demo guest'
assert guest.get_by_placeholder('Email').input_value()=='guest@example.org'
click(guest,'Continue')
p.get_by_text('2/8 online',exact=False).wait_for()
guest.get_by_role('button',name='Unmute',exact=True).wait_for()
for page in [p,guest]:
 page.wait_for_function("Array.from(document.querySelectorAll('video')).some(v=>v.videoWidth===480 && v.currentTime>0.2)")
print("Default practice relay video verified and guest starts muted")
click(guest,'Camera off')
click(p,'Transcript')
capture(p,'Classroom')
p.on('dialog',lambda d:d.accept())
click(p,'End for all')
guest.get_by_text('Meeting completed').wait_for()
assert not errors,errors
print('Guided meeting, sample evidence, decision, guest tab and host end passed')
b.close()
