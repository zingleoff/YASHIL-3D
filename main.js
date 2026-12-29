import {direct,phoneFrames,placePhone} from './mascot.js'
import reelPoster from './assets/instyle-poster.jpg?url'
import reelSource from './assets/instyle-outfits.mp4?url'
import {attachOrder} from './order.js'
import {renderPage} from './pages.js'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {scene,camera,renderer,resize,studio,showAtmosphere} from './studio.js'


const $=s=>document.querySelector(s)
const body=document.body
const theme=$('#theme')
const moon=theme.querySelector('.moon')
const sun=theme.querySelector('.sun')
let day=false,themeStart=null
let progress=scrollY/innerHeight

const small=matchMedia('(max-width: 900px), (max-aspect-ratio: 6/5), (max-height: 550px)')
const motionQuery=matchMedia('(prefers-reduced-motion: reduce)')
let reduced=motionQuery.matches
motionQuery.addEventListener('change',()=>{
  reduced=motionQuery.matches
  if(reduced){cancelSettle();movie.pause()}
})
const status=$('output')
let dismiss
function notice(msg){
  status.textContent=msg
  clearTimeout(dismiss)
  dismiss=setTimeout(()=>status.textContent='',2600)
}
document.addEventListener('click',event=>{
  const policy=event.target.closest('[data-policy]')
  if(policy)notice(policy.textContent+' · document pending')
})
const lang=$('#lang')
function showLanguages(open){
  $('#languages').hidden=!open
  lang.setAttribute('aria-expanded',String(open))
}
lang.onclick=()=>showLanguages($('#languages').hidden)
for(const event of ['click','focusin']){
  document.addEventListener(event,e=>{
    if(!e.target.closest('.languages'))showLanguages(false)
  })
}
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!$('#languages').hidden){
    showLanguages(false)
    lang.focus({preventScroll:true})
  }
})
const menu=$('#menu')
function closeMenu(){
  body.classList.remove('open')
  menu.setAttribute('aria-expanded','false')
}
menu.onclick=()=>menu.setAttribute('aria-expanded',String(body.classList.toggle('open')))
$('#navigation').addEventListener('click',()=>{closeMenu();if(small.matches)menu.focus({preventScroll:true})})
document.addEventListener('click',e=>{
  if(!e.target.closest('#menu,#navigation'))closeMenu()
})
document.addEventListener('focusin',e=>{
  if(body.classList.contains('open')&&!e.target.closest('#menu,#navigation'))closeMenu()
})
window.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&body.classList.contains('open')){
    closeMenu()
    menu.focus({preventScroll:true})
  }
})
small.addEventListener('change',closeMenu)
const stacked=matchMedia('(max-aspect-ratio:6/5)')
const bar=$('header')
let dockY=36, inset=0, logoScale=.44
function frameHeader(){
  if(!small.matches)return
  const rect=bar.getBoundingClientRect()
  inset=rect.top
  dockY=inset+rect.height/2
  logoScale=Math.min(.44,Math.max(58,rect.width-224)/$('#logo').offsetWidth)
}
frameHeader()
window.addEventListener('resize',()=>{resize();frameHeader()})
theme.onclick=()=>{
  if(themeStart!==null)return
  themeStart=performance.now()
  theme.setAttribute('aria-busy','true')
}
const actor=new T.Group()
scene.add(actor)
let animateActor,ready=0,frames,aboutY
const feet=new T.Object3D()
feet.name='OfficeFeet'
actor.add(feet)
function resetFrames(){frames=aboutY=null}
window.addEventListener('resize',resetFrames)
document.fonts.ready.then(resetFrames)
let loading=true
import mascotUrl from './assets/yashil-mascot-v2.glb?url'
const loader=new GLTFLoader()
loader.manager=new T.LoadingManager()
loader.manager.setURLModifier(url=>{
  if(/^(blob:|data:)/.test(url))return url
  const path=new URL(url,location.href)
  const assetRoot=new URL(import.meta.env.BASE_URL+'assets/',location.origin).pathname
  if(path.origin!==location.origin||!path.pathname.startsWith(assetRoot))throw Error('Local assets only')
  return url
})
async function loadActor(){
  try{
    const {scene:model,animations}=await loader.loadAsync(mascotUrl)
    const bounds=new T.Box3().setFromObject(model,true)
    const size=bounds.getSize(new T.Vector3())
    if(!Number.isFinite(size.y)||size.y<.001||size.x>size.y*2)throw Error('Invalid dimensions')
    const scale=3.05/size.y
    const center=bounds.getCenter(new T.Vector3())
    const pivot=new T.Group()
    pivot.scale.setScalar(scale)
    // The centre of the v2 sneaker soles is at z=.05 in bind space.
    // studio() anchors the Contacts plaza to actor.position.
    pivot.position.set(-center.x*scale,-bounds.min.y*scale,-.05*scale)
    pivot.add(model)
    model.traverse(o=>{
      if(!o.isMesh)return
      o.castShadow=o.receiveShadow=true
      // Invalid exported tangents break normal mapping. Fall back to shader derivatives.
      const tangent=o.geometry.getAttribute('tangent')
      if(tangent&&(tangent.itemSize!==4||!tangent.array.every(Number.isFinite))){
        o.geometry.deleteAttribute('tangent')
      }

    })
    animateActor=direct(model,animations,camera)
    actor.add(pivot)
    $('#model').textContent=''
    ready=performance.now()/1000
    return
  }catch{notice('Could not load local GLB')}
  $('#model').textContent='Check GLB'
}
loadActor().finally(()=>{loading=false})
const smooth=T.MathUtils.smoothstep
const articles=[...document.querySelectorAll('#home h1,#home article')]
const mapFrame=$('#contacts iframe')
const contactLinks=[...document.querySelectorAll('#contacts>div')]
const media=document.querySelectorAll('#home figure')
const reel=$('#ads .reel-preview')
const clip=reel.querySelector('video')
const toggleClip=reel.querySelector('button')
function showPost(visible){
  if(visible&&!clip.hasAttribute('src')){
    clip.poster=reelPoster
    clip.muted=true
    clip.preload='auto'
    clip.src=reelSource
  }else if(!visible&&!clip.paused)clip.pause()
}
clip.onloadeddata=()=>{toggleClip.disabled=false}
clip.onerror=()=>{toggleClip.disabled=true}
toggleClip.onclick=async()=>{
  if(!clip.paused)return clip.pause()
  try{await clip.play()}catch(error){
    if(error.name!=='AbortError')toggleClip.setAttribute('aria-label','Retry video playback')
  }
}
clip.onplay=clip.onpause=()=>{
  toggleClip.setAttribute('aria-label',clip.paused?'Play preview':'Pause preview')
  toggleClip.classList.toggle('running',!clip.paused)
}
clip.ontimeupdate=()=>{
  reel.style.setProperty('--played',(clip.currentTime/clip.duration||0)*100+'%')
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)clip.pause()})
const movie=$('#film video')
let filmVisible=false
const logo=$('#logo')
const home=$('#home')
const inside=$('#inside')
let washes=[],cases=[]
let settleTimer,lastStop=0,previousY=scrollY,dragging=false
function cancelSettle(){clearTimeout(settleTimer)}
window.addEventListener('pointerdown',()=>{dragging=true;cancelSettle()})
for(const event of ['pointerup','pointercancel','blur']){
  window.addEventListener(event,()=>{dragging=false})
}
window.addEventListener('wheel',cancelSettle,{passive:true})
window.addEventListener('keydown',cancelSettle)
// Let touch, keyboard and wheel scroll natively. Settle only after input pauses.
window.addEventListener('scroll',()=>{
  clearTimeout(settleTimer)
  const y=scrollY
  const direction=Math.sign(y-previousY)
  previousY=y
  if(reduced)return
  if(!internal){
    // Never pull back from a scene the visitor has just left.
    if(dragging)return
    const height=home.firstElementChild.offsetHeight
    const target=Math.round(y/height)*height
    const distance=(target-y)*direction
    if(distance>2&&distance<height*.18&&target>=0&&target<home.offsetHeight){
      settleTimer=setTimeout(()=>{
        if(!internal&&scrollY===y)scrollTo({top:target,behavior:'smooth'})
      },210)
    }
    return
  }
  if(!cases.length||small.matches)return
  const exact=cases.findIndex(node=>Math.abs(node.offsetTop-y)<2)
  if(exact>=0){lastStop=exact;return}
  settleTimer=setTimeout(()=>{
    const origin=cases[lastStop]
    if(!origin||cases.some(node=>node.offsetHeight>innerHeight+3))return
    const dy=scrollY-origin.offsetTop
    const step=Math.abs(dy)>Math.min(70,innerHeight*.1)?Math.sign(dy):0
    const target=cases[lastStop+step]||origin
    scrollTo({top:target.offsetTop,behavior:'smooth'})
  },155)
},{passive:true})
let lastFadeY=-1,lastPaint=-Infinity,lastY=-1
let internal=false
let aboutOpen=false
let orderOpen=false
history.scrollRestoration='manual'
function showRoute(restore){
  if(location.hash==='#about')history.replaceState(history.state,'','#/about')
  const hash=location.hash
  const content=renderPage(hash)
  internal=!!content
  aboutOpen=hash==='#/about'
  body.classList.toggle('about-page',aboutOpen)
  orderOpen=hash==='#/order'
  body.classList.toggle('ordering',orderOpen)
  $('#order').hidden=orderOpen
  body.classList.toggle('internal',internal)
  closeMenu()

  lastPaint=-Infinity
  frameHeader()
  resetFrames()
  home.hidden=internal
  inside.hidden=!internal
  clearTimeout(settleTimer)
  inside.innerHTML=content
  washes=[...inside.querySelectorAll('.wash')]
  if(!washes.length)body.style.removeProperty('--nav-tone')
  if(washes.length){
    const tones=washes.map(({style})=>
      'color-mix(in oklab,'+style.getPropertyValue('--c0')+','+style.getPropertyValue('--c2')+' var(--day))')
    body.style.setProperty('--nav-tone',tones.reduce((base,tone,i)=>
      'color-mix(in srgb,'+base+','+tone+' var(--scene-'+i+',0%))'))
  }
  cases=[...inside.querySelectorAll('.case')]
  body.classList.toggle('showcase',!!washes.length)
  body.classList.toggle('portfolio',!!cases.length)
  lastStop=0
  showAtmosphere(!washes.length,!internal||orderOpen||aboutOpen)
  if(orderOpen){
    attachOrder(inside.querySelector('form'))
  }
  document.title=internal?'YASHIL — '+inside.querySelector('h1').textContent:'YASHIL — Creative studio'
  let target=restore
  if(!internal){
    const section=[...home.children].find(n=>'#'+n.id===hash)||home.firstElementChild
    target??=section.offsetTop
    progress=target/home.firstElementChild.offsetHeight
  }else{
    showPost(false)
    movie.pause()
    filmVisible=false
    inside.focus({preventScroll:true})
  }
  scrollTo({top:target??0,behavior:'instant'})
  const stop=cases.findIndex(node=>Math.abs(node.offsetTop-scrollY)<2)
  if(stop>=0)lastStop=stop

}
function go(hash){
  history.replaceState({...history.state,y:scrollY},'')
  history.pushState({},'',hash)
  showRoute()
}
document.addEventListener('click',event=>{
  const link=event.target.closest('a[href^="#"]')
  if(!link||event.defaultPrevented||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return
  event.preventDefault()
  const hash=link.hash
  if(!internal&&!hash.startsWith('#/')){
    const section=document.getElementById(hash.slice(1))
    history.replaceState({...history.state,y:scrollY},'')
    // Until the initial media load completes, WebKit can pin a deep-linked
    // document to its original anchor. Replace that native anchor as well.
    if(small.matches&&document.readyState!=='complete'&&location.hash&&location.hash!==hash){
      location.hash=hash
      return
    }
    history.pushState({},'',hash)
    // WebKit can restore a pending fragment after the menu click, before paint.
    const move=()=>{
      if(!internal&&location.hash===hash)window.scrollTo({top:section.offsetTop,behavior:reduced?'instant':'smooth'})
    }
    if(small.matches&&document.readyState!=='complete')requestAnimationFrame(move)
    else move()
    return
  }
  go(hash)
})
window.addEventListener('popstate',()=>showRoute(history.state?.y))
showRoute()

const clock=new T.Timer()
clock.connect(document)
function reveal(node,alpha){
  node.style.opacity=alpha
  node.inert=alpha<.5
  node.style.visibility=alpha<.01?'hidden':'visible'
}
function tick(ms){
  // Paint scroll and theme transitions immediately. Idle phones need fewer frames.
  if(small.matches&&themeStart===null&&scrollY===lastY){
    const idle=(internal&&!aboutOpen&&!orderOpen)||reduced
    if(ms-lastPaint<(idle?80:32))return
  }
  lastPaint=ms
  lastY=scrollY
  clock.update(ms)
  const dt=Math.min(.1,clock.getDelta())
  const time=ms/1000
  const amount=internal?0:T.MathUtils.clamp(scrollY/home.firstElementChild.offsetHeight,0,home.childElementCount-1)
  // Native input is always authoritative. Two short holds let each layout settle.
  progress=reduced?amount:T.MathUtils.damp(progress,amount,13,dt)
  const dock=smooth(progress,.015,.9)
  const swap=smooth(progress,1.1,1.97)
  const ads=smooth(progress,2.1,2.94)
  const ai=smooth(progress,3.1,3.94)
  const contacts=smooth(progress,4.1,4.95)
  const track=dock+swap+ads+ai+contacts
  const shift=dock-2*swap+2*ads-2*ai+contacts
  const lift=reduced?0:Math.sin(Math.PI*dock)**2
  const mobile=stacked.matches
  const phone=mobile&&innerWidth<=620
  const pocket=phone&&!internal?placePhone(frames??=phoneFrames(),track):null
  actor.visible=!phone||(internal?(aboutOpen||orderOpen):pocket.scale>.005)
  const offset=mobile ? .296 : .292
  const centerX=.5+offset*shift+.024*lift-(mobile?offset*contacts:0)
  const centerY=mobile?.465-.145*dock-.023*lift+inset*.46/innerHeight:.505+.005*dock-.078*lift
  const elapsed=themeStart===null?0:Math.max(0,ms-themeStart)
  const duration=reduced?180:2100
  const cycle=smooth(elapsed,0,duration)
  const light=day?1-cycle:cycle
  if(cycle===1){
    day=!day
    themeStart=null
    theme.removeAttribute('aria-busy')
    theme.setAttribute('aria-label',day?'Switch to night':'Switch to daylight')
  }
  if(elapsed>0||cycle===1){
    const icon=smooth(light,.15,.85)
    moon.style.opacity=1-icon
    sun.style.opacity=icon
    if(!reduced){
      moon.style.transform='rotate('+(-32*icon)+'deg) scale('+(1-.24*icon)+')'
      sun.style.transform='rotate('+((icon-1)*32)+'deg) scale('+(.76+.24*icon)+')'
    }
    const ink=smooth(light,.23,.74)
    body.style.setProperty('--day',ink*100+'%')
    // Match the atmosphere's linear time coordinate, including on the return trip.
    const sky=smooth(light,.12,.88)
    // A single dark contour carries the glyph silhouette while its fill crosses
    // the sky luminance. No polarity switch or clipping across individual letters.
    const homeInk=smooth(sky,.33,.82)
    const dusk=smooth(sky,.2,.47)*(1-smooth(sky,.65,.85))
    body.style.setProperty('--home-sky',sky*100+'%')
    body.style.setProperty('--home-ink',homeInk*100+'%')
    body.style.setProperty('--keyline',dusk*1.95+'px')
    body.style.setProperty('--halo',dusk)
    if(washes.length){
      const edge=smooth(light,.31,.45)*(1-smooth(light,.55,.69))
      body.style.setProperty('--edge',edge+'px')
      body.style.setProperty('--outline',light<.49?'#000':'#fff')
    }
    body.style.setProperty('--surface',light>.49?'#fafafa':'#151515')
    body.style.setProperty('--twilight',String(1.95*ink*(1-ink)))
  }
  if(internal){
    if(small.matches&&scrollY!==lastFadeY){
      lastFadeY=scrollY
      bar.style.setProperty('--reading',smooth(scrollY,0,32))
    }
    const fraction=orderOpen?(small.matches?Math.min(.24,camera.aspect*.42):Math.min(.86,camera.aspect*.49)):
      (small.matches?Math.min(.21,camera.aspect*.31):.36)
    actor.scale.setScalar(fraction)
    actor.rotation.set(0,orderOpen ? (small.matches ? -.08 : .46) : -.45,0)
    const centerY=small.matches
      ? Math.max(.15,(dockY+58)/innerHeight+fraction*.16)-scrollY/innerHeight
      : orderOpen ? .635+Math.min(.04,Math.max(0,camera.aspect-1.75)*.08) : .5
    let innerX=small.matches?.86:orderOpen?.195:.905
    let framedY=centerY
    if(washes.length){
      body.classList.toggle('paper-ink',light>.49)
      if(cases.length){
        // Crossfade the full viewport behind the content, independent of wheel speed.
        washes.forEach((wash,i)=>{
          if(!i)return
          const mix=smooth(scrollY,cases[i-1].offsetTop+cases[i-1].offsetHeight*.18,cases[i].offsetTop-cases[i-1].offsetHeight*.18)
          wash.style.opacity=mix
          body.style.setProperty('--scene-'+i,mix*100+'%')
        })
        actor.scale.setScalar(Math.min(.27,camera.aspect*.32))
        const slot=small.matches?(innerWidth>620?.79:.83):.805
        const current=cases.find(node=>node.offsetTop+slot*innerHeight>scrollY-innerHeight*.12)||cases.at(-1)
        framedY=slot+(current.offsetTop-scrollY)/innerHeight
        innerX=small.matches?.865:.896
      }else{
        actor.scale.setScalar(Math.min(.26,camera.aspect*.3))
        framedY=Math.max(small.matches?Math.min(.5,165/innerHeight):.33,.22)-scrollY/innerHeight
      }
    }
    if(aboutOpen){
      // Original landing scene at progress 5, after the AI transition.
      actor.scale.setScalar(mobile?Math.min(.43,camera.aspect*.63):Math.min(1.12,camera.aspect*.625)*.875)
      actor.rotation.set(0,reduced?0:.025*Math.sin(time*.7),0)
      if(phone){
        aboutY??=inside.querySelector('article').offsetTop+inside.querySelector('h1').offsetHeight*.42
        actor.scale.setScalar(Math.min(.172,camera.aspect*.38))
      }
      studio({home:true,progress:5,light,actor,centerX:phone?.85:mobile?.196:.5,
        centerY:phone?aboutY/innerHeight:mobile?.32+inset*.46/innerHeight:.51,lift:0})
    }else{
      if(phone&&orderOpen){
        actor.scale.setScalar(Math.min(.186,camera.aspect*.43))
        framedY=(dockY+85-scrollY)/innerHeight
        actor.visible=framedY>0
      }
      studio({progress:1,light,actor,centerX:innerX,centerY:framedY,lift:0})
    }
    animateActor?.({dt,track,route:aboutOpen?'about':orderOpen?'order':'portfolio',reduced,visible:actor.visible})
    logo.style.transform='translateY(calc('+(small.matches?dockY:T.MathUtils.clamp(innerHeight*.06,40,57))+'px - 50%)) scale('+(small.matches?logoScale:.36)+')'
    if(small.matches)logo.toggleAttribute('data-docked',true)
    reveal(logo,1)
    renderer.render(scene,camera)
    return
  }
  const enter=amount>.015||reduced?1:loading?0:smooth(time-ready,.18,.84)
  actor.rotation.y=-shift*.46+.27*lift+(reduced?0:.025*Math.sin(time*.7))
  actor.rotation.z=-.095*lift
  const revealScale=reduced||amount>.01?1:.94+.06*smooth(time-ready,0,.5)
  // Make room for the wide film while keeping portrait artwork beside the actor.
  const portraitScale=Math.min(.45,camera.aspect*(.7-.07*(swap-ads)))
  const scale=mobile?T.MathUtils.lerp(Math.min(.67,camera.aspect*1.36),portraitScale,dock):
    Math.min(1.12,camera.aspect*.625)*(1-.125*dock-.08*swap+.055*ads-.055*ai+.08*contacts)
  actor.scale.setScalar(revealScale*(pocket?.scale??scale))
  studio({home:true,progress:track,light,actor,centerX:pocket?.x??centerX,centerY:pocket?.y??centerY,lift})
  animateActor?.({dt,track,reduced,visible:actor.visible})
  const logoProgress=smooth(dock,0,.74)
  const top=phone?innerHeight*.26:mobile?Math.max(innerHeight*.17,dockY+55):innerHeight*.5
  const resting=small.matches?dockY:T.MathUtils.clamp(innerHeight*.06,40,57)
  logo.style.transform='translateY(calc('+(top*(1-logoProgress))+'px + '+resting*logoProgress+'px - 50%)) scale('+(1-(small.matches?1-logoScale:.64)*logoProgress)+')'
  if(small.matches)logo.toggleAttribute('data-docked',logoProgress>.98)
  reveal(logo,enter)
  const introExit=smooth(dock,0,.205)
  const smmEntry=smooth(dock,.29,.61)
  const smmExit=smooth(swap,.08,.51)
  const filmEntry=smooth(swap,.49,.93)
  const arrive=t=>smooth(t,.46,.88)
  const leave=t=>1-smooth(t,.06,.47)
  const alphas=[enter*(1-introExit),smmEntry*(1-smmExit),filmEntry*leave(ads),
    arrive(ads)*leave(ai),arrive(ai)*leave(contacts),arrive(contacts)]
  const transforms=[introExit*2.7,-(1-smmEntry)*5-smmExit*3,(1-filmEntry)*3,
    -4*(1-ads),4*(1-ai),-3*(1-contacts)]
  if(contacts>.2&&!mapFrame.hasAttribute('src'))mapFrame.src=mapFrame.dataset.src
  contactLinks.forEach(link=>reveal(link,alphas.at(-1)))
  articles.forEach((node,i)=>{
    reveal(node,alphas[i])
    node.style.translate=reduced?'none':transforms[i]+'vw '+(i===1?6*(1-smmEntry):0)+'vh'
  })
  // The poster swings forward from below the logo as the mascot rises.
  const poster=smooth(dock,.29,.97)*(1-smooth(swap,0,.34))
  const video=smooth(swap,.72,1)*(1-smooth(ads,0,.26))
  const portions=[poster,video,smooth(ads,.68,1)*(1-smooth(ai,0,.28)),
    smooth(ai,.72,1)*(1-smooth(contacts,.05,.38))]
  media.forEach((slot,i)=>{
    const portion=portions[i]
    reveal(slot,smooth(portion,0,.55))
    const distance=reduced?0:(1-portion)*(mobile?.48:1)
    if(i===0||i===2){
      slot.style.transform='perspective(1000px) translate3d('+(-10*distance)+'vw,'+
        (18*distance)+'vh,'+(-310*distance)+'px) rotateX('+(37*distance)+
        'deg) rotateY('+(-17*distance)+'deg) rotateZ('+(-9*distance)+'deg)'
    }else{
      // The film descends from the far side of the camera as the mascot moves left.
      slot.style.transform='perspective(1150px) translate3d('+(10*distance)+'vw,'+
        (-17*distance)+'vh,'+(-490*distance)+'px) rotateY('+(36*distance)+
        'deg) rotateX('+(-15*distance)+'deg) rotateZ('+(6*distance)+'deg)'
    }
  })
  showPost(portions[2]>.55)
  if(filmVisible!==(video>.65)){
    filmVisible=video>.65
    if(filmVisible&&!reduced)movie.play().catch(()=>{})
    else movie.pause()
  }
  renderer.render(scene,camera)
}
renderer.setAnimationLoop(tick)
