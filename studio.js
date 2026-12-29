import {contactCity} from './contacts-city.js'
import * as T from 'three'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'

export const scene = new T.Scene()
export const camera = new T.PerspectiveCamera(36,1,.05,60)
export const renderer = new T.WebGLRenderer({canvas:document.querySelector('canvas'),antialias:true,alpha:true})
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFShadowMap
renderer.toneMapping=T.ACESFilmicToneMapping
const pmrem=new T.PMREMGenerator(renderer)
const room=new RoomEnvironment()
scene.environment=pmrem.fromScene(room,.05).texture
scene.environmentIntensity=.27
room.dispose()
pmrem.dispose()
scene.add(camera)
export function resize(){
  camera.aspect=innerWidth/innerHeight
  camera.updateProjectionMatrix()
  renderer.setPixelRatio(Math.min(matchMedia('(pointer:coarse)').matches?1.2:1.35,devicePixelRatio))
  renderer.setSize(innerWidth,innerHeight,false)
}
resize()
// A single full-viewport atmospheric pass. Light pools follow the same
// projected subject position and day phase as the character's key and rim.
// The homepage alone uses the graphite palette. Internal routes retain their own background.
const atmosphere=new T.ShaderMaterial({
  depthWrite:false,depthTest:false,
  uniforms:{homepage:{value:1},focus:{value:new T.Vector2()},daylight:{value:0},travel:{value:0},aspect:{value:1}},
  vertexShader:`
    varying vec2 coord;
    void main(){coord=uv; gl_Position=vec4(position.xy,1.,1.);}
  `,
  fragmentShader:`
    varying vec2 coord;
    uniform vec2 focus;
    uniform float homepage,daylight,travel,aspect;
    float pool(vec2 p,vec2 origin,vec2 spread,float tilt){
      vec2 d=p-origin;
      d.x+=tilt*d.y;
      d/=spread;
      return exp(-dot(d,d));
    }
    void main(){
      vec2 p=coord;
      float t=travel;
      vec2 q=vec2((p.x-focus.x)*aspect,p.y-focus.y);
      float breeze=sin(5.*p.y+3.*p.x+t)*.054;
      q.x+=breeze;
      float haze=pool(p,vec2(.31+.33*t,.77),vec2(.39,.41),-.56);
      float bloom=pool(q,vec2(.09,.07),vec2(.34,.45),-.54);
      float bounce=pool(q,vec2(-.18,-.21),vec2(.56,.19),-.85);
      float mist=pool(q,vec2(-.28,.22),vec2(.37,.17),-.97);
      float shade=pool(p,vec2(.10,.24),vec2(.49,.26),.65);
      vec3 dark=vec3(.045,.047,.049)+vec3(.139,.146,.155)*haze;
      dark+=vec3(.258,.275,.196)*bloom+vec3(.153,.146,.123)*bounce;
      dark+=vec3(.113,.119,.110)*mist;
      dark*=1.-.38*shade;
      vec3 pale=vec3(.949,.945,.926)-vec3(.201,.194,.177)*haze;
      pale+=vec3(.130,.149,.063)*bloom+vec3(.022,.015,-.021)*bounce;
      pale+=vec3(.151,.151,.152)*mist;
      pale-=vec3(.122,.120,.115)*shade;
      pale-=vec3(.247,.246,.243)*pool(p,vec2(.13,.5),vec2(.25,.23),-.32)*(1.-t);
      vec3 color=mix(dark,pale,daylight);
      color+=vec3(.041,.045,.009)*sin(3.14159*daylight)*bloom;
      if(homepage>0.){
        vec3 base=mix(vec3(12.),vec3(244,244,245),daylight);
        vec3 mid=mix(vec3(32.),vec3(225,226,229),daylight);
        vec3 spot=mix(vec3(64.),vec3(178,182,190),daylight);
        color=mix(mix(base,mid,clamp(haze+.52*bounce,0.,1.)),spot,clamp(bloom+.37*mist,0.,1.))/255.;
        // The same brief sunset envelope drives the rim in linear light.
        float sunset=pow(4.*daylight*(1.-daylight),2.);
        color+=vec3(.135,.012,-.094)*sunset*(.42+.38*bloom+.2*haze);
      }
      // Sub-LSB dither prevents contouring across the long color falloff.
      color+=(fract(dot(gl_FragCoord.xy,vec2(.75487766,.56984029)))-.5)/255.;
      gl_FragColor=vec4(color,1.);
    }`
})
const air=new T.Mesh(new T.PlaneGeometry(2,2),atmosphere)
air.frustumCulled=false
air.renderOrder=-100
scene.add(air)

// Normalized screen position (from top), signed size, angle and depth.
// Positive sizes are strokes, negative sizes are rings, zero is a point.
const marks=[
  [.021,.34,0,0,.42],[.052,.294,13,-22,.68],[.098,.259,0,0,.9],
  [.124,.194,-6,0,.48],[.152,.218,0,0,.35],[.24,.146,7,-34,.48],
  [.313,.23,0,0,.56],[.426,.154,0,0,.32],[.604,.215,17,-34,.52],
  [.634,.197,0,0,.84],[.72,.265,0,0,.44],[.82,.19,-4,0,.61],
  [.94,.28,10,-55,.76],[.962,.243,0,0,.47],[.982,.48,0,0,.58],
  [.898,.643,0,0,.62],[.929,.614,21,-24,.72],[.954,.621,0,0,.33],
  [.837,.706,-8,0,.5],[.797,.767,0,0,.93],[.747,.783,7,-16,.46],
  [.673,.86,0,0,.5],[.533,.91,12,-26,.46],[.383,.829,0,0,.64],
  [.255,.76,0,0,.3],[.204,.816,18,-41,.67],[.13,.862,0,0,.87],
  [.104,.866,6,-21,.6],[.067,.803,-4,0,.58],[.031,.654,0,0,.42]
]
const planes=new T.InstancedBufferGeometry()
const unit=new T.PlaneGeometry(1,1)
planes.setIndex(unit.index)
planes.setAttribute('position',unit.attributes.position)
planes.instanceCount=marks.length
planes.setAttribute('placement',new T.InstancedBufferAttribute(new Float32Array(marks.flatMap(m=>m.slice(0,4))),4))
planes.setAttribute('layer',new T.InstancedBufferAttribute(new Float32Array(marks.map(m=>m[4])),1))
// Paired paths in screen space: bearing, signed travel, bend. Neighbours
// meet on one side of the arc and fan out on the next scroll transition.
const paths=[
  [28,23,11],[-22,36,-9],[-22,-31,8],[66,21,-14],[66,-15,6],
  [18,34,11],[18,-28,-14],[104,21,13],[-29,24,7],[-29,-16,9],
  [146,37,-12],[21,-21,16],[-52,22,-7],[-52,-17,9],[80,28,8],
  [-21,22,10],[-21,-19,-6],[135,18,8],[46,-31,16],[165,38,12],
  [-15,30,-12],[83,-22,13],[25,32,-14],[148,30,9],[51,26,-8],
  [-41,-38,11],[-9,-17,8],[-9,15,-9],[64,23,-14],[13,21,13]
]
planes.setAttribute('pathData',new T.InstancedBufferAttribute(new Float32Array(paths.flat()),3))
const flecks=new T.Mesh(planes,new T.ShaderMaterial({
  transparent:false,blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,
  blendSrcAlpha:T.OneFactor,blendDstAlpha:T.OneMinusSrcAlphaFactor,
  depthTest:false,depthWrite:false,
  uniforms:{phase:{value:0},day:atmosphere.uniforms.daylight,ratio:atmosphere.uniforms.aspect},
  vertexShader:`
    attribute vec4 placement;
    attribute float layer;
    attribute vec3 pathData;
    uniform float phase,ratio;
    varying vec2 uvMark;
    varying float size,opacity;
    void main(){
      float leg=floor(phase);
      float delay=.19*(1.-layer);
      float t=smoothstep(delay,.77+delay,fract(phase));
      float pulse=4.*t*(1.-t);
      float start=sin(leg*1.5707963);
      float stepDir=sin((leg+1.)*1.5707963)-start;
      float bearing=radians(pathData.x);
      vec2 axis=vec2(cos(bearing),sin(bearing));
      vec2 normal=vec2(-axis.y,axis.x);
      float bend=pathData.z*cos(leg*2.15);
      vec2 drift=axis*pathData.y*(start+stepDir*t)+normal*bend*pulse;
      drift*=mix(.52,1.,smoothstep(.42,1.3,ratio))*(.55+.6*layer);

      // Only longer strokes stretch. Their angle follows the curve tangent.
      float ray=step(10.,placement.z)*pulse*pulse;
      float tangent=bearing+atan(4.*bend*(1.-2.*t)/(pathData.y*stepDir));
      float rest=radians(placement.w)+.48*(start+stepDir*t);
      float a=mix(rest,tangent,ray);
      size=placement.z+ray*23.;
      float r=size<0.?-size:1.+layer;
      vec2 extent=vec2(max(size,r)+2.,r+2.);
      uvMark=position.xy*vec2(2.,-2.)*extent;

      vec2 local=mat2(cos(a),sin(a),-sin(a),cos(a))*uvMark;

      vec2 xy=placement.xy+(local+drift)*vec2(1./ratio,1.)/820.;
      opacity=(.09+.22*layer+.045*ray)*mix(.48,1.,smoothstep(.45,1.15,ratio));
      gl_Position=vec4(xy*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
    }`,
  fragmentShader:`
    uniform float day;
    varying vec2 uvMark;
    varying float size,opacity;
    void main(){
      vec2 q=uvMark;
      q.x-=clamp(q.x,0.-max(size,0.),max(size,0.));
      float dist=size<0.?abs(length(q)+size):length(q);
      float aa=max(.35,.6*fwidth(dist));
      float radius=size==0.?1.65:.69;
      float taper=1.-.78*smoothstep(21.,43.,abs(uvMark.x));
      float alpha=opacity*taper*(1.-smoothstep(radius-aa,radius+aa,dist));
      gl_FragColor=vec4(vec3(1.-day),alpha*(1.-.24*day));
    }`
}))
flecks.frustumCulled=false
flecks.renderOrder=-99
flecks.visible=false
scene.add(flecks)
export function showAtmosphere(visible,homepage){
  air.visible=visible
  atmosphere.uniforms.homepage.value=homepage?1:0
}
const hemi=new T.HemisphereLight(0xfffdf4,0x948878,.48)
const key=new T.DirectionalLight(0xfff5df,2.4)
key.castShadow=true
key.shadow.mapSize.set(1024,1024)
Object.assign(key.shadow.camera,{left:-7,right:7,bottom:-6,top:7,near:.2,far:34})
key.shadow.normalBias=.018
key.shadow.bias=-.00015
key.shadow.radius=4
const rim=new T.SpotLight(0xf2ffe2,95,16,.68,.65)
rim.position.set(-2,6,-3)
rim.target.position.set(0,1,0)
scene.add(hemi,key,key.target,rim,rim.target)
const anchor=new T.Vector3()
const projectedKey=new T.Vector3()
const mediaStyle=document.querySelector('#home').style
function lightMedia(daylight,keyPower){
  // Screen Y runs down. Cast away from the projected key, highlight toward it.
  const source=projectedKey.copy(key.position).project(camera)
  const x=source.x*camera.aspect,y=source.y
  const reach=Math.min(34,innerWidth*.022,innerHeight*.043)
  const spread=reach*(.94+.14*daylight)/Math.hypot(x,y,.18)
  // Reserve the deep dusk dip for the 3D key. Keep the plane shadow readable.
  const strength=(.9*keyPower+.1*key.intensity)/2.56
  const sunset=(4*daylight*(1-daylight))**2
  mediaStyle.setProperty('--cast',(-x*spread).toFixed(2)+'px '+(y*spread).toFixed(2)+'px')
  mediaStyle.setProperty('--softness',(4.3-.65*sunset).toFixed(3)+'vmin')
  mediaStyle.setProperty('--shade',(strength*(.72-.37*daylight)).toFixed(3))
  mediaStyle.setProperty('--bearing',Math.atan2(x,y).toFixed(3)+'rad')
  mediaStyle.setProperty('--glint',key.color.getStyle())
  mediaStyle.setProperty('--shine',(.34+.37*strength+.14*sunset).toFixed(3))
}

const amber=new T.Color(0xffdeac),neutral=new T.Color(0xfff6e8)
const drawCity=contactCity(scene,camera,renderer)
const stillEdges=matchMedia("(prefers-reduced-motion: reduce)")
export function studio({home=false,progress,light,actor,centerX,centerY,lift}){
  camera.position.set(.22*Math.sin(progress*2),1.68+.21*progress,8-.21*Math.sin(progress*1.57)-.36*lift)
  camera.lookAt(0,1.56,0)
  camera.updateMatrixWorld()
  // About also uses progress 5. Only the public home timeline owns the city.
  const arrival=home&&!document.body.classList.contains('internal')?progress-4:0
  const framing=T.MathUtils.smoothstep(arrival,.33,.92)
  const portrait=camera.aspect<=1.2
  if(framing){
    centerX=T.MathUtils.lerp(centerX,.5,framing)
    centerY=T.MathUtils.lerp(centerY,portrait?.272:.415,framing)
    const target=portrait?Math.min(.33,camera.aspect*.72):.54
    actor.visible=true
    actor.scale.setScalar(T.MathUtils.lerp(actor.scale.y,target,framing))
  }
  // Project the same viewport grid used by the text and media onto the bust's plane.
  anchor.set(centerX*2-1,1-centerY*2,0).unproject(camera).sub(camera.position)
  const depth=.44*lift
  anchor.multiplyScalar((depth-camera.position.z)/anchor.z).add(camera.position)
  actor.position.set(anchor.x,anchor.y-1.525*actor.scale.y,depth)
  const blend=T.MathUtils.smoothstep(light,.12,.88)
  const assembly=stillEdges.matches?Number(arrival>.52):T.MathUtils.clamp((arrival-.32)/.64,0,1)
  drawCity(assembly,blend,actor)
  const sky=atmosphere.uniforms
  flecks.visible=home&&air.visible&&assembly<.5
  flecks.material.uniforms.phase.value=stillEdges.matches?0:progress
  sky.focus.value.set(centerX,1-centerY)
  sky.aspect.value=camera.aspect
  sky.daylight.value=blend
  sky.travel.value=Math.min(progress,1)
  rim.color.setRGB(.90+.07*blend,1,.69+.16*blend)
  if(sky.homepage.value){
    const sunset=(4*blend*(1-blend))**2
    rim.color.setRGB(1-.03*blend,1-.21*sunset,1-.15*blend-.36*sunset)
  }
  rim.position.x=anchor.x+2.25
  hemi.color.setRGB(.91+.06*blend,.96,.96)
  rim.target.position.x=anchor.x
  const twilight=4*light*(1-light)
  key.position.set(1.95-4.1*light,3.8-1.6*twilight,3.1)
  key.target.position.set(anchor.x,1.52,0)
  key.color.lerpColors(neutral,amber,twilight)
  const keyPower=2.05+light*.51
  key.intensity=keyPower*(1-.7*twilight)
  if(sky.homepage.value)lightMedia(light,keyPower)
  hemi.intensity=.39+light*.65+.16*twilight
  scene.environmentIntensity=.22+light*.18
  rim.intensity=108-light*45
}




