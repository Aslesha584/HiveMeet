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
h.wait_for_function("spoken.includes('Guest has joined the meeting.')")
click(h,'Test voice alert')
h.wait_for_function("spoken.includes('HiveMeet voice alerts are on.')")
assert h.locator('text=Test translated voice').count()==0
print("Default join announcement and test button requested speech (stubbed)")
g.locator(".av summary").click()
for p in [h,g]:p.get_by_label("Local relay",exact=False).check()
for p in [h,g]:
 p.wait_for_function("document.querySelectorAll('video')[1]?.videoWidth===480 && document.querySelectorAll('video')[1].currentTime>0.3")
 assert p.evaluate("""async()=>{const v=document.querySelectorAll('video')[1],c=new AudioContext(),a=c.createAnalyser();await c.resume();c.createMediaStreamSource(v.srcObject).connect(a);const samples=new Float32Array(a.fftSize);for(let i=0;i<60;i++){await new Promise(r=>setTimeout(r,50));a.getFloatTimeDomainData(samples);if(samples.some(x=>Math.abs(x)>.001)){await c.close();return true}}await c.close();return false}""")
print("Both relay streams playing, audio signal detected")
click(g,'Mute');click(g,'Unmute');click(g,'Camera off');click(g,'Camera on')
g.evaluate("""navigator.mediaDevices.getDisplayMedia=async()=>{const canvas=document.createElement('canvas');canvas.width=640;canvas.height=360;const ctx=canvas.getContext('2d');ctx.fillStyle='red';ctx.fillRect(0,0,640,360);return canvas.captureStream(8)};true""")
h.wait_for_function("document.querySelectorAll('video')[1].style.transform==='scaleX(-1)'")
g.get_by_label("Flip my preview").uncheck()
h.wait_for_function("document.querySelectorAll('video')[1].style.transform==='none'")
g.get_by_label("Flip my preview").check()
h.wait_for_function("document.querySelectorAll('video')[1].style.transform==='scaleX(-1)'")
click(g,'Share screen');g.get_by_text('Stop sharing',exact=True).wait_for()
h.wait_for_function("""()=>{const ctx=document.createElement('canvas').getContext('2d');ctx.drawImage(document.querySelectorAll('video')[1],0,0,20,20);return ctx.getImageData(10,10,1,1).data[0]>220}""")
h.wait_for_function("document.querySelectorAll('video')[1].style.transform==='none'")
click(g,'Stop sharing');g.get_by_text('Share screen',exact=True).wait_for()
h.wait_for_function("document.querySelectorAll('video')[1].style.transform==='scaleX(-1)'")
print("Camera symmetry, shared slide orientation and restore passed")
print('Microphone and camera toggles and simulated screen share passed')
click(g,'Raise hand');h.get_by_text('Lower Guest’s hand').wait_for();click(h,'Lower Guest’s hand');g.get_by_text('Raise hand').wait_for()
click(h,'Nectra');click(h,'Review notes');h.get_by_role('button',name='Bookmark',exact=True).first.click()
with h.expect_download() as dl:click(h,'Download bookmarks (1)')
assert 'Friday' in dl.value.path().read_text()
click(h,'Chat');h.locator('aside textarea').fill('private draft');click(h,'Questions');click(h,'Chat');assert h.locator('aside textarea').input_value()=='private draft'
click(h,'Nectra');capture(h,'Room')
print('Raise hand, bookmarks and drafts passed')
click(g,'Catch up');g.locator('.ai-result').get_by_text('Friday',exact=False).first.wait_for()
assert "translate" not in h.inner_text("body").lower()
click(h,'Nectra');click(h,'Review notes');click(h,'Confirm decision');h.get_by_text('Decision confirmed').wait_for()
click(h,'Agenda');click(g,'Agenda')
g.locator('.plan').get_by_text('Friday',exact=False).wait_for()
assert not g.locator('.plan button').count()
click(h,'Undo confirmation');click(h,'Nectra');click(h,'Review notes');click(h,'Confirm decision');click(h,'Agenda')
h.get_by_placeholder("What needs discussion?").fill("Release planning")
click(h,'Add topic');click(h,'Start');g.locator('.now-topic').get_by_text('Release planning',exact=False).wait_for()
h.wait_for_timeout(1050);click(h,'Pause');g.locator('.now-topic').wait_for(state="detached");click(h,'Resume')
g.locator('.now-topic').wait_for()
h.screenshot(path="/tmp/focus.png")
click(h,'Finish topic');g.get_by_text("1 of 1 topics complete",exact=False).wait_for()
for width in [390,1366]:
 h.set_viewport_size({"width":width,"height":850})
 assert h.evaluate("document.documentElement.scrollWidth<=innerWidth")
click(h,'Nectra');h.get_by_label('Meeting note').fill("Review the guest list");click(h,"Add note");click(g,'Nectra');click(g,'Review notes');g.locator('aside').get_by_text('Review the guest list').wait_for()
print('Live agenda, shared timer, guest read-only, confirmation, undo, shared notes and page width passed')
click(g,'Nectra');click(g,'Review notes');g.locator('aside textarea').fill('We decided to launch Friday. I will write the report.');click(g,'Add')
click(g,'Questions')
for q in ['எப்போது தொடங்கும்?', 'எப்போது தொடங்கும்?', 'உங்கள் பெயர் என்ன?']:
 g.locator('aside textarea').fill(q);click(g,'Add')
for q in ['When is the deadline?', 'கடைசி தேதி எப்போது?', '締め切りはいつですか？']:
 g.locator('aside textarea').fill(q);click(g,'Add')
click(h,'Questions');h.get_by_text('3 similar submissions').wait_for();h.get_by_text('2 similar submissions').wait_for();assert h.locator('aside article').count()==3
h.once('dialog',lambda d:d.accept('Friday'));click(h,'Answer')
click(h,'Nectra');click(h,'Advanced search');h.locator('aside textarea').fill('launch');click(h,'Ask Nectra');h.get_by_text('Matching notes').wait_for()
click(h,'Which decisions were recorded?');h.locator('.ai-result').get_by_text('Possible decisions').wait_for()
click(h,'Polls');click(h,'Suggest poll');click(h,'Publish poll');click(g,'Polls');click(g,'Yes · 0 votes');h.get_by_text('Yes · 1 votes').wait_for()
click(h,'Check understanding');click(g,'Another example · 0 votes');h.get_by_text('1 of 1 respondents',exact=False).wait_for()
click(h,'Tasks');click(h,'Extract action items');h.get_by_role('button',name='Confirm task').first.click();click(g,'Tasks');g.get_by_text('Pending').wait_for()
third=profile('Third','?join='+code);third.get_by_text('3/8 online',exact=False).wait_for();click(third,'Leave')
h.wait_for_function("spoken.includes('Third has left the meeting.')")
print('Named departure speech request passed (speech output stubbed)')
h.on('dialog',lambda d:d.accept());click(h,'End for all');g.get_by_text('Meeting completed').wait_for()
with h.expect_download() as follow:click(h,"Download follow-up")
report=follow.value.path().read_text()
assert "Friday" in report and "Open tasks" in report and "Unanswered questions" in report
for label in ['Download attendance PDF' ,'Download meeting transcript','Download attendance CSV']:
 with h.expect_download() as dl:click(h,label)
 assert 10<dl.value.path().stat().st_size<1000000
 if label=="Download meeting transcript":dl.value.save_as("/tmp/fminutes.pdf")
 print(dl.value.suggested_filename,dl.value.path().stat().st_size)
click(h,'Return to dashboard');click(h,'Meeting history');h.get_by_text('Open archive').click();h.get_by_text('Search transcript').wait_for();data=h.request.get(url+'api/archive/'+h.url.split('archive=')[1]).json()
assert not any(x in data for x in ('people','chat','secret')) and 'member' not in str(data)
assert data['questions'][0]['reply']=='Friday'
assert data['agenda'][0]['done'] and data['decisions'][0]['name']=='Host'
print('Follow-up download and archive checks passed')
h.goto(url);click(h,'Start Instant Meeting');click(h,'Create meeting');click(h,'Tasks');click(h,'Load pending tasks from earlier meetings')
carry=h.get_by_role('button',name=re.compile('Carry forward')).first;carry.click();click(h,'Tasks');h.get_by_text('Pending').wait_for();click(h,'Pending');h.get_by_text('Completed',exact=True).wait_for()
print('Task carryover and completion passed')
click(h,'End for all');click(h,'Return to dashboard')
click(h,'Set up classroom →');assert h.locator('select').input_value()=='Classroom'
click(h,'Home');click(h,'Set up interview →');click(h,'Create meeting');click(h,'Nectra');click(h,'Review notes')
h.locator('aside textarea').fill('Describe your project?');click(h,'Add');click(h,'Nectra');click(h,'Interview insights')
h.locator('.ai-result').get_by_text('Question:',exact=False).first.wait_for()
print('Classroom shortcut and interview review passed')
bad=profile('Invalid','?join=badcode');bad.get_by_text('Unable to join').wait_for()
print('Invalid join passed');b.close();assert not errors,errors
