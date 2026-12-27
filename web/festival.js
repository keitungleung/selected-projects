// One live ballot, three independent schedules. The URL carries show
// preferences only. RoomSync checks the viewer's seat on every read.
const Festival=(()=>{
  const model=data.scout,{themes,clock}=Lineup
  const order=['group','solo','ai']
  const defaults=()=>({...Lineup.defaults(),guests:false,bill:'group'})
  const points=n=>Number(n.toFixed(1)).toString()
  const measure=(k,n)=>k==='ai'?n.toFixed(2):points(n)
  const badge=id=>id.slice(0,4).toUpperCase()
  let room,view,state,fatal,connection,forecast,s,mine,selected,dragging,changes,example
  let section,editing,previousBill,rev,swaps
  function encode(){
    return [s.budget,s.duration,s.slots,+s.unique,(s.lock??-1)+1,+s.guests,
      order.indexOf(s.bill),themes.indexOf(s.theme)].join('.')
  }
  function decode(code){
    if(typeof code!=='string'||!/^\d{1,5}(\.\d{1,3}){7}$/.test(code))return null
    const [budget,duration,slots,unique,pin,guests,bill,theme]=code.split('.').map(Number)
    if(budget<1000||budget>12000||budget%100||duration<60||duration>270||duration%5||
      slots<1||slots>6||unique>1||pin>240||guests>1||!order[bill]||!themes[theme])return null
    return {budget,duration,slots,unique:!!unique,lock:pin?pin-1:null,guests:!!guests,bill:order[bill],theme:themes[theme]}
  }
  const link=()=>fatal?'lineup':(example?'lineup/compare/':'lineup/room/'+room+'/')+encode()
  function remember(){
    dragging=false
    if(!fatal&&view?.panel)history.replaceState(null,'','#'+link())
  }
  function invitation(){
    if(fatal)return share('lineup')
    share(link(),example?'Share this practice show with its fictional votes and your current stage settings.':
      'Anyone with this link can join. New guests score the artists first. The link opens the same budget, headliner and stage rules. Scores update live. Later changes to the show settings stay in each browser.','Share festival setup')
  }
  function launcher(id,setup){
    const target=id?'room/'+id+(setup?'/'+setup:''):'compare'
    return `<div class="fest-launch">
      <div class="fest-mark" aria-hidden="true">${order.map(k=>`<i class="fest-${k}"></i>`).join('')}</div>
      <div><b>${id?'Take the room to Lineup studio':'Festival comparison'}</b>
        <span>${id?'Watch new scores change the bill. Compare the room, your picks and AI.':'Try three lineups with fictional votes, or open a live room from your shortlist.'}</span></div>
      <a class="secondary" href="#lineup/${target}">${id?'Build festival lineup':'Try the comparison'} ${icon('next',16)}</a></div>
      ${id?'':Room.recent(true)}`
  }
  // A stand-alone practice ballot. It never enters the live transport.
  function sample(){
    return {week:36,role:0,ids:[15,20,21,72,88,95,158,176,208,223],panel:{
      method:'blend',epochs:60,seed:41,host:[90,83,65,81,62,49,86,52,60,94],
      guests:[[50,89,98,60,97,76,44,51,80,45],[72,88,95,46,94,81,60,76,75,66],
        [62,82,93,72,99,87,69,61,55,37],[38,80,92,84,96,70,51,79,67,40]]}}
  }
  function reset(){
    s=defaults()
    mine=false;selected=null;dragging=false;changes=''
    section='tickets';editing=false;previousBill=[];rev=null;swaps=''
  }
  function open(parts){
    reset()
    example=parts[1]==='compare'
    room=example?null:parts[2]
    view=null;state='Connecting';fatal='';forecast=null
    const i=example?2:3
    if(parts.length>i){
      const options=decode(parts[i])
      if(!options||parts.length!==i+1){fatal='Incomplete festival setup. Ask for the full link.';return}
      s=options
    }
    if(example)view=sample()
    else if(!Panel.roomId(room))fatal='Incomplete room link. Ask for the full invitation.'
    else if(!Room.available())fatal='Open the invitation on the published site to use a live room.'
    else connection=RoomSync.connect(room,receive)
  }
  function leave(){
    connection?.close()
    connection=null;view=null;forecast=null;previousBill=[];changes='';swaps=''
  }
  function receive(next){
    const previous=view
    state=next.state;fatal=next.fatal;view=next.view
    if(fatal){
      view=null;forecast=null;changes='';previousBill=[];swaps=''
      if(dialog.open&&$('.share-box'))dialog.close()
    }else if(view&&!view.panel){
      // A shared setup follows the guest through blind scoring and back.
      location.replace('#scout/room/'+room+'/'+encode())
      return
    }else if(previous?.panel&&view?.panel&&previous.rev!==view.rev){
      const updated=view.ids.filter((_,i)=>view.panel.guests.some((row,j)=>row[i]!==null&&row[i]!==previous.panel.guests[j]?.[i]))
      if(updated.length)changes=updated.length===1?'New score for '+model.artists[updated[0]].name:updated.length+' updated ratings'
    }
    if(!dragging||fatal)paint()
    if(!previous&&view)$('#lab').scrollIntoView({block:'start'})
  }
  function labels(){
    return {group:s.guests?'Guests':'Room',solo:mine||(!example&&!view.role)?'You':'Host',ai:'AI'}
  }
  function pool(){
    forecast??=Room.forecastFor(view)
    const frame=model.frames[model.weeks.indexOf(view.week)]
    return Panel.scores(view,forecast).flatMap((r,i)=>{
      const row=frame[r.id]
      if(!row?.raw||!model.eligible.includes(row.status)||r.host===null)return []
      return [{...Bill.terms(r.id,model.artists[r.id]),raw:r.raw,host:r.host,ai:r.ai,
        solo:mine?view.own[i]:r.host}]
    })
  }
  function title(){
    const count=view.panel.guests.reduce((n,a)=>n+a.filter(Panel.validScore).length,0)
    const online=['Live','Auto-refresh'].includes(state)
    const home=example?'lineup':'scout/room/'+room+'/'+encode()
    const name=example?'Practice room · Fictional votes':'Room '+badge(room)
    return `<div class="toolbar room-title">
      <div><div class="eyebrow">${name} / Week ${view.week}</div><h2>Nightfall Festival</h2></div>
      <div class="short-actions">
        ${example?'':`<span class="live-state ${online?'online':''}" role="status">${state}</span>`}
        <a class="link" href="#${home}">${icon('back',15)} ${example?'Solo studio':'Listening room'}</a>
        <button class="primary" data-action="festival-share">${icon('share',16)} Share setup</button></div></div>
      ${!example&&!online?`<p class="room-notice">Reconnecting to the room. Showing the last received scores. <button class="link" data-action="retry-room">Retry now</button></p>`:''}
      <div class="fest-note"><span role="status">${view.panel.guests.length} guest${view.panel.guests.length===1?'':'s'} · ${count} guest rating${count===1?'':'s'}${changes?' · '+changes:''}</span>
        ${view.role?segments('mine',[[0,'Host picks'],[1,'My picks']],+mine,'Personal lineup'):''}
        ${example?'<a href="#scout/shortlist/sample" class="link">Start from a shortlist '+icon('next',15)+'</a>':''}</div>`
  }

  function seal(k){
    // Hand-drawn record, sun and orbital marks turn independently.
    const lines=Array.from({length:24},(_,i)=>{
      if(k==='group')return `<ellipse rx="61" ry="23" transform="rotate(${i*7.5})"/>`
      if(k==='solo')return `<path d="M-3-30 1-65 5-30Z" fill="currentColor" transform="rotate(${i*15})"/>`
      return `<ellipse cx="22" rx="42" ry="17" transform="rotate(${i*15})"/>`
    }).join('')
    return `<svg class="fest-seal" viewBox="-72 -72 144 144" aria-hidden="true">
      <circle r="48" fill="${{group:'#ffe383',solo:'#ff9675',ai:'#b2a5ff'}[k]}"/>
      <g class="gig-spin" fill="none" stroke="currentColor" stroke-width="1.6">${lines}</g>
      <circle r="19"/><circle r="5" fill="#fffad7"/></svg>`
  }
  function ticket(k,plan,index){
    const names=labels(),name=names[k]
    const value=a=>k==='ai'?percent(a.ai):points(a[k])
    const acts=plan.schedule.slice().reverse()
    const unit=k==='ai'?'expected lifts':'priority pts'
    return `<article class="fest-ticket fest-${k}" aria-label="${name} lineup">
      <header class="fest-top"><div><span>0${index+1} / ${k==='ai'?'Growth forecast':k==='group'?'Group vote':'Personal'}</span>
        <h3>${name}</h3><b>${measure(k,plan.totals[k])} ${unit}</b></div>${seal(k)}</header>
      <div class="fest-cast">${acts.map((a,i)=>`<button data-control="trace-${k}" value="${a.id}" data-artist-id="${a.id}" aria-pressed="${selected===a.id}">
        <span>${clock(a.at)}</span><b>${a.name}${i?'':'<small>Headliner</small>'}</b><span>${value(a)}</span></button>`).join('')}</div>
      <div class="fest-stub"><span>${money(plan.cost)} · ${plan.minutes} min</span>
        <button class="link" data-control="printBill" value="${k}" aria-label="View ${name} schedule and poster">Poster ${icon('arrow',15)}</button></div>
      </article>`
  }
  function totals({keys,plans}){
    const names=labels()
    const titles={group:names.group+' pts',solo:mine||(!example&&!view.role)?'Your pts':'Host pts',ai:'Expected lifts'}
    return `<section class="panel fest-totals">
      <div class="between"><h2>How each lineup scores</h2>
        <button class="link" data-action="festival-csv">${icon('download',16)} Compare CSV</button></div>
      <div class="fest-stats" style="--n:${keys.length}" role="table" aria-label="Totals by lineup">
        <div role="row"><b role="columnheader">Lineup</b>${keys.map(k=>`<b role="columnheader">${titles[k]}</b>`).join('')}</div>
        ${keys.map(k=>`<div role="row" class="fest-${k}"><b role="rowheader"><i></i>${names[k]}</b>
          ${keys.map(f=>{
            const score=plans[k].totals[f],best=plans[f].totals[f]
            return `<span role="cell"><b>${measure(f,score)}</b><i><i style="width:${best?100*score/best:0}%"></i></i></span>`
          }).join('')}</div>`).join('')}
      </div>
      <p class="hint">Each bar shows the share of the best total in its column.
        ${keys.includes('ai')?'Expected lifts add each act’s chance of sustained growth over eight weeks. Model · '+Shortlist.methods[view.panel.method]+'.':'AI needs an earlier checkpoint for training. Only human ratings are available for this pool.'}</p>
      ${tradeoffs(plans,names)}
    </section>`
  }
  function tradeoffs(plans,names){
    const solo=plans.solo
    const only=(a,b)=>a.acts.filter(x=>!b.acts.some(y=>x.id===y.id)).map(x=>x.name)
    const signed=(n,format)=>n?(n>0?'+':'−')+format(Math.abs(n)):format(0)
    const title=names.solo==='You'?'your lineup':'the host’s lineup'
    return `<div class="fest-diff"><b>Changes from ${title}</b>
      ${['group','ai'].filter(k=>plans[k]).map(k=>{
        const p=plans[k],added=only(p,solo),removed=only(solo,p)
        const desc=[]
        if(added.length)desc.push('In · '+added.join(', '))
        if(removed.length)desc.push('Out · '+removed.join(', '))
        return `<div class="fest-${k}"><b>${names[k]}</b><div>${desc.length?desc.join('<br>'):'Same artists'}
          <small>${signed(p.cost-solo.cost,money)} · ${signed(p.minutes-solo.minutes,String)} min</small></div></div>`
      }).join('')}</div>`
  }
  function votesFor(row){
    const cell=(n,label)=>`<span><small>${label}</small><b style="--rating:${n??0}%">${n??'—'}</b></span>`
    return `<div class="fest-ballots" aria-label="Individual ratings">
      ${s.guests?'':cell(row.host,'Host')}${row.raw.map((n,i)=>cell(n,String(i+1).padStart(2,'0'))).join('')}</div>`
  }
  function overlap({keys,ties,plans}){
    const common=ties.filter(r=>r.on.length===keys.length)
    const unique=ties.filter(r=>r.on.length===1).length
    const names=labels()
    const row=ties.find(r=>r.id===selected)??common[0]??ties[0]
    const heading=common.length?common.length+' on every lineup':'No unanimous picks'
    const summary=common.map(r=>r.name).join(' · ')||'Each lineup has a different mix.'
    const cut=ties.filter(a=>a.on.length)
    const votes=[...(s.guests?[]:[row.host]),...row.raw].filter(Panel.validScore)
    const fill=k=>k==='ai'?percent(row.ai):points(row[k])
    return `<section class="panel fest-map">
      <div class="between"><div><h2>${heading}</h2><p class="hint">${summary}</p></div>
        <small>${unique} exclusive · ${cut.length} booked across ${keys.length} lineups</small></div>
      <div class="fest-matrix" style="--n:${keys.length}">
        <div class="fest-columns"><span>Artist</span>${keys.map(k=>`<span>${names[k]}</span>`).join('')}</div>
        ${cut.map(r=>`<button data-control="trace-map" data-artist-id="${r.id}" value="${r.id}" aria-pressed="${row.id===r.id}">
          <b>${r.name}</b>${keys.map(k=>{
            const a=plans[k].schedule.find(a=>a.id===r.id)
            return a?`<span class="fest-${k}">${clock(a.at)}</span>`:'<span>—</span>'
          }).join('')}</button>`).join('')}
      </div>
      <div class="fest-inspect">
        <div class="artist-line">${Scout.sleeve(row.id)}
          ${select('inspect-act','Inspect any eligible act',ties.map(r=>[r.id,r.name+(r.on.length?'':' · Off bill')]),row.id)}</div>
        <div class="fest-facts">${keys.map(k=>`<div><small>${names[k]}${k==='ai'?' lift':''}</small><b>${fill(k)}</b></div>`).join('')}</div>
        <button class="secondary" data-control="pin" value="${s.lock===row.id?'auto':row.id}">${s.lock===row.id?'Unpin':'Pin as'} headliner</button>
      </div>
      <div class="fest-range"><span>${row.genre} · ${money(row.fee)} · ${row.minutes} min</span>
        <span>${votes.length} rating${votes.length===1?'':'s'} · ${votes.length>1?'Range '+Math.min(...votes)+'–'+Math.max(...votes):'Single score'}</span></div>
      ${votesFor(row)}
    </section>`
  }
  function poster(p,k){
    const credit={group:s.guests?'GUEST PICKS':'ROOM PICKS',solo:mine?'MY PICKS':'HOST PICKS',ai:'AI PICKS'}
    return Lineup.poster(p,s.theme,view.week,credit[k])
  }
  function stage({keys,plans}){
    const k=keys.includes(s.bill)?s.bill:'group',p=plans[k]
    const names=labels()
    const line=p.schedule.map((a,i)=>`<span style="left:${100*(a.at-1080)/s.duration}%;width:${100*a.minutes/s.duration}%" title="${a.name}">${i+1}</span>`).join('')
    return `<section id="festival-stage" class="show-grid fest-${k}">
      <div class="panel run-show">
        <div class="between"><h2>Running order</h2>${segments('bill',keys.map(f=>[f,names[f]]),k,'Choose lineup')}</div>
        <div class="show-numbers">
          <div><small>Booked</small><strong>${money(p.cost)}</strong><small>${money(s.budget-p.cost)} left</small></div>
          <div><small>On stage</small><strong>${p.minutes} min</strong><small>${s.duration-p.minutes} min free</small></div>
          <div><small>Acts</small><strong>${p.acts.length} of ${s.slots}</strong><small>${new Set(p.acts.map(a=>a.genre)).size} genres</small></div>
        </div>
        <div class="between"><small>18:00 start</small><small>${clock(1080+s.duration)} curfew</small></div>
        <div class="set-track" aria-hidden="true">${line}</div>
        ${p.schedule.map((a,i)=>`<div class="set-time"><b>${i+1}</b>
          <span>${clock(a.at)}<small>${a.minutes} min</small></span>
          <div><b>${a.name}</b><small>${a.genre}${i===p.acts.length-1?' · Headliner':''}</small></div>
          <div><b>${money(a.fee)}</b><small>${k==='ai'?percent(a.ai)+' lift':points(a[k])+' pts'}</small></div></div>`).join('')}
        <p class="hint">From 18:00 to ${clock(1080+p.minutes)} with ${Bill.change} min between sets. The artist with the largest draw closes, unless you pin a headliner. All fees and artist histories are fictional.</p>
        <button class="link" data-action="festival-csv">${icon('download',16)} All running orders CSV</button>
      </div>
      <div class="print-side">${poster(p,k)}
        <div class="between">${segments('theme',themes.map(t=>[t,t]),s.theme,'Poster colors')}
          <button class="primary" data-action="festival-poster">${icon('download',16)} Save poster</button></div></div>
    </section>`
  }

  function results(acts){
    const result=Bill.festival(acts,s)
    const {roster,keys,plans}=result
    const exclusions=view.ids.length-acts.length
    const counts=`${roster.length} of ${view.ids.length} acts in play${exclusions?' · '+exclusions+' excluded for history, label status or missing host scores':''}`
    const noVotes=!acts.some(a=>a.raw.some(Panel.validScore))
    const rule=s.guests?'Guests only. All lineups use acts with at least one guest rating.':
      noVotes?'Host only so far. The room lineup updates when guest scores arrive.':
        'Room scores average the host and each guest who rated that artist. Blanks stay out.'
    const current=plans.group?.schedule.map(a=>a.id)??[]
    if(rev!==null&&rev!==view.rev){
      const diff=(a,b,verb)=>a.filter(id=>!b.includes(id)).map(id=>model.artists[id].name+' '+verb)
      swaps=[...diff(current,previousBill,'in'),...diff(previousBill,current,'out')].join(' · ')
    }
    rev=view.rev;previousBill=current
    const note=`<div class="fest-caption"><b>${counts}</b><span>${rule}${roster.length&&!keys.includes('ai')?' No AI forecast for this pool.':''}</span></div>
      ${swaps?`<div class="fest-swap" role="status"><b>Lineup change</b> ${swaps}</div>`:''}`
    if(!plans.group){
      const fixed=roster.find(a=>a.id===s.lock)
      const message=!acts.length?'No eligible scored artists at this checkpoint. Try a different shortlist.':
        !roster.length?'Waiting for the first eligible guest vote. Choose Whole room to include the host.':
        s.lock!==null&&!fixed?'The pinned act is outside this pool. Unpin the headliner to continue.':
        `Increase the budget to ${money(fixed?.fee??Math.min(...roster.map(a=>a.fee)))}${fixed?' or unpin the headliner':''}.`
      return note+`<div class="panel"><h2>No lineup yet</h2><p>${message}</p>
        ${s.lock!==null?'<button class="primary" data-control="pin" value="auto">Unpin headliner</button>':''}</div>`
    }
    return note+`<div class="fest-view" data-section="${section}">
      <div class="fest-switch">${segments('section',[['tickets','Lineups'],['acts','Shared acts'],['totals','Scores']],section,'Festival view')}</div>
      <div class="fest-tickets" style="--n:${keys.length}">${keys.map((k,i)=>ticket(k,plans[k],i)).join('')}</div>
      <div class="fest-analysis">${overlap(result)}${totals(result)}</div></div>${stage(result)}`
  }
  function render(){
    if(fatal)return `<section class="panel"><h2>Room unavailable</h2><p>${fatal}</p>
      <a class="link" href="#lineup">Lineup studio ${icon('next')}</a></section>`
    if(!view?.panel)return `<section class="panel"><h2>Opening the festival</h2><p role="status">${state}…</p>
      <button class="link" data-action="retry-room">Retry now</button></section>`
    const acts=pool()
    const group=select('guests','Group score',[[0,'Whole room'],[1,'Guests only']],+s.guests)
    const pinned=acts.find(a=>a.id===s.lock)
    return `<div class="festival">${title()}
      <div class="fest-limits ${editing?'editing':''}">
        <button data-control="limits" aria-expanded="${editing}"><span>${money(s.budget)} · ${s.duration} min · ${s.slots} max<br><small>${s.unique?'One per genre':'Repeats allowed'}${pinned?' · '+pinned.name+' closes':''}</small></span>
        <b>${editing?'Done':'Edit rules'}</b></button>
        ${Lineup.controls(s,acts,group)}</div>
      <div data-live="festival">${results(acts)}</div>
      <div class="room-bottom"><a class="link" href="#lineup">${icon('back',16)} Solo studio</a>
        <small>${example?'Practice votes stay in this example.':'Anyone with the link can join · Expires '+new Date(view.until).toLocaleString('en-US')}</small></div></div>`
  }
  function set(k,v){
    if(k==='limits')editing=!editing
    if(k==='section')section=v
    if(['lock','pin','unique','guests','duration','slots','budget'].includes(k))swaps=''
    if(k==='lock'||k==='pin')s.lock=v==='auto'?null:+v
    if(k==='pin')section='tickets'
    if(k==='lock'&&s.lock!==null)selected=s.lock
    if(k.startsWith('trace-'))section='acts'
    if(k==='mine')mine=!!+v
    if(k==='unique'||k==='guests')s[k]=!!+v
    if(['duration','slots','budget'].includes(k))s[k]=+v
    if(k==='bill'||k==='printBill')s.bill=v
    if(k==='theme')s.theme=v
    if(k==='inspect-act'||k.startsWith('trace-'))selected=+v
  }
  function action(k){
    if(k==='retry-room')return connection?.refresh()
    if(k==='festival-share')return invitation()
    if(!view?.panel)return
    const {keys,plans}=Bill.festival(pool(),s)
    if(!plans.group)return
    const tab=keys.includes(s.bill)?s.bill:'group'
    if(k==='festival-poster')Lineup.savePoster(poster(plans[tab],tab),'nightfall-'+tab)
    if(k==='festival-csv'){
      const names={group:s.guests?'guests':'room',solo:mine?'my_picks':'host',ai:'ai'}
      const rows=keys.flatMap(f=>plans[f].schedule.map(a=>[names[f],view.week,clock(a.at),clock(a.end),
        model.artists[a.id].id,a.name,a.genre,a.fee,a.group,a.votes,a.host,mine?a.solo:'',a.ai].join(',')))
      download('nightfall-lineups.csv',['lineup,week,start,end,id,artist,genre,fee_usd,group_mean,guest_votes,host,my_guest_score,ai_probability',...rows].join('\n')+'\n','text/csv')
    }
  }
  const method=()=>`<h3>One stage, different priorities</h3>
    <p>Whole room averages the host’s original priority and all guest ratings received for each artist. Guests only matches the listening room’s guest average and limits every lineup to guest-rated artists. Each browser contributes its latest score once. Zero counts. Blank scores do not.</p>
    <p>Each lineup maximizes a total over the same eligible artists and booking limits. Guests can compare their own scores in place of the host’s. The AI uses the room’s chosen forecast of sustained eight-week growth. The bars compare each bill with the best total on that same measure.</p>
    <p>Only ratings update live. Share setup copies the current show settings. Guests score first and open the studio from the results. A room closes after seven days or when the host deletes it.</p>`+Lineup.method()
  return {open,leave,render,method,link,set,action,reset,invitation,launcher,remember,
    preview:()=>{dragging=true},finish:()=>{if(dragging){remember();paint()}},validSetup:code=>!!decode(code)}
})()
