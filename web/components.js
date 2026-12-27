const data = JSON.parse(document.getElementById('dataset').textContent)
const $ = selector => document.querySelector(selector)
const num = value => value.toLocaleString('en-US')
const percent = value => value === null ? '—' : (value * 100).toFixed(1) + '%'
const money = value => value === null ? '—' : value.toLocaleString('en-US',
  { style:'currency', currency:'USD', maximumFractionDigits:0 })
const cents = value => value === null ? '—' : (value/100).toLocaleString('en-US',
  { style:'currency', currency:'USD' })
const escapeHTML = value => String(value).replace(/[&<>"']/g,
  c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'})[c])
const projects = [
{ id:'scout', name:'A&R radar', field:'Artist discovery', tech:'Python · Ranking',
    description:'Find emerging artists outside the three major groups. Build a shortlist, invite a group to score it live and compare everyone’s picks with AI.',
    question:'Who deserves a first listen, and what do we know about their recording deal?',
    scale:`${data.scout.artists.length} artists` },
  { id:'fans', name:'Fan retention', field:'Growth', tech:'Experiments',
    description:'Measure how many listeners came back because of a campaign.',
    question:'Did the invitation bring listeners back, or did the audience mix change?',
    scale:`${num(data.fans.assigned)} assignments` },
  { id:'tour', name:'Tour planner', field:'Live music', tech:'Optimization',
    description:'Build a profitable route around room holds, travel limits and nights off.',
    question:'Which shows fit the calendar and cover the cost of getting home?',
    scale:'8 venues · 12 days' },
  { id:'deal', name:'Deal simulator', field:'Economics', tech:'Monte Carlo',
    description:'Test the advance, cash split and downside for both sides of a recording offer.',
    question:'When does the artist start earning beyond the advance?',
    scale:'400 paths per offer' },
  { id:'identity', name:'Recording matcher', field:'Metadata', tech:'Entity resolution',
    description:'Match imperfect release credits to the right version, with a queue for disputed IDs.',
    question:'Can a row with the right title still point to the wrong recording?',
    scale:`${data.identity.rows.length} incoming releases` },
  { id:'sync', name:'Sync clearance', field:'Licensing', tech:'Graph traversal',
    description:'Trace a recording through its works, samples, rights holders and permissions.',
    question:'Does every permission cover the requested use, markets and full term?',
    scale:`${Object.keys(data.sync.nodes).length} rights records` },
  { id:'ledger', name:'Royalty ledger', field:'Data engineering', tech:'Python · SQLite',
    description:'Follow a payment from a late statement to the last cent of a three-way split.',
    question:'Did royalties fall, or is a statement missing?',
    scale:`${num(data.ledger.receipts)} receipts` },
  { id:'resale', name:'Resale estimator', field:'Predictive modeling', tech:'Python · Statistics',
    description:'Price a used forklift and see when the model withholds an estimate.',
    question:'How much room is left after repairs and freight?',
    scale:`${num(data.resale.sales)} sales` },
  { id:'signals', name:'Catalog radar', field:'Time series', tech:'Python · Backtesting',
    description:'Separate a lasting comeback from a seasonal spike in listening.',
    question:'Which tracks will still be up four weeks from now?',
    scale:`${num(data.catalog.length * data.signals.counts[0].length)} track-weeks` },
  { id:'compiler', name:'Context compiler', field:'AI tooling', tech:'JavaScript · Optimization',
    description:'Compile a research brief with a byte limit and rules for who can see each claim.',
    question:'Which claims survive a withdrawal and a strict size limit?',
    scale:`${data.notes.length} revisions` },
  { id:'forecast', name:'Forecast room', field:'Machine learning', tech:'Neural networks',
    description:'Train a neural network to predict an artist’s next eight weeks. Change the evidence, make your own call and see who was closer.',
    question:'Can a neural network spot lasting audience growth better than a simple historical average?',
    scale:'Five artist folds · three test weeks' },
  { id:'lineup', name:'Lineup studio', field:'Festival programming', tech:'Dynamic programming',
    description:'Book a festival with your live room. Compare the group’s lineup with your picks and AI, then print the poster.',
    question:'Who makes the bill when time, money and musical variety all matter?',
    scale:'Six slots · one stage' }
]
const icons = {
  menu:'M4 5h16M4 12h16M4 19h16', pause:'M8 5v14M16 5v14', play:'M6 4l13 8-13 8z', share:'M5 12v8h14v-8M12 3v12M7 8l5-5 5 5',
  next:'M4 12h16m-7-7 7 7-7 7', arrow:'M5 19 19 5M5 5h14v14',
  back:'M20 12H4m7-7-7 7 7 7', close:'M5 5l14 14M5 19 19 5',
  run:'M4 6l6 6-6 6m9 0h7', download:'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',
  reset:'M4 11a8 8 0 1 1 2 7M4 4v7h7', up:'M12 20V4M5 11l7-7 7 7',
  notes:'M5 3h14v18H5zM9 8h6M9 12h6M9 16h3'
}
const icon = (name, size=18) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none"
  aria-hidden="true" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">
  <path d="${icons[name]}"/></svg>`

function segments(name, pairs, current, label) {
  return `<div class="segments" role="group" aria-label="${label}">${pairs.map(([value, text]) =>
    `<button data-control="${name}" value="${value}" aria-pressed="${current === value}">${text}</button>`).join('')}</div>`
}
function select(name, label, pairs, value) {
  return `<label class="picker"><span>${label}</span><select data-control="${name}">${pairs.map(([k, v]) =>
    `<option value="${k}" ${value === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>`
}
function slider(name, label, value, min, max, step, format) {
  return `<label class="slider"><span>${label}<output>${format(value)}</output></span>
    <input aria-label="${label}" aria-valuetext="${format(value)}" type="range" data-control="${name}"
    min="${min}" max="${max}" value="${value}" step="${step}"></label>`
}
function metric(label, value, detail='') {
  return `<div class="metric"><span>${label}</span><strong>${value}</strong><small>${detail}</small></div>`
}
const tag = (text, tone='') => `<span class="tag ${tone}">${text}</span>`
function table(labels, rows, caption) {
  const wide = labels.length > 4
  if (wide) rows = rows.map(row => {
    let cell = 0
    return row.replaceAll('<td>', () => `<td data-label="${labels[cell++]}">`)
  })
  return `<div class="scroll"><table class="${wide?'wide':''}" aria-label="${caption}"><thead><tr>${labels.map(label =>
    `<th scope="col">${label}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`
}
function download(filename, content, type='text/plain') {
  const href = URL.createObjectURL(new Blob([content], {type: type + ';charset=utf-8'}))
  const link = Object.assign(document.createElement('a'), { download:filename, href })
  link.click()
  setTimeout(() => URL.revokeObjectURL(href), 2000)
}

function plot(lines, labels, { label, cutoff, unit='', height=226, rate=false } = {}) {
  const w = 680, h = height, left=63, bottom=h-34, top=15, right=w-36
  const values = lines.flatMap(s => s.ys).filter(y => y !== null)
  const max = Math.max(1, ...values)
  const scale = 10 ** Math.floor(Math.log10(max/4))
  const step = rate ? 25 : Math.ceil(max/4/scale) * scale
  const x = i => left + i*(right-left)/(labels.length-1)
  const y = v => bottom - v*(bottom-top)/(4*step)
  const ticks = Array.from({length:5}, (_, i) => i*step)
  const text = n => rate ? n+'%' : unit + (n >= 1000 ? (n/1000)+'k' : n)
  return `<svg class="chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}">
    ${cutoff ? `<rect x="${x(cutoff-.5)}" width="${right-x(cutoff-.5)}" y="${top}" height="${bottom-top}" fill="#edf1e2"/>` : ''}
    ${ticks.map(v => `<path stroke="#dbddd4" d="M${left} ${y(v)}H${right}"/>
      <text x="${left-9}" y="${y(v)+5}" text-anchor="end">${text(v)}</text>`).join('')}
    ${labels.map((l,i) => `<text text-anchor="middle" x="${x(i)}" y="${bottom+24}">${l}</text>`).join('')}
    ${lines.map(({ys, color, dash}) => {
      const d = ys.map((v,i)=> v === null ? '' : `${!i || ys[i-1] === null?'M':'L'}${x(i)} ${y(v)}`).join(' ')
      return `<path ${dash?'':'pathLength="1" class="draw"'} fill="none" stroke="${color}" stroke-width="3" stroke-linejoin="round" d="${d}" ${dash?'stroke-dasharray="6 5"':''}/>
        ${ys.map((v,i) => v === null ? '' : `<circle cx="${x(i)}" cy="${y(v)}" r="4.5" stroke="white" stroke-width="1.5" fill="${color}">
          <title>${labels[i]} · ${unit}${num(v)}${rate?'%':''}</title></circle>`).join('')}`
    }).join('')}</svg>`
}
const key = items => `<div class="legend">${items.map(([color,label]) =>
  `<span><i style="background:${color}"></i>${label}</span>`).join('')}</div>`
function artistSelect(value) {
  return select('artist','Artist',data.scout.artists.map((a,i)=>[i,a.name]).sort((a,b)=>a[1].localeCompare(b[1])),value)
}
function artistLinks(id, destinations) {
  return destinations.map(name=>`<a class="link" href="#${name}" data-artist="${id}">
    ${projects.find(p=>p.id===name).name} ${icon('next',15)}</a>`).join('')
}
function pager(page,pages) {
  if(pages<=1)return ''
  return `<div class="pager">
    <button data-control="page" value="${page-1}" ${page?'':'disabled'} aria-label="Previous page">${icon('back')}</button>
    ${page+1} / ${pages}
    <button data-control="page" value="${page+1}" ${page+1<pages?'':'disabled'} aria-label="Next page">${icon('next')}</button></div>`
}
