// Export a single, self-contained HTML copy for use without a local server.
const fs=require('node:fs')
const read=name=>fs.readFileSync('docs/'+name,'utf8')
const url=file=>{
 const type=file.endsWith('woff2')?'font/woff2':file.endsWith('mp4')?'video/mp4':file.endsWith('svg')?'image/svg+xml':file.endsWith('jpg')?'image/jpeg':file.endsWith('png')?'image/png':'image/webp'
 return 'data:'+type+';base64,'+fs.readFileSync('docs/'+file).toString('base64')
}
const script=read('store.js').replace(/<\/script/gi,'<\\/script')
const license=['inter-tight-license.txt','three-license.txt','naskh-license.txt'].map(f=>read('assets/'+f)).join('\n')
const html=read('index.html')
 .replace('<link rel="stylesheet" href="./style.css">',()=>'<style>'+read('style.css')+'</style>')
 .replace(/<link rel="stylesheet" href="\.\/storefront\.css[^"]*">/,()=>'<style>'+read('storefront.css')+'</style>')
 .replace(/<link rel="stylesheet" href="\.\/library\.css[^"]*">/,()=>'<style>'+read('library.css')+'</style>')
 .replace(/<link rel="stylesheet" href="\.\/gear\.css[^"]*">/,()=>'<style>'+read('gear.css')+'</style>')
 .replace(/<link rel="preload"[^>]+>/g,'')
 .replace(/<script defer[^>]+><\/script>/,'')
 .replace(/\.\/((?:assets\/[\w-]+\.(?:mp4|webp|png|jpg|woff2))|icon\.svg)/g,(_,name)=>url(name))
 .replace('</body>',()=>'<script>'+script+'</script>\n<!-- '+license+' -->\n</body>')
fs.writeFileSync('../Ittefaq Book Depot.html',html)
