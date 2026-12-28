;(() => {
const {nodes,regions,questions,edition,records,preface}=JSON.parse(select('#scroll-data').textContent)
const chaptersById=new Map(nodes.map(item=>[item.id,item]))
const panel=select('.leaf')
const body=select('#leaf-body')
const painting=select('.painting')
const places=select('.places')
const viewport=select('.pan')
const layerNames={f:'基本认识',m:'底层方法论',s:'具体实践知识 · 实践推演'}

let term=''

const vista=select('.vista')
const hint=select('.hint')
const paths=select('.paths')
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const touch=matchMedia('(pointer:coarse)')
const guide=select('#guide')
// Each point uses percentages of its uncropped painting. The action is a scene
// number for travel, or a reading identifier for the leaf.
const scenes=[
 {name:'AI 时代的认识与实践',center:74.5,spots:[
  [67.6,8.9,6.8,16,'朱日','基本认识','region0'],
  [41.4,24,8,14,'孤亭','时位与演进',1],
  [89,32,10,16,'书院','底层方法论',2],
  [65.6,87.4,10,15,'渡口','具体实践知识',3],
  [85.6,71.6,6,15,'观山人','作者自述','author'],
  [25.7,86.8,7,14,'归帆','回到书桌','desk']
 ]},
 {name:'山巅孤亭',center:28,spots:[
  [24,48,17,36,'孤亭','认识演进','history'],
  [81.5,11,7.8,18,'朱日','基本认识','region0'],
  [35.9,50,6,24,'远眺者','时位','f04'],
  [64.3,50,12,14,'江流','回到全景',0]
 ]},
 {name:'林间书院',center:79,spots:[
  [84.4,52,7.7,21,'灯下','底层方法论','region1'],
  [78,54,5,12,'案头书','构筑环境','m03'],
  [65.7,67.4,8,15,'流水','反馈条件','m06'],
  [11.6,25,8,16,'远亭','去孤亭',1],
  [29,36,15,20,'远山','回到全景',0]
 ]},
 {name:'柳下渡口',center:62,spots:[
  [56.5,68,21,21,'乌篷船','具体实践知识','region2'],
  [76,38,15,17,'石桥','问题索引','seek'],
  [68,59,6,19,'行者','反复调优 Skill','s02'],
  [14.2,45,8,15,'远帆','回到全景',0]
 ]}
]
const images=scenes.map((_,i)=>{
  const img=new Image()
  img.src='assets/landscape-'+i+'.webp'
  return img
})
let scene=0,trip=0
const offsets=[]
function updatePan(){
  const max=viewport.scrollWidth-viewport.clientWidth
  all('.glide').forEach((el,i)=>{
    el.hidden=max<=1
    el.disabled=i?viewport.scrollLeft>=max-1:viewport.scrollLeft<=1
  })
}
// Paths follow the brushwork in each painting. Even-odd winding keeps the
// pavilion windows and bridge arch open. Coordinates are half-size art units.
const cuts=[
 [
  'M653 35.3a17.9 17.9 0 1 0 35.8 0a17.9 17.9 0 1 0 -35.8 0',
  'M394 91Q402 92 409 84Q415 91 424 91L420 96V104L431 107L427 109L410 108L392 111L389 108L398 104V96Z',
  'M846 123L863 119L872 113L879 115L884 111L900 120L904 119L898 125V134L892 138L884 136L878 132L871 134L866 129L855 127Z',
  'M637 345L640 345L640 348L648 347V343H650V346L661 344V341H664V349L660 350L650 352V356H648V352L640 353V356H638Z',
  'M844 266L848 264L851 266L849 271Q853 273 855 281L868 288L859 287L864 291L859 293L853 290L858 299L842 300L840 281L843 273L846 271Z',
  'M242 351L255 349L255 331L263 335L264 347L266 348L261 353L246 354Z'
 ],[
  'M134 117Q138 132 193 115L232 89L234 81L239 69L245 72L248 88Q275 110 308 120L314 115Q319 130 353 123Q352 140 325 146V246L290 258L209 264L152 252V243L161 241V219H165V145Q133 138 134 117ZM173 156H203V214L173 217ZM212 158H222V211H212ZM230 159H288V211H230ZM297 156H317V214L297 212Z',
  'M760.6 45a21 21 0 1 0 42 0a21 21 0 1 0 -42 0',
  'M338 178L342 176L345 180L343 187L347 190L351 201L379 214L362 212L368 218L351 215L354 224H336L332 203L334 192L339 187Z',
  'M561 192Q606 196 630 192L650 199L678 211Q650 228 611 229L575 241L547 232Z'
 ],[
  'M798 201Q803 197 808 201L809 212L805 215L805 220L809 224H797L801 220L801 215L797 212Z M818 251V232L809 218L816 213L822 216L829 206L827 199L833 195L837 202L836 206L844 213L843 251Z',
  'M738 213H758V218H766V226H738Z',
  'M592 238L598 236L627 246L631 269Q663 268 663 276L666 298Q647 309 607 302L604 276Q604 271 627 269L624 254L603 248L601 282H596V247L592 245Z',
  'M101 99L111 93L121 99L119 104L129 109L121 117L110 115L101 120L92 114L96 107L104 104Z',
  'M204 150Q234 146 243 135L253 136L272 126L285 131L301 124L310 128L325 114L341 119L350 130L363 139L337 156L316 150L269 163L228 159Z'
 ],[
  'M418 278L467 279L468 261H482V278L517 277Q522 249 542 244L621 237Q643 237 646 253L649 277L645 278L645 271L630 272L629 286L598 292L594 309L540 314L483 309L483 318L468 317L467 307Q440 308 418 278Z',
  'M666 164Q695 154 712 142Q742 129 772 143L806 159L783 181L770 185Q768 155 741 154Q720 154 721 185H701L693 173Z',
  'M650 219L655 216L659 221L657 226L662 230L669 244L688 258L680 258L675 263L666 260L675 273L666 278L654 280L646 257L648 232L653 226Z',
  'M128 189L134 187L134 178L139 181V187L141 188L138 191H130Z'
 ]
]
const paperLayers=[]
let pointer=null,frame=0
function cutPaper(el,i){
  const image=images[scene]
  const width=scene?960:992, height=width*image.naturalHeight/image.naturalWidth
  const path=cuts[scene][i]
  // Use the path bounds rather than the touch target to position the paper.
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
  const shape=document.createElementNS(svg.namespaceURI,'path')
  shape.setAttribute('d',path)
  svg.append(shape)
  svg.style.cssText='position:absolute;visibility:hidden;width:1px;height:1px'
  painting.append(svg)
  const box=shape.getBBox()
  svg.remove()
  const pad=4,x=box.x-pad,y=box.y-pad,w=box.width+2*pad,h=box.height+2*pad
  const layer=document.createElement('canvas')
  layer.setAttribute('aria-hidden','true')
  layer.width=Math.ceil(w*3)
  layer.height=Math.ceil(h*3)
  layer.style.cssText='left:'+x/width*100+'%;top:'+y/height*100+'%;width:'+w/width*100+'%;height:'+h/height*100+'%'
  const ctx=layer.getContext('2d')
  ctx.scale(layer.width/w,layer.height/h)
  ctx.translate(-x,-y)
  const outline=new Path2D(path)
  ctx.lineJoin='round'
  const cloud=(scene===1&&i===3)||(scene===2&&i===4)
  ctx.strokeStyle=cloud?'transparent':'#957659'
  ctx.lineWidth=1.35
  ctx.translate(0,.65)
  ctx.stroke(outline)
  ctx.translate(0,-.65)
  ctx.strokeStyle=cloud?'transparent':'#f8dfb7'
  ctx.lineWidth=1.15
  ctx.stroke(outline)
  ctx.clip(outline,'evenodd')
  ctx.drawImage(image,0,0,width,height)
  if(cloud){
    ctx.setTransform(layer.width,0,0,layer.height,0,0)
    ctx.globalCompositeOperation='destination-in'
    const fade=ctx.createRadialGradient(.5,.48,.06,.5,.48,.44)
    fade.addColorStop(0,'#000')
    fade.addColorStop(1,'transparent')
    ctx.fillStyle=fade
    ctx.fillRect(0,0,1,1)
  }
  const base=layer.cloneNode()
  base.className='underlay'
  const dark=base.getContext('2d')
  dark.drawImage(layer,0,0)
  dark.globalCompositeOperation='source-in'
  dark.fillStyle='#423323'
  dark.fillRect(0,0,base.width,base.height)
  layer.className='cutout'
  if(!cloud)places.before(base)
  places.before(layer)
  paperLayers.push({el,layer,x:(x+w/2)/width,y:(y+h/2)/height,extent:Math.max(w,h),dx:0,dy:0,k:0})
}
function requestMotion(){
  if(!frame)frame=requestAnimationFrame(updatePaper)
}
function updatePaper(){
  frame=0
  const rect=painting.getBoundingClientRect()
  const moving=pointer&&!reduced.matches&&!panel.open
  const px=moving?(pointer.x-rect.left)/rect.width:0
  const py=moving?(pointer.y-rect.top)/rect.height:0
  let settling=false
  for(const paper of paperLayers){
    const {el,layer,x,y,extent}=paper
    const active=el.classList.contains('reveal')
    const dx=moving?(px-x)*rect.width:0,dy=moving?(py-y)*rect.height:0
    const reach=Math.max(110,Math.min(230,extent+92))
    const distance=Math.hypot(dx,dy)
    const near=moving?Math.max(0,1-distance/reach):0
    const pull=near*near*(3-2*near)
    const depth=places.classList.contains('show')?1.6:1
    const aim=active?1:.58*pull
    const tx=moving?(px-.5)*2.4+dx*pull*.062:0
    const ty=moving?(py-.5)*1.7+dy*pull*.049:0
    for(const [key,value] of [['dx',tx],['dy',ty],['k',aim]]){
      const diff=value-paper[key]
      if(!reduced.matches&&Math.abs(diff)>.002){paper[key]+=diff*.145;settling=true}
      else paper[key]=value
    }
    const k=paper.k
    const rise=reduced.matches?1:depth*1.05+k*2.7
    const scale=1+Math.min(.12,2/extent)*depth+Math.min(.25,7/extent)*k
    layer.style.transform='perspective(750px) translate3d('+paper.dx+'px,'+(paper.dy-rise)+'px,0) rotateX('+(-paper.dy*1.25)+'deg) rotateY('+(paper.dx*1.3)+'deg) scale('+scale+')'
    layer.style.filter='drop-shadow(0 '+(rise+1.4)+'px '+(depth*1.9+k*2.6)+'px rgba(43,30,15,.48))'
    layer.style.zIndex=active?2:1
  }
  if(settling)requestMotion()
}
viewport.addEventListener('pointermove',event=>{
  if(event.pointerType==='mouse'){pointer={x:event.clientX,y:event.clientY};requestMotion()}
})
viewport.addEventListener('pointerleave',()=>{pointer=null;requestMotion()})
new MutationObserver(requestMotion).observe(places,{subtree:true,attributes:true,attributeFilter:['class'],childList:true})
reduced.addEventListener('change',requestMotion)

function setGuide(show){
  guide.setAttribute('aria-pressed',String(show))
  guide.textContent=show?'还原层次':'加深浮雕'
  places.classList.toggle('show',show)
}
function clearPreview(){
  for(const spot of places.children)spot.classList.remove('reveal')
}
function place([x,y,w,h,name,title,action],i){
  const el=document.createElement('button')
  el.className='spot'+(y>63||action==='m03'?' above':'')
  el.style.cssText='left:'+x+'%;top:'+y+'%;width:'+w+'%;height:'+h+'%'
  el.setAttribute('aria-label',name+' · '+title)
  el.innerHTML='<span>'+title+'</span>'
  if(typeof action==='number')el.dataset.visit=action
  else el.dataset.go=action
  el.onpointerenter=e=>{
    if(e.pointerType==='mouse'){
      clearPreview()
      el.classList.add('reveal')
    }
  }
  el.onpointerleave=e=>{if(e.pointerType==='mouse')el.classList.remove('reveal')}
  el.onfocus=()=>{if(el.matches(':focus-visible')){clearPreview();el.classList.add('reveal')}}
  el.onblur=()=>el.classList.remove('reveal')
  places.append(el)
  cutPaper(el,i)
}
function describe(id){
  paths.hidden=!id
  paths.replaceChildren()
  if(!id)return
  const ch=chaptersById.get(id)
  const label=document.createElement('button')
  label.dataset.go=id
  label.innerHTML='<strong>'+ch.short+'　→</strong>'
  paths.append(label)
  for(const [other,note] of ch.related){
    const link=document.createElement('button')
    link.dataset.locate=other
    const via=document.createElement('small')
    via.textContent=note.includes('原文')?'原文':'导读'
    link.append(via,chaptersById.get(other).short)
    paths.append(link)
  }
}
async function visit(next,id='',origin){
  const ticket=++trip
  const old=scene
  const motion=origin&&!reduced.matches&&old!==next
  painting.getAnimations().forEach(a=>a.cancel())
  const target=origin?.classList.contains('spot')?origin:places.querySelector('[data-visit="'+next+'"]')
  painting.style.transformOrigin=target?target.style.left+' '+target.style.top:'50% 50%'
  if(origin&&places.childElementCount)offsets[old]=viewport.scrollLeft
  const ready=images[next].decode().catch(()=>{})
  if(motion){
    const exit=painting.animate([{opacity:1,transform:'scale(1)'},{opacity:.1,transform:'scale('+(next?1.52:.92)+')'}],{duration:440,fill:'forwards',easing:'ease-in'})
    await exit.finished.catch(()=>{})
    exit.cancel()
  }
  await ready
  if(ticket!==trip)return
  scene=next
  painting.dataset.scene=String(scene)
  vista.src=images[scene].src
  const {name,spots,center}=scenes[scene]
  vista.alt=name+' · '+spots.map(s=>s[5]).join('、')
  pointer=null
  painting.querySelectorAll('canvas').forEach(item=>item.remove())
  paperLayers.length=0
  places.replaceChildren()
  spots.forEach(place)
  select('.caption h1').textContent=name
  const wayBack=['左侧归帆回书桌','右侧江流回全景','左侧远山回全景','左侧远帆回全景'][scene]
  hint.textContent=(touch.matches?'轻触预览，再点进入':'悬停浮起的景物看题名')+' · '+wayBack
  select('#contents').textContent=scene?regions[scene-1][0]:'三篇目录'
  const start=painting.clientWidth*center/100-viewport.clientWidth/2
  viewport.scrollLeft=id?start:offsets[scene]??start
  describe(id)
  updatePan()
  if(id)paths.scrollIntoView({block:'nearest',behavior:'instant'})
  else if(origin)window.scrollTo({top:0,behavior:'instant'})
  if(motion){
    const arrival=next===0?places.querySelector('[data-visit="'+old+'"]'):null
    painting.style.transformOrigin=arrival?arrival.style.left+' '+arrival.style.top:center+'% 50%'
    const enter=painting.animate([{opacity:.1,transform:'scale('+(next?1.09:1.26)+')'},{opacity:1,transform:'scale(1)'}],{duration:620,easing:'ease-out'})
    enter.finished.then(updatePan,()=>{})
  }
  if(ticket!==trip)return
  updatePan()
}
function route(id,caption){
  return '<button data-go="'+id+'">'+caption+'<b>→</b></button>'
}
function entry(id,note){
  const ch=chaptersById.get(id)
  return route(id,'<span><small>'+id.toUpperCase()+'　'+note+'</small>'+ch.title+'</span>')
}
function issue(q){
  return route(q.id,'<span><small>'+q.id.toUpperCase()+'　'+(q.type==='O'?'个人观察或困惑':'推测的风险')+'</small>'+q.text+'</span>')
}
function questionList(){
  const terms=term.toLowerCase().trim().split(/\s+/)
  const matches=questions.filter(q=>terms.every(t=>
    [q.id,q.text,q.check,q.method,chaptersById.get(q.method).title].join(' ').toLowerCase().includes(t)))
  select('#question-list').innerHTML=matches.map(issue).join('')||'<p>未找到匹配项，试试 Skill 或 验收。</p>'
}
function related(ch) {
  const qs=questions.filter(q=>q.method===ch.id)
  return '<div class="branches"><h3>沿着关联继续</h3>'+ch.related.map(([id,note])=>entry(id,note)).join('')+
    (ch.example?'<a href="read/'+ch.example[0]+'.html">延伸阅读 · '+ch.example[1]+' ↗</a>':'')+
    (qs.length?'<h3>哪些问题指向这里？</h3>'+qs.map(issue).join(''):'')+'</div>'
}
function present(id){
  const ch=chaptersById.get(id)
  const q=questions.find(item=>item.id===id)
  const region=regions.find((_,i)=>id==='region'+i)
  let html
  if(id==='author'){
    html='<small>作者自述 · 序</small><h2>我为什么总在改同一个 Skill</h2><div class="prose">'+preface+'</div><div class="branches"><a href="about.html">关于作者 ↗</a>'+entry('s02','回到实践')+'</div>'
  }else if(id==='history'){
    html='<small>山巅孤亭 · 时位与演进</small><h2>我站在哪里，认识怎样改变</h2><div class="branches">'+entry('f04','基本认识')+
      Object.entries(records).map(([key,item])=>route('record-'+key,item.heading)).join('')+'</div>'
  }else if(id.startsWith('record-')){
    const key=id.slice(7),item=records[key]
    html='<small>山巅孤亭 · 演进记录</small><h2>'+item.heading+'</h2><div class="prose">'+item.body+'</div><a class="to-text" href="history.html#'+key+'">查看完整演进记录 ↗</a>'
  }else if(id==='directory'){
    html='<small>AI Praxis · 个人白皮书</small><h2>三篇目录</h2><div class="branches">'+regions.map(([name,,keys],i)=>route('region'+i,name+' · '+keys.split(' ').length+' 节')).join('')+'</div><a class="to-text" href="writing.html#ai-praxis">关于 AI 的理解 · 四篇实践笔记 ↗</a>'
  }else if(region){
    const [name,question,ids]=region
    html='<small>长卷导读</small><h2>'+name+'</h2><p>'+question+'</p><div class="branches">'+
      ids.split(' ').map(key=>entry(key,layerNames[key[0]])).join('')+'</div>'
  }else if(id==='seek'){
    html='<small>附录一 · '+questions.length+' 个问题</small><h2>从问题出发</h2><input type="search" id="filter-map" aria-label="搜索问题" placeholder="试试 Skill、验收或工作流"><div class="branches" id="question-list"></div>'
  }else if(q){
    html='<small>'+id.toUpperCase()+'　'+(q.type==='O'?'个人观察或困惑':'推测的风险')+'</small><h2>'+q.text+'</h2><p>我会先查什么</p><blockquote>'+q.check+'</blockquote><div class="branches">'+entry(q.method,'原稿延伸阅读')+'</div>'
  }else if(ch){
    html='<small>'+id.toUpperCase()+'　'+layerNames[id[0]]+'</small><h2>'+ch.title+'</h2><div class="leaf-actions"><button data-focus="'+id+'">查看关联</button><a class="to-text" href="'+edition+'#'+id+'">在全文中阅读 ↗</a></div><div class="prose">'+ch.body+'</div>'+related(ch)+'<a class="to-text" href="contribute.html?from='+id+'">分享实践与反例 ↗</a>'
  }else return
  body.innerHTML=html
  if(id==='seek'){
    const field=select('#filter-map')
    field.value=term
    field.oninput=()=>{term=field.value;questionList()}
    questionList()
  }
  panel.setAttribute('aria-label',body.querySelector('h2').textContent)
  if(!panel.open)panel.showModal()
  panel.scrollTop=0
  select('#dismiss').focus({preventScroll:true})
}
// Each scene and reading step gets a tab-local history entry. Store only
// reading coordinates and identifiers, never the text of a feedback draft.
let depth=0,leafDepth=0,relation='',restoring=false
history.scrollRestoration='manual'
function snapshot(){
  return {scene,depth,leafDepth,relation,term,offsets,left:viewport.scrollLeft,y:scrollY,
    leaf:panel.open?panel.dataset.current:null,top:panel.scrollTop}
}
function remember(){
  if(restoring||!places.childElementCount)return
  history.replaceState({...history.state,journey:snapshot()},'')
}
function advance(){
  depth++
  history.pushState({journey:snapshot()},'')
}
function openPlace(id){
  remember()
  leafDepth++
  panel.dataset.current=id
  present(id)
  advance()
}
async function travel(next,id='',origin,read=false){
  remember()
  panel.close()
  leafDepth=0
  relation=id
  const pending=visit(next,id,origin)
  const ticket=trip
  await pending
  if(ticket!==trip)return
  advance()
  if(read)openPlace(id)
}
async function restore(state){
  restoring=true
  const saved=state||{scene:0,depth:0,leafDepth:0,relation:'',term:'',offsets:[],y:0}
  depth=saved.depth
  leafDepth=saved.leafDepth
  relation=saved.relation
  term=saved.term
  if(!saved.leaf)panel.close()
  clearPreview()
  offsets.splice(0,offsets.length,...saved.offsets)
  const pending=visit(saved.scene,relation)
  const ticket=trip
  await pending
  if(ticket!==trip)return
  if(saved.left!=null)viewport.scrollLeft=saved.left
  if(saved.leaf){
    panel.dataset.current=saved.leaf
    present(saved.leaf)
    panel.scrollTop=saved.top
  }
  window.scrollTo({top:saved.y,behavior:'instant'})
  restoring=false
  remember()
}
function closePanel(){
  remember()
  if(leafDepth>=history.length){panel.close();leafDepth=0;remember()}
  else history.go(-Math.max(1,leafDepth))
}
select('#previous').onclick=()=>{remember();history.back()}
select('#dismiss').onclick=closePanel
panel.oncancel=event=>{event.preventDefault();closePanel()}
panel.onclick=event=>{
  const rect=panel.getBoundingClientRect()
  if(event.target===panel && (event.clientX<rect.left||event.clientY<rect.top))closePanel()
}
document.addEventListener('click',event=>{
  const link=event.target.closest('a[href]')
  if(!link||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return
  if(body.contains(link)&&!link.classList.contains('to-text')){
    const key=link.hash.slice(1)
    if(chaptersById.has(key)||Object.hasOwn(records,key)){
      event.preventDefault()
      openPlace(Object.hasOwn(records,key)?'record-'+key:key)
      return
    }
  }
  remember()
})
addEventListener('pagehide',remember)
addEventListener('popstate',event=>restore(event.state?.journey))
select('.landscape').addEventListener('click',event=>{
  const button=event.target.closest('button')
  if(button?.classList.contains('spot')&&event.detail&&(event.pointerType==='touch'||event.pointerType==='pen'||touch.matches)){
    const seen=button.classList.contains('reveal')
    clearPreview()
    if(!seen){button.classList.add('reveal');return}
  }
  clearPreview()
  if(!button)return
  const {go,visit:destination,focus,locate}=button.dataset
  if(destination)return travel(Number(destination),'',button)
  if(button===guide)return setGuide(!places.classList.contains('show'))
  if(go==='desk'){remember();location.assign('index.html');return}
  if(button.id==='contents')return openPlace(scene?'region'+(scene-1):'directory')
  if(button.id==='seek')return openPlace('seek')
  if(go)return openPlace(go)
  if(focus||locate){
    const id=focus||locate
    travel('fms'.indexOf(id[0])+1,id,button,!!locate)

  }
})
document.addEventListener('keydown',event=>{
  if(event.key!=='Escape'||select('dialog[open]'))return
  if(places.querySelector('.reveal'))clearPreview()
  else if(places.classList.contains('show'))setGuide(false)
  else if(scene)travel(0,'',places.querySelector('[data-visit="0"]'))
})
all('.glide').forEach((el,i)=>{
  el.onclick=()=>viewport.scrollBy({left:(i?1:-1)*viewport.clientWidth*.74,behavior:reduced.matches?'instant':'smooth'})
})
viewport.addEventListener('scroll',()=>{updatePan();if(touch.matches)clearPreview()})
new ResizeObserver(updatePan).observe(viewport)
restore(history.state?.journey)
})()
