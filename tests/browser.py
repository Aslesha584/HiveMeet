from playwright.sync_api import sync_playwright
import re
errors=[]
w=sync_playwright().start()
b=w.chromium.launch(executable_path=__import__('os').getenv('CHROME_BIN'),args=['--no-sandbox','--allow-loopback-in-peer-connection','--disable-features=WebRtcHideLocalIpsWithMdns','--autoplay-policy=no-user-gesture-required','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'])
url='http://127.0.0.1:5173/'
def click(p,x):p.get_by_role('button',name=x,exact=True).first.click()
def profile(n,path=''):
 p=b.new_page();p.set_default_timeout(14000);p.on('pageerror',lambda e: errors.append(str(e)));p.goto(url+path)
 if not path:click(p,'Get Started')
 p.get_by_placeholder('Your name').fill(n);p.get_by_placeholder('Email').fill(n+'@example.com');click(p,'Continue');return p
h=profile('Host');click(h,'Start Instant Meeting');click(h,'Create meeting');h.wait_for_selector('.room')
code=re.search('Code: (\\w+)',h.inner_text('body'))[1];print(code)
click(h,'Transcript');h.locator('textarea').fill('We agreed to launch the project on Friday.');click(h,'Add')
h.get_by_label('HiveAlert',exact=False).check()
h.evaluate('window.spoken=[];speechSynthesis.speak=u=>spoken.push(u.text);true')
g=profile('Guest','?join='+code);g.get_by_text('2/8 online',exact=False).wait_for()
for p in [h,g]:p.get_by_label("Local relay",exact=False).check()
for p in [h,g]:
 p.wait_for_function("document.querySelectorAll('video')[1]?.videoWidth===480 && document.querySelectorAll('video')[1].currentTime>0.3")
 assert p.evaluate("""async()=>{const v=document.querySelectorAll('video')[1],c=new AudioContext(),a=c.createAnalyser();await c.resume();c.createMediaStreamSource(v.srcObject).connect(a);const samples=new Float32Array(a.fftSize);for(let i=0;i<60;i++){await new Promise(r=>setTimeout(r,50));a.getFloatTimeDomainData(samples);if(samples.some(x=>Math.abs(x)>.001)){await c.close();return true}}await c.close();return false}""")
print("Both relay streams playing, audio signal detected")
click(g,'Catch up');g.locator('.ai-result').get_by_text('Friday',exact=False).first.wait_for()
h.get_by_label('Automatic translation').check()
g.get_by_text('Try offline translation').click()
click(g,'I will send the final report by Thursday.')
h.get_by_text('இறுதி அறிக்கையை வியாழக்கிழமைக்குள் அனுப்புவேன்.',exact=True).wait_for()
h.get_by_label('Automatic translation').uncheck()
print('Catch-up and automatic Tamil translation passed')
click(g,'Transcript');g.locator('textarea').fill('We decided to launch Friday. I will write the report.');click(g,'Add')
click(g,'Questions')
for q in ['எப்போது தொடங்கும்?', 'எப்போது தொடங்கும்?', 'உங்கள் பெயர் என்ன?']:
 g.locator('textarea').fill(q);click(g,'Add')
for q in ['When is the deadline?', 'கடைசி தேதி எப்போது?', '締め切りはいつですか？']:
 g.locator('textarea').fill(q);click(g,'Add')
click(h,'Questions');h.get_by_text('3 similar submissions').wait_for();h.get_by_text('2 similar submissions').wait_for();assert h.locator('aside article').count()==3
h.once('dialog',lambda d:d.accept('Friday'));click(h,'Answer')
click(h,'Nectra');h.locator('textarea').fill('launch');click(h,'Ask Nectra');h.get_by_text('Matching transcript excerpts').wait_for()
click(h,'Summary & decisions');h.locator('.ai-result').get_by_text('Possible decisions').wait_for()
click(h,'Suggest poll');click(h,'Publish poll');click(g,'Polls');click(g,'Yes · 0 votes');h.get_by_text('Yes · 1 votes').wait_for()
click(h,'Check understanding');click(g,'Another example · 0 votes');h.get_by_text('1 of 1 respondents',exact=False).wait_for()
click(h,'Nectra');click(h,'Extract action items');h.get_by_role('button',name='Confirm task').first.click();click(g,'Tasks');g.get_by_text('Pending').wait_for()
third=profile('Third','?join='+code);third.get_by_text('3/8 online',exact=False).wait_for();click(third,'Leave')
h.wait_for_function("spoken.includes('Third has left the meeting.')")
print('Named departure speech request passed (speech output stubbed)')
h.on('dialog',lambda d:d.accept());click(h,'End for all');g.get_by_text('Meeting completed').wait_for()
click(h,'Attendance')
for label in ['Download attendance PDF','Download meeting minutes','Download attendance CSV']:
 with h.expect_download() as dl:click(h,label)
 print(dl.value.suggested_filename,dl.value.path().stat().st_size)
click(h,'Return to dashboard');click(h,'Meeting history');h.get_by_text('Open archive').click();h.get_by_text('Nectra · Find evidence').wait_for();data=h.request.get(url+'api/archive/'+h.url.split('archive=')[1]).json()
assert not any(x in data for x in ('people','chat','secret')) and 'member' not in str(data)
assert data['questions'][0]['reply']=='Friday'
print('Archive checks passed')
h.goto(url);click(h,'Start Instant Meeting');click(h,'Create meeting');click(h,'Load meeting history')
carry=h.get_by_role('button',name=re.compile('Carry forward')).first;carry.click();click(h,'Tasks');h.get_by_text('Pending').wait_for();click(h,'Pending');h.get_by_text('Completed',exact=True).wait_for()
print('Task carryover and completion passed')
bad=profile('Invalid','?join=badcode');bad.get_by_text('Unable to join').wait_for()
print('Invalid join passed');b.close();assert not errors,errors
