import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

// Coordinates in metres. The +Z face is the side shown to the visitor.
// All contact markers live on the part that moves, including the slate lever.
const {smoothstep:step}=T.MathUtils
const pi=Math.PI
const ink=0x17181c, graphite=0x34363c, ivory=0xf9f6ec, metal=0x9a9b97, lime=0xa6e51b
const materials=new Map()
function part(parent,name,x=0,y=0,z=0,geometry,color){
  let node
  if(geometry){
    if(!materials.has(color)){
      const mat=new T.MeshStandardMaterial({color,roughness:color===metal?.31:.58,metalness:color===metal?.65:.06})
      if(color===lime){mat.emissive.setHex(lime);mat.emissiveIntensity=.33}
      materials.set(color,mat)
    }
    node=new T.Mesh(geometry,materials.get(color))
    node.receiveShadow=true
  }else node=new T.Group()
  node.name=name
  node.position.set(x,y,z)
  parent?.add(node)
  return node
}
function box(p,c,w,h,d,x=0,y=0,z=0,r=0){
  return part(p,'',x,y,z,r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),c)
}
function disk(p,c,r,d,x,y,z){
  const n=part(p,'',x,y,z,new T.CylinderGeometry(r,r,d,28),c)
  n.rotation.x=pi/2
  return n
}
function ring(p,c,r,width,x,y,z){
  return part(p,'',x,y,z,new T.TorusGeometry(r,width,6,36),c)
}
function plate(p,c,points,depth,x,y,z){
  const shape=new T.Shape(points.map(([a,b])=>new T.Vector2(a,b)))
  return part(p,'',x,y,z,new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false}),c)
}
function line(p,c,x,y,u,v,z,w=.013){
  const n=box(p,c,Math.hypot(u-x,v-y),w,.006,(x+u)/2,(y+v)/2,z)
  n.rotation.z=Math.atan2(v-y,u-x)
  return n
}
function sparkle(p,c,r,x,y,z){
  return plate(p,c,Array.from({length:8},(_,i)=>{
    const a=pi*i/4,l=i%2?r*.38:r
    return [l*Math.cos(a),l*Math.sin(a)]
  }),.035,x,y,z)
}

function spark(p){
  const star=sparkle(p,lime,.133,0,.135,0)
  sparkle(star,ivory,.046,.128,.097,.012)
  part(p,'GripR',0,-.045,0)
  return t=>{
    const f=T.MathUtils.clamp((t-1.08)/.85,0,1)
    star.position.y=.135+.32*4*f*(1-f)
    star.rotation.z=step(f,0,1)*pi/2
  }
}
function phone(p){
  box(p,metal,.292,.537,.052,0,0,0,.024)
  box(p,ink,.282,.526,.035,0,0,.017,.017)
  box(p,ivory,.252,.477,.012,0,0,.034,.006)
  box(p,ink,.08,.019,.009,0,.213,.042,.004)
  box(p,graphite,.134,.016,.006,-.03,-.155,.044)
  box(p,metal,.093,.011,.006,-.05,-.187,.044)
  disk(p,lime,.021,.01,.082,-.17,.045)
  const feed=part(p,'Feed',0,.028,.045)
  box(feed,graphite,.222,.292,.009)
  const tile=part(feed,'Post',0,0,.008)
  disk(tile,lime,.082,.008,0,0,0)
  sparkle(tile,ink,.061,0,0,.007)
  const next=part(feed,'NextPost',0,0,.01)
  box(next,lime,.213,.28,.009)
  ring(next,ink,.068,.017,0,0,.009)
  disk(next,ink,.023,.009,0,0,.009)
  part(p,'GripR',-.161,-.117,.071)
  const tip=part(p,'TouchL',.046,-.112,.077)
  return t=>{
    const f=step(t,1.18,1.71)
    tip.position.y=-.107+.237*f
    tip.position.z=.063+.105*(1-step(t,.88,1.16)+step(t,1.73,2.1))
    tip.position.x=.046+.118*step(t,1.76,2.14)
    tile.position.y=.09*f
    tile.scale.setScalar(Math.max(.001,1-f))
    next.scale.setScalar(Math.max(.001,f))
    next.position.y=-.075*(1-f)
  }
}
function slate(p){
  box(p,ink,.708,.37,.056,0,-.042,0,.014)
  box(p,ivory,.661,.231,.01,0,-.08,.031)
  for(const y of [-.045,-.125])box(p,ink,.655,.009,.006,0,y,.039)
  for(const x of [-.108,.109])box(p,ink,.009,.143,.006,x,-.119,.039)
  box(p,ink,.274,.026,.008,-.152,-.007,.04)
  box(p,lime,.151,.039,.008,.221,-.006,.04)
  for(let i=0;i<3;i++)line(p,graphite,-.24+i*.22,-.102,-.207+i*.22,-.065,.044,.019)
  const hinge=part(p,'Hinge',-.323,.141,0)
  for(const [parent,x,y,sign] of [[p,0,.097,1],[hinge,.323,.044,-1]]){
    box(parent,graphite,.708,.088,.071,x,y,0,.007)
    for(let i=-2;i<=2;i++){
      const a=i*.131
      plate(parent,i===2?lime:ivory,[[a-.03,-.042],[a+.03,-.042],[a+.03+.048*sign,.042],[a-.03+.048*sign,.042]],.004,x,y,.036)
    }
  }
  box(p,metal,.068,.119,.018,-.323,.118,.049,.008)
  disk(p,ink,.019,.012,-.323,.141,.064)
  disk(p,ink,.011,.012,-.323,.083,.064)
  part(p,'GripR',-.362,-.085,.073)
  part(hinge,'GripL',.665,.048,.081)
  return t=>{
    const open=step(t,.88,1.39)
    const close=T.MathUtils.clamp((t-1.7)/.16,0,1)
    hinge.rotation.z=.51*open*(1-close*close)+.033*Math.sin(pi*step(t,1.86,1.99))
  }
}
function camera(p){
  box(p,graphite,.51,.306,.246,0,0,0,.032)
  box(p,metal,.491,.014,.235,0,-.118,0)
  box(p,ink,.099,.302,.23,-.264,-.043,.014,.032)
  box(p,ink,.094,.267,.165,.265,-.035,.018,.022)
  // Top handle, shoe, padded eyecup, zoom barrel and a tally light.
  for(const x of [-.138,.102])box(p,metal,.032,.102,.049,x,.18,0)
  box(p,ink,.316,.044,.084,-.016,.241,0,.014)
  box(p,graphite,.148,.098,.187,-.143,.104,-.059,.02)
  disk(p,ink,.064,.048,-.143,.104,-.141).name='Eyecup'
  disk(p,ink,.142,.135,0,0,.177)
  const barrel=part(p,'FocusRing',0,0,.254)
  disk(barrel,metal,.133,.067,0,0,0)
  disk(barrel,ink,.139,.07,0,0,.042)
  ring(barrel,lime,.12,.007,0,0,.081)
  disk(barrel,0x283036,.109,.008,0,0,.079)
  ring(barrel,metal,.079,.005,0,0,.085)
  disk(barrel,0x101419,.063,.01,0,0,.086)
  disk(barrel,ivory,.016,.007,-.036,.04,.095)
  const rec=disk(p,0xe54432,.024,.016,.197,.09,.13)
  rec.name='Tally'
  for(let i=0;i<4;i++)box(p,ink,.008,.061,.009,-.223+i*.016,.07,.124)
  part(p,'GripR',-.359,-.142,-.006)
  part(p,'GripL',.358,-.136,-.014)
  return t=>{
    const f=step(t,1.1,1.56)-step(t,2.45,3)
    barrel.position.z=.254+.056*f
    barrel.rotation.z=.56*f
    rec.scale.setScalar(.2+.8*(step(t,1,1.1)-step(t,2.63,2.76)))
  }
}
function focus(p){
  box(p,graphite,.075,.255,.079,-.129,-.237,0,.025).rotation.z=-.42
  disk(p,ink,.259,.052,0,0,0)
  disk(p,ivory,.232,.009,0,0,.029)
  ring(p,graphite,.171,.025,0,0,.037)
  disk(p,lime,.104,.016,0,0,.039)
  disk(p,ink,.048,.019,0,0,.043)
  const sight=part(p,'Sight',0,0,.06)
  ring(sight,lime,.079,.012,0,0,0)
  for(let i=0;i<4;i++){
    const a=i*pi/2
    box(sight,lime,.064,.014,.012,.097*Math.cos(a),.097*Math.sin(a),0).rotation.z=a
  }
  part(p,'GripR',-.157,-.291,.048)
  part(sight,'TouchL',.088,0,.022)
  return t=>{
    const f=1-step(t,1.04,1.93)
    sight.position.set(.126*f,.081*f-.046*Math.sin(f*pi),.068)
    sight.rotation.z=-.45*f
    sight.scale.setScalar(1+.26*Math.sin(pi*step(t,1.93,2.29)))
  }
}
function assemble(p){
  const cells=[]
  for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1]){
    const cell=box(p,x*y*z>0?lime:z===1?ivory:graphite,.172,.172,.172,0,0,0,.016)
    cell.name='Voxel'+cells.length
    if(y===-1&&z===1)part(cell,x>0?'GripL':'GripR',x*.113,0,.091)
    cells.push({cell,x,y,z})
  }
  return t=>{
    const f=1-step(t,.97,2.1)
    cells.forEach(({cell,x,y,z})=>{
      cell.position.set(x*(.091+.117*f),y*(.091+.079*f),z*(.091+.025*f))
      cell.rotation.y=y*x*f*.3
    })
  }
}
function letter(p){
  box(p,graphite,.626,.354,.044,0,0,0,.019)
  const card=part(p,'Note',0,0,.028)
  box(card,ivory,.55,.301,.009)
  for(const y of [.032,.086])box(card,graphite,.213,.017,.007,-.088,y,.008)
  sparkle(card,lime,.056,.158,.067,.006)
  plate(p,ivory,[[-.309,.149],[0,-.057],[.309,.149],[.309,-.167],[-.309,-.167]],.008,0,0,.045)
  line(p,metal,-.29,-.16,-.042,-.028,.055)
  line(p,metal,.29,-.16,.042,-.028,.055)
  const flap=part(p,'Flap',0,.169,.065)
  plate(flap,lime,[[-.308,0],[.308,0],[0,-.241]],.009,0,0,0)
  part(p,'GripR',-.331,-.048,.084)
  const hand=part(p,'GripL',.285,.116,.099)
  return t=>{
    const f=step(t,.91,1.46),pull=step(t,1.52,2.19)
    flap.rotation.x=-pi*1.13*f
    card.position.y=.209*pull
    hand.position.set(.284-.023*f,.107+.213*pull,.109+.083*Math.sin(pi*f))
  }
}
function brief(p){
  box(p,graphite,.488,.561,.048,0,0,0,.023)
  box(p,ivory,.436,.492,.012,0,-.004,.028,.006)
  box(p,metal,.19,.076,.031,0,.238,.049,.01)
  box(p,ink,.222,.031,.009,-.041,.133,.041)
  for(const y of [.045,-.047,-.136]){
    box(p,graphite,.2,.016,.01,-.052,y,.042)
    box(p,metal,.06,.06,.009,.128,y,.04)
    box(p,ivory,.046,.046,.007,.128,y,.046)
  }
  const pen=part(p,'Pencil',.11,.04,.05)
  const shaft=part(pen,'Shaft')
  shaft.rotation.z=-.88
  shaft.rotation.x=.52
  box(shaft,lime,.036,.275,.035,0,.189,0,.007)
  box(shaft,graphite,.039,.046,.039,0,.322,0,.005)
  part(shaft,'Nib',0,.026,0,new T.ConeGeometry(.024,.052,8),ink).rotation.x=pi
  part(shaft,'GripL',.029,.146,.039)
  part(p,'GripR',-.268,-.07,.053)
  const a=line(p,ink,.098,.05,.123,.022,.054,.014)
  const b=line(p,ink,.123,.022,.173,.084,.054,.014)
  return t=>{
    const u=step(t,1.12,1.39),v=step(t,1.39,1.78),up=step(t,1.8,2.26)
    pen.position.set(.098+.025*u+.05*v+.078*up,.05-.028*u+.062*v+.022*up,.06+.075*(1-step(t,.85,1.12)+up))
    a.scale.x=Math.max(.001,u);a.position.set(.098+.0125*u,.05-.014*u,.054)
    b.scale.x=Math.max(.001,v);b.position.set(.123+.025*v,.022+.031*v,.054)
  }
}

const makers={Spark:spark,Swipe:phone,Slate:slate,Shoot:camera,Focus:focus,Assemble:assemble,Letter:letter,Brief:brief}
export function createProps(model){
  const props={}
  for(const [name,make] of Object.entries(makers)){
    const root=part(model,name)
    const move=make(root)
    root.visible=false
    const anchors=['R','L'].map(side=>root.getObjectByName('Grip'+side)||root.getObjectByName('Touch'+side))
    props[name]={root,move,anchors}
  }
  return props
}
