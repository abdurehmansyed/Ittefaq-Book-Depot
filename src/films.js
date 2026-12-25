import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
const renderer=new T.WebGLRenderer({alpha:window.kind==='birdie',antialias:true,preserveDrawingBuffer:true})
renderer.setSize(720,900)
const scene=new T.Scene()
const {PI,sin,cos}=Math
const cam=new T.PerspectiveCamera(37,.8,.1,100)
cam.position.z=5
const root=new T.Group()
scene.add(root)
const tex=(size,f)=>{
 let c=document.createElement('canvas')
 c.width=c.height=size
 f(c.getContext('2d'),size)
 const t=new T.CanvasTexture(c)
 t.colorSpace=T.SRGBColorSpace
 t.anisotropy=4
 return t
}
const noise=tex(512,(c,n)=>{
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
 const v=Math.floor(Math.random()*255);c.fillStyle='rgb('+v+','+v+','+v+')';c.fillRect(x,y,1,1)
 }
})
noise.wrapS=noise.wrapT=T.RepeatWrapping
noise.repeat.set(4,2)
const mat=o=>new T.MeshStandardMaterial(o)
const add=(g,geo,material,x=0,y=0,z=0)=>{
 const m=new T.Mesh(geo,material)
 m.position.set(x,y,z)
 g.add(m);return m
}
function light(x,y,z,color,intensity){
 const l=new T.DirectionalLight(color,intensity)
 l.position.set(x,y,z)
 scene.add(l)
}
const back=(a,b)=>{
 scene.background=tex(512,(c,n)=>{
  const r=c.createRadialGradient(125,75,1,226,181,420)
  r.addColorStop(0,a);r.addColorStop(1,b);c.fillStyle=r;c.fillRect(0,0,n,n)
 })
}
function ball(){
 back('#510d19','#0a070d')
 light(-4,5,2,0xffead5,3.85)
 light(3,.2,1,0xf9726e,.48)
 light(1,3,-5,0xfcf7ec,5.5)
 light(-2,-2,-1,0xff3128,1.4)
 scene.add(new T.AmbientLight(0xffdfd1,.29))
 const leather=mat({color:0xb80515,roughness:.34,metalness:.19,bumpMap:noise,bumpScale:.017})
 add(root,new T.SphereGeometry(1,128,96),leather)
 const ring=mat({color:0x820309,roughness:.43}),cream=mat({color:0xf9efe4,roughness:.74})
 for(let y of [0,.025,-.025,.137,-.137]){
   add(root,new T.TorusGeometry(Math.sqrt(1-y*y),y===0?.017:.006,10,160),ring,0,y).rotation.x=PI/2
 }
 const stitches=new T.InstancedMesh(new T.CapsuleGeometry(.0104,.047,3,6),cream,6*96)
 root.add(stitches)
 const d=new T.Object3D()
 let ix=0
 for(const y of [-.109,-.077,-.044,.044,.077,.109]){
   for(let i=0;i<96;i++){
     const a=i/96*2*PI
     d.position.set(cos(a)*Math.sqrt(1-y*y),y,sin(a)*Math.sqrt(1-y*y))
     d.rotation.set(0,-a,0,'YXZ');d.rotateX(y<0?1.35:1.79)
     d.updateMatrix()
     stitches.setMatrixAt(ix++,d.matrix)
   }
 }
 return a=>{
 root.rotation.set(.48*sin(a),a*2,.67+sin(a+.5)*.52,'ZXY')
 root.position.y=.119*cos(a*2)
 root.scale.setScalar(.97+.12*sin(a-.3))
 }
}
function notes(){
 const custom=window.kind==='notebooks'
 if(custom)back('#fffdfa','#b4b5bc');else back('#43464f','#0f1014')
 light(-3,4,2.5,0xfff6ee,2.48);light(4,-2,1,0xb3d7ff,1.24)
 light(2,4,-1,0xfffaff,2.3)
 scene.add(new T.AmbientLight(0xffffff,.48))
 const books=[]
 const dims=[1.47,1.95]
 const paper=mat({color:0xfcf9ec}),steel=mat({color:0xa8acae,roughness:.21,metalness:.46})
 for(let i=0;i<3;i++){
 const g=new T.Group()
 books.push(g);root.add(g)
 const col=['#252937','#dbd9cc','#ef2026'][i]
 const cover=mat({color:col,roughness:.44})
 const pattern=tex(768,(c,n)=>{
 c.fillStyle=col;c.fillRect(0,0,n,n)
 c.fillStyle=i===1?'#151515':'#fff'
 c.font='bold 74px Arial'
 c.fillText('ITTEFAQ',106,100)
 c.font='bold 72px Arial'
 c.fillText('NOTEBOOKS',106,165)
 c.font='bold 22px Arial'
 c.fillText('BOOK DEPOT',111,206)
 c.lineWidth=6;c.strokeStyle=i===1?'#222':'#fff'
 for(let j=0;j<21;j++){
  c.beginPath();c.ellipse(450,478,209,102,j*.15,0,2*PI);c.stroke()
 }
 c.fillRect(110,707,550,3)
 })
 let image=pattern
 if(i===2&&!custom){
   image=new T.Texture(window.register)
   image.colorSpace=T.SRGBColorSpace
   image.anisotropy=4
   image.needsUpdate=true
 }
 const face=mat({map:image,roughness:.58})
 add(g,new RoundedBoxGeometry(...dims,.032,3,.012),cover,0,0,-.083)
 add(g,new RoundedBoxGeometry(1.438,1.92,.13,3,.01),paper)
 add(g,new RoundedBoxGeometry(...dims,.032,3,.012),cover,0,0,.083)
 add(g,new T.PlaneGeometry(1.469,1.946),face,0,0,.101)
 const spiral=new T.InstancedMesh(new T.TorusGeometry(.134,.014,7,24),steel,20)
 if(i!==2||custom)g.add(spiral);else add(g,new RoundedBoxGeometry(.035,1.95,.208,2,.018),mat({color:0x7e4516}),-.735,0,0)
 for(let k=0;k<20;k++){
  const d=new T.Object3D()
  d.position.set(-.698,-.91+1.82*k/19,0);d.rotation.x=1.54;d.updateMatrix()
  spiral.setMatrixAt(k,d.matrix)
 }
 }
 return a=>{
 root.rotation.set(-.22+.22*sin(a),-.46+.57*sin(a-.6),-.04+.15*cos(a))
 const b=(1+sin(a))/2
 root.scale.setScalar(.91+.14*cos(a))
 books.forEach((g,i)=>{
  const k=i-1
  g.rotation.z=custom?(k-1)*(.22+.19*b)+.2:-k*(.025+.27*b)
  g.position.set(k*.1*b,k*.035,k*(.246+.135*b))
  if(custom){root.rotation.set(.12+.21*cos(a),.31+.45*cos(a),-.09-.21*sin(a));g.position.x=(k-1)*.091}
 })
 }
}
function shuttle(){
 back('#1c6654','#031c1a')
 light(-4,5,2,0xfffdf1,2.1);light(4,-1,1,0xafceff,1.12)
 light(2,4,-1,0xffffff,3.45)
 scene.add(new T.AmbientLight(0xf4f3f0,.65))
 const nylon=mat({color:0xf9f9f2,roughness:.31,side:T.DoubleSide})
 const cork=mat({color:0xfffef7,roughness:.66,bumpMap:noise,bumpScale:.009})
 const green=mat({color:0x00643f,roughness:.21})
 add(root,new T.SphereGeometry(.312,64,32,0,2*PI,0,PI/2),cork,0,.688)
 add(root,new T.CylinderGeometry(.312,.312,.236,64),cork,0,.57)
 add(root,new T.CylinderGeometry(.317,.317,.134,64),green,0,.475)
 const turns=16
 const pt=(a,t)=>{
  const r=.27+.52*t
  return new T.Vector3(r*cos(a),.41-1.34*t,r*sin(a))
 }
 function line(pts,r){
  const path=new T.CatmullRomCurve3(pts)
  add(root,new T.TubeGeometry(path,Math.max(2,pts.length-1),r,5,false),nylon)
 }
 for(let j=0;j<turns;j++){
  const d=PI*2/turns,a=d*j
  line([pt(a,0),pt(a,.45),pt(a,1)],.018)
  for(let k=1;k<=3;k++){
    line([pt(a,.33),pt(a+d*k/4,.59),pt(a+d*k/4,1)],.009)
  }
  line([pt(a,1),pt(a+d/4,1.014),pt(a+d/2,1.022),pt(a+3*d/4,1.014),pt(a+d,1)],.017)
 }
 for(let j=0;j<12;j++){
  const t=j<1?.2:.405+(j-1)*.055
  add(root,new T.TorusGeometry(.27+.52*t,.01,6,88),nylon,0,.41-1.34*t).rotation.x=PI/2
 }
 return a=>{
  root.rotation.set(.3+.51*cos(a),a*2,-.71+.34*sin(a),'ZXY')
  root.position.y=.08*sin(2*a)
  root.scale.setScalar(.976+.068*sin(a))
 }
}
const draw=['shuttles','birdie'].includes(window.kind)?shuttle():window.kind==='sports'?ball():notes()
window.frameAt=(f)=>{
 if(window.kind==='birdie'){
  scene.background=null
  root.rotation.set(.4,0,-Math.PI/2,'ZXY')
  renderer.render(scene,cam)
  return renderer.domElement.toDataURL('image/png').split(',')[1]
 }
 draw(f*2*PI)
 renderer.render(scene,cam)
 return renderer.domElement.toDataURL('image/jpeg',.96).split(',')[1]
}
