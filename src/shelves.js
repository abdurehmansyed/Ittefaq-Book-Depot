import {overlay} from './storefront.js'

const $=s=>document.querySelector(s)
const clamp=x=>Math.max(0,Math.min(x,1))
const smooth=x=>clamp(x)**2*(3-2*clamp(x))
const wrap=(v,n)=>(v%n+n)%n

// Normalized corners of the printed face within each product photograph.
// Use the photograph as a texture on the front of the CSS book. The large
// detail view shows the complete, original product shot.
const corners={
  english:[.233,.101,.704,.055,.702,.924,.232,.845],
  paper9:[.281,.07,.764,.102,.76,.856,.282,.915],
  paper10:[.237,.10,.697,.055,.697,.922,.236,.853],
  paper11:[.286,.078,.776,.098,.773,.888,.293,.93],
  paper12:[.286,.078,.776,.098,.773,.888,.293,.93],
  guide:[.251,.079,.822,.098,.819,.891,.258,.932]
}
function projection(points,w,h){
  // Project a unit square into the four corners, then invert its homography.
  const [x0,y0,x1,y1,x2,y2,x3,y3]=points
  const dx=x0-x1+x2-x3,dy=y0-y1+y2-y3
  const det=(x1-x2)*(y3-y2)-(x3-x2)*(y1-y2)
  const g=(dx*(y3-y2)-dy*(x3-x2))/det
  const k=(dy*(x1-x2)-dx*(y1-y2))/det
  const a=x1*(1+g)-x0,b=x3*(1+k)-x0,c=x0
  const d=y1*(1+g)-y0,e=y3*(1+k)-y0,f=y0
  const z=a*e-b*d
  const matrix=[(e-f*k)/z,(f*g-d)*h/w/z,0,(d*k-e*g)/z/w,
    (c*k-b)*w/h/z,(a-c*g)/z,0,(b*g-a*k)/z/h,
    0,0,1,0,(b*f-c*e)*w/z,(c*d-a*f)*h/z,0,1]
  return 'matrix3d('+matrix.join(',')+')'
}
export function fitCovers(){
  for(const book of document.querySelectorAll('.volume[data-cover]')){
    const img=book.querySelector('.face img')
    if(!img)continue
    const rect=getComputedStyle(book.querySelector('.face'))
    img.style.transform=projection(corners[book.dataset.cover],parseFloat(rect.width),parseFloat(rect.height))
  }
}

function inspect(book,grade,guide){
  const dialog=$('#detail')
  const photo=book.querySelector('img')
  const subject=book.dataset.caption
  const area=dialog.querySelector('.detail-cover')
  area.replaceChildren((photo||book.querySelector('.class-sheet')).cloneNode(true))
  area.style.setProperty('--binding',book.style.getPropertyValue('--binding'))
  if(photo){
    area.firstElementChild.loading='eager'
    area.firstElementChild.removeAttribute('style')
  }
  dialog.querySelector('.label').textContent='Class '+grade+' · Punjab'
  dialog.querySelector('h2').textContent=guide?'Scholar '+subject:photo?subject+' papers':'Model papers'
  dialog.querySelector('p').textContent=guide?
    'Scholar Series, Punjab 2026. Call us to check the subject and edition you need before visiting.':
    photo?(grade<11?'Hamdard Scholar':'Scholar Easy Exam')+' example cover. Ask about available subjects, mediums and editions in store.':
    'Looking for Class '+grade+' model papers? Tell us your school, subject and medium so we can check the right set for you.'
  overlay(dialog)
}

export function createShelf(section,guide,reduced,request){
  const shelf=section.querySelector('.shelf')
  const area=shelf.querySelector('.bookshelf')
  const description=section.querySelector('.story p')
  const overview=description?.textContent
  const books=Array.from(area.querySelectorAll('.volume'))
  const buttons=Array.from(section.querySelectorAll('.grades button,.years button'))
  const caption=shelf.querySelector('.book-caption')
  const total=books.length
  let selected=guide?0:7,progress=selected,goal=selected,next=0,locked=false
  let entered=false,over=false,drag=null,moved=false
  function grade(){return guide?(selected<4?11:12):selected+4}
  function update(){
    const focus=guide?Math.floor(selected/4):selected
    buttons.forEach((b,i)=>b.setAttribute('aria-pressed',i===focus))
    const book=books[selected]
    const subject=book.dataset.caption
    const name='Class '+grade()+' · '+(book.dataset.cover==='index'?subject+' school':subject)
    caption.querySelector('span').textContent=name
    caption.setAttribute('aria-label','View '+name)
    books.forEach((el,i)=>{
      el.tabIndex=-1
      el.classList.toggle('current',i===selected)
      el.setAttribute('aria-pressed',i===selected)
    })
    for(const [i,el] of buttons.entries())el.tabIndex=i===focus?0:-1
  }
  function pick(index,manual=true,gradeFilter){
    if(guide){
      description.textContent=gradeFilter&&gradeFilter!==11&&gradeFilter!==12
        ?'For Class '+gradeFilter+' guides, call us with your subject and medium. The featured Scholar covers are for Classes 11 and 12.'
        :overview
    }
    const distance=wrap(index-selected+total/2,total)-total/2
    selected=wrap(index,total)
    goal+=distance
    if(manual)locked=true
    if(reduced.matches||!entered)progress=goal
    update()
    request()
  }
  const details=()=>inspect(books[selected],grade(),guide)
  caption.onclick=details
  const advance=dir=>pick(selected+dir)
  section.querySelector('.prev').onclick=()=>advance(-1)
  section.querySelector('.forward').onclick=()=>advance(1)
  buttons.forEach((b,i)=>b.onclick=()=>pick(guide?i*4+selected%4:i))
  books.forEach((el,i)=>el.onclick=()=>{
    if(moved)return
    if(i===selected)details()
    else pick(i)
  })
  section.addEventListener('focusin',()=>{locked=true})
  section.addEventListener('keydown',e=>{
    if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return
    e.preventDefault()
    e.stopPropagation()
    const dir=e.key==='ArrowRight'?1:-1
    const index=buttons.indexOf(e.target)
    if(index!==-1){
      const btn=buttons[wrap(index+dir,buttons.length)]
      btn.click()
      btn.focus({preventScroll:true})
    }else advance(dir)
  })
  area.onpointerenter=e=>{over=e.pointerType==='mouse'}
  area.onpointerleave=()=>{over=false}
  area.onpointerdown=e=>{
    if(e.button!==0||!e.isPrimary)return
    moved=false
    drag={x:e.clientX,y:e.clientY,id:e.pointerId,width:Math.max(105,books[selected].offsetWidth*.89)}
  }
  area.onpointermove=e=>{
    if(!drag||drag.id!==e.pointerId)return
    const dx=drag.x-e.clientX
    if(!moved&&(Math.abs(dx)<8||Math.abs(dx)<Math.abs(e.clientY-drag.y)))return
    if(!moved)area.setPointerCapture(drag.id)
    moved=true
    drag.offset=dx/drag.width
    if(!reduced.matches)progress=goal+drag.offset
    request()
  }
  function finish(e){
    if(!drag||e.pointerId!==drag.id)return
    if(moved&&e.type==='pointerup'){
      const n=Math.abs(drag.offset)>.17?Math.sign(drag.offset)*Math.max(1,Math.round(Math.abs(drag.offset))):0
      advance(n)
    }
    drag=null
    request()
  }
  area.onpointercancel=area.onpointerup=finish
  area.ondragstart=()=>false
  function draw(delta,t,x,y,dt){
    const d=Math.abs(delta)
    if(d>=1){
      entered=false
      return
    }
    if(!entered){
      next=t+6.5
      entered=true
    }
    const held=over||drag||document.querySelector('dialog[open]')
    if(held||d>.1)next=t+6.5
    if(!reduced.matches&&!locked&&t>=next){pick(selected+1,false);next=t+6.5}
    if(reduced.matches)progress=goal
    else if(!drag||!moved)progress+=(goal-progress)*(1-Math.exp(-dt*10))
    const leaving=smooth((d-.045)/.85)
    shelf.style.opacity=1-smooth((d-.22)/.58)
    shelf.style.transform='translateY('+(-Math.sign(delta)*leaving*65)+'vh)'
    for(const [i,book] of books.entries()){
      const offset=wrap(i-progress+total/2,total)-total/2
      const distance=Math.abs(offset)
      const hide=distance>(guide?1.98:4.28)
      book.style.visibility=hide?'hidden':''
      if(hide)continue
      const side=Math.sign(offset)
      const focus=1-smooth(distance)
      const wave=Math.sin(t*.97+i*.76)
      const scale=guide?.77+.23*focus:.78+.22*focus-.036*distance
      const shift=guide?offset*63:side*(Math.min(1,distance)*101+Math.max(0,distance-1)*71)
      const lift=guide?(1-focus)*3.5+wave*1.7:0
      const yaw=-(1-focus)*side*(guide?30:37)+focus*(-7+wave*4+x*9)
      const tilt=guide?offset*9+wave*1.3:0
      book.style.zIndex=50-Math.round(distance*10)
      book.style.opacity=1-smooth((distance-(guide?1.14:3.78))/(guide?.82:.49))
      // Keep the laminated highlight on the image layer while rotating it.
      // Repainting a gradient on each cover per frame stalls lower-end phones.
      book.style.transform='translateX(-50%) translate3d('+shift+'%,'+lift+'%,0) perspective(1100px) rotateZ('+tilt+'deg) rotateY('+(yaw+leaving*side*53)+'deg) rotateX('+(focus*y*4-3+leaving*34)+'deg) scale('+scale+')'
    }
  }
  update()
  return {pick,draw,advance}
}
