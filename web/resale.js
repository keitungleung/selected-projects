const Resale = (() => {
  const model = data.resale
  const ev = model.evaluation
  const defaults = () => ({ lot:0, repairs:3600, freight:2250, reserve:15, conservative:0, tab:'matches' })
  let s = defaults()

  function waterfall(lot, bid) {
    if (!bid) return `<div class="empty"><h3>Estimate withheld</h3>
      <p>Only ${lot.matches.length} qualifying sales. This model needs ${model.min_matches} distinct machines. A basis and a ceiling would both be misleading.</p></div>`
    const items = [
      ['Valuation basis',bid.basis,'#1b1d1a'], ['Margin reserve',-bid.holdback,'#aebbd5'],
      ['Freight',-s.freight,'#aebbd5'], ['Repairs',-s.repairs,'#aebbd5'], ['Bid ceiling',bid.cap,'#3865db']
    ]
    let left = bid.basis
    return `<div class="waterfall">${items.map(([label, v, color],i) => {
      if (i > 0 && v < 0) left = Math.max(0,left+v)
      const offset = v < 0 ? 100 * left / bid.basis : 0
      return `<div><span>${label}</span><div><i style="background:${color};margin-left:${offset}%;width:${100*Math.abs(v)/bid.basis}%"></i></div><b>${money(v)}</b></div>`
    }).join('')}</div><p class="hint">${bid.room >= 0 ? `The asking price is within the ceiling by ${money(bid.room)}.` :
      `The asking price exceeds the ceiling by ${money(-bid.room)}.`} Costs affect the ceiling only.</p>`
  }

  function limits(lot){
    if(lot.estimate===null)return ''
    return `<div class="between"><h2>Which repair bill breaks the bid?</h2>${tag('Asking '+money(lot.ask))}</div>
      <p class="hint">Hold freight and the valuation basis fixed. Select a repair and margin scenario to apply both. Green shows room above the asking price.</p>
      <div class="heatmap"><span>Repairs</span>${[5,15,25,35].map(n=>`<b>${n}%</b>`).join('')}
      ${[0,3000,6000,12000].map(repairs=>`<b>${money(repairs)}</b>${[5,15,25,35].map(reserve=>{
        const bid=Engine.bid(lot,{...s,repairs,reserve})
        return `<button data-control="limits" value="${repairs},${reserve}" aria-pressed="${s.repairs===repairs&&s.reserve===reserve}"
          class="${bid.room>=0?'good':'warn'}">${money(bid.room)}</button>`
      }).join('')}`).join('')}</div>`
  }

  function detail(lot) {
    if (s.tab === 'exclusions') return `<p class="hint">One reason per excluded sale, in processing order. The final ${lot.matches.length} matches plus these exclusions account for all ${num(model.sales)} sales.</p>
      <div class="audit-grid">${Object.entries(lot.excluded).map(([k,v]) => `<div>${k}<b>${num(v)}</b></div>`).join('')}</div>`
    if (s.tab === 'test') {
      const metrics = [['#949b9f','Same model','baseline_mae'],['#db532b','Nearest matches','raw_match_mae'],['#315fd6','Adjusted','mae']]
      return `<div class="metrics">
        ${metric('Mean absolute error',money(ev.mae),`${money(ev.raw_match_mae)} before adjustments`)}
        ${metric('Priced',percent(ev.pricing_rate),`${num(ev.priced)} of ${num(ev.tested)} sales`)}
        ${metric('Interval coverage',percent(ev.coverage),`80% target · ${money(ev.mean_width)} mean width`)}</div>
        <div class="twins"><div>${key(metrics)}
          ${plot(metrics.map(([color,,name])=>({ color, ys:ev.series.map(d=>Math.round(d[name])) })),
          ev.series.map(r=>r.date.slice(5,7)),{label:'Monthly mean absolute errors for three estimators in 2025',unit:'$'})}</div>
          <div><h3>What improved the forecast?</h3><p>Choosing closer machines cut average error from ${money(ev.baseline_mae)} to ${money(ev.raw_match_mae)}. Adjusting for wear and market movement brought it to ${money(ev.mae)}.</p>
          <p class="hint">The chart compares identical supported sales by month in 2025. ${ev.refused} refusals are outside all three error figures.</p></div></div>`
    }
    return lot.matches.length ? `<p class="hint">Closest independent machines first. Prices reflect the target’s age, usage and the latest available market level.</p>
      ${table(['Sale','Sold','Year','Meter','Sale price','Adjusted'], lot.matches.map(m =>
        `<tr><td>${m.id}</td><td>${m.date}</td><td>${m.year}</td><td>${num(m.hours)} h</td><td>${money(m.amount)}</td><td><b>${money(m.adjusted)}</b></td></tr>`),'Comparable machines')}` :
      '<p class="empty">No sale qualifies. Open Exclusions for the breakdown.</p>'
  }

  function render() {
    const lot = model.cases[s.lot], bid = Engine.bid(lot,s)
    return `<div class="toolbar"><h2>January auction</h2>
      ${segments('lot',model.cases.map((v,i)=>[i,v.model]),s.lot,'Target machine')}</div>
      <div class="metrics" data-live="bid" aria-live="polite">
        ${metric('Asking price',money(lot.ask),`${lot.year} · ${num(lot.hours)} hours`)}
        ${metric('Estimated resale',bid?money(lot.estimate):'Withheld',bid?`80% range · ${money(lot.low)} – ${money(lot.high)}`:'Insufficient matches')}
        ${metric('Bid ceiling',bid?money(bid.cap):'—',bid? (bid.room>=0?'Inside limit':'Over limit'):'No supported price')}
      </div>
      <div class="twins balance">
        <section class="panel"><h2>Cost assumptions</h2>
          ${segments('conservative',[[0,'Median estimate'],[1,'Low end']],s.conservative,'Valuation basis')}
          ${slider('repairs','Repairs',s.repairs,0,18000,100,money)}
          ${slider('freight','Freight',s.freight,0,6000,50,money)}
          ${slider('reserve','Margin reserve',s.reserve,0,45,1,n=>n+'%')}
        </section>
        <section class="panel"><h2>From resale to bid</h2>
          <div data-live="cost">${waterfall(lot,bid)}</div></section>
      </div>
      ${bid?`<section class="panel" data-live="limits">${limits(lot)}</section>`:''}
      <section class="panel" id="backtest" tabindex="-1"><div class="between"><h2>Model evidence</h2>
        ${segments('tab',[['matches',`Matches (${lot.matches.length})`],['exclusions','Exclusions'],['test','Backtest']],s.tab,'Model evidence')}</div>
        ${detail(lot)}</section>`
  }
  function method() {
    return `<h3>Price the machine as of auction day</h3>
      <p>Pairing sales within a model and month isolates age and meter effects. A robust regression downweights extreme pairs. A market index then tracks the remaining price movement.</p>
      <p>The estimator uses only earlier months. It drops the target itself and older duplicates, adjusts the closest sales and takes their median. Below five matches it abstains.</p>
      <h3>Measure error after freezing the model</h3>
      <p>Fit on 2022–23, calibrate an 80% interval on 2024 and evaluate on 2025. Coverage on this synthetic history cannot guarantee future coverage under a new market regime.</p>
      <code>fieldwork/resale.py</code>`
  }
  return {render, method, set:(k,v)=>{if(k==='limits')[s.repairs,s.reserve]=v.split(',').map(Number);else s[k]=k==='tab'?v:Number(v)}, reset:()=>{s=defaults()}}
})()
