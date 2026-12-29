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
  renderer.setPixelRatio(Math.min(1.35,devicePixelRatio))
  renderer.setSize(innerWidth,innerHeight,false)
}
resize()
// A single full-viewport atmospheric pass. Light pools follow the same
// projected subject position and day phase as the character's key and rim.
// Local review only. No query parameter keeps the existing atmosphere.
const proof=new URLSearchParams(location.search).get('proof')
const atmosphere=new T.ShaderMaterial({
  depthWrite:false,depthTest:false,
  uniforms:{proof:{value:proof==='cool'?1:proof==='graphite'?2:0},focus:{value:new T.Vector2()},daylight:{value:0},travel:{value:0},aspect:{value:1}},
  vertexShader:`
    varying vec2 coord;
    void main(){coord=uv; gl_Position=vec4(position.xy,1.,1.);}
  `,
  fragmentShader:`
    varying vec2 coord;
    uniform vec2 focus;
    uniform float proof,daylight,travel,aspect;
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
      if(proof>0.){
        bool cool=proof<1.5;
        vec3 base=mix(cool?vec3(16,23,34):vec3(20,21,24),cool?vec3(238,244,250):vec3(244,244,245),daylight);
        vec3 mid=mix(cool?vec3(38,55,76):vec3(50,53,60),cool?vec3(211,229,244):vec3(225,226,229),daylight);
        vec3 spot=mix(cool?vec3(75,97,124):vec3(89,94,105),cool?vec3(159,186,214):vec3(178,182,190),daylight);
        color=mix(mix(base,mid,clamp(haze+.52*bounce,0.,1.)),spot,clamp(bloom+.37*mist,0.,1.))/255.;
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
export function showAtmosphere(visible){air.visible=visible}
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
const amber=new T.Color(0xffdeac),neutral=new T.Color(0xfff6e8)
export function studio({progress,light,actor,centerX,centerY,lift}){
  camera.position.set(.22*Math.sin(progress*2),1.68+.21*progress,8-.21*Math.sin(progress*1.57)-.36*lift)
  camera.lookAt(0,1.56,0)
  camera.updateMatrixWorld()
  // Project the same viewport grid used by the text and media onto the bust's plane.
  anchor.set(centerX*2-1,1-centerY*2,0).unproject(camera).sub(camera.position)
  const depth=.44*lift
  anchor.multiplyScalar((depth-camera.position.z)/anchor.z).add(camera.position)
  actor.position.set(anchor.x,anchor.y-1.525*actor.scale.y,depth)
  const blend=T.MathUtils.smoothstep(light,.12,.88)
  const sky=atmosphere.uniforms
  sky.focus.value.set(centerX,1-centerY)
  sky.aspect.value=camera.aspect
  sky.daylight.value=blend
  sky.travel.value=Math.min(progress,1)
  rim.color.setRGB(.90+.07*blend,1,.69+.16*blend)
  rim.position.x=anchor.x+2.25
  hemi.color.setRGB(.91+.06*blend,.96,.96)
  rim.target.position.x=anchor.x
  const twilight=4*light*(1-light)
  key.position.set(1.95-4.1*light,3.8-1.6*twilight,3.1)
  key.target.position.set(anchor.x,1.52,0)
  key.color.lerpColors(neutral,amber,twilight)
  key.intensity=(2.05+light*.51)*(1-.7*twilight)
  hemi.intensity=.39+light*.65+.16*twilight
  scene.environmentIntensity=.22+light*.18
  rim.intensity=108-light*45
}




