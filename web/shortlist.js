/* Compare ordering within the same cohort. A priority score and a probability
   answer different questions, so the only differences below are rank changes. */
const Shortlist=(()=>{
  const methods={blend:'Equal blend',net:'Neural net',peers:'15 neighbors'}
  function order(rows,field,rank){
    const sorted=rows.slice().sort((a,b)=>b[field]-a[field] || a.id-b.id)
    sorted.forEach((r,i)=>{
      r[rank]=i&&r[field]===sorted[i-1][field]?sorted[i-1][rank]:i+1
    })
    return sorted
  }

  function compare({week,rows,saved,eligible,method,ratings,run}){
    if(!Object.hasOwn(methods,method))throw new RangeError('Unknown forecast')
    const byId=new Map()
    for(const f of run?.rows||[]){
      if(f.week!==week || byId.has(f.artist))throw new RangeError('Misaligned forecasts')
      byId.set(f.artist,f)
    }
    const all=rows.filter(r=>saved.has(r.artist)).map(row=>{
      const id=row.artist
      const valid=eligible(row)
      const prediction=valid?byId.get(id):null
      const reason=!valid?row.status==='Major label'?'Major recording deal':
        row.status==='Verify'?'Verify label status':'Incomplete history':
        !run?'Needs an earlier training week':!prediction?'No matching forecast':''
      const manual=ratings?.get(id)
      if(manual!==undefined&&(!Number.isInteger(manual)||manual<0||manual>100))throw new RangeError('Invalid priority')
      const p=prediction?.[method]??null
      if(prediction&&(!Number.isFinite(p)||p<0||p>1))throw new RangeError('Invalid probability')
      return {id,row,valid,prediction,reason,p,manual,priority:manual??row.score,
        mine:null,ai:null,shift:null}
    })
    const ranked=all.filter(r=>r.p!==null)
    const mine=order(ranked,'priority','mine')
    const ai=order(ranked,'p','ai')
    for(const r of mine)r.shift=r.mine-r.ai
    const missing=all.filter(r=>r.p===null)
    const gaps=mine.slice().sort((a,b)=>Math.abs(b.shift)-Math.abs(a.shift)||a.mine-b.mine||a.id-b.id)
    return {all,missing,mine,ai,gaps}
  }

  // The sample uses only information available at the observation date.
  function sample(rows,eligible,run){
    const queue=rows.filter(eligible).map(r=>r.artist)
    const alternatives=run.rows.slice().sort((a,b)=>b.blend-a.blend||a.artist-b.artist)
    return [...new Set([...queue.slice(0,8),...alternatives.map(f=>f.artist)])].slice(0,10)
  }

  function replay(board){
    const k=Math.min(3,board.mine.length)
    const result=order=>{
      const picks=order.slice(0,k)
      const known=picks.filter(x=>x.row.hit!==null)
      return {picks,observed:known.length,hits:known.filter(x=>x.row.hit).length}
    }
    const mine=result(board.mine),ai=result(board.ai)
    return {mine,ai,k,overlap:mine.picks.filter(r=>ai.picks.includes(r)).length}
  }
  return {compare,sample,replay,methods}
})()
if(typeof module!=='undefined')module.exports=Shortlist
