const {chromium}=require('playwright-core')
const path=require('path'),fs=require('fs'),cp=require('child_process'),{once}=require('events')
const built=require('esbuild').buildSync({entryPoints:[path.resolve(__dirname,'films.js')],nodePaths:require('module').globalPaths,write:false,bundle:true,minify:true}).outputFiles[0].text
;(async()=>{
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader'],headless:true})
try{
 for(const type of process.argv.includes('--birdie')?['birdie']:['notebooks','notes','sports','shuttles']){
  const page=await browser.newPage()
  page.on('pageerror',e=>console.log(e))
  await page.evaluate(k=>{window.kind=k},type)
  await page.evaluate(async data=>{window.register=new Image();window.register.src='data:image/webp;base64,'+data;await window.register.decode()},fs.readFileSync('src/register.webp').toString('base64'))
  await page.addScriptTag({content:built})
  if(type==='birdie'){
    const buffer=Buffer.from(await page.evaluate(()=>frameAt(0)),'base64')
    await require('sharp')(buffer).trim().resize({width:260}).webp({quality:90}).toFile('docs/assets/birdie.webp')
    await page.close()
    continue
  }
  const ff=cp.spawn(process.env.FFMPEG || 'ffmpeg',['-hide_banner','-loglevel','error','-f','image2pipe','-vcodec','mjpeg','-r','30','-i','-','-an','-vcodec','libx264','-pix_fmt','yuv420p','-crf','18','-preset','fast','-movflags','+faststart','-y','docs/assets/'+type+'.mp4'],{windowsHide:true,stdio:['pipe','ignore','inherit']})
  for(let f=0;f<168;f++){
    const b=Buffer.from(await page.evaluate(z=>frameAt(z),f/168),'base64')
    if(f===0)await require('sharp')(b).webp({quality:87}).toFile('docs/assets/'+type+'-still.webp')
    if(!ff.stdin.write(b))await once(ff.stdin,'drain')
  }
  ff.stdin.end()
  console.log(type,await once(ff,'exit'))
  await page.close()
 }
}finally{await browser.close()}
})()
