const $=id=>document.getElementById(id), pen=$('pen'), ctx=pen.getContext('2d')
const fmt=(v,d=2)=>v.toFixed(d).replace('.',','), pct=v=>v>=.9995?'>99,9%':fmt(100*v,1)+'%'
let strokes=[], sample=null, selected=0, pos=0, result, input, drawing=null, current=-1
const blank=new Float32Array(784)
function paint(canvas,values,gray=false){
  const c=canvas.getContext('2d'), n=Math.sqrt(values.length), s=canvas.width/n
  const max=gray?1:Math.max(...values)||1
  values.forEach((v,i)=>{
    const t=v/max
    const colors=gray?[255*t,255*t,255*t]:[13+242*t*t,28+211*Math.sqrt(t),59+140*Math.sin(t*3)]
    c.fillStyle='rgb('+colors.map(Math.round).join(',')+')'
    c.fillRect(i%n*s,Math.floor(i/n)*s,s,s)
  })
}
// Redimensionar a caixa do traço para 20 px e centralizar pelo centro de massa.
function normalize(){
  const points=strokes.flat(), xs=points.map(p=>p[0]),ys=points.map(p=>p[1])
  const scale=20/(Math.max(Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys))+25)
  const small=document.createElement('canvas'), c=small.getContext('2d')
  small.width=small.height=28
  c.imageSmoothingQuality='high'
  c.drawImage(pen,2-scale*(Math.min(...xs)-12.5),2-scale*(Math.min(...ys)-12.5),336*scale,336*scale)
  const rgba=c.getImageData(0,0,28,28).data
  let mass=0,x=0,y=0
  for(let i=0;i<784;i++){
    let a=rgba[4*i+3];mass+=a;x+=i%28*a;y+=Math.floor(i/28)*a
  }
  const dx=Math.round(13.5-x/mass),dy=Math.round(13.5-y/mass)
  const out=blank.slice()
  for(let i=0;i<784;i++){
    const a=i%28+dx,b=Math.floor(i/28)+dy
    if(a>=0&&b>=0&&a<28&&b<28)out[b*28+a]=rgba[4*i+3]/255
  }
  return out
}
for(let i=0;i<8;i++){
  const el=document.createElement('button')
  el.innerHTML='<canvas width="26" height="26"></canvas>F'+(i+1)
  el.onclick=()=>{selected=i;peak();$('inspect').scrollIntoView({behavior:'smooth',block:'nearest'})}
  $('maps').append(el)
}
for(let i=0;i<10;i++)$('bars').insertAdjacentHTML('beforeend','<div class="bar">'+i+'<div><i></i></div><span></span></div>')
function peak(){
  const map=result.mapas.slice(selected*676,(selected+1)*676)
  pos=map.indexOf(Math.max(...map));inspect()
}
function inspect(){
  const f=selected,x=pos%26,y=Math.floor(pos/26)
  Array.from($('maps').children).forEach((b,i)=>b.setAttribute('aria-pressed',i===f))
  $('ft').textContent='Por dentro do filtro '+(f+1)
  $('coords').textContent='Mapa 26 × 26 · linha '+(1+y)+', coluna '+(1+x)
  const map=result.mapas.slice(f*676,(f+1)*676),pool=result.resumo.slice(f*169,(f+1)*169)
  paint($('grid'),map);paint($('pool'),pool)
  const c=$('grid').getContext('2d')
  c.strokeStyle='#ff8831';c.lineWidth=2;c.strokeRect(20*(x>>1)+1,20*(y>>1)+1,18,18)
  c.strokeStyle='white';c.strokeRect(x*10+1,y*10+1,8,8)
  const px=Array.from({length:9},(_,i)=>input[(y+Math.floor(i/3))*28+x+i%3])
  const wt=modelo.weights[0].slice(f*9,f*9+9), mul=px.map((v,i)=>v*wt[i])
  for(const [id,a] of Object.entries({px,wt,mul}))$(id).innerHTML=a.map(v=>'<span class="'+(v<0?'neg':v>0?'pos':'')+'">'+fmt(v)+'</span>').join('')
  const sum=mul.reduce((a,b)=>a+b),bias=modelo.weights[1][f]
  $('formula').innerHTML='Soma '+fmt(sum,3)+' + viés ('+fmt(bias,3)+') = '+fmt(sum+bias,3)+' &nbsp; → &nbsp; ReLU <b>'+fmt(map[pos],3)+'</b> &nbsp; → &nbsp; Máximo do bloco <b>'+fmt(pool[(y>>1)*13+(x>>1)],3)+'</b>'
}
function update(){
  ctx.clearRect(0,0,336,336)
  const active=!!sample||strokes.length>0
  if(sample){
    input=Float32Array.from(sample.pixel,v=>v/255)
    ctx.fillStyle='white'
    input.forEach((v,i)=>{ctx.globalAlpha=v;ctx.fillRect(i%28*12,Math.floor(i/28)*12,12,12)})
    ctx.globalAlpha=1
  }else{
    ctx.strokeStyle='white';ctx.lineWidth=25;ctx.lineCap=ctx.lineJoin='round'
    for(const path of strokes){
      ctx.beginPath();ctx.moveTo(...path[0]);for(const p of path)ctx.lineTo(...p);ctx.stroke()
    }
    input=active?normalize():blank
  }
  $('origin').textContent=sample?'MNIST #'+sample.index+' · Desenhe para substituir.':active?'Seu traço · previsão em tempo real.':'Desenhe um dígito no quadro.'
  $('reveal').replaceChildren()
  if(sample===modelo.samples[10]){
    const btn=document.createElement('button');btn.textContent='Revelar rótulo do teste'
    btn.onclick=()=>$('reveal').textContent='O MNIST registra este dígito como '+sample.label+'.'
    $('reveal').append(btn)
  }
  result=prever(input)
  const top=result.prob.indexOf(Math.max(...result.prob))
  $('leader').textContent=active?top:'–';$('conf').textContent=active?pct(result.prob[top]):' '
  paint($('input'),input,true)
  Array.from($('maps').children).forEach((b,i)=>paint(b.firstChild,result.mapas.slice(i*676,i*676+676)))
  Array.from($('bars').children).forEach((b,i)=>{
    b.classList.toggle('best',active&&i===top)
    b.querySelector('i').style.width=(active?result.prob[i]*100:0)+'%'
    b.lastChild.textContent=active?pct(result.prob[i]):'–'
  })
  $('inspect').hidden=!active
  $('maps').style.visibility=active?'visible':'hidden'
  if(active)peak()
}
function point(e,el,size){
  const r=el.getBoundingClientRect()
  return [(e.clientX-r.left)*size/r.width,(e.clientY-r.top)*size/r.height].map(v=>Math.max(0,Math.min(size-.001,v)))
}
pen.onpointerdown=e=>{
  if(drawing!==null||e.button!==0)return
  drawing=e.pointerId;pen.setPointerCapture(drawing);sample=null
  strokes.push([point(e,pen,336)]);update()
}
pen.onpointermove=e=>{if(drawing===e.pointerId){strokes.at(-1).push(point(e,pen,336));update()}}
pen.onpointerup=pen.onpointercancel=pen.onlostpointercapture=e=>{if(e.pointerId===drawing)drawing=null}
$('grid').onpointerdown=e=>{const [x,y]=point(e,$('grid'),26);pos=Math.floor(y)*26+Math.floor(x);inspect()}
$('grid').onkeydown=e=>{
  const delta={ArrowUp:-26,ArrowDown:26,ArrowLeft:-1,ArrowRight:1}[e.key]
  if(delta){e.preventDefault();pos=Math.min(675,Math.max(0,pos+delta));inspect()}
}
function load(i){drawing=null;strokes=[];sample=modelo.samples[i];update()}
$('clear').onclick=()=>load(-1)
$('undo').onclick=()=>{drawing=null;sample=null;strokes.pop();update()}
$('sample').onclick=()=>load(current=(current+1)%10)
$('erro').onclick=()=>load(10)
$('peak').onclick=peak
$('stats').textContent='MNIST · 60.000 exemplos de treino · '+modelo.hits.toLocaleString('pt-BR')+' acertos em 10.000 testes'
load(-1)
