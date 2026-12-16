import {chromium} from 'playwright-core'
import {preview} from 'vite'
import assert from 'node:assert/strict'
const local=process.argv[2]?null:await preview({configFile:false,build:{outDir:'../docs'},preview:{host:'127.0.0.1',port:0}})
const home=process.argv[2]||local.resolvedUrls.local[0]
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',args:['--enable-unsafe-swiftshader']})
const errors=[]
try{
 for(const mobile of [true,false]){
 const p=await browser.newPage({viewport:mobile?{width:375,height:812}:{width:820,height:600},hasTouch:mobile,isMobile:mobile})
 p.setDefaultTimeout(50000)
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error'||m.text().startsWith('font failed'))errors.push(m.text());if(m.type()==='info')console.log(m.text())})
 p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
 await p.goto(home)
 assert.ok(await p.locator('img[src="./flower.jpg"]').evaluate(i=>i.naturalWidth>0))
 const act=sel=>p.locator(sel)[mobile?'tap':'click']()
 if(mobile)await act('a[href="./flower/"]')
 else await p.goto(home+'flower/?seek=29')
 await p.waitForSelector(mobile?'[data-stage=growing]':'[data-stage=orbit]')
 assert.equal(await p.evaluate(()=>document.fonts.size),36)
 await p.waitForTimeout(1000)
 async function reveal(){
 if(mobile)await p.touchscreen.tap(180,320)
 else await p.mouse.move(180,220)
 }
 await reveal()
 await act('nav button')
 await p.waitForSelector('[data-stage=growing]')
 if(mobile)await p.touchscreen.tap(185,330)
 else await p.mouse.move(210,260)
 await act('nav a')
 await p.waitForSelector('h1')
 assert.equal(await p.title(),'Joonghyunground')
 console.log(mobile?'Mobile OK':'Desktop OK')
 await p.close()
 }
 assert.deepEqual(errors,[])
}finally{await browser.close();local?.httpServer.close()}
