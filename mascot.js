import * as T from 'three'
import {createProps} from './mascot-props.js'

const {smoothstep:step,damp,clamp,lerp}=T.MathUtils
const V=T.Vector3,Q=T.Quaternion
const X=new V(1,0,0),Y=new V(0,1,0),Z=new V(0,0,1)
const home=['intro','smm','film','ads','ai','contacts']
const scenes={intro:'Spark',smm:'Swipe',film:'Slate',ads:'Focus',ai:'Assemble',contacts:'Letter',about:'Shoot',order:'Brief'}
const duration={Spark:2.55,Swipe:2.9,Slate:2.65,Shoot:3.55,Focus:2.85,Assemble:3.15,Letter:3.1,Brief:2.9}
const rotation=(x,y,z)=>new Q().setFromEuler(new T.Euler(x,y,z,'YXZ'))

// Markers are authored in the rig's neutral, metre-based coordinate system.
// Three sanitizes dots in glTF node names. Never assume a joint array order.
function bindArms(model,bones){
  const inv=new T.Matrix4(),local=new T.Matrix4()
  const position=n=>new V().setFromMatrixPosition(local.multiplyMatrices(inv,n.matrixWorld))
  const orientation=n=>new Q().setFromRotationMatrix(local.extractRotation(local.multiplyMatrices(inv,n.matrixWorld)))
  model.updateWorldMatrix(true,true)
  inv.copy(model.matrixWorld).invert()
  const arms=[-1,1].map(s=>{
    const side=s>0?'L':'R'
    const upper=bones['UpperArm'+side],fore=bones['Forearm'+side],hand=bones['Hand'+side]
    const shoulder=position(upper),elbow=position(fore),wrist=position(hand)
    const a=elbow.clone().sub(shoulder),b=wrist.clone().sub(elbow)
    const lenA=a.length(),lenB=b.length()
    const base=[upper,fore,hand].map(orientation)
    const grip=new V(.549*s,.785,.057).sub(wrist)
    const tip=new V(.492*s,.643,.074).sub(wrist)
    for(const [name,point] of [['Grip',grip],['Tip',tip]]){
      const marker=new T.Object3D()
      marker.name=name+'.'+side
      marker.position.copy(point).applyQuaternion(base[2].clone().invert())
      hand.add(marker)
    }
    const fingers=['Index','Middle','Ring','Pinky','Thumb'].map(n=>bones[n+side])
    const rest=fingers.map(n=>n.quaternion.clone())
    const bendAxis=X.clone().applyQuaternion(base[2].clone().invert())
    // Pre-bend the forearm toward +Z to avoid the 180° singularity
    // of a shortest-arc rotation when lifting the camera to the eye.
    const forward=new Q().setFromAxisAngle(X,-Math.PI/2)
    a.normalize();b.normalize().applyQuaternion(forward)
    // Analytic two-link IK. A low, outward pole keeps the elbows off the torso.
    return function solve(target,turn,weight,pointing,curl,thumb=-.24){
      const start=position(upper)
      const delta=target.clone().sub((pointing?tip:grip).clone().applyQuaternion(turn)).sub(start)
      const d=clamp(delta.length(),Math.abs(lenA-lenB)+.001,lenA+lenB-.0001)
      delta.normalize()
      const along=(lenA*lenA-lenB*lenB+d*d)/(2*d)
      const pole=new V(s*.65,-1,-.38)
      pole.addScaledVector(delta,-pole.dot(delta)).normalize()
      const bend=pole.multiplyScalar(Math.sqrt(Math.max(0,lenA*lenA-along*along))).addScaledVector(delta,along)
      const qa=new Q().setFromUnitVectors(a,bend.clone().normalize()).multiply(base[0])
      const qb=new Q().setFromUnitVectors(b,delta.multiplyScalar(d).sub(bend).normalize()).multiply(forward).multiply(base[1])
      const qc=turn.clone().multiply(base[2])
      upper.quaternion.slerp(orientation(upper.parent).invert().multiply(qa),weight)
      fore.quaternion.slerp(qa.clone().invert().multiply(qb),weight)
      hand.quaternion.slerp(qb.invert().multiply(qc),weight)
      fingers.forEach((finger,i)=>{
        const angle=i===4?thumb:pointing&&i===0?0:curl*(.86+.06*i)
        const q=rest[i].clone().premultiply(new Q().setFromAxisAngle(bendAxis,angle))
        finger.quaternion.slerp(q,weight)
      })
    }
  })
  return {arms,position,update(){
    model.updateWorldMatrix(true,false)
    inv.copy(model.matrixWorld).invert()
    bones.Chest.updateWorldMatrix(true,true)
  }}
}

// A single continuous clock per scene. Every prop has a draw, weight transfer,
// working pose and resting pose. The outgoing pose folds down on reverse scroll.
function pose(prop,name,t,weight,breath){
  const p=prop.root
  const lift=step(t,.42,1.02)
  const raise=weight*lift
  const ease=step(t,duration[name]-.77,duration[name])
  let x=0,y=1.29,z=.364,rx=0,ry=0,rz=0
  switch(name){
    case 'Spark':
      x=-.396;y=1.206+.074*Math.sin(Math.PI*step(t,.85,1.29))-.075*Math.sin(Math.PI*step(t,1.89,2.24))
      break
    case 'Swipe':
      x=-.083;y=1.338-.112*ease;ry=.11*step(t,1.88,2.43);rz=-.09+.13*step(t,1.15,1.84)
      break
    case 'Slate':
      y=1.16+.047*step(t,.84,1.65)-.046*step(t,1.76,1.92)
      rz=.04*(1-step(t,1.42,1.85))
      break
    case 'Shoot':{
      const shoot=step(t,.57,1.19)-step(t,2.57,3.35)
      x=.006-.012*shoot
      y=1.208+.684*shoot
      z=.361+.164*shoot
      ry=shoot*(-.088+.192*step(t,1.29,2.41))
      rx=-.04*shoot
      break
    }
    case 'Focus':
      x=-.048;y=1.4-.093*ease
      rz=.09*(1-step(t,.88,1.94))
      break
    case 'Assemble':
      z=.274;y=1.345-.08*ease
      ry=-.22+.61*step(t,.94,2.35)
      rx=.24;rz=.16*(1-step(t,1,2.17))
      break
    case 'Letter':
      y=1.225-.069*ease;rz=-.068*step(t,1.25,2.09)
      break
    case 'Brief':
      y=1.257-.07*ease;rz=-.067;rx=-.12
      break
  }
  p.position.set(x*raise,lerp(name==='Focus'?1.335:1.174,y+breath,raise),lerp(.245,z,raise))
  p.rotation.set(lerp(-.164,rx,raise),ry*raise,rz*raise,'YXZ')
  prop.move(t)
}

// No DOM dependencies here. The same sampler can bake a take for Blender.
export function createPerformance(model,animations){
  const bones={}
  model.traverse(o=>{if(o.isBone)bones[o.name.replaceAll('.','')]=o})
  const ik=bindArms(model,bones)
  const props=createProps(model)
  const mixer=new T.AnimationMixer(model)
  const clips={}
  for(const clip of animations){
    const action=mixer.clipAction(clip)
    if(clip.name!=='Idle'){
      action.setLoop(T.LoopOnce,1)
      action.clampWhenFinished=true
    }
    clips[clip.name]=action
  }
  clips.Idle.play()
  // The mixer can skip writing unchanged channels. Restore the unmodified
  // result before each evaluation so IK and additive rotations never compound.
  const raw=Object.values(bones).map(b=>[b,b.quaternion.clone()])
  let oldAction=null,shown=null
  function rotate(bone,axis,angle){
    if(!angle)return
    bone.quaternion.multiply(new Q().setFromAxisAngle(axis,angle))
  }
  function frame({scene,t,dt,weight=1,stride=0,gazeX=0,gazeY=0,dodge=0,reach=0,goal,still=false}){
    for(const [bone,q] of raw)bone.quaternion.copy(q)
    const gesture=scene==='intro'?'Wave':scene==='portfolio'?'LookLeft':scene==='about'?'Nod':null
    const action=clips[gesture]
    if(oldAction!==action){
      oldAction?.stop()
      action?.reset().play()
      oldAction=action
    }
    if(action){
      action.time=Math.min(t,action.getClip().duration)
      action.paused=true
      action.weight=weight*(1-step(t,action.getClip().duration-.34,action.getClip().duration))
      if(scene==='about')action.weight*=.36
    }
    clips.Idle.weight=1-(action?.weight||0)
    if(still)clips.Idle.time=0
    mixer.update(still?0:dt)
    for(const [bone,q] of raw)q.copy(bone.quaternion)
    const breath=still?0:Math.sin(mixer.time*Math.PI/1.6)*.012
    let name=scenes[scene],time=t
    if(scene==='film'&&t>=duration.Slate){name='Shoot';time-=duration.Slate}
    const prop=props[name]
    if(shown&&shown!==prop)shown.root.visible=false
    shown=prop
    const exit=name==='Spark'||name==='Slate'?1-step(time,duration[name]-.51,duration[name]):1
    const hold=prop?weight*exit*(1-Math.abs(reach)):0
    const work=hold*step(time,.02,.58)
    const attention=work*step(time,.47,1.02)*(1-step(time,2.16,2.92))
    const shoot=name==='Shoot'?work*(step(time,.57,1.19)-step(time,2.57,3.35)):0
    const tilt=(name==='Spark'?.105:name==='Shoot'?0:.22)*attention
    const yaw=scene==='intro'?-.23*attention:scene==='smm'||scene==='ads'?-.14*attention:
      scene==='ai'?.14*attention:scene==='order'?.13*attention:0
    const tracking=(1-.78*attention)*(1-shoot)
    rotate(bones.Spine,Z,-.11*stride+dodge*.16)
    rotate(bones.Chest,Y,.135*stride+.082*gazeX*tracking)
    rotate(bones.Neck,Y,gazeX*.065*tracking)
    rotate(bones.Head,Y,yaw+gazeX*.27*tracking+.095*dodge)
    rotate(bones.Head,X,tilt+gazeY*.184*tracking+.105*shoot)
    rotate(bones.Head,Z,.08*dodge-.048*stride)
    for(const [i,s] of [[0,'R'],[1,'L']]){
      const side=i?1:-1
      rotate(bones['Eye'+s],Z,gazeX*.083*tracking)
      rotate(bones['Eye'+s],X,-gazeY*.052*tracking)
      rotate(bones['Hair'+s],Z,-.092*dodge+.051*stride)
      rotate(bones['Brow'+s],Z,.115*side*(Math.abs(dodge)+Math.abs(reach)))
      const stepUp=Math.max(0,side*stride)
      rotate(bones['Thigh'+s],X,-.36*stepUp)
      rotate(bones['Shin'+s],X,.6*stepUp)
      rotate(bones['Foot'+s],X,-.225*stepUp)
    }
    if(work>0||reach)ik.update()
    if(prop){
      const size=step(work,.64,1)
      const root=prop.root
      root.visible=size>.002
      if(work>0){
        root.scale.setScalar(Math.max(.001,size))
        pose(prop,name,time,hold,breath)
        root.updateWorldMatrix(false,true)
        prop.anchors.forEach((anchor,i)=>{
          if(!anchor)return
          const pointing=anchor.name.startsWith('Touch')
          const s=i?1:-1
          const angle=name==='Spark'?-1.49:name==='Shoot'?1.42:1.55
          const tilt=name==='Spark'?-1.5:0
          const wrap=name==='Shoot'?s*1.52:name==='Assemble'?s*.68:0
          const turn=root.quaternion.clone().multiply(rotation(tilt,wrap,-s*angle))
          if(name==='Slate'&&i===1)turn.premultiply(new Q().setFromAxisAngle(Z,anchor.parent.rotation.z))
          const curl=pointing?1.21:name==='Spark'?.14:name==='Shoot'?.82:.52
          const target=ik.position(anchor)
          // Start with separated hands even before the prop unfolds.
          target.x+=s*.139*(1-size)
          ik.arms[i](target,turn,Math.min(1,work/.74),pointing,curl,name==='Shoot'?.63:undefined)
        })
      }
    }
    if(reach&&goal){
      const s=Math.sign(reach)
      ik.arms[s>0?1:0](goal,rotation(-1.28,0,s*.65),Math.abs(reach),true,1.05)
    }
    return name
  }
  return {frame,props,bones}
}

// Capture layout only at resize, font load or route change. Transformed media
// move during scrolling, so use their settled offsets inside the fixed stack.
export function phoneFrames(){
  const h=innerHeight,w=innerWidth
  const head=document.querySelector('header').getBoundingClientRect().bottom
  const slot=(x,y,pixels)=>({x,y:y/h,scale:Math.max(0,pixels)/(h*.595)})
  const intro=document.querySelector('#home h1')
  const space=.74*h-intro.offsetHeight/2
  const top=.26*h+document.querySelector('#logo').offsetHeight/2
  const frames=[slot(.5,(top+space)/2,Math.min(w*.51,h*.218,space-top-20))]
  for(const figure of document.querySelectorAll('#home .service figure')){
    const parent=figure.parentElement
    const above=parent.offsetTop+figure.offsetTop-head
    const aside=(w-figure.offsetWidth)/2
    const right=figure.closest('#smm,#ads')
    const article=parent.querySelector('article')
    const gap=article.offsetTop-figure.offsetTop-figure.offsetHeight
    const title=article.querySelector('h2')
    const row=title.offsetHeight+gap+6
    if(above>70&&above>aside*1.35){
      frames.push(slot(right?.71:.29,head+above/2,Math.min(above-23,w*.43)))
    }else if(aside>=55){
      frames.push(slot(right?1-aside/(2*w):aside/(2*w),head+above+figure.offsetHeight*.57,Math.min(aside*1.32,h*.185)))
    }else{
      // The title slot ends before the first line of body copy.
      const range=document.createRange()
      range.selectNodeContents(title)
      const width=range.getBoundingClientRect().width
      const px=Math.min(row-5,(article.offsetWidth-width-8)*1.44)
      frames.push(slot(1-(parent.offsetLeft+px*.31)/w,parent.offsetTop+article.offsetTop-gap+row/2,px))
    }
  }
  return frames
}
export function placePhone(frames,track){
  // The city takes over framing after the last service fades out.
  const i=Math.min(frames.length-1,Math.round(track))
  const frame=frames[i]
  const visibility=1-step(Math.abs(track-i),.055,.33)
  return {...frame,scale:frame.scale*visibility}
}

function input(){
  const cursor={x:0,y:0,stamp:-Infinity,tap:false,focus:false}
  let down
  function aim(x,y,focus=false){
    Object.assign(cursor,{x,y,stamp:performance.now(),focus})
  }
  const options={passive:true}
  window.addEventListener('pointermove',e=>{
    if(!e.isPrimary)return
    if(e.pointerType==='mouse'&&!e.buttons)aim(e.clientX,e.clientY)
    if(down&&Math.hypot(e.clientX-down.x,e.clientY-down.y)>9)down=null
  },options)
  window.addEventListener('pointerdown',e=>{
    down=e.isPrimary&&e.button===0&&!e.target.closest('a,button,input,textarea,select,label,video,header,form')?
      {x:e.clientX,y:e.clientY,id:e.pointerId}:null
  },options)
  window.addEventListener('pointerup',e=>{
    if(e.pointerId===down?.id){
      aim(e.clientX,e.clientY)
      cursor.tap=true
    }
    down=null
  },options)
  function clear(){down=null;cursor.stamp=-Infinity;cursor.tap=false}
  for(const type of ['pointercancel','scroll','blur','resize'])window.addEventListener(type,clear,options)
  document.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')clear()})
  document.addEventListener('visibilitychange',clear)
  document.addEventListener('focusin',e=>{
    if(!e.target.matches(':focus-visible'))return
    const r=e.target.getBoundingClientRect()
    aim(r.left+r.width/2,r.top+r.height/2,true)
  })
  return cursor
}
export function direct(model,animations,camera){
  const performanceRig=createPerformance(model,animations)
  const cursor=input()
  const face=new V(),ground=new V(),goal=new V()
  let frozen,current,age=0,weight=0,turn=0,nod=0,previous=0,stride=0
  let reaction=0,side=1,last=-Infinity,near=0,replay=false
  return ({dt,track,route,reduced,visible})=>{
    const i=Math.round(track)
    const scene=route||home[i]
    if(reduced&&visible&&frozen===scene)return
    frozen=reduced&&visible?scene:null
    const distance=route?0:Math.abs(track-i)
    const now=performance.now()/1000
    const tap=cursor.tap&&now-cursor.stamp*.001<.4
    cursor.tap=false
    const moving=!route&&Math.abs(track-previous)>.0001
    const pace=moving?clamp((track-previous)/Math.max(dt,.001),-2,2):0
    previous=track
    const changing=scene!==current||replay
    const target=changing?0:1-step(distance,.045,.45)
    weight=reduced?1:damp(weight,target,changing?20:14,dt)
    if(changing&&(weight<.025||!current||reduced||!visible)){
      current=scene;age=0;replay=false;near=0;reaction=0
      weight=reduced?1:0
    }
    if(!visible){age=0;weight=0;turn=nod=stride=0;return}
    if(distance<.16&&!changing)age+=dt
    stride=reduced?0:damp(stride,Math.sin(Math.PI*track)**2*pace*.5,12,dt)
    // Project in the real camera after studio() has composed the actor.
    model.updateWorldMatrix(true,false)
    face.set(0,2.025,.245).applyMatrix4(model.matrixWorld).project(camera)
    ground.set(0,0,.05).applyMatrix4(model.matrixWorld).project(camera)
    const unit=Math.max(1,(face.y-ground.y)*innerHeight/4.05)
    const dx=(cursor.x-(1+face.x)*innerWidth/2)/unit
    const dy=(cursor.y-(1-face.y)*innerHeight/2)/unit
    const engaged=!reduced&&!changing&&distance<.09&&now-cursor.stamp*.001<2.1&&!document.body.classList.contains('open')
    const close=engaged&&!cursor.focus&&Math.abs(dx)<1.02&&dy>-.39&&dy<1.38
    turn=reduced?0:damp(turn,engaged?clamp(dx*.75,-1,1):0,8,dt)
    nod=reduced?0:damp(nod,engaged?clamp(dy*.7,-1,1):0,8,dt)
    near=close?near+dt:0
    const elapsed=now-last
    if(close&&(tap||near>.29)&&elapsed>(tap?1.55:5)&&age>.52){
      side=dx>0?1:-1
      if(Math.hypot(dx,dy)<.345)reaction=1
      else if(tap&&Math.abs(dx)<.41&&dy>.59)replay=true
      else if(Math.abs(dx)>.33&&dy>-.05&&dy<1.2&&(tap||age>(current==='film'?6.2:3.55))){
        reaction=2
        // Intersect the actual screen ray with the character's reach plane.
        const origin=model.worldToLocal(camera.position.clone())
        goal.set(cursor.x/innerWidth*2-1,1-cursor.y/innerHeight*2,0).unproject(camera)
        model.worldToLocal(goal).sub(origin)
        goal.multiplyScalar((.387-origin.z)/goal.z).add(origin)
        goal.x=clamp(goal.x,-.84,.84)
        goal.y=clamp(goal.y,.99,1.86)
      }
      if(reaction||replay){last=now;near=-99}
    }
    const u=now-last
    const strength=reduced?0:weight*(reaction===1?
      step(u,0,.18)*(1-step(u,.29,.86)):step(u,0,.39)*(1-step(u,.58,1.13)))
    if(u>1.15||reduced)reaction=0
    performanceRig.frame({scene:current,t:reduced?1.1:age,dt,weight,stride,gazeX:turn,gazeY:nod,
      dodge:reaction===1?strength*side:0,reach:reaction===2?strength*side:0,goal,still:reduced})
  }
}
