import * as T from 'three'
import {makeBook,pencil} from './book.js'
import {makeRack} from './rail.js'

const {PI,sin,cos,min,max}=Math
const lerp=T.MathUtils.lerp
const ease=T.MathUtils.smoothstep
const v=(x,y,z)=>new T.Vector3(x,y,z)
const start=v(1,0,0)
function lights(scene,renderer,compact) {
  // An HDR light tent, with narrow strips reflected in the polished wire.
  const w=512,h=256
  const data=new Float32Array(w*h*4)
  const panels=[[.08,.38,.069,.22,4],[.215,.45,.019,.39,8],[.27,.58,.014,.35,3],
    [.44,.68,.09,.04,5],[.505,.37,.13,.12,2],[.68,.54,.021,.33,9],
    [.75,.4,.03,.39,4],[.82,.39,.016,.36,6],[.965,.48,.024,.49,4],[.45,.94,.55,.125,3.8],[.5,.13,.5,.05,.9]]
  for(let y=0;y<h;y++){
    for(let x=0;x<w;x++){
      let l=.015
      for(let [a,b,s,t,bright] of panels){
        if(Math.abs(x/w-a)<s && Math.abs(y/h-b)<t) l=bright
      }
      data.set([l*.98,l,l*1.045,1],4*(y*w+x))
    }
  }
  const sky=new T.DataTexture(data,w,h,T.RGBAFormat,T.FloatType)
  sky.mapping=T.EquirectangularReflectionMapping
  sky.needsUpdate=true
  const pm=new T.PMREMGenerator(renderer)
  scene.environment=pm.fromEquirectangular(sky).texture
  scene.environmentIntensity=.19
  pm.dispose()
  sky.dispose()
  const key=new T.DirectionalLight(0xfffaf4,1.61)
  key.position.set(-6,8,5)
  key.castShadow=true
  const size=compact?512:1024
  key.shadow.mapSize.set(size,size)
  Object.assign(key.shadow.camera,{top:5,bottom:-5,left:-5,right:5,near:.2,far:30})
  key.shadow.normalBias=.014
  key.shadow.bias=-.00032
  key.shadow.radius=3.5
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  const fill=new T.DirectionalLight(0xe7ebff,.35)
  fill.position.set(4,-1,3)
  scene.add(key,fill,new T.AmbientLight(0xffffff,.18))
}

// A single bent wire sweeps two nested loops. All links share one instanced mesh.
function makeClips(scene,compact) {
  const points=[v(.21,.196,0)]
  function arc(x,y,r,a,b,z){
    for(let i=0;i<=16;i++){
      const theta=lerp(a,b,i/16)
      points.push(v(x+cos(theta)*r,y+sin(theta)*r,z))
    }
  }
  arc(-.396,0,.196,PI/2,PI*1.5,0)
  arc(.39,-.024,.172,-PI/2,PI/2,.001)
  arc(-.285,.032,.116,PI/2,PI*1.5,.012)
  points.push(v(.249,-.084,.024))
  const tube=new T.TubeGeometry(new T.CatmullRomCurve3(points),compact?62:92,.042,compact?7:10,false)
  const material=new T.MeshStandardMaterial({color:0xe3e3e5,metalness:1,roughness:.107,envMapIntensity:1.7})
  const chain=new T.InstancedMesh(tube,material,168)
  chain.frustumCulled=false
  scene.add(chain)
  const clip=new T.Object3D()
  const dark=new T.Color(0x3e4047),silver=new T.Color(0xf4f5ff),red=new T.Color(0xff0e18)
  const curve=new T.CatmullRomCurve3()
  curve.arcLengthDivisions=120
  const a=v(),b=v(),dir=v(),base=new T.Color()
  function draw(nodes,scale,t,p) {
    curve.points=nodes
    curve.updateArcLengths()
    const length=curve.getLength()
    const count=min(168,max(1,Math.ceil(length/scale/1.005)))
    chain.count=count
    const chrome=ease(p,.8,1.94)
    base.copy(dark).lerp(silver,chrome)
    const flow=(p*3+sin(t*.58)*.07)
    curve.getPointAt(1,a)
    for(let i=0;i<count;i++){
      const next=max(0,1-(i+1)*scale*1.005/length)
      curve.getPointAt(next,b)
      dir.subVectors(b,a)
      const size=scale
      clip.position.lerpVectors(a,b,.5)
      clip.quaternion.setFromUnitVectors(start,dir.normalize().negate())
      clip.rotateX(i*1.57+.32+.54*sin(i*.49+t*.46+flow)+p*2)
      clip.scale.set(size,scale,scale)
      clip.updateMatrix()
      chain.setMatrixAt(i,clip.matrix)
      chain.setColorAt(i,(i+3)%12===0 && p<13.35?red:base)
      a.copy(b)
    }
    chain.instanceMatrix.needsUpdate=true
    chain.instanceColor.needsUpdate=true
  }
  return draw
}

export function studio(canvas){
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'})
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(32,1,.1,100)
  camera.position.z=20
  const H=40*Math.tan(16*PI/180)
  let W,scale,mobile,w,h,ratio
  let detail=1,windowTime=0,samples=0,slow=0
  const compact=matchMedia('(pointer:coarse),(max-width:820px)').matches
  lights(scene,renderer,compact)
  const {book,update}=makeBook()
  book.traverse(m=>{m.castShadow=true;m.receiveShadow=true})
  const pencils=[pencil(),pencil(false)]
  const chain=makeClips(scene,compact)
  let rack
  scene.add(book,...pencils)

  function resize(width,height) {
    if(w===width&&h===height)return
    w=width
    h=height
    W=H*width/height
    mobile=w<=h
    scale=mobile?min(W/7.8,H/12):min(W/12.3,H/8.65)
    camera.aspect=w/h
    camera.updateProjectionMatrix()
    ratio=min(devicePixelRatio,compact?1.55:1.45,Math.sqrt((compact?1280000:2600000)/w/h))
    renderer.setDrawingBufferSize(w,h,ratio*detail)
    windowTime=samples=slow=0
  }
  // On a sustained GPU bottleneck reduce only the 3D drawing buffer. Keep
  // text, covers and the browser's animation cadence at native resolution.
  // Use a long sample window so shader compilation and single stalls don't
  // trigger a resize. Never oscillate between resolutions while scrolling.
  function adapt(dt){
    if(detail<=.7||!dt)return
    samples++
    if(dt>.021)slow++
    windowTime+=dt
    if(windowTime<1.6)return
    if(slow>samples*.40){
      detail=detail===1?.84:.7
      renderer.setDrawingBufferSize(w,h,ratio*detail)
    }
    windowTime=samples=slow=0
  }
  // Points are in fractions of the screen, with depth in book-space units.
  function pos(x,y,depth) {
    const z=depth*scale
    return v(x*W*(1-z/20),y*H*(1-z/20),z)
  }

  function draw(p,t,lookX,lookY,tag,shelves,dt) {
    const hidden=shelves>.985
    if(canvas.hidden!==hidden)canvas.hidden=hidden
    if(hidden)return
    adapt(dt)
    if(!rack&&Math.abs(p-8.5)<2.4)rack=makeRack(scene)
    rack?.(p,t,W,H,mobile,lookX,lookY)
    const study=(1-ease(Math.abs(p-2),.04,.77))*(1-shelves)
    const open=ease(p,0,.85)
    const gone=ease(p,.49,1.05)
    book.visible=p<.98||study>0
    if(book.visible){
      const pulse=sin(t*1.3)
      book.scale.setScalar(scale*(.962+.3*open)*(1-.81*gone))
      const bx=mobile?0:.008
      const by=mobile?-.068:.019
      book.position.copy(pos(bx+open*(mobile?0:.18),by+.018*pulse+gone*.78,open*1.1))
      book.rotation.order='ZXY'
      book.rotation.set(-.95+.034*sin(t*.88)+.086*lookY+.53*open-.8*gone,
        -.152+.085*lookX+.04*sin(.71*t)+open*.74+gone*1.91,
        .163+.020*sin(.68*t)+.02*lookX-.42*open+gone*.68)
      if(study>0){
        const size=mobile?min(W/7.8,H/15.5):min(W/14.9,H/9.7)
        book.scale.setScalar(study*size)
        book.position.copy(pos(mobile?0:.215,(mobile?.16:0)+pulse*.022+(2-p)*.54,.5))
        book.rotation.set(-.88+.095*sin(t*1.04)+lookY*.12,.47*sin(.7*t)+.12*lookX+(2-p)*2.7,-.13+.095*sin(.89*t))
      }
      update(t,study>0?0:p)
    }
    const u=sin(t*.86)*.023
    for(let i=0;i<2;i++){
      const pen=pencils[i]
      const fly=ease(p,0,.99)
      const stationery=max(0,1-ease(Math.abs(p-5),.04,.93))
      pen.visible=p<.99||stationery>0
      if(!pen.visible)continue
      const x=i?(mobile?-.324:-.186):(mobile?.362:w<=1100?.19:.213)
      const y=i?(mobile?-.013:.207):(mobile?.111:.239)
      const turns=i===0?1:-1
      const y1=mobile?.22:-.075
      pen.position.copy(pos(x+turns*fly*.47+stationery*((i?.39:.042)-x-turns*.47)+lookX*.007,
        y+turns*(u+fly*.4)+stationery*(y1-y-turns*.4)+lookY*.012,1.45))
      pen.rotation.set(.27*sin(t*.7+i),t*.21,turns*(.72+u*4+fly*2.8+stationery*3.1))
      pen.scale.setScalar(scale*(.71+stationery*.4))
    }

    const s=sin(t*.7)
    const arc=mobile?
      [[-.65,-.38,2],[-.34,-.23,.3],[.14,-.05,-3],[.04,.11,-3],[-.22,.13,-1],[-.26,.063,1],[.13,-.15,3],[.39,-.2,2],[.63,-.13,0]]:
      [[-.6,-.496,2],[-.31,-.257,1],[.135,.027,-3.5],[.099,.227,-3],[-.136,.366,-1.3],[-.17,.27,2.6],[.048,-.028,3.7],[.30,-.16,2.8],[.61,-.051,1]]
    const away=ease(p,0,1)
    const attach=ease(p,13.15,14)
    // A continuous spline rolls round the volume, glides through the gallery and
    // contracts into the lanyard. The final point tracks the tag's eyelet.
    const nodes=arc.map(([x,y,z],i)=>{
      const f=i/(arc.length-1)
      const d=f*2*PI
      let sx=mobile?-.62+f*1.24:-.66+f*1.32
      let sy=mobile?.18:.333
      const wave=sin(d+p*PI+t*.56)*.042
      if(mobile){
        sy+=.005+wave*.64+.138*cos(d-1.05*p)+.21*sin(p*PI)
      }else{
        sy+=.034*cos(d+p*PI)+wave*.46-.7*ease(f,.514,.94)+sin(p*PI)*.24
      }
      const dz=1.4*cos(d-p*1.9)
      const wobble=(.011*s+.009*lookY)*cos(d)
      let pt=pos(lerp(x,sx,away)+.009*lookX,lerp(y,sy,away)+wobble,lerp(z,dz,away))
      if(attach>0){
        const end=pos(tag.x+(1-f)*(.07+.04*s),lerp(.64,tag.y,f),.35)
        pt.lerp(end,attach)
      }
      return pt
    })
    const unit=scale*(.49+.16*Math.abs(sin(PI*p))-.045*away-.055*attach)
    const hide=max(shelves,1-ease(Math.abs(p-8.5),.55,1.31))
    for(const node of nodes)node.y+=hide*H*1.34
    chain(nodes,unit,t,p)
    renderer.shadowMap.autoUpdate=book.visible
    renderer.render(scene,camera)
  }
  return {resize,draw}
}
