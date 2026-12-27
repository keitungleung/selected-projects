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
  return {solve,change}
})()
if(typeof module!=='undefined')module.exports=Bill
