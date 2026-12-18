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
import subprocess
p=b.new_page(viewport={'width':1280,'height':800})
p.set_default_timeout(7000)
p.on('pageerror',lambda e: errors.append(str(e)))
p.goto(url)
p.get_by_text('Try classroom demo').wait_for()
video=subprocess.Popen(['ffmpeg','-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate','6','-vcodec','mjpeg','-i','-','-vcodec','libx264','-pix_fmt','yuv420p','-threads','3','-preset','veryfast','-crf','16','-movflags','+faststart','../HiveMeet-Walkthrough.mp4'],stdin=subprocess.PIPE)
def scene(label,seconds=4):
 p.evaluate("""text=>{
 let bar=document.getElementById('demoCaption');
 if(!bar){bar=document.createElement('div');bar.id='demoCaption';bar.style='position:fixed;bottom:0;left:0;right:0;background:#102238;color:white;z-index:9999;padding:16px 24px;font:600 21px system-ui;text-align:center;border-top:4px solid #ffce50;pointer-events:none';document.body.append(bar)}
 bar.textContent=text;
 }""",label)
 for i in range(seconds*6):
  video.stdin.write(p.screenshot(type='jpeg',quality=94))
  p.wait_for_timeout(105)
scene('HiveMeet   /   A sample class with two dates and two different tasks',3)
click(p,'Try classroom demo')
click(p,'Camera off')
click(p,'Transcript')
scene('The class plans to launch on Friday. When is the report due?')
click(p,'Nectra')
def ask(query,check,caption):
 field=p.get_by_placeholder('Ask about this meeting')
 field.fill(query)
 scene('Nectra   /   '+query,2)
 click(p,'Ask Nectra')
 p.locator('.ai-result').get_by_text(check,exact=False).first.wait_for()
 scene(caption)
ask('When is the document due?', 'Thursday','The matching quote shows the speaker, time and Thursday deadline.')
ask('What is the report budget?', 'No matching','A deadline does not establish a budget. Nectra finds no matching evidence.')
click(p,'Review decisions')
p.locator('.ai-result').get_by_text('Friday',exact=False).first.wait_for()
scene('The local summary separates the launch decision from the report task.')
click(p,'Translate latest caption')
p.get_by_text('இறுதி அறிக்கையை வியாழக்கிழமைக்குள் அனுப்புவேன்.',exact=True).first.wait_for()
p.evaluate('window.scrollTo(0,document.body.scrollHeight)')
scene('The offline glossary translates this classroom phrase into Tamil.',5)
p.evaluate('window.scrollTo(0,0)')
click(p,'Extract action items')
p.get_by_role('button',name='Confirm task').first.click()
click(p,'Tasks')
p.get_by_text('Pending').first.wait_for()
scene('The host reviews the suggestion and confirms a task.')
p.on('dialog',lambda d:d.accept())
click(p,'End for all')
click(p,'Attendance')
scene('After the meeting, export attendance and minutes for review.')
video.stdin.close()
assert video.wait()==0
assert not errors,errors
print('Video walkthrough and two retrieval gates passed')
b.close()
