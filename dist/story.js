const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)]
const stage=$('.stage'), canvas=$('#product'), ctx=canvas.getContext('2d'), wave=$('#waves'), wc=wave.getContext('2d')
const sections=all('section'), stops=[0,.28,.52,.75,1], edges=[.15,.4,.65,.85]
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const clamp=x=>Math.max(0,Math.min(1,x))
function ease(a,b,p){let t=clamp((p-a)/(b-a));return t*t*(3-2*t)}
let width,height,mobile,range,current=0,chapter=0,raf,playing=false,last=0
function request(){if(!raf)raf=requestAnimationFrame(render)}
function image(src){const img=new Image();img.onload=request;img.src=src;return img}
const hero=image('hero.webp'), frames=[]
function load(n){
 const img=image('frames/ezgif-frame-0'+n+'.jpg')
 frames[n]=img
 if(n<97)img.onload=img.onerror=()=>{request();load(n+1)}
}
load(60)
// Slice the cutaway along the gaps between its acoustic layers.
const seams=[
'M0 0V720','M203 0V446L223 526L258 655L300 720',
'M320 0V471L354 589L365 720','M422 0V347L432 398L462 484L480 603V720',
'M847 0V300L875 374L892 479V720','M937 0V314L965 423L985 485V720',
'M1064 0V244L1099 294L1118 391L1133 443V720','M1280 0V720']
const points=seams.map(s=>{let x=0,y=0;return s.match(/[MVL][^MVL]+/g).map(m=>{let v=m.slice(1).split(' ').map(Number);if(m[0]=='V')y=v[0];else [x,y]=v;return [x,y]})})
const slices=points.slice(1).map((line,i)=>new Path2D('M'+points[i].concat([...line].reverse()).join('L')+'Z'))
function resize(){
 width=stage.clientWidth;height=stage.clientHeight;mobile=matchMedia('(max-aspect-ratio:1/1),(max-width:680px)').matches
 range=$('main').offsetHeight-height
 const dpr=Math.min(2,devicePixelRatio||1)
 for(const el of [canvas,wave]){el.width=width*dpr;el.height=height*dpr;el.getContext('2d').scale(dpr,dpr)}
 drawWaves();request()
}
function drawWaves(){
 const y=height*(mobile?.61:.615)
 wc.clearRect(0,0,width,height)
 wc.save();wc.translate(0,y);wc.scale(width/1440,height/850)
 const grad=wc.createLinearGradient(0,0,1440,0)
 ;['#15337a','#1463f5','#53cfff','#0a52e5','#11337d','#1459fa','#51caff','#1962ff','#123ea0'].forEach((c,i)=>grad.addColorStop(i/8,c))
 wc.strokeStyle=grad
 for(let i=0;i<=64;i++){
  const t=i/64
  wc.beginPath();wc.moveTo(-10,38-130*t)
  wc.bezierCurveTo(190,100-240*t,270,-185+350*t,530,-12+53*t)
  wc.bezierCurveTo(690,90-160*t,780,-60+95*t,955,24-71*t)
  wc.bezierCurveTo(1165,130-290*t,1235,-181+370*t,1450,-40+114*t)
  wc.lineWidth=i%16===0?1.15:.7;wc.globalAlpha=.12+.31*Math.sin(Math.PI*t)**4
  wc.stroke()
 }
 wc.restore()
}
function draw(p){
 ctx.clearRect(0,0,width,height)
 const enter=ease(.11,.24,p),exit=ease(.84,.94,p),amount=enter-exit
 wave.style.opacity=1-.91*amount
 const shift=-.5+ease(.08,.25,p)*.145-ease(.355,.45,p)*.29+ease(.605,.705,p)*.29-ease(.82,.975,p)*.145
 const x=mobile?width/2:width*(1+shift)
 const center=mobile?.6:.594
 const y=height*(center+(mobile?.075:0)*amount+ease(.85,1,p)*(mobile?.046:.023))
 const cross=ease(.132,.208,p)-ease(.875,.939,p)
 canvas.style.filter="contrast("+(1+cross*.24)+") brightness("+(1+cross*.23)+")"
 if(cross>0&&frames[60].naturalWidth){
  // 120 timeline positions. Original JPEG motion fills the open portion.
  const step=Math.round(119*clamp((p-.13)/.83))
  let n=Math.round(60+37*(ease(24,79,step)-ease(85,98,step)))
  while(n>60&&!frames[n]?.naturalWidth)n--
  const spread=ease(0,24,step)-ease(98,115,step)
  const w=Math.min(width*(mobile?1.06:.595),height*(mobile?.69:1.27))*(.93+.07*ease(.61,.74,p))
  ctx.save()
  ctx.translate(x,mobile?y:height*(.51+.084*(1-amount)))
  ctx.scale(w/1280,w/1280);ctx.translate(-640,-360)
  ctx.globalAlpha=cross
  if(spread===1)ctx.drawImage(frames[n],0,0)
  else{
   slices.forEach((path,i)=>{
    const dx=(3-i)*113*(1-spread)
    ctx.save();ctx.translate(dx,-dx*.26);ctx.clip(path);ctx.drawImage(frames[60],0,0);ctx.restore()
   })
  }
  ctx.restore()
 }
 if(cross<1&&hero.naturalWidth){
  const size=Math.min(height*(mobile?.53:.56),width*(mobile?1.05:.65))*(1+.09*enter-.215*exit)
  ctx.save();ctx.globalAlpha=1-cross
  ctx.drawImage(hero,x-size/2,y-size/2,size,size);ctx.restore()
 }
}
function render(time){
 raf=0
 range=document.documentElement.scrollHeight-document.documentElement.clientHeight
 let target=clamp(scrollY/range)
 if(playing){
  target=clamp((time-last)/19000);window.scrollTo(0,range*target)
  if(target>=1)stop()
 }
 current+= (target-current)*(reduced.matches||playing?1:.19)
 if(Math.abs(current-target)<.00025)current=target
 const p=current
 chapter=edges.filter(v=>p>=v).length
 const scene=reduced.matches&&!playing?stops[chapter]:p
 draw(scene)
 sections.forEach((s,i)=>{
  const a=i?ease(edges[i-1]-.012,edges[i-1]+.054,scene):1
  const b=i===4?0:ease(edges[i]-.052,edges[i]+.012,scene)
  const opacity=a-b
  s.style.opacity=opacity;s.inert=opacity<.5;s.style.pointerEvents=s.inert?'none':'auto'
  s.style.transform=i===0||i===4?'translateY('+((1-opacity)*(i?20:-20))+'px)':
   'translate('+(mobile?0:(1-opacity)*(i===2?42:-42))+'px,'+(mobile?'0':'-50%')+')'
 })
 $('#caption').style.opacity=ease(.18,.24,p)-ease(.82,.88,p)
 $('header').classList.toggle('glass',p>.008)
 all('nav [data-go]').forEach(btn=>btn.classList.toggle('current',+btn.dataset.go===stops[chapter]||(chapter===3&&btn.dataset.go==='.28')))
 $('.progress b').textContent='0'+(chapter+1)
 $('.track i').style.width=(20+80*p)+'%'
 $('#hint').textContent=chapter===4?'Back to top':chapter?'Next chapter':'Scroll to explore'
 if(current!==target||playing)request()
}
function menu(open){$('header').classList.toggle('open',open);$('#menu').setAttribute('aria-expanded',open)}
$('#menu').onclick=()=>menu(!$('header').classList.contains('open'))
function go(p){stop();menu(false);range=document.documentElement.scrollHeight-document.documentElement.clientHeight;window.scrollTo({top:p*range,behavior:'instant'});request()}
all('[data-go]').forEach(btn=>btn.onclick=()=>go(+btn.dataset.go))
$('#next').onclick=()=>go(stops[(chapter+1)%5])
all('[data-spec]').forEach(btn=>btn.onclick=()=>{stop();menu(false);$('dialog').showModal()})
$('#close').onclick=()=>$('dialog').close()
$('dialog').onclick=e=>{if(e.target===$('dialog')&&e.clientX<$('dialog').getBoundingClientRect().left)$('dialog').close()}
const audio=$('audio')
function stop(){
 if(!playing)return
 playing=false;audio.pause()
 $('#playLabel').textContent='Play film';$('.disc path').setAttribute('d','M5 3L13 8L5 13Z')
}
$('#play').onclick=()=>{
 if(playing)return stop()
 menu(false);playing=true;last=performance.now()
 $('#playLabel').textContent='Stop film';$('.disc path').setAttribute('d','M4 4H12V12H4Z')
 audio.currentTime=0;audio.volume=.38;audio.playbackRate=.8;audio.play().catch(()=>{})
 request()
}
addEventListener('keydown',e=>{
 if($('dialog').open)return
 if(e.key==='Escape'){stop();menu(false)}
 if(['ArrowDown','ArrowUp','PageDown','PageUp','Home','End',' '].includes(e.key))stop()
 if(e.key==='ArrowRight'||e.key==='ArrowLeft')go(stops[Math.min(4,Math.max(0,chapter+(e.key==='ArrowRight'?1:-1)))])
})
addEventListener('wheel',stop,{passive:true})
addEventListener('touchmove',stop,{passive:true})
addEventListener('scroll',request,{passive:true})
addEventListener('resize',resize)
resize()
