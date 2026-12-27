const Room=(()=>{
  const model=data.scout
  const alias=n=>'Scout '+String(n).padStart(2,'0')
  const title=id=>id.slice(0,4).toUpperCase()
  const when=ts=>new Date(ts).toLocaleString('en-US',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})
  const label=id=>model.artists[id].name
  const display=n=>n===null?'—':Number(n.toFixed(1))
  let id,connection,view,pending,state,fatal,editing,cursor,selected,replay,member,forecast,sharing
  let previewing=false,setup
  const link=()=>fatal?'scout/shortlist':'scout/room/'+id
  const available=()=>RoomSync.possible()
  function invitation(){
    share(link(),'Send this same link to everyone. Each browser gets a numbered scout seat. Scores update here automatically. Anyone with the link can join and see the full table after scoring. Keep this browser’s site data to retain your seat.','Invite your group')
  }
  function start(session){
    if(!available()||!session?.entries.length)return
    const ballot=Panel.ballot(session)
    show('Start a live room?',`<p>Share one link for ${ballot.ids.length} artists at week ${ballot.week}. Your host scores and AI settings are fixed for this round. The room starts without guest scores.</p>
      <p>Up to 24 guests can rate the artists. You’ll see each score as it arrives. Guests see each other’s ratings after finishing. Anyone with the link can join.</p>
      <p class="hint">The room stores fictional artist IDs, ratings, forecast settings and random browser identifiers for seven days. Only this browser can delete the room early. Keep its site data to retain host access.</p>
      <div class="short-actions room-choices"><button class="primary" data-create> Create room ${icon('next')}</button>
      <button class="link" data-action="close">Cancel</button></div><p role="status"></p>`)
    const button=$('[data-create]'),status=$('dialog [role=status]')
    button.onclick=async()=>{
      button.disabled=true
      status.textContent='Creating room…'
      try{
        const room=await RoomSync.create(ballot)
        if(!button.isConnected||!dialog.open)return
        sharing=room
        location.hash='scout/room/'+room
      }catch(e){
        button.disabled=false
        status.textContent=e.status===429?'The room service is busy. Please try again later.':'Couldn’t reach the room service. Check your connection and retry.'
      }
    }
  }
  function recent(studio=false){
    if(!available())return ''
    const rooms=Sessions.rooms().filter(r=>r.role!==null)
    if(!rooms.length)return ''
    return `<details class="prior-rooms"><summary>My live rooms (${rooms.length})</summary>
      <div>${rooms.map(r=>`<a href="#${studio?'lineup':'scout'}/room/${r.id}"><b>Room ${title(r.id)} · ${r.role===0?'Host':alias(Number(r.role))} ${icon('next',14)}</b>
        <small>Week ${r.week} · ${r.size} artists · Until ${when(r.until)}</small></a>`).join('')}</div></details>`
  }

  function open(room,returnSetup){
    setup=returnSetup
    id=room;view=null;pending=new Map();state='Connecting';fatal=''
    editing=null;cursor=0;selected=null;replay=false;member=0;forecast=null;previewing=false
    if(!Panel.roomId(id))fatal='Incomplete room link. Ask the host for the full invitation.'
    else if(!available())fatal='Live rooms need the online portfolio. Open this invitation on the published site.'
    else connection=RoomSync.connect(id,receive)
    if(sharing&&sharing===id){sharing=null;invitation()}
  }
  function leave(){
    connection?.close()
    connection=null
  }
  function ratings(){
    return view.ids.map((_,i)=>pending.get(i)??view.own?.[i]??null)
  }
  function receive(change){
    const first=!view
    const wasSaving=view&&!editing&&!view.panel
    view=change.view
    pending=change.pending
    state=change.state
    fatal=change.fatal
    if(view&&first){
      editing=!view.panel
      cursor=Math.max(0,ratings().indexOf(null))
      selected=view.ids[0]
    }
    if(!previewing||fatal)paint()
    if((first&&view)||(wasSaving&&view?.panel))$('#lab').scrollIntoView({block:'start'})
  }
  function forecastFor({week,panel:{epochs,seed,method}}){
    const values=new Map()
    if(week>12)for(const r of Learning.fit(model,week,epochs,seed).rows)values.set(r.artist,r[method])
    return values
  }
  function comparison(){
    forecast??=forecastFor(view)
    const entries=Panel.scores(view,forecast,member)
    const ranks=Object.fromEntries(['host','guest','ai'].map(field=>[field,Sessions.ranked(entries,field)]))
    return {entries,ranks}
  }
  function header(){
    const host=view.role===0
    const remote=state==='Live'||state==='Auto-refresh'
    return `<div class="toolbar room-title">
      <div><div class="eyebrow">Room ${title(id)} / Week ${view.week} / ${view.ids.length} artists</div>
        <h2>${host?'The listening room':editing?'Who would you back?':'The group’s picks'}</h2></div>
      <div class="short-actions">
        <span class="live-state ${remote?'online':''}" role="status">${state}</span>
        ${host?`<button class="primary" data-action="copy-room">${icon('share')} Invite group</button>`:
          view.panel&&!editing?`<button class="secondary" data-control="revise">Edit my scores</button>`:''}
      </div></div>
      ${Sessions.canStore()?'':'<p class="room-notice">Storage is unavailable. This browser will lose your seat on refresh.</p>'}
      ${state==='Waiting to sync'||state==='Reconnecting'?`<p class="room-notice">Connection interrupted. We’ll keep retrying. ${pending.size?'Your latest edits are waiting to be sent.':''}
        <button class="link" data-action="retry-room">Retry now</button></p>`:''}`
  }
  function matrix(entries){
    const guests=view.panel.guests
    const cell=n=>n===null?'<td>—</td>':`<td><span style="background:hsl(${Math.round(14+n*1.4)} 65% ${Math.round(94-n*.22)}%)">${display(n)}</span></td>`
    return `<section class="panel vote-sheet"><div class="between"><h2>Every scout’s scores</h2>
      <button class="link" data-action="group-csv">${icon('download',16)} Export CSV</button></div>
      <p class="hint">Each column is a browser. A dash means unscored. The group average includes every rating received for that artist, including zero. Host scores and AI forecasts stay separate.</p>
      <div class="scroll"><table aria-label="Group ratings"><thead><tr>
        <th scope="col">Artist</th><th scope="col">Host</th><th scope="col">Group</th><th scope="col">AI lift</th>
        ${guests.map((a,i)=>`<th scope="col">${alias(i+1)}${view.role===i+1?' (you)':''}<small>${a.filter(Panel.validScore).length} / ${a.length}</small></th>`).join('')}
        </tr></thead><tbody>${entries.slice().sort((a,b)=>(b.average??-1)-(a.average??-1)||a.id-b.id).map(r=>
          `<tr ${selected===r.id?'class="chosen"':''}><th scope="row"><button data-control="highlight" value="${r.id}">${label(r.id)}</button></th>
            ${cell(r.host)}${cell(r.average)}<td>${percent(r.ai)}</td>${r.raw.map(cell).join('')}</tr>`).join('')}</tbody></table></div></section>`
  }
  function agreement(ranks,middle){
    const match=Panel.overlap(ranks)
    if(match.size<2)return ''
    const option=(field,title)=>`<div><span>${middle} + ${title}</span>
      <strong>${match[field].length} / ${match.k} in common</strong>
      <small>${match[field].map(label).join(' · ')||'No shared picks yet'}</small></div>`
    return `<section class="panel same-picks"><div><h2>Shared favorites</h2>
      <small>Top ${match.k} among ${match.size} artists with all three scores.</small></div>
      ${option('host','Host')}${option('ai','AI')}</section>`
  }
  function board(){
    const {entries,ranks}=comparison(),guests=view.panel.guests
    const total=guests.length
    const count=entries.reduce((n,r)=>n+r.count,0)
    const done=guests.filter(a=>a.every(Panel.validScore)).length
    const first=entries.slice().sort((a,b)=>(b.average??-1)-(a.average??-1)||a.id-b.id)[0]
    const spread=entries.filter(r=>r.spread!==null).sort((a,b)=>b.spread-a.spread)[0]
    const row=entries.find(r=>r.id===selected)
    const middle=member?alias(member):'Group'
    const lead=arr=>arr.length?label(arr[0].id):'Unavailable'
    const pick=arr=>arr.length?arr[0].host+' / 100':'No host rating'
    const ai=ranks.ai[0]
    return `<section class="round live-board">
      <div class="room-band">
        <div><span class="eyebrow">${view.role===0?'Your host view':alias(view.role)+' · Your seat'}</span>
          <strong>${total} scout${total===1?'':'s'} · ${count} rating${count===1?'':'s'}</strong>
          <span>${total?done+' finished · '+(total-done)+' in progress':'Share the invitation to get the first ratings.'}</span></div>
        <div class="seat-wave" aria-label="Completion by scout">${Array.from({length:24},(_,i)=>{
          const votes=guests[i]?.filter(Panel.validScore).length||0
          return `<i title="${alias(i+1)} · ${votes} of ${entries.length}"><b style="height:${votes?Math.max(6,100*votes/entries.length):0}%"></b></i>`
        }).join('')}</div>
        <div><span class="eyebrow">Biggest split</span>
          ${spread?`<button class="link" data-control="highlight" value="${spread.id}">${label(spread.id)} ${icon('next',16)}</button>
            <span>${spread.spread} points from low to high</span>`:'<span>Waiting for two ratings on one artist.</span>'}</div>
      </div>
      <div class="metrics">
        ${metric('Host’s first pick',lead(ranks.host),pick(ranks.host))}
        ${metric('Group’s first pick',total?label(first.id):'Waiting',total?display(first.average)+' / 100 · '+first.count+' rated':'Guests only')}
        ${metric('AI’s first pick',lead(ranks.ai),ai?percent(ai.ai)+' chance of lift':'No eligible forecast')}</div>
      ${Festival.launcher(id,setup)}
      <div class="between compare-title"><div><h2>Compare the picks</h2><small>${Shortlist.methods[view.panel.method]} · AI predicts sustained eight-week growth.</small></div>
        ${select('member','Middle ranking',[[0,'Group average'],...guests.map((_,i)=>[i+1,alias(i+1)+(view.role===i+1?' (you)':'')])],member)}</div>
      ${Review.lanes(ranks,selected,entries.length,middle)}
      <div class="panel selected-review"><div class="artist-line">${Scout.sleeve(row.id)}
        <div><small>${row.count} of ${total} guests scored</small><h2>${label(row.id)}</h2></div></div>
        <div class="stat-strip"><span><small>Host</small><b>${display(row.host)}</b></span>
        <span><small>${middle}</small><b>${display(row.guest)}</b></span><span><small>AI lift</small><b>${percent(row.ai)}</b></span></div></div>
      ${agreement(ranks,middle)}
      ${total?matrix(entries):''}
      ${ranks.guest.length?Review.later({entries,ranks},view.week,replay,middle):''}
      </section>`
  }
  function render(){
    if(fatal)return `<section class="panel"><h2>Room unavailable</h2><p>${fatal}</p>
      <a class="link" href="#scout/shortlist">My shortlist ${icon('next')}</a></section>`
    if(!view)return `<section class="panel"><h2>Joining the listening room</h2><p role="status">${state}…</p>
        <button class="link" data-action="retry-room">Retry now</button></section>`
    const guest=`<p class="round-intro">${view.role?alias(view.role)+' · ':''}Scores are shared automatically with the host. Finish your list to see everyone’s picks${setup?' and build the festival lineup':''}. Keep using this browser to edit your scores.</p>`
    const session={entries:view.ids.map(id=>({id})),week:view.week}
    return `<section class="live-room">${header()}
      ${editing?guest+Review.grade(session,ratings(),cursor,state):view.panel?board():'<div class="panel" role="status">Saving your last scores…</div>'}
      <div class="room-bottom"><small>Expires ${when(view.until)} · 24 guest seats · Only the host can delete this room.</small>
        <div class="short-actions"><a class="link" href="#scout/shortlist">My shortlist ${icon('next',16)}</a>
          ${view.role===0?'<button class="link" data-action="end-room">Delete room</button>':''}</div></div></section>`
  }
  function set(k,v){
    previewing=false
    if(k==='highlight')selected=Number(v)
    if(k==='member'){member=Number(v);replay=false}
    if(k==='replay')replay=!replay
    if(k==='revise'){editing=true;replay=false}
    if(k==='slot')cursor=Number(v)
    if(k==='guest')connection.rate(cursor,+v)
    if(k==='advance'){
      const marks=ratings()
      if(marks[cursor]===null){marks[cursor]=50;connection.rate(cursor,50)}
      const next=marks.findIndex((x,i)=>i>cursor&&x===null)
      cursor=next<0?marks.indexOf(null):next
      if(cursor<0){cursor=0;editing=false}
    }
  }
  function action(k){
    if(k==='retry-room')connection?.refresh()
    if(k==='copy-room')invitation()
    if(k==='group-csv'){
      const {entries}=comparison()
      const rows=entries.map(r=>[view.week,model.artists[r.id].id,label(r.id),r.host,r.average,r.count,r.ai,...r.raw].join(','))
      download('group-W'+view.week+'.csv',['week,id,artist,host,group_mean,ratings,ai_probability,'+view.panel.guests.map((_,i)=>alias(i+1)).join(','),...rows].join('\n')+'\n','text/csv')
    }
    if(k==='end-room'&&view?.role===0){
      show('Delete this room?',`<p>Everyone loses access and all room scores are deleted. Your private shortlist stays saved.</p>
        <div class="short-actions room-choices"><button class="secondary" data-action="close">Cancel</button>
        <button class="primary" data-remove>Delete for everyone</button></div><p role="status"></p>`)
      const remove=$('[data-remove]'),status=$('dialog [role=status]')
      remove.onclick=async()=>{
        remove.disabled=true
        try{await connection.remove();if(remove.isConnected)dialog.close()}
        catch{status.textContent='Couldn’t confirm deletion. Please try again.';remove.disabled=false}
      }
    }
  }
  const method=()=>`<h3>One invitation, many independent ratings</h3><p>The host’s week, scoring snapshot and model settings stay fixed. The group ranks artists by the unrounded average of guest ratings received so far. A guest revising a score replaces that one cell. Missing values don’t count. Equal scores share a rank, then artist IDs settle ties for the replay.</p>
    <p>Each browser has a separate edit key. Another browser looks like a new scout. The host sees scores as they arrive. Guests see the group once they finish scoring. Anyone with the link can join. A room expires seven days after creation.</p>`
  return {open,leave,render,set,action,method,link,start,recent,available,invitation,forecastFor,preview:()=>{previewing=true}}
})()
