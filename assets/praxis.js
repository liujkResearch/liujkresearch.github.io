const chooser = select('#choose-method')
if (chooser) {
  function displayMethod() {
    const articles = all('.method-text article')
    const current = articles.find(a => '#' + a.id === location.hash) || articles[0]
    for (const a of articles) a.hidden = a !== current
    chooser.value = current.id
    const from = new URLSearchParams(location.search).get('from')
    const question = [...current.querySelectorAll('[data-question]')].find(a => a.dataset.question === from)
    if (question) {
      question.hidden = false
      question.parentElement.hidden = false
    }
    for (const a of all('.atlas nav a')) {
      if (a.hash === '#' + current.id) a.setAttribute('aria-current','page')
      else a.removeAttribute('aria-current')
    }
    if (location.hash) {
      requestAnimationFrame(() => {
        select('.atlas-layout').scrollIntoView({behavior:'instant'})
        const link = select('.atlas nav [aria-current]')
        if (link.offsetParent && (link.getBoundingClientRect().bottom > innerHeight || link.getBoundingClientRect().top < 95)) {
          link.parentElement.parentElement.scrollTop = link.offsetTop - 120
        }
      })
    }
  }
  chooser.onchange = () => { location.hash = chooser.value }
  addEventListener('hashchange',displayMethod)
  displayMethod()
}

const issueInput = select('#issue-search')
if (issueInput) {
  const filter = select('#origin')
  const rows = all('.issue-grid article')
  const normalized = value => value.toLowerCase().replace(/[\s，。？、]/g,'')
  function filterQuestions() {
    const terms = issueInput.value.trim().split(/\s+/).map(normalized)
    let count = 0
    for (const row of rows) {
      const fields = row.querySelectorAll('.question-info, h3, p, .cross a:first-child')
      const corpus = normalized([...fields].map(node => node.textContent).join(' '))
      const match = terms.every(term => corpus.includes(term))
      row.hidden = !match || (filter.value && filter.value !== row.dataset.type)
      if (!row.hidden) count++
    }
    select('#hits').textContent = count ? count+' 个问题' : '没有匹配项，试试更短的关键词'
  }
  function reveal() {
    const target = rows.find(row => '#'+row.id === location.hash)
    if (target) {
      issueInput.value = filter.value = ''
      filterQuestions()
      target.scrollIntoView({behavior:'instant'})
    }
  }
  issueInput.oninput = filter.onchange = filterQuestions
  select('#clear-issues').onclick = () => {
    issueInput.value = filter.value = ''
    filterQuestions()
    issueInput.focus()
  }
  addEventListener('hashchange',reveal)
  reveal()
}

const tocButton=select('#toggle-toc')
if (tocButton) {
  const panel=select('.contents nav')
  const close = () => {
    panel.classList.remove('open')
    tocButton.setAttribute('aria-expanded','false')
  }
  tocButton.onclick = () => tocButton.setAttribute('aria-expanded',String(panel.classList.toggle('open')))
  document.addEventListener('click',event => { if (!tocButton.contains(event.target)) close() })
  document.addEventListener('keydown',event => { if(event.key==='Escape') close() })
  function follow() {
    const link=panel.querySelector('[aria-current]')
    if (!link) return
    const rect=link.getBoundingClientRect()
    const box=panel.getBoundingClientRect()
    if (rect.top<box.top || rect.bottom>box.bottom) panel.scrollTop+=rect.top-box.top-box.height/3
  }
  new MutationObserver(follow).observe(panel,{attributes:true,subtree:true,attributeFilter:['aria-current']})
  follow()
}
