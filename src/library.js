import {overlay} from './storefront.js'

const wrap=(value,n)=>(value%n+n)%n
const clamp=v=>Math.max(0,Math.min(1,v))
const smooth=v=>clamp(v)**2*(3-2*clamp(v))
const label=lang=>({bs:'BS books',ur:'Urdu novels',en:'English novels'})[lang]

// Two faces of each book are visible between the closed and open positions.
// Their dimensions are shared with the spacing calculation below.
const width=.642, depth=.154
const catalogue=Array.from(document.querySelectorAll('script[data-list]')).flatMap(el=>
  JSON.parse(el.textContent).map(([title,author,spine,color,src])=>
    ({title,author,spine,color,src,lang:el.dataset.list,section:el.parentElement})))
catalogue.forEach((book,index)=>{
  book.index=index
  book.rows=Math.ceil(catalogue.length/8)
})
function volume(book){
  const {title,author,spine,color,lang}=book
  const node=document.createElement('button')
  node.className='binding'
  node.tabIndex=-1
  node.setAttribute('aria-label',title+' by '+author)
  node.style.setProperty('--cloth',color)
  const [r,g,b]=color.slice(1).match(/../g).map(hex=>parseInt(hex,16))
  if(r*.30+g*.59+b*.11>142)node.style.color='#211e22'
  node.innerHTML='<span class="jacket"><img alt="" draggable="false" decoding="async"></span>'+
   '<span class="binding-edge"><em></em><b></b><i>✦</i></span>'
  const tile=node.querySelector('em')
  const {index,rows}=book
  tile.style.backgroundSize='800% '+rows*100+'%'
  tile.style.backgroundPosition=(index%8)*100/7+'% '+Math.floor(index/8)*100/Math.max(1,rows-1)+'%'
  const name=node.querySelector('b')
  name.textContent=spine||title
  const jacket=node.querySelector('.jacket')
  jacket.dataset.title=lang==='ur'?spine:title
  const cover=jacket.querySelector('img')
  cover.onload=()=>jacket.classList.add('loaded')
  if(lang==='ur'){
    name.lang='ur'
    name.dir='rtl'
  }
  return node
}

export function createLibrary(section,reduced,request){
  const get=s=>section.querySelector(s)
  const list=s=>Array.from(section.querySelectorAll(s))
  const books=catalogue.filter(book=>book.section===section)
  const flow=get('.book-flow'),showcase=get('.showcase')
  const info=get('.inspect-book'),titleText=info.querySelector('strong'),byline=get('.byline')
  const languages=list('[data-lang]'),layouts=list('[data-flat]'),play=get('.reading')
  const [prev,next]=list('.turn-page')
  let group,items=[],selection,active,dirty=true
  let height=0,screen=0,flat=0,layout=0,position=0,target=0,timer=0
  let drag=null,swiped=false,playing=!reduced.matches,hover=false,lastDelta
  let mounted=false,speed=0
  const cursors=new Map()

  function reset(){
    clearTimeout(timer)
    timer=0
  }
  const moving=()=>dirty||(!drag&&position!==target)||flat!==layout
  function held(){
    return !playing||hover||drag||document.hidden||section.inert||
      section.querySelector(':focus-visible')||document.querySelector('dialog[open]')
  }
  function schedule(){
    if(timer||held()||moving())return
    const cover=items[active].cover
    if(!cover.complete)return
    timer=setTimeout(()=>{
      timer=0
      if(held()||moving())return
      target++
      request()
    },4600)
  }

  function measure(w,h,top,bottom){
    screen=w
    const area=h-top-bottom
    const compact=h<520&&w>h
    const vertical=w<=h
    const portion=compact?.45:vertical&&w/h>.66?.49:.59
    height=Math.floor(Math.min(area*portion,w*(vertical?.63:.34)))
    const middle=Math.round(top+area*(vertical?.452:.462))
    const caption=middle+height/2+Math.min((area-height)*.19,area*.067)
    section.style.setProperty('--book',height+'px')
    section.style.setProperty('--middle',middle+'px')
    section.style.setProperty('--caption',Math.round(caption)+'px')
    dirty=true
  }
  function showTitle(i){
    if(active===i)return
    active=i
    loadCover(i,true)
    loadCover(i+1)
    loadCover(i-1)
    const book=selection[i],urdu=book.lang==='ur'
    titleText.textContent=urdu?book.spine:book.title
    titleText.lang=urdu?'ur':'en'
    titleText.dir=urdu?'rtl':'ltr'
    titleText.classList.toggle('long',titleText.textContent.length>22)
    byline.textContent=(urdu?book.title+' · ':'')+book.author
    info.setAttribute('aria-label','View '+book.title+' by '+book.author)
    if(!reduced.matches&&info.animate){
      info.animate([{opacity:.35,transform:'translateY(6px)'},{opacity:1,transform:'translateY(0)'}],{duration:310,easing:'ease-out'})
    }
  }
  function setPlaying(value){
    playing=value&&!reduced.matches
    play.hidden=reduced.matches
    play.classList.toggle('stopped',!playing)
    play.title=playing?'Pause automatic browsing':'Start automatic browsing'
    play.setAttribute('aria-label',play.title)
    reset()
    request()
  }
  function loadCover(i,urgent=false){
    const n=wrap(i,items.length)
    const image=items[n].cover
    if(urgent)image.fetchPriority='high'
    if(!image.hasAttribute('src')){
      if(!urgent)image.fetchPriority='low'
      image.src=selection[n].src
    }
  }
  function mount(){
    flow.replaceChildren()
    items=selection.map((book,i)=>{
      const node=volume(book)
      node.onclick=()=>{
        if(swiped)return
        if(i===active)inspect()
        else move(wrap(i-target+items.length/2,items.length)-items.length/2)
      }
      flow.append(node)
      const cover=node.querySelector('.jacket img')
      cover.addEventListener('load',request)
      cover.addEventListener('error',request)
      return {node,cover}
    })
    mounted=dirty=true
  }
  function choose(lang,book){
    speed=0
    if(group)cursors.set(group,wrap(target,selection.length))
    const changed=group!==lang
    group=lang
    selection=books.filter(b=>b.lang===lang)
    for(const button of languages)button.setAttribute('aria-pressed',button.dataset.lang===lang)
    position=target=book?selection.indexOf(book):cursors.get(group)||0
    reset()
    active=-1
    dirty=true
    if(changed&&mounted){
      mount()
      if(!reduced.matches&&flow.animate)flow.animate([{opacity:0},{opacity:1}],{duration:360})
    }
    request()
  }
  function pick(book){
    setPlaying(false)
    choose(book.lang,book)
  }
  function move(steps){
    setPlaying(false)
    target+=Math.round(steps)
    if(mounted)loadCover(target,true)
    request()
  }
  function inspect(){
    const book=selection[active]
    if(!book)return
    const dialog=document.querySelector('#detail')
    const img=new Image()
    img.className='library-detail'
    img.src=book.src
    img.alt=book.title+' by '+book.author
    dialog.querySelector('.detail-cover').replaceChildren(img)
    dialog.querySelector('.label').textContent=label(group)
    dialog.querySelector('h2').textContent=book.title
    dialog.querySelector('p').textContent=(group==='ur'?book.spine+' · ':'')+book.author+
      (group==='bs'?'. Bring your course list or call to check the edition for your semester.':'. Call to check which editions are in the shop today.')
    reset()
    overlay(dialog)
  }

  // Reserve actual projected widths as the covers rotate. The centre tracks
  // the two neighbouring books continuously, including across the last seam.
  function arrange(){
    const count=items.length
    const radius=count/2
    const fraction=position-Math.floor(position)
    const ordered=[]
    let edge=0
    for(let j=0;j<count;j++){
      const k=Math.ceil(position-radius)+j
      const item=items[wrap(k,count)]
      const distance=Math.abs(k-position)
      const focus=1-smooth(distance)
      const scale=(1-flat)*Math.pow(1+.13*distance,-1.14)+flat*(.91+.09*focus)
      const yaw=(90-84*focus)*Math.PI/180
      const projected=(width*Math.cos(yaw)+depth*Math.sin(yaw))*scale
      const center=edge+projected*.5
      edge+=projected+(.011+.007*(1-flat)+.014*focus)*scale
      ordered.push({item,center,distance,scale,yaw})
    }
    const left=Math.floor(position)-Math.ceil(position-radius)
    const origin=ordered[left].center*(1-fraction)+ordered[left+1].center*fraction
    for(const {item,center,distance,scale,yaw} of ordered){
      const x=(center-origin)*height
      const fade=smooth((radius-distance)*1.6)
      const hide=Math.abs(x)>screen/2+height*.36||fade===0
      if(item.hidden!==hide){
        item.node.hidden=hide
        item.hidden=hide
      }
      if(hide)continue
      const style=item.node.style
      // A button rotated exactly 90 degrees has a zero-width hit area in
      // some browsers. Keep an idle spine facing the reader in 2D.
      const closed=distance>=1
      if(item.closed!==closed){
        item.node.classList.toggle('closed',closed)
        item.closed=closed
      }
      style.transform='translate3d('+x.toFixed(2)+'px,0,0) scale('+scale.toFixed(5)+')'+(closed?'':' rotateY('+yaw.toFixed(6)+'rad)')
      style.opacity=fade===1?'':String(fade)
    }
    showTitle(wrap(Math.round(position),count))
    dirty=false
  }
  function draw(delta,dt){
    const d=Math.abs(delta)
    if(d>.01&&timer)reset()
    if(d>=1)return
    if(!mounted)mount()
    if(delta!==lastDelta){
      const exit=smooth((d-.02)/.88)
      showcase.style.transform='translate3d(0,'+(-delta*76)+'%,0) scale('+(1-.24*exit)+')'
      showcase.style.opacity=1-smooth((d-.27)/.46)
      lastDelta=delta
    }
    if(!drag&&position!==target){
      const offset=position-target
      const step=(speed+offset*8.6)*dt
      const decay=Math.exp(-8.6*dt)
      position=target+(offset+step)*decay
      speed=(speed-8.6*step)*decay
      if((Math.abs(target-position)<.0004&&Math.abs(speed)<.01)||reduced.matches){
        position=target
        speed=0
      }
      dirty=true
    }
    if(flat!==layout){
      flat+=(layout-flat)*(1-Math.exp(-dt*7.5))
      if(Math.abs(flat-layout)<.0004||reduced.matches)flat=layout
      dirty=true
    }
    if(dirty)arrange()
    if(d<=.01)schedule()
  }

  for(const button of languages)button.onclick=()=>choose(button.dataset.lang)
  for(const button of layouts)button.onclick=()=>{
    layout=Number(button.dataset.flat)
    layouts.forEach(b=>b.setAttribute('aria-pressed',b===button))
    reset()
    request()
  }
  play.onclick=()=>{
    setPlaying(!playing)
    play.blur()
  }
  reduced.addEventListener('change',()=>setPlaying(!reduced.matches))
  info.onclick=inspect
  prev.onclick=()=>move(-1)
  next.onclick=()=>move(1)
  section.addEventListener('focusout',request)
  flow.onpointerenter=e=>{hover=e.pointerType==='mouse';if(hover)reset()}
  flow.onpointerleave=()=>{hover=false;request()}
  flow.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return
    swiped=false
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,initial:position}
  }
  flow.onpointermove=e=>{
    if(!drag||e.pointerId!==drag.id)return
    const dx=drag.x-e.clientX
    if(!swiped){
      if(Math.abs(dx)<7||Math.abs(dx)<Math.abs(drag.y-e.clientY))return
      swiped=true
      flow.setPointerCapture(e.pointerId)
      setPlaying(false)
    }
    position=drag.initial+dx/Math.max(62,height*.29)
    speed=0
    dirty=true
    request()
  }
  flow.onlostpointercapture=flow.onpointercancel=flow.onpointerup=e=>{
    if(!drag||e.pointerId!==drag.id)return
    // A phone implicitly captures the initial touch on the cover. Ignore
    // that child's release when the whole shelf takes over the gesture.
    if(e.type==='lostpointercapture'&&e.target!==flow)return
    if(swiped){
      target=Math.round(position)
      if(target===Math.round(drag.initial)&&Math.abs(e.clientX-drag.x)>26)target+=Math.sign(drag.x-e.clientX)
    }
    drag=null
    request()
  }
  setPlaying(playing)
  choose(books[0].lang)
  return {books,measure,pick,draw,advance:move,moving,reset}
}
