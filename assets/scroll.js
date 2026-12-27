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

const edges=[]
for(const item of nodes){
  for(const [id,note] of item.related){
    const prior=edges.find(e=>e.a===id&&e.b===item.id)
    if(!prior)edges.push({a:item.id,b:id,original:note.includes('原文')})
    else if(note.includes('原文'))prior.original=true
  }
}

const compact=matchMedia('(max-width:700px)')
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const hint=select('.hint')
const follow=select('#follow')
const marks=new Map()
let pinned='',active='',frame
const positions=[
  [14,10,15,19,12],
  [44,49,42,52,46,40,50,43,52,45,39,48,43,51,45],
  [81,89,82,87,79,88]
]
function layout(){
  const narrow=compact.matches
  regions.forEach(([name,question,keys],i)=>{
    const ids=keys.split(' ')
    const chapter=select('[data-go=region'+i+']')
    chapter.style.left=(narrow?6:25)+'%'
    chapter.style.top=(narrow?[32,56,83]:[14,47,84])[i]+'%'
    const start=narrow?[22,12,16][i]:[34,30,33][i]
    const end=[92,96,93][i]
    ids.forEach((id,j)=>{
      const mark=marks.get(id)
      mark.style.left=(start+(end-start)*j/(ids.length-1))+'%'
      mark.style.top=(narrow&&i===0&&j===0?17:positions[i][j]??[14,47,84][i])+'%'
    })
  })
  draw(active,false)
  updatePan()
}
function addMark(id,style,html,label){
  const el=document.createElement('button')
  el.className=style
  el.dataset.go=id
  el.innerHTML=html
  el.setAttribute('aria-label',label)
  places.append(el)
  return el
}
for(const [i,[name,question,keys]] of regions.entries()){
  addMark('region'+i,'chapter','<b>'+['一','二','三'][i]+'</b>'+name,name+'目录')
  for(const id of keys.split(' ')){
    const ch=chaptersById.get(id)
    const el=addMark(id,'concept '+id[0],'<i></i>'+ch.short,ch.title)
    marks.set(id,el)
    el.onpointerenter=e=>{if(e.pointerType==='mouse')draw(id)}
    el.onpointerleave=e=>{if(e.pointerType==='mouse'&&!panel.open)draw(pinned)}
    el.onfocus=()=>{if(el.matches(':focus-visible'))draw(id)}
    el.onblur=()=>draw(pinned)
  }
}
function draw(id,animate=true){
  active=id
  cancelAnimationFrame(frame)
  const canvas=painting.querySelector('canvas')
  const ratio=Math.min(devicePixelRatio,2)
  const w=painting.clientWidth,h=painting.clientHeight
  if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){
    canvas.width=w*ratio
    canvas.height=h*ratio
  }
  const ctx=canvas.getContext('2d')
  ctx.setTransform(ratio,0,0,ratio,0,0)
  const paths=[]
  const neighbors=new Set()
  const center=el=>[el.offsetLeft,el.offsetTop]
  if(id)for(const edge of edges){
    if(edge.a!==id&&edge.b!==id)continue
    const other=edge.a===id?edge.b:edge.a
    neighbors.add(other)
    const [x,y]=center(marks.get(id)),[u,v]=center(marks.get(other))
    const path=new Path2D()
    path.moveTo(x,y)
    path.bezierCurveTo(x,y+(v-y)*.58,u,v-(v-y)*.58,u,v)
    paths.push({path,original:edge.original})
  }
  for(const [key,mark] of marks){
    mark.classList.toggle('hub',key===id)
    mark.classList.toggle('linked',neighbors.has(key))
    mark.classList.toggle('dim',!!id&&id!==key&&!neighbors.has(key))
  }
  hint.textContent=id?(pinned===id?'再点题名阅读 · 点空白复原':chaptersById.get(id).title):
    matchMedia('(pointer:coarse)').matches?'滑动看长卷 · 轻触看关联':w>viewport.clientWidth?'横移长卷 · 悬停看关联':'悬停题名看关联，点击阅读'
  const beyond=[...neighbors].filter(key=>{
    const el=marks.get(key)
    const x=el.offsetLeft-viewport.scrollLeft
    return x<el.offsetWidth/2||x>viewport.clientWidth-el.offsetWidth/2
  })
  follow.hidden=!beyond.length||id!==pinned
  if(!follow.hidden){
    const next=beyond[0]
    follow.textContent='循迹至 '+chaptersById.get(next).short+' ↗'
    follow.onclick=()=>trace(next,true)
  }
  const paint=t=>{
    ctx.clearRect(0,0,w,h)
    ctx.lineCap='round'
    for(const {path,original} of paths){
      ctx.setLineDash(original?[]:[4,5])
      ctx.lineWidth=1.9
      ctx.shadowColor='#fff4d7'
      ctx.shadowBlur=4
      ctx.strokeStyle=original?'#863218':'#98421f'
      ctx.stroke(path)
    }
    if(t<1){
      ctx.globalCompositeOperation='destination-in'
      const [x,y]=center(marks.get(id))
      const r=Math.hypot(w,h)*t
      const fade=ctx.createRadialGradient(x,y,0,x,y,r)
      fade.addColorStop(.85,'black')
      fade.addColorStop(1,'transparent')
      ctx.fillStyle=fade
      ctx.fillRect(0,0,w,h)
      ctx.globalCompositeOperation='source-over'
    }
  }
  if(!id||!animate||reduced.matches)return paint(1)
  const start=performance.now()
  const step=now=>{
    const t=Math.min(1,Math.max(.01,(now-start)/540))
    paint(t)
    if(t<1)frame=requestAnimationFrame(step)
  }
  step(start)
}
function trace(id,move=false){
  pinned=id
  draw(id)
  if(id&&move)viewport.scrollTo({left:marks.get(id).offsetLeft-viewport.clientWidth/2,behavior:reduced.matches?'instant':'smooth'})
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
  if(region){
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
  if(!button){
    if(event.target.closest('.painting'))trace('')
    return
  }
  if(button.classList.contains('concept')){
    const id=button.dataset.go
    if(event.pointerType==='touch'||event.pointerType==='pen'||(event.detail&&matchMedia('(pointer:coarse)').matches)){
      if(pinned!==id)return trace(id)
    }
    pinned=''
    draw('',false)
  }
  if(button.dataset.go)openPlace(button.dataset.go)
  if(button.id==='seek')openPlace('seek')
  if(button.dataset.focus){
    closePanel()
    trace(button.dataset.focus,true)
  }
})
document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&!panel.open)trace('')
})
all('.glide').forEach((button,i)=>{
  button.onclick=()=>viewport.scrollBy({left:(i?1:-1)*viewport.clientWidth*.72,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
})
function updatePan() {
  const max=viewport.scrollWidth-viewport.clientWidth
  for(const [i,button] of all('.glide').entries()){
    button.hidden=max<=1
    button.disabled=i?viewport.scrollLeft>=max-1:viewport.scrollLeft<=1
  }
}
viewport.addEventListener('scroll',updatePan)
viewport.addEventListener('scrollend',()=>{if(pinned&&active===pinned)draw(pinned,false)})
new ResizeObserver(layout).observe(painting)
new ResizeObserver(updatePan).observe(viewport)
compact.onchange=layout
layout()
})()
