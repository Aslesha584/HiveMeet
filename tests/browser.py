from playwright.sync_api import sync_playwright
import re
w=sync_playwright().start()
b=w.chromium.launch(args=['--no-sandbox','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'])
url='http://127.0.0.1:5173/'
def click(p,x):p.get_by_role('button',name=x,exact=True).first.click()
def profile(n,path=''):
 p=b.new_page();p.set_default_timeout(6000);p.on('pageerror',lambda e: print(e));p.goto(url+path)
 if not path:click(p,'Get Started')
 p.get_by_placeholder('Your name').fill(n);p.get_by_placeholder('Email').fill(n+'@example.com');click(p,'Continue');return p
h=profile('Host');click(h,'Start Instant Meeting');click(h,'Create meeting');h.wait_for_selector('.room')
code=re.search('Code: (\\w+)',h.inner_text('body'))[1];print(code)
g=profile('Guest','?join='+code);g.get_by_text('2/8 online',exact=False).wait_for()
print(h.locator('video').count())
click(g,'Transcript');g.locator('textarea').fill('We decided to launch Friday. I will write the report.');click(g,'Add')
click(g,'Questions')
for q in ['எப்போது தொடங்கும்?', 'எப்போது தொடங்கும்?', 'உங்கள் பெயர் என்ன?']:
 g.locator('textarea').fill(q);click(g,'Add')
click(h,'Questions');h.get_by_text('2 similar submissions').wait_for();assert h.locator('aside article').count()==2
h.once('dialog',lambda d:d.accept('Friday'));click(h,'Answer')
click(h,'Nectra');h.locator('textarea').fill('launch');click(h,'Ask Nectra');h.get_by_text('Matching transcript excerpts').wait_for()
click(h,'Summary & decisions');h.locator('.ai-result').get_by_text('Possible decisions').wait_for()
click(h,'Suggest poll');click(h,'Publish poll');click(g,'Polls');click(g,'Yes · 0 votes');h.get_by_text('Yes · 1 votes').wait_for()
click(h,'Nectra');click(h,'Extract action items');click(h,'Confirm task');click(g,'Tasks');g.get_by_text('Pending').wait_for()
h.on('dialog',lambda d:d.accept());click(h,'End for all');g.get_by_text('Meeting completed').wait_for()
click(h,'Attendance')
for label in ['Download attendance PDF','Download meeting minutes','Download attendance CSV']:
 with h.expect_download() as dl:click(h,label)
 print(dl.value.suggested_filename,dl.value.path().stat().st_size)
click(h,'Return to dashboard');click(h,'Meeting history');h.get_by_text('Open archive').click();h.get_by_text('Hexy · Find evidence').wait_for();data=h.request.get(url+'api/archive/'+h.url.split('archive=')[1]).json()
assert not any(x in data for x in ('people','chat','secret')) and 'member' not in str(data)
assert data['questions'][0]['reply']=='Friday'
print('Archive checks passed')
bad=profile('Invalid','?join=badcode');bad.get_by_text('Unable to join').wait_for()
print('Invalid join passed');b.close()
