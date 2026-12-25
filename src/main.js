import {studio} from './studio.js'
import {createShelf,fitCovers} from './shelves.js'
import {createLibrary} from './library.js'
import {bagRail,badminton} from './gear.js'
import {storeHours,discovery} from './storefront.js'
const get=s=>document.querySelector(s)
const all=s=>Array.from(document.querySelectorAll(s))
const scenes=all('.scene')
const count=scenes.length, end=count-1
const root=document.documentElement, body=document.body
const stage=get('#stage'),viewport=get('.viewport'),header=get('header'),nav=get('nav')
const paint=document.createElement('div')
paint.className='paint'
paint.setAttribute('aria-hidden','true')
viewport.prepend(paint)
const transition=document.createElement('div')
transition.className='chapter-fade'
transition.hidden=true
transition.setAttribute('aria-hidden','true')
viewport.append(transition)
const heroText=[get('.hero-copy'),get('.note')]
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
let view,paused=false,frame=0,time=0,last=0,velocity=0
let backdrop=-1,previousPosition=-1
let x=0,y=0,mouseX=0,mouseY=0
let showMap=false
let restingAt=0,inTouch=false
let graphicsLost=false
tag.addEventListener('click',()=>{
  showMap=!showMap
  tag.setAttribute('aria-pressed',String(showMap))
  tag.setAttribute('aria-label',showMap?'Flip back to Ittefaq Book Depot':'Show the Google Maps QR code')
  request()
})
const layers=scenes.map(el=>({
  el,copy:el.querySelector('.story'),art:el.querySelector('.product'),visible:null
}))
const colors=[[246,246,244],[225,226,228],[235,232,224],[213,224,237],[229,233,239],[229,237,245],[244,238,228],[25,25,28],[36,36,41],[14,14,16],[23,22,25],[28,28,55],[20,32,54],[214,224,236],[223,229,235],[179,200,228],[41,9,16],[4,52,53],[7,43,39],[116,11,22],[222,22,32]]
const fills=colors.map(color=>'rgb('+color.join(',')+')')
const canvas=get('#webgl'),videos=all('video')
const navItems=all('.logo,nav a,nav button')
const links=scenes.map(el=>get('header a[href="#'+el.id+'"]'))
const footerCall=get('footer>.call')
const papers=lookup('#model-papers'),helping=lookup('#helping-books'),uniforms=lookup('#uniforms')
const paperShelf=createShelf(scenes[papers],false,reduced,request)
const guideShelf=createShelf(scenes[helping],true,reduced,request)
const bs=lookup('#bs-books'),novels=lookup('#novels')
const courses=createLibrary(scenes[bs],reduced,request)
const fiction=createLibrary(scenes[novels],reduced,request)
const bags=lookup('#bags'),court=lookup('#badminton')
const packs=bagRail(scenes[bags],reduced,request)
const rackets=badminton(scenes[court],reduced,request)
const shelvesByScene=new Map([[papers,paperShelf],[helping,guideShelf],[bs,courses],[novels,fiction],[bags,packs],[court,rackets]])
storeHours()
discovery(paperShelf,guideShelf,courses,fiction,packs,rackets)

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
// Load the destination first, even when a menu jump crosses the whole shop.
const prepared=new Set()
function prepare(index,urgent=false){
  if(!scenes[index]||prepared.has(index))return
  prepared.add(index)
  const movie=scenes[index].querySelector('video[data-poster]')
  if(movie)movie.poster=movie.dataset.poster
  if(view&&!graphicsLost&&scenes[index].id==='university')return
  const resources=[...scenes[index].querySelectorAll('img[loading=lazy]')]
  if(index===uniforms+1||index===uniforms+2)resources.push(...rail.querySelectorAll('img[loading=lazy]'))
  for(const img of resources){
    img.fetchPriority=urgent?'high':'low'
    img.decoding='async'
    img.loading='eager'
  }
}
function activate(index){
  if(index===scene)return
  const previous=scene
  scene=index
  prepare(index,true)
  if(!navigating||navigating.to===index){
    prepare(index+1)
    prepare(index-1)
  }
  if(index===uniforms&&changeAt!==Infinity)changeAt=time+4.8
  syncVideos()
  scenes.forEach((el,i)=>{
    if(previous!==-1&&i!==previous&&i!==scene)return
    el.inert=i!==scene
    el.setAttribute('aria-hidden',i!==scene)
  })
  navItems.forEach(a=>a.removeAttribute('aria-current'))
  links[index].setAttribute('aria-current','page')
  const menu=links[index].closest('.dropdown')
  if(menu)menu.querySelector('button').setAttribute('aria-current','page')
  next.href=scene===end?'#home':id(index+1)
  next.querySelector('span').textContent=scene===end?'Back to top':scene?'Keep scrolling':'Scroll to explore'
  next.classList.toggle('first',scene===end)
  next.setAttribute('aria-label',scene===end?'Back to top':'Continue to '+scenes[index+1].id)
  footerCall.style.visibility=scene===end?'hidden':''
}

function measure(){
  previousPosition=-1
  const oldDist=dist
  w=stage.clientWidth
  h=stage.clientHeight
  portrait=w<=h
  foot=get('footer').offsetHeight
  courses.measure(w,h,header.offsetHeight,foot)
  fiction.measure(w,h,header.offsetHeight,foot)
  packs.measure(w,h,header.offsetHeight,foot)
  rackets.measure(w,h,header.offsetHeight,foot)
  // Use the small viewport for the scroll step. Browser bars may change the
  // visible height on every swipe without changing this measurement.
  dist=h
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
  const ascent=width.fontBoundingBoxAscent??width.actualBoundingBoxAscent
  const descent=width.fontBoundingBoxDescent??width.actualBoundingBoxDescent
  const below=descent-(ascent+descent-parseFloat(css.fontSize))/2
  mark.style.bottom=(desiredBase-markY*(below-width.actualBoundingBoxDescent))+'px'
  mark.style.left=''
  mark.style.marginLeft=(width.actualBoundingBoxLeft*markX)+'px'
  tagHeight=tag.offsetHeight
  base=tag.offsetTop
  fitCovers()
  view?.resize(w,h)
  if(oldDist&&oldDist!==dist){
    const p=navigating?.to??(reduced.matches?Math.round(position):position)
    transition.hidden=true
    navigating=null
    window.scrollTo(0,p*dist)
    position=goal=p
    velocity=0
  }
  read()
  request()
}

function render(p,dt=0){
  // The interactive displays own their frames. Park the WebGL timeline
  // while they pass so the garments and the closing tag remain in sync.
  const studioP=p-Math.min(2,Math.max(0,p-(papers-1)))-Math.min(2,Math.max(0,p-(bs-1)))
                -clamp(p-bags+1)-clamp(p-court+1)
  const shelves=Math.max(ease((p-papers+.97)/.84)*ease((helping+.97-p)/.84),
                         ease((p-bs+.97)/.84)*ease((novels+.97-p)/.84),
                         ease((.97-Math.abs(p-bags))/.84),ease((.97-Math.abs(p-court))/.84))
  const moved=p!==previousPosition
  if(moved){
    previousPosition=p
    const a=Math.floor(p)
    // Only the opacity changes per frame. The two colour layers can stay
    // on the compositor instead of repainting the full window on scroll.
    if(a!==backdrop){
      viewport.style.backgroundColor=fills[a]
      paint.style.backgroundColor=fills[Math.min(end,a+1)]
      backdrop=a
    }
    paint.style.opacity=ease(p-a)
    body.classList.toggle('dark',(studioP>2.5&&studioP<7.5)||studioP>10.49)
    body.classList.toggle('red',studioP>12.63)
    activate(Math.round(p))
  }
  const leaving=ease(p/.85)
  const tagD=end-p
  const tagAngle=showMap?0:(Math.sin(time*1.15)*3.7-6+x*4)
  const tx=(portrait?0:.22)
  const ty=(.5-(base-tagHeight*.439)/h)+ease(tagD)*1.26
  if(scene===uniforms&&!reduced.matches&&time>=changeAt)choose((selected+1)%3)
  if(moved||Math.abs(studioP-8.5)<1.38)wardrobe(studioP)
  paperShelf.draw(p-papers,time,x,y,dt)
  guideShelf.draw(p-helping,time,x,y,dt)
  courses.draw(p-bs,dt)
  fiction.draw(p-novels,dt)
  packs.draw(p-bags,time,dt,x)
  rackets.draw(p-court,time,dt,x)
  for(let i=0;i<count;i++){
    if(!moved&&!layers[i].visible)continue
    const {el,art,copy}=layers[i]
    const delta=p-i,d=Math.abs(delta)
    const visible=d<1
    if(visible!==layers[i].visible){
      el.style.visibility=visible?'visible':'hidden'
      layers[i].visible=visible
    }
    if(!visible)continue
    if(i===0){
      if(!moved&&view)continue
      el.style.opacity=1-ease((p-.06)/.58)
      mark.style.transform='translateY('+(-leaving*70)+'vh) scale('+markX+','+markY+')'
      for(const text of heroText)text.style.translate='0 '+(-leaving*h*.64)+'px'
      if(!view)poster.style.transform='translateY('+(-leaving*26)+'%) rotate('+(leaving*42)+'deg) scale('+(1+leaving*.6)+')'
    }else{
      if(moved){
        copy.style.opacity=1-ease((d-.10)/.49)
        copy.style.translate='0 '+(-delta*(portrait?.16:.32)*h)+'px'
      }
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
  if(!graphicsLost)view?.draw(studioP,time,x,y,{x:tx,y:ty},shelves,dt)
}

function syncVideos(){
  const blocked=paused||reduced.matches||document.querySelector('dialog[open]')
  for(const video of videos){
    const play=!blocked&&(!navigating||navigating.to===scene)&&video.closest('section')===scenes[scene]
    if(play){video.muted=true;video.play().catch(()=>{})}
    else video.pause()
  }
}

function wardrobe(p){
  if(!graphicsLost&&root.classList.contains("rack-ready"))return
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

function navigate(to,historyMode=true,settling=false){
  if(to<0||to>=count)return
  prepare(to,true)
  if(!settling)close()
  if(historyMode&&location.hash!==id(to))history.pushState(null,'',id(to))
  clearTimeout(drag)
  const distance=Math.abs(to-position)
  // Long menu jumps would otherwise flash through many unrelated products
  // and force all of their images and textures to load at once.
  const direct=distance>2.1&&!settling&&!reduced.matches
  const duration=direct?540:settling?170+distance*255:440+distance*142
  transition.hidden=!direct
  if(direct){
    transition.style.backgroundColor=fills[Math.round(position)]
    transition.style.opacity='0'
  }
  navigating={to,direct,from:settling?goal:position,scrollStart:scrollY,start:performance.now(),duration:reduced.matches?0:duration}
  restingAt=to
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
  if(shelvesByScene.has(scene)&&!nav.classList.contains('shown')&&!header.contains(e.target)&&['ArrowLeft','ArrowRight'].includes(e.key)){
    e.preventDefault()
    const shelf=shelvesByScene.get(scene)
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
  clearTimeout(drag)
  if(navigating){
    transition.hidden=true
    navigating=null
    restingAt=Math.round(position)
    read()
  }
}
let swipe
window.addEventListener('wheel',interrupt,{passive:true})
window.addEventListener('touchstart',e=>{
  inTouch=true
  interrupt()
  swipe=e.touches.length===1&&!e.target.closest('.bookshelf,.library,.gear,dialog,nav')?e.touches[0]:null
},{passive:true})
window.addEventListener('touchend',e=>{
  inTouch=e.touches.length>0
  if(!inTouch&&!navigating)read()
  if(!swipe)return
  const dx=swipe.clientX-e.changedTouches[0].clientX,dy=swipe.clientY-e.changedTouches[0].clientY
  if(Math.abs(dx)>68&&Math.abs(dx)>Math.abs(dy)*1.8)navigate(scene+Math.sign(dx))
  swipe=null
},{passive:true})
window.addEventListener('touchcancel',()=>{
  inTouch=false
  swipe=null
  read()
},{passive:true})

// Keep scrolling native. The eased resting interval holds a chapter in view
// while the visitor reads. A pause inside a transition settles the artwork.
function read(){
  if(navigating||document.querySelector('dialog[open]'))return
  const raw=clamp(scrollY/(dist*end))*end
  const floor=Math.floor(raw)
  const local=raw-floor
  // Keep some response at the beginning of a gesture. A long dead zone
  // followed by fast movement made the scroll feel uneven on wheel mice.
  goal=floor+lerp(local,ease(local),.46)
  if(reduced.matches)goal=Math.round(raw)
  clearTimeout(drag)
  if(Math.abs(raw-Math.round(raw))<.002)restingAt=Math.round(raw)
  else if(!inTouch&&!reduced.matches){
    // Settle the native position as well as the picture. That way a second
    // wheel gesture always starts from the same place the visitor sees.
    drag=setTimeout(()=>{
      if(inTouch||navigating||document.querySelector('dialog[open]'))return
      const travel=raw-restingAt
      let to=Math.round(raw)
      const threshold=Math.min(.21,90/dist)
      if(Math.abs(travel)>=threshold&&Math.abs(travel)<.5)to=restingAt+Math.sign(travel)
      navigate(to,false,true)
    },130)
  }
  request()
}
window.addEventListener('scroll',read,{passive:true})

function request(){
  if(!frame&&!paused)frame=requestAnimationFrame(loop)
}
function loop(now){
  frame=0
  if(paused||document.querySelector('dialog[open]')){last=0;return}
  const step=last?Math.min(.064,Math.max(0,(now-last)/1000)):1/60
  last=now
  const still=reduced.matches
  if(!still)time+=step
  if(navigating){
    const n=navigating
    const f=n.duration?clamp((now-n.start)/n.duration):1
    if(n.direct){
      transition.style.opacity=ease(f/.37)*(1-ease((f-.45)/.55))
      if(f>=.4&&!n.switched){
        n.switched=true
        position=goal=n.to
        velocity=0
        window.scrollTo(0,n.to*dist)
      }
    }else{
      window.scrollTo(0,lerp(n.scrollStart,n.to*dist,ease(f)))
      goal=lerp(n.from,n.to,ease(f))
    }
    if(f===1){transition.hidden=true;navigating=null;syncVideos()}
  }
  goal=Math.max(0,Math.min(end,goal))
  // Exact solution of a critically damped spring for the elapsed frame.
  // Carry momentum through scroll events, direction changes and settling.
  const offset=position-goal
  if(still||Math.abs(offset)<.00006&&Math.abs(velocity)<.003){
    position=goal
    velocity=0
  }else{
    const rate=inTouch?39:27
    // On reversal, remove residual momentum that would pull the scene
    // away from the finger, or send it past a new resting point.
    if(offset*velocity>0)velocity=0
    const decay=Math.exp(-rate*step)
    const impulse=(velocity+rate*offset)*step
    velocity=(velocity-rate*impulse)*decay
    if(offset*(offset+impulse)<=0){position=goal;velocity=0}
    else position=Math.max(0,Math.min(end,goal+(offset+impulse)*decay))
  }
  x=still?0:lerp(x,mouseX,1-Math.exp(-step*5))
  y=still?0:lerp(y,mouseY,1-Math.exp(-step*5))
  // Use the browser's native frame cadence, including 90/120/144 Hz panels.
  render(position,step)
  const shelf=position===bs?courses:position===novels?fiction:null
  if(navigating||position!==goal||(!still&&(!shelf||shelf.moving())))request()
  else last=0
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
  restingAt=Math.round(position)
  requestAnimationFrame(()=>{
    render(position)
    if(view)root.classList.add('enhanced')
  })
  document.fonts.ready.then(measure)
  for(const dialog of all('dialog')){
    dialog.addEventListener('close',()=>{syncVideos();request()})
    dialog.addEventListener('toggle',()=>{if(dialog.open)syncVideos()})
  }
  // Centre the same shelf again after focus returns to a transformed book.
  get('#detail').addEventListener('close',()=>{
    if(!navigating&&shelvesByScene.has(scene)){
      window.scrollTo(0,Math.round(scene*dist))
      read()
    }
  })
  if('ResizeObserver' in window){
    new ResizeObserver(()=>{
      if(w!==stage.clientWidth||h!==stage.clientHeight)measure()
    }).observe(stage)
  }else window.addEventListener('resize',measure)
  reduced.addEventListener('change',()=>{syncVideos();request()})
  document.addEventListener('visibilitychange',()=>{
    paused=document.hidden
    courses.reset()
    fiction.reset()
    syncVideos()
    if(!paused){last=0;request()}
  })
  canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault()
    graphicsLost=true
    prepared.delete(lookup('#university'))
    prepare(lookup('#university'))
    root.classList.remove('enhanced')
    request()
  })
  canvas.addEventListener('webglcontextrestored',()=>{
    graphicsLost=false
    root.classList.add('enhanced')
    request()
  })
}
boot()
