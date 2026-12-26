const modules = { scout:Scout, fans:Fans, tour:Tour, deal:Deal, identity:Identity, sync:Sync,
  ledger:Payments, resale:Resale, signals:Signals, compiler:Compiler }
const main = $('#main')
const dialog = $('#modal')
const wordmark = `<a class="brand" href="#work" aria-label="Fieldwork home">
  <svg width="40" height="30" viewBox="0 0 40 30" aria-hidden="true">
    <path fill="currentColor" d="M0 30 11 0h8L8 30zm12 0L23 0h8L20 30zm12 0 7.4-20H40l-7.4 20z"/>
  </svg>Fieldwork</a>`
let route = ''
let active
let jumpTo

function home() {
  const lead=projects[0]
  return `<section class="intro"><h1>Selected <em>work.</em></h1>
    <p>Ten working systems for music discovery, rights, touring, and more. Explore the decisions behind each one with fictional data.</p></section>
    <a href="#scout" class="feature piece"><div class="feature-text">
      <span class="eyebrow">01 &nbsp; / &nbsp; Artist discovery</span>
      <h2>A&amp;R radar</h2><p>${lead.description}</p>
      <span class="primary">Scout ${data.scout.artists.length} artists ${icon('next')}</span></div>
      <div class="cover">${Art.print(0)}</div></a>
    <div class="gallery">${projects.slice(1).map((p,i) => `<a class="piece" href="#${p.id}">
      <div class="poster">${Art.print(i+1)}</div>
      <div class="piece-head"><h2>${p.name}</h2>${icon('arrow',24)}</div>
      <div class="discipline">${p.field}<b>/</b>${p.tech}</div>
      <p>${p.description}</p></a>`).join('')}</div>`
}

function methods() {
  return `<section class="intro"><h1>Under the <em>hood.</em></h1>
    <p>Python generates the histories, SQLite resolves the payments, and JavaScript runs the experiments in your browser.</p></section>
    <div class="methods">${projects.map((p,i) => `<article>
      <a class="method-pic" href="#${p.id}">${Art.print(i)}<h2>${p.name} ${icon('arrow',22)}</h2></a>
      <div><span class="eyebrow">${p.scale} / ${p.tech}</span>${modules[p.id].method()}</div>
    </article>`).join('')}</div>
    <section class="panel"><h2>Reproduce the results</h2><p>All ten projects share one deterministic build. The single HTML file works offline. The repository includes the generators, SQL views, model evaluation and tests.</p><button class="primary" data-action="run">${icon('run')} Run locally</button></section>`
}

function card(p, i) {
  const next = projects[(i+1)%projects.length]
  return `<div class="crumb"><a href="#work">${icon('back')} All work</a>
    <div><button class="plain" data-action="method">${icon('notes')} Method</button>
    <button class="plain" data-action="reset">${icon('reset')} Reset</button></div></div>
    <div class="project-head"><div><div class="eyebrow">${String(i+1).padStart(2,"0")} &nbsp; / &nbsp; ${p.field}</div>
      <h1>${p.name}</h1><p>${p.question}</p></div>
      <div class="stamp">${Art.print(i)}</div>
    </div>
    <div id="lab"></div>
    <div class="next"><a href="#methods">Read the methods ${icon('arrow')}</a>
      <a href="#${next.id}">Next &nbsp; / &nbsp; ${next.name} ${icon('next')}</a></div>`
}

function show(title, html) {
  dialog.innerHTML = `<div class="between"><h2 id="dialog-title">${title}</h2>
    <button class="plain" data-action="close" aria-label="Close">${icon('close',23)}</button></div>${html}`
  dialog.showModal()
  dialog.scrollTop = 0
}

function paint() {
  if (!active) return
  const focus = document.activeElement
  const k = focus.dataset.control, value = focus.value
  const group = k && [...document.querySelectorAll(`[data-control="${k}"]`)]
  const index = group ? group.indexOf(focus) : -1
  const pos = [...document.querySelectorAll('#lab .scroll')].map(x => x.scrollLeft)
  $('#lab').innerHTML = active.render()
  document.querySelectorAll('#lab .scroll').forEach((x,i) => x.scrollLeft = pos[i] || 0)
  if (k) {
    const items = [...document.querySelectorAll(`[data-control="${k}"]`)]
    const sameType = items.filter(e => e.tagName === focus.tagName)
    const target = sameType.find(e => e.value === value) || items[index] || items[0]
    if (target) target.focus({preventScroll:true})
  }
}

function navigate() {
  if (dialog.open) dialog.close()
  const id = location.hash.slice(1)
  const i = projects.findIndex(p => p.id === id)
  route = i !== -1 ? id : id === 'methods' ? id : 'work'
  active = i === -1 ? null : modules[route]
  document.title = (active ? projects[i].name : route === 'work' ? 'Selected work' : 'Methods') + ' — Fieldwork'
  $('#header').innerHTML = `${wordmark}
    <nav aria-label="Main"><a href="#work" ${route !== 'methods' ? 'aria-current="page"' : ''}>Work</a>
      <a href="#methods" ${route === 'methods' ? 'aria-current="page"' : ''}>Methods</a>
      <button data-action="run" class="primary" aria-label="Run locally">${icon('run')} Run locally</button></nav>`
  main.innerHTML = active ? card(projects[i],i) : route === 'methods' ? methods() : home()
  $('footer').innerHTML = `<span>Fieldwork &nbsp; / &nbsp; Engineering portfolio</span>
    <span>100% synthetic data</span><button class="plain" data-action="top">Back to top ${icon('up',16)}</button>`
  paint()
  const section = jumpTo && document.getElementById(jumpTo)
  jumpTo = null
  if (section) {
    section.focus({preventScroll:true})
    section.scrollIntoView({block:'start'})
  } else {
    main.focus({preventScroll:true})
    window.scrollTo(0,0)
  }
}

function handleControl(el) {
  if (!active) return
  active.set(el.dataset.control, el.value)
  paint()
  const anchor = {pick:'dossier',row:'recording',inspect:'permission'}[el.dataset.control]
  if(anchor && (el.dataset.control==='inspect' || window.innerWidth<=875)) {
    const section = document.getElementById(anchor)
    section?.focus({preventScroll:true})
    section?.scrollIntoView({block:'start'})
  }
}

document.addEventListener('click', e => {
  const artist = e.target.closest('a[data-artist]')
  if (artist) modules[artist.hash.slice(1)].focus(Number(artist.dataset.artist))
  const master = e.target.closest('a[data-master]')
  if (master) Sync.focus(master.dataset.master)
  const source = e.target.closest('a[data-source]')
  if (source && !e.metaKey && !e.ctrlKey && !e.shiftKey) {
    const id = source.dataset.source
    const name = source.hash.slice(1)
    modules[name].reset()
    if (name === 'ledger') Payments.set('stage',id==='R02'?0:id==='R03'?1:2)
    if (name === 'resale') { Resale.set('tab','test'); jumpTo='backtest' }
    if (name === 'signals') jumpTo='holdout'
  }
  const routeLink = e.target.closest('a[data-link]')
  if (e.target.closest('.skip')) {
    e.preventDefault()
    main.focus()
    return
  }
  if (routeLink && !e.metaKey && !e.ctrlKey && !e.shiftKey) {
    modules[routeLink.dataset.link].focus(Number(routeLink.dataset.record))
    jumpTo = routeLink.dataset.link === 'ledger' ? 'payments' : 'history'
  }
  const el = e.target.closest('button')
  if (!el) return
  if (el.dataset.control) return handleControl(el)
  switch (el.dataset.action) {
    case 'close': dialog.close(); break
    case 'run':
      show('Run locally', `<p>This file already works offline. No account, network or packages are needed.</p>
        <h3>From the repository root</h3><p>Use Python 3.10+ for the models and Node.js 18+ for the JavaScript checks.</p>
        <pre>python3 -m fieldwork scout --limit 10
python3 -m fieldwork report
python3 -m fieldwork study
python3 -m fieldwork build
python3 -m unittest -v
node --test tests/*.test.cjs
node auction-desk/check.cjs</pre>
        <h3>Inspect the warehouse</h3><p>Write a fresh SQLite file and query the close by service.</p>
        <pre>python3 -m fieldwork warehouse sample.db</pre>
        <pre>SELECT service, cents, held, state
FROM close_status
WHERE period = 12;</pre>`)
      break
    case 'method': show(projects.find(p => p.id === route).name, active.method()); break
    case 'reset': active.reset(); paint(); break
    case 'top': window.scrollTo(0,0); $('#header a').focus(); break
    default: active?.action?.(el.dataset.action, el.value)
  }
})
document.addEventListener('change', e => {
  if (e.target.matches('select[data-control],input[type=range][data-control]')) handleControl(e.target)
})
// Keep the original thumb under the pointer until release.
document.addEventListener('input', e => {
  if (!active) return
  if (e.target.matches('input[type="search"]')) {
    const pos=e.target.selectionStart
    handleControl(e.target)
    document.querySelector('input[type="search"]')?.setSelectionRange(pos,pos)
    return
  }
  if (!e.target.matches('input[type="range"]')) return
  const el = e.target
  active.set(el.dataset.control, el.value)
  const tmp = document.createElement('div')
  tmp.innerHTML = active.render()
  const next = tmp.querySelector(`[data-control="${el.dataset.control}"]`)
  el.setAttribute('aria-valuetext', next.getAttribute('aria-valuetext'))
  el.closest('label').querySelector('output').value = next.getAttribute('aria-valuetext')
  for (const area of tmp.querySelectorAll('[data-live]')) {
    const old = document.querySelector(`[data-live="${area.dataset.live}"]`)
    if (old) old.innerHTML = area.innerHTML
  }
})
dialog.addEventListener('click', e => {
  if (e.target === dialog) {
    const box = dialog.getBoundingClientRect()
    if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom)
      dialog.close()
  }
})
window.addEventListener('hashchange', navigate)
navigate()
