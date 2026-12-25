import {studio} from './studio.js'
import {createShelf,fitCovers} from './shelves.js'
import {storeHours,discovery} from './storefront.js'
const get=s=>document.querySelector(s)
const all=s=>Array.from(document.querySelectorAll(s))
const scenes=all('.scene')
const count=scenes.length, end=count-1
const root=document.documentElement, body=document.body
const stage=get('#stage'),header=get('header'),nav=get('nav')
const mark=get('.wordmark'), tag=get('.tag'), poster=get('.poster')
const toggle=get('.menu'),dropdowns=all('.dropdown button')
const rail=get('#rail'),clothes=all('.clothes > *'),choices=all('.choices button'),looks=all('.looks > *')
let selected=0,changeAt=4.8,railFocus=-1
const next=get('.next')
const reduced=matchMedia('(prefers-reduced-motion:reduce)')
const clamp=x=>Math.min(Math.max(x,0),1)
const ease=x=>clamp(x)**2*(3-2*clamp(x))
const lerp=(a,b,f)=>a+(b-a)*f
const id=n=>'#'+scenes[n].id
const lookup=hash=>scenes.findIndex(s=>s.id===hash.slice(1))
let w,h,portrait,dist,base,markX,markY,tagHeight,foot
let scene=-1,position=0,goal=0,drag=0,navigating=null
let view,paused=false,frame=0,time=0,last=0,prevRender=-100
let x=0,y=0,mouseX=0,mouseY=0
let showMap=false
tag.addEventListener('click',()=>{
  showMap=!showMap
  tag.setAttribute('aria-pressed',String(showMap))
  tag.setAttribute('aria-label',showMap?'Flip back to Ittefaq Book Depot':'Show the Google Maps QR code')
  request()
})
const layers=scenes.map(el=>({
  el,copy:el.querySelector('.story'),art:el.querySelector('.product')
}))
const colors=[[246,246,244],[225,226,228],[235,232,224],[213,224,237],[229,233,239],[25,25,28],[36,36,41],[14,14,16],[23,22,25],[20,32,54],[214,224,236],[223,229,235],[179,200,228],[41,9,16],[7,43,39],[116,11,22],[222,22,32]]
const canvas=get('#webgl')
const papers=lookup('#model-papers'),helping=lookup('#helping-books'),uniforms=lookup('#uniforms')
const paperShelf=createShelf(scenes[papers],false,reduced,request)
const guideShelf=createShelf(scenes[helping],true,reduced,request)
storeHours()
discovery(paperShelf,guideShelf)

function close(){
  for(const trigger of dropdowns){
    trigger.nextElementSibling.hidden=true
    trigger.setAttribute('aria-expanded','false')
  }
  nav.classList.remove('shown')
  toggle.setAttribute('aria-expanded','false')
}
toggle.onclick=()=>{
  const open=toggle.getAttribute('aria-expanded')!=='true'
  close()
  nav.classList.toggle('shown',open)
  toggle.setAttribute('aria-expanded',open)
}
for(const button of dropdowns)button.onclick=()=>{
  const show=button.nextElementSibling.hidden
  for(const trigger of dropdowns){
    const expanded=trigger===button&&show
    trigger.setAttribute('aria-expanded',expanded)
    trigger.nextElementSibling.hidden=!expanded
  }
}
function choose(i){
  selected=i
  changeAt=time+4.8
  choices.forEach((button,j)=>{
    button.setAttribute('aria-pressed',i===j)
    looks[j].style.setProperty('--slot',(j-i+3)%3)
    looks[j].style.zIndex=3-(j-i+3)%3
    looks[j].setAttribute('aria-hidden',j!==i)
  })
}
choices.forEach((button,i)=>button.onclick=()=>{choose(i);changeAt=Infinity})
choose(0)
clothes.forEach((img,i)=>{
  img.addEventListener('pointerenter',()=>{railFocus=i})
  img.addEventListener('pointerleave',()=>{railFocus=-1})
})
document.addEventListener('pointerdown',e=>{if(!nav.contains(e.target)&&!toggle.contains(e.target))close()})
header.addEventListener('focusout',e=>{if(e.relatedTarget&&!header.contains(e.relatedTarget))close()})
function activate(index){
  if(index===scene)return
  scene=index
  if(index===uniforms&&changeAt!==Infinity)changeAt=time+4.8
  syncVideos()
  scenes.forEach((el,i)=>{
    el.inert=i!==scene
    el.setAttribute('aria-hidden',i!==scene)
  })
  all('nav a,nav button').forEach(a=>a.removeAttribute('aria-current'))
  get('nav a[href="'+id(index)+'"]').setAttribute('aria-current','page')
  const menu=get('nav a[href="'+id(index)+'"]').closest('.dropdown')
  if(menu)menu.querySelector('button').setAttribute('aria-current','page')
  next.href=scene===end?'#home':id(index+1)
  next.querySelector('span').textContent=scene===end?'Back to top':scene?'Keep scrolling':'Scroll to explore'
  next.classList.toggle('first',scene===end)
  next.setAttribute('aria-label',scene===end?'Back to top':'Continue to '+scenes[index+1].id)
  get('footer>.call').style.visibility=scene===end?'hidden':''
}

function measure(){
  const oldDist=dist
  w=stage.clientWidth
  h=stage.clientHeight
  portrait=w<=h
  foot=get('footer').offsetHeight
  dist=(get('main').offsetHeight-h)/(count-1)
  // Fit the word to both edges with the real ink bounds including Q's tail.
  const ctx=document.createElement('canvas').getContext('2d')
  const css=getComputedStyle(mark)
  ctx.font=css.fontWeight+' '+css.fontSize+' '+css.fontFamily
  ctx.letterSpacing=css.letterSpacing
  const width=ctx.measureText(mark.textContent)
  const pad=parseFloat(getComputedStyle(header).left)
  markX=(w-2*pad)/(width.actualBoundingBoxLeft+width.actualBoundingBoxRight)
  markY=Math.min(markX*1.027,h*.291/(width.actualBoundingBoxAscent+width.actualBoundingBoxDescent))
  const desiredBase=foot+h*.017
  const box=(width.fontBoundingBoxAscent+width.fontBoundingBoxDescent)
  const below=width.fontBoundingBoxDescent-(box-parseFloat(css.fontSize))/2
  mark.style.bottom=(desiredBase-markY*(below-width.actualBoundingBoxDescent))+'px'
  mark.style.left=''
  mark.style.marginLeft=(width.actualBoundingBoxLeft*markX)+'px'
  tagHeight=tag.offsetHeight
  base=tag.offsetTop
  fitCovers()
  view?.resize(w,h)
  if(oldDist && Math.abs(dist-oldDist)>h*.08)window.scrollTo(0,Math.round(position)*dist)
  read()
  request()
}

function render(p,dt=0){
  // The WebGL timeline pauses on the school book while the two interactive
  // shelves move past it. The clothing and printing keyframes stay in sync.
  const studioP=p-Math.min(2,Math.max(0,p-(papers-1)))
  const shelves=ease((p-papers+.97)/.84)*ease((helping+.97-p)/.84)
  const a=Math.floor(p),b=Math.min(end,a+1),f=ease(p-a)
  const color=colors[a].map((c,i)=>Math.round(lerp(c,colors[b][i],f)))
  stage.style.backgroundColor='rgb('+color.join(',')+')'
  body.classList.toggle('dark',(studioP>2.5&&studioP<7.5)||studioP>10.49)
  body.classList.toggle('red',studioP>12.63)
  activate(Math.round(p))
  const leaving=ease(p/.85)
  const tagD=end-p
  const tagAngle=showMap?0:(Math.sin(time*1.15)*3.7-6+x*4)
  const tx=(portrait?0:.22)
  const ty=(.5-(base-tagHeight*.439)/h)+ease(tagD)*1.26
  if(scene===uniforms&&!reduced.matches&&time>=changeAt)choose((selected+1)%3)
  wardrobe(studioP)
  paperShelf.draw(p-papers,time,x,y,dt)
  guideShelf.draw(p-helping,time,x,y,dt)
  for(let i=0;i<count;i++){
    const {el,art,copy}=layers[i]
    const delta=p-i,d=Math.abs(delta)
    const visible=d<(art?1.46:1)
    el.style.visibility=visible?'visible':'hidden'
    if(!visible)continue
    if(i===0){
      el.style.opacity=1-ease((p-.06)/.58)
      mark.style.transform='translateY('+(-leaving*70)+'vh) scale('+markX+','+markY+')'
      for(const text of [get('.hero-copy'),get('.note')])text.style.translate='0 '+(-leaving*64)+'vh'
      if(!view)poster.style.transform='translateY('+(-leaving*26)+'%) rotate('+(leaving*42)+'deg) scale('+(1+leaving*.6)+')'
    }else{
      copy.style.opacity=1-ease((d-.08)/.45)
      copy.style.translate='0 '+(-delta*(portrait?16:32))+'vh'
      if(art){
        const turn=ease((d-.04)/1.18)
        const side=delta>0?-1:1
        const yShift=side*turn*(portrait?46:63)
        const xShift=(i%2?1:-1)*side*turn*(portrait?29:27)
        const depth=1-turn*.76
        const idle=Math.sin(time*.96+i)
        art.style.opacity=1-ease((d-.35)/.63)
        art.style.transform='translate(-50%,-50%) perspective(1300px) translate3d('+(xShift+x*.95)+'vw,'+
           (yShift+idle*1.26+y*.88)+'vh,0) rotateY('+(turn*side*46+x*9+idle*6)+'deg) rotateX('+(-y*6+turn*26)+'deg) rotateZ('+
           ((i%2?1:-1)*(2+idle*1.95)+side*turn*17)+'deg) scale('+depth+')'
      }else if(i===end){
        tag.style.transform='translate(-50%,-50%) translateY('+(-ease(tagD)*126)+'vh) perspective(1200px) rotateY('+
         ((showMap?0:x*10+Math.sin(time)*7)+tagD*105)+'deg) rotateZ('+(tagAngle+tagD*35)+'deg)'
      }
    }
  }
  view?.draw(studioP,time,x,y,{x:tx,y:ty},shelves)
}

function syncVideos(){
  for(const video of all('video')){
    const play=!paused&&(!navigating||navigating.to===scene)&&video.closest('section')===scenes[scene]&&!reduced.matches
    if(play){video.muted=true;video.play().catch(()=>{})}
    else video.pause()
  }
}

function wardrobe(p){
  if(root.classList.contains("rack-ready"))return
  const d=Math.abs(p-8.5)
  rail.style.visibility=d<1.38?'visible':'hidden'
  if(d>=1.38)return
  const appear=1-ease((d-.5)/.78)
  rail.style.opacity=appear
  rail.style.transform='translateY('+(-Math.sign(p-8.5)*(1-appear)*78)+'vh)'
  const center=1.55+2.02*(p-8)+.13*Math.sin(time*.72)
  const spacing=portrait?.396:.223
  clothes.forEach((img,i)=>{
    const dx=i-center
    const phase=time*1.62+i*1.99
    const degrees=2.6*Math.sin(phase)+5.4*Math.sin(p*Math.PI*2)
    const yaw=dx*-11+Math.cos(phase*.59)*9+x*13
    const hover=i===railFocus
    img.style.transform='translateX(-50%) translateX('+(dx*w*spacing)+'px) rotateZ('+degrees+'deg) rotateY('+yaw+'deg) rotateX('+3*Math.cos(phase)+'deg) scale('+(hover?1.065:1)+')'
    img.style.zIndex=hover?20:10-Math.floor(Math.abs(dx))
  })
}

function navigate(to,historyMode=true){
  if(to<0||to>=count)return
  close()
  if(historyMode&&location.hash!==id(to))history.pushState(null,'',id(to))
  clearTimeout(drag)
  navigating={to,from:scrollY,start:performance.now(),duration:reduced.matches?0:650+Math.abs(to-position)*150}
  request()
}

document.addEventListener('click',e=>{
  const a=e.target.closest('a[href^="#"]')
  if(!a||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return
  const i=lookup(a.hash)
  if(i<0)return
  e.preventDefault()
  if(a.closest('nav')&&toggle.offsetWidth)toggle.focus()
  navigate(i)
})
document.addEventListener('keydown',e=>{
  if(document.querySelector('dialog[open]'))return
  if(e.key==='Escape'){
    const open=dropdowns.find(t=>!t.nextElementSibling.hidden)
    if(open)open.focus()
    else if(nav.classList.contains('shown'))toggle.focus()
    close()
    return
  }
  if(e.altKey||e.ctrlKey||e.metaKey)return
  if((scene===papers||scene===helping)&&!nav.classList.contains('shown')&&!header.contains(e.target)&&['ArrowLeft','ArrowRight'].includes(e.key)){
    e.preventDefault()
    const shelf=scene===papers?paperShelf:guideShelf
    shelf.advance(e.key==='ArrowRight'?1:-1)
    return
  }
  const idx=({ArrowRight:scene+1,ArrowLeft:scene-1,PageDown:scene+1,PageUp:scene-1,Home:0,End:end})[e.key]
  if(idx!==undefined){e.preventDefault();navigate(idx)}
})
window.addEventListener('popstate',()=>navigate(Math.max(0,lookup(location.hash)),false))
window.addEventListener('pointermove',e=>{
  if(e.pointerType==='mouse'){
    mouseX=e.clientX/w*2-1
    mouseY=1-e.clientY/h*2
  }
})
document.addEventListener('pointerleave',()=>{mouseX=mouseY=0})
function interrupt(){
  if(navigating){navigating=null;read()}
}
let swipe
window.addEventListener('wheel',interrupt,{passive:true})
window.addEventListener('touchstart',e=>{
  interrupt()
  swipe=e.touches.length===1&&!e.target.closest('.bookshelf,dialog,nav')?e.touches[0]:null
},{passive:true})
window.addEventListener('touchend',e=>{
  if(!swipe)return
  const dx=swipe.clientX-e.changedTouches[0].clientX,dy=swipe.clientY-e.changedTouches[0].clientY
  if(Math.abs(dx)>68&&Math.abs(dx)>Math.abs(dy)*1.8)navigate(scene+Math.sign(dx))
  swipe=null
},{passive:true})

// Keep scrolling native. The eased resting interval holds a chapter in view
// while the visitor reads. A pause inside a transition settles the artwork.
function read(){
  if(document.querySelector('dialog[open]'))return
  const raw=clamp(scrollY/(dist*end))*end
  const floor=Math.floor(raw)
  const local=raw-floor
  if(navigating){goal=raw;return}
  goal=floor+ease((local-.145)/.71)
  if(reduced.matches)goal=Math.round(raw)
  clearTimeout(drag)
  if(goal%1!==0)drag=setTimeout(()=>{goal=Math.round(raw);request()},230)
  request()
}
window.addEventListener('scroll',read,{passive:true})

function request(){
  if(!frame&&!paused)frame=requestAnimationFrame(loop)
}
function loop(now){
  frame=0
  const dt=Math.min((now-last)/1000,.1)
  last=now
  const still=reduced.matches
  if(!still) time+=dt
  if(navigating){
    const n=navigating
    const f=n.duration?clamp((now-n.start)/n.duration):1
    window.scrollTo(0,lerp(n.from,n.to*dist,ease(f)))
    goal=lerp(n.from/dist,n.to,ease(f))
    if(f===1){navigating=null;syncVideos()}
  }
  goal=Math.max(0,Math.min(end,goal))
  position=still?goal:lerp(position,goal,1-Math.exp(-dt*14))
  if(Math.abs(goal-position)<.00065)position=goal
  x=still?0:lerp(x,mouseX,1-Math.exp(-dt*4))
  y=still?0:lerp(y,mouseY,1-Math.exp(-dt*4))
  if(position!==goal||still||now-prevRender>24){
    render(position,Math.min(.12,(now-prevRender)/1000))
    prevRender=now
  }
  if(!still||navigating||position!==goal)request()
}
function boot(){
  get('main').style.setProperty('--scenes',count)
  root.classList.add('animated')
  try{
    view=studio(canvas)
  }catch(e){
    console.warn('Using the static book for this display.',e.message)
  }
  measure()
  const initial=lookup(location.hash)
  if(initial>=0)window.scrollTo(0,dist*initial)
  position=goal=clamp(scrollY/(dist*end))*end
  requestAnimationFrame(()=>{
    render(position)
    if(view)root.classList.add('enhanced')
  })
  document.fonts.ready.then(measure)
  // Centre the same shelf again after focus returns to a transformed book.
  get('#detail').addEventListener('close',()=>{
    if(!navigating&&(scene===papers||scene===helping)){
      window.scrollTo(0,Math.round(scene*dist))
      read()
    }
  })
  window.addEventListener('resize',measure)
  reduced.addEventListener('change',()=>{syncVideos();request()})
  document.addEventListener('visibilitychange',()=>{
    paused=document.hidden
    syncVideos()
    if(!paused)request()
  })
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();root.classList.remove('enhanced')})
  canvas.addEventListener('webglcontextrestored',()=>{root.classList.add('enhanced');request()})
}
boot()
