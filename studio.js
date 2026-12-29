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
// The homepage alone uses the graphite palette. Internal routes retain their own background.
const atmosphere=new T.ShaderMaterial({
  depthWrite:false,depthTest:false,
  uniforms:{edgePhase:{value:-1},homepage:{value:1},focus:{value:new T.Vector2()},daylight:{value:0},travel:{value:0},aspect:{value:1}},
  vertexShader:`
    varying vec2 coord;
    void main(){coord=uv; gl_Position=vec4(position.xy,1.,1.);}
  `,
  fragmentShader:`
    varying vec2 coord;
    uniform vec2 focus;
    uniform float edgePhase,homepage,daylight,travel,aspect;
    // Round dots and tapered groups of short strokes, in viewport-height units.
    float mark(vec2 d,float halfLength,float radius,float aa){
      d.x-=clamp(d.x,-halfLength,halfLength);
      return 1.-smoothstep(radius-aa,radius+aa,length(d));
    }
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
        if(edgePhase>=0.){
          bool left=p.x<.5;
          float drift=sin(edgePhase*.85);
          vec2 anchor=left?vec2(.078,.223+.022*drift):vec2(.935,.705-.032*drift);
          vec2 d=(p-anchor)*vec2(aspect,1.);
          float aa=.72*fwidth(d.y);
          float weight=mix(.48,1.,smoothstep(.55,1.35,aspect));
          float gain=mix(1.,-.74,daylight)*weight;
          // Four asymmetric accents, well outside the central lettering.
          bool upper=p.y>.5;
          vec2 extra=left?(upper?vec2(.204,.788):vec2(.385,.135)):
                          (upper?vec2(.662,.842):vec2(.838,.254));
          vec2 q=(p-extra)*vec2(aspect,1.);
          q.y+=.014*drift*(left?1.:-1.);
          if(abs(q.x)<.13 && abs(q.y)<.085){
            q=upper?mat2(.8,.6,-.6,.8)*q:mat2(.94,-.342,.342,.94)*q;
            if(!left)q.x=-q.x;
            float bits=mark(q,.014,.001,aa)+.82*mark(q-vec2(.036,.012),0.,.0026,aa)
                       +.68*mark(q+vec2(.059,.021),0.,.0019,aa);
            if(left==upper){
              float arc=abs(length(q-vec2(-.024,.027))-.011);
              bits+=.62*(1.-smoothstep(.0008-aa,.0008+aa,arc))*smoothstep(.021,.034,q.y);
              bits+=.5*mark(q-vec2(.078,-.01),.006,.0009,aa);
            }else{
              bits+=.58*mark(q-vec2(.017,-.008),.006,.0008,aa)
                    +.76*mark(q+vec2(.033,-.027),0.,.0024,aa);
            }
            color+=vec3(.31*gain*bits);
          }
          if(abs(d.x)<.28 && abs(d.y)<.22){
            vec2 u=mat2(.866,-.5,.5,.866)*d;
            float veil=pool(u,vec2(0.),vec2(.126,.057),0.);
            color+=vec3(.059*gain*veil*(.75+.25*haze));
            if(abs(u.x)<.15 && abs(u.y)<.09){
              float dust=left?
                mark(u-vec2(-.071,.024),0.,.002,aa)+
                .65*mark(u-vec2(.052,-.026),0.,.0016,aa)+
                .45*mark(u-vec2(.109,.041),0.,.0023,aa)+
                .72*mark(u,.024,.00068,aa)+
                .4*mark(u-vec2(-.048,-.013),.008,.00075,aa):
                mark(u-vec2(.034,.009),0.,.0022,aa)+
                .52*mark(u-vec2(-.081,-.034),0.,.0017,aa)+
                .68*mark(u-vec2(-.098,.023),0.,.0013,aa)+
                .56*mark(u-vec2(-.035,.009),.016,.0008,aa)+
                .4*mark(u-vec2(.067,-.042),.009,.0007,aa);
              float fade=1.-smoothstep(.12,.148,length(u));
              color+=vec3(.32*gain*dust*fade*(1.-smoothstep(.05,.08,abs(u.y))));
            }
          }
        }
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
const stillEdges=matchMedia("(prefers-reduced-motion: reduce)")
export function studio({home=false,progress,light,actor,centerX,centerY,lift}){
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
  sky.edgePhase.value=home?(stillEdges.matches?0:progress):-1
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




