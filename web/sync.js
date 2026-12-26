const Sync = (() => {
  const model=data.sync, masters=data.identity.masters
  const defaults=()=>({root:'MX-006-0',market:'Dune',media:'Film',start:5,months:6,assume:0,queue:'All',page:0})
  let s=defaults()
  function graph(current){
    const trace=current.trace, index=new Map(trace.map((t,i)=>[t.id,i]))
    const x=i=>25+50*i,y=i=>i%2?97:23
    const issue=id=>current.findings.some(f=>f.id===id)
    const edges=trace.flatMap((n,i)=>model.nodes[n.id].links.filter(id=>index.has(id)).map(id=>{
      const j=index.get(id)
      return `<path d="M${x(i)} ${y(i)} Q${(x(i)+x(j))/2} 60 ${x(j)} ${y(j)}" fill="none" stroke="#586b58" stroke-width="1.5" class="flow"/>`
    }))
    return `<div class="rights-map"><svg viewBox="0 0 ${50*trace.length} 120" role="img" aria-label="Dependencies and blocking assets">
      ${edges.join('')}${trace.map((n,i)=>`<circle r="14" cx="${x(i)}" cy="${y(i)}" fill="${issue(n.id)?'#ae4421':'#246347'}"/>
        <text x="${x(i)}" y="${y(i)+3.5}" fill="white" text-anchor="middle" font-size="11">${i+1}</text>`).join('')}</svg>
      <div>${trace.map((n,i)=>`<button class="link" data-action="asset" value="${n.id}"><span class="tag ${issue(n.id)?'warn':'good'}">${i+1}</span> ${n.id} · ${issue(n.id)?'Hold':'Clear'} ${icon('next',14)}</button>`).join('')}</div>
      </div>`
  }
  function results(){
    const all=masters.map(m=>({...m,...Music.clearance(model,m.code,s)}))
    const current=all.find(m=>m.code===s.root)
    const count=all.filter(m=>m.pass).length
    const filtered=all.filter(m=>s.queue==='All'||(s.queue==='Pass'?m.pass:!m.pass))
    const pages=Math.ceil(filtered.length/8),page=Math.max(0,Math.min(pages-1,s.page))
    const scenario=s.assume?'Hypothetical · ':''
    return `<div class="metrics">
      ${metric('Request',current.pass?'Pass':'Hold',scenario+current.findings.length+' blocking items')}
      ${metric('Dependencies',current.trace.length,`${current.trace.filter(t=>t.layer==='Master').length} masters · ${current.trace.filter(t=>t.layer==='Work').length} works`)}
      ${metric('Catalog fits',`${count} / ${all.length}`,`Months ${s.start}–${s.start+s.months-1} inclusive`)}
    </div>
    <section class="panel" id="permission" tabindex="-1"><div class="between"><div><span class="eyebrow">${current.credit} / ${current.version}</span>
      <h2>${current.title}</h2></div><button class="secondary" data-action="memo">${icon('download')} Decision memo</button></div>
      <p class="hint">${s.assume?'Hypothetical only. Waiting signatures count as received. Other restrictions still apply.':
        'As filed. Check the recording, the underlying work and each sampled asset separately.'}</p>
      ${graph(current)}
      <div class="rights-grid">${current.trace.map(t=>`<article class="asset" id="asset-${t.id}" tabindex="-1">
        <div class="between"><b>${t.id} · ${t.layer}</b>${tag(t.total/100+'% claimed',t.total!==10000?'warn':'')}</div>
        <small>${t.parent?'Required by '+t.parent:'Requested recording'}</small>
        ${t.claims.map(c=>`<div class="claim"><div class="between"><b>${c.owner}</b><b>${c.bp/100}%</b></div>
          <small>${c.ref} · ${c.consent} · M${c.first}–${c.until-1}</small>
          <small>${c.zones.join(' / ')} · ${c.media.join(' / ')}</small>
          <div class="badges">${c.issues.length?c.issues.map(x=>tag(x,'warn')).join(''):tag(s.assume&&c.consent==='Waiting'?'Assumed':'Fits request','good')}</div></div>`).join('')}
        ${t.total!==10000?tag(t.total>10000?'Overclaimed':'Incomplete split','warn'):''}
      </article>`).join('')}</div>
      <p class="hint">${current.pass?'All modeled conditions pass for this request. This is a fictional policy exercise.':
        'Resolve each item before proceeding. '+[...new Set(current.findings.map(f=>f.issue))].join(' · ')+'.'}</p>
    </section>
    <section class="panel"><div class="between"><h2>Alternative versions</h2>
      ${segments('queue',[['All','All'],['Pass','Pass'],['Hold','Hold']],s.queue,'Policy result')}</div>
      ${filtered.length?table(['Recording','Version','Result','Inspect'],filtered.slice(page*8,page*8+8).map(m=>
        `<tr><td>${m.title}</td><td>${m.version}</td><td>${tag(m.pass?'Pass':'Hold',m.pass?'good':'warn')}</td>
          <td><button class="link" data-control="inspect" value="${m.code}">${m.code} ${icon('arrow',15)}</button></td></tr>`),'Matches under current policy'):
          '<p>No versions meet these conditions.</p>'}
      ${pager(page,pages)}</section>`
  }
  function render(){
    const options=names=>names.map(x=>[x,x])
    return `<div class="toolbar"><h2>Usage request</h2>
      ${segments('assume',[[0,'As filed'],[1,'Assume signatures']],s.assume,'Pending consents')}</div>
      <section class="panel controls"><div class="filters">
        ${select('root','Master',masters.map(m=>[m.code,m.title+' · '+m.version]),s.root)}
        ${select('market','Territory',options([...model.markets,'All']),s.market)}
        ${select('media','Use',options(model.media),s.media)}
      </div>
      <div class="slider-pair">
        ${slider('start','Start month',s.start,1,24,1,n=>'M'+n)}
        ${slider('months','License length',s.months,1,24,1,n=>n+' mo')}
      </div></section><div data-live="rights">${results()}</div>`
  }
  function action(name,value){
    if(name==='asset'){
      const el=document.getElementById('asset-'+value)
      el.focus({preventScroll:true});el.scrollIntoView({block:'center'})
      return
    }
    if(name!=='memo')return
    const r=Music.clearance(model,s.root,s)
    const lines=[`Synthetic request · ${s.root} · ${s.media} / ${s.market} · M${s.start}–${s.start+s.months-1}`,
      `${s.assume?'Hypothetical signatures':'As filed'} · ${r.pass?'PASS':'HOLD'}`]
    for (const t of r.trace){
      lines.push(`\n${t.id} / ${t.layer} / ${t.total/100}% · ${t.parent||'Request'}`)
      for(const c of t.claims) lines.push(`${c.ref}  ${c.owner}  ${c.bp/100}%  ${c.consent}  M${c.first}–${c.until-1}  ${c.zones.join('/')}  ${c.media.join('/')}`)
    }
    for(const f of r.findings) lines.push(`HOLD  ${f.ref}  ${f.issue}`)
    download('sync-'+s.root+'.txt',lines.join('\n')+'\n')
  }
  function method(){
    return `<h3>Trace the full dependency graph</h3>
      <p>The simulated policy requires exactly 100% represented on every recording and work. Each grant must cover every requested market, the full interval and the selected use. A sampled recording brings its own underlying work.</p>
      <p>Depth-first traversal checks shared dependencies once. Unknown assets and cycles block the request. The hypothetical signature switch only resolves waiting signatures. It leaves ownership and term gaps untouched.</p>
      <p>These are invented test rules. Passing a scenario never grants permission to use a real recording.</p>
      <code>fieldwork/rights.py · web/music.js</code>`
  }
  return {render,method,action,reset:()=>{s=defaults()},focus:root=>{s={...defaults(),root}},
    set:(k,v)=>{s[k==='inspect'?'root':k]=['start','months','page','assume'].includes(k)?+v:v;if(k!=='page')s.page=0}}
})()
