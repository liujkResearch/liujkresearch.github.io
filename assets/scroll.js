;(() => {
const {nodes,regions,questions,edition}=JSON.parse(select('#scroll-data').textContent)
const chaptersById=new Map(nodes.map(item=>[item.id,item]))
const panel=select('.leaf')
const body=select('#leaf-body')
const painting=select('.painting')
const places=select('.places')
const viewport=select('.pan')
const layerNames={f:'基本认识',m:'底层方法论',s:'具体实践知识 · 实践推演'}

let stack=[]
let term=''

const vista=select('.vista')
const hint=select('.hint')
const paths=select('.paths')
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const scenes=['山水长卷','云崖石刻','阁中藏卷','渡口行舟']
const instructions=['点选崖壁、匾额或石碑，走入三篇','点选石刻，阅读五项基本认识','每卷三题，点选一行阅读方法','点选船帆，阅读六则实践推演']
// Coordinates in the original paintings, normalized to 918 × 428.
// Each inscription specifies its center, hit area and type size.
const surfaces=[
 [[179,111,97,151,27],[445,179,176,40,21],[816,256,76,159,19]],
 [[112,222,80,146,21],[287,250,80,148,16],[455,224,99,174,21],[614,256,83,133,21],[813,239,80,142,20]],
 [181,320,459,598,737].flatMap(x=>[30,0,-30].map(dx=>[x+dx,191,30,204,14])),
 [[102,215,96,128,15],[253,230,83,104,12],[384,208,89,125,16],[541,235,79,96,12],[675,214,79,112,14],[822,231,85,104,14]]
]
const images=surfaces.map((_,i)=>{
  const img=new Image()
  img.src='assets/journey-'+i+'.webp'
  return img
})
let scene=0,trip=0
const offsets=[0,0,0,0]
function place(box,caption,attrs){
  const [x,y,w,h,size]=box
  const el=document.createElement('button')
  Object.assign(el.dataset,attrs)
  el.className=attrs.visit?'gate':'concept'
  el.style.cssText='left:'+x/9.18+'%;top:'+y/4.28+'%;width:'+w/9.18+'%;height:'+h/4.28+'%;--size:'+size/9.18+'cqw'
  const ch=chaptersById.get(attrs.go)
  if(ch){
    const number=document.createElement('small')
    number.textContent=ch.id.toUpperCase()
    el.append(number)
    el.setAttribute('aria-label',ch.title)
  }
  el.append(document.createTextNode(caption))
  const explain=()=>hint.textContent=ch?ch.title:scenes[attrs.visit]+'　·　'+regions[attrs.visit-1][2].split(' ').length+' 节'
  el.onpointerenter=el.onfocus=explain
  el.onpointerleave=el.onblur=guide
  places.append(el)
}
function guide(){
  hint.textContent=(viewport.scrollWidth>viewport.clientWidth+1?'左右滑动 · ':'')+instructions[scene]
}
function updatePan(){
  const max=viewport.scrollWidth-viewport.clientWidth
  all('.glide').forEach((el,i)=>{
    el.hidden=max<=1
    el.disabled=i?viewport.scrollLeft>=max-1:viewport.scrollLeft<=1
  })
}
function describe(id){
  paths.hidden=!id
  paths.replaceChildren()
  if(!id)return
  const ch=chaptersById.get(id)
  const label=document.createElement('strong')
  label.textContent=ch.short+'　→'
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
async function visit(next,id='',animate=true){
  const ticket=++trip
  const old=scene
  const point=surfaces[0][(next||old||1)-1]
  const origin=point[0]/9.18+'% '+point[1]/4.28+'%'
  const motion=animate&&!reduced.matches&&old!==next
  painting.getAnimations().forEach(a=>a.cancel())
  painting.style.transformOrigin=origin
  if(motion){
    const exit=painting.animate([{opacity:1,transform:'scale(1)'},{opacity:.12,transform:'scale('+(old? .91:1.43)+')'}],{duration:330,fill:'forwards',easing:'ease-in'})
    await exit.finished.catch(()=>{})
    exit.cancel()
  }
  if(ticket!==trip)return
  offsets[old]=viewport.scrollLeft
  scene=next
  painting.dataset.scene=String(scene)
  vista.src=images[scene].src
  vista.alt=scene?scenes[scene]+' · '+regions[scene-1][0]:'云崖上的石刻、山间的藏书阁与渡口的石碑'
  places.replaceChildren()
  if(scene){
    const [name,,keys]=regions[scene-1]
    select('.caption h1').textContent=scenes[scene]+' · '+name
    keys.split(' ').forEach((key,i)=>place(surfaces[scene][i],chaptersById.get(key).short,{go:key}))
  }else{
    select('.caption h1').textContent='AI 时代的认识与实践'
    regions.forEach(([name],i)=>place(surfaces[0][i],name,{visit:i+1}))
  }
  select('#home-map').hidden=!scene
  select('#contents').textContent=scene?'本篇目录':'三篇目录'
  const target=id&&places.querySelector('[data-go="'+id+'"]')
  if(target)target.classList.add('chosen')
  viewport.scrollLeft=target?target.offsetLeft-viewport.clientWidth/2:offsets[scene]
  describe(id)
  if(id)paths.scrollIntoView({block:'nearest',behavior:'instant'})
  guide()
  updatePan()
  if(motion)painting.animate([{opacity:.2,transform:'scale('+(next? .96:1.3)+')'},{opacity:1,transform:'scale(1)'}],{duration:470,easing:'ease-out'})
  if(animate){
    const first=target||[...places.children].find(el=>el.offsetLeft>=viewport.scrollLeft&&el.offsetLeft<=viewport.scrollLeft+viewport.clientWidth)
    if(first&&document.activeElement.matches(':focus-visible'))first.focus({preventScroll:true})
  }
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
  if(id==='directory'){
    html='<small>AI Praxis · 个人白皮书</small><h2>三篇目录</h2><div class="branches">'+regions.map(([name,,keys],i)=>route('region'+i,name+' · '+keys.split(' ').length+' 节')).join('')+'</div>'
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
  select('#previous').textContent=stack.length?'← 返回上一步':'← 回到长卷'
  panel.setAttribute('aria-label',body.querySelector('h2').textContent)
  if(!panel.open)panel.showModal()
  panel.scrollTop=0
  select('#dismiss').focus({preventScroll:true})
}
function openPlace(id){
  if(panel.open)stack.push({id:panel.dataset.current,scroll:panel.scrollTop})
  panel.dataset.current=id
  present(id)
}
function closePanel(){
  stack=[]
  panel.close()
}
select('#previous').onclick=()=>{
  const prior=stack.pop()
  if(!prior)return closePanel()
  panel.dataset.current=prior.id
  present(prior.id)
  panel.scrollTop=prior.scroll
}
select('#dismiss').onclick=closePanel
panel.oncancel=closePanel
panel.onclick=event=>{
  if(event.target===panel && event.clientX<panel.getBoundingClientRect().left)closePanel()
}
select('.landscape').addEventListener('click',event=>{
  const button=event.target.closest('button')
  if(!button)return
  const {go,visit:destination,focus,locate}=button.dataset
  if(destination)return visit(Number(destination))
  if(button.id==='home-map')return visit(0)
  if(button.id==='contents')return openPlace(scene?'region'+(scene-1):'directory')
  if(button.id==='seek')return openPlace('seek')
  if(go)return openPlace(go)
  if(focus||locate){
    const id=focus||locate
    if(panel.open)closePanel()
    visit('fms'.indexOf(id[0])+1,id)

  }
})
document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&scene&&!select('dialog[open]'))visit(0)
})
all('.glide').forEach((el,i)=>{
  el.onclick=()=>viewport.scrollBy({left:(i?1:-1)*viewport.clientWidth*.74,behavior:reduced.matches?'instant':'smooth'})
})
viewport.addEventListener('scroll',updatePan)
new ResizeObserver(()=>{updatePan();guide()}).observe(viewport)
visit(0,'',false)
})()
