import * as T from 'three'
import {add} from './book.js'

const {sin,cos,abs,PI,min}=Math
const ease=T.MathUtils.smoothstep
// Share the outline between the shirt, the fallback rail and the 3D lapel.
// Use the original school artwork at full resolution on every surface.
const rim=Array.from({length:73},(_,i)=>{
  const angle=1.767+i*5.90/72
  return [219.5+165.6*cos(angle),191+165.6*sin(angle)]
})
const outline=[...rim,[233,370],[277,365],[338,350],[366,352],[376,368],
  [393,380],[376,409],[378,430],[363,438],[327,430],[351,409],
  [327,394],[271,405],[219,408],[164,404],[97,394],[84,406],[107,409],
  [94,433],[73,438],[59,425],[60,403],[45,381],[72,363],[80,351],
  [102,350],[140,361],[192,369]]
const boundary='polygon('+outline.map(([u,v])=>u/4.34+'% '+v/4.6+'%').join(',')+')'
document.querySelectorAll('.emblem').forEach(img=>img.style.clipPath=boundary)

function makeBadge(loader){
  const texture=loader.load(document.querySelector('.emblem').src)
  texture.colorSpace=T.SRGBColorSpace
  texture.anisotropy=8
  const geometry=new T.ShapeGeometry(new T.Shape(outline.map(([u,v])=>new T.Vector2(u,-v))))
  const {position,uv}=geometry.attributes
  for(let i=0;i<position.count;i++){
    const u=position.getX(i)/434,v=-position.getY(i)/460
    uv.setXY(i,u,1-v)
    position.setXYZ(i,(u-.5)*.105,(.5-v)*.111,0)
  }
  geometry.computeVertexNormals()
  const material=new T.MeshBasicMaterial({map:texture})
  const patch=new T.Mesh(geometry,material)
  patch.position.set(.11,-.465,.078)
  patch.rotation.set(0,.105,.07)
  return patch
}
// The two sides meet around a padded chest. A small pleat down each sleeve
// catches the studio light when the hanger swivels.
function tailor(){
  const geom=new T.PlaneGeometry(1,1,42,36)
  const pos=geom.attributes.position
  const uv=geom.attributes.uv
  for(let i=0;i<pos.count;i++){
    const a=uv.getX(i)-.5,b=1-uv.getY(i)*.906
    const width=a*.66667
    const rounded=Math.pow(1-4*a*a,.54)
    const drape=ease(b,.11,.33)
    const ripple=sin(a*39+.45*sin(7*b))*drape*.0056
    const chest=rounded*(.026+.029*drape+.009*sin(b*PI))
    const arms=sin((abs(a)-.32)*28)*.01*drape
    pos.setXYZ(i,width,.021-b,ripple+arms+chest)
    uv.setY(i,1-b)
  }
  geom.computeVertexNormals()
  return geom
}

export function makeRack(scene) {
  const assets=Array.from(document.querySelectorAll('.clothes img:not(.emblem)')).slice(0,4)
  if(location.protocol==='file:'&&!assets[0].src.startsWith('data:'))return ()=>{}
  const group=new T.Group()
  scene.add(group)
  group.visible=false
  const metal=new T.MeshStandardMaterial({color:0xd8dce5,roughness:.18,metalness:.98})
  const bar=add(group,new T.CylinderGeometry(1,1,1,36),metal)
  bar.rotation.z=PI/2
  const curve=new T.CatmullRomCurve3([
    [-.031,-.009,0],[-.028,.012,-.01],[-.012,.026,-.014],[.009,.026,-.008],[.025,.012,0],
    [.025,-.008,.01],[.006,-.027,.014],[0,-.042,.014],[0,-.091,.017]
  ].map(p=>new T.Vector3(...p)))
  const hook=new T.TubeGeometry(curve,32,.0035,8,false)
  const loader=new T.TextureLoader()
  let loaded=0
  const styles=assets.map(img=>{
    const map=loader.load(img.src,()=>{
      if(++loaded===4)document.documentElement.classList.add('rack-ready')
    })
    map.colorSpace=T.SRGBColorSpace
    map.anisotropy=4
    return new T.MeshStandardMaterial({map,roughness:.84,alphaTest:.48,side:T.DoubleSide})
  })
  const pattern=tailor()
  const badge=makeBadge(loader)
  const garments=Array.from({length:10},(_,i)=>{
    const joint=new T.Group()
    group.add(joint)
    add(joint,hook,metal)
    const m=styles[i%4]
    if(i%4===2)joint.add(badge.clone())
    const front=add(joint,pattern,m)
    const back=add(joint,pattern,m)
    back.scale.z=-1
    return {joint,front,back}
  })
  return (p,t,W,H,mobile,px,py)=>{
    const d=abs(p-8.5)
    group.visible=d<1.38&&loaded===4
    if(!group.visible)return
    const entrance=ease(d,.5,1.33)
    const y=(mobile?.242:.178)-Math.sign(8.5-p)*entrance*.98
    group.position.set(0,(.5-y)*H,0)
    const height=mobile?min(W*.586,H*.355):min(W*.334,H*.462)
    const r=height*.018
    bar.scale.set(r,W*1.42,r)
    const offset=(p-8)*2
    const center=1.5+offset+.135*sin(t*.84)
    const spacing=W*(mobile?.405:.222)
    const aim=px*W/2
    for(const [i,item] of garments.entries()){
      const pivot=item.joint
      const dx=(i-center)*spacing
      pivot.visible=abs(dx)<W*.6+height*.36
      if(!pivot.visible)continue
      const near=(1-ease(abs(dx-aim),0,spacing*.92))*(1-ease(abs(.5-py),.54,.95))
      const omega=t*1.87+i*1.94
      const swing=.055*sin(omega)+.085*sin(PI*p*2)+entrance*.21*cos(i*.71)
      pivot.position.set(dx,0,0)
      pivot.scale.setScalar(height)
      pivot.rotation.set(.065*sin(omega*.64)-near*.16,-.77*dx/W+.23*cos(omega*.61)-px*.18,swing,'ZXY')
    }
  }
}
