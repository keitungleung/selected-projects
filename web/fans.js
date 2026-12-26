const Fans=(()=>{
  const model=data.fans
  const defaults=()=>({artist:data.scout.featured,channel:-1,zone:-1,step:3,budget:5000,value:12})
  let s=defaults()
  const pp=n=>(n>=0?'+':'')+(n*100).toFixed(1)+' pp'
  const stepNames=['Start','Week 1','Week 2','Week 4']
  function filter() {
    return model.panels[s.artist].filter(b=>(s.channel===-1||b[0]===s.channel)&&(s.zone===-1||b[1]===s.zone))
  }
  function economics(blocks,r) {
    const unit=blocks.reduce((n,b)=>n+model.costs[b[0]]*(b[2]+b[6]),0)/100/r.total
    const volume=Math.floor(s.budget/unit), added=volume*r.delta
    return `<div class="metrics">
      ${metric('Invites',num(volume),cents(Math.round(unit*100))+' blended cost')}
      ${metric('Added returners',num(Math.round(added)),`${num(Math.round(r.low*volume))} to ${num(Math.round(r.high*volume))} · 95% range`)}
      ${metric('Incremental margin',money(added*s.value-s.budget),`${money(r.low*volume*s.value-s.budget)} at lower bound`)}
    </div><p class="hint">The scenario holds the observed market mix and response fixed. ${r.delta>0?
      `Break-even value per incremental returner is ${cents(Math.round(100*unit/r.delta))}.`:'Nonpositive lift gives no positive break-even value.'}
      ${r.low<=0?'The lower bound includes a loss of returners.':''}</p>`
  }
  function heatmap(){
    const cells=model.panels[s.artist]
    const tile=(channel,market)=>{
      const block=cells.find(r=>r[0]===channel && r[1]===market)
      const lift=Music.lift([block],s.step)
      const tone=lift.delta>0?'52,151,105':'216,97,59'
      return `<button data-control="cell" value="${channel},${market}" aria-pressed="${s.channel===channel&&s.zone===market}"
        aria-label="${model.channels[channel]} in ${model.markets[market]} · ${pp(lift.delta)}"
        style="background:rgba(${tone},${Math.min(.64,.1+Math.abs(lift.delta)*5)})">
        ${pp(lift.delta)}${lift.low<=0&&lift.high>=0?' *':''}</button>`
    }
    return `<section class="panel"><div class="between"><h2>Where did invitations work?</h2>
      <button class="link" data-control="cell" value="-1,-1">All audiences</button></div>
      <p class="hint">Select a market and channel to use that audience in the campaign. An asterisk marks a 95% interval that includes zero.</p>
      <div class="heatmap"><span>${stepNames[s.step]}</span>${model.markets.map(n=>`<b>${n}</b>`).join('')}
      ${model.channels.map((n,i)=>`<b>${n}</b>${model.markets.map((_,j)=>tile(i,j)).join('')}`).join('')}</div></section>`
  }
  function render() {
    const blocks=filter(),r=Music.lift(blocks,s.step)
    const rates=[1,2,3].map(w=>Music.lift(blocks,w).rates)
    const sizes=b=>b[2]+b[6]
    const roster=data.scout.artists[s.artist]
    const options=names=>[[-1,'All'],...names.map((label,j)=>[j,label])]
    return `<div class="toolbar"><h2>Campaign experiment</h2>
      ${segments('step',stepNames.slice(1).map((v,i)=>[i+1,v]),s.step,'Retention milestone')}</div>
    <section class="panel controls"><div class="filters">${artistSelect(s.artist)}
      ${select('channel','Channel',options(model.channels),s.channel)}
      ${select('zone','Market',options(model.markets),s.zone)}</div></section>
    <div class="metrics">
      ${metric('Assigned listeners',num(r.total),`${num(r.counts[1])} invited · ${num(r.counts[0])} control`)}
      ${metric('Raw difference',pp(r.naive),'Different audience mixes')}
      ${metric('Adjusted lift',pp(r.delta),`95% interval · ${pp(r.low)} to ${pp(r.high)}`)}
    </div>
    <div class="twins">
      <section class="panel"><h2>${roster.name}</h2>
        ${key([['#185f4e','Invited'],['#a488d3','Control']])}
        ${plot([1,0].map(i=>({color:i?'#185f4e':'#a488d3',ys:[100,...rates.map(x=>Math.round(1000*x[i])/10)]})),
          stepNames,{rate:true,label:'Retention in percent at each milestone for both groups'})}
        <p class="hint">${stepNames[s.step]} retention · ${percent(r.rates[1])} invited, ${percent(r.rates[0])} control. Both rates use the same eligible audience mix.</p>
      </section>
      <section class="panel"><h2>Where did the difference come from?</h2>
        <p>Home-market listeners return more often and received fewer invitations. Comparing totals gives these groups different influence.</p>
        <div class="lift-bars">${['Raw difference','Adjusted lift'].map((label,i)=>{
          const v=i?r.delta:r.naive
          return `<div><div class="between"><b>${label}</b><span>${pp(v)}</span></div>
            <div class="diverging"><i style="width:${Math.min(50,Math.abs(v)*140)}%;${v<0?'right':'left'}:50%;background:${v<0?'#c95230':'#185f4e'}"></i></div></div>`
        }).join('')}</div>
        <p class="hint">${r.low<=0&&r.high>=0?'The interval crosses zero. This slice cannot establish a direction.':
          r.low>0?'The estimated interval stays above zero.':'The estimated interval stays below zero.'} Filtered comparisons are exploratory.</p>
      </section>
    </div>
    ${heatmap()}
    <section class="panel"><h2>Repeat the campaign</h2><div class="slider-pair">
      ${slider('budget','Invitation budget',s.budget,500,20000,250,money)}
      ${slider('value','Value per returner',s.value,1,50,1,money)}</div>
      <div data-live="campaign">${economics(blocks,r)}</div></section>
    <section class="panel"><div class="between"><h2>Assignment audit</h2>
      <button class="plain" data-action="fans-csv">${icon('download')} CSV</button></div>
      ${table(['Channel','Market','Weight','Control','Invited','Lift'],blocks.map(b=>{
        const row=Music.lift([b],s.step)
        return `<tr><td>${model.channels[b[0]]}</td><td>${model.markets[b[1]]}</td><td>${percent(sizes(b)/r.total)}</td>
          <td>${b[2+s.step]} / ${b[2]}</td><td>${b[6+s.step]} / ${b[6]}</td><td>${pp(row.delta)}</td></tr>`
      }),'Retained listeners over assigned listeners')}</section>
    <div class="jump-links">${artistLinks(s.artist,['tour','deal'])}</div>`
  }
  function action(k){
    if(k!=='fans-csv')return
    const rows=filter().map(([channel,zone,...counts])=>[model.channels[channel],model.markets[zone],...counts].join(','))
    download('retention-'+data.scout.artists[s.artist].id+'.csv',
      ['channel,market,control,w1,w2,w4,invited,invite_w1,invite_w2,invite_w4',...rows].join('\n')+'\n','text/csv')
  }
  function method(){
    return `<h3>Compare like audiences</h3>
      <p>The simulation assigns invitations inside twelve market and channel groups. Home markets have higher baseline loyalty and lower invitation rates. A common weighted mix for both arms removes that imbalance.</p>
      <p>Each block contributes its share of assigned listeners times its rate difference. The approximate interval combines independent binomial variances. Repeated filtering increases the chance of a surprising result.</p>
      <p>Later retention is nested within earlier retention. The cost scenario extrapolates the measured rate without modeling saturation.</p><code>fieldwork/fans.py · web/music.js</code>`
  }
  return {render,method,action,set:(k,v)=>{if(k==='cell')[s.channel,s.zone]=v.split(',').map(Number);else s[k]=+v},reset:()=>{s=defaults()},focus:artist=>{s={...defaults(),artist}}}
})()
