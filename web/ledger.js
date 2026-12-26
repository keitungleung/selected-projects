const Payments = (() => {
  const { history, events } = data.ledger
  const rows = events.map(e => e.rows.map(line =>
    Object.fromEntries(e.fields.map((key,i) => [key, line[i]]))))
  const defaults = () => ({ stage:0, service:'all', record:'all', type:'all', page:0 })
  let s = defaults()
  const perPage = 8
  const labels = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
  const decisions = [
    'One file is late. A second copy of Timbryx arrived with identical lines. Each counts just once.',
    'Zinnel arrived. One ID is unmapped and one line has two amounts. Both stay out of the total.',
    'Zinnel replaced its file. A later retry of revision one cannot undo the correction. All four sources are closed.'
  ]

  function filtered() {
    return rows[s.stage].filter(r =>
      (s.service === 'all' || s.service === r.service) &&
      (s.record === 'all' || Number(s.record) === r.recording) &&
      (s.type === 'all' || s.type === 'held' && r.reason ||
       s.type === 'credits' && r.payable < 0 || s.type === 'copies' && r.copies > 1))
  }

  function set(k, v) {
    if(k==='slice'){s={...defaults(),stage:s.stage,service:v};return}
    if (k === 'stage') {
      s = { ...defaults(), stage:Number(v) }
      if (s.stage === 1) s.type = 'held'
    } else if (k === 'page') s.page = Number(v)
    else { s[k] = v; s.page = 0 }
  }

  function mix(e){
    return `<section class="panel"><div class="between"><h2>Where the money came from</h2>
      <button class="link" data-control="slice" value="all">All statements</button></div>
      <div class="market-strip">${e.files.map((f,i)=>`<div style="background:${Art.colors[i+2]};width:${100*f.cents/e.cents}%"></div>`).join('')}</div>
      <div class="mix">${e.files.map((f,i)=>`<button data-control="slice" value="${f.service}" aria-pressed="${f.service===s.service}">
        <i style="background:${Art.colors[i+2]}"></i>${f.service} · ${f.seen?percent(f.cents/e.cents):'Missing'}</button>`).join('')}</div>
      <p class="hint">Share of the payable amount at this stage. Choose a service to inspect its individual lines below.</p></section>`
  }
  function trace(r) {
    let content = `<div class="eyebrow">December / Revision ${r.revision} / ${r.copies} raw ${r.copies===1?'row':'rows'}</div>`
    if (r.reason) {
      const held = events[s.stage].held.filter(x => x[0] === r.service && x[1] === r.line)
      content += `<h3>${r.reason}</h3><p>The entire line is quarantined until a new file resolves it.</p>
        ${table(['Local ID','Zone','Reported'], held.map(([, ,local, zone, value]) =>
          `<tr><td>${local}</td><td>${zone}</td><td>${cents(value)}</td></tr>`),'Unresolved variants')}`
    } else {
      const rec = data.catalog[r.recording]
      const parts = Engine.allocate(r.payable,rec.shares)
      content += `<h3>${rec.title} · ${rec.artist}</h3><p>${r.service} / ${r.local_id} → ${rec.id} · ${r.zone}</p>
        ${table(['Recipient','Split','Allocated'], ['Creator','Imprint','Admin'].map((role,i) =>
          `<tr><td>${role}</td><td>${rec.shares[i]/100}%</td><td>${cents(parts[i])}</td></tr>`),
          'Royalty allocation')}<div class="between sum"><b>Settled</b><b>${cents(r.payable)}</b></div>
        <p>Whole cents go to each recipient first. Leftover cents go in order of largest fractional remainder. Credits reverse the same split.</p>
        <a class="link" href="#signals" data-link="signals" data-record="${r.recording}">View listening history ${icon('next')}</a>`
    }
    show(`${r.service} · line ${r.line}`, content)
  }

  function action(name, value) {
    const matches = filtered()
    if (name === 'trace') trace(matches[Number(value)])
    if (name === 'download') {
      const header = 'service,line,revision,local_id,zone,recording,cents,creator,imprint,admin,reason'
      const body = matches.map(r => {
        const rec = data.catalog[r.recording]
        const parts = r.reason ? [null,null,null] : Engine.allocate(r.payable, rec.shares)
        return [r.service,r.line,r.revision,r.local_id,r.zone,rec?.id,r.payable,...parts,r.reason].join(',')
      })
      download(`ledger-stage-${s.stage+1}.csv`, [header,...body].join('\n')+'\n','text/csv')
    }
  }

  function render() {
    const e = events[s.stage]
    const ready = e.files.filter(f => f.state==='Closed').length
    const change = e.cents / history.at(-1) - 1
    const prior = history.map(n => Math.round(n / 100))
    const matches = filtered()
    const start = s.page * perPage, pages = Math.ceil(matches.length / perPage)
    const subset = matches.slice(start,start+perPage)
    const total = matches.reduce((sum, r) => sum + (r.payable || 0),0)
    return `<div class="toolbar"><h2>Replay December</h2>
      ${segments('stage',[[0,'1. First delivery'],[1,'2. Late file'],[2,'3. Correction']],s.stage,'Statement arrival')}</div>
      <div class="metrics" aria-live="polite">
        ${metric('Payable so far',cents(e.cents),'December · all services')}
        ${metric('Files closed',`${ready} / ${e.files.length}`,`${e.files.reduce((n,f)=>n+f.retries,0)} duplicate rows ignored`)}
        ${metric('Month over month',e.closed ? (change>=0?'+':'')+percent(change) : 'Withheld',
          e.closed ? 'All checks passed' : 'Waiting for a clean close')}
      </div>
      <div class="twins"><section class="panel"><div class="between"><h2>Monthly receipts</h2>
        ${tag(e.closed?'Final':'Provisional',e.closed?'good':'warn')}</div>
        ${plot([{ys:[...prior,Math.round(e.cents/100)], color:'#cd4928'}], labels,
          {label:'Monthly receipts in dollars. Last month '+cents(history.at(-1))+', December '+cents(e.cents),unit:'$',height:215})}
        <p class="hint">November closed at ${cents(history.at(-1))}. ${decisions[s.stage]}</p></section>
      <section class="panel"><h2>Statement coverage</h2>
        ${table(['Service','Revision','Payable','Status'], e.files.map(f =>
          `<tr><td>${f.service}</td><td>${f.revision?'r'+f.revision:'—'}</td>
          <td>${f.seen?cents(f.cents):'—'}</td><td>${tag(f.state, f.state==='Closed'?'good':'warn')}</td></tr>`),'Source coverage')}
        <p class="hint">Each file should contain ${e.files[0].expected_lines} distinct lines. Exact retries count once. Conflicts block publication.</p>
      </section></div>
      ${mix(e)}
      <section class="panel" id="payments" tabindex="-1"><div class="between"><h2>Payment explorer</h2>
        <button class="plain" data-action="download" ${matches.length?'':'disabled'}>${icon('download')} CSV</button></div>
        <div class="filters">
          ${select('service','Service',[['all','All services'],...e.files.map(f=>[f.service,f.service])],s.service)}
          ${select('record','Recording',[['all','All recordings'],...data.catalog.map((r,i)=>[String(i),r.title])],s.record)}
          ${select('type','Show',[['all','All lines'],['held','On hold'],['credits','Credits'],['copies','Duplicates']],s.type)}</div>
        <p class="hint">${num(matches.length)} lines · ${cents(total)} payable. Open any line to trace its source and allocation.</p>
        ${matches.length ? table(['Source / line','Local ID','Recording','Zone','Payable','Detail'],
          subset.map((r,i) => `<tr><td>${r.service} / ${r.line}</td><td>${r.local_id || '—'}</td>
          <td>${data.catalog[r.recording]?.title ?? tag(r.reason,'warn')}</td><td>${r.zone || '—'}</td>
          <td>${cents(r.payable)}</td><td><button class="link" aria-label="Trace ${r.service} line ${r.line}"
          data-action="trace" value="${start+i}">Trace ${icon('arrow',15)}</button></td></tr>`),'Payment lineage')
          : '<p class="empty">No matching lines at this stage. Try another filter or delivery.</p>'}
        ${pages>1 ? `<div class="pager">
          <button data-control="page" value="${s.page-1}" ${s.page?'':'disabled'} aria-label="Previous page">${icon('back')}</button>
          ${s.page+1} / ${pages}
          <button data-control="page" value="${s.page+1}" ${s.page+1<pages?'':'disabled'} aria-label="Next page">${icon('next')}</button></div>`:''}
      </section>`
  }
  function method() {
    return `<h3>Close a statement without losing its history</h3>
      <p>An append-only SQLite warehouse stores every delivery. A window function chooses the highest visible revision for each service and month. An older retry cannot replace a newer correction.</p>
      <pre>max(revision) OVER (
  PARTITION BY period, service
) AS latest</pre>
      <p>The next view groups exact duplicates. Two different amounts for one line block that line entirely. A local track ID has meaning only alongside its service.</p>
      <p>The four-source manifest controls publication. This fixture uses one currency and full replacements. Partial corrections would need a different contract.</p>
      <code>fieldwork/sql/reconcile.sql</code>`
  }
  return { render, method, set, action, reset:()=>{s=defaults()},
    focus:id=>{s={...defaults(),stage:2,record:String(id)}} }
})()
