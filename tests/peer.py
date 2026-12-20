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
code=re.search('Code: (\\w+)',h.inner_text('body'))[1];print(code)
click(h,'Nectra');click(h,'Review notes');h.locator('aside textarea').fill('We agreed to launch the project on Friday.');click(h,'Add')
h.locator('.av summary').click();h.get_by_label('HiveAlert',exact=False).check()
h.evaluate('window.spoken=[];speechSynthesis.speak=u=>spoken.push(u.text);true')
g=profile('Guest','?join='+code);g.get_by_text('2/8 online',exact=False).wait_for()
for p in [h,g]:
 p.wait_for_function("document.querySelectorAll('video')[1]?.videoWidth>0 && document.querySelectorAll('video')[1].currentTime>0.3")
 print("Media path:", "local fallback" if p.get_by_label("Local relay",exact=False).is_checked() else "direct WebRTC")
 assert p.evaluate("""async()=>{const v=document.querySelectorAll('video')[1],c=new AudioContext(),a=c.createAnalyser();await c.resume();c.createMediaStreamSource(v.srcObject).connect(a);const samples=new Float32Array(a.fftSize);for(let i=0;i<60;i++){await new Promise(r=>setTimeout(r,50));a.getFloatTimeDomainData(samples);if(samples.some(x=>Math.abs(x)>.001)){await c.close();return true}}await c.close();return false}""")
 assert p.evaluate("!document.querySelectorAll('video')[1].muted && !document.querySelectorAll('video')[1].paused")
 print("Incoming non-silent audio and video verified")
assert not errors,errors
b.close()
