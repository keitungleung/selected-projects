// Exact multiple-choice knapsack. Charge one stage change between acts.
const Bill=(()=>{
  const change=10
  const empty=()=>({acts:[],cost:0,minutes:0,total:0})
  function add(p,a){
    return {acts:[...p.acts,a],cost:p.cost+a.fee,total:p.total+a.points,
      minutes:p.minutes+a.minutes+(p.acts.length?change:0)}
  }
  function better(a,b){
    if(!b)return true
    return a.total!==b.total?a.total>b.total:
      a.acts.length!==b.acts.length?a.acts.length>b.acts.length:
      a.cost!==b.cost?a.cost<b.cost:a.minutes<b.minutes
  }
  function solve(pool,{budget,duration,slots,unique,lock}){
    const fixed=pool.find(a=>a.id===lock)
    const start=fixed?add(empty(),fixed):empty()
    const fits=p=>p.cost<=budget&&p.minutes<=duration&&p.acts.length<=slots
    if((lock!==null&&!fixed)||!fits(start))return null
    const others=pool.filter(a=>a!==fixed&&(!unique||a.genre!==fixed?.genre))
      .sort((a,b)=>b.points-a.points||a.fee-b.fee||a.id-b.id)
    const groups=new Map()
    let simple=start
    for(const a of others){
      const key=unique?a.genre:a.id
      if(!groups.has(key))groups.set(key,[])
      groups.get(key).push(a)
      if(unique&&simple.acts.some(r=>r.genre===a.genre))continue
      const next=add(simple,a)
      if(fits(next))simple=next
    }
    // Read each group from a frozen frontier so a genre cannot be reused.
    const states=new Map([['base',start]])
    let best=start
    for(const group of groups.values()){
      const previous=[...states.values()].filter(p=>p.acts.length<slots)
      for(const a of group)for(const p of previous){
        if(p.cost+a.fee>budget||p.minutes+a.minutes+(p.acts.length?change:0)>duration)continue
        const next=add(p,a)
        const key=[next.acts.length,next.cost,next.minutes].join('/')
        if(better(next,states.get(key)))states.set(key,next)
        if(better(next,best))best=next
      }
    }
    let time=18*60
    const schedule=best.acts.slice().sort((a,b)=>Number(a===fixed)-Number(b===fixed)||a.draw-b.draw||a.id-b.id)
      .map(a=>{
        const at=time
        time+=a.minutes+change
        return {...a,at,end:at+a.minutes}
      })
    return {...best,schedule,simple}
  }
  function terms(id,{name,draw,genre}){
    return {id,name,draw,genre,fee:100*(4+Math.round(draw/50)+id%5),minutes:20+5*(id%5)}
  }

  // A group mean can have any denominator from 1 through 25. Their least
  // common multiple keeps sums exact, even across partially rated artists.
  // The maximum six-set total stays below Number.MAX_SAFE_INTEGER.
  const scale={group:26771144400,solo:1,ai:10000}
  function festival(pool,rules){
    const roster=[]
    for(const row of pool){
      if(row.host===null||row.solo===null)continue
      const marks=row.raw.filter(n=>n!==null)
      const votes=marks.length
      if(!rules.guests)marks.push(row.host)
      if(!marks.length)continue
      const total=marks.reduce((s,n)=>s+n,0)
      roster.push({...row,votes,group:total/marks.length,units:{
        group:total*(scale.group/marks.length),solo:row.solo,
        ai:row.ai===null?null:Math.round(scale.ai*row.ai)
      }})
    }
    const keys=['group','solo']
    if(roster.length&&roster.every(a=>a.ai!==null))keys.push('ai')
    const plans={}
    for(const k of keys){
      const p=solve(roster.map(a=>({...a,points:a.units[k]})),rules)
      if(!p?.acts.length)continue
      // Evaluate every lineup on all available objectives. Compare within
      // a column only, since human priorities and probabilities differ.
      const totals=Object.fromEntries(keys.map(f=>[f,p.acts.reduce((n,a)=>n+a.units[f],0)/scale[f]]))
      plans[k]={...p,totals}
    }
    const ties=roster.map(a=>({...a,on:keys.filter(k=>plans[k]?.acts.some(x=>x.id===a.id))}))
      .sort((a,b)=>b.on.length-a.on.length||b.group-a.group||a.id-b.id)
    return {roster,keys,plans,ties}
  }
  return {solve,change,terms,festival}
})()
if(typeof module!=='undefined')module.exports=Bill
