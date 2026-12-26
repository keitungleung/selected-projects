// Stateless music business calculations shared by browser workbenches and Node.
const Music = (() => {
  function score(row, weights) {
    if (!row.pct) return null
    const sum = weights.reduce((a,b)=>a+b,0)
    if (!sum || row.pct.length !== weights.length || weights.some(w=>!Number.isInteger(w) || w<0))
      throw new RangeError('Invalid scouting weights')
    const average = row.pct.reduce((n,p,i)=>n+p*weights[i],0)/sum
    return Math.max(0, Math.round(average) - row.penalty)
  }
  function scout(rows,weights) {
    return rows.map(r=>({...r,score:score(r,weights)})).sort((a,b)=>
      (b.score??-1)-(a.score??-1) || a.artist-b.artist)
  }
  function replay(model, weights, k) {
    const measure = rows => {
      const top = rows.slice(0,k)
      const known = top.filter(r=>r.hit!==null)
      return {hits:known.filter(r=>r.hit).length, known:known.length, size:top.length}
    }
    return model.frames.map((frame,i)=>{
      const pool = scout(frame,weights).filter(r=>r.score!==null && model.eligible.includes(r.status))
      const size = [...pool].sort((a,b)=>b.listeners-a.listeners || a.artist-b.artist)
      return {week:model.weeks[i],pool:pool.length, ranked:measure(pool), size:measure(size)}
    })
  }

  function lift(blocks,step=3) {
    if (!blocks.length || ![1,2,3].includes(step)) throw new RangeError('Missing experiment')
    const total = blocks.reduce((n,b)=>n+b[2]+b[6],0)
    const rates=[0,0], counts=[0,0], kept=[0,0]
    let variance=0
    for(const b of blocks) {
      const weight=(b[2]+b[6])/total
      for (const [i,pos] of [[0,2],[1,6]]) {
        const n=b[pos], count=b[pos+step], p=count/n
        if(!Number.isInteger(n) || n<2 || !Number.isInteger(count) || count<0 || count>n)
          throw new RangeError('Invalid experiment count')
        rates[i] += p*weight
        counts[i] += n
        kept[i] += count
        variance += weight**2 * p*(1-p)/(n-1)
      }
    }
    const delta=rates[1]-rates[0], margin=1.96*Math.sqrt(variance)
    return {total,rates,counts,kept,delta,low:delta-margin,high:delta+margin,naive:kept[1]/counts[1]-kept[0]/counts[0]}
  }

  function classify(options, threshold, gap) {
    if (!options.length) return 'No match'
    const valid=options.filter(x=>!x.blockers.length)
    if (!valid.length) return 'Conflict'
    if (valid[0].score < threshold || (valid[1] && valid[0].score-valid[1].score < gap)) return 'Review'
    return 'Linked'
  }

  function resolve(rows, threshold, gap, decisions) {
    const examples = rows.map((r,i)=>{
      const state=classify(r.options,threshold,gap)
      let code=state==='Linked'?r.options[0].code:null
      const decision=decisions.get(i)
      if (decision && !r.options.some(x=>x.code===decision && !x.blockers.length))
        throw new Error('A contradictory version cannot be linked')
      if (decisions.has(i)) code=decision
      return {...r,index:i,code,state:decisions.has(i)?code?'Confirmed':'Skipped':state}
    })
    const linked=examples.filter(r=>r.code)
    const correct=linked.filter(r=>r.code===r.truth).length
    const known=examples.filter(r=>r.truth).length
    return {examples,links:linked.length,correct,known,
      precision:linked.length?correct/linked.length:null,recall:known?correct/known:null}
  }

  function clearance(model, root, q) {
    const {nodes,markets,media}=model
    if (!markets.includes(q.market) && q.market!=='All' || !media.includes(q.media) ||
        !Number.isInteger(q.start) || q.start<1 || !Number.isInteger(q.months) || q.months<1)
      throw new RangeError('Invalid request')
    const required=q.market==='All'?markets:[q.market]
    const pending=new Set(), seen=new Set(), findings=[], trace=[]
    function visit(id, parent) {
      const node=nodes[id]
      const flag=(issue,ref=id)=>findings.push({id,ref,issue})
      if (pending.has(id)) return flag('Dependency cycle')
      if (seen.has(id)) return
      seen.add(id)
      if (!node) return flag('Missing asset')
      pending.add(id)
      let total=0
      const claims=node.claims.map(claim=>{
        total+=claim.bp
        const issues=[]
        if (!Number.isInteger(claim.bp) || claim.bp<=0 || claim.bp>10000) issues.push('Invalid share')
        if (!claim.media.includes(q.media)) issues.push('Use excluded')
        if (!required.every(z=>claim.zones.includes(z))) issues.push('Territory gap')
        if (q.start<claim.first || q.start+q.months>claim.until) issues.push('Term gap')
        if (claim.consent!=='Filed' && !(claim.consent==='Waiting' && q.assume)) issues.push('Consent missing')
        issues.forEach(reason=>flag(reason,claim.ref))
        return {...claim,issues}
      })
      if (total!==10000) flag(total>10000?'Overclaimed':'Incomplete split')
      trace.push({id,parent,layer:node.layer,claims,total})
      for (const link of node.links) visit(link,id)
      pending.delete(id)
    }
    visit(root,null)
    return {trace,findings,pass:!findings.length,scenario:Boolean(q.assume)}
  }

  // Month-end master income, in cents. The advance is an opening artist payment.
  function settle(income, terms) {
    const {advance, marketing, share, fee}=terms
    if (![advance,marketing,share,fee,...income].every(v=>Number.isSafeInteger(v) && v>=0) ||
        share>100 || fee>100 || !income.length) throw new RangeError('Invalid term or receipt')
    let balance=advance*100, artist=balance, label=-balance-marketing*100, net=0
    let recouped=balance?null:0
    const months=income.map((gross,i)=>{
      const cost=Math.round(gross*fee/100)
      const earned=Math.round((gross-cost)*share/100)
      const applied=Math.min(balance,earned), paid=earned-applied
      balance-=applied
      if (!balance && recouped===null) recouped=i+1
      artist+=paid
      label+=gross-cost-paid
      net+=gross-cost
      return {month:i+1,gross,cost,earned,applied,paid,balance,artist,label}
    })
    return {months,artist,label,net,balance,recouped}
  }

  function paths(receipts, terms, count=400) {
    const {growth,volatility,term}=terms
    if (!Number.isFinite(receipts) || receipts<0 || !Number.isInteger(term) || term<1 || term>60 ||
        !Number.isFinite(growth) || growth<=-100 || !Number.isFinite(volatility) || volatility<0 ||
        !Number.isInteger(count) || count<1) throw new RangeError('Invalid path assumptions')
    // Common random numbers make differences across offers attributable to the terms.
    let state=33401
    const random=()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)+.5)/4294967296
    return Array.from({length:count},()=>{
      let current=receipts
      return Array.from({length:term},()=>{
        const z=Math.sqrt(-2*Math.log(random()))*Math.cos(2*Math.PI*random())
        const vol=volatility/100/Math.sqrt(12)
        current*=Math.exp(Math.log1p(growth/100)/12 - vol**2/2 + vol*z)
        return Math.round(current*100)
      })
    })
  }
  function scenarios(receipts, terms, count=400) {
    const draws=paths(receipts,terms,count)
    const cases=draws.map(values=>{
      const {artist,label,recouped,net,balance}=settle(values,terms)
      return {artist,label,recouped,net,balance}
    })
    function quantiles(values) {
      values.sort((a,b)=>a-b)
      return [.1,.5,.9].map(p=>values[Math.floor((values.length-1)*p)])
    }
    const cumulative=draws.map(values=>values.reduce((sum,gross)=>
      sum+Math.round((gross-Math.round(gross*terms.fee/100))*terms.share/100),0)).sort((a,b)=>a-b)
    return {
      cases,
      recoup:cases.filter(c=>c.recouped!==null).length/count,
      loss:cases.filter(c=>c.label<0).length/count,
      limit:Math.floor(cumulative[Math.floor(count*.2)]/100),
      artist:quantiles(cases.map(c=>c.artist)),label:quantiles(cases.map(c=>c.label)),
      months:Array.from({length:terms.term},(_,i)=>cases.filter(c=>c.recouped!==null && c.recouped<=i+1).length/count)
    }
  }
  return {score,scout,replay,lift,classify,resolve,clearance,settle,paths,scenarios}
})()
if (typeof module !== 'undefined') module.exports = Music
