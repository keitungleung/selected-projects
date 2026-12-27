// Optional publication step. Capture actual, offline browser states for the project notes.
const { chromium } = require('playwright-core')
const { execFileSync } = require('node:child_process')
const { mkdtempSync, mkdirSync, rmSync } = require('node:fs')
const { tmpdir } = require('node:os')
const { join, resolve } = require('node:path')
const { pathToFileURL } = require('node:url')
const Sessions = require('../web/sessions')
const output = process.env.FIELDWORK_PREVIEWS || resolve(__dirname,'../docs/images')
const home = pathToFileURL(resolve(__dirname,'../index.html')).href

async function capture(browser, temp) {
  const page = await browser.newPage({viewport:{width:1440,height:2900},offline:true,reducedMotion:'reduce'})
  await page.goto(home)
  await page.locator('.gallery').waitFor()
  const bottom = async selector => page.locator(selector).first().evaluate(el=>el.getBoundingClientRect().bottom)
  await page.screenshot({path:join(output,'fieldwork.png'),
    clip:{ x:0,y:0,width:1440,height:Math.ceil(await bottom('.gallery'))+40 }})
  await page.setViewportSize({width:1200,height:3200})
  for (const id of ['scout','fans','deal','tour','identity','sync','ledger','resale','signals','compiler','forecast','lineup']) {
    await page.goto(home+'#'+id)
    await page.locator('.stamp').waitFor()
    const frame = async path=>{
      const top = Math.floor((await page.locator('#lab').boundingBox()).y)
      const height = Math.ceil(await bottom(id==='sync'?'#permission':'.twins'))-top
      await page.screenshot({path,clip:{x:36,y:top,width:1128,height}})
    }
    if (id==='scout') {
      await frame(join(output,'scout.png'))
      for(const [i,value] of ['Balanced','Early growth','Loyal fans'].entries()) {
        await page.locator(`[data-control=preset][value="${value}"]`).click()
        await page.mouse.move(2,2)
        const top = Math.floor((await page.locator('.tuning').boundingBox()).y)-15
        const end = Math.ceil(await bottom('.roster'))+8
        await page.screenshot({path:join(temp,`scout${i}.png`),clip:{x:36,y:top,width:1128,height:end-top}})
      }
      await page.locator('[data-action=reset]').click()
      for(const value of ['Map','Compare']){
        await page.locator(`[data-control=tab][value="${value}"]`).click()
        await page.mouse.move(2,2)
        const section=value==='Map'?'.star-map':'.compare-cards'
        const start=Math.floor((await page.locator(section).boundingBox()).y)-8
        const end=value==='Map'?await bottom('.star-map>section'):await bottom('.hex')
        await page.screenshot({path:join(output,value.toLowerCase()+'.png'),clip:{x:36,y:start,width:1128,height:Math.ceil(end)-start+24}})
      }
      await page.goto(home+'#scout/shortlist/sample')
      await page.locator('.rank-grid').waitFor()
      await page.mouse.move(0,0)
      const top=Math.floor((await page.locator('.short-heading').boundingBox()).y)-12
      const end=Math.ceil(await bottom('.short-pair'))+8
      await page.screenshot({path:join(output,'shortlist.png'),clip:{x:36,y:top,width:1128,height:end-top}})
      await page.locator('[data-action=invite]').click()
      const invite=await page.locator('.share-box input').inputValue()
      await page.keyboard.press('Escape')
      const snapshot=Sessions.unpack(invite.split('/').pop())
      const demo=[85,60,91,48,63,78,87,72,69,95]
      snapshot.entries.forEach((r,i)=>{r.guest=demo[i]})
      const result='#scout/session/'+Sessions.pack(snapshot,true)
      console.log('Example invitation',invite,'\nExample comparison',result)
      await page.goto(home+result)
      await page.locator('.lanes').waitFor()
      await page.mouse.move(0,0)
      const y=Math.floor((await page.locator('.round').boundingBox()).y)
      await page.screenshot({path:join(output,'panel.png'),clip:{x:36,y,width:1128,height:Math.ceil(await bottom('.selected-review'))-y+14}})
    } else if (id==='lineup') {
      await page.locator('.gig-print').waitFor()
      await page.locator('#lab').screenshot({path:join(output,'lineup.png')})
    } else if (id==='ledger') {
      for (let i=0; i<3; i++) {
        await page.locator(`[data-control=stage][value="${i}"]`).click()
        await page.mouse.move(2,2)
        await frame(join(temp,`stage${i}.png`))
      }
    } else {
      if (id==='signals') await page.locator('[data-control=reveal]').click()
      await frame(join(output,id+'.png'))
    }
  }
}

;(async () => {
  mkdirSync(output,{recursive:true})
  const temp = mkdtempSync(join(tmpdir(),'fieldwork-'))
  const browser = await chromium.launch({channel:'chrome',headless:true})
  try {
    await capture(browser,temp)
    for (const [pattern,file] of [['stage','close'],['scout','ranking']]) {
      execFileSync('ffmpeg',['-v','error','-y','-framerate','1/3','-i',join(temp,pattern+'%d.png'),
      '-filter_complex','split[a][b];[a]palettegen=stats_mode=full[p];[b][p]paletteuse=dither=none',
      '-loop','0',join(output,file+'.gif')])
    }
  } finally {
    await browser.close()
    rmSync(temp,{recursive:true,force:true})
  }
})().catch(e=>{console.error(e);process.exitCode=1})
