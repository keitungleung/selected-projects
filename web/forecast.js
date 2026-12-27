const Forecast=(()=>{
  const model=data.scout, artists=model.artists
  const defaults=()=>({week:36,artist:model.featured,epochs:60,seed:41,panel:'Predict',threshold:35,
    method:'blend',guess:50,reveal:false,changes:{}})
  let s={...defaults(),...Sessions.training()}, cache
  const methods={net:'Neural net',peers:'15 neighbors',blend:'Equal blend',base:'Training rate'}
  const signed=x=>(x>=0?'+':'')+(x*100).toFixed(1)+' pp'
  const fmt=(i,x)=>[x+'%',x+'%',(x/10).toFixed(1)+'%',(x/100).toFixed(2),x+'%',x+'/11',num(Math.round(10**x)),x][i]
  const options=(names)=>names.map(k=>[k,k])
  // Both workspaces use the same fitted run and the same original observations.
  // What-if edits and revealed labels stay local to the prediction exercise.
  function experiment(week=s.week) {
    if(week===model.weeks[0])return null
    const key=[week,s.epochs,s.seed].join('-')
    if(cache?.key!==key){
      const fitted=Learning.fit(model,week,s.epochs,s.seed)
      cache={key,epochs:s.epochs,seed:s.seed,...fitted,byId:new Map(fitted.rows.map(r=>[r.artist,r]))}
    }
    return cache
  }
  function chosen() {
    const rows=experiment().rows
    return rows.find(r=>r.artist===s.artist) || rows[0]
  }
  function settings(r){
    return r.x.map((x,i)=>s.changes[i]??x)
  }
  function diagram(m,e) {
    const ink=v=>v<0?'#ffaa78':'#a6f0c2'
    const y=i=>42+38*i
    const edge=(a,b,c,d,v,j)=>`<path d="M${a} ${b}C${a+65} ${b} ${c-65} ${d} ${c} ${d}"
        fill="none" stroke="${ink(v)}" opacity="${.14+Math.min(.8,Math.abs(v)*.74)}"
        stroke-width="${1+Math.min(4,Math.abs(v)*3)}" ${Math.abs(v)>.25?`class="current" style="animation-delay:-${j*.31}s"`:''}/>`
    return `<svg class="network" viewBox="0 0 530 350" role="img" aria-label="Fitted neural network. ${percent(e.net)} probability. Edge widths show the strength of each weighted signal.">
      <g font-size="12" fill="#d6ddca" font-family="monospace">
        <text x="14" y="16">INPUTS</text><text x="255" y="16">HIDDEN</text><text x="419" y="16">FORECAST</text>
      </g>
      ${m.w.map((w,j)=>w.map((v,i)=>edge(136,y(i),279,y(j),v*e.z[i],j+i)).join('')).join('')}
      ${m.v.map((v,i)=>edge(279,y(i),451,175,v*e.h[i],i)).join('')}
      ${e.z.map((v,i)=>`<text x="14" y="${y(i)+5}" fill="#ffffed" font-size="15">${Learning.names[i]}</text>
        <circle cx="136" cy="${y(i)}" r="${5+Math.abs(v)*2}" fill="${ink(v)}"/>`).join('')}
      ${e.h.map((v,i)=>`<circle cx="279" cy="${y(i)}" r="12" stroke="${ink(v)}" fill="#16251d"/>
        <circle cx="279" cy="${y(i)}" r="${2+Math.abs(v)*8}" fill="${ink(v)}"><title>Unit ${i+1} · ${v.toFixed(3)}</title></circle>`).join('')}
      <circle cx="451" cy="175" r="53" fill="#18251f" stroke="#617568" stroke-width="6"/>
      <circle cx="451" cy="175" r="53" fill="none" stroke="#d1f55d" stroke-width="6"
        pathLength="100" stroke-dasharray="${e.net*100} 100" transform="rotate(-90 451 175)"/>
      <text x="451" y="183" text-anchor="middle" font-size="24" fill="white">${percent(e.net)}</text>
    </svg>`
  }
  function network(r,m){
    const x=settings(r), e=Learning.explain(m,x), p=m.predict(x)
    return `<div class="neural">
        <div class="between"><h2>${artists[r.artist].name}</h2><span class="eyebrow">${Object.keys(s.changes).length?'What if':'Observed'} · W${s.week}</span></div>
        ${diagram(m,e)}
        <small>Green signals add to the next unit. Orange signals subtract. Thicker lines carry more weight.</small>
      </div>
      <div class="metrics">${metric('Neural net',percent(p.net),signed(p.net-r.net)+' vs. original')}
        ${metric('15 neighbors',percent(p.peers),'Prior artists with lift')}
        ${metric('Equal blend',percent(p.blend),'Mean of both forecasts')}</div>`
  }
  function effects(r,m){
    const e=Learning.explain(m,settings(r))
    const max=Math.max(.01,...e.effects.map(Math.abs))
    return `<div class="between"><h2>What moved the network?</h2>${tag(percent(e.reference)+' → '+percent(e.net))}</div>
      <p class="hint">Start at the training average for every input. Test all 256 combinations to share the difference across eight features. This explains the model’s response. Causality remains untested.</p>
      <div class="attribution">${e.effects.map((v,i)=>[i,v]).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1]))
        .map(([i,v])=>`<div><span>${Learning.names[i]}</span><div class="diverging">
        <i style="width:${49*Math.abs(v)/max}%;${v<0?'right':'left'}:50%;background:${v<0?'#b84624':'#237456'}"></i>
        </div><b>${signed(v)}</b></div>`).join('')}</div>`
  }
  function predict(r,m) {
    const x=settings(r)
    const near=m.neighbors(m.standard(x))
    return `<div class="twins ai-room">
      <div data-live="network">${network(r,m)}</div>
      <section class="panel">
        <div class="between"><h2>Rehearse a change</h2><button class="link" data-control="restore">Restore inputs</button></div>
        <p class="hint">Can this artist beat their recent median by 20% and 1,000 listeners in five of the next eight weeks? Try changing the inputs. Results use the original profile.</p>
        ${[[0,'Audience growth',-80,180],[1,'Repeat fans',0,100],[2,'Save rate',0,200],[5,'Rising weeks',0,11]]
          .map(([i,label,lo,hi])=>slider('input'+i,label,x[i],Math.min(lo,r.x[i]),Math.max(hi,r.x[i]),1,n=>fmt(i,n))).join('')}
        <div class="training-note">
          <div class="between"><b>Training loss</b><small>${m.loss[0].toFixed(3)} → ${m.loss.at(-1).toFixed(3)}</small></div>
          ${lossChart(m.loss)}
          <small>${m.train.length} historical cases · fold ${m.fold+1} of 5 · seed ${s.seed}. This artist is held out of every training week for this fold.</small>
        </div>
      </section></div>
      <section class="panel forecast-guess"><div class="between"><h2>Beat the model</h2>${tag('Original inputs · W'+s.week)}</div>
        <p>The blend gave ${artists[r.artist].name} a ${percent(r.blend)} chance. What probability would you give them?</p>
        ${s.reveal?outcome(r):`${slider('guess','Your forecast',s.guess,0,100,1,n=>n+'%')}
          <button class="primary" data-control="unlock" value="1">Lock and reveal ${icon('next')}</button>`}
      </section>
      <div class="twins"><section class="panel" data-live="effects">${effects(r,m)}</section>
        <section class="panel" data-live="peers">${peers(near)}</section></div>`
  }
  function peers(near){
    return `<div class="between"><h2>Closest precedents</h2>${tag(near.filter(r=>r.y).length+' of '+near.length+' hit')}</div>
      <p class="hint">Each artist gets one vote, even if several weeks look alike. Inspect the five closest historical profiles.</p>
      ${table(['Artist','Week','Distance','Result'],near.slice(0,5).map(r=>`<tr><td><a class="link" href="#scout/${artists[r.artist].id}/${r.week}">${artists[r.artist].name} ↗</a></td>
        <td>W${r.week}</td><td>${Math.sqrt(r.d).toFixed(2)}</td><td>${r.y?'Lift':'Miss'}</td></tr>`),'Nearest prior artists')}`
  }
  function lossChart(loss){
    const max=Math.max(...loss),min=Math.min(...loss)
    const pts=loss.map((v,i)=>`${3+i*414/(loss.length-1)},${5+50*(max-v)/Math.max(.001,max-min)}`).join(' ')
    return `<svg class="loss" viewBox="0 0 420 62" aria-label="Training cross-entropy by epoch" role="img">
      <polygon points="3,60 ${pts} 417,60" fill="#d7edcd"/><polyline class="draw" pathLength="1" points="${pts}" fill="none" stroke="#28674e" stroke-width="2.6"/></svg>`
  }
  function outcome(r){
    const a=artists[r.artist]
    const hit=model.frames[model.weeks.indexOf(s.week)].find(x=>x.artist===r.artist).hit
    const points=a.weekly.slice(s.week-4,s.week+8)
    const err=v=>(v-Number(hit))**2
    return `<h3>${hit===null?'Incomplete follow-up':hit?'Sustained lift':'Missed the target'}</h3>
      ${plot([{ys:points,color:'#265a46'}],points.map((_,i)=>s.week-3+i),{label:'Weekly listeners before and after forecast',cutoff:4,height:170})}
      <p>${hit===null?'No score for a missing week.':`Your squared error at ${s.guess}% was <b>${err(s.guess/100).toFixed(3)}</b>. The blend scored <b>${err(r.blend).toFixed(3)}</b>. Lower is better. One forecast tells only part of the story.`}</p>
      <button class="link" data-control="panel" value="Evaluate">See the whole test set ${icon('next')}</button>`
  }
  function scorecard(){
    const run=experiment(), stats=Object.fromEntries(Object.keys(methods).map(k=>[k,Learning.evaluate(model,run,s.week,k,s.threshold/100)]))
    const q=stats[s.method]
    const delta=q.brier-stats.base.brier
    return `<div class="metrics">
      ${metric('Brier score',q.brier.toFixed(3),s.method==='base'?'Reference forecast':Math.abs(delta).toFixed(3)+(delta<=0?' below':' above')+' baseline · lower is better')}
      ${metric('Picked',q.picked,q.hits+' hits · '+(q.picked-q.hits)+' false alarms')}
      ${metric('Missed lifts',q.missed,q.rows.length+' scored · '+(run.rows.length-q.rows.length)+' incomplete')}</div>
      <div class="twins"><section class="panel"><h2>Which model held up?</h2>
      ${table(['Model','Brier ↓','Hits','Picks'],Object.entries(stats).map(([k,a])=>`<tr><td><button class="link" data-control="method" value="${k}">${k===s.method?'● ':''}${methods[k]}</button></td><td>${a.brier.toFixed(3)}</td><td>${a.hits}</td><td>${a.picked}</td></tr>`),'Model comparison')}
      <p class="hint">The Brier score averages squared probability errors across complete cases. A different threshold changes the decision, while the underlying probabilities stay fixed.</p></section>
      <section class="panel"><h2>Did the odds line up?</h2>
      ${key([['#225f4c','Mean forecast'],['#a6502d','Actual hit rate']])}
      ${q.bins.map(({n,p,y},i)=>`<div class="cal-bin"><span>${i*20}–${(i+1)*20}% · ${n}</span>
        <div>${n?`<i style="width:${100*p}%"></i><i style="width:${100*y}%"></i>`:''}</div><span>${percent(p)} / ${percent(y)}</span></div>`).join('')}
        <p class="hint">Small groups are noisy. Empty groups have no observed rate.</p></section></div>
      <section class="panel"><h2>Biggest disagreements</h2>
        <p class="hint">Cases where the neural network and neighbors disagree most. Choose an artist to inspect the evidence.</p>
        ${table(['Artist','Network','Neighbors','Blend','Observed'],[...q.rows].sort((a,b)=>Math.abs(b.net-b.peers)-Math.abs(a.net-a.peers)).slice(0,8).map(r=>`<tr><td><button class="link" data-control="case" value="${r.artist}">${artists[r.artist].name} ↗</button></td>
          <td>${percent(r.net)}</td><td>${percent(r.peers)}</td><td>${percent(r.blend)}</td><td>${r.y?'Lift':'Miss'}</td></tr>`),'Prediction disagreements')}
      </section>`
  }
function render(){
    const run=experiment(), r=chosen(), m=run.models[r.fold]
    const choices=run.rows.map(x=>[x.artist,artists[x.artist].name]).sort((a,b)=>a[1].localeCompare(b[1]))
    return `${Scout.has(r.artist)?`<div class="return-list"><a href="#scout/shortlist" class="link">${icon('back')} Back to my shortlist</a></div>`:''}
      <div class="toolbar"><h2>Train in your browser</h2>
      ${segments('panel',options(['Predict','Evaluate']),s.panel,'Model view')}</div>
      <section class="panel controls">
        <div class="filters">
          ${select('week','Forecast at',model.weeks.slice(1).map(w=>[w,'Week '+w]),s.week)}
          ${s.panel==='Predict'?select('artist','Eligible artist',choices,r.artist):
            select('method','Decision rule',Object.entries(methods),s.method)}
          ${select('epochs','Training passes',[5,20,60,160].map(n=>[n,n+' epochs']),s.epochs)}
          <button class="secondary" data-control="retrain">${icon('reset')} New seed</button>
          ${s.panel==='Evaluate'?`<button class="secondary" data-action="forecast-csv">${icon('download')} All forecasts</button>`:''}
        </div>
        ${s.panel==='Evaluate'?slider('threshold','Review at or above',s.threshold,0,100,5,n=>n+'%'):''}
      </section>
      ${s.panel==='Predict'?predict(r,m):`<div data-live="checks">${scorecard()}</div>`}
      <div class="jump-links"><a class="link" href="#scout/${artists[r.artist].id}/${s.week}">Open ${artists[r.artist].name} in A&amp;R ${icon('next')}</a>
        <span class="hint">Fictional profiles · Each training outcome was known by week ${s.week}.</span></div>`
  }
  function focus(artist,week=36){
    s={...defaults(),week,artist,seed:s.seed,epochs:s.epochs}
  }
  function set(k,v){
    if(k.startsWith('input')){s.changes[+k.slice(5)]=+v;return}
    if(k==='restore'){s.changes={};return}
    if(k==='unlock'){s.reveal=true;return}
    if(k==='case'){s.artist=+v;s.panel='Predict'}
    else if(k==='retrain')s.seed=(s.seed+1)>>>0
    else s[k]=['method','panel'].includes(k)?v:+v
    if(k==='retrain'||k==='epochs')Sessions.saveTraining(s)
    if(['artist','case','week','retrain','epochs'].includes(k)){
      s.reveal=false;s.changes={};s.guess=50
      if(k==='week')s.artist=chosen().artist
    }
  }
  function action(name){
    if(name!=='forecast-csv')return
    const outcomes=new Map(model.frames[model.weeks.indexOf(s.week)].map(r=>[r.artist,r.hit]))
    const lines=experiment().rows.map(r=>[r.week,artists[r.artist].id,r.fold+1,s.seed,s.epochs,r.net,r.peers,r.blend,r.base,outcomes.get(r.artist)??''].join(','))
    download('forecasts-W'+s.week+'.csv',['week,artist_id,fold,seed,epochs,neural,neighbors,blend,training_rate,observed',...lines].join('\n')+'\n','text/csv')
  }
  function method(){
    return `<h3>Freeze the decision before scoring it</h3>
      <p>At weeks 20, 28 and 36, predict whether five of eight later weeks beat the prior four-week median by at least 20% and 1,000 listeners. Only eligible artists with complete input histories enter. Unobserved outcomes receive no grade.</p>
      <p>Assign artists to five folds by index. For each fold train only on other artists at earlier checkpoints with resolved outcomes. Center and scale eight inputs using that training pool, then clip at ±3 standard deviations.</p>
      <p>Fit eight tanh hidden units and a sigmoid output by full-batch backpropagation. The second forecast uses the 15 nearest distinct prior artists in standardized Euclidean space. Average them equally. Each training fold’s hit rate supplies a baseline.</p>
      <p>Explanations average marginal changes across all feature orders against the training mean. Changing features can create implausible combinations. Evaluation always uses the original profiles. Repeated tests are exploratory. These results describe the simulator only.</p>
      <code>web/learning.js · web/forecast.js</code>`
  }
  const link=()=>`forecast/${artists[chosen().artist].id}/${s.week}`
  function restoreFit({seed,epochs}){
    s={...defaults(),seed,epochs}
    Sessions.saveTraining(s)
  }
  return {render,set,action,method,focus,link,experiment,restoreFit,reset:()=>{s=defaults();Sessions.saveTraining(s)}}
})()
