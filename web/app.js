const modules = { scout:Scout, fans:Fans, tour:Tour, deal:Deal, identity:Identity, sync:Sync,
  ledger:Payments, resale:Resale, signals:Signals, compiler:Compiler, forecast:Forecast, lineup:Lineup }
const main = $('#main')
const dialog = $('#modal')
const wordmark = `<a class="brand" href="#work" aria-label="Fieldwork home">
  <svg width="40" height="30" viewBox="0 0 40 30" aria-hidden="true">
    <path fill="currentColor" d="M0 30 11 0h8L8 30zm12 0L23 0h8L20 30zm12 0 7.4-20H40l-7.4 20z"/>
  </svg>Fieldwork</a>`
let route = ''
let active
let jumpTo

const reduced=window.matchMedia('(prefers-reduced-motion: reduce)')
let paused=reduced.matches
function motion(){
  document.documentElement.classList.toggle('paused',paused)
  const button=$('[data-action="motion"]')
  if(!button)return
  const label=paused?'Play motion':'Pause motion'
  button.title=label
  button.setAttribute('aria-label',label)
  button.innerHTML=icon(paused?'play':'pause',18)
  button.hidden=reduced.matches
  if(paused)active?.stop?.()
}
reduced.addEventListener('change',()=>{paused=reduced.matches;motion();paint()})

function share(fragment,description='',title='Share this view'){
  const url=new URL(location.href)
  url.search=''
  url.hash=fragment
  const file=url.protocol==='file:'
  const value=file?url.hash:url.href
  if(!description)description=fragment.startsWith('scout/session/')?
    'Anyone with this link can read the included ratings and forecast settings. Changes after sharing stay on this browser.':
    'This opens the example. Your saved scores, settings and decisions stay on your browser.'
  show(title,`<p>${description}</p>${file?'<p>Offline copy. Add this fragment to the public portfolio address to send a complete link.</p>':''}
    <div class="share-box"><input aria-label="Link" readonly value="${escapeHTML(value)}">
      <button class="primary" data-action="copy">Copy link</button></div><p role="status"></p>`)
  $('.share-box input').select()
}

function resources(id){
  return `<aside class="resources"><span class="eyebrow">Further reading</span>
    ${data.reading[id].map(([label,url])=>`<a class="link" target="_blank" rel="noopener noreferrer" href="${escapeHTML(url)}">${escapeHTML(label)} ${icon('arrow',15)}</a>`).join('')}
    <small>External guides · All examples here are fictional.</small></aside>`
}

// Overlapping filters let visitors find a project by the decision or the technique.
const collections=[
  ['All',projects.map(p=>p.id)],
  ['Artists',['scout','fans','deal','tour','forecast','lineup']],
  ['Catalog',['identity','sync','ledger','signals']],
  ['AI & models',['forecast','resale','compiler','signals','scout']],
  ['Planning',['tour','deal','lineup','compiler']]
]
function directory(){
  show('All projects',`<div class="collections" role="group" aria-label="Project category">
    ${collections.map(([title,ids],i)=>`<button data-action="category" value="${i}" aria-pressed="${i===0}">${title} <span>${ids.length}</span></button>`).join('')}</div>
    <div class="directory">${projects.map((p,i)=>`<a href="#${p.id}" ${route===p.id?'aria-current="page"':''}>
      <div class="index-pic">${Art.print(i)}</div><span>${p.name}<small>${p.tech}</small></span>${icon('next',16)}</a>`).join('')}</div>
    <div class="between"><button class="link" data-action="share" value="work">${icon('share')} Share portfolio</button>
      <button class="link" data-action="run">${icon('run')} Run locally</button></div>`)
}

function home() {
  const lead=projects[0]
  return `<section class="intro"><h1>Selected <em>work.</em></h1>
    <div><p>Twelve interactive projects in music, data engineering and AI. All data is fictional.</p>
      <a class="link resume" href="#scout/shortlist${Scout.count()?'':'/sample'}">${Scout.count()?'Resume shortlist · '+Scout.count()+' saved':'Try a ten-artist shortlist'} ${icon('next',16)}</a></div></section>
    <a href="#scout" class="feature piece"><div class="feature-text">
      <span class="eyebrow">01 &nbsp; / &nbsp; Artist discovery</span>
      <h2>A&amp;R radar</h2><p>${lead.description}</p>
      <span class="primary">Scout ${data.scout.artists.length} artists ${icon('next')}</span></div>
      <div class="cover">${Art.print(0)}</div></a>
    <div class="duet">${[10,11].map(i=>`<a class="piece feature" href="#${projects[i].id}" style="background:${Art.colors[i]}">
      <div class="cover">${Art.print(i)}</div><div class="feature-text">
        <span class="eyebrow">${i+1} &nbsp; / &nbsp; ${projects[i].field}</span>
        <h2>${projects[i].name}</h2><p>${projects[i].description}</p>
        <span class="primary">${i===10?'Train the model':'Plan a show'} ${icon('next')}</span></div></a>`).join('')}</div>
    <div class="gallery">${projects.slice(1,10).map((p,i) => `<a class="piece" href="#${p.id}">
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
    <section class="panel"><h2>Reproduce the results</h2><p>All twelve projects share one deterministic build. The single HTML file works offline. The repository includes the generators, SQL views, model evaluation and tests.</p><button class="primary" data-action="run">${icon('run')} Run locally</button></section>`
}

function card(p, i) {
  const next = projects[(i+1)%projects.length]
  return `<div class="crumb"><a href="#work">${icon('back')} All work</a>
    <div><button class="plain" data-action="share" value="${p.id}">${icon('share')} Share</button>
    <button class="plain" data-action="method">${icon('notes')} Method</button>
    ${active===Review||active===Room?'':`<button class="plain" data-action="reset">${icon('reset')} Reset</button>`}</div></div>
    <div class="project-head"><div><div class="eyebrow">${String(i+1).padStart(2,"0")} &nbsp; / &nbsp; ${p.field}</div>
      <h1>${p.name}</h1><p>${p.question}</p></div>
      <div class="stamp">${Art.print(i)}</div>
    </div>
    <div id="lab"></div>
    ${resources(p.id)}
    <div class="next"><a href="#methods">Read the methods ${icon('arrow')}</a>
      <a class="next-preview" href="#${next.id}"><div class="index-pic">${Art.print((i+1)%projects.length)}</div>
        <span><small>Next project</small>${next.name}</span> ${icon('next')}</a></div>`
}

function show(title, html) {
  dialog.innerHTML = `<div class="between"><h2 id="dialog-title">${title}</h2>
    <button class="plain" data-action="close" aria-label="Close">${icon('close',23)}</button></div>${html}`
  dialog.showModal()
  dialog.scrollTop = 0
}

// Carry the same artist or vehicle from the previous frame into the next.
function captureMotion(){
  if(!paused&&active===Festival){
    const acts=()=>[...main.querySelectorAll('.fest-cast button')]
    const key=b=>b.dataset.control+'/'+b.value
    const prior=new Map(acts().map(b=>[key(b),b.offsetTop]))
    return ()=>{
      if(!prior.size)return
      for(const b of acts()){
        const y=prior.get(key(b)),dy=y-b.offsetTop
        if(y===undefined)b.animate?.([{opacity:0,translate:'-14px 0'},{opacity:1,translate:'0 0'}],{duration:430})
        else if(dy)b.animate?.([{translate:'0 '+dy+'px'},{translate:'0 0'}],{duration:390,easing:'ease-out'})
      }
    }
  }
  if(paused||!(route==='scout'||route==='tour'))return ()=>{}
  const before=new Map([...main.querySelectorAll('.blip,#van')].map(el=>[el.id||el.value,el.getBoundingClientRect()]))
  return ()=>{
    for(const el of main.querySelectorAll('.blip,#van')){
      if(!el.animate)continue
      const old=before.get(el.id||el.value)
      if(!old)continue
      const next=el.getBoundingClientRect()
      const dx=old.left-next.left,dy=old.top-next.top
      if(!dx&&!dy)continue
      const scale=el.id==='van'?el.getScreenCTM().a:1
      if(!scale)continue
      el.animate([{translate:`${dx/scale}px ${dy/scale}px`},{translate:'0 0'}],{
        duration:el.id==='van'?790:480,easing:'ease-in-out'
      })
    }
  }
}

function paint() {
  if (!active) return
  const focus = document.activeElement
  const k = focus.dataset.control, value = focus.value
  const group = k && [...document.querySelectorAll(`[data-control="${k}"]`)]
  const index = group ? group.indexOf(focus) : -1
  const top=$('.rank-frame,.review-table,.lane-scroll,.review-roster')?.scrollTop||0
  const gridTop=$('.vote-sheet .scroll')?.scrollTop||0
  const pos = [...document.querySelectorAll('#lab .scroll')].map(x => x.scrollLeft)
  const move=captureMotion()
  $('#lab').innerHTML = active.render()
  move()
  const frame=$('.rank-frame,.review-table,.lane-scroll,.review-roster')
  if(frame)frame.scrollTop=top
  if(gridTop&&$('.vote-sheet .scroll'))$('.vote-sheet .scroll').scrollTop=gridTop
  const shareButton=$('.crumb [data-action=share]')
  if(shareButton)shareButton.value=active.link?.()||route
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
  if(active===Room||active===Festival)active.leave()
  active?.stop?.()
  const parts=location.hash.slice(1).split('/')
  const [id,code,week]=parts
  const artist=data.scout.artists.findIndex(a=>a.id===code)
  const i = projects.findIndex(p => p.id === id)
  route = i !== -1 ? id : id === 'methods' ? id : 'work'
  active = i === -1 ? null : modules[route]
  if(id==='scout'&&code==='shortlist'){
    Scout.openList(week==='sample')
    if(week==='sample')history.replaceState(null,'','#scout/shortlist')
    jumpTo='lab'
  }
  if(id==='scout'&&code==='room'){
    active=Room
    const setup=parts.length===4&&Festival.validSetup(parts[3])?parts[3]:null
    Room.open(parts.length===3||setup?week:null,setup)
    jumpTo='lab'
  }
  if(id==='scout'&&code==='session'){
    active=Review
    Review.open(parts.length===3?week:null)
    jumpTo='lab'
  }
  if(id==='lineup'){
    if(code==='room'||code==='compare'){
      active=Festival
      Festival.open(parts)
      jumpTo='lab'
    }else Lineup.open(code,parts.length===3?week:null)
  }
  if(id==='scout'&&['map','compare'].includes(code)){
    Scout.set('clear',1)
    Scout.set('tab',code==='map'?'Map':'Compare')
  }
  if (artist>=0 && data.scout.weeks.includes(Number(week))) {
    if(id==='scout') {
      Scout.focus(artist,Number(week))
      jumpTo='dossier'
    } else if(id==='forecast' && Number(week)>12) {
      const r=data.scout.frames[data.scout.weeks.indexOf(Number(week))].find(r=>r.artist===artist)
      if(r?.raw && data.scout.eligible.includes(r.status))Forecast.focus(artist,Number(week))
      else Forecast.reset()
    }
  }
  document.title = (active ? projects[i].name : route === 'work' ? 'Selected work' : 'Methods') + ' — Fieldwork'
  $('#header').innerHTML = `${wordmark}
    <nav aria-label="Main"><a href="#work" ${route !== 'methods' ? 'aria-current="page"' : ''}>Work</a>
      <a href="#methods" ${route === 'methods' ? 'aria-current="page"' : ''}>Methods</a>
      <button data-action="motion" class="motion"></button>
      <button data-action="directory" class="primary" aria-label="Browse all projects">${icon('menu')} All ${projects.length}</button></nav>`
  motion()
  main.innerHTML = active ? card(projects[i],i) : route === 'methods' ? methods() : home()
  $('footer').innerHTML = `<span>Fieldwork &nbsp; / &nbsp; Engineering portfolio</span>
    <span>${active===Room||active===Festival&&code==='room'?'Fictional artists · Participant ratings':'100% synthetic data'}</span><button class="plain" data-action="top">Back to top ${icon('up',16)}</button>`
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
  if(active===Scout&&['tab','to-list','example','inspect-profile','clear','snapshot','versus'].includes(el.dataset.control)){
    history.replaceState(null,'','#'+Scout.link())
  }
  if(active===Festival)Festival.remember()
  paint()
  if(active===Festival){
    const name=el.dataset.control
    if(name==='printBill')$(window.innerWidth<=780?'#festival-stage .print-side':'#festival-stage')?.scrollIntoView({block:'start'})
    if(window.innerWidth<=780&&(name==='pin'||name.startsWith('trace-')&&name!=='trace-map')){
      $('.fest-view')?.scrollIntoView({block:'start'})
      $('.fest-switch [aria-pressed=true]')?.focus({preventScroll:true})
    }
  }
  if((active===Review||active===Room)&&el.dataset.control==='highlight'&&!el.closest('.lanes'))$('.lanes-box')?.scrollIntoView({block:'center'})
  if((active===Review||active===Room)&&['advance','revise','slot'].includes(el.dataset.control))$('#lab').scrollIntoView({block:'start'})
  if(['versus','case','inspect-profile','peek','cell'].includes(el.dataset.control))$('#lab').scrollIntoView({block:'start'})
  if(el.dataset.control==='to-list'||el.dataset.control==='example')$('#lab').scrollIntoView({block:'start'})
  const anchor = {review:'score-detail',pick:'dossier',dot:'dossier',row:'recording',inspect:'permission'}[el.dataset.control]
  if(anchor && (el.dataset.control==='inspect' || window.innerWidth<=(el.dataset.control==='review'?975:875))) {
    const section = document.getElementById(anchor)
    section?.focus({preventScroll:true})
    section?.scrollIntoView({block:'start'})
  }
}

// Highlight both endpoints without moving the current selection or the slider.
for(const event of ['pointerover','pointerout','focusin','focusout']){
  document.addEventListener(event,e=>{
    const button=e.target.closest?.('button[data-artist-id]')
    if(!button||button.contains(e.relatedTarget))return
    const on=event==='pointerover'||event==='focusin'
    for(const el of document.querySelectorAll(`:is(.rank-grid,.lanes,.festival) [data-artist-id="${button.dataset.artistId}"]`)){
      el.classList.toggle('hover-pick',on)
    }
  })
}
document.addEventListener('click', e => {
  if(e.target.closest('.directory a'))dialog.close()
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
    case 'motion': paused=!paused;motion();if(route==='scout')paint();break
    case 'new-room': Room.start(active.roomSeed()); break
    case 'share':
      if(active===Festival&&el.value!=='work')Festival.invitation()
      else if(active===Room&&el.value.startsWith('scout/room/'))Room.invitation()
      else if(active===Scout&&el.value==='scout/shortlist'&&Scout.count()){
        if(Room.available())Room.start(Scout.roomSeed())
        else Scout.invite()
      }
      else share(el.value)
      break
    case 'copy': {
      const input=$('.share-box input')
      input.select()
      const status=$('dialog [role=status]')
      if(navigator.clipboard)navigator.clipboard.writeText(input.value)
        .then(()=>{status.textContent='Link copied.'},()=>{status.textContent='Copy the selected text to share.'})
      else status.textContent='Copy the selected text to share.'
      break
    }
    case 'directory': directory(); break
    case 'category':
      for(const b of dialog.querySelectorAll('.collections button'))b.setAttribute('aria-pressed',b===el)
      for(const a of dialog.querySelectorAll('.directory a'))a.hidden=!collections[+el.value][1].includes(a.hash.slice(1))
      break
    case 'run':
      show('Run locally', `<p>Everything runs in your browser. Save the HTML file for offline use. Live rooms and optional reading links need a connection.</p>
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
    case 'reset':
      active.reset()
      if(active===Scout)history.replaceState(null,'','#scout')
      if(active===Festival)Festival.remember()
      paint(); break
    case 'top': window.scrollTo(0,0); $('#header a').focus(); break
    default: active?.action?.(el.dataset.action, el.value)
  }
})
document.addEventListener('toggle',e=>{
  if(e.target.matches('.review-dossier')&&e.target.isConnected)Scout.dossier(e.target.open)
},true)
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
  if(active===Room&&el.dataset.control==='guest'){
    Room.preview()
    const priority=el.value+' / 100'
    el.setAttribute('aria-valuetext',priority)
    el.closest('label').querySelector('output').value=priority
    return
  }
  if(active===Festival)Festival.preview()
  active.set(el.dataset.control, el.value)
  const tmp = document.createElement('div')
  tmp.innerHTML = active.render()
  const next = tmp.querySelector(`[data-control="${el.dataset.control}"]`)
  el.setAttribute('aria-valuetext', next.getAttribute('aria-valuetext'))
  el.closest('label').querySelector('output').value = next.getAttribute('aria-valuetext')
  for (const area of tmp.querySelectorAll('[data-live]')) {
    const old = document.querySelector(`[data-live="${area.dataset.live}"]`)
    if (old && !old.contains(el)){
      const parent=area.parentElement.closest('[data-live]')
      if(parent&&!document.querySelector(`[data-live="${parent.dataset.live}"]`)?.contains(el))continue
      const scroller=old.querySelector('.rank-frame,.review-table')
      const top=scroller?.scrollTop||0
      old.innerHTML=area.innerHTML
      if(top)old.querySelector('.rank-frame,.review-table').scrollTop=top
    }
  }
})
dialog.addEventListener('click', e => {
  if (e.target === dialog) {
    const box = dialog.getBoundingClientRect()
    if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom)
      dialog.close()
  }
})
// A slider that returns to its starting value may never emit change.
for(const event of ['pointerup','pointercancel','focusout']){
  document.addEventListener(event,e=>{
    if(active===Festival&&e.target.matches('input[type=range]'))setTimeout(()=>{
      if(active===Festival)Festival.finish()
    },0)
  })
}
window.addEventListener('hashchange', navigate)
navigate()
