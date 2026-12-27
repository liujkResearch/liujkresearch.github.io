const {nodes,regions,questions,edition}=JSON.parse(select('#scroll-data').textContent)
const chaptersById=new Map(nodes.map(item=>[item.id,item]))
const panel=select('.leaf')
const body=select('#leaf-body')
const painting=select('.painting')
const places=select('.places')
const viewport=select('.pan')
const layerNames={f:'基本认识',m:'底层方法论',s:'具体实践知识 · 实践推演'}
let layer='all'
let stack=[]
let term=''
const regionPins=[[42,28],[68,52],[54,80]]
const edges=[]
for(const item of nodes){
  for(const [id,note] of item.related){
    const prior=edges.find(e=>e.a===id&&e.b===item.id)
    if(!prior)edges.push({a:item.id,b:id,original:note.includes('原文')})
    else if(note.includes('原文'))prior.original=true
  }
}

function selectLayer(key) {
  layer=key
  const graph=key!=='all'
  for(const button of all('[data-layer]')) button.setAttribute('aria-pressed',String(button.dataset.layer===(graph?'graph':'all')))
  painting.classList.toggle('focused',graph)
  select('.inscription').hidden=graph
  select('.map-caption').hidden=!graph
  places.replaceChildren()
  regions.forEach(([name,question,keys],i)=>{
    const ids=keys.split(' ')
    if (!graph) {
      const pin=document.createElement('button')
      pin.className='pin'
      pin.dataset.go='region'+i
      const [x,y]=regionPins[i]
      pin.style.left=x+'%'
      pin.style.top=y+'%'
      pin.innerHTML='<span><small>第'+['一','二','三'][i]+'篇</small>'+name+'<em>'+ids.length+' 节</em></span><i></i>'
      places.append(pin)
      return
    }
    const row=document.createElement('div')
    row.className='level'
    const label=document.createElement('button')
    label.dataset.go='region'+i
    label.textContent=name
    row.append(label)
    const grid=document.createElement('div')
    for(const id of ids){
      const pin=document.createElement('button')
      pin.dataset.go=id
      pin.className='concept'
      pin.innerHTML='<small>'+id.toUpperCase()+'</small>'+chaptersById.get(id).short
      pin.onmouseenter=pin.onfocus=()=>draw(id)
      pin.onmouseleave=pin.onblur=()=>draw()
      grid.append(pin)
    }
    row.append(grid)
    places.append(row)
  })
  viewport.scrollLeft=0
  updatePan()
  draw()
  const focus=all('.concept').find(button=>button.dataset.go===key)
  if(focus) viewport.scrollLeft=focus.offsetLeft-viewport.clientWidth/2+focus.offsetWidth/2
}
function draw(hover) {
  const canvas=painting.querySelector('canvas')
  const ratio=Math.min(devicePixelRatio,2)
  canvas.width=painting.clientWidth*ratio
  canvas.height=painting.clientHeight*ratio
  const ctx=canvas.getContext('2d')
  ctx.scale(ratio,ratio)
  const pins=all('.pin')
  if(layer==='all'){
    ctx.beginPath()
    pins.forEach((p,i)=>{
      if(i===0) ctx.moveTo(p.offsetLeft,p.offsetTop)
      else {
        const last=pins[i-1]
        const middle=(last.offsetTop+p.offsetTop)/2
        ctx.bezierCurveTo(last.offsetLeft,middle,p.offsetLeft,middle,p.offsetLeft,p.offsetTop)
      }
    })
    ctx.lineWidth=2
    ctx.setLineDash([5,6])
    ctx.strokeStyle='#fff7de'
    ctx.shadowColor='#3c312CCC'
    ctx.shadowBlur=4
    ctx.stroke()
    return
  }
  const selected=hover || (chaptersById.has(layer)?layer:null)
  const buttons=new Map(all('.concept').map(b=>[b.dataset.go,b]))
  const highlighted=new Set([selected])
  for(const edge of edges){
    if(selected && edge.a!==selected && edge.b!==selected)continue
    const a=buttons.get(edge.a),b=buttons.get(edge.b)
    highlighted.add(edge.a)
    highlighted.add(edge.b)
    const start=a.offsetTop<b.offsetTop?a:b
    const end=start===a?b:a
    const x=start.offsetLeft+start.offsetWidth/2,y=start.offsetTop+start.offsetHeight
    const u=end.offsetLeft+end.offsetWidth/2,v=end.offsetTop
    const mid=(y+v)/2
    ctx.beginPath()
    ctx.moveTo(x,y)
    ctx.bezierCurveTo(x,mid,u,mid,u,v)
    ctx.setLineDash(edge.original?[]:[5,4])
    ctx.strokeStyle=selected?'#a23f22':edge.original?'#183c3a77':'#a3412666'
    ctx.lineWidth=selected?2.3:1.35
    ctx.stroke()
  }
  for(const [id,button] of buttons){
    button.classList.toggle('hub',id===selected)
    button.classList.toggle('dim',!!selected&&!highlighted.has(id))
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
  if(!button)return
  if(button.dataset.layer)selectLayer(button.dataset.layer)
  if(button.dataset.go)openPlace(button.dataset.go)
  if(button.id==='seek')openPlace('seek')
  if(button.dataset.focus){
    closePanel()
    selectLayer(button.dataset.focus)
  }
  if(button.id==='overview')selectLayer('graph')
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
new ResizeObserver(updatePan).observe(viewport)
new ResizeObserver(()=>draw()).observe(painting)
selectLayer('all')
