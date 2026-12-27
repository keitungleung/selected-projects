// An invitation and a completed review have separate, immutable URL snapshots.
// Scoring never mutates the local scout workspace or trains on a future result.
const Review=(()=>{
  const model=data.scout
  const name=id=>model.artists[id].name
  let key,session,ratings,cursor,revealed,selected,results,replay
  function open(payload){
    key=payload
    replay=false
    session=Sessions.unpack(payload)
    results=null
    if(!session)return
    const n=session.entries.length
    ratings=session.reply?session.entries.map(r=>r.guest):Sessions.draft(key,n)
    cursor=Math.max(0,ratings.indexOf(null))
    revealed=session.reply||finished()&&Sessions.wasRevealed(key)
    selected=session.entries[0].id
  }
  const finished=()=>ratings.every(n=>n!==null)
  const snapshot=()=>({...session,entries:session.entries.map((r,i)=>({...r,guest:ratings[i]}))})
  const link=()=>session?'scout/session/'+(revealed?Sessions.pack(snapshot(),true):key):'scout/shortlist'
  const frame=()=>model.frames[model.weeks.indexOf(session.week)]
  function progress(ratings,live){
    const count=ratings.filter(n=>n!==null).length
    return `<div class="between"><b>${count} / ${ratings.length} scored</b><small>${live||Sessions.status()}</small></div>
      <div class="review-meter"><i style="width:${100*count/ratings.length}%"></i></div>`
  }
  function grade(session,ratings,cursor,live=''){
    const {id}=session.entries[cursor], a=model.artists[id],row=model.frames[model.weeks.indexOf(session.week)][id]
    const series=a.weekly.slice(session.week-12,session.week)
    const details=[['Listeners',row.listeners?num(row.listeners):'—'],['Repeat fans',a.repeat+'%'],['Save rate',(a.saves/10).toFixed(1)+'%'],['Momentum',row.raw?row.raw[0]+'%':'—']]
    const list=session.entries.map((r,i)=>`<button data-control="slot" value="${i}" aria-pressed="${cursor===i}">
      <span>${name(r.id)}</span><b>${ratings[i]??'—'}</b></button>`).join('')
    return `<section id="round" class="round">
      ${live?'':`<div class="toolbar"><div><span class="eyebrow">Guest review / Week ${session.week}</span><h2>Who would you back?</h2></div>
        <a class="link" href="#scout/shortlist">My own shortlist ${icon('arrow',16)}</a></div>
      <p class="round-intro">Score the same ${ratings.length} artist${ratings.length===1?'':'s'} from 0 to 100 for listening priority. The host’s scores and AI forecasts stay hidden until you finish.</p>`}
      <div class="review-grid">
        <section class="panel blind-card">
          <div class="artist-line">${Scout.sleeve(id)}<div><small>${a.genre} · ${a.market} · ${row.status}</small><h2>${a.name}</h2></div></div>
          <div class="stat-strip">${details.map(([t,v])=>`<span><small>${t}</small><b>${v}</b></span>`).join('')}</div>
          <small>Weekly listeners · prior 12 weeks</small>
          ${plot([{ys:series,color:'#225443'}],series.map((_,i)=>i%2?'':session.week-11+i),{label:'Twelve weeks of artist listening history',height:182})}
          <div class="rating-box">
            ${slider('guest','My priority',ratings[cursor]??50,0,100,1,n=>n+' / 100')}
            <div class="between"><small>Pass</small><small>Consider</small><small>Must hear</small></div>
            <div class="between">
              <button class="link" data-control="slot" value="${cursor-1}" ${cursor?'':'disabled'}>${icon('back')} Previous</button>
              <button class="primary" data-control="advance" value="1">${ratings.every((v,i)=>i===cursor||v!==null)?'Save & compare':'Save & next'} ${icon('next')}</button>
            </div>
          </div>
        </section>
        <aside class="panel guest-queue">
          <div data-live="review-progress">${progress(ratings,live)}</div>
          <div class="review-roster scroll" data-live="review-queue">${list}</div>
          ${live?`<p class="hint">Adjust a score or save 50 to share it automatically. The host sees each update. When you finish, everyone who has scored all artists can see the comparison.</p>`:`<p class="hint">A dash means unscored. Save the starting score to give an artist 50. Your ratings stay on this browser until you choose to share a results link.</p>
          <button class="link" data-action="wipe-review">Start review over</button>`}
        </aside>
      </div></section>`
  }

  function compare(){
    if(results)return results
    const {week,seed,epochs,method}=session
    const byId=new Map()
    if(week>12){
      for(const row of Learning.fit(model,week,epochs,seed).rows)byId.set(row.artist,row[method])
    }
    const entries=snapshot().entries.map(r=>({...r,ai:byId.get(r.id)??null}))
    const ranks=Object.fromEntries(['host','guest','ai'].map(field=>[field,Sessions.ranked(entries,field)]))
    results={entries,ranks}
    return results
  }
  function lanes(ranks,chosen=selected,n=ratings.length,middle='Guest'){
    const cols=['host','guest','ai']
    const right=field=>new Map(ranks[field].map((r,i)=>[r.id,i]))
    const arcs=[]
    for(const [col,field] of cols.slice(1).entries()){
      const target=right(field)
      ranks[cols[col]].forEach((r,i)=>{
        if(!target.has(r.id))return
        const from=i*40+20,to=target.get(r.id)*40+20
        arcs.push({id:r.id,path:`<path data-artist-id="${r.id}" d="M${col*37+26} ${from} C${col*37+31.5} ${from} ${col*37+31.5} ${to} ${col*37+37} ${to}"
          class="${chosen===r.id?'focus-line':''}" vector-effect="non-scaling-stroke"/>`})
      })
    }
    const links=arcs.sort((a,b)=>Number(a.id===chosen)-Number(b.id===chosen)).map(a=>a.path).join('')
    return `<div class="lanes-box"><div class="lane-head"><b>Host</b><b>${middle}</b><b>AI lift</b></div>
      <div class="scroll lane-scroll"><div class="lanes" style="--rows:${n}">
      <svg viewBox="0 0 100 ${40*n}" preserveAspectRatio="none" aria-hidden="true">${links}</svg>
      ${cols.map(field=>`<div>${ranks[field].map(r=>`<button data-control="highlight" data-artist-id="${r.id}" value="${r.id}" aria-pressed="${chosen===r.id}">
        <small>#${r.rank}</small><span>${name(r.id)}</span><b>${field==='ai'?percent(r.ai):Number(r[field].toFixed(1))}</b></button>`).join('')}
        ${!ranks[field].length?'<small>No scores available</small>':''}</div>`).join('')}
      </div></div><p>Select an artist to trace the rankings. Ties share a rank. Only available forecasts appear in the AI list.</p></div>`
  }

  function later({entries,ranks},week=session.week,expanded=replay,middle='Guest'){
    const observations=model.frames[model.weeks.indexOf(week)]
    const available=new Set(entries.filter(r=>r.ai!==null&&r.host!==null&&r.guest!==null).map(r=>r.id))
    if(!available.size)return `<p class="panel">No shared forecast pool this week. Try the same artists at a later checkpoint for a three-way replay.</p>`
    const n=Math.min(3,available.size)
    const column=(field,title)=>{
      const picks=ranks[field].filter(r=>available.has(r.id)).slice(0,n)
      const known=picks.filter(r=>observations[r.id].hit!==null)
      const hits=known.filter(r=>observations[r.id].hit)
      return `<div><div class="between"><b>${title}</b><small>${hits.length} / ${known.length} hits</small></div>
        ${picks.map(r=>{
          const hit=observations[r.id].hit
          return `<div class="between"><span>${name(r.id)}</span>${tag(hit===null?'Unknown':hit?'Lift':'Miss',hit===null?'':hit?'good':'warn')}</div>`
        }).join('')}</div>`
    }
    return `<section class="panel play-round"><div class="between"><h2>Whose picks grew?</h2>
      <button class="secondary" data-control="replay">${expanded?'Hide outcomes':'Reveal next 8 weeks'} ${icon(expanded?'up':'next',16)}</button></div>
      <p class="hint">Compare the top ${n} from each ranking across ${available.size} artists with all three scores. A hit beats the recent median by 20% and 1,000 listeners in at least five of eight weeks.</p>
      ${expanded?`<div class="hit-grid">${column('host','Host')}${column('guest',middle)}${column('ai','AI')}</div>
        <p class="hint">Week ${week+8} · Artist IDs settle ties at the cutoff. Missing outcomes are skipped. The replay uses fictional follow-up data.</p>`:''}
      </section>`
  }
  function summary(){
    const {entries,ranks}=compare()
    const row=entries.find(r=>r.id===selected)
    const top=Math.min(3,ranks.host.length)
    const shared=ranks.guest.slice(0,top).filter(r=>ranks.host.slice(0,top).some(a=>a.id===r.id))
    const label=list=>list.length?name(list[0].id):'Unavailable'
    const lead=(list,k)=>list.length?list[0][k]+' / 100'+(list[1]?.rank===1?' · Tied first':''):'No rating'
    const shift=entries.filter(r=>r.host!==null).sort((a,b)=>Math.abs(b.guest-b.host)-Math.abs(a.guest-a.host))[0]
    const gap=shift&&Math.abs(shift.guest-shift.host)
    return `<section class="round">
      <div class="toolbar"><div><span class="eyebrow">Week ${session.week} · ${entries.length} artists · ${Shortlist.methods[session.method]}</span>
        <h2>Three sets of picks</h2></div>
        <div class="short-actions">${session.reply?'':'<button class="link" data-control="revise">Edit my scores</button>'}
          ${Room.available()?`<button class="primary" data-action="new-room">Start a live room ${icon('next')}</button>`:''}
          <button class="secondary" data-action="return-link">${icon('share')} Share results</button></div></div>
      <p class="round-intro">${session.reply?'This snapshot includes the host and guest scores.':'Send the results link back to the host so they can see the comparison.'} Both people rated listening priority. AI estimates the chance of sustained eight-week growth.</p>
      <div class="panel metrics">
        ${metric('Host’s first pick',label(ranks.host),lead(ranks.host,'host'))}
        ${metric('Guest’s first pick',label(ranks.guest),lead(ranks.guest,'guest'))}
        ${metric('AI’s first pick',label(ranks.ai),ranks.ai.length?percent(ranks.ai[0].ai)+' chance of lift':'Needs eligible training history')}</div>
      ${lanes(ranks)}
      <div class="panel selected-review"><div class="artist-line">${Scout.sleeve(row.id)}
        <div><small>Selected artist</small><h2>${name(row.id)}</h2></div></div>
        <div class="stat-strip"><span><small>Host</small><b>${row.host??'—'}</b></span><span><small>Guest</small><b>${row.guest}</b></span>
          <span><small>AI lift</small><b>${percent(row.ai)}</b></span></div>
        ${row.ai===null?`<small>${session.week===12?'No earlier training week':frame()[row.id].status+' · No eligible forecast'}</small>`:''}</div>
      <div class="twins"><section class="panel"><h2>Shared favorites</h2>
        <p>${top?`${shared.length} of the top ${top} in common. ${shared.map(r=>name(r.id)).join(' · ')}`:'No comparable host rankings.'}</p></section>
        <section class="panel"><h2>Biggest split</h2>
        ${gap?`<button class="link" data-control="highlight" value="${shift.id}">${name(shift.id)} · ${gap} points apart ${icon('next')}</button>`:
          `<p>${shift?'Every personal score matches.':'No paired ratings available.'}</p>`}</section></div>
      ${later({entries,ranks})}
      <div class="between short-actions"><button class="primary" data-action="program">Build a joint lineup ${icon('next')}</button>
        <button class="link" data-action="review-csv">${icon('download')} Comparison CSV</button>
        <a class="link" href="#scout/shortlist">Open my shortlist ${icon('arrow',16)}</a></div></section>`
  }

  function render(){
    if(!session)return `<section class="panel"><h2>Incomplete review link</h2>
      <p>Open the full link from the host. Your own shortlist is unchanged.</p><a href="#scout/shortlist" class="link">My shortlist ${icon('next')}</a></section>`
    return revealed?summary():grade(session,ratings,cursor)
  }
  function set(k,v){
    if(!session)return
    if(k==='highlight'){selected=Number(v);return}
    if(k==='replay'){replay=!replay;return}
    if(session.reply)return
    if(k==='revise'){replay=false;revealed=false;Sessions.saveDraft(key,ratings);return}
    if(k==='slot'){cursor=+v;return}
    if(k==='guest'||k==='advance'){
      ratings[cursor]=k==='guest'?+v:ratings[cursor]??50
      results=null
      if(k==='advance'){
        if(finished()){revealed=true;selected=resultsFirst()}
        else{
          const next=ratings.findIndex((n,i)=>i>cursor&&n===null)
          cursor=next<0?ratings.indexOf(null):next
        }
      }
      Sessions.saveDraft(key,ratings,revealed)
    }
  }
  function resultsFirst(){return Sessions.ranked(snapshot().entries,'guest')[0].id}
  function action(k){
    if(k==='wipe-review'){
      show('Restart this review?',`<p>Clear the guest ratings for this invitation on this browser? Your own shortlist is separate.</p>
        <div class="short-actions"><button data-action="close" class="secondary">Cancel</button><button data-action="restart-review" class="primary">Restart</button></div>`)
    }
    if(k==='restart-review'){Sessions.saveDraft(key,null);open(key);dialog.close();paint()}
    if(k==='return-link')share(link(),'Send this link to the host. Anyone with it can read both sets of ratings and the AI comparison. The snapshot stays the same if scores change later.','Share results')
    if(k==='program'){
      location.hash='lineup/joint/'+Sessions.pack(snapshot(),true)
    }
    if(k==='review-csv'){
      const {entries,ranks}=compare()
      const lines=entries.map(r=>[session.week,model.artists[r.id].id,name(r.id),r.host,r.guest,r.ai,
        ...['host','guest','ai'].map(k=>ranks[k].find(x=>x.id===r.id)?.rank)].join(','))
      download('panel-W'+session.week+'.csv',['week,id,artist,host,guest,ai_probability,host_rank,guest_rank,ai_rank',...lines].join('\n')+'\n','text/csv')
    }
  }
  function method(){
    return `<h3>Two independent scores</h3><p>An invitation carries one observation week and a copy of the host’s artist IDs, scores and AI settings. Guest scores are kept separately. A result link includes both sets of scores. Anyone holding a link can inspect its contents.</p>
      <p>AI runs on original observations with the host’s model settings. The same ranking and eligibility rules apply as in A&amp;R radar. No guest identity or future outcome enters the forecast.</p>`
  }
  function completed(payload){
    if(!Sessions.unpack(payload)?.reply)return null
    open(payload)
    return {entries:compare().entries,week:session.week,path:link()}
  }
  return {open,render,set,action,method,link,completed,grade,lanes,later,roomSeed:()=>session}
})()
