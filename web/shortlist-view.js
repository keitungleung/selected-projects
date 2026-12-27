const ShortlistView=(()=>{
  const label=id=>data.scout.artists[id].name
  const code=id=>data.scout.artists[id].id
  const rank=n=>n==null?'—':'#'+n
  const note=r=>r.shift===null?r.reason:r.shift===0?'Same rank':
    `AI puts this artist ${Math.abs(r.shift)} ${Math.abs(r.shift)===1?'place':'places'} ${r.shift>0?'higher':'lower'}`
  const result=r=>r.row.hit===null?'Unknown':r.row.hit?'Lift':'Miss'
  const flag=r=>tag(result(r),r.row.hit===null?'':r.row.hit?'good':'warn')

  function empty(){
    return Room.recent()+`<section class="panel short-empty"><div>
      <span class="eyebrow">Forecast room &nbsp; / &nbsp; A&amp;R</span>
      <h2>Your picks vs. the model</h2>
      <p>Star an artist in Scout to compare your listening priorities with the AI’s eight-week growth forecast. You can also start with ten fictional artists and change their scores.</p>
      <div class="short-actions"><button class="primary" data-control="example" value="1">Try 10 artists ${icon('next')}</button>
        <button class="secondary" data-control="tab" value="Scout">Browse artists</button>
        <button class="link" data-action="import-list">Import CSV</button></div>
      <small>This browser remembers your picks and personal scores.</small></div>
      <div class="short-art">${Art.print(10)}</div></section>`
  }

  function controls(s){
    return `<div class="short-settings">
      ${select('week','Observation',data.scout.weeks.map(w=>[w,'Week '+w]),s.week)}
      ${select('predictor','AI forecast',Object.entries(Shortlist.methods),s.predictor)}
      <div class="score-presets"><span>Scoring weights</span>${segments('preset',Object.keys(data.scout.weights).map(k=>[k,k]),s.custom?'':s.preset,'Score weights')}</div>
      <button class="link" data-control="custom" value="toggle">${s.custom?'Restore preset':'Tune weights'} ${icon('next',15)}</button></div>`
  }

  function curves(board,selected){
    const n=board.mine.length
    const endpoint=(r,other)=>{
      const value=other?percent(r.p):r.priority
      const position=other?r.ai:r.mine
      return `<button data-control="review" data-artist-id="${r.id}" value="${r.id}" aria-pressed="${selected.id===r.id}"
        aria-label="${label(r.id)} · ${other?'AI':'My'} rank ${position} · ${other?value:value+' points'}">
        <small>${rank(position)}</small><span>${label(r.id)}${r.manual!==undefined&&!other?' ✎':''}</span><b>${value}</b>
      </button>`
    }
    const order=new Map(board.ai.map((r,i)=>[r.id,i]))
    const paths=board.mine.map((r,i)=>{
      const y=i*40+20, end=order.get(r.id)*40+20
      const d=`M0 ${y} C46 ${y} 54 ${end} 100 ${end}`
      return `<g data-artist-id="${r.id}" class="${r.id===selected.id?'chosen':''}">
        <path d="${d}" vector-effect="non-scaling-stroke"/>
        ${r.id===selected.id?`<path d="${d}" vector-effect="non-scaling-stroke" class="ribbon-pulse"/>`:''}
      </g>`
    })
    const i=board.mine.indexOf(selected)
    if(i>=0)paths.push(...paths.splice(i,1))
    return `<div class="order-labels"><span>My score <small>/ 100</small></span><span>AI chance <small>/ 8 weeks</small></span></div>
      <div class="rank-frame scroll"><div class="rank-grid">
        <div class="my-order">${board.mine.map(r=>endpoint(r,false)).join('')}</div>
        <svg viewBox="0 0 100 ${40*n}" preserveAspectRatio="none" aria-hidden="true">${paths.join('')}</svg>
        <div class="ai-order">${board.ai.map(r=>endpoint(r,true)).join('')}</div>
      </div></div>
      <p>${n===1?'Star another artist in Scout to compare their ranks.':'Select a name on either side to follow its line and adjust your score. Equal scores share a rank.'}</p>`
  }

  function tableView(board,selected,s){
    const rows=board[s.order]
    return `<div class="short-sort">${segments('order',[['mine','My rank'],['ai','AI rank'],['gaps','Biggest gaps']],s.order,'Sort artists')}</div>
      <div class="review-table scroll">${rows.map(r=>`<button data-control="review" value="${r.id}" aria-pressed="${r.id===selected.id}">
        <span><b>${label(r.id)}</b><small>${note(r)}</small></span>
        <span class="short-track"><span>Me ${rank(r.mine)} <b>${r.priority}/100</b></span>
          <i><i style="width:${r.priority}%"></i></i></span>
        <span class="short-track"><span>AI ${rank(r.ai)} <b>${percent(r.p)}</b></span>
          <i><i style="width:${100*r.p}%"></i></i></span>
        ${s.outcomes?flag(r):''}
      </button>`).join('')}</div>`
  }

  function boardView(board,selected,s){
    if(!board.mine.length)return `<section class="panel no-ai"><span class="eyebrow">Forecast room</span>
      <h2>${s.week===12?'Forecasts start at week 20':'No eligible forecasts at week '+s.week}</h2>
      <p>${s.week===12?'At week 12 there are no completed eight-week outcomes to learn from.':'These saved artists need complete history and eligible recording evidence.'} Your shortlist is unchanged.</p>
      <button class="secondary" data-control="week" value="${s.week===12?20:36}">${s.week===12?'See week 20':'See week 36'} ${icon('next')}</button></section>`
    return `<section class="short-chart ${s.view==='lines'?'dark-chart':''}">
      <div class="between"><h2>Your picks vs. AI</h2>
        ${segments('view',[['lines','Rank lines'],['scores','All scores']],s.view,'Compare shortlist')}</div>
      ${s.view==='lines'?curves(board,selected):tableView(board,selected,s)}
    </section>`
  }

  function scores(r){
    return `<div class="duo">
      <div><small>My priority ${rank(r.mine)}</small><strong>${r.priority??'—'}<small> / 100</small></strong></div>
      <div><small>AI rank ${rank(r.ai)}</small><strong>${percent(r.p)}</strong></div>
      </div><div class="shift">${note(r)}</div>`
  }

  function detail(r,run,s,sleeve){
    const f=r.prediction
    const a=data.scout.artists[r.id]
    const prompt=f?`<div class="model-votes">
      ${['net','peers','blend'].map(key=>`<div class="${s.predictor===key?'picked':''}"><div>
        <span>${Shortlist.methods[key]}</span><b>${percent(f[key])}</b></div>
        <div class="track"><i style="width:${f[key]*100}%"></i></div></div>`).join('')}
      </div><small>${run.epochs} training passes · Seed ${run.seed} · Original inputs</small>`:''
    return `<section class="panel score-detail" id="score-detail" tabindex="-1">
      <div class="artist-line">${sleeve(r.id)}<div><small>${a.genre} · ${a.market} · W${s.week}</small>
        <h2>${a.name}</h2></div></div>
      <div data-live="duo">${scores(r)}</div>
      ${r.valid?`<div class="personal">${slider('personal'+r.id,'My score',r.priority,0,100,1,n=>n+' pts')}
        <div data-live="score-source"><div class="between">
          <small>${r.manual===undefined?(s.custom?'Custom weights':s.preset+' weights')+' · Drag to override':'My rating · Weighted score '+r.row.score}</small>
          ${r.manual===undefined?'':`<button class="link" data-control="auto" value="${r.id}">Use weights</button>`}
        </div></div></div>`:''}
      ${prompt}
      <div class="short-actions">
        ${f?`<a class="primary" href="#forecast/${a.id}/${s.week}">Forecast room ${icon('arrow',16)}</a>`:''}
        <button class="link" data-action="evidence">View dossier ${icon('next',15)}</button>
        <button class="link" data-control="pin" value="${r.id}">Remove</button>
      </div>
    </section>`
  }

  function audit(board){
    const {mine,ai,k,overlap}=Shortlist.replay(board)
    const block=(title,list)=>`<div><h3>${title} · ${list.hits} / ${list.observed} hits</h3>
      ${list.picks.map(r=>`<button data-control="review" value="${r.id}">${label(r.id)} ${flag(r)}</button>`).join('')}</div>`
    return `<section class="panel short-results"><div class="between"><h2>What happened eight weeks later?</h2>
      ${tag(overlap+' of '+k+' picks in common')}</div>
      <div class="twins">${block('My top '+k,mine)}${block('AI top '+k,ai)}</div>
      <p class="hint">Unknown outcomes don’t count toward the hit rate. Ties at the cutoff use artist ID. All scores shows the outcome for every forecast. Changing scores after a reveal is exploratory.</p></section>`
  }

  function render({s,board,selected,run,sleeve,card}){
    const n=board.mine.length
    const count=board.all.filter(r=>r.valid).length
    return Room.recent()+`<div class="short-heading"><div><span class="eyebrow">Forecast room · Shortlist</span>
      <strong>${board.all.length} saved · ${n} forecast${n===1?'':'s'}</strong></div>
      <div class="short-actions">
        ${Room.available()?`<button class="primary" data-action="new-room">${icon('share')} Start a live room</button>`:''}
        <button class="${Room.available()?'link':'primary'}" data-action="invite">${Room.available()?'Send a snapshot':'Invite a scorer'}</button>
        ${n?`<button class="link" data-control="outcomes" value="${s.outcomes?0:1}">${s.outcomes?'Hide results':'Reveal results'}</button>`:''}
      <button class="secondary" data-action="scout-csv" ${!count?'disabled':''}>${icon('download')} Export shortlist</button></div>
    </div>
    <div class="save-info"><span role="status">${Sessions.status()}</span><a class="link" href="#lineup/mine">Build a lineup ${icon('next',15)}</a>
      <button class="link" data-action="import-list">Import CSV</button>
      <button class="link" data-action="clear-picks">Clear shortlist</button></div>
    <div class="short-pair">
      <div data-live="rank-chart">${boardView(board,selected,s)}</div>
      ${detail(selected,run,s,sleeve)}
    </div>
    <p class="hint short-caption">Your score sets listening priority. The AI estimates the chance of beating the recent median by both 20% and 1,000 listeners in at least five of the next eight weeks. Both rankings include only artists with forecasts. Each personal rating applies to one week. Invitations include the current scores only.</p>
    ${s.outcomes&&n?`<div data-live="audit-results">${audit(board)}</div>`:''}
    ${board.missing.length?`<section class="panel holds"><h2>Saved without forecasts</h2>
      <p class="hint">Recording status and coverage are checked again each week. Only eligible artists export.</p>
      ${board.missing.map(r=>`<button data-control="review" value="${r.id}" aria-pressed="${selected.id===r.id}">
        <b>${label(r.id)}</b><span>${r.priority??'—'} / 100</span><span>${r.reason}</span></button>`).join('')}</section>`:''}
    <details class="review-dossier" ${s.showDossier?'open':''}><summary>Artist dossier · ${label(selected.id)}</summary>
      ${card(selected.row)}</details>`
  }
  return {render,controls,empty}
})()
