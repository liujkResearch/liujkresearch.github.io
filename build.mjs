import { edition, version, chapters, fullText, scrollHome, pathsHome, problems, explore, historyPage, indexEntries } from './content/praxis.mjs'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { objects } from './content/desk.mjs'
import { author, projects, writing } from './content/portfolio.mjs'
import { book } from './content/book.mjs'
import { cases } from './content/practice.mjs'
import { ideas as methods } from './content/ideas.mjs'
import { topics } from './content/topics.mjs'
import { notes, history } from './content/notes.mjs'

const ideas = [topics, ...methods]
const editions = [book]
const articles = [...cases, ...ideas, ...notes]
const items = new Map([...editions, ...articles].map(item => [item.id, item]))
if (items.size !== editions.length + articles.length) throw Error('内容编号重复')
const personalNav = { index:'首页', projects:'项目与作品', writing:'文章', about:'关于我' }
const nav = { praxis:'项目首页', book:'阅读全文', methods:'方法探索', practice:'问题索引', history:'演进记录' }
const git = 'https://github.com/liujkResearch/liujkresearch.github.io'
const escape = text => String(text).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const paths = {
  arrow:'M4 12h16m-7-7 7 7-7 7',
  down:'M12 3v17m-7-7 7 7 7-7',
  search:'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0Zm-2 6 5 5',
  moon:'M21 14A9.5 9.5 0 0 1 10 3a9.5 9.5 0 1 0 11 11Z',
  sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
  menu:'M3 6h18M3 12h18M3 18h18',
  close:'M5 5l14 14M5 19 19 5',
  link:'M10 14l4-4m-5 1-4 4a4 4 0 0 0 6 6l4-4m0-4 4-4a4 4 0 0 0-6-6L9 7',
  copy:'M8 8h13v13H8zM16 8V3H3v13h5',
  list:'M8 5h13M8 12h13M8 19h13M3 5h.1M3 12h.1M3 19h.1'
}
const icon = name => `<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`
const mark = '<svg width="39" height="34" viewBox="0 0 42 36" aria-hidden="true" fill="currentColor"><path d="M0 32 17 3l4 7L8 32zM12 32 24 12l4 7-8 13zM24 32l6-10 6 10z"/><circle fill="#d55b33" cx="33" cy="8" r="5"/></svg>'
const signature = `<a class="brand signature" href="index.html">${author.name}<i></i></a>`
const projectBrand = `<div class="identity">${signature}<a class="brand" href="praxis.html">${mark}AI Praxis</a></div>`
const action = (href, label, type='') => `<a class="action ${type}" href="${href}">${label}${icon('arrow')}</a>`
const url = item => item.sections ? 'editions/'+item.id+'.html' : 'read/'+item.id+'.html'
const section = (label, href, link) => `<div class="section-head"><h2>${label}</h2>${href ? action(href,link) : ''}</div>`
const caption = item => item.sections ? '第 '+item.id+' 版' : item.label
const category = item => item.sections ? 'book' : cases.includes(item) ? 'practice' : 'ideas'
const sub = item => item.date ? item.date.replaceAll('-',' . ') : ''
const status = item => `<span class="meta">${caption(item)}${item.date ? '　·　'+sub(item) : ''}</span>`

function page(title, active, main, description, path) {
  const base = path.includes('/') ? '../' : './'
  const personal = Object.hasOwn(personalNav,active)
  const classic = path === 'classic.html'
  const panorama = path === 'praxis.html'
  const projectHome = classic ? 'classic.html' : 'praxis.html'
  const links = Object.entries(active === 'about' ? {index:'书桌', praxis:'AI Praxis', about:'关于我'} : personal ? personalNav : nav).map(([id,name]) => {
    const href = id === 'book' ? edition : id === 'praxis' ? projectHome : id+'.html'
    return `<a href="${href}"${active === id ? ' aria-current="page"' : ''}>${name}</a>`
  }).join('')
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<base href="${base}">
<title>${escape(title)} · ${personal ? author.name : "AI Praxis"}</title>
<meta name="description" content="${escape(description)}">
<link rel="icon" href="assets/${personal ? "initial" : "mark"}.svg">
<link rel="stylesheet" href="assets/site.css">${personal ? '' : '\n<link rel="stylesheet" href="assets/praxis.css">'}
<script src="assets/${active === 'index' ? 'desk' : 'site'}.js" defer></script>${personal ? '' : '\n<script src="assets/praxis.js" defer></script>'}
${panorama ? '<link rel="stylesheet" href="assets/scroll.css"><script src="assets/scroll.js" defer></script>' : ''}</head>
${active === 'index' ? '<body class="desk"><main aria-label="LJK 的互动书桌">'+main+'</main>' : `<body class="${personal ? "personal " : ""}${active}">
<a class="skip" href="${path}#main">跳到正文</a>
<header><div class="wrap bar">${personal ? signature : projectBrand}
<nav id="navigation" aria-label="主导航">${links}</nav>
<div class="tools">${active === 'praxis' ? '\n<a class="swap" href="'+(classic ? 'praxis.html' : 'classic.html')+'">⇄ '+(classic ? '山水长卷' : '经典版')+'</a>\n' : '\n'}<button id="find" aria-label="搜索全站">${icon('search')}<span>搜索</span></button>
<button id="theme" aria-label="切换明暗模式">${icon('moon')}${icon('sun')}</button>
<button id="menu" aria-label="展开导航" aria-expanded="false" aria-controls="navigation">${icon('menu')}</button>
</div></div></header>
<main id="main">${main}</main>
<footer><div class="wrap">${signature}<span>liujkResearch</span>${personal ? '<a href="about.html">关于我</a>' : '<a href="contribute.html">分享实践与反例</a>'}<a href="${personal ? author.profile : git}">GitHub ↗</a></div></footer>
<dialog id="search"><form method="dialog"><label for="query">${icon('search')}</label><input type="search" id="query" placeholder="搜索问题、认识和实践记录" aria-label="搜索问题、认识和实践记录" autocomplete="off"><button aria-label="关闭">${icon('close')}</button></form><div id="results"></div></dialog>
<div role="status" id="message"></div>`}
</body></html>`
}

function card(item) {
  const lines = item.title.split('，')
  return `<a class="card" href="${url(item)}">
  <div><span class="meta">${item.label}</span><h3>${lines.join('，<br>')}</h3>${icon('arrow')}</div>
  <img src="assets/${item.art}.webp" width="160" height="160" alt=""></a>`
}

function row(item) {
  return `<a href="${item.url ?? url(item)}" class="row">${status(item)}<div><h3>${item.title}</h3><p>${item.intro}</p></div>${icon('arrow')}</a>`
}

function group(title, list, id) {
  return `<section id="${id}">${section(title)}${list.map(row).join('')}</section>`
}

function projectList() {
  return projects.map(project => `<a class="project" href="${project.href}">
    <img src="${project.image}" alt="">
    <div><span class="meta">${project.kind}</span>
    <h3>${project.name}</h3><h4>${project.subtitle}</h4>
    <p>${project.description}</p><span class="action">进入项目 ${icon('arrow')}</span></div>
  </a>`).join('')
}

function personalHome() {
  const links = objects.map(({title,href,pin,outline}) => {
    const [x,y] = pin
    const path = outline.split(' ').map(point => {
      const [left,top] = point.split(',')
      return (left / 17.74)+'% '+(top / 8.87)+'%'
    }).join(',')
    return `<a class="object" href="${href}" aria-label="${title}" style="--shape:polygon(${path});--x:${x/17.74}%;--y:${y/8.87}%"><i></i></a>`
  }).join('\n')
  return `<div class="room"><div class="scene">
    <img src="assets/studio.webp" width="1774" height="887" alt="LJK 的书桌，台灯、书本、电脑和一只望向山间的猫" draggable="false">
    ${links}
  </div></div>
  <a class="destination" hidden tabindex="-1"></a>
  <p class="guide"><span>将鼠标悬停在书堆或黑猫上，点击进入</span><span>轻触书堆或黑猫查看，再点一次进入</span></p>`
}

function about() {
  return `<div class="wrap narrow">${heading('关于我', '你好，我是 '+author.name+'。')}
  <div class="prose"><p>我想弄明白，当一个人可以把想法交给 AI 去尝试，哪些原本做不到的事会变得可行？还有哪些判断，需要自己来做？</p>
  <p>有时我从一个很小的问题开始。比如，AI 交来一份看似正确的结果，我怎样才能看出它错在哪里？我会试着改变一个条件，看看答案跟着发生了什么变化。</p>
  <p>我把这些尝试写进了第一个项目 <a href="praxis.html">AI Praxis</a>。有些想法还在形成，有些已经被后来的实践改变。这里也会收录我在其他方向的创作。</p>
  <h2>交流</h2><p>如果你有不同的经验，欢迎带着当时的条件和实际结果来交流。</p>
  <div class="choices">${action('contribute.html','分享实践与反例')}<a href="${author.profile}">GitHub ↗</a></div>
  </div></div>`
}

const seriesPath = 'read/ai-praxis/index.html'
const series = await Promise.all([
  ['01-ai-boundaries', '从一次没有传到下游的撤销决定，看 AI 做事的难度藏在哪里。'],
  ['02-personal-runtime', '一次叫停之后，个人 AI 要留下哪些记录，才能在下一次任务里用上它？'],
  ['03-wooden-ox', '试着改变两袋货的卸货顺序，看看人需要用多大的力托住车把。'],
  ['04-Delegating-to-AI', '给计时器加一个关闭按钮，能找回修改前的版本吗？一次验收让我重新想了想，怎样把任务交给 AI。'],
  ['05-benchmark', '32 组实验做完了 15 组。我想知道的是，凭什么决定继续做第 16 组？', '2026-12-30'],
  ['06-methods', '上一次我希望 AI 先问我，下一次我却希望它先别问。两次之间，究竟缺了什么？', '2026-12-31']
].map(async ([file, intro, date = '2026-12-28'], i) => {
  const text = await readFile(`read/ai-praxis/${file}.md`, 'utf8')
  const title = text.split('\n')[0].replace(/^# /, '').trim()
  return { title, intro, text, label: '实践笔记', date, url: seriesPath+'#s'+(i+1) }
}))
const seriesSection = `<section id="ai-praxis">${section('关于 AI 的理解',seriesPath,'连读六篇')}${series.map(row).join('')}</section>`

function home() {
  return pathsHome() + `<div class="wrap">
  ${seriesSection}
  <section class="feature">${section('延伸阅读','ideas.html','早期认识索引')}${row(topics)}</section>
  <section>${section('实践手记','ideas.html#notes','更多记录')}${notes.map(row).join('')}</section>
  <aside class="invitation"><h2>你的实践，有没有得出不同的结论？</h2>${action('contribute.html','分享实践与反例')}</aside></div>`
}

const heading = (title, intro) => `<div class="heading"><h1>${title}</h1><p>${intro}</p></div>`

function archive() {
  return `<div class="wrap narrow">${heading('早期网站试作','保留旧网站的研究条件、阅读材料和独立版本。')}
  <section class="context"><h2>第一版的研究条件</h2>
  <p>第一版基于个人项目中的实践。主要对照使用 Codex CLI、同一模型（gpt-6.3-astra，推理档 xhigh），在独立新会话中运行。关闭记忆和子代理，每项任务限时 600 秒，允许搜索和运行代码。任务使用公开材料，由研究者设定目标与验收方式。</p>
  <p>共 19 次会话，16 次自然结束，3 次超时。资源共享、缓存和下载会影响用时。没有测量长期商业收益，也没有证实对其他模型的普遍优势。本文中的观察来自本地研究记录，原始材料未随站点公开。</p></section>
  <section class="timeline">${history.map(entry => `<article><span class="meta">${entry.date}</span><h2>${entry.title}</h2><p>${entry.body}</p><div class="related">${entry.links.map(id=>action(url(items.get(id)),items.get(id).title)).join('')}</div></article>`).join('')}</section>
  <section>${section('白皮书版本')}${[...editions].reverse().map(row).join('')}</section>
  <p class="footnote">${editions.length === 1 ? '目前只有第一版。上面的记录是它形成之前的研究过程。' : ''}各版正文和章节链接独立保存。</p></div>`
}

const feedback = `<div class="wrap narrow">${heading('分享实践与反例','哪一句话让你想去试一试？什么结果让你改变了看法？')}
<form id="feedback">
<label>关联的章节或文章<select id="subject"><option value="">其他问题</option>${chapters.map(ch=>`<option value="${ch.id}">${version} · ${ch.heading}</option>`).join('')}${[...editions,...articles].map(item => `<option value="${item.id}">${item.title}</option>`).join('')}</select></label>
<label>当时的条件<textarea placeholder="你想解决什么问题？使用了什么模型、工具和材料？"></textarea></label>
<label>做过的尝试<textarea placeholder="你改变了什么？有什么可以比较的结果？"></textarea></label>
<label>观察与疑问<textarea placeholder="什么结果与预期不同？有哪些还无法判断的地方？" required></textarea></label>
<p>只写观察或反例也可以。内容只在当前页面整理。请先去除凭据、私人信息和内部资料。GitHub 议题公开可见，需由你亲自确认发布。</p>
<button class="primary" type="submit">整理反馈 ${icon('arrow')}</button>
<section id="draft" hidden><h2>反馈草稿</h2><pre></pre><div class="choices"><button class="primary" data-copy type="button">复制草稿 ${icon('copy')}</button><a class="action" href="${git}/issues/new" target="_blank" rel="noopener noreferrer">打开 GitHub 议题 ↗</a></div></section>
</form></div>`

const matrix = `<table class="matrix" aria-label="选题坐标系">
<thead><tr><th></th><th scope="col">结果可验证性低</th><th scope="col">结果可验证性高</th></tr></thead>
<tbody>
<tr><th scope="row">目标开放度高</th><td>艺术创作、审美创新、情感体验</td><td><strong>算法发现、机器人发明、物理结构优化</strong></td></tr>
<tr><th scope="row">目标开放度低</th><td>特定风格模仿、主观体验复现</td><td>计算、格式转换、确定性任务</td></tr>
</tbody></table>`

const topicExercise = `<section class="experiment" id="topic-test">
  <h2>试着判断一个选题</h2>
  <p>读后练习 · 想一个你正准备交给 AI 的任务，分别判断这三个条件。</p>
  <div class="controls">
  <label>最终目标<select><option>明确</option><option>还在探索</option></select></label>
  <label>解法空间<select><option>开放</option><option>已有指定解法</option></select></label>
  <label>独立验证<select><option>可靠且低成本</option><option>困难或昂贵</option></select></label>
  </div>
  <div role="status"><strong id="topic-result">适合尝试自主探索</strong><p id="topic-advice">先写下成功条件和试错预算，让 AI 自己提出不同的解法，并用独立检查筛掉错误。</p></div>
</section>`

const experiments = {
  matrix,
  lab: `<div class="experiment" id="lab">
  <h3>预测文件和程序还一致吗？</h3>
  <p>前两天分别租出 80、120 辆，第三天实际租出 105 辆。</p>
  <div class="stats"><div>当前预测 <strong id="estimate">120</strong></div><div>文件中的预测 <strong id="saved">120</strong></div><div>程序误差 <strong id="error">15</strong></div></div>
  <p id="model">旧程序使用前一天的租车量。</p>
  <div class="controls"><button id="change">改用两天平均值</button><button id="verify">检查交付</button><button id="sync">重新导出</button></div>
  <p id="result" role="status">先改动程序，看看文件会发生什么。</p></div>`,
  sql: `<div class="experiment" id="sql"><h3>找出同一流派里最短的全部曲目</h3>
  <div class="controls"><label>曲目 A（秒）<input type="number" min="1" max="9999" value="20"></label><label>曲目 B（秒）<input type="number" min="1" max="9999" value="20"></label></div>
  <div class="stats"><div>错误查询<strong>A、B</strong></div><div>正确查询<strong id="shortest">A、B</strong></div></div>
  <p id="comparison" role="status">两首一样长，错误查询恰好也答对了。</p></div>`,
  time: `<div class="experiment" id="time"><h3>算算你的时间</h3><p>以下是可修改的示例，按每次任务的人工投入估算。</p><div class="controls">
  ${['原来用时','现在用时','额外复核','一次性建设'].map((label,i)=>`<label>${label}（分钟）<input type="number" min="0" max="100000" value="${[30,10,15,60][i]}"></label>`).join('')}</div>
  <p id="payback" role="status">每次节省 5 分钟，做满 12 次才能收回建设时间。</p></div>`,
  forecast: `<div class="experiment" id="forecast">
  <div class="controls"><button data-view="delivery" aria-pressed="true">截止时交付</button><button data-view="accuracy" aria-pressed="false">事后重放</button></div>
  <div id="delivery"><p>600 秒结束时，交付目录里的情况</p><table><tbody><tr><th>普通组</th><td>缺少预测文件</td></tr><tr><th>原版组</th><td>程序与文件一致</td></tr><tr><th>修订版组</th><td>10 天的结果不一致</td></tr></tbody></table></div>
  <div id="accuracy" hidden><p>224 天日均绝对误差（次），越小越好</p><table><tbody><tr><th>普通组</th><td>799.375</td></tr><tr><th>原版组</th><td>848.040</td></tr><tr><th>修订版组</th><td>841.027</td></tr></tbody></table></div></div>`
}

function prompt(item) {
  return `<div class="prompt"><div><strong>给 Codex 的任务</strong><button data-copy>复制任务 ${icon('copy')}</button></div><pre contenteditable="plaintext-only" role="textbox" aria-multiline="true" aria-label="编辑 Codex 任务">${escape(item.prompt)}</pre></div>`
}
function prose(body, item) {
  return body.trim().split('\n').map(line => {
    if (!line) return ''
    if (line.startsWith('@')) {
      const other = items.get(line.slice(1))
      return action(url(other),other.title)
    }
    if (line === '!prompt') return prompt(item)
    if (line.startsWith('!')) {
      const block = experiments[line.slice(1)]
      if (!block) throw Error('未知互动模块 '+line)
      return block
    }
    if (line.startsWith('## ')) return '<h3>'+escape(line.slice(3))+'</h3>'
    if (line.startsWith('- ')) return '<li>'+format(line.slice(2))+'</li>'
    if (line.startsWith('> ')) return '<blockquote>'+format(line.slice(2))+'</blockquote>'
    return '<p>'+format(line)+'</p>'
  }).join('\n').replace(/(?:<li>.*?<\/li>\s*)+/g, list => '<ul>'+list+'</ul>')
}

function format(text) {
  return escape(text).replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>')
}

function reader(item) {
  const book = item.sections
  const id = item.id
  const top = nav[category(item)] || '早期认识索引'
  const href = book ? 'archive.html' : category(item)+'.html'
  const toc = book ? book.map(([anchor,name],i) => `<a href="${url(item)}#${anchor}"><span>0${i+1}</span>${name}</a>`).join('') : ''
  const text = book ? book.map(([anchor,name,body],i)=>`<section id="${anchor}"><div class="chapter">第 ${i+1} 章</div><h2>${name}</h2>${prose(body,item)}</section>`).join('') : prose(item.body,item)
  const links = book ? ['skill','trust','busy'] : item.related
  if (links.some(id=>!items.has(id))) throw Error('关联内容不存在 '+id)
  return `<div class="wrap reader">
  <aside><a class="back" href="${href}">← ${book ? '旧版记录' : top}</a>
  ${toc ? '<nav aria-label="章节目录">'+toc+'</nav>' : ''}
  <div class="reading-tools"><button id="size" aria-label="切换正文字号">Aa <span>字号</span></button><button id="share">${icon('link')}<span>复制链接</span></button></div></aside>
  <article data-id="${id}"><div class="article-head">${book ? '<a class="meta" href="praxis.html">早期网站试作 · 阅读新版 ↗</a><br>' : ''}${status(item)}<h1>${item.title}</h1>${item === topics ? '<div class="byline">LJK　·　<a href="praxis.html">AI Praxis</a></div>' : '<p>'+item.intro+'</p>'}
  ${book ? '<div class="byline">liujkResearch　·　<a href="archive.html">研究条件与演进记录</a></div>' : ''}
  </div>
  ${toc ? '<details class="mobile-toc"><summary>章节目录</summary>'+toc+'</details>' : ''}
  <div class="prose">${text}${item.prompt && !item.body.includes('!prompt') ? prompt(item) : ''}</div>
  ${item === topics ? topicExercise : ''}
  <div class="related"><h2>${book ? '从你的问题继续' : '相关阅读'}</h2>${links.map(id=>action(url(items.get(id)),items.get(id).title)).join('')}</div>
  <aside class="invitation"><h2>你有不同的发现吗？</h2>${action('contribute.html?from='+id,'分享实践与反例')}</aside>
  </article></div>`
}

for (const dir of ['editions','read']) await mkdir(dir, {recursive:true})
const save = (path,...args) => writeFile(path, page(...args,path).replace(/^ +$/gm, ''))
await save('index.html','个人主页','index',personalHome(),author.intro)
await save('projects.html','项目与作品','projects',`<div class="wrap">${heading('项目与作品','从一个想弄明白的问题开始。')}${projectList()}</div>`,'个人创作与研究项目')
await save('writing.html','文章','writing',`<div class="wrap narrow">${heading('文章','记录实践中的发现、反例和仍在思考的问题。')}${seriesSection}<section>${section('其他文章')}${writing.map(row).join('')}</section></div>`,'文章与实践手记')
await save('about.html','关于我','about',about(),author.intro)
await save('praxis.html',book.title+' · 山水长卷','praxis',scrollHome(),'在山水间探索认识、方法与实践的联系。')
await save('classic.html',book.title+' · 经典版','praxis',home(),'从基本认识、底层方法论与实践推演阅读 AI Praxis 个人白皮书。')
await save('practice.html','问题索引','practice',problems()+`<div class="wrap"><div class="cards">${cases.slice(0,3).map(card).join('')}</div>${cases.slice(3).map(row).join('')}</div>`,'从五十个问题追溯方法与实践。')
await save(edition,book.title+' · '+version,'book',fullText(),'AI Praxis 个人白皮书 · '+version+' 候选稿')
await save('methods.html','方法探索','methods',explore(),'从十五篇底层方法论回到现场。')
await save('archive.html','早期网站试作','archive',archive(),'早期研究记录与网站版本。')
await save('ideas.html','认识索引','ideas',`<div class="wrap narrow">${heading('认识索引','有些办法已经用于实际工作，有些判断还需要新的证据。')}<div class="choices"><a href="ideas.html#methods">方法与判断 ↓</a><a href="ideas.html#notes">实践手记 ↓</a></div>${group('方法与判断',ideas,'methods')}${group('实践手记',notes,'notes')}</div>`,'方法、研究设想、实践记录与反例。')
await save('history.html','演进记录','history',historyPage(),'记录每一版的条件、判断与变化。')
await save('contribute.html','分享实践与反例','contribute',feedback,'整理自己的实践和反馈。')
for (const item of items.values()) await save(url(item),item.title,category(item),reader(item),item.intro)
const entries = articles.map(item => ({
  title:item.title, url:url(item), label:caption(item), text:[item.intro,item.keywords,item.body].join(' ')
}))
for (const edition of editions) {
  entries.unshift({title:edition.title, url:url(edition), label:'旧站试作', text:edition.intro})
  for (const [id,title,text] of edition.sections) {
    entries.push({title, url:url(edition)+'#'+id, label:'旧站试作', text})
  }
}
entries.push(...projects.map(project => ({title:project.name, url:project.href, label:project.kind, text:project.subtitle+' '+project.description})))
await writeFile('assets/search.json',JSON.stringify([...indexEntries,...series.map(({title,url,label,text}) => ({title,url,label,text})),...entries]))
await writeFile('assets/mark.svg',mark.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ').replace('currentColor','#182b33'))
