const Identity=(()=>{
  const model=data.identity
  const index=new Map(model.masters.map(m=>[m.code,m]))
  const defaults=()=>({filter:'Review',threshold:84,gap:8,id:null,page:0,answer:false})
  let s=defaults(), decisions=new Map()
  const classify=()=>Music.resolve(model.rows,s.threshold,s.gap,decisions)
  function detail(r){
    const f=r.feed
    return `<section class="panel" id="recording" tabindex="-1">
      <div class="between"><span class="eyebrow">${f.line} / Incoming</span>${tag(r.state,r.code?'good':'warn')}</div>
      <h2>${f.title}</h2><p>${f.credit||'Unknown artist'} · ${f.version||'No version'} · ${f.seconds?f.seconds+' s':'No duration'} · ${f.code||'No ID'}</p>
      <h3>Candidate masters</h3>
      <small>Points by title / artist / version / duration / ID</small>
      ${r.options.map(x=>{
        const m=index.get(x.code)
        return `<div class="candidate"><div class="between"><b>${m.title} · ${m.version}</b>
          ${tag(x.score+' / 100',x.blockers.length?'warn':'')}</div>
          <small>${m.code} · ${m.credit} · ${m.seconds} s</small>
          <div class="between"><code>${x.parts.join(' + ')}</code>
          ${x.blockers.length?`<small>${x.blockers.join(' · ')}</small>`:
            `<button class="secondary" data-control="match" value="${r.index},${x.code}">${x.code===r.code?'Confirmed link':'Confirm'} ${icon('next',15)}</button>`}</div>
        </div>`
      }).join('')||'<p>No shared artist, title or identifier. Leave the line unresolved.</p>'}
      <div class="between">
        <button class="plain" data-control="skip" value="${r.index}">Leave unlinked</button>
        ${decisions.has(r.index)?`<button class="plain" data-control="undo" value="${r.index}">Undo decision</button>`:''}
        <button class="plain" data-control="answer" value="${Number(!s.answer)}">${s.answer?'Hide truth':'Reveal known master'}</button>
      </div>
      ${s.answer?`<p class="hint">Simulated truth · ${r.truth||'Outside this catalog'}. ${r.code===r.truth?'Agreement.':'Different from current output.'}</p>`:''}
      ${r.code?`<div class="jump-links"><a class="link" href="#sync" data-master="${r.code}">Check usage rights ${icon('next')}</a>
        <a class="link" href="#ledger" data-link="ledger" data-record="${index.get(r.code).song}">Song receipts ${icon('next')}</a></div>`:''}
    </section>`
  }
  function workspace(){
    const m=classify(), filtered=m.examples.filter(r=>s.filter==='All'||r.state===s.filter)
    const pages=Math.ceil(filtered.length/8), page=Math.max(0,Math.min(pages-1,s.page))
    const visible=filtered.slice(page*8,page*8+8), chosen=visible.find(x=>x.index===s.id)||visible[0]
    return `<div class="metrics">
      ${metric('Linked',`${m.links} / ${m.examples.length}`,`${decisions.size} manual decisions`)}
      ${metric('Precision',percent(m.precision),`${m.links-m.correct} false links`)}
      ${metric('Recall',percent(m.recall),`${m.correct} of ${m.known} known masters found`)}
    </div>
    <div class="queue-tiles">${['Linked','Review','Conflict','No match','Confirmed','Skipped'].map(state=>{
      const count=m.examples.filter(x=>x.state===state).length
      return `<button data-control="filter" value="${state}" aria-pressed="${state===s.filter}">${state} · ${count}
        <span class="track"><i style="width:${100*count/m.examples.length}%"></i></span></button>`
    }).join('')}</div>
    <div class="twins discovery"><section class="panel">
      <div class="between"><h2>${s.filter} · ${filtered.length}</h2>
        <button class="plain" data-action="match-csv">${icon('download')} CSV</button></div>
      <div class="roster">${visible.map(r=>`<button data-control="row" value="${r.index}" aria-pressed="${r===chosen}">
        <div><b>${r.feed.title}</b><small>${r.feed.credit||'Unknown artist'} · ${r.feed.line}</small></div>
        ${tag(r.state,r.code?'good':'')}</button>`).join('')||'<p>No rows in this queue. Change the view or adjust the rules.</p>'}</div>
      ${pager(page,pages)}
      <p class="hint">Review decisions override the automatic score. Hard contradictions block a link even during manual review.</p>
    </section>
    ${chosen?detail(chosen):'<section class="panel"><h2>Queue clear</h2><p>Use All to inspect the full feed.</p></section>'}</div>`
  }
  function render(){
    return `<div class="toolbar"><h2>Match the incoming feed</h2>
      ${select('filter','Queue',['All','Review','Conflict','No match','Linked','Confirmed','Skipped'].map(x=>[x,x]),s.filter)}</div>
      <section class="panel slider-pair">
        ${slider('threshold','Minimum score',s.threshold,55,100,1,n=>n+' pts')}
        ${slider('gap','Lead over runner-up',s.gap,0,25,1,n=>n+' pts')}
      </section>
      <div data-live="matches">${workspace()}</div>`
  }
  function set(k,v){
    if(k==='match'){
      const [id,code]=v.split(',')
      decisions.set(+id,code)
      s.filter='Confirmed'
      s.id=+id
      s.page=Math.floor([...decisions].filter(([i,c])=>i<s.id && c).length/8)
    }else if(k==='skip'||k==='undo'){
      if(k==='skip')decisions.set(+v,null)
      else decisions.delete(+v)
      s.id=null
    }else if(k==='answer'){s.answer=!!+v;return}
    else if(k==='row')s.id=+v
    else {s[k]=k==='filter'?v:+v;s.id=null;if(k!=='page')s.page=0}
    s.answer=false
  }
  function action(k){
    if(k!=='match-csv')return
    const lines=classify().examples.map(r=>[r.feed.line,r.state,r.code||'',r.options[0]?.score??'',s.threshold,s.gap].join(','))
    download('resolution.csv',['line,decision,master,best_score,threshold,gap',...lines].join('\n')+'\n','text/csv')
  }
  function method(){
    return `<h3>Find a recording before booking a payment</h3>
      <p>Start with a union of normalized artist, recording ID and title matches. Rank the candidates using string similarity, duration, version and identifier. A contradictory version, artist, ID, title or duration blocks automatic and manual linkage.</p>
      <p>A lead requirement prevents tied scores from picking a master solely by sort order. Try a minimum of 55 and a zero gap to see the resulting false links. Manual decisions stay separate from the threshold.</p>
      <p>Truth is attached after the search and used for evaluation only. The identity feed distinguishes three versions of each of the 96 songs. Ledger links show the shared catalog entry across versions.</p>
      <code>fieldwork/identity.py · web/music.js</code>`
  }
  return {render,set,action,method,reset:()=>{s=defaults();decisions.clear()}}
})()
