const Deal=(()=>{
  const defaults=()=>({artist:data.scout.featured,advance:24000,marketing:10000,share:35,fee:12,
    growth:5,volatility:32,term:36,page:0,path:0})
  let s=defaults()
  const pct=n=>n+'%'
  const cash=n=>money(n/100)
  function base(){
    const starting=data.scout.artists[s.artist].receipts
    const gross=Array.from({length:s.term},(_,i)=>Math.round(starting*100*(1+s.growth/100)**((i+1)/12)))
    return Music.settle(gross,s)
  }
  function outcomes(a,paths){
    const sample=paths.cases[s.path]
    const chosen=Music.paths(a.receipts,s,s.path+1)[s.path]
    const ledger=Music.settle(chosen,s)
    const categories=['Recouped · label profitable','Balance left · label profitable','Label loss']
    const colors=['#277555','#e79e32','#ba422a']
    const group=c=>c.label<0?2:c.recouped===null?1:0
    const count=colors.map((_,i)=>paths.cases.filter(c=>group(c)===i).length)
    return `<section class="panel"><div class="between"><h2>400 possible deals</h2>
      <button class="link" data-control="path" value="${(s.path+1)%400}">Next scenario ${icon('next')}</button></div>
      <p class="hint">Each tile represents one simulated path. Pick a tile to see how income and the outstanding advance changed. Try adjusting the split above to follow the same path.</p>
      <div class="twins deal-grid"><div>
      <div class="outcomes">${paths.cases.map((c,i)=>`<button data-control="path" value="${i}" tabindex="${i===s.path?0:-1}" aria-label="Path ${i+1} · ${categories[group(c)]}"
        aria-pressed="${i===s.path}" style="background:${colors[group(c)]}"></button>`).join('')}</div>
      ${key(categories.map((t,i)=>[colors[i],count[i]+' '+t]))}</div>
      <div><h3>Path ${s.path+1} · ${sample.recouped===null?'Unrecouped':sample.recouped?'Recouped in month '+sample.recouped:'No advance'}</h3>
      ${key([['#734ca3','Monthly receipts'],['#c05528','Unrecouped balance']])}
      ${plot(['gross','balance'].map((k,i)=>({ys:ledger.months.map(m=>Math.round(m[k]/100)),color:i?'#c05528':'#734ca3'})),
        ledger.months.map((m,i)=>i===0||m.month%(s.term/6)===0?m.month:''),{label:'Selected simulated path in dollars',unit:'$'})}
      <small>Artist cash ${cash(sample.artist)} · Label cash ${cash(sample.label)} · Unrecouped ${cash(sample.balance)}</small></div></div>
      </section>`
  }
  function results(){
    const ledger=base(), a=data.scout.artists[s.artist]
    const paths=Music.scenarios(a.receipts,s)
    const toMonths=n=>n?'Month '+n:n===0?'No advance':'Beyond term'
    const lower=Math.min(s.advance,paths.limit)
    const offer=Music.scenarios(a.receipts,{...s,advance:lower})
    const page=Math.min(s.page,s.term/12-1)
    return `<div class="metrics">
      ${metric('Base recoupment',toMonths(ledger.recouped),`${cash(ledger.balance)} unrecovered at expiry`)}
      ${metric('Recoupment rate',percent(paths.recoup),'400 simulated receipt paths')}
      ${metric('Label loss rate',percent(paths.loss),'After advance and marketing')}
      </div>
      <div class="twins"><section class="panel">
        <h2>Chance of recoupment</h2><p class="hint">Share of simulated paths fully recouped by month.</p>
        ${plot([{ys:paths.months.map(p=>Math.round(p*1000)/10),color:'#285fb8'}],
          paths.months.map((_,i)=>i===0||(i+1)%(s.term/6)===0?i+1:''),
          {rate:true,label:'Cumulative percentage of paths recouping the advance'})}
        <p class="hint">An advance up to <b>${money(paths.limit)}</b> clears in at least 80% of these paths. The marketing spend is borne by the label.</p>
      </section>
      <section class="panel"><h2>Stress test</h2><p class="hint">Total cash by expiry across the same paths.</p>
        ${table(['Recipient','P10','Median','P90'],['artist','label'].map(k=>`<tr><td>${k==='artist'?'Artist':'Label'}</td>
          ${paths[k].map(n=>`<td>${cash(n)}</td>`).join('')}</tr>`),'Cash distribution')}
        <h3>Counteroffer</h3>
        <p class="hint">${lower<s.advance?`At ${money(lower)}, recoupment reaches ${percent(offer.recoup)}. Median artist cash is ${cash(offer.artist[1])}.`:
          'The current advance already meets the simulated 80% target.'}</p>
        <button data-control="advance" class="secondary" value="${Math.floor(lower/500)*500}" ${lower===s.advance?'disabled':''}>Try ${money(Math.floor(lower/500)*500)} advance</button>
      </section></div>
      ${outcomes(a,paths)}
      <section class="panel"><div class="between"><h2>Base case · monthly waterfall</h2>
        <button class="plain" data-action="deal-csv">${icon('download')} CSV</button></div>
        <p class="hint">Starts from ${money(a.receipts)} per month in invented receipts. After the fee, the artist earns ${s.share}%. That share repays the advance before any new cash is paid.</p>
        <div class="metrics">
          ${metric('Net receipts',cash(ledger.net),`${s.term} months after fees`)}
          ${metric('Artist cash',cash(ledger.artist),'Includes the advance')}
          ${metric('Label cash',cash(ledger.label),'After marketing and artist cash')}
        </div>
        ${table(['Month','Receipts','Earned','Applied','Paid','Balance'],ledger.months.slice(page*12,page*12+12).map(m=>
          `<tr><td>${m.month}</td><td>${cents(m.gross)}</td><td>${cents(m.earned)}</td>
          <td>${cents(m.applied)}</td><td>${cents(m.paid)}</td><td>${cents(m.balance)}</td></tr>`),'Artist recoupment balance')}
        ${pager(page,s.term/12)}
      </section>`
  }
  function render(){
    return `<div class="toolbar"><h2>Recording offer</h2>${artistSelect(s.artist)}</div>
      <section class="panel controls">
        <div class="between">${segments('term',[12,24,36,48,60].map(n=>[n,n+' mo']),s.term,'Term in months')}
          <span class="hint">Opening monthly receipts · ${money(data.scout.artists[s.artist].receipts)}</span></div>
        <div class="weights">
          ${slider('advance','Advance',s.advance,0,80000,500,money)}
          ${slider('marketing','Marketing',s.marketing,0,40000,500,money)}
          ${slider('share','Artist share',s.share,10,90,1,pct)}
          ${slider('fee','Distribution fee',s.fee,0,30,1,pct)}
          ${slider('growth','Annual growth',s.growth,-45,45,1,pct)}
          ${slider('volatility','Annual volatility',s.volatility,0,90,1,pct)}
        </div>
      </section>
      <div data-live="waterfall">${results()}</div>
      <div class="jump-links">${artistLinks(s.artist,['fans','tour'])}</div>`
  }
  function action(k){
    if(k!=='deal-csv')return
    const rows=base().months
    download('offer-'+data.scout.artists[s.artist].id+'.csv',
      [Object.keys(rows[0]).map(k=>k==='month'?k:k+'_cents').join(','),
        ...rows.map(r=>Object.values(r).join(','))].join('\n')+'\n','text/csv')
  }
  function method(){
    return `<h3>Separate recoupment from profitability</h3>
      <p>The artist keeps the advance. Each month, rounded fees come off gross receipts and the artist’s share reduces the unrecouped balance. The label pays marketing separately. At expiry any unpaid balance is written off in this model.</p>
      <p>Four hundred scenarios use monthly lognormal growth with an annual drift and volatility. Each offer sees identical shocks. The 80% limit is the largest whole-dollar advance recouped on at least 320 paths.</p>
      <p>Amounts are undiscounted. This invented structure omits taxes, guarantees, other releases and any cash flows beyond the term. The opening receipts are generated independently from listener counts.</p>
      <code>web/music.js · settle / scenarios</code>`
  }
  return {render,method,action,set:(k,v)=>{s[k]=+v;if(k==='term')s.page=0},reset:()=>{s=defaults()},focus:artist=>{s={...defaults(),artist}}}
})()
