from playwright.sync_api import sync_playwright
from pathlib import Path
import os
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.getenv('CHROME_BIN'),args=['--no-sandbox'])
 p=b.new_page()
 p.goto(Path('HiveMeet-Review.html').resolve().as_uri())
 for width in (1366,390):
  p.set_viewport_size({'width':width,'height':850})
  for n in range(4):
   p.locator('#choices button').nth(n).click()
   p.locator('#photo').click()
   p.wait_for_function('document.querySelector("dialog img").naturalWidth>0')
   p.click('#close')
  for name,val in [('identical',10),('unique',40),('mixed',20),('glossary',0)]:
   p.select_option('#scenario',name)
   assert p.inner_text('output').endswith('→ '+str(val)+' attempts')
  assert p.evaluate('document.documentElement.scrollWidth <= innerWidth')
  print(width,'review screens, zoom, results and page width passed')
  p.evaluate('window.scrollTo(0,0)')
  p.screenshot(path='/tmp/review'+str(width)+'.png')
 p.goto('http://127.0.0.1:5173/')
 p.get_by_text('Try classroom demo').click()
 p.get_by_text('Find report evidence').click()
 p.locator('.ai-result').get_by_text('Thursday',exact=False).first.wait_for()
 print('No camera or microphone: guided evidence works')
 b.close()
