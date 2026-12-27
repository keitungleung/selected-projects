// Run with FIELDWORK_URL set. --preview serves local HTML to the isolated
// test tabs, using the same approved live service for throwaway ballots.
const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const home=process.env.FIELDWORK_URL
assert.ok(home&&home.endsWith('/'))
const html=fs.readFileSync(path.resolve('index.html'))
const preview=process.argv.includes('--preview')
const errors=[]
async function profile(browser,width,noSocket=false){
  const context=await browser.newContext({viewport:{width,height:960},reducedMotion:'reduce'})
  if(preview)await context.route(home,route=>route.fulfill({body:html,contentType:'text/html'}))
  if(noSocket)await context.addInitScript(()=>{window.WebSocket=undefined})
  const p=await context.newPage()
  p.setDefaultTimeout(18000)
  p.on('pageerror',e=>errors.push(e.message))
  p.on('request',r=>{
    const url=r.url().split('#')[0]
    if(url!==home&&!url.startsWith('data:')&&!url.startsWith('blob:')&&url!=='https://fieldwork-scout-rooms.pages.dev/v1')errors.push('Unexpected request')
  })
  return p
}
async function goto(p,url){
  const response=await p.goto(url,{timeout:40000})
  if(response)assert.ok((await response.body()).equals(html),'Unexpected page version')
}
async function capture(p,name){
  const width=p.viewportSize().width
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width,name)
  if(process.env.CAPTURE)await p.screenshot({path:path.join(process.env.CAPTURE,name+'.png')})
}
const click=(p,s)=>p.locator(s).first().click()
const wait=(p,s)=>p.locator(s).first().waitFor()
async function vote(p,score){
  await p.locator('[data-control=guest]').evaluate((el,n)=>{
    el.value=n
    el.dispatchEvent(new Event('input',{bubbles:true}))
    el.dispatchEvent(new Event('change',{bubbles:true}))
  },score)
  await click(p,'[data-control=advance]')
}
async function run(browser){
  const host=await profile(browser,1440),a=await profile(browser,390),b=await profile(browser,320,true)
  let invitation,deleted=false
  try{
    await goto(host,home+'#scout/shortlist/sample')
    await wait(host,'.rank-grid')
    await host.locator('[data-control=personal15]').press('Home')
    await click(host,'[data-action=new-room]')
    await click(host,'[data-create]')
    await wait(host,'.share-box input')
    invitation=await host.inputValue('.share-box input')
    assert.ok(invitation.startsWith(home+'#scout/room/')&&invitation.length===home.length+48)
    await host.keyboard.press('Escape')
    await wait(host,'.live-board')
    await wait(host,'.live-state:has-text("Live")')
    await capture(host,'host-waiting')
    console.log('Host created one room and received a socket connection')
    await Promise.all([goto(a,invitation),goto(b,invitation)])
    await wait(a,'[data-control=guest]')
    await wait(b,'[data-control=guest]')
    await capture(a,'guest-initial')
    await vote(a,0)
    await wait(host,'.room-band:has-text("1 scout · 1 rating")')
    await vote(b,80)
    await wait(host,'.room-band:has-text("2 scouts · 2 ratings")')
    assert.equal(await a.locator('.live-board').count(),0)
    await a.reload()
    await wait(a,'.review-roster')
    assert.equal(await a.innerText('.review-roster button:first-child b'),'0')
    console.log('Guests are blind and partial scores arrived before completion')
    for(const [guest,list] of [[a,[71,98,43,70,82,91,65,55,78]],[b,[90,75,67,96,84,45,75,66,82]]]){
      for(const value of list)await vote(guest,value)
      await wait(guest,'.live-board')
    }
    await wait(host,'.room-band:has-text("2 scouts · 20 ratings")')
    const first='.vote-sheet tbody tr:has-text("Yori Velune")'
    assert.deepEqual(await host.locator(first+' td').allInnerTexts().then(r=>[r[0],r[1],r[3],r[4]]),['0','40','0','80'])
    await capture(host,'group-board')
    await wait(host,'.same-picks')
    if(process.env.CAPTURE){
      await host.mouse.move(0,0)
      await host.locator('.live-board').screenshot({path:path.join(process.env.CAPTURE,'room-detail.png')})
    }
    await capture(a,'group-mobile')
    await capture(b,'group-small')
    await host.selectOption('[data-control=member]','1')
    await wait(host,'.lane-head:has-text("Scout 01")')
    await host.selectOption('[data-control=member]','0')
    await click(host,'[data-control=replay]')
    assert.equal(await host.locator('.hit-grid .tag').count(),9)
    await click(a,'[data-control=revise]')
    await click(a,'[data-control=slot][value="0"]')
    await vote(a,96)
    await wait(host,first+' td:nth-child(3):has-text("88")')
    await wait(b,first+' td:nth-child(3):has-text("88")')
    assert.equal(await host.locator('.vote-sheet th[scope=col]').count(),6)
    await host.reload()
    await wait(host,'[data-action=end-room]')
    await wait(host,first+' td:nth-child(3):has-text("88")')
    await click(host,'.room-bottom a')
    await wait(host,'.prior-rooms')
    assert.equal(await host.inputValue('[data-control=personal15]'),'0')
    await click(host,'.prior-rooms summary')
    await click(host,'.prior-rooms a')
    await wait(host,'.live-board')
    const [d]=await Promise.all([host.waitForEvent('download'),click(host,'[data-action=group-csv]')])
    const rows=fs.readFileSync(await d.path(),'utf8').trim().split('\n')
    assert.equal(rows.length,11)
    assert.ok(rows.some(r=>r.includes('Yori Velune,0,88,2,')&&r.endsWith(',96,80')))
    console.log('Live and polling views agree on a corrected mean, without duplicate voters')
    await click(host,'[data-action=end-room]')
    await click(host,'[data-remove]')
    await wait(host,'text=Room unavailable')
    deleted=true
    await wait(a,'text=Room unavailable')
    assert.deepEqual(errors,[])
    console.log('Host recovery, matrix export and real-time deletion passed')
  }finally{
    if(!deleted&&invitation){
      await host.keyboard.press('Escape')
      await goto(host,invitation)
      await click(host,'[data-action=end-room]')
      await click(host,'[data-remove]')
      await wait(host,'text=Room unavailable')
    }
  }
}
;(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true})
  try{await run(browser)}finally{await browser.close()}
})().catch(e=>{console.error(e.message.replace(/#scout\/room\/[\w-]+/g,'#scout/room/…'));process.exitCode=1})
