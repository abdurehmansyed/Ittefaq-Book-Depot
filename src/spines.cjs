// Build one small texture for the illustrated spines. Keep the order in
// registration with the catalogue embedded in the page.
const fs=require('node:fs')
const sharp=require('sharp')
const html=fs.readFileSync('docs/index.html','utf8')
const entries=[...html.matchAll(/<script type="application\/json" data-list="\w+">([\s\S]*?)<\/script>/g)].flatMap(match=>JSON.parse(match[1]))
const cols=8,rows=Math.ceil(entries.length/cols),w=60,h=74
async function build(){
  const tiles=await Promise.all(entries.map(async ([,,,,file],i)=>({
    input:await sharp('docs/'+file).resize(w,h,{fit:'cover'}).png().toBuffer(),
    left:i%cols*w,top:Math.floor(i/cols)*h
  })))
  await sharp({create:{width:cols*w,height:rows*h,channels:3,background:'#eee'}}).composite(tiles)
    .webp({quality:77}).toFile('docs/assets/spines.webp')
}
build().catch(err=>{console.error(err);process.exitCode=1})
