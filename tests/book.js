import {chromium} from 'playwright-core'
import {existsSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const executablePath=process.env.CHROME||['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
const browser=await chromium.launch({executablePath,headless:true})
try{
 const page=await browser.newPage({viewport:{width:1366,height:840}})
 await page.goto(pathToFileURL(resolve('../万界纪元-四城八境图册.html')).href)
 for(const width of [1366,390]){
  await page.setViewportSize({width,height:844})
  const result=await page.evaluate(()=>[document.querySelectorAll('article').length,document.querySelectorAll('svg').length,[...document.images].filter(im=>im.naturalWidth===1280).length,document.body.scrollWidth<=innerWidth])
  assert.deepEqual(result,[8,24,24,true]);console.log(width,result)
 }
}finally{await browser.close()}
