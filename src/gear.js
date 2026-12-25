import {overlay} from './storefront.js'

const tau=2*Math.PI
const wrap=(i,n)=>(i%n+n)%n
const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
const mix=(a,b,k)=>a+(b-a)*k
const px=n=>n.toFixed(2)+'px'
const translate=(x,y)=>'translate3d('+px(x)+','+px(y)+',0)'
const rotate=n=>' rotate('+n.toFixed(3)+'deg)'

// Capture sideways gestures only after they have a clear direction. Vertical
// movement belongs to the document, including gestures that start on a bag.
function gestures(area,start,change,finish){
  let drag,ignoreClick=false
  area.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return
    ignoreClick=false
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0}
  })
  area.addEventListener('pointermove',e=>{
    if(!drag||e.pointerId!==drag.id)return
    const dx=e.clientX-drag.x
    if(!ignoreClick){
      if(Math.abs(dx)<8||Math.abs(dx)<Math.abs(e.clientY-drag.y))return
      area.setPointerCapture(e.pointerId)
      ignoreClick=true
      start()
    }
    drag.dx=dx
    change(dx)
  })
  function release(e){
    if(!drag||e.pointerId!==drag.id||e.type==='lostpointercapture'&&e.target!==area)return
    if(ignoreClick)finish(drag.dx)
    drag=null
  }
  for(const type of ['pointerup','pointercancel','lostpointercapture'])area.addEventListener(type,release)
  area.addEventListener('click',e=>{
    if(ignoreClick&&e.detail){e.stopPropagation();ignoreClick=false}
  },true)
}

function inspect(img,title,label,description){
  const dialog=document.querySelector('#detail')
  const hero=new Image()
  hero.className='gear-detail'
  hero.src=img.src
  hero.alt=img.alt
  dialog.querySelector('.detail-cover').replaceChildren(hero)
  dialog.querySelector('.label').textContent=label
  dialog.querySelector('h2').textContent=title
  dialog.querySelector('p').textContent=description
  overlay(dialog)
}

function entrance(space,delta){
  const d=Math.abs(delta)
  space.style.opacity=1-ease((d-.23)/.53)
  space.style.transform='translate3d(0,'+(-delta*72)+'%,0) scale('+(1-.17*ease(d))+')'
}

export function bagRail(section,reduced,request){
  const line=section.querySelector('.bag-line')
  const scene=section.querySelector('.display-space')
  const bags=Array.from(line.querySelectorAll('.pack'))
  const tabs=Array.from(section.querySelectorAll('.pack-filter button'))
  const [prev,caption,next]=section.querySelectorAll('.pack-controls button')
  let size,rx,ry,startAt,dragging=false,index=-1,cursor=0,target=0,velocity=0,elapsed=0,previous
  const total=bags.length
  function measure(w,h,top,foot){
    const space=h-top-foot
    const portrait=w<=h
    size=Math.min(w*(portrait?.69:.275),space*(portrait?.421:.456))
    rx=Math.min(w*(portrait?.456:.414),size*(portrait?1.18:1.82))
    ry=Math.min(size*.142,space*.064)
    line.style.setProperty('--radius',px(rx))
    line.style.setProperty('--depth',px(ry))
    line.style.setProperty('--size',px(size))
    line.style.top=px(top+space*(portrait&&w/h<.53?.17:.132))
    line.style.height=px(size*1.21)
  }
  function update(i){
    if(i===index)return
    index=i
    const school=i<3
    const name=bags[i].dataset.title
    caption.querySelector('b').textContent=name
    caption.setAttribute('aria-label','View '+name+' '+(school?'school':'college')+' bag')
    tabs.forEach((button,j)=>button.setAttribute('aria-pressed',j===(school?0:1)))
    bags.forEach((button,j)=>button.setAttribute('aria-pressed',j===i))
  }
  function detail(){
    const item=bags[index],img=item.querySelector('img')
    elapsed=0
    inspect(img,item.dataset.title,index<3?'School bag':'College bag',
      img.alt+'. Bring your books to check the fit. Call to confirm the colours and sizes available today.')
  }
  function advance(step){
    elapsed=0
    target+=step
    request()
  }
  const pick=i=>advance(wrap(i-target+total/2,total)-total/2)
  prev.onclick=()=>advance(-1)
  next.onclick=()=>advance(1)
  caption.onclick=detail
  tabs.forEach((tab,i)=>tab.onclick=()=>pick(i*3))
  bags.forEach((bag,i)=>bag.onclick=()=>i===index?detail():pick(i))
  gestures(line,()=>{dragging=true;startAt=cursor;velocity=0},dx=>{
    cursor=startAt-dx/(size*.76)
    request()
  },dx=>{
    dragging=false
    target=Math.round(cursor)
    if(Math.abs(dx)>28&&target===Math.round(startAt))target-=Math.sign(dx)
    elapsed=0
    request()
  })

  function draw(delta,t,dt,x){
    if(Math.abs(delta)>=1){elapsed=0;return}
    if(previous!==delta){entrance(scene,delta);previous=delta}
    if(Math.abs(delta)>.05||dragging)elapsed=0
    else if(!reduced.matches&&(elapsed+=dt)>3.65){target++;elapsed=0}
    if(reduced.matches&&!dragging){cursor=target;velocity=0}
    else if(!dragging){
      // Critically damped trolley motion, with the pack trailing its hook.
      const offset=cursor-target
      const force=(velocity+8.7*offset)*dt
      const drag=Math.exp(-8.7*dt)
      cursor=target+(offset+force)*drag
      velocity=(velocity-8.7*force)*drag
    }
    update(wrap(Math.round(cursor),total))
    const sweep=cursor+delta*.95
    for(let i=0;i<total;i++){
      const bag=bags[i]
      const angle=tau*(i-sweep)/total
      const lateral=Math.sin(angle),z=Math.cos(angle)
      // Project one circular rail onto an ellipse. The camera is above the
      // horizontal track, so the nearer edge appears lower in the frame.
      const depth=(z+1)*.5
      const scale=.39+.61*depth*depth
      const projection=1/(1-.21*z)
      const side=rx*lateral*.9777*projection
      const y=ry*(z-.21)*projection
      const wave=reduced.matches?0:Math.sin(t*1.88+i*1.23)
      const pitch=-lateral*22+x*5
      const swing=wave*2.75+Math.max(-12,Math.min(12,velocity*-3.2*z))+lateral*3
      bag.style.transform=translate(side,y)+' scale('+scale.toFixed(4)+') perspective(950px) rotateY('+pitch.toFixed(2)+'deg)'+rotate(swing)
      const layer=2+Math.round(depth*80)
      if(bag.style.zIndex!==String(layer))bag.style.zIndex=String(layer)
    }
  }
  return {draw,measure,advance,pick}
}

export function badminton(section,reduced,request){
  const scene=section.querySelector('.display-space')
  const court=section.querySelector('.court')
  const options=Array.from(section.querySelectorAll('.racket-types button'))
  const rackets=Array.from(court.querySelectorAll('.racquet'))
  const bird=court.querySelector('.birdie'),impact=court.querySelector('.impact')
  const smash=section.querySelector('.smash')
  const blades=rackets.map(racket=>racket.querySelector('img'))
  let width,height,length,portrait,index=-1,previous
  let rally=0,elapsed=0,manual=false
  const count=options.length
  function measure(w,h,top,foot){
    const room=h-top-foot
    portrait=w<=h
    width=portrait?w:Math.min(.50*w,room*1.08)
    height=portrait?Math.min(room*.525,w*.98):room
    length=Math.min(height*.91,width*(portrait?.86:1.14))
    court.style.width=px(width)
    court.style.height=px(height)
    court.style.setProperty('--length',px(length))
    court.style.setProperty('--pivot-x',px(width*.398))
    court.style.setProperty('--pivot-y',px(height*.926))
    court.style.left=px((portrait?w*.5:w*.734)-width/2)
    court.style.top=px(top+(portrait?Math.max(0,(room*.55-height)*.37):0))
  }
  function inspectRacket(){
    elapsed=0
    const choice=rackets[index]
    inspect(choice.querySelector('img'),options[index].textContent+' racket','Badminton',
      choice.dataset.copy+' Designs shown are examples. Call us for current models.')
  }
  function pick(n){
    elapsed=0
    index=wrap(n,count)
    options.forEach((button,i)=>button.setAttribute('aria-pressed',i===index))
    rackets.forEach((item,i)=>{
      blades[i].style.transform=''
      const order=wrap(i-index,count)
      item.dataset.slot=String(order)
      item.setAttribute('aria-hidden',order===2)
    })
    section.querySelector('p').textContent=rackets[index].dataset.copy
    request()
  }
  const advance=step=>pick(index+step)
  options.forEach((button,i)=>button.onclick=()=>pick(i))
  rackets.forEach((item,i)=>item.onclick=()=>i===index?inspectRacket():pick(i))
  gestures(court,()=>{},()=>{},dx=>{if(Math.abs(dx)>22)advance(-Math.sign(dx))})
  function play(){
    if(reduced.matches){inspectRacket();return}
    rally=.78
    elapsed=0
    manual=true
    request()
  }
  function motionLabel(){smash.firstChild.nodeValue=reduced.matches?'View racket':'Play a shot'}
  smash.onclick=play
  motionLabel()
  reduced.addEventListener('change',motionLabel)
  pick(0)
  function draw(delta,t,dt,x){
    if(Math.abs(delta)>=1){rally=elapsed=0;manual=false;return}
    if(delta!==previous){entrance(scene,delta);previous=delta}
    const still=reduced.matches
    if(still)rally=0
    else if(Math.abs(delta)<.06){
      rally+=dt
      if(rally>=4.25){
        rally-=4.25
        if(!manual&&elapsed>3)advance(1)
        manual=false
      }
      elapsed+=dt
    }
    const u=rally
    const hit=1.6
    const swing=ease((u-1.32)/.44)
    const reset=ease((u-1.78)/.91)
    const wind=ease((u-.72)/.68)
    const tilt=20+wind*16-45*swing+29*reset+(still?0:Math.sin(t*1.35)*2.6+x*3)
    const pivotX=width*.398,pivotY=height*.926
    const headX=pivotX+Math.sin(tilt*Math.PI/180)*length*.82
    const headY=pivotY-Math.cos(tilt*Math.PI/180)*length*.82
    blades[index].style.transform=rotate(tilt-20)+' rotateY('+(-13+15*swing-15*reset)+'deg)'
    // A slow approach, the instant of contact, then a much faster return.
    const approach=ease((u-.38)/1.22),out=Math.min(1,Math.max(0,(u-hit)/.87))
    const restX=width*.13,restY=height*(.36+(still?0:.022*Math.sin(2*t)))
    const bx=out?mix(headX,-.22*width,1-(1-out)**2):mix(restX,headX,approach)
    const by=out?mix(headY,.03*height,out)-height*.16*Math.sin(Math.PI*out):mix(restY,headY,approach)-height*.155*Math.sin(Math.PI*approach)
    const spin=out?195-55*out:-28+approach*53
    const returnToStart=ease((u-3.07)/.76)
    const scale=out?1+out*.85:1-.28*approach
    const bxFinal=returnToStart?mix(-width*.22,restX,returnToStart):bx
    const byFinal=returnToStart?mix(height*.18,restY,returnToStart):by
    bird.style.transform=translate(bxFinal,byFinal)+' translate(-50%,-50%)'+rotate(returnToStart?-28:spin)+' scale('+(returnToStart?1:scale)+')'
    bird.style.opacity=String(1-ease((out-.55)/.43)+returnToStart)
    const pulse=ease((u-hit+.04)/.38)
    impact.style.opacity=pulse>0&&pulse<1?String(1-pulse):'0'
    if(pulse>0&&pulse<1)impact.style.transform=translate(headX,headY)+' translate(-50%,-50%) scale('+(pulse*1.5)+')'
  }
  return {draw,measure,advance,pick}
}
