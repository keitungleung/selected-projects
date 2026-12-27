// The host is a separate baseline. Every guest has one current score per
// artist. Missing cells are absent from both the average and the spread.
const Panel=(()=>{
  const roomId=id=>typeof id==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(id)
  const integer=(x,max)=>Number.isInteger(x)&&x>=0&&x<=max
  const validScore=x=>integer(x,100)
  function valid(r,id){
    if(!r||r.id!==id||!roomId(id)||![12,20,28,36].includes(r.week)||
      !Array.isArray(r.ids)||r.ids.length<1||r.ids.length>240||
      !r.ids.every((v,i)=>integer(v,239)&&(!i||r.ids[i-1]<v))||
      !Number.isSafeInteger(r.until)||!Number.isSafeInteger(r.rev)||r.rev<1||
      !(r.role===null||integer(r.role,24)))return false
    const vector=a=>Array.isArray(a)&&a.length===r.ids.length&&a.every(x=>x===null||validScore(x))
    if(r.role?!vector(r.own):r.own!==null)return false
    const visible=r.role===0||r.own?.every(validScore)
    if(!visible)return !r.panel
    const p=r.panel
    return !!p&&vector(p.host)&&['blend','net','peers'].includes(p.method)&&
      [5,20,60,160].includes(p.epochs)&&integer(p.seed,4294967295)&&Array.isArray(p.guests)&&
      p.guests.length<=24&&p.guests.every(vector)&&(!r.role||r.own.every((x,i)=>x===p.guests[r.role-1]?.[i]))
  }
  function ballot(session){
    const {week,epochs,seed,method}=session
    const sorted=session.entries.slice().sort((a,b)=>a.id-b.id)
    return {week,epochs,seed,method,ids:sorted.map(r=>r.id),host:sorted.map(r=>r.host)}
  }
  function scores({ids,panel},forecast,member=0){
    return ids.map((id,i)=>{
      const raw=panel.guests.map(a=>a[i])
      const points=raw.filter(validScore)
      const count=points.length
      const average=count?points.reduce((a,b)=>a+b,0)/count:null
      return {id,host:panel.host[i],guest:member?raw[member-1]:average,ai:forecast.get(id)??null,
        average,count,raw,spread:count>1?Math.max(...points)-Math.min(...points):null}
    })
  }
  // Compare on common support, even while a ballot is incomplete.
  function overlap(ranks){
    const available=new Set(ranks.guest.filter(r=>r.host!==null&&r.ai!==null).map(r=>r.id))
    const k=Math.min(3,available.size)
    const top=field=>ranks[field].filter(r=>available.has(r.id)).slice(0,k)
    const first=top('guest')
    const same=field=>first.filter(r=>top(field).some(x=>r.id===x.id)).map(r=>r.id)
    return {k,size:available.size,host:same('host'),ai:same('ai')}
  }
  return {roomId,validScore,valid,ballot,scores,overlap}
})()
if(typeof module!=='undefined')module.exports=Panel
