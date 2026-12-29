import * as T from 'three'

// One local unit per city block. The camera sees the ground from 31° above it.
function district(compact){
  const vertices=[], shades=[], delays=[], boxes=[]
  let seed=29871
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  function dot(x,y,z,t){vertices.push(x,y,z);shades.push(t)}
  function block(x,z,w,d,h){
    const step=compact?.068:.044
    const a=Math.ceil(w/step), b=Math.ceil(d/step), c=Math.ceil(h/step)
    const tone=.78+.22*rand()
    boxes.push([x,z,w,d,h])
    for(let i=0;i<=a;i++)for(let j=0;j<=b;j++)
      dot(x+w*(i/a-.5),h,z+d*(j/b-.5),tone*(i*j===0||i===a||j===b?1.18:.87))
    for(let k=0;k<c;k++){
      const y=h*k/c
      for(let i=0;i<=a;i++)dot(x+w*(i/a-.5),y,z+d/2,tone*(i===0||i===a?.93:.62))
      for(let j=0;j<b;j++)dot(x-w/2,y,z+d*(j/b-.5),tone*(j===0?.85:.38))
    }
  }
  const span=compact?5:9
  for(let i=-span;i<=span;i++)for(let j=-span;j<=span;j++){
    const x=i*.84+j*.545, z=j*.84-i*.545
    if(z>3.7||Math.abs(x)>(compact?3.5:8.8)||z< -9)continue
    for(let k=0;k<23;k++){
      const u=k/23-.5
      dot(i+u,0,j+.44,.39)
      dot(i+.44,0,j+u,.39)
      if(k%3===0){dot(i+u,0,j+.5,.25);dot(i+.5,0,j+u,.25)}
    }
    if(i===0&&j===0||Math.abs(x)<.96&&z>-.5&&z<2.6)continue
    const tower=rand()<.23
    let h=tower?1.05+rand()*1.34:.19+rand()*.78
    if(Math.abs(x)<1.25)h*=.44
    if(z>1)h*=.5
    if(rand()<.15)continue
    if(tower){
      block(i,j,.44+rand()*.21,.48+rand()*.14,h)
      if(rand()<.65)block(i,j,.29,.26,h+.12)
    }else{
      block(i-.19,j,.31,.54+rand()*.19,h)
      block(i+.19,j-.06,.29,.43+rand()*.2,h*(.42+.8*rand()))
    }
  }
  // The selected office is a fictional landmark. Its roof sits at local y=1.
  const start=shades.length
  block(0,0,1.08,1.08,1)
  for(let n=start;n<shades.length;n++)shades[n]+=2
  // Keep the stagger stable across devices and avoid per-frame noise calculations.
  for(let n=0;n<shades.length;n++)delays.push(rand())
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  g.setAttribute('tone',new T.Float32BufferAttribute(shades,1))
  g.setAttribute('delay',new T.Float32BufferAttribute(delays,1))
  const uniforms={fade:{value:0},day:{value:0},density:{value:1},portrait:{value:0}}
  const mat=new T.ShaderMaterial({
    uniforms,depthWrite:false,blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,
    vertexShader:`
      attribute float tone,delay;
      uniform float density,portrait,fade;
      varying float strength,highlight;
      void main(){
        vec4 mv=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*mv;
        highlight=step(2.,tone);
        float value=tone-highlight*2.;
        vec2 uv=gl_Position.xy/gl_Position.w*.5+.5;
        float assembled=smoothstep(.22*delay,.68+.31*delay,fade);
        gl_Position.y=mix((-1.03-delay*.3)*gl_Position.w,gl_Position.y,assembled);
        // Mask by the destination, so every street rises from below the viewport.
        float flight=mix(.26,1.,smoothstep(.60,1.,assembled));
        float edge=smoothstep(.115,.24,uv.y)*(1.-smoothstep(.80,.96,uv.y));
        float desk=edge*smoothstep(.24,.43,uv.x);
        float phone=smoothstep(.5,.60,uv.y)*(1.-smoothstep(.81,.93,uv.y));
        strength=flight*value*fade*mix(mix(desk,phone,portrait),1.,highlight)*smoothstep(0.,.9,8./-mv.z);
        gl_PointSize=density*clamp(8./-mv.z,.65,1.35)*(.85+.27*value+.3*highlight);
      }`,
    fragmentShader:`
      uniform float day;
      varying float strength,highlight;
      void main(){
        float disc=1.-smoothstep(.32,.5,length(gl_PointCoord-.5));
        gl_FragColor=vec4(mix(vec3(mix(.96,.025,day)),mix(vec3(.69,1.,.04),vec3(.32,.54,.01),day),highlight),strength*disc);
      }`
  })
  const city=new T.Group()
  const points=new T.Points(g,mat)
  points.renderOrder=-91
  city.add(points)
  // Invisible inset volumes keep dots on distant streets out of the near facades.
  const walls=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial({colorWrite:false}),boxes.length)
  const matrix=new T.Matrix4()
  boxes.forEach(([x,z,w,d,h],i)=>walls.setMatrixAt(i,matrix.makeScale(w-.012,h-.012,d-.012).setPosition(x,h/2,z)))
  walls.renderOrder=-92
  city.add(walls)
  const plaza=new T.Mesh(new T.PlaneGeometry(1.08,1.08),new T.ShaderMaterial({
    uniforms,depthWrite:false,blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,
    vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 v;uniform float fade,day;
      void main(){
        float d=max(abs(v.x-.5),abs(v.y-.5));
        float halo=exp(-6.*d*d);
        float disk=1.-smoothstep(.49,.51,d);
        float rim=1.-smoothstep(.006,.018,abs(d-.50));
        vec3 lime=mix(vec3(.69,1.,.09),vec3(.50,.75,.035),day);
        gl_FragColor=vec4(lime,fade*min(1.,(.32*halo+.46*disk+.76*rim)*smoothstep(.64,1.,fade)));
      }`
  }))
  plaza.rotation.x=-Math.PI/2
  plaza.position.y=1.002
  plaza.renderOrder=-90
  city.add(plaza)
  return {city,uniforms,walls}
}

export function contactCity(scene,camera,renderer){
  let active,small
  const pitch=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),31*Math.PI/180)
  const yaw=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),33*Math.PI/180)
  const view=new T.Vector3()
  return (fade,day,actor)=>{
    if(!fade){if(active)active.city.visible=false;return}
    const portrait=camera.aspect<=1.2
    if(!active||small!==portrait){
      if(active){
        scene.remove(active.city)
        active.city.children.forEach(o=>{o.geometry.dispose();o.material.dispose();o.dispose?.()})
      }
      active=district(portrait)
      small=portrait
      scene.add(active.city)
    }
    const {city,uniforms,walls}=active
    walls.visible=fade>.975
    city.visible=true
    city.position.copy(actor.position)
    city.quaternion.copy(camera.quaternion).multiply(pitch).multiply(yaw)
    const depth=-view.copy(actor.position).applyMatrix4(camera.matrixWorldInverse).z
    city.scale.setScalar(depth*.65*(portrait?Math.min(.091,camera.aspect*.2):.164))
    // actor.position is the world-space foot pivot. Offset along the tilted local up axis.
    city.translateY(-city.scale.y)
    uniforms.fade.value=fade
    uniforms.day.value=day
    uniforms.portrait.value=portrait?1:0
    uniforms.density.value=renderer.getPixelRatio()*(portrait?1.85:Math.max(1.9,innerHeight*.00265))
  }
}
