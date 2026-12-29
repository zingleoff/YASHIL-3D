import {orderPage} from './order.js'
import zest from './assets/zest.jpg'
import cover from './assets/cover.jpg'
import zestFilm from './assets/zest.webm'
import zestReel from './assets/zest-reel.webm'
import pulse from './assets/pulse.jpg'
import pulseWide from './assets/pulse-wide.jpg'
import pulseFilm from './assets/pulse.webm'
import pulseReel from './assets/pulse-reel.webm'
import iris from './assets/iris.jpg'
import irisWide from './assets/iris-wide.jpg'
import irisReel from './assets/iris-reel.webm'

const studies={
  zest:{name:'Zest',image:zest,wide:cover,film:zestFilm,reel:zestReel,
    description:'A citrus drink illustrated with cut fruit, a rotating can and a soft peach background.'},
  pulse:{name:'Pulse',image:pulse,wide:pulseWide,film:pulseFilm,reel:pulseReel,
    description:'A sequence of graphite shapes bends into a continuous wave against a vermilion field.'},
  iris:{name:'Iris',image:iris,wide:irisWide,reel:irisReel,
    description:'Overlapping petals shift between violet and coral as the form opens and contracts.'}
}
export const services={
  smm:{title:'SMM',projects:['zest','iris'],format:'Feed artwork and vertical social edits'},
  film:{title:'Commercial Video',projects:['zest','pulse'],format:'Landscape film and vertical cut'},
  ads:{title:'Targeted Ads',projects:['pulse','zest'],format:'Campaign artwork in multiple formats'},
  ai:{title:'AI Services',projects:['iris','pulse'],format:'Sample visuals for the concept gallery'}
}
// Demo art direction only. Media files are never tinted.
const palettes={
  zest:['#391c12','#984321','#ffdfbb','#ffab56','#ffb764','#823308'],
  iris:['#231537','#663785','#f2e3ff','#c495e9','#e1baff','#59277c'],
  pulse:['#29151b','#a82e30','#ffe0dc','#ff8e86','#ffa39d','#902126']
}
const notes={
  zest:'The wide composition gives the can room to rotate. The vertical cut brings the fruit and lettering closer.',
  pulse:'The wave runs across the landscape frame. In the vertical edit, the same movement travels through a narrower field.'
}
function backdrop(slug){
  const vars=palettes[slug].map((hex,i)=>'--c'+i+':'+hex).join(';')
  return `<div class="wash" data-art="${slug}" aria-hidden="true" style="${vars}"></div>`
}
function portfolio(id,service){
  const cases=service.projects.map(slug=>{
    const item=studies[slug]
    const preview=id==='film'?`<img width="1280" height="720" src="${item.wide}" alt="">`:
      `<video muted playsinline preload="auto" aria-hidden="true" src="${item.reel}#t=0.1"></video>`
    const destination='#/project/'+id+'/'+slug
    const [, , , ,night,day]=palettes[slug]
    return `<div class="case" style="--night:${night};--light:${day}">
      <a class="cover" href="${destination}" aria-label="View ${item.name}">${preview}</a>
      <div class="summary"><small>Demo project</small><h2>${item.name}</h2><p>${item.description}</p>
      <a class="details" href="${destination}">View project</a></div>
    </div>`
  }).join('')
  return '<h1 class="sr-only">'+service.title+' portfolio</h1>'+service.projects.map(backdrop).join('')+cases
}
function project(id,service,slug){
  const item=studies[slug]
  const blocks=[
    {reel:item.reel,image:item.image,wide:item.wide,alt:item.name},
    notes[slug]&&{text:notes[slug]},
    item.film&&{film:item.film}
  ].filter(Boolean)
  return backdrop(slug)+`
    <h1>${item.name}</h1><small>Demo project · ${service.format}</small>
    <p class="description">${item.description}</p>
    <div class="gallery"${id==='smm'?' data-smm':''}>${blocks.map(renderBlock).join('')}</div>`
}
function renderBlock(block){
  if(block.text)return `<p>${block.text}</p>`
  if(block.film)return `<video controls muted playsinline preload="auto" src="${block.film}" aria-label="Landscape film"></video>`
  if(block.reel)return `<div class="formats">
    <video controls muted playsinline preload="auto" src="${block.reel}" aria-label="Vertical reel"></video>
    <div class="stills"><img src="${block.image}" alt="${block.alt} feed artwork"><img src="${block.wide}" alt="${block.alt} landscape artwork"></div>
  </div>`
  return `<img src="${block.image}" alt="${block.alt}">`
}
export function renderPage(hash){
  if(hash==='#/about')return `<div class="studio-info">
    <article><h1>About the <br>studio</h1><p>YASHIL brings social media, film, targeted ads and AI into one creative studio.</p></article>
    <figure><img src="${irisWide}" alt="Studio visual study — Iris"></figure>
  </div>`
  if(hash==='#/order')return orderPage(services)
  const [,type,id,slug]=hash.split('/')
  if(!Object.hasOwn(services,id))return ''
  const service=services[id]
  if(type==='portfolio')return portfolio(id,service)
  if(type==='project'&&service.projects.includes(slug))return project(id,service,slug)
  return ''
}
