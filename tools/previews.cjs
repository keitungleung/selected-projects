// Optional publication step. Capture actual, offline browser states for the project notes.
const { chromium } = require('playwright-core')
const { execFileSync } = require('node:child_process')
const { mkdtempSync, mkdirSync, rmSync } = require('node:fs')
const { tmpdir } = require('node:os')
const { join, resolve } = require('node:path')
const { pathToFileURL } = require('node:url')
const output = resolve(__dirname,'../docs/images')
const home = pathToFileURL(resolve(__dirname,'../index.html')).href

async function capture(browser, temp) {
  const page = await browser.newPage({viewport:{width:1440,height:1300},offline:true,reducedMotion:'reduce'})
  await page.goto(home)
  await page.locator('.gallery').waitFor()
  const bottom = async selector => page.locator(selector).first().evaluate(el=>el.getBoundingClientRect().bottom)
  await page.screenshot({path:join(output,'fieldwork.png'),
    clip:{ x:0,y:0,width:1440,height:Math.ceil(await bottom('.gallery'))+40 }})
  await page.setViewportSize({width:1200,height:1450})
  for (const id of ['ledger','resale','signals','compiler']) {
    await page.goto(home+'#'+id)
    await page.locator('.stamp').waitFor()
    const frame = async path=>{
      const top = Math.floor((await page.locator('#lab').boundingBox()).y)
      const height = Math.ceil(await bottom('.twins'))-top
      await page.screenshot({path,clip:{x:36,y:top,width:1128,height}})
    }
    if (id==='ledger') {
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
    execFileSync('ffmpeg',['-v','error','-y','-framerate','1/3','-i',join(temp,'stage%d.png'),
      '-filter_complex','split[a][b];[a]palettegen=stats_mode=full[p];[b][p]paletteuse=dither=none',
      '-loop','0',join(output,'close.gif')])
  } finally {
    await browser.close()
    rmSync(temp,{recursive:true,force:true})
  }
})().catch(e=>{console.error(e);process.exitCode=1})
