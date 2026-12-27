import { readFile, readdir } from 'node:fs/promises'

export const version = 'v0.2.0'
export const source = 'docs/AI-Praxis-' + version + '.md'
export const edition = 'editions/' + version + '.html'
const manuscript = await readFile(source, 'utf8')
const previous = (await readdir('editions')).filter(file =>
  /^v\d+\.\d+\.\d+\.html$/.test(file) && file !== version+'.html'
).sort((a,b)=>b.localeCompare(a,'en',{numeric:true}))
const [opening, ...parts] = manuscript.replace(/^<a id="\w+"><\/a>$/gm,'').split(/^## /m)
const [title, credit, quote] = opening.trim().split('\n\n')
const groups = ['preface','start','foundations','methods','practice','problems','history','growth','references']
const extras = ['case000','changes','record','revision','testing','future']
let extra = 0
function parseBlock(text, id, parent) {
  const [heading,...lines] = text.trim().split('\n')
  const code = heading.match(/^([FMS]\d\d)｜/)?.[1]
  return {id:code?.toLowerCase() || id, parent, heading, title:code ? heading.slice(4) : heading, body:lines.join('\n').trim()}
}
const sections = parts.map((part,i)=>{
  const [text,...children] = part.trim().split(/^### /m)
  const section = parseBlock(text,groups[i])
  section.children = children.map(block=>parseBlock(block,/^[FMS]\d\d｜/.test(block) ? null : extras[extra++],section.id))
  return section
})
export const chapters = sections.flatMap(section=>[section,...section.children])
const byId = new Map(chapters.map(ch=>[ch.id,ch]))
const foundations = byId.get('foundations').children
const methods = byId.get('methods').children
const situations = byId.get('practice').children
const questions = byId.get('problems').body.split('\n').filter(line=>line.startsWith('| P')).map(line=>{
  const [id,type,text,check,ref] = cells(line)
  return {id:id.toLowerCase(),type,text,check,method:ref.match(/#(m\d+)/)[1]}
})
if (!chapters.every(ch=>ch.id) || chapters.length!==byId.size || questions.length!==50 ||
    !questions.every(q=>byId.has(q.method)) || foundations.length!==5 || methods.length!==15 || situations.length!==6) {
  throw Error('请检查原稿章节与问题索引')
}

// 编辑关联只负责导航。问题与方法、现场回看链接直接来自原稿。
const roots = {
  m01:'f02',m02:'f05',m03:'f01',m04:'f02',m05:'f01',
  m06:'f02',m07:'f05',m08:'f03',m09:'f01',m10:'f02',
  m11:'f05',m12:'f05',m13:'f04',m14:'f04',m15:'f04'
}
const trails = {
  m10:['s02'],m12:['s02'],m13:['s02'],m14:['s04'],m03:['s03'],m08:['s01'],m11:['s03']
}
const examples = {
  s02:['skill','反复调优 Skill，为什么效果不见提升？'],
  s03:['trust','六个数据库都通过了，错误藏在哪里？'],
  s04:['reader','保留一件检查工具，值得多花多久？'],
  s06:['topics','当我们开始将创造托付给 AI，选题本身就成为了一种能力'],
  m07:['papers','检查器放过了两篇文章的互换'],
  m11:['forecast','程序改好了，结果却留在昨天'],
  m12:['topics','选题本身就成为了一种能力']
}
const methodGroups = ['打开求解空间','让反馈可以被检验','重新组织分工','让改进经得起复查']
const cuts = [0,5,8,10,15]
const methodNames = ['先求解，再理解','定位主要矛盾','为 LLM 构筑环境','AI + Coding','自主基建','四种反馈条件','验证与反例','复用人的判断','强封装的边界','整个产物的拟合','从模型训练借鉴','AutoResearch','RSI Ready','系统级 RSI','先扩张，再收缩']
const labels = {foundations:'基本认识',methods:'底层方法论',practice:'实践推演',history:'时代记录',growth:'认识演进'}
function link(id,label=byId.get(id).title) {
  return `<a href="${edition}#${id}">${label}</a>`
}
function methodLink(id,question) {
  const context = question ? "?from="+question : ""
  return `<a href="methods.html${context}#${id}">${byId.get(id).heading}</a>`
}
function cells(line) {
  return line.slice(1,-1).split('|').map(s=>s.trim())
}
function inline(text) {
  return text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
    .replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>')
    .replace(/\[([^\]]+)\]\((#[\w-]+|https:\/\/[^)]+)\)/g,(_,label,href)=>
      href.startsWith('#') ? link(href.slice(1),label) : `<a href="${href}">${label}</a>`)
}
function table(lines) {
  const [head, ...rows] = lines.split('\n').filter(line=>!line.startsWith('|---')).map(cells)
  return `<table class="paper-table"><thead><tr>${head.map(cell=>`<th>${cell}</th>`).join('')}</tr></thead>
  <tbody>${rows.map(row=>`<tr${/^P\d+$/.test(row[0]) ? ' id="'+row[0].toLowerCase()+'"' : ''}>${row.map((cell,i)=>`<td data-key="${head[i]}">${inline(cell)}</td>`).join('')}</tr>`).join('')}</tbody></table>`
}
function render(body) {
  if (!body) return ''
  return body.split(/\n\s*\n/).map(block=>{
    if (block.startsWith('|')) return table(block)
    if (block.startsWith('> ')) return '<blockquote>'+inline(block.slice(2))+'</blockquote>'
    if (/^(-|\d+\.) /.test(block)) {
      const tag=block.startsWith('-')?'ul':'ol'
      return '<'+tag+'>'+block.split('\n').map(line=>'<li>'+inline(line.replace(/^(-|\d+\.) /,''))+'</li>').join('')+'</'+tag+'>'
    }
    return '<p>'+inline(block)+'</p>'
  }).join('\n')
}

function corresponding(id) {
  return situations.filter(s=>s.body.includes('(#'+id+')') || trails[id]?.includes(s.id))
}
function connections(ch) {
  const links=[]
  if (roots[ch.id]) {
    links.push(link(roots[ch.id],byId.get(roots[ch.id]).heading))
    links.push(...corresponding(ch.id).map(s=>link(s.id,s.heading)))
    for (const q of questions.filter(q=>q.method===ch.id))
      links.push(`<a href="practice.html#${q.id}">${q.id.toUpperCase()}｜${q.text}</a>`)
  } else if(ch.parent==='foundations'){
    links.push(...methods.filter(m=>roots[m.id]===ch.id).map(m=>methodLink(m.id)))
  } else if(ch.parent==='practice'){
    links.push(...methods.filter(m=>corresponding(m.id).includes(ch)).map(m=>methodLink(m.id)))
  }
  if (examples[ch.id]) {
    const [key,name]=examples[ch.id]
    links.push(`<a href="read/${key}.html">延伸阅读｜${name}</a>`)
  }
  return links.join('')
}

const contents = sections.map(section=>`<div class="toc-group">
  ${link(section.id,section.heading.split('：')[0])}
  ${section.children.map(ch=>link(ch.id,ch.heading)).join('')}
</div>`).join('')

export function fullText() {
  return `<div class="manuscript wrap">
    <aside class="contents"><div class="book-tools"><button id="toggle-toc" aria-expanded="false">目录 ☰</button><button id="size">Aa <span>字号</span></button><button id="share">复制链接</button></div>
    <nav aria-label="章节目录">${contents}</nav></aside>
    <article data-id="${version}" class="paper">
    <div class="edition-title"><h1>${title.slice(2)}</h1><p>${credit}</p>${render(quote)}</div>
    <div class="prose">${chapters.map(ch=>{
      const tag=ch.parent?'h3':'h2'
      const related=connections(ch)
      return `<section id="${ch.id}"><${tag}>${ch.heading}</${tag}>${render(ch.body)}
      ${related ? '<details class="cross"><summary>关联导读</summary>'+related+'<a href="contribute.html?from='+ch.id+'">分享这一节的实践与反例 ↗</a></details>' : ''}</section>`
    }).join('')}</div>
    <div class="choices"><a href="${source}" download>下载 Markdown 原稿 ↓</a><a href="contribute.html">分享实践与反例 ↗</a></div>
    </article></div>`
}

export function explore() {
  return `<div class="wrap atlas">
  <div class="intro-line"><h1>底层方法论</h1><p>${byId.get('methods').body}</p></div>
  <div class="atlas-layout"><aside>
  <select id="choose-method" aria-label="切换方法">${methods.map(m=>`<option value="${m.id}">${m.heading}</option>`).join('')}</select>
  <nav aria-label="方法目录">${methodGroups.map((name,g)=>`<div><h2>${name}</h2>${methods.slice(cuts[g],cuts[g+1]).map(m=>`<a href="methods.html#${m.id}"><small>${m.id.toUpperCase()}</small>${methodNames[methods.indexOf(m)]}</a>`).join('')}</div>`).join('')}</nav>
  </aside><div class="method-text">${methods.map((m,i)=>`<article id="${m.id}">
    <div class="locator"><span>${m.id.toUpperCase()}　/　15</span>${link(m.id,'回到原文 ↗')}</div>
    <h2>${m.title}</h2>
    <div class="field-check" hidden>${questions.filter(q=>q.method===m.id).map(q=>`<a data-question="${q.id}" href="practice.html#${q.id}" hidden><small>← ${q.id.toUpperCase()}　${q.text}</small><strong>${q.check}</strong></a>`).join('')}</div>
    <div class="prose">${render(m.body)}</div>
    <div class="cross"><h3>关联导读 · 从认识到现场</h3>${connections(m)}</div>
    <div class="pager"><a href="contribute.html?from=${m.id}">分享反例 ↗</a><a href="methods.html#${methods[(i+1)%methods.length].id}">${i===14?'回到第一篇':'下一篇 · '+methodNames[i+1]} →</a></div>
  </article>`).join('')}</div></div></div>`
}

function questionCard(q) {
  return `<article id="${q.id}" data-type="${q.type}">
    <div class="question-info">${q.id.toUpperCase()}　·　${q.type==='O'?'个人观察或困惑':'推测的风险'}</div>
    <h3>${q.text}</h3><p>${q.check}</p>
    <div class="cross">${methodLink(q.method,q.id)}${corresponding(q.method).map(s=>link(s.id,s.heading)).join('')}</div>
  </article>`
}

export function problems() {
  return `<div class="wrap problems">
    <div class="intro-line"><h1>从问题出发</h1><p>${byId.get('problems').body.split('\n')[0]}</p></div>
    <div class="filter"><input type="search" id="issue-search" placeholder="搜索现象、问题或方法，例如 Skill" aria-label="搜索五十个问题"><select id="origin" aria-label="按来源筛选"><option value="">全部来源</option><option value="O">个人观察或困惑</option><option value="H">推测的风险</option></select><button id="clear-issues">重置</button></div>
    <div class="locator"><span id="hits" role="status">50 个问题</span>${link('practice','阅读六个实践推演 ↗')}</div>
    <p class="footnote">每个问题的第一条链接来自原稿，后面是按方法关联的实践推演。</p><div class="issue-grid">${questions.map(questionCard).join('')}</div>
    <h2 id="more">延伸阅读 · 实践案例</h2></div>`
}

export function historyPage() {
  const selected=['history','case000','changes','growth','record','revision','testing','future']
  return `<div class="wrap narrow chronology">
    <div class="intro-line"><h1>认识怎样改变</h1><p>2026 年 12 月　·　Coding 赋能　·　${version} 候选稿</p></div>
    <div class="history-links">${['history','case000','changes','growth','future'].map((id,i)=>`<a href="history.html#${id}">${['当时的处境','Case 000','七项变化','演进方式','写给 2028'][i]}</a>`).join('')}</div>
    <div class="prose">${selected.map(id=>`<section id="${id}"><h2>${byId.get(id).heading}</h2>${render(byId.get(id).body)}</section>`).join('')}</div>
    <h2>版本与材料</h2><div class="cross"><a href="${edition}">${version} 候选稿 · 2026 年 12 月 27 日</a><a href="${source}" download>下载 Markdown 原稿 ↓</a>
    ${previous.map(file=>`<a href="editions/${file}">${file.slice(0,-5)} · 历史正文</a>`).join('')}
    <a href="archive.html">早期网站试作与研究记录 →</a></div><p class="footnote">原稿中提到的 v0.1.0 初稿见 Case 000 的回顾。早期网站试作独立存档。</p></div>`
}

export function pathsHome() {
  const names=['基本认识','底层方法论','具体实践知识']
  const decks=[foundations,methods,situations]
  return `<div class="hero"><div class="wrap cover">
    <div class="eyebrow">个人白皮书 <span></span> ${version} 候选稿</div>
    <h1>AI 时代的<br>认识与实践</h1>
    <p>${quote.slice(2)}</p>
    <div class="choices"><a href="${edition}" class="action primary">开始阅读　→</a><a class="action" href="practice.html">从问题出发　↗</a></div>
    <a id="resume" hidden></a>
  </div></div>
  <div class="wrap paths">
    <div class="section-head"><h2>认识的三个层次</h2><a href="${edition}#start">阅读指引 ↗</a></div>
    <div class="layers">${decks.map((list,i)=>`<a class="layer" href="${[edition+'#foundations','methods.html',edition+'#practice'][i]}">
      <img src="assets/${['scale','lens','maze'][i]}.webp" alt="">
      <div><small>${['第一篇','第二篇','第三篇'][i]}　·　${list.length} 节</small><h3>${names[i]} ↗</h3>
      <p>${['谁在求解，谁获得收益','我现在会怎样做','回到现场，我会先改变什么'][i]}</p></div></a>`).join('')}</div>
    <section class="journey"><div class="section-head"><h2>从一个困惑开始</h2><a href="practice.html">全部 50 个问题 ↗</a></div>
    <div class="routes">${[1,2,3,4,5,0].map(i=>{
      const s=situations[i]
      return `<details ${i===1?'open':''}><summary>${s.title}</summary><p>${s.body.split('\n')[0]}</p>
      <div class="cross">${link(s.id,'读完整推演 →')}${methods.filter(m=>s.body.includes('(#'+m.id+')')).map(m=>methodLink(m.id)).join('')}</div></details>`
    }).join('')}</div></section>
  </div>`
}

export const indexEntries = [
  ...chapters.map(ch=>({title:ch.heading,text:ch.body,url:edition+'#'+ch.id,label:labels[ch.parent]||'白皮书'})),
  ...questions.map(q=>({title:q.id.toUpperCase()+'｜'+q.text,text:q.check+' '+byId.get(q.method).heading,url:'practice.html#'+q.id,label:'问题'}))
]

// 三层题签直接对应正文的三篇，数量与内容均来自原稿。
const regions = [
  ['基本认识','谁在求解，谁在改变条件，谁获得收益',foundations],
  ['底层方法论','我现在会怎样做',methods],
  ['具体实践知识','回到现场，我会先改变什么？以下是从个人经历出发写成的实践推演。',situations]
].map(([name,question,list])=>[name,question,list.map(ch=>ch.id).join(' ')])

export function scrollHome() {
  const nodes = [...foundations,...methods,...situations].map(ch=>{
    const related = []
    if (roots[ch.id]) {
      related.push([roots[ch.id],'基本认识 · 导读'])
      for (const s of corresponding(ch.id)) {
        related.push([s.id,s.body.includes('(#'+ch.id+')')?'原文回看此方法':'关联现场 · 导读'])
      }
    } else if (ch.parent==='foundations') {
      for (const m of methods.filter(m=>roots[m.id]===ch.id)) related.push([m.id,'关联方法 · 导读'])
    } else {
      for (const match of ch.body.matchAll(/\(#([mf]\d+)\)/g)) related.push([match[1],'原文回看'])
      for (const m of methods.filter(m=>trails[m.id]?.includes(ch.id))) related.push([m.id,'关联方法 · 导读'])
    }
    const index=methods.indexOf(ch)
    const short=index>=0 ? methodNames[index] : ({
      f01:'智能生产力',f02:'人、模型与环境',f03:'人的位置',f04:'时位',f05:'调查与实践',
      s01:'开发前的选择',s02:'反复调优 Skill',s03:'验收与交付',s04:'旧流程的去留',s05:'值得做的事',s06:'写作与选题'
    })[ch.id]
    return {id:ch.id,title:ch.title,short,body:render(ch.body),related,example:examples[ch.id]}
  })
  const assigned=regions.flatMap(region=>region[2].split(' '))
  if (assigned.length!==nodes.length || nodes.some(node=>!assigned.includes(node.id))) throw Error('长卷分区未覆盖原稿')
  const records=Object.fromEntries(['history','case000','changes','growth','record','revision','testing','future'].map(id=>{
    const chapter=byId.get(id)
    return [id,{heading:chapter.heading,body:render(chapter.body)}]
  }))
  const data=JSON.stringify({nodes,regions,questions,edition,records,preface:render(byId.get("preface").body)}).replaceAll('<','\\u003c')
  return `<div class="landscape">
    <div class="pan"><div class="painting" data-scene="0">
      <img class="vista" src="assets/landscape-0.webp" alt="朱日照见云中孤亭、林间书院与柳下渡口，松下一人望向孤帆">
      <div class="places"></div>
    </div></div>
    <div class="mapbar">
      <div class="caption">
        <small>AI PRAXIS　/　${version}</small>
        <h1>AI 时代的认识与实践</h1>
      </div>
      <div class="directions">
        <span class="hint" aria-live="polite"></span>
        <div class="way">
          <button class="glide" aria-label="向左展开长卷">←</button>
          <button id="guide" aria-pressed="false">加深浮雕</button>
          <button id="contents">三篇目录</button>
          <button id="seek">从问题出发</button>
          <button class="glide" aria-label="向右展开长卷">→</button>
        </div>
      </div>
      <div class="read-actions"><a href="${edition}">阅读全文　↗</a><a id="resume" hidden></a></div>
    </div>
    <div class="paths" hidden></div>
    <dialog class="leaf" aria-label="长卷导读"><div class="leaf-bar"><button id="previous">← 上一步</button><button id="dismiss" aria-label="收起导读">×</button></div><div id="leaf-body"></div></dialog>
    <script id="scroll-data" type="application/json">${data}</script>
  </div>`
}
