const Scout = (() => {
  const model=data.scout, artists=model.artists
  const defaults=()=>({week:36,status:'Eligible',genre:'All',market:'All',preset:'Balanced',id:null,
    tab:'Scout',predictor:'blend',view:'lines',order:'mine',outcomes:false,showDossier:false,
    compare:[],y:1,playing:false,page:0,weights:[...model.weights.Balanced],depth:10,custom:false,reveal:false,query:'',dist:'Any',feed:'All',early:'All'})
  const prior=Sessions.restore(model)
  let s={...defaults(),...prior?.settings}
  const saved=prior?.saved||new Set(),ratings=prior?.ratings||new Map()
  function persist(){Sessions.save(s,saved,ratings)}
  function startOver(){
    stop();saved.clear();ratings.clear();s=defaults();persist()
  }
  function clearPrompt(){
    show('Clear saved shortlist?',`<p>Remove all ${saved.size} saved artists and their scores from this browser? Existing shared links and independent reviews stay intact.</p>
      <div class="short-actions"><button class="secondary" data-action="close">Cancel</button>
      <button class="primary" data-action="erase">Clear shortlist</button></div>`)
  }
  const active=()=>model.frames[model.weeks.indexOf(s.week)]
  const eligible=r=>model.eligible.includes(r.status) && r.score!==null
  const distributed=r=>r.proof.some(p=>p.active && p.kind==='Distribution' && model.groups.includes(p.path.at(-1)))
  const graded=()=>Music.scout(active(),s.weights)
  const leads=a=>a.leads.filter(x=>x[2]<=s.week)
  const age=a=>a.months-Math.floor((36-s.week)*7/30)
  function intake(){
    const frame=model.intake.history[model.weeks.indexOf(s.week)]
    const rows=graded()
    const feeds=model.intake.sources.map(source=>{
      const found=rows.filter(r=>leads(artists[r.artist]).some(x=>x[0]===source))
      const unique=found.filter(r=>leads(artists[r.artist]).length===1)
      return `<tr><td><button class="link" data-control="browse" value="${source}">${source} ${icon('next',14)}</button></td>
        <td>${found.length}</td><td>${unique.length}</td><td>${found.filter(eligible).length}</td></tr>`
    })
    return `<section class="panel"><h2>From leads to artists</h2>
      <p>Start with first appearances in a release feed, opening slots on venue bills and local chart entries. Each provider uses its own IDs. Confirm the crosswalk before combining audience histories.</p>
      <div class="metrics">
        ${metric('Incoming leads',frame.received,`${frame.duplicates} duplicate submissions`)}
        ${metric('Mapped identities',artists.length,`${frame.unresolved.length} unresolved leads held`)}
        ${metric('Ranked prospects',rows.filter(eligible).length,'Recording and coverage checks passed')}
      </div>
      ${table(['Source','Artists','Only here','Eligible'],feeds,'Discovery source overlap')}
      <p class="hint">An artist can surface in several feeds. Only here counts acts this source alone contributed. Select a source to browse eligible prospects.</p>
      <h3>Identity holds</h3>
      <p class="hint">These names already appear in the roster. Without a verified provider ID link they cannot be attached to an existing artist.</p>
      ${table(['Feed','ID','Display name','Week'],frame.unresolved.map(([feed,id,name,w])=>
        `<tr><td>${feed}</td><td>${id}</td><td>${name}</td><td>W${w}</td></tr>`),'Unresolved artist identities')}
    </section>`
  }
  function explain(r) {
    if(!r.pct)return ''
    const axes=r.pct.map((v,i)=>[v,model.factors[i].toLowerCase()]).sort((a,b)=>b[0]-a[0])
    const weak=axes.at(-1)
    return `<p class="hint">Strongest vs. genre peers · ${axes[0][1]} (P${axes[0][0]}) and ${axes[1][1]} (P${axes[1][0]}). Check ${weak[1]} (P${weak[0]}) before advancing.</p>`
  }

  function visible(r) {
    const a=artists[r.artist]
    if(!(a.name+' '+a.id).toLowerCase().includes(s.query.trim().toLowerCase())) return false
    const status=s.status==='Eligible'?eligible(r):s.status==='All' || r.status===s.status
    return status && (s.feed==='All'||leads(a).some(x=>x[0]===s.feed)) && (s.early==='All'||age(a)<=Number(s.early)) && (s.genre==='All'||a.genre===s.genre) && (s.market==='All'||a.market===s.market)
      && (s.dist==='Any'||distributed(r)===(s.dist==='Only'))
  }
  function tier(r) {
    if(!eligible(r)) return r.status==='Major label'?'Excluded':r.score===null?'No score':'Verify first'
    return r.score>=75?'Priority':r.score>=60?'Review':r.score>=45?'Watch':'Monitor'
  }
  function tiny(a) {
    const vals=a.weekly.slice(s.week-12,s.week)
    if(vals.includes(null)) return '<small>Gap</small>'
    const lo=Math.min(...vals), range=Math.max(1,Math.max(...vals)-lo)
    const d=vals.map((v,i)=>`${i*6+2},${28-25*(v-lo)/range}`).join(' ')
    return `<svg width="70" height="32" viewBox="0 0 70 32" aria-hidden="true">
      <polyline points="${d}" stroke="${vals.at(-1)>=vals[0]?'#227050':'#9b4c31'}" fill="none" stroke-width="2"/></svg>`
  }
  function proof(r) {
    const details=r.proof.map(p=>`<li><b>${p.kind} · ${p.active?'Active':'Expired'}</b>
      <div>${p.path.join(' → ')}</div><small>W${p.start}–${p.end-1} · filed W${p.seen}</small></li>`)
    return `<h3>Recording evidence · W${s.week}</h3>
      <ul class="evidence">${details.join('') || '<li>No visible declaration or filing.</li>'}</ul>
      <p class="hint">${{
        'Major label':'Active recording evidence reaches one of the three groups. Excluded from new prospects.',
        'Self-released':'Current self-release evidence on file. Confirm options and exclusivity before outreach.',
        'Indie label':'An independent label holds the recording deal. Check the term and any options before outreach.',
        'Verify':'The available evidence cannot establish the current recording relationship. Hold for verification.'
      }[r.status]} ${distributed(r)?'Major distribution is flagged separately.':''}</p>`
  }
  function card(r) {
    const a=artists[r.artist], pinned=saved.has(r.artist)
    const prediction=eligible(r)?Forecast.experiment(s.week)?.byId.get(r.artist):null
    const end=s.week+(s.reveal?8:0)
    const series=a.weekly.slice(s.week-12,end)
    const total=s.weights.reduce((x,y)=>x+y,0)
    const readings=r.raw && [`${r.raw[0]}%`,`${a.repeat}%`,`${(a.saves/10).toFixed(1)}%`,
      `${(r.raw[3]/100).toFixed(2)} / 4`,`${100-a.top}%`,`${r.raw[5]} / 11`]
    return `<section class="panel profile" id="dossier" tabindex="-1">
      <div class="between profile-head">${sleeve(r.artist)}<div><span class="eyebrow">${a.id} / ${a.genre} / ${a.market}</span><h2>${a.name}</h2></div>
        <div class="grade" style="--p:${r.score||0}%"><b>${r.score??'—'}</b></div></div>
      <div class="badges">${tag(tier(r),eligible(r)?'good':'warn')}${tag(r.status)}
        ${distributed(r)?tag('Major distribution','warn'):''}</div>
      <div class="between subline"><span><b>${r.listeners?num(r.listeners):'Missing'}</b> listeners · week ${s.week}</span>
        <button class="secondary" data-control="pin" value="${r.artist}" ${!pinned&&!eligible(r)?'disabled':''}>
        ${pinned?'Remove from list':'+ Shortlist'}</button></div>
      ${plot([{ys:series,color:'#176548'}],series.map((v,i)=>i%2?'':s.week-11+i),
        {label:'Weekly listeners for '+a.name,cutoff:s.reveal?12:0,height:175})}
      <div class="between"><button class="link" data-control="reveal" value="${Number(!s.reveal)}">
        ${s.reveal?'Hide later weeks':'Reveal next 8 weeks'} ${icon('next',16)}</button>
        ${s.reveal?tag(r.hit===null?'Missing outcome':r.hit?'Sustained lift':'Missed target',r.hit?'good':''):''}</div>
      ${prediction&&s.tab!=='Shortlist'?`<div class="ai-inset">
        <div><small>AI growth forecast · 8 weeks</small><strong>${percent(prediction[s.predictor])}</strong></div>
        <div><span>${Shortlist.methods[s.predictor]}</span>
          ${pinned?`<button class="link" data-control="to-list" value="${r.artist}">See shortlist ${icon('next',15)}</button>`:
          '<small>Shortlist to compare</small>'}</div></div>`:''}
      ${actions(r)}
      <h3>Score breakdown</h3>
      ${explain(r)}
      ${r.raw ? `<p class="hint">Each bar shows the genre percentile. The right column gives its contribution to the score.</p>
        <div class="factors">${model.factors.map((label,i)=>`<div><span>${label}</span><small>${readings[i]}</small>
          <div class="track"><i style="width:${r.pct[i]}%"></i></div><b>${(r.pct[i]*s.weights[i]/total).toFixed(1)}</b></div>`).join('')}</div>
        <small>Risk deduction · ${r.penalty} pts. ${a.suspect>=40?'Concentrated traffic (−18). ':''}
          ${[12,30].includes(r.penalty)?'One-week spike (−12). ':''}Score rounds once before deductions.</small>`:
          '<p class="hint">A missing week blocks scoring. Gaps stay empty in the chart.</p>'}
      ${timeline(r)}
      <h3>Discovery history · month ${age(a)}</h3>
      <ul class="evidence">${leads(a).map(([source,local,week])=>`<li>W${week} · ${source} · ${local}</li>`).join('')}</ul>
      ${proof(r)}
      <div class="jump-links">${artistLinks(r.artist,['fans','tour','deal'])}</div>
    </section>`
  }
  function list() {
    const rows=graded(), filtered=rows.filter(visible), pages=Math.ceil(filtered.length/8)
    const page=Math.max(0,Math.min(s.page,pages-1))
    const group=filtered.slice(page*8,page*8+8)
    const chosen=group.find(x=>x.artist===s.id)||group[0]
    const count=k=>rows.filter(r=>r.status===k).length
    return `<div class="counts">
      <span><b>${rows.filter(eligible).length}</b> eligible</span><span><b>${count('Verify')}</b> verify</span>
      <span><b>${count('Major label')}</b> major ties</span>
      <span><b>${rows.filter(r=>model.eligible.includes(r.status)&&r.score===null).length}</b> incomplete</span>
      <span>${artists.length} artists total</span></div>
      ${!group.length?`<section class="panel empty-state"><h2>No artists match</h2>
        <p>Try another market, genre or label status.</p>
        <button class="primary" data-control="clear" value="1">Browse all eligible artists</button></section>`:
        `<div class="twins discovery"><section class="panel"><div class="between"><h2>Prospects</h2>
          <small>${page*8+1}–${page*8+group.length} of ${filtered.length}</small></div>
          <div class="roster">${group.map((r,i)=>{
            const a=artists[r.artist]
            return `<div class="roster-row"><button data-control="pick" value="${r.artist}" aria-pressed="${chosen===r}">
              <small>${String(page*8+i+1).padStart(2,'0')}</small>
              <div><b>${a.name}</b><small>${a.genre} · ${a.market}</small>
                <small>${r.status}${distributed(r)?' · Distributor tie':''}</small></div>
              ${tiny(a)}<strong>${r.score??'—'}</strong></button>
              <button class="quick-save" data-control="star" value="${r.artist}" aria-pressed="${saved.has(r.artist)}"
                title="${saved.has(r.artist)?'Remove from shortlist':eligible(r)?'Add to shortlist':'Requires eligible recording status and full history'}"
                aria-label="${saved.has(r.artist)?'Remove':'Shortlist'} ${a.name}" ${!saved.has(r.artist)&&!eligible(r)?'disabled':''}>${saved.has(r.artist)?'★':'☆'}</button></div>`
          }).join('')}</div>
          ${pager(page,pages)}
          <p class="hint">Score out of 100 · 75+ priority, 60+ review, 45+ watch. Eligibility is a separate check. An indie deal can still be exclusive.</p>
        </section>${card(chosen)}</div>`}`
  }
  function shortlist(){
    const run=saved.size?Forecast.experiment(s.week):null
    const board=Shortlist.compare({week:s.week,rows:graded(),saved,eligible,method:s.predictor,
      ratings:ratings.get(s.week),run})
    const selected=board.all.find(r=>r.id===s.id)||board.mine[0]||board.all[0]
    return {s,board,run,selected,card,sleeve}
  }
  function openList(example=false){
    stop()
    if(example&&!saved.size){
      s=defaults()
      const ids=Shortlist.sample(graded(),eligible,Forecast.experiment(s.week))
      for(const id of ids)saved.add(id)
      persist()
    }
    s.tab='Shortlist'
    s.page=0
  }
  function replay() {
    const scores=Music.replay(model,s.weights,s.depth)
    const fraction=x=>`${x.hits} / ${x.known}`
    const aggregate=name=>scores.reduce((t,r)=>({hits:t.hits+r[name].hits,known:t.known+r[name].known}),{hits:0,known:0})
    return `<section class="panel"><div class="between"><h2>Did the picks grow?</h2>
      ${segments('depth',[5,10,20].map(n=>[n,'Top '+n]),s.depth,'Review capacity')}</div>
      <p>Each checkpoint takes the highest-ranked eligible artists and compares them with the biggest audiences in the same pool. All genres and markets are included.</p>
      <div data-live="scout-test">${comparison(scores,aggregate,fraction)}</div>
      <p class="hint">Success requires at least five of eight later weeks to beat the previous four-week median by both 20% and 1,000 listeners. Missing outcomes stay ungraded. The same act may appear at multiple checkpoints.</p>
    </section>`
  }
  function comparison(scores,aggregate,fraction) {
    const modelResult=aggregate('ranked'), sizeResult=aggregate('size')
    return `<div class="metrics">
      ${metric('Artist score',percent(modelResult.hits/modelResult.known),fraction(modelResult)+' observed')}
      ${metric('Audience size',percent(sizeResult.hits/sizeResult.known),fraction(sizeResult)+' observed')}
      ${metric('Review slots',s.depth*scores.length,`${scores.length} checkpoints`)}</div>
      ${table(['Cutoff','Eligible','Score hits','Size hits'],scores.map(row=>
        `<tr><td>W${row.week}</td><td>${row.pool}</td><td>${fraction(row.ranked)}</td><td>${fraction(row.size)}</td></tr>`),'Eight-week outcome replay')}`
  }
  const colors=['#207059','#be4d26','#644bab','#2561a6']
  const person=id=>artists[id]
  function sleeve(id){
    const a=person(id)
    return `<svg class="sleeve" viewBox="0 0 72 72" aria-hidden="true" style="background:${Art.colors[id%10]}">
      <g transform="rotate(${id*67%180} 36 36)">${Array.from({length:12},(_,j)=>
        `<ellipse cx="${10+id%40}" cy="36" rx="${7+j*(2+id%3)}" ry="${5+j*4}" stroke="#141713" stroke-width="${j%3?1:3}" fill="none"/>`).join('')}</g>
      <rect x="5" y="44" width="33" height="23" rx="2" fill="#181a15"/>
      <text x="21" y="61" text-anchor="middle" fill="#fffde9" font-weight="600" font-size="16">${a.name.split(' ').map(n=>n[0]).join('')}</text></svg>`
  }
  function preferences(){
    const {preset,custom,weights,predictor,view,order}=s
    return {preset,custom,weights,predictor,view,order}
  }
  function focus(artist,week=36){
    s={...defaults(),...preferences(),week,status:'All',id:artist,query:artists[artist].id}
  }
  function timeline(r) {
    const a=person(r.artist)
    const points=model.weeks.filter(w=>w<=s.week).map((w,i)=>{
      const rows=Music.scout(model.frames[i],s.weights), at=rows.find(x=>x.artist===r.artist)
      const rank=rows.filter(eligible).indexOf(at)+1
      return `<button data-control="snapshot" value="${r.artist},${w}" aria-pressed="${w===s.week}">
        W${w} · ${at.score??'—'}<b>${rank?'#'+rank:tier(at)}</b><small>${at.status}</small></button>`
    })
    return `<h3>Rank &amp; recording status</h3>
      <div class="history-grid">${points.join('')}</div><small>Rank among all eligible acts at each checkpoint, using your current weights.</small>
      <h3>Where listeners are</h3>
      <div class="market-strip">${a.markets.map((v,i)=>`<div style="background:${colors[i]};width:${v}%"></div>`).join('')}</div>
      ${key(a.markets.map((v,i)=>[colors[i],data.fans.markets[i]+' '+v+'%']))}
      <p class="hint">The biggest song accounts for ${a.top}% of listening. Market shares and song mix are fixed profile measurements.</p>`
  }
  function actions(r){
    const a=person(r.artist)
    return `<div class="profile-actions">
        ${r.pct?`<button class="link" data-control="versus" value="${r.artist}">Compare peers ${icon('next',15)}</button>`:''}
        ${eligible(r)&&s.week>12?`<a class="link" href="#forecast/${a.id}/${s.week}">AI forecast ${icon('next',15)}</a>`:''}
        <button class="link" data-action="share" value="scout/${a.id}/${s.week}">Share profile</button>
        <button class="link" data-action="note" value="${r.artist}">Brief ${icon('download',14)}</button>
      </div>`
  }
  function note(id){
    const r=graded().find(x=>x.artist===id),a=person(id)
    const lines=['FIELDWORK / Fictional scouting brief · W'+s.week,'',a.name+' · '+a.id+' · '+a.genre+' · '+a.market,
      tier(r)+' · '+(r.score??'No score')+' / 100',r.status+' · '+(distributed(r)?'Major distribution':'No verified major distribution'),
      'Weekly listeners · '+(r.listeners??'Missing'),...a.markets.map((v,i)=>data.fans.markets[i]+' · '+v+'%'),'',
      ...model.factors.map((k,i)=>k+' · '+(r.pct?'P'+r.pct[i]:'Missing')+' · weight '+s.weights[i]),
      'Deduction · '+r.penalty,'','Discovery',...leads(a).map(([feed,local,w])=>feed+' · '+local+' · W'+w),
      '','Recording evidence',...r.proof.map(p=>[p.kind,p.active?'Active':'Expired',p.path.join(' > '),'filed W'+p.seen].join(' · ')),
      '',eligible(r)?'Confirm term, options and exclusivity before outreach.':'Hold outside the current outreach list.']
    download(a.id+'-W'+s.week+'.txt',lines.join('\n')+'\n')
  }

  function mapView(){
    const rows=graded().filter(visible), plotted=rows.filter(r=>r.pct)
    const chosen=plotted.find(r=>r.artist===s.id)||plotted[0]
    const max=Math.max(1,...plotted.map(r=>r.listeners))
    const dots=plotted.slice().reverse().map(r=>{
      const a=person(r.artist), x=r.pct[0],y=r.pct[s.y], size=9+17*Math.sqrt(r.listeners/max)
      return `<button data-control="dot" value="${r.artist}" tabindex="${chosen===r?0:-1}" aria-pressed="${chosen===r}" class="blip"
        title="${a.name} · ${r.score} / 100 · ${num(r.listeners)} listeners"
        aria-label="${a.name} · momentum ${x} · ${model.factors[s.y]} ${y} · score ${r.score}"
        style="left:${x}%;bottom:${y}%;--diam:${size}px;--tone:${colors[data.fans.markets.indexOf(a.market)]}"></button>`
    })
    return `<div class="twins star-map"><section class="panel">
        <div class="between"><h2>Discovery map</h2>
        ${select('y','Vertical axis',model.factors.slice(1).map((n,i)=>[i+1,n]),s.y)}</div>
        <p class="hint">Each dot is one artist. Bigger circles mean more listeners. Look to the top right for strength on both axes. Select a dot to investigate.</p>
        <div class="map-controls">${segments('week',model.weeks.map(w=>[w,'W'+w]),s.week,'Map week')}
          <button class="secondary" data-action="play-map">${s.playing?'Pause':'▶ Play weeks'}</button></div>
        <div class="constellation">
          <span class="vertical">${model.factors[s.y]} ↑</span><span class="horizontal">Momentum →</span>
          <div class="sky">${[0,25,50,75,100].map(n=>`<span class="yTick" style="bottom:${n}%">${n}</span><span class="xTick" style="left:${n}%">${n}</span>`).join('')}
            ${dots.join('')}</div></div>
        ${key(data.fans.markets.map((n,i)=>[colors[i],n]))}
        <p class="hint">${plotted.length} mapped · ${rows.length-plotted.length} without a score. Both axes use percentiles within genre.</p>
        ${chosen?select('dot','Inspect a dot',plotted.map(r=>[r.artist,person(r.artist).name+' · '+r.score]),chosen.artist):''}
      </section>${chosen?card(chosen):'<section class="panel"><h2>No scored artists</h2><p>Change the filters or the observation week.</p></section>'}</div>`
  }
  function radar(rows){
    const point=(i,p)=>{
      const theta=i*Math.PI/3
      return [250+Math.sin(theta)*p*1.35,195-Math.cos(theta)*p*1.35]
    }
    const poly=values=>values.map((p,i)=>point(i,p).join(',')).join(' ')
    return `<svg class="hex" viewBox="0 0 500 390" role="img" aria-label="Six-factor percentile comparison. Values are listed in the table.">
      ${[100,75,50,25].map(p=>`<polygon points="${poly(Array(6).fill(p))}" stroke="#bfc5b9" fill="none"/>`).join('')}
      ${model.factors.map((name,i)=>{
        const [x,y]=point(i,100), [tx,ty]=point(i,121)
        return `<path d="M250 195 L${x} ${y}" stroke="#bcc4b6"/>
          <text x="${tx}" y="${ty+5}" font-size="16" text-anchor="middle">${name}</text>`
      }).join('')}
      ${rows.map((r,j)=>`<polygon class="draw" points="${poly(r.pct)}" stroke="${colors[j]}" fill="${colors[j]}" fill-opacity=".13" pathLength="1" stroke-width="3"/>
        ${r.pct.map((p,i)=>`<circle cx="${point(i,p)[0]}" cy="${point(i,p)[1]}" r="4" fill="${colors[j]}"/>`).join('')}`).join('')}</svg>
      ${key(rows.map((r,j)=>[colors[j],person(r.artist).name]))}`
  }
  function compare(){
    const all=graded().filter(r=>r.pct), ranked=all.filter(eligible)
    const byId=new Map(all.map(r=>[r.artist,r]))
    const ids=[...new Set([...s.compare,...saved,...ranked.map(r=>r.artist)])].filter(id=>byId.has(id)).slice(0,3)
    const rows=ids.map(id=>byId.get(id))
    const options=all.slice().sort((a,b)=>person(a.artist).name.localeCompare(person(b.artist).name))
    return `<section class="panel">
      <div class="between"><h2>Three-way comparison</h2><button class="secondary" data-control="leaders">Show top three</button></div>
      <p class="hint">Choose any scored profile, including excluded artists. Your shortlist comes first, then eligible leaders fill empty slots. Scores and eligibility remain separate.</p>
      <div class="compare-cards">${rows.map((r,i)=>`<div style="--color:${colors[i]}">
        ${select('slot'+i,'Artist '+(i+1),options.filter(a=>!ids.includes(a.artist)||a.artist===r.artist).map(a=>[a.artist,person(a.artist).name]),r.artist)}
        <div class="between">${sleeve(r.artist)}<strong>${r.score}<small> / 100</small></strong></div>
        <div class="badges">${tag(r.status,eligible(r)?'good':'warn')}${tag(tier(r))}</div>
        <small>${person(r.artist).genre} · ${num(r.listeners)} listeners</small>
        <button class="link" data-control="inspect-profile" value="${r.artist}">Open profile ${icon('next',15)}</button>
      </div>`).join('')}</div></section>
      <div class="twins"><section class="panel"><h2>Strengths by genre</h2>${radar(rows)}</section>
        <section class="panel"><h2>Audience over 12 weeks</h2>
        ${plot(rows.map((r,j)=>({ys:person(r.artist).weekly.slice(s.week-12,s.week),color:colors[j]})),
          Array.from({length:12},(_,i)=>s.week-11+i),{label:'Twelve-week listener comparison'})}
        ${table(['Percentile',...rows.map(r=>person(r.artist).name)],model.factors.map((n,i)=>
          `<tr><td>${n}</td>${rows.map(r=>`<td>${r.pct[i]}</td>`).join('')}</tr>`),'Score comparison')}
        <p class="hint">An artist can lead their genre with a smaller absolute audience. The chart shows listener counts before normalization.</p>
      </section></div>`
  }
  function peers(id){
    const r=graded().find(x=>x.artist===id)
    // Pick similar-sized acts within the same genre for a fairer starting point.
    return [id,...graded().filter(x=>eligible(x)&&x.artist!==id&&person(x.artist).genre===person(id).genre)
      .sort((a,b)=>Math.abs(Math.log(a.listeners/r.listeners))-Math.abs(Math.log(b.listeners/r.listeners))).slice(0,2).map(x=>x.artist)]
  }
  let timer
  function stop(){clearInterval(timer);s.playing=false}
  function play(){
    if(s.playing){stop();paint();return}
    s.playing=true
    s.week=12;s.reveal=false;paint()
    timer=setInterval(()=>{
      s.week+=8
      if(s.week===36)stop()
      paint()
    },1800)
  }

  function render() {
    const opts=values=>values.map(x=>[x,x])
    const tabs=`<div class="toolbar scout-menu"><h2>Artist discovery</h2>
      ${segments('tab',[['Scout','Scout'],['Map','Map'],['Compare','Compare'],['Intake','Intake'],['Shortlist',`Shortlist (${saved.size})`],['Replay','Replay']],s.tab,'Scouting view')}</div>`
    if(s.tab==='Shortlist'&&!saved.size)return tabs+ShortlistView.empty()
    const weights=s.custom&&s.tab!=='Intake'?`<div class="weights">${model.factors.map((label,i)=>slider('w'+i,label,s.weights[i],1,50,1,n=>n+' pts')).join('')}</div>
        <p class="hint">Weights are normalized to 100%. Personal scores override the weighted score for that artist and week.</p>`:''
    if(s.tab==='Shortlist')return tabs+`<section class="panel controls short-controls">${ShortlistView.controls(s)}${weights}</section>
      <div data-live="prospects">${ShortlistView.render(shortlist())}</div>`
    return tabs+`<section class="panel controls scout-controls ${s.expand?'expanded':''} ${s.tab==='Map'?'mapping':''}">
        <div class="filters">
          ${!['Replay','Map'].includes(s.tab)?select('week','Observation',model.weeks.map(x=>[x,'Week '+x]),s.week):''}
          ${['Scout','Map'].includes(s.tab)?select('status','Recording status',opts(['Eligible',...model.eligible,'Verify','Major label','All']),s.status)
            +select('genre','Genre',opts(['All',...new Set(artists.map(a=>a.genre))]),s.genre)
            +select('market','Market',opts(['All',...data.fans.markets]),s.market)
            +select('feed','Discovery source',opts(['All',...model.intake.sources]),s.feed)
            +select('early','Months active',[['All','All'],['12','Up to 12'],['18','Up to 18'],['24','Up to 24']],s.early)
            +select('dist','Major distribution',[['Any','Any'],['Exclude','Exclude known'],['Only','Only known']],s.dist):''}
        </div>
        ${['Scout','Map'].includes(s.tab)?`<label class="search">Find an artist <input type="search" autocomplete="off" data-control="query" placeholder="Stage name or artist ID" value="${escapeHTML(s.query)}"></label>`:''}
        ${['Scout','Map'].includes(s.tab)?`<button class="link filter-toggle" data-control="expand" value="${s.expand?0:1}">${s.expand?'Fewer filters':'More filters'} ${icon(s.expand?'up':'next',14)}</button>`:''}
        <div class="between tuning" ${s.tab==='Intake'?'style="display:none"':''}>${segments('preset',opts(Object.keys(model.weights)),s.custom?'':s.preset,'Score weights')}
          <button class="link" data-control="custom" value="toggle">${s.custom?'Restore preset':'Tune weights'} ${icon('next',17)}</button></div>
        ${weights}
      </section>
      ${s.tab==='Intake'?intake():s.tab==='Replay'?replay():`<div data-live="prospects">${s.tab==='Map'?mapView():s.tab==='Compare'?compare():list()}</div>`}`
  }
  function set(k,v){
    change(k,v)
    if(k==='star'||k==='pin'||saved.size&&(k==='week'||k==='preset'||k==='custom'||/^w\d$/.test(k)||s.tab==='Shortlist'))persist()
  }
  function change(k,v) {
    stop()
    if(k==='example'){openList(true);return}
    if(k==='to-list'){s.id=+v;openList();return}
    if(k==='tab'&&v==='Shortlist'){s.id=saved.has(s.id)?s.id:null;s.reveal=false;openList();return}
    if(k==='review'){s.id=+v;s.reveal=false;s.showDossier=false;return}
    if(k==='view'||k==='order'||k==='predictor'){
      s.id=shortlist().selected?.id
      s[k]=v;return
    }
    if(k==='outcomes'){s.outcomes=!s.outcomes;return}
    if(k==='auto'){ratings.get(s.week)?.delete(+v);s.id=+v;return}
    if(k.startsWith('personal')){
      const id=Number(k.slice(8))
      if(!ratings.has(s.week))ratings.set(s.week,new Map())
      ratings.get(s.week).set(id,Number(v))
      s.id=id;return
    }
    if(k==='snapshot'){const [id,week]=v.split(',').map(Number);focus(id,week);return}
    if(k==='expand'){s.expand=+v;return}
    if(k==='dot'){s.id=+v;s.reveal=false;return}
    if(k==='versus'){s.compare=peers(+v);s.tab='Compare';return}
    if(k==='leaders'){s.compare=graded().filter(eligible).slice(0,3).map(r=>r.artist);return}
    if(k.startsWith('slot')){
      s.compare=[...document.querySelectorAll('select[data-control^="slot"]')].map(el=>+el.value)
      return
    }
    if(k==='inspect-profile'){focus(+v,s.week);return}
    if(k==='tab'&&v==='Compare')s.compare=[]
    if(k==='tab'&&s.query.startsWith('AR-'))s.query=''
    if(k==='tab'&&v==='Map'&&s.status==='All')s.status='Eligible'
    if(k==='browse'){s={...defaults(),...preferences(),week:s.week,feed:v};return}
    if(k==='clear'){s={...defaults(),...preferences()};return}
    if(k==='custom'){s.custom=!s.custom; if(!s.custom)s.weights=[...model.weights[s.preset]];return}
    if(k==='reveal'){s.reveal=Boolean(+v);return}
    if(k==='pin'||k==='star'){
      if(saved.has(+v)){
        saved.delete(+v)
        for(const map of ratings.values())map.delete(+v)
        if(s.tab==='Shortlist'&&s.id===+v)s.id=null
        s.reveal=false
      }
      else if(graded().some(r=>r.artist===+v && eligible(r))) saved.add(+v)
      return
    }
    if(k==='pick'){s.id=+v;s.reveal=false;return}
    if(k==='week'||k==='tab')s.outcomes=false
    if(s.tab!=='Shortlist' || k==='tab')s.id=null
    s.page=0; s.reveal=false;s.showDossier=false
    if(/^w\d$/.test(k)) s.weights[+k[1]]=Number(v)
    else if(k==='preset'){s.preset=v;s.weights=[...model.weights[v]];s.custom=false}
    else s[k]=['week','page','depth','y'].includes(k)?Number(v):v
  }
  function importList(){
    show('Import shortlist',`<p>Choose an unedited Fieldwork shortlist CSV. This browser checks the fictional artists and rebuilds their forecasts locally.</p>
      <input type="file" accept=".csv,text/csv" aria-label="Fieldwork shortlist CSV">
      <p role="status"></p><button class="primary" data-import disabled>Merge shortlist</button>`)
    const picker=$('dialog input[type=file]'),button=$('[data-import]'),status=$('dialog [role=status]')
    picker.onchange=async()=>{
      button.disabled=true
      const file=picker.files[0]
      let parsed
      try{
        if(file&&file.size<=250000)parsed=Sessions.fromCSV(await file.text(),model,Music.score)
      }catch{/* Invalid or unreadable files leave the current list untouched. */}
      if(file!==picker.files[0])return
      if(!parsed){
        status.textContent='Unable to import. Choose the original CSV from Export shortlist.'
        return
      }
      const {entries,week,fit,...controls}=parsed
      const overlap=[...entries.keys()].filter(id=>saved.has(id)).length
      status.textContent=`Week ${week} · ${entries.size-overlap} new, ${overlap} already saved. Merge applies the exported weights, forecast settings and scores for these artists. Other personal ratings stay saved.`
      button.disabled=false
      button.onclick=()=>{
        if(!ratings.has(week))ratings.set(week,new Map())
        for(const [id,manual] of entries){
          saved.add(id)
          if(manual===null)ratings.get(week).delete(id)
          else ratings.get(week).set(id,manual)
        }
        s={...defaults(),week,...controls,tab:'Shortlist',id:entries.keys().next().value}
        if(fit)Forecast.restoreFit(fit)
        persist()
        dialog.close();paint()
        $('#lab').scrollIntoView({block:'start'})
      }
    }
  }
  function action(name,value) {
    if(name==='import-list')return importList()
    if(name==='invite')return invite()
    if(name==='clear-picks')return clearPrompt()
    if(name==='erase'){
      startOver();dialog.close()
      history.replaceState(null,'','#scout')
      paint();return
    }
    if(name==='evidence'){
      s.showDossier=true
      $('.review-dossier').open=true
      $('#dossier').focus({preventScroll:true})
      $('#dossier').scrollIntoView({block:'start'})
      return
    }
    if(name==='note')return note(+value)
    if(name==='play-map')return play()
    if(name!=='scout-csv')return
    const {board,run}=shortlist()
    const lines=board.all.filter(item=>item.valid).map(item=>{
      const {row:r,prediction:f}=item
      const a=artists[r.artist]
      return [s.week,a.id,a.name,a.genre,a.market,leads(a).map(x=>x[0]).join(" | "),age(a),r.status,distributed(r),r.score,tier(r),r.penalty,
        ...r.pct,...s.weights,r.proof.filter(p=>p.active).map(p=>p.kind+' '+p.path.join(' > ')).join(' | '),
        item.manual,item.priority,item.mine,s.predictor,item.p,item.ai,item.shift,f?.net,f?.peers,f?.blend,
        run?.epochs,run?.seed,item.reason].join(',')
    })
    const header=Sessions.columns(model)
    download('scout-w'+s.week+'.csv',[header.join(','),...lines].join('\n')+'\n','text/csv')
  }
  function method() {
    return `<h3>Check the deal before scoring the opportunity</h3>
      <p>The three fictional groups are ${model.groups.join(', ')}. Trace effective recording agreements through parent companies. A major path overrides self-declarations. Unknown chains, gaps and conflicting independent evidence require verification. Distribution or publishing alone cannot establish recording status.</p>
      <p>Within each genre compare the first and last four weeks of a twelve-week history, repeat listeners, saves, effective market count, listening outside the biggest song and rising weeks. Repeat, saves, geographic mix and depth are fixed profile measurements in this simulation.</p>
      <p>The balanced weights are 25, 25, 15, 10, 10 and 15. The score uses percentile ranks, subtracting 18 points for concentrated traffic and 12 for an isolated peak above 2.5× the recent median. It prioritizes review and carries no probability or contractual assurance.</p>
      <h3>Compare the shortlist</h3>
      <p>Your rating replaces the weighted priority for a single artist and week. Forecast Room uses original profile measurements and its current training settings. The default averages the neural network and the outcomes of 15 similar historical artists. The first checkpoint has no training history.</p>
      <p>Both lists rank only eligible, forecastable picks. Equal values share a rank, then artist IDs order ties. The difference counts places. Growth probabilities describe this simulation only.</p>
      <code>fieldwork/scout.py · web/music.js · web/shortlist.js</code>`
  }
  function roomSeed(){
    const {board,run}=shortlist()
    return {week:s.week,method:s.predictor,...(run?{seed:run.seed,epochs:run.epochs}:Sessions.training()),
      entries:board.all.map(r=>({id:r.id,host:r.priority}))}
  }
  function invite(){
    if(!saved.size)return
    const {board}=shortlist()
    const encoded=Sessions.pack(roomSeed())
    share('scout/session/'+encoded,`Week ${s.week} · ${saved.size} artists · ${board.mine.length} forecasts. Anyone with this link can read this week’s scores and model settings. Your guest scores independently before the page shows your picks. Ask them to copy the results link back to you.`,'Invite a scorer')
  }
  function link(){
    if(s.tab==='Shortlist')return 'scout/shortlist'
    if(['Map','Compare'].includes(s.tab))return 'scout/'+s.tab.toLowerCase()
    if(s.tab==='Scout'&&s.query===person(s.id)?.id)return 'scout/'+s.query+'/'+s.week
    return 'scout'
  }
  return {render,set,action,method,focus,stop,link,openList,shortlist,sleeve,invite,roomSeed,count:()=>saved.size,has:id=>saved.has(id),dossier:open=>{s.showDossier=open},
    reset:()=>{stop();s={...defaults(),...preferences(),week:saved.size?s.week:36}}}
})()
