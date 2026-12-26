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
    scale:`${data.notes.length} revisions` }
]
const icons = {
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

function plot(lines, labels, { label, cutoff, unit='', height=226 } = {}) {
  const w = 680, h = height, left=54, bottom=h-34, top=15, right=w-18
  const values = lines.flatMap(s => s.ys).filter(y => y !== null)
  const max = Math.max(1, ...values)
  const scale = 10 ** Math.floor(Math.log10(max/4))
  const step = Math.ceil(max/4/scale) * scale
  const x = i => left + i*(right-left)/(labels.length-1)
  const y = v => bottom - v*(bottom-top)/(4*step)
  const ticks = Array.from({length:5}, (_, i) => i*step)
  const text = n => unit + (n >= 1000 ? (n/1000)+'k' : n)
  return `<svg class="chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}">
    ${cutoff ? `<rect x="${x(cutoff-.5)}" width="${right-x(cutoff-.5)}" y="${top}" height="${bottom-top}" fill="#edf1e2"/>` : ''}
    ${ticks.map(v => `<path stroke="#dbddd4" d="M${left} ${y(v)}H${right}"/>
      <text x="${left-9}" y="${y(v)+5}" text-anchor="end">${text(v)}</text>`).join('')}
    ${labels.map((l,i) => `<text text-anchor="middle" x="${x(i)}" y="${bottom+24}">${l}</text>`).join('')}
    ${lines.map(({ys, color, dash}) => {
      const d = ys.map((v,i)=> v === null ? '' : `${!i || ys[i-1] === null?'M':'L'}${x(i)} ${y(v)}`).join(' ')
      return `<path fill="none" stroke="${color}" stroke-width="3" stroke-linejoin="round" d="${d}" ${dash?'stroke-dasharray="6 5"':''}/>
        ${ys.map((v,i) => v === null ? '' : `<circle cx="${x(i)}" cy="${y(v)}" r="4.5" stroke="white" stroke-width="1.5" fill="${color}">
          <title>${labels[i]} · ${unit}${num(v)}</title></circle>`).join('')}`
    }).join('')}</svg>`
}
const key = items => `<div class="legend">${items.map(([color,label]) =>
  `<span><i style="background:${color}"></i>${label}</span>`).join('')}</div>`
