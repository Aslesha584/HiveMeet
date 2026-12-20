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
 p=b.new_page();p.set_default_timeout(14000);p.on('pageerror',lambda e: errors.append(str(e)));p.add_init_script("""const get=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
 navigator.mediaDevices.getUserMedia=async c=>{
 if (!c.audio) return get(c);
 const ac=window.fixture=new AudioContext(); await ac.resume();
 const osc=ac.createOscillator(),gain=ac.createGain(),out=ac.createMediaStreamDestination();
 gain.gain.value=.14;osc.frequency.value=440;osc.connect(gain).connect(out);osc.start();return out.stream;
 }""");p.goto(url+path)
 if not path:capture(p,'Home');click(p,'Get Started')
 p.get_by_placeholder('Your name').fill(n);p.get_by_placeholder('Email').fill(n+'@example.com');click(p,'Continue');return p
h=profile('Host');capture(h,'Dashboard');click(h,'Start Instant Meeting');click(h,'Create meeting');h.wait_for_selector('.room')
code=re.search('Code: (\\w+)',h.inner_text('body'))[1];print(code)
click(h,'Nectra');click(h,'Review notes');h.locator('aside textarea').fill('We agreed to launch the project on Friday.');click(h,'Add')
h.locator('.av summary').click();h.get_by_label('HiveAlert',exact=False).check()
h.evaluate('window.spoken=[];speechSynthesis.speak=u=>spoken.push(u.text);true')
g=profile('Guest','?join='+code);g.get_by_text('2/8 online',exact=False).wait_for()
g.locator(".av summary").click()
for p in [h,g]:p.get_by_label("Local relay",exact=False).check()
g.wait_for_function("document.querySelectorAll('video')[1]?.videoWidth===480")
g.evaluate("""async()=>{const ac=window.receiver=new AudioContext();await ac.resume();const analyser=window.detector=ac.createAnalyser();ac.createMediaStreamSource(document.querySelectorAll('video')[1].srcObject).connect(analyser);analyser.smoothingTimeConstant=0;analyser.fftSize=4096}""")
def measure():
 g.wait_for_timeout(650)
 return g.evaluate("""async()=>{let ok=0, silent=0;const values=new Float32Array(detector.frequencyBinCount);
 for(let i=0;i<40;i++){await new Promise(r=>setTimeout(r,40));detector.getFloatFrequencyData(values);
 const m=Math.max(...values),f=values.indexOf(m)*receiver.sampleRate/detector.fftSize;
 if(m<-65)silent++;else if(Math.abs(f-440)<17)ok++}
 return [ok,silent]}""")
first=measure();click(h,'Mute');muted=measure();click(h,'Unmute');last=measure()
print("Synthetic 440 Hz relay test. Matching frequency windows / silent windows, 40 per stage:",first,muted,last)
assert first[0]>=35 and muted[1]>=35 and last[0]>=35
assert not errors,errors
b.close()
