const select = query => document.querySelector(query)
const all = query => [...document.querySelectorAll(query)]
const root = document.documentElement
const storage = {
  read(key) {
    try { return localStorage.getItem('praxis-' + key) } catch { return null }
  },
  save(key, value) {
    try { localStorage.setItem('praxis-' + key, value) } catch { /* Private browsing */ }
  }
}
const theme = select('#theme')
root.classList.toggle('dark', storage.read('theme') === 'dark')
theme.onclick = () => storage.save('theme', root.classList.toggle('dark') ? 'dark' : 'light')

const menu = select('#menu')
const nav = select('#navigation')
function showMenu(open) {
  nav.classList.toggle('open', open)
  menu.setAttribute('aria-expanded', String(open))
  menu.setAttribute('aria-label', open ? '收起导航' : '展开导航')
}
menu.onclick = () => showMenu(!nav.classList.contains('open'))
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) showMenu(false)
})
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') showMenu(false)
  if (event.key.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey)) {
    event.preventDefault()
    openSearch()
  }
})

const search = select('#search')
const query = select('#query')
const results = select('#results')
let entries
async function openSearch() {
  if (!search.open) search.showModal()
  query.focus()
  query.select()
  if (!entries) {
    try {
      const response = await fetch('assets/search.json')
      if (!response.ok) throw Error()
      entries = await response.json()
    } catch {
      results.textContent = '搜索暂时不可用，请从认识索引或实践问题浏览。'
      return
    }
  }
  find()
}
function find() {
  if (!entries) return
  const terms = query.value.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const matches = entries.filter(entry => {
    const content = [entry.title, entry.label, entry.text].join(' ').toLowerCase()
    return terms.every(term => content.includes(term))
  })
  const score = entry => terms.filter(term => entry.title.toLowerCase().includes(term)).length
  matches.sort((a,b) => score(b) - score(a))
  results.replaceChildren()
  for (const item of matches) {
    const link = document.createElement('a')
    const label = document.createElement('span')
    label.className = 'meta'
    label.textContent = item.label
    link.href = item.url
    link.append(item.title, label)
    results.append(link)
  }
  if (!matches.length) results.textContent = '没有找到匹配的内容。试试“调优”“反例”或“RSI”。'
}
select('#find').onclick = openSearch
query.oninput = find
query.onkeydown = event => {
  if (event.key === 'Enter' || event.key === 'ArrowDown') {
    event.preventDefault()
    const first = results.querySelector('a')
    if (event.key === 'Enter') first?.click()
    else first?.focus()
  }
}
search.onclick = event => {
  if (event.target === search || event.target.closest('a')) search.close()
}

let timer
function notify(text) {
  const message = select('#message')
  message.textContent = text
  clearTimeout(timer)
  timer = setTimeout(() => { message.textContent = '' }, 2800)
}
async function copy(text, label) {
  try {
    await navigator.clipboard.writeText(text)
    notify(label + '已复制')
  } catch {
    window.prompt('请手动复制' + label, text)
  }
}
for (const button of all('[data-copy]')) {
  button.onclick = () => {
    const block = button.closest('.prompt, #draft')
    copy(block.querySelector('pre').innerText, block.id ? '草稿' : '任务')
  }
}

const article = select('article[data-id]')
const resume = select('#resume')
if (resume) {
  const saved = storage.read('resume')
  if (saved && /^editions\/[a-z0-9.-]+\.html#[a-z0-9-]+$/.test(saved)) {
    resume.href = saved
    resume.textContent = '继续阅读白皮书 →'
    resume.hidden = false
  }
}
if (article) {
  const size = select('#size')
  const sizes = ['','21px','24px']
  let index = sizes.indexOf(storage.read('size') || '')
  function setSize() {
    root.style.setProperty('--size', sizes[index] || null)
    size.querySelector('span').textContent = sizes[index] ? sizes[index].slice(0,2) : '字号'
  }
  setSize()
  size.onclick = () => {
    const anchor = all('.prose p, .prose h2, .prose h3, .prose blockquote').find(
      node => node.getBoundingClientRect().bottom > 140
    )
    const top = anchor?.getBoundingClientRect().top
    index = (index + 1) % sizes.length
    storage.save('size', sizes[index])
    setSize()
    if (anchor) window.scrollBy({top:anchor.getBoundingClientRect().top - top, behavior:'instant'})
  }
  let chapter
  const sections = all('.prose section, .paper tr[id]')
  function trackChapter() {
    const active = sections.filter(section => section.getBoundingClientRect().top <= innerHeight * .4).at(-1)
    if (!active) {
      chapter = null
      return
    }
    if (chapter === active.id) return
    chapter = active.id
    for (const link of all('.reader nav a, .contents nav a')) {
      if (link.hash === '#' + (active.closest('section')?.id || chapter)) link.setAttribute('aria-current','location')
      else link.removeAttribute('aria-current')
    }
    if (article.classList.contains('paper')) storage.save('resume', 'editions/' + article.dataset.id + '.html#' + chapter)
  }
  if (sections.length) {
    trackChapter()
    addEventListener('scroll', trackChapter, {passive:true})
    for (const link of all('.mobile-toc a')) link.onclick = () => { select('.mobile-toc').open = false }
  }
  select('#share').onclick = () => {
    const url = new URL(location.href)
    if (chapter) url.hash = chapter
    copy(url.href, '链接')
  }
}

if (select('#lab')) {
  let average = false
  let exported = 120
  const prediction = () => average ? (80 + 120) / 2 : 120
  select('#change').onclick = () => {
    average = !average
    select('#estimate').textContent = prediction()
    select('#error').textContent = Math.abs(prediction() - 105)
    select('#change').textContent = average ? '恢复旧程序' : '改用两天平均值'
    select('#model').textContent = average ? '新程序使用前两天的平均值。' : '旧程序使用前一天的租车量。'
    select('#result').textContent = '程序已变更，文件仍保留上次导出的数值。'
  }
  select('#verify').onclick = () => {
    select('#result').textContent = prediction() === exported ?
      '交付一致。程序和文件给出了相同的预测，仍需单独判断预测是否准确。' :
      '交付失配。程序预测 ' + prediction() + ' 辆，文件里却是 ' + exported + ' 辆。'
  }
  select('#sync').onclick = () => {
    exported = prediction()
    select('#saved').textContent = exported
    select('#result').textContent = '已按当前程序重新导出。可以再检查一次交付。'
  }
}

function watchInputs(id, calculate) {
  const inputs = all('#' + id + ' input')
  const output = select('#' + id + ' [role=status]')
  for (const input of inputs) {
    input.oninput = () => {
      if (inputs.some(field => !field.validity.valid || !field.value)) {
        output.textContent = '请填入范围内的整数。'
        return
      }
      output.textContent = calculate(...inputs.map(field => field.valueAsNumber))
    }
  }
}
if (select('#sql')) {
  watchInputs('sql', (a,b) => {
    select('#shortest').textContent = a === b ? 'A、B' : a < b ? 'A' : 'B'
    return a === b ? '两首一样长，错误查询恰好也答对了。' : '两种结果不同。错误查询多选了一首较长的曲目。'
  })
}
if (select('#time')) {
  watchInputs('time', (before, after, check, setup) => {
    const saved = before - after - check
    if (saved <= 0) return '每次' + (saved === 0 ? '用时相同' : '多花 ' + (-saved) + ' 分钟') + '，没有可用于抵消建设成本的时间节余。'
    return '每次节省 ' + saved + ' 分钟，' + (setup ? '做满 ' + Math.ceil(setup / saved) + ' 次才能收回建设时间。' : '没有额外建设时间。')
  })
}
const views = all('[data-view]')
for (const button of views) {
  button.onclick = () => {
    for (const other of views) {
      other.setAttribute('aria-pressed', String(other === button))
      select('#' + other.dataset.view).hidden = other !== button
    }
  }
}

const feedback = select('#feedback')
if (feedback) {
  const subject = select('#subject')
  const from = new URLSearchParams(location.search).get('from')
  if (all('#subject option').some(option => option.value === from)) subject.value = from
  feedback.oninput = () => { select('#draft').hidden = true }
  feedback.onsubmit = event => {
    event.preventDefault()
    const values = all('textarea').map(area => area.value.trim())
    const labels = ['当时的条件','做过的尝试','观察与疑问']
    const draft = select('#draft')
    draft.querySelector('pre').textContent = '关于 ' + subject.selectedOptions[0].textContent + '\n\n' +
      labels.flatMap((label,i) => values[i] ? ['## ' + label + '\n\n' + values[i]] : []).join('\n\n')
    draft.hidden = false
    draft.scrollIntoView()
  }
}
const topicTest = select('#topic-test')
if (topicTest) {
  const fields = all('#topic-test select')
  function assess() {
    const [undefinedGoal, fixedMethod, costlyCheck] = fields.map(field => field.selectedIndex === 1)
    const title = select('#topic-result')
    const advice = select('#topic-advice')
    if (undefinedGoal) {
      title.textContent = '先探索目标'
      advice.textContent = '请 AI 给出几种可能的成果，挑出你愿意继续投入的一种。先确认现有的检查能否判断你真正关心的差异。'
    } else if (costlyCheck) {
      title.textContent = '先取得可以信任的反馈'
      advice.textContent = '从一份你愿意亲自判断的样本开始。让 AI 提出可能的错误，找一项成本较低的检查，再看它能否检出你在意的偏差。'
    } else if (fixedMethod) {
      title.textContent = '适合试做自动化'
      advice.textContent = '先让 AI 按既定方法做一个小批次，再用独立检查核对结果。留意失败时是否能停下来，让人接手。'
    } else {
      title.textContent = '适合尝试自主探索'
      advice.textContent = '先写下成功条件和试错预算，让 AI 自己提出不同的解法，并用独立检查筛掉错误。'
    }
  }
  for (const field of fields) field.onchange = assess
}

// Only retrace local navigation. A directly opened page returns to its parent.
const stepBack=select('#step-back')
function hasLocalParent(){
  if(window.navigation){
    const previous=navigation.entries()[navigation.currentEntry.index-1]
    return !!previous?.url && new URL(previous.url).origin===location.origin
  }
  return history.state?.journey?.depth>0 ||
    (history.length>1 && document.referrer && new URL(document.referrer).origin===location.origin)
}
stepBack.onclick=()=>{
  if(hasLocalParent())history.back()
  else location.assign(select('[data-panorama]')&&!select('.landscape')?'praxis.html':'index.html')
}

// Keep the reader's place even when a deep link would align to a heading again.
if(!select('.landscape')){
  function savePlace(){
    history.replaceState({...history.state,readingY:scrollY},'')
  }
  function restorePlace(){
    const y=history.state?.readingY
    if(Number.isFinite(y))requestAnimationFrame(()=>window.scrollTo({top:y,behavior:'instant'}))
  }
  document.addEventListener('click',event=>{
    if(event.target.closest('a[href]')&&!event.metaKey&&!event.ctrlKey)savePlace()
  },true)
  addEventListener('pageshow',restorePlace)
  addEventListener('popstate',restorePlace)
}
