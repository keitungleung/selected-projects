const Signals = (() => {
  const model = data.signals
  const defaults = () => ({ week:139, mode:'adjusted', cutoff:model.frozen, id:null, reveal:0 })
  let s = defaults()
  const multiple = n => (n/100).toFixed(2)+'×'

  function chart(index, score) {
    const rec = data.catalog[index]
    const all = model.counts[index]
    const start = s.week - 10, end = s.week + (s.reveal ? 4 : 0)
    const list = all.slice(start,end)
    const earlier = all.slice(start-52,end-52)
    const note = !score ? 'Missing history. No alert can be scored.' :
      s.reveal ? score.label === null ? 'The outcome is incomplete.' :
        score.label ? 'Sustained lift in at least three later weeks.' : 'The lift did not meet the four-week test.' :
        `Score ${multiple(score[s.mode])}. Eight-week median ${num(score.base)} plays. Prior season ${num(score.prior)}.`
    return `<div class="between"><div><h2>${rec.title}</h2><small>${rec.artist} · ${rec.id}</small></div>
      ${!score ? tag('Unscored') : score[s.mode]>=s.cutoff ? tag('Alert','good') : tag('Below threshold')}</div>
      ${key([['#306948','This year'],['#939995','52 weeks earlier']])}
      ${plot([{ys:earlier,color:'#939995',dash:true},{ys:list,color:'#306948'}],
        list.map((_,i)=>start+i+1),{label:`Listening history for ${rec.title}. ${note}`,cutoff:s.reveal?10:0,height:246})}
      <p class="hint">${note}</p><div class="between">
        <button class="secondary" data-control="reveal" value="${s.reveal?0:1}">${s.reveal?'Hide outcome':'Reveal next 4 weeks'}</button>
        <a href="#ledger" class="link" data-link="ledger" data-record="${index}">Trace royalties ${icon('next',17)}</a>
      </div>`
  }

  function strip(ranked){
    const width=Math.min(12,s.week-model.start+1)
    const weeks=Array.from({length:width},(_,i)=>s.week-width+i+1)
    const names=ranked.slice(0,6)
    return `<section class="panel"><h2>When did these songs break through?</h2>
      <p class="hint">This week’s six leaders, traced back up to 12 weeks. Select a cell to rewind. Green marks a score at or above the current threshold. Blank cells lack history.</p>
      <div class="scroll"><div class="season" style="--n:${width}"><span>Week</span>${weeks.map(w=>`<b>${w}</b>`).join('')}
      ${names.map(({id})=>`<b>${data.catalog[id].title}</b>${weeks.map(w=>{
        const score=model.frames[w-model.start][id]?.[s.mode]
        return `<button data-control="peek" value="${id},${w}" ${score===undefined?'disabled':''}
          aria-label="${data.catalog[id].title} · week ${w} · ${score===undefined?'Missing':multiple(score)}"
          class="${score>=s.cutoff?'hit':''}">${score===undefined?'':(score/100).toFixed(1)}</button>`
      }).join('')}`).join('')}</div></div></section>`
  }

  function experiment() {
    const frame = model.frames[s.week-model.start]
    const ranked = Engine.rank(frame,s.mode,s.cutoff)
    const chosen = s.id === null ? ranked[0].id : s.id
    const hits = ranked.filter(r => r.alert)
    const grid = model.results[s.mode]
    const stats = grid[model.thresholds.indexOf(s.cutoff)]
    const custom = model.frozen !== s.cutoff || s.mode !== 'adjusted'
    const options = ranked.map(r=>[r.id,`${data.catalog[r.id].title} · ${multiple(r.score)}`])
    const gaps = data.catalog.flatMap((r,i)=>frame[i]?[]:[[i,r.title+' · Incomplete']])
    return `<div class="twins signal-panes">
      <section class="panel"><div class="between"><h2>Week ${s.week}</h2>${tag(`${hits.length} alerts`,'good')}</div>
        ${select('id','Inspect recording',[...options,...gaps],chosen)}
        <div class="rank-list">${ranked.slice(0,6).map((r,i) => `<button data-control="id" value="${r.id}"
          aria-pressed="${chosen===r.id}"><span>0${i+1}</span><b>${data.catalog[r.id].title}</b>
          <span>${r.alert?'● ':''}${multiple(r.score)}</span></button>`).join('')}</div>
        <p class="hint">${ranked.length} of ${data.catalog.length} recordings scorable. A dot marks an alert.</p>
      </section>
      <section class="panel" id="history" tabindex="-1">${chart(chosen,frame[chosen])}</section></div>
      ${strip(ranked)}
      <section class="panel" id="holdout" tabindex="-1"><div class="between"><h2>Holdout results · weeks ${model.start}–${model.end}</h2>
        ${tag(custom?'Exploratory setting':'Frozen rule',custom?'warn':'good')}</div>
        <div class="metrics" aria-live="polite">
          ${metric('Precision',percent(stats.precision),`${stats.tp} true alerts · ${stats.fp} false alarms`)}
          ${metric('Recall',percent(stats.recall),`${stats.fn} sustained events missed`)}
          ${metric('F1 score',stats.f1.toFixed(3),`${stats.skipped} incomplete observations omitted`)}
        </div>
        <div class="twins"><div>
          ${key([['#306948','Precision'],['#8053ae','Recall']])}
          ${plot([{ys:grid.map(d=>d.precision===null?null:Math.round(100*d.precision)),color:'#306948'},
            {ys:grid.map(d=>d.recall===null?null:Math.round(100*d.recall)),color:'#8053ae'}],
            model.thresholds.map((t,i)=>i%4?'':(t/100).toFixed(1)+'×'),
            {rate:true,label:'Precision and recall in percent across alert thresholds',height:200})}
          <small>Threshold multiple · rates in percent</small></div>
          <div><h3>How many alerts would you review?</h3>
            <p>${stats.tp+stats.fp} track-weeks crossed the rule among ${num(stats.tp+stats.fp+stats.tn+stats.fn)} complete observations. The outcome requires three of the next four weeks to beat both benchmarks by 60%.</p>
            <p class="hint">The calibration period selected ${multiple(model.frozen)} with the seasonal check. Slider changes explore the same holdout and cannot establish a new best rule.</p>
          </div>
        </div>
      </section>`
  }
  function render() {
    return `<div class="toolbar"><h2>Replay the catalog</h2>
      ${segments('mode',[['adjusted','Seasonal check'],['raw','Recent only']],s.mode,'Reference period')}</div>
      <div class="panel slider-pair">
        ${slider('week','Observation week',s.week,model.start,model.end,1,n=>'W'+n)}
        ${slider('cutoff','Alert threshold',s.cutoff,model.thresholds[0],model.thresholds.at(-1),10,multiple)}
      </div><div data-live="signal">${experiment()}</div>`
  }
  function set(k,v) {
    if(k==='peek'){[s.id,s.week]=v.split(',').map(Number);s.reveal=0;return}
    s[k] = k==='mode' ? v : Number(v)
    if (k === 'week' || k === 'mode') {s.id=null; s.reveal=0}
    if (k === 'id') s.reveal=0
  }
  function method() {
    return `<h3>Test persistence before raising an alert</h3>
      <p>Divide the weaker of the last two weeks by the median of the preceding eight. The seasonal rule raises the denominator to last year’s two-week median if it was higher.</p>
      <p>Only observed history enters a score. A separate evaluator looks ahead four weeks for sustained activity. Missing weeks stay missing. Each scored example is a track-week, so consecutive labels can overlap.</p>
      <p>Weeks 65–116 choose a threshold by F1, the harmonic mean of precision and recall. Weeks 125–152 are held aside. Listening and cash receipts share recording IDs but have independent generators.</p>
      <code>fieldwork/signals.py</code>`
  }
  return { render, method, set, reset:()=>{s=defaults()}, focus:id=>{s={...defaults(),id}} }
})()
