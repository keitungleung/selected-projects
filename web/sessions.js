// Room identities, guest drafts and the personal list use separate keys.
const Sessions=(()=>{
  const weeks=[12,20,28,36], methods=['blend','net','peers'], passes=[5,20,60,160]
  const uint=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max
  const validFit=f=>f&&passes.includes(f.epochs)&&uint(f.seed,4294967295)
  const validScore=n=>uint(n,100)
  const version='fieldwork.scout.41.v1.'
  let blocked=false
  const memory=new Map()
  function read(key){
    if(memory.has(key))return memory.get(key)
    try{
      const raw=window.localStorage.getItem(version+key)
      if(!raw||raw.length>100000)return null
      return JSON.parse(raw)
    }catch(err){if(!(err instanceof SyntaxError))blocked=true;return null}
  }
  function write(key,value){
    memory.set(key,value)
    try{
      const store=window.localStorage
      if(value===null)store.removeItem(version+key)
      else store.setItem(version+key,JSON.stringify(value))
    }catch{blocked=true}
  }
  // A browser has a different random edit key for every room. Keep keys
  // out of links, exports and rating snapshots. Re-read across open tabs.
  function rooms(){
    if(!blocked)memory.delete('rooms')
    const rows=read('rooms')
    const current=Array.isArray(rows)?rows.filter(r=>r&&Panel.roomId(r.id)&&
      typeof r.key==='string'&&/^[0-9a-f]{64}$/.test(r.key)&&Number.isSafeInteger(r.until)&&
      r.until>Date.now()&&[12,20,28,36].includes(r.week)&&Number.isInteger(r.size)&&r.size>0&&r.size<=240):[]
    if(Array.isArray(rows)&&current.length<rows.length)write('rooms',current)
    return current
  }
  function rememberRoom(r){
    const list=rooms().filter(x=>x.id!==r.id)
    if(r.key)list.unshift(r)
    write('rooms',list)
    return !blocked
  }
  function newKey(){
    return Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('')
  }
  function snapshot(s,saved,ratings){
    const {week,predictor,preset,custom,weights,view,order,id}=s
    return {week,predictor,preset,custom,weights:[...weights],view,order,id:saved.has(id)?id:null,
      saved:[...saved],ratings:[...ratings].flatMap(([w,entries])=>[...entries].map(([i,n])=>[w,i,n]))}
  }
  function validate(v,model){
    if(!v||!Array.isArray(v.saved)||!v.saved.length||v.saved.length>model.artists.length||
      !v.saved.every(i=>uint(i,model.artists.length-1))||new Set(v.saved).size!==v.saved.length||
      !weeks.includes(v.week)||!methods.includes(v.predictor)||!['lines','scores'].includes(v.view)||
      !['mine','ai','gaps'].includes(v.order)||typeof v.preset!=='string'||!Object.hasOwn(model.weights,v.preset)||
      !Array.isArray(v.weights)||v.weights.length!==6||!v.weights.every(n=>uint(n,50)&&n>0)||
      typeof v.custom!=='boolean'||!Array.isArray(v.ratings)||v.ratings.length>4*v.saved.length||
      !v.ratings.every(t=>Array.isArray(t)&&t.length===3&&weeks.includes(t[0])&&v.saved.includes(t[1])&&validScore(t[2])))return null
    const {week,predictor,preset,custom,weights,view,order,id}=v
    return {settings:{week,predictor,preset,custom,weights:[...(custom?weights:model.weights[preset])],view,order,id:v.saved.includes(id)?id:null},
      saved:new Set(v.saved),ratings:new Map(weeks.map(w=>[w,new Map(v.ratings.filter(t=>t[0]===w).map(t=>t.slice(1)))]))}
  }
  function training(){
    const t=read('training')
    return validFit(t)?{epochs:t.epochs,seed:t.seed}:{epochs:60,seed:41}
  }
  function saveTraining({epochs,seed}){write('training',{epochs,seed})}
  function restore(model){return validate(read('picks'),model)}
  function save(s,saved,ratings){write('picks',saved.size?snapshot(s,saved,ratings):null)}
  function status(){
    return blocked?'Storage unavailable · Changes last until reload':'Saved on this browser'
  }

  // Versioned URL-safe bytes. Only IDs, this week's scores and the reproducible
  // model settings travel. The link is readable by its holders, not a credential.
  function pack({week,method,epochs,seed,entries},reply=false){
    if(!weeks.includes(week)||!methods.includes(method)||!validFit({epochs,seed})||
      !entries.length||entries.length>240)throw new RangeError('Invalid settings')
    const bytes=[1,41,Number(reply),week,methods.indexOf(method),epochs,
      seed>>>24,seed>>>16&255,seed>>>8&255,seed&255,entries.length]
    let previous=-1
    for(const r of [...entries].sort((a,b)=>a.id-b.id)){
      if(!uint(r.id,239)||r.id<=previous||!(r.host===null||validScore(r.host))||
         (reply&&!validScore(r.guest)))throw new RangeError('Invalid artist or rating')
      bytes.push(r.id,r.host??255)
      if(reply)bytes.push(r.guest)
      previous=r.id
    }
    return btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
  }
  function unpack(value){
    if(typeof value!=='string'||value.length>980||!/^[A-Za-z0-9_-]+$/.test(value))return null
    try{
      const a=Array.from(atob(value.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0))
      const reply=a[2]===1
      const session={week:a[3],method:methods[a[4]],epochs:a[5],
        seed:(a[6]*16777216+a[7]*65536+a[8]*256+a[9]),reply,entries:[]}
      if(a.length!==11+a[10]*(reply?3:2))return null
      for(let j=11;j<a.length;j+=reply?3:2)session.entries.push({id:a[j],host:a[j+1]===255?null:a[j+1],guest:reply?a[j+2]:null})
      return pack(session,reply)===value?session:null
    }catch{return null}
  }

  function drafts(){
    const list=read('reviews')
    return Array.isArray(list)?list.filter(d=>d&&typeof d.key==='string'&&d.key.length<981&&
      Array.isArray(d.scores)&&d.scores.length<=240&&d.scores.every(n=>n===null||validScore(n))).slice(0,12):[]
  }
  function draft(key,n){
    return drafts().find(r=>r.key===key&&r.scores.length===n)?.scores.slice()||Array(n).fill(null)
  }
  function wasRevealed(key){return drafts().some(r=>r.key===key&&r.revealed===true)}
  function saveDraft(key,scores,revealed=false){
    const list=drafts().filter(r=>r.key!==key)
    if(scores)list.unshift({key,scores:scores.slice(),revealed})
    write('reviews',list.slice(0,12))
  }
  // Only the fixed, comma-free Fieldwork export schema is supported. Imports
  // keep identifiers and controls. Observations and predictions are recomputed.
  function columns(model){
    return ['week','id','artist','genre','market','discovery','months','status','major_distribution','score','tier','deduction',
      ...model.factors.map(x=>'percentile '+x),...model.factors.map(x=>'weight '+x),'evidence','manual_score','my_score','my_rank','forecast_model',
      'growth_probability','ai_rank','places_higher_in_ai','neural_probability','neighbor_probability',
      'blend_probability','epochs','seed','forecast_hold']
  }
  function fromCSV(text,model,score){
    if(typeof text!=='string'||text.length>250000)return null
    const lines=text.trim().split(/\r?\n/),header=columns(model)
    if(lines.shift()!==header.join(',')||!lines.length||lines.length>model.artists.length)return null
    const entries=new Map()
    let settings
    for(const line of lines){
      const fields=line.split(',')
      if(fields.length!==header.length)return null
      const get=k=>fields[header.indexOf(k)]
      const number=k=>/^(0|[1-9]\d*)$/.test(get(k))?Number(get(k)):NaN
      const id=model.artists.findIndex(a=>a.id===get('id')&&a.name===get('artist'))
      const week=number('week'),predictor=get('forecast_model')
      const row=model.frames[model.weeks.indexOf(week)]?.[id]
      if(!row?.raw||!model.eligible.includes(row.status)||entries.has(id)||!methods.includes(predictor))return null
      const weights=model.factors.map(k=>number('weight '+k))
      const manual=get('manual_score')===''?null:number('manual_score')
      if(!weights.every(n=>uint(n,50)&&n>0)||(manual!==null&&!validScore(manual))||
         (manual??score(row,weights))!==number('my_score'))return null
      const fit=week===12?null:{seed:number('seed'),epochs:number('epochs')}
      if(fit&&!validFit(fit))return null
      const next={week,weights,predictor,fit}
      if(settings&&JSON.stringify(settings)!==JSON.stringify(next))return null
      settings=next
      entries.set(id,manual)
    }
    const preset=Object.keys(model.weights).find(p=>model.weights[p].every((w,i)=>settings.weights[i]===w))
    return {...settings,entries,custom:!preset,preset:preset||'Balanced'}
  }
  function ranked(entries,field){
    const sorted=entries.filter(r=>r[field]!==null).sort((a,b)=>b[field]-a[field]||a.id-b.id)
    return sorted.map((r,i)=>({...r,rank:sorted.findIndex(x=>x[field]===r[field])+1}))
  }
  return {rooms,rememberRoom,newKey,canStore:()=>!blocked,columns,fromCSV,status,restore,save,training,saveTraining,snapshot,validate,pack,unpack,draft,saveDraft,wasRevealed,ranked}
})()
if(typeof module!=='undefined')module.exports=Sessions
