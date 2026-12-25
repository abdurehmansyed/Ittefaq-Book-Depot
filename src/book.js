import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const {sin,cos,PI} = Math
const smooth = T.MathUtils.smoothstep
const standard = options => new T.MeshStandardMaterial(options)
export function add(parent,geo,mat,x=0,y=0,z=0) {
  const mesh = new T.Mesh(geo,mat)
  parent.add(mesh)
  mesh.position.set(x,y,z)
  return mesh
}
function texture(w,h,paint) {
  const c = document.createElement('canvas')
  c.width=w
  c.height=h
  paint(c.getContext('2d'),w,h)
  const map=new T.CanvasTexture(c)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  return map
}

// Print is drawn once so it can bend with the sheet.
function typeset(left,variant) {
  return texture(640,900,(ctx,w,h)=>{
    ctx.fillStyle='#fffefa'
    ctx.fillRect(0,0,w,h)
    ctx.textAlign='left'
    ctx.fillStyle='#292628'
    ctx.font='bold 13px Arial'
    ctx.fillText(variant?'ITTEFAQ   /   BOOK DEPOT':'ITTEFAQ   BOOK   DEPOT',61,58)
    ctx.fillText(left?'24':'25',554,58)
    ctx.fillRect(61,70,517,2)
    let y=104
    if(!variant){
      ctx.font='bold 56px Georgia'
      ctx.fillText(left?'The Library':'The Reader',61,153)
      y=195
    }
    for(let col=0;col<2;col++){
      const x=61+col*273
      let i=0
      let a=y
      if(!col){
        ctx.fillStyle='#e32226'
        ctx.font='bold 74px Georgia'
        ctx.fillText(left?'B':'A',x,a+45)
      }
      for(;a<820;a+=15,i++){
        const inset=(col===0 && i<4)?60:0
        ctx.fillStyle=i%13===0 && i?'#1c1b1c':'#423e40'
        const end=x+((i+col*4)%9===8?159:242)
        for(let j=x+inset;j<end-9;){
          const n=(sin(j*8.72+a*2.91)+1)/2
          const l=Math.floor(Math.min(12+n*27,end-j))
          for(let k=j;k<j+l-1;k+=3){
            ctx.fillRect(k,a,2,4+2*cos(k*a)+2)
          }
          j+=l+5
        }
        if(i%9===8)a+=9
      }
    }
    ctx.fillRect(61,845,517,1)
    const gradient=ctx.createLinearGradient(0,0,w,0)
    for (const [stop,opacity] of [[0,.4],[.05,.21],[.17,.055],[.33,0],[.73,0],[1,.055]])
      gradient.addColorStop(left?1-stop:stop,'rgba(37,31,32,'+opacity+')')
    ctx.fillStyle=gradient
    ctx.fillRect(0,0,w,h)
  })
}

export function makeBook() {
  const book=new T.Group()
  const red=standard({color:0xe50917,roughness:.36,metalness:.08})
  const binding=standard({color:0x92020a,roughness:.48})
  const paper=standard({color:0xf9f7f1,roughness:.82})
  const grain=texture(16,512,(ctx,w,h)=>{
    for(let i=0;i<h;i++){
      const c=Math.round(203+37*cos(i*.5)+15*sin(i*4))
      ctx.fillStyle='rgb('+c+','+(c-2)+','+(c-5)+')'
      ctx.fillRect(0,i,w,1)
    }
    ctx.fillStyle='#20130d44'
    ctx.fillRect(0,h-45,w,45)
  })
  const edge=standard({map:grain,roughness:.73})
  const coverW=2.83, height=4.04, pageW=2.68, pageH=3.86
  add(book,new RoundedBoxGeometry(.29,height,.28,4,.13),binding,0,0,-.028)
  const leaves=[]
  const banks=[]
  const prints=[false,true].flatMap(l=>[false,true].map(v=>standard({map:typeset(l,v),side:T.DoubleSide,roughness:.89})))
  for(const side of [-1,1]){
    const bank=new T.Group()
    book.add(bank)
    banks.push({bank,side})
    add(bank,new RoundedBoxGeometry(coverW,height,.118,3,.05),red,side*coverW/2,0,0)
    add(bank,new RoundedBoxGeometry(coverW-.09,height-.1,.04,2,.018),binding,side*(coverW-.1)/2,0,.066)
    const block=new T.BoxGeometry(pageW-.005,pageH,.34)
    // Rotate side UVs so the cut paper texture runs parallel to each page.
    const uv=block.attributes.uv
    for(let i=0;i<16;i++)uv.setY(i,(block.attributes.position.getZ(i)+.17)/.34)
    add(bank,block,[edge,edge,edge,edge,paper,paper],side*pageW/2,0,.26)
    // Nonuniform leaf spacing builds up a thin, feathered edge along the fore-edge.
    for(let j=0;j<10;j++){
      const g=new T.PlaneGeometry(pageW,pageH,36,4)
      const dense=j<6
      const mat=dense?new T.MeshStandardMaterial({side:T.DoubleSide,color:[0xd1cbc5,0xf4f1ef,0xe6dfd6,0xfffbf6,0xe3dfd7,0xfffaf5][j]}):prints[(side<0?2:0)+(j%2)]
      mat.vertexColors=true
      const ao=[]
      for(let n=0;n<g.attributes.position.count;n++){
        let u=side>0?g.attributes.uv.getX(n):1-g.attributes.uv.getX(n)
        let shade=(.57+.43*(1-Math.exp(-u*6)))*(j===9?1:.77+.2*u)
        ao.push(shade,shade,shade)
      }
      g.setAttribute("color",new T.Float32BufferAttribute(ao,3))
      g.attributes.position.setUsage(T.DynamicDrawUsage)
      g.attributes.normal.setUsage(T.DynamicDrawUsage)
      const leaf=add(book,g,mat)
      leaf.frustumCulled=false
      leaves.push({g,j,side})
    }
  }
  const ribbonGeometry=new T.PlaneGeometry(.174,1,4,45)
  const ribbon=add(book,ribbonGeometry,standard({side:T.DoubleSide,color:0xee0a17,roughness:.49}))
  ribbon.frustumCulled=false

  const bends=Array.from({length:37},(_,i)=>{
    const u=(i-.5)/36
    return .58-u*1.85+.36*sin(u*5.1)
  })
  const lifts=[.002,.018,.032,.065,.105,.155,.201,.27,.4,.67]
  function update(t,p) {
    const turning=smooth(p,.02,.93)
    const splay=.179-.16*turning+.023*sin(t*1.25)
    for(const {bank,side} of banks)bank.rotation.y=-side*splay
    for(const {g,j,side} of leaves){
      const pos=g.attributes.position
      const normal=g.attributes.normal
      const lift=lifts[j]
      const wave=(cos(t*1.64+j*.47+side*1.18)*.5+.5)*.122
      const flutter=j>7?wave*(j-7):0
      const scrollTurn=j<7?0:smooth(p,.12+.11*(9-j),.69+.11*(9-j))
      // Sweep the upper sheet across the gutter and let it fall back while idle.
      const phase=(t+1.2)%11
      const idleTurn=smooth(phase,2.7,4.35)-smooth(phase,6.55,8.15)
      const flip=j===9?scrollTurn+(1-scrollTurn)*idleTurn:scrollTurn
      const base=splay+lift+flutter+((side>0 && j>=7)?(PI-2*(lift+splay+flutter))*flip:0)
      const curvature=.15+lift*.48+.36*sin(flip*PI)
      const curl=lift*(sin(t*1.21+j)*.3+sin(flip*PI)*.79)
      const step=(pageW-.02*j/10)/36
      // Integrate tangent angles along the page so it curves without stretching.
      for(let row=0;row<=4;row++){
        const z0=.414+j*.012
        let x=0,z=z0
        const v=row/4
        for(let i=0;i<=36;i++){
          const a=base+curvature*bends[i]+(v-.5)*curl
          const ca=cos(a),sa=sin(a)
          if(i){
            x+=side*ca*step
            z+=sa*step
          }
          const index=row*37+(side>0?i:36-i)
          pos.setXYZ(index,x,(.5-v)*pageH,z)
          // The page tangent and curl give the normal directly. Avoid a
          // second pass through every triangle of all twenty moving leaves.
          const ny=(sa*(z-z0)+side*ca*x)*curl/pageH
          const inv=1/Math.sqrt(1+ny*ny)
          normal.setXYZ(index,-side*sa*inv,ny*inv,ca*inv)
        }
      }
      pos.needsUpdate=true
      normal.needsUpdate=true
    }
    const rp=ribbonGeometry.attributes.position
    for(let j=0;j<=45;j++){
      let v=j/45
      for(let k=0;k<=4;k++){
        const across=k/4-.5
        const roll=.55*sin(v*4+t*.9)
        const tail=v===1?.1*(1-2*Math.abs(across)):0
        rp.setXYZ(j*5+k,.04+.3*sin(v*5.05+t*.78)*v+across*.174*cos(roll),
          -1.64-1.53*v+tail,.58-.28*v+.137*sin(v*PI*2+.4)+.174*across*sin(roll))
      }
    }
    rp.needsUpdate=true
    ribbonGeometry.computeVertexNormals()
  }
  return {book,update}
}

export function pencil(red=true) {
  const group=new T.Group()
  const paint=standard({color:red?0xef0c17:0x131313,roughness:.27,metalness:.09,flatShading:true})
  const metal=standard({color:0xcccbca,metalness:.95,roughness:.19})
  const black=standard({color:0x121212})
  const tan=standard({color:0xe6be96,roughness:1})
  function piece(a,b,h,y,m,n=36){
    add(group,new T.CylinderGeometry(a,b,h,n),m,0,y,0)
  }
  piece(.099,.099,2.4,0,paint,6)
  piece(.099,.027,.31,-1.355,tan,12)
  piece(.027,.001,.114,-1.567,black)
  piece(.099,.1,.22,1.28,metal)
  for(let y of [1.185,1.22,1.34,1.37])piece(.104,.104,.014,y,metal)
  piece(.091,.091,.17,1.475,red?black:standard({color:0xfb1921}))
  return group
}
