// A one-stage festival built from the same fictional artist IDs as A&R radar.
const Lineup=(()=>{
  const model=data.scout
  const themes={
    Sunburst:['#ff7451','#21192c','#ffe96e','#fff7de'],
    Orbit:['#b7aaff','#1c1841','#d4ff70','#f8ecff'],
    Lagoon:['#72dfbd','#082f2b','#ff9aca','#fdf3c8']
  }
  const clock=t=>Math.floor(t/60)+':'+String(t%60).padStart(2,'0')
  const names={score:'Priority points',ai:'Expected growth hits',draw:'Draw points'}
  const defaults=()=>({budget:5200,duration:165,slots:5,unique:true,lock:null,theme:'Sunburst',goal:'score'})
  let s=defaults(),source='sample',joint,week,roster=[],skipped=0
  function load(which){
    source=which
    s.lock=null
    let pool
    if(which==='joint'){
      week=joint.week
      pool=joint.entries.map(r=>({id:r.id,priority:r.host===null?null:(r.host+r.guest)/2,ai:r.ai}))
    }else if(which==='mine'){
      const current=Scout.shortlist()
      week=current.s.week
      pool=current.board.all.map(r=>({id:r.id,priority:r.priority,ai:r.p}))
    }else{
      week=36
      const fit=Forecast.experiment(week)
      pool=Music.scout(model.frames.at(-1),model.weights.Balanced)
        .filter(r=>r.score!==null&&model.eligible.includes(r.status))
        .map(r=>({id:r.artist,priority:r.score,ai:fit.byId.get(r.artist)?.blend??null}))
      if(which==='sample')pool=pool.slice(0,24)
    }
    const frame=model.frames[model.weeks.indexOf(week)]
    roster=pool.filter(r=>r.priority!==null&&frame[r.id].raw&&model.eligible.includes(frame[r.id].status)).map(r=>{
      return {...r,...Bill.terms(r.id,model.artists[r.id])}
    })
    skipped=pool.length-roster.length
    if(!canPredict()&&s.goal==='ai')s.goal='score'
  }
  const canPredict=()=>roster.length&&roster.every(a=>a.ai!==null)
  function open(code,payload){
    s=defaults()
    joint=code==='joint'?Review.completed(payload):null
    load(code==='mine'?'mine':joint?'joint':'sample')
  }
  const unit=n=>s.goal==='ai'?(n/10000).toFixed(2):num(n)
  function compute(){
    const acts=roster.map(a=>({...a,points:s.goal==='ai'?Math.round(10000*a.ai):s.goal==='draw'?a.draw:a.priority}))
    return Bill.solve(acts,s)
  }
  function poster(plan,theme=s.theme,edition=week,credit='FIELDWORK LIVE'){
    const [paper,ink,flare,white]=themes[theme]
    const acts=plan.schedule.slice().reverse()
    const rings=Array.from({length:28},(_,i)=>`<ellipse rx="${64+i*6}" ry="${28+i*1.85}" transform="rotate(${i*6})" stroke-width="3.8" stroke="${ink}" fill="none"/>`).join('')
    const star=(x,y,scale)=>`<path transform="translate(${x} ${y}) scale(${scale})" d="M0-55 Q3-4 50 0 Q3 4 0 55 Q-3 4-50 0 Q-3-4 0-55Z" fill="${white}"/>`
    const spacing=Math.min(71,263/acts.length)
    const labels=acts.map(({name,at},i)=>{
      const size=Math.min(i?34:59,Math.floor(488/(name.length*.64)),spacing*.94)
      return `<g transform="translate(0 ${546+(263-(acts.length-1)*spacing)/2+i*spacing})">
        <text x="34" y="6" font-size="21" font-family="monospace" fill="${flare}">${clock(at)}</text>
        <text x="592" y="${size*.31}" text-anchor="end" font-weight="bold" font-size="${size}" letter-spacing="-1" fill="${white}">${escapeHTML(name.toUpperCase())}</text></g>`
    }).join('')
    return `<svg xmlns="http://www.w3.org/2000/svg" class="gig-print" role="img" aria-label="Nightfall festival poster" width="640" height="880" viewBox="0 0 640 880" font-family="Helvetica,Arial,sans-serif" fill="${ink}">
      <rect width="640" height="880" fill="${paper}"/>
      <path d="M32 67H608M32 20H608" stroke="${ink}" stroke-width="2"/>
      <g font-size="18" font-weight="bold" letter-spacing="2"><text x="32" y="50">${escapeHTML(credit)}</text><text text-anchor="end" x="608" y="50">VOL. ${String(edition).padStart(2,'0')}  /  ONE STAGE</text></g>
      <text x="27" y="169" font-size="106" textLength="580" lengthAdjust="spacingAndGlyphs" font-weight="900" letter-spacing="-6">NIGHTFALL</text>
      <circle cx="320" cy="367" r="175" fill="${flare}"/>
      <g transform="translate(320 360) scale(1 .78)"><g class="gig-spin">${rings}</g><circle r="22" fill="${ink}"/><circle r="6" fill="${white}"/></g>
      ${star(105,272,1)}${star(532,429,1.24)}${star(574,327,.52)}${star(57,399,.48)}
      <path d="M0 501Q320 574 640 501V880H0Z" fill="${ink}"/>${labels}
      <path d="M32 816H608" stroke="${white}" stroke-width="2"/>
      <text x="32" y="854" fill="${white}" font-family="monospace" font-size="18">DUSK HALL   /   ${clock(1080)} — ${clock(1080+plan.minutes)}</text>
      <text x="608" y="854" text-anchor="end" fill="${white}" font-family="monospace" font-size="18">FICTIONAL SHOW</text></svg>`
  }
  function options(){
    const sets=[['sample','Featured 24'],['full','All eligible'],['mine','My shortlist ('+Scout.count()+')']]
    if(joint)sets.push(['joint','Joint picks'])
    const goals=Object.entries(names).filter(([key])=>key!=='ai'||canPredict())
    return `<div class="toolbar"><div><span class="eyebrow">One stage / Week ${week}</span><h2>Program the night</h2></div>
      <div class="short-actions"><a class="link" href="#${joint?joint.path:'scout/shortlist'}">${icon('back',16)} ${joint?'Joint review':'My shortlist'}</a>
      ${select('pool','Artist pool',sets,source)}</div></div>
      ${controls(s,roster,select('goal','Maximize',goals,s.goal))}`
  }
  function controls(s,roster,first){
    return `<div class="panel show-controls">
        ${first}
        ${select('lock','Headliner',[['auto','Best fit'],...roster.slice().sort((a,b)=>a.name.localeCompare(b.name)).map(a=>[a.id,a.name+' · '+money(a.fee)])],s.lock??'auto')}
        ${select('unique','Genre mix',[[1,'One per genre'],[0,'Allow repeats']],+s.unique)}
        ${slider('budget','Booking budget',s.budget,1000,12000,100,money)}
        ${slider('duration','Stage time',s.duration,60,270,5,n=>n+' min')}
        ${slider('slots','Max acts',s.slots,1,6,1,String)}
      </div>`
  }
  function showPlan(){
    const plan=compute()
    const eligible=`<small>${roster.length} eligible${skipped?' · '+skipped+' excluded for history or label status':''} · ${source==='joint'?'Mean of both ratings':source==='mine'?'Your scores':'Balanced weights'}</small>`
    if(!plan?.acts.length){
      const message=!roster.length?'Save eligible artists in A&R radar or choose the featured pool.':!plan?'Increase the budget for the pinned headliner or choose Best fit.':'Raise the booking budget to at least '+money(Math.min(...roster.map(a=>a.fee)))+'.'
      return `<div class="panel">${eligible}<h3>No acts fit yet</h3><p>${message}</p>
        <div class="short-actions"><button class="link" data-control="pool" value="sample">Use featured artists</button>
        <a class="link" href="#scout/shortlist">Open A&amp;R radar ${icon('next')}</a></div></div>`
    }
    const colors=['#b5a1ff','#f5b765','#96d7ae','#ff826a','#77c8e9','#d8ec67']
    const timeline=plan.schedule.map((a,i)=>`<span style="left:${100*(a.at-1080)/s.duration}%;width:${100*a.minutes/s.duration}%;background:${colors[i]}" title="${a.name}">${i+1}</span>`).join('')
    const rows=plan.schedule.map((a,i)=>`<div class="set-time"><b style="background:${colors[i]}">${i+1}</b>
      <span>${clock(a.at)}<small>${a.minutes} min</small></span>
      <div><b>${a.name}</b><small>${a.genre}${i===plan.schedule.length-1?' · Headliner':''}</small></div>
      <div><b>${money(a.fee)}</b><small>${s.goal==='ai'?percent(a.ai)+' lift':unit(a.points)+' pts'}</small></div></div>`).join('')
    const gain=plan.total-plan.simple.total
    const explanation={score:'Higher scores give an artist more listening priority.',draw:'Draw adds fictional fan counts. Audiences may overlap.',ai:'Expected hits add the chances of sustained growth across the selected acts.'}
    return `<div class="show-grid">
      <div class="panel run-show">
        <div class="between"><h2>Running order</h2>${tag(plan.acts.length+' of '+s.slots+' slots')}</div>${eligible}
        <div class="show-numbers"><div><small>Booked</small><strong>${money(plan.cost)}</strong><small>${money(s.budget-plan.cost)} left</small></div>
          <div><small>Stage time</small><strong>${plan.minutes} min</strong><small>${s.duration-plan.minutes} min free</small></div>
          <div><small>${names[s.goal]}</small><strong>${unit(plan.total)}</strong><small>${gain?'+'+unit(gain)+' vs. top first':'Tied with top first'}</small></div></div>
        <div class="between"><small>18:00 start</small><small>${clock(1080+s.duration)} curfew</small></div>
        <div class="set-track" aria-hidden="true">${timeline}</div>
        ${rows}
        <p class="hint">Allow ${Bill.change} minutes between sets. Fees and draw are fictional.</p>
        <div class="show-compare"><b>Why this lineup?</b>
          <p class="hint">${explanation[s.goal]} Booking top scores first fits ${plan.simple.acts.length} acts for ${unit(plan.simple.total)}. Searching all feasible combinations gives ${unit(plan.total)}.</p>
          <details><summary>See the top-first lineup</summary>${plan.simple.acts.map(a=>a.name).join(' · ')}<br>${money(plan.simple.cost)} · ${plan.simple.minutes} min</details></div>
        <button class="link" data-action="running-order">${icon('download',16)} Running order CSV</button>
      </div>
      <div class="print-side">${poster(plan)}
        <div class="between">${segments('theme',Object.keys(themes).map(k=>[k,k]),s.theme,'Poster colors')}
          <button class="primary" data-action="poster">${icon('download',16)} Save poster</button></div></div>
    </div>`
  }
  function set(k,v){
    if(k==='pool')load(v)
    else if(k==='lock')s.lock=v==='auto'?null:Number(v)
    else if(k==='unique')s.unique=Boolean(+v)
    else s[k]=['theme','goal'].includes(k)?v:Number(v)
  }
  function action(k){
    const p=compute()
    if(!p?.acts.length)return
    if(k==='running-order'){
      const lines=p.schedule.map(a=>[clock(a.at),clock(a.end),a.name,a.genre,a.fee,a.priority,a.ai,a.draw].join(','))
      download('nightfall.csv',['start,end,artist,genre,fee_usd,priority,ai_probability,draw',...lines].join('\n')+'\n','text/csv')
    }
    if(k==='poster')savePoster(poster(p))
  }
  function savePoster(svg,file='nightfall'){
    const fallback=()=>download(file+'.svg',svg,'image/svg+xml')
    const im=new Image()
    im.onerror=fallback
    im.onload=()=>{
      const canvas=document.createElement('canvas')
      canvas.width=1280;canvas.height=1760
      canvas.getContext('2d').drawImage(im,0,0,1280,1760)
      canvas.toBlob(blob=>blob?download(file+'.png',blob,'image/png'):fallback())
    }
    im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)
  }
  function method(){
    return `<h3>Stage time, money and one headliner</h3><p>A dynamic program tracks the best score for each act count, dollar cost and elapsed time. Each act costs $100 × (4 + round(draw / 50) + artist index modulo 5), with a 20 to 40 minute set. We reserve the pinned headliner first and group candidates by genre when repeats are off.</p>
      <p>Priority uses the current week’s ratings, or both people’s mean in a joint session. Growth sums forecast probabilities rounded to four decimal places. Draw sums individual audience estimates. All three objectives reward more acts within the chosen limits. Ties favor more sets, lower fees and shorter shows, in that order.</p>
      <p>Compare the optimum to booking in descending score order under the same constraints. Artists play in ascending draw order with the pinned headliner last.</p>`
  }
  return {open,set,action,method,controls,defaults,poster,savePoster,clock,themes:Object.keys(themes),render:()=>Festival.launcher()+options()+`<div data-live="show">${showPlan()}</div>`,reset:()=>{s=defaults()}}
})()
