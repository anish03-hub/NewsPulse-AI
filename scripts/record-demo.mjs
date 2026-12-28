import { chromium } from 'playwright';
import { mkdir, rename } from 'node:fs/promises';
const dir='artifacts/demo-video'; await mkdir(dir,{recursive:true});
await fetch('http://127.0.0.1:8000/api/demo/reset',{method:'POST'});
const browser=await chromium.launch({headless:true});
const context=await browser.newContext({viewport:{width:1440,height:900},recordVideo:{dir,size:{width:1440,height:900}}});
const page=await context.newPage();
const wait=ms=>page.waitForTimeout(ms);
const button=name=>page.getByRole('button',{name,exact:true});
async function caption(text){await page.evaluate(text=>{let el=document.getElementById('demo-caption');if(!el){el=document.createElement('div');el.id='demo-caption';Object.assign(el.style,{position:'fixed',bottom:'18px',left:'50%',transform:'translateX(-50%)',zIndex:'9999',background:'#183c31',color:'white',padding:'12px 22px',borderRadius:'9px',font:'500 17px Inter, sans-serif',boxShadow:'0 3px 15px #0003',pointerEvents:'none'});document.body.appendChild(el)}el.textContent=text},text)}
try {
 await page.goto('http://127.0.0.1:5173/');await page.locator('.article-card').first().waitFor();
 await caption('NewsPulse AI · Team Diya Bafna');await wait(12000);
 await caption('20 genuine articles · AI relevance and priority');await button('High Priority').click();await wait(13000);
 await button('Dashboard').click();await page.getByRole('textbox',{name:'Search articles'}).fill('BBC Business');await caption('Search headlines and publishers');await wait(6000);
 await button('Clear search').click();await button('Show filters').click();await page.getByRole('combobox',{name:'Publisher'}).selectOption('Indian Express');await caption('Filter by publisher, category, priority and date');await wait(7000);
 await page.getByRole('button',{name:/Clear (all )?filters/}).first().click();await button('Grid view').click();await wait(3000);await button('List view').click();await button('Show filters').click();
 await page.getByRole('button',{name:'View analysis'}).first().click();await caption('Story analysis · score, audience and Instagram hook');await wait(5000);
 await page.locator('.breakdown summary').first().click();await wait(4000);await page.getByRole('button',{name:'Copy Instagram hook'}).click();await wait(2000);
 await page.getByRole('dialog').getByRole('button',{name:'Save article'}).click();await wait(4000);await button('Close dialog').click();
 await button('Saved Articles').click();await caption('Saved articles');await wait(4000);
 await button('Duplicate Articles').click();await caption('Duplicate reports grouped by event');await wait(4000);
 await button('Rejected Articles').click();await caption('Filtered stories include rejection reasons');await wait(5000);
 await button('Analytics').click();await caption('Interactive analytics');await wait(9000);
 await button('Dashboard').click();await button('Import Articles').click();await caption('Import CSV or JSON');await wait(5000);await button('Close dialog').click();
 await button('Add Article').click();await caption('Manual entry runs the same analysis');await wait(5000);await button('Close dialog').click();
 await button('Simulate incoming story').click();await caption('New high-priority story triggers an alert');await wait(5000);
 await page.getByRole('button',{name:/Notifications, \d+ unread/}).click();await caption('Notification history and read status');await wait(4000);await button('Mark all as read').click();
 await button('Settings').click();await caption('Thresholds, sources and local AI health');await wait(8000);
 await button('Dashboard').click();await page.getByRole('button',{name:'Switch to dark mode'}).click();await caption('Light and dark themes');await wait(4000);await page.getByRole('button',{name:'Switch to light mode'}).click();
 await button('Live').click();await caption('Live collection from verified RSS feeds');await wait(4000);
 await button('Demo').click();await caption('Instagram trends and performance learning are described in the project guide');await wait(5000);
} finally {await context.close();await browser.close();await fetch('http://127.0.0.1:8000/api/demo/reset',{method:'POST'});}
