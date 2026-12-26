const Compiler = (() => {
  const defaults = () => ({ audience:'public', topic:'all', budget:360, revoke:'none' })
  let s = defaults()
  const sources = projects.filter(p=>['ledger','resale','signals'].includes(p.id))
  const options = [...new Set(data.notes.filter(n=>n.access==='public').map(n=>n.id))]
    .filter(id=>!data.notes.some(n=>n.id===id && n.access==='withdrawn'))

  function result(out) {
    const considered = out.audit.filter(r=>r.size>0)
    const items = out.audit.filter(r=>!r.reason)
    return `<div class="between"><h2>Compiled brief</h2>
        <button class="plain" data-action="export" ${items.length?'':'disabled'}>${icon('download')} TXT</button></div>
      <div class="usage"><div style="width:${100*out.used/s.budget}%"></div></div>
      <small aria-live="polite">${out.used} / ${s.budget} bytes · ${items.length} of ${considered.length} eligible claims · ${out.weight} points</small>
      <pre class="paper">${escapeHTML(out.text || 'No eligible claim fits. Raise the budget or change the scope.')}</pre>`
  }
  function curve(){
    const budgets=[60,120,180,240,300,360,420,480,540,600,720,840,960,1080,1200]
    const points=budgets.map(budget=>Engine.compile(data.notes,{...s,budget}))
    const max=Math.max(1,...points.map(p=>p.weight))
    return `<div class="between"><h2>What do extra bytes buy?</h2>${tag(s.budget+' bytes now')}</div>
      <p class="hint">Each column solves the same packing problem at a different capacity. Select one to apply that budget. A higher column means more editorial weight.</p>
      <div class="capacity">${points.map((p,i)=>`<button data-control="budget" value="${budgets[i]}" aria-label="${budgets[i]} bytes · ${p.weight} points" aria-pressed="${s.budget===budgets[i]}">
        ${p.weight}<i style="height:${Math.max(2,75*p.weight/max)}%"></i><small>${budgets[i]}</small></button>`).join('')}</div>`
  }
  function audit(out) {
    return `<div class="between"><h2>Decision log</h2>
      ${tag(`${data.notes.length} revisions → ${out.audit.length} current`)}</div>
      <p class="hint">Open a citation to inspect its latest revision. Only eligible text is shown. Withdrawing a claim also blocks its earlier drafts. Citations and line breaks count toward the limit.</p>
      ${table(['Citation','Source','Weight','Bytes','Decision'],out.audit.map(r => `<tr>
        <td><button class="link" data-action="claim" value="${r.id}">${r.id} r${r.revision} ${icon("notes",14)}</button></td><td><a class="link" data-source="${r.id}" href="#${r.area}">${sources.find(p=>p.id===r.area).name} ${icon('arrow',14)}</a></td>
        <td>${r.weight}</td><td>${r.size || '—'}</td><td>${tag(r.reason || 'Included',!r.reason?'good':r.reason==='Withdrawn'?'warn':'')}</td>
      </tr>`),'Claim eligibility and allocation')}`
  }
  function render() {
    const out = Engine.compile(data.notes,s)
    return `<div class="toolbar"><h2>Compose a brief</h2>
      ${segments('audience',[['public','Public'],['review','Internal review']],s.audience,'Audience')}</div>
      <div class="twins balance">
        <section class="panel form-stack"><h2>Source policy</h2>
          ${select('topic','Topic',[['all','All projects'],...sources.map(p=>[p.id,p.name])],s.topic)}
          ${select('revoke','Withdraw a claim',[['none','No extra withdrawals'],...options.map(id=>[id,id])],s.revoke)}
          ${slider('budget','UTF-8 budget',s.budget,60,1200,10,v=>num(v)+' B')}
          <p class="hint">These claims come from the final close, the pricing backtest and the frozen alert rule. All audiences use fictional material.</p>
        </section>
        <section class="panel" data-live="brief">${result(out)}</section>
      </div>
      <section class="panel" data-live="capacity">${curve()}</section>
      <section class="panel" data-live="decisions">${audit(out)}</section>`
  }
  function method() {
    return `<h3>Decide what can leave before optimizing</h3>
      <p>The newest revision of each ID wins. A withdrawal is a tombstone. Unknown access levels fail closed. No model or external service sees the result.</p>
      <p>Each permitted claim has an editorial weight and a UTF-8 cost. A 0/1 knapsack solver maximizes total weight within the byte budget. Ties prefer smaller output, then the first solution reached in stable ID order.</p>
      <p>This is a policy simulation on public fixtures. A real system must filter protected documents on a trusted server before sending anything to the client.</p>
      <code>web/engine.js</code>`
  }
  return {render, method, reset:()=>{s=defaults()},
    set:(k,v)=>{s[k]=k==='budget'?Number(v):v},
    action:(name,id)=>{
      const out = Engine.compile(data.notes,s)
      if (name==='export') download('fieldwork-brief.txt',out.text)
      if (name==='claim') {
        const r = out.audit.find(row=>row.id===id)
        const body = r.body ? `<pre class="paper">${escapeHTML(r.body)}</pre>` :
          '<p>This revision was filtered out before budgeting. Its text is omitted.</p>'
        show(`${r.id} · revision ${r.revision}`,
          `${tag(r.reason || 'Included')} ${body}
          <p>Weight ${r.weight} · ${r.size ? r.size+' bytes with citation' : 'No bytes considered'}</p>
          <a class="link" data-source="${r.id}" href="#${r.area}">Inspect source ${icon('next')}</a>`)
      }
    }}
})()
