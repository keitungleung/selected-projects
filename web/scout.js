const Scout = (() => {
  const model=data.scout, artists=model.artists
  const defaults=()=>({week:36,status:'Eligible',genre:'All',market:'All',preset:'Balanced',id:null,
    tab:'Scout',page:0,weights:[...model.weights.Balanced],depth:10,custom:false,reveal:false,query:'',dist:'Any',feed:'All',early:'All'})
  let s=defaults()
  const saved=new Set()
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
    if(s.tab==='Shortlist') return saved.has(r.artist)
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
    const end=s.week+(s.reveal?8:0)
    const series=a.weekly.slice(s.week-12,end)
    const total=s.weights.reduce((x,y)=>x+y,0)
    const readings=r.raw && [`${r.raw[0]}%`,`${a.repeat}%`,`${(a.saves/10).toFixed(1)}%`,
      `${(r.raw[3]/100).toFixed(2)} / 4`,`${100-a.top}%`,`${r.raw[5]} / 11`]
    return `<section class="panel profile" id="dossier" tabindex="-1">
      <div class="between"><div><span class="eyebrow">${a.id} / ${a.genre} / ${a.market}</span><h2>${a.name}</h2></div>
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
      <h3>Score breakdown</h3>
      ${explain(r)}
      ${r.raw ? `<p class="hint">Each bar shows the genre percentile. The right column gives its contribution to the score.</p>
        <div class="factors">${model.factors.map((label,i)=>`<div><span>${label}</span><small>${readings[i]}</small>
          <div class="track"><i style="width:${r.pct[i]}%"></i></div><b>${(r.pct[i]*s.weights[i]/total).toFixed(1)}</b></div>`).join('')}</div>
        <small>Risk deduction · ${r.penalty} pts. ${a.suspect>=40?'Concentrated traffic (−18). ':''}
          ${[12,30].includes(r.penalty)?'One-week spike (−12). ':''}Score rounds once before deductions.</small>`:
          '<p class="hint">A missing week blocks scoring. Gaps stay empty in the chart.</p>'}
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
    const savedNow=rows.filter(r=>saved.has(r.artist) && eligible(r))
    const count=k=>rows.filter(r=>r.status===k).length
    return `<div class="counts">
      <span><b>${rows.filter(eligible).length}</b> eligible</span><span><b>${count('Verify')}</b> verify</span>
      <span><b>${count('Major label')}</b> major ties</span>
      <span><b>${rows.filter(r=>model.eligible.includes(r.status)&&r.score===null).length}</b> incomplete</span>
      <span>${artists.length} artists total</span></div>
      ${s.tab==='Shortlist'?`<div class="between saved"><p>Rechecked at W${s.week}. Only ${savedNow.length} currently eligible picks will export.</p>
        <button class="secondary" data-action="scout-csv" ${!savedNow.length?'disabled':''}>${icon('download')} Export shortlist</button></div>`:''}
      ${!group.length?`<section class="panel empty-state"><h2>${s.tab==='Shortlist'?'Your shortlist is empty':'No artists match'}</h2>
        <p>${s.tab==='Shortlist'?'Use + Shortlist on an eligible artist. Picks stay in this browser session.':'Try another market, genre or label status.'}</p>
        <button class="primary" data-control="clear" value="1">Browse all eligible artists</button></section>`:
        `<div class="twins discovery"><section class="panel"><div class="between"><h2>${s.tab==='Shortlist'?'Saved artists':'Prospects'}</h2>
          <small>${page*8+1}–${page*8+group.length} of ${filtered.length}</small></div>
          <div class="roster">${group.map((r,i)=>{
            const a=artists[r.artist]
            return `<button data-control="pick" value="${r.artist}" aria-pressed="${chosen===r}">
              <small>${String(page*8+i+1).padStart(2,'0')}</small>
              <div><b>${a.name}${saved.has(r.artist)?' ★':''}</b><small>${a.genre} · ${a.market}</small>
                <small>${r.status}${distributed(r)?' · Distributor tie':''}</small></div>
              ${tiny(a)}<strong>${r.score??'—'}</strong></button>`
          }).join('')}</div>
          ${pager(page,pages)}
          <p class="hint">Score out of 100 · 75+ priority, 60+ review, 45+ watch. Eligibility is a separate check. An indie deal can still be exclusive.</p>
        </section>${card(chosen)}</div>`}`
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
  function render() {
    const opts=values=>values.map(x=>[x,x])
    return `<div class="toolbar"><h2>Artist discovery</h2>
      ${segments('tab',[['Scout','Scout'],['Intake','Intake'],['Shortlist',`Shortlist (${saved.size})`],['Replay','Replay']],s.tab,'Scouting view')}</div>
      <section class="panel controls scout-controls">
        <div class="filters">
          ${s.tab!=='Replay'?select('week','Observation',model.weeks.map(x=>[x,'Week '+x]),s.week):''}
          ${s.tab==='Scout'?select('status','Recording status',opts(['Eligible',...model.eligible,'Verify','Major label','All']),s.status)
            +select('genre','Genre',opts(['All',...new Set(artists.map(a=>a.genre))]),s.genre)
            +select('market','Market',opts(['All',...data.fans.markets]),s.market)
            +select('feed','Discovery source',opts(['All',...model.intake.sources]),s.feed)
            +select('early','Months active',[['All','All'],['12','Up to 12'],['18','Up to 18'],['24','Up to 24']],s.early)
            +select('dist','Major distribution',[['Any','Any'],['Exclude','Exclude known'],['Only','Only known']],s.dist):''}
        </div>
        ${s.tab==='Scout'?`<label class="search">Find an artist <input type="search" autocomplete="off" data-control="query" placeholder="Stage name or artist ID" value="${escapeHTML(s.query)}"></label>`:''}
        <div class="between tuning" ${s.tab==='Intake'?'style="display:none"':''}>${segments('preset',opts(Object.keys(model.weights)),s.custom?'':s.preset,'Score weights')}
          <button class="link" data-control="custom" value="toggle">${s.custom?'Restore preset':'Tune weights'} ${icon('next',17)}</button></div>
        ${s.custom&&s.tab!=='Intake'?`<div class="weights">${model.factors.map((label,i)=>slider('w'+i,label,s.weights[i],1,50,1,n=>n+' pts')).join('')}</div>
        <p class="hint">Weights are normalized to 100%. Compare your mix against listener count in Replay.</p>`:''}
      </section>
      ${s.tab==='Intake'?intake():s.tab==='Replay'?replay():`<div data-live="prospects">${list()}</div>`}`
  }
  function set(k,v) {
    if(k==='browse'){s={...defaults(),week:s.week,feed:v};return}
    if(k==='clear'){s=defaults();return}
    if(k==='custom'){s.custom=!s.custom; if(!s.custom)s.weights=[...model.weights[s.preset]];return}
    if(k==='reveal'){s.reveal=Boolean(+v);return}
    if(k==='pin'){
      if(saved.has(+v)) saved.delete(+v)
      else if(graded().some(r=>r.artist===+v && eligible(r))) saved.add(+v)
      return
    }
    if(k==='pick'){s.id=+v;s.reveal=false;return}
    s.id=null; s.page=0; s.reveal=false
    if(/^w\d$/.test(k)) s.weights[+k[1]]=Number(v)
    else if(k==='preset'){s.preset=v;s.weights=[...model.weights[v]];s.custom=false}
    else s[k]=['week','page','depth'].includes(k)?Number(v):v
  }
  function action(name) {
    if(name!=='scout-csv')return
    const lines=graded().filter(r=>saved.has(r.artist)&&eligible(r)).map(r=>{
      const a=artists[r.artist]
      return [s.week,a.id,a.name,a.genre,a.market,leads(a).map(x=>x[0]).join(" | "),age(a),r.status,distributed(r),r.score,tier(r),r.penalty,
        ...r.pct,...s.weights,r.proof.filter(p=>p.active).map(p=>p.kind+' '+p.path.join(' > ')).join(' | ')].join(',')
    })
    const header=['week','id','artist','genre','market','discovery','months','status','major_distribution','score','tier','deduction',
      ...model.factors.map(x=>'percentile '+x),...model.factors.map(x=>'weight '+x),'evidence']
    download('scout-w'+s.week+'.csv',[header.join(','),...lines].join('\n')+'\n','text/csv')
  }
  function method() {
    return `<h3>Check the deal before scoring the opportunity</h3>
      <p>The three fictional groups are ${model.groups.join(', ')}. Trace effective recording agreements through parent companies. A major path overrides self-declarations. Unknown chains, gaps and conflicting independent evidence require verification. Distribution or publishing alone cannot establish recording status.</p>
      <p>Within each genre compare the first and last four weeks of a twelve-week history, repeat listeners, saves, effective market count, listening outside the biggest song and rising weeks. Repeat, saves, geographic mix and depth are fixed profile measurements in this simulation.</p>
      <p>The balanced weights are 25, 25, 15, 10, 10 and 15. The score uses percentile ranks, subtracting 18 points for concentrated traffic and 12 for an isolated peak above 2.5× the recent median. It prioritizes review and carries no probability or contractual assurance.</p>
      <code>fieldwork/scout.py · web/music.js</code>`
  }
  return {render,set,action,method,reset:()=>{s=defaults();saved.clear()}}
})()
